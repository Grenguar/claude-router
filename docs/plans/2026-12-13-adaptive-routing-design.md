# Adaptive routing 1.39 — design

**Target, not shipped behavior.** One release, separate changes. Improve the selected route and explain it.
Keep Table as the default. Use Auto for catalog selection, Shadow for comparison. No new engine, service,
runtime dependency, profile migration or background learning loop.

## Decisions and inputs

Start with the [current contract](../architecture.md), [Auto](../auto-engine.md), [evidence](../evidence.md),
[profiles](../providers.md), [controls](../user-guide.md) and [evaluation limits](../evaluation.md).
The [implementation plan](2026-12-13-adaptive-routing-plan.md) defines the order and release gates.
The following findings refer to the 1.38 code at `0ede690`. Recheck hosts and prices separately.

- **F1.** `lib/route.mjs` protects some stand-ins but not all main-thread decisions. Auto can start a
  session on a different exclusive model and later pass the original request through on no-route.
- **F2.** The switch cursor comes from the engine message count, while checks and edits are indexed in
  normalized API messages. Different counts can make new checks invisible. A green test can also outlive a later edit.
- **F3.** In `selectTarget`, billing preference applies to qualifying routes, not the strongest fallback
  when nothing qualifies. Catalog order can turn a tie at startup into a long run on credits.
- **F4.** A tier pin chooses a tier; `morethink` adjusts the effort of a newly selected route. Neither
  means “use this model with one more unit of effort for the next turn”.
- **F5.** The classifier already separates the deliverable, the current step and continuation. A notification
  can describe a failure without requesting a report. Neither a short prompt nor a passing test proves easy work.
  A broad progress discount changed later routing and increased the replay cost estimate in an exploratory run.

## Boundaries

| Area and owner | Responsibility and contract | Expected change |
| --- | --- | --- |
| Core: `lib/facts.mjs`, `lib/route.mjs` | Translate normalized history into local evidence; enforce Table eligibility, checkpoint and continuity. No host calls. | Medium: tool and lifecycle evidence |
| Core: `lib/auto-engine.mjs`, `lib/auto-route.mjs` | Demand, eligible candidates, payment and effort selection, movement and restoration. Inputs are facts and validated catalog, not messages. | High: selection experiments |
| Supporting: `lib/classifier-contract.mjs`, `lib/activity.mjs` | Define what goal and phase mean; accept only supported, sufficiently confident advice. Provider protocol stays separate. | Medium: calibration |
| Supporting: `hooks/native-router.mjs` | Own engine calls, cancellation, turn lifetime, current session model, normalized snapshots and writes. No new engine API. | High: host integration |
| Supporting: `lib/replay-trace.mjs`, `lib/replay.mjs` | Project only text-free inputs, preserve old readers and reproduce decisions from each arm's own state. | Medium: versioned seam |
| Presentation: command and UI model modules | Expose the selected route, effort, reason and constraints. Renderers consume a view; no policy in UI. | Low: wording and layout |

These are responsibilities in one Mod, not new packages. Keep the frequently changing rules beside their
existing callers. The live/recorded boundary needs an explicit contract because readers outlive releases.
Provider history conversion belongs to the host or gateway, not this plugin.

## D1. A main-thread model must be compatible with the native session

Use one pure eligibility predicate based on the current session model, not the last proposal. Reject a
different physical model when either side requires its own history. Match canonical IDs and known
snapshots in both directions. Never use a second alias to weaken a restriction. No turn-one exception:
on no-route Claude Code can send its original request. Do not infer freshness from compaction or rewind.

Apply before ranking and before a kept route, pin, keyword, observed move, context/image refit, recovery
or stand-in can escape the check. Keep a compatible, eligible running route on a blocked Table choice;
otherwise respect normal no-route handling. Do not invent a paid substitute or retry a held model.
In an exclusive session Auto can adjust effort only on the same model. Explain blocked overrides in
the band and decisions. Mixed catalogs stay valid. Independent subagent spawns keep their own rules.
Router cannot repair pre-existing history, manual switches or fallback initiated by the engine.

## D2. Trust fresh progress, not a raw index

Use engine counts for engine lifecycle detection. A cursor into normalized messages must come from the
same normalized representation, including the cursor consumed by observed moves. Record it at the correct
decision boundary; do not guess a ratio, use zero for unknown, or count checks made before the switch.
Where no trustworthy snapshot exists, withhold the shortcut. Do not add a full history read on every step.

A successful foreground check is a checkpoint only until newer work invalidates it. Cover source edits,
known shell writes, delegation and later failed, ambiguous or background checks. Preserve independent
docs-only and read-only completion rules where justified. Resolve ordering within a message conservatively.
A check result is not proof of task completion. Keep dwell, holds and rollback protection.

## D3. Prefer the subscription without weakening the fallback

For Balanced Auto, after existing eligibility and normal ranking, consider replacing a non-incumbent
credit winner only in the strongest **below-demand** pool. Include a shortfall later labelled
`cash-capped`. Exclude pins, keywords, recovery/escalation, headroom and attributable plan pressure.
The alternative must be eligible, plan-backed, at least as capable for this decision, and no more
expensive by the existing upper estimate. For each activity in `ACTIVITIES`, compare both routes with
`capabilityOf` (including the existing default fallback). If either value is unresolved, or the plan
is weaker anywhere, do not override. Do not interpret unknown as zero. Never move only because the
alternative exists: retain the normal move gates and prefer a stable incumbent.

Preserve the below-demand outcome and any excluded stronger candidate. Use wording that does not
claim that the plan meets demand when it does not. Check whether an existing reason can be reused
without lying. Reassess eligibility on subsequent requests. A hold is hard; quota pressure is a
preference, not a ban. This is not an invoice guarantee or a spending limit.

## D4. Change effort without choosing another model

Proposed control: `/router effort up` or `/router effort down`, one next main turn. Bind the last
actually served, resolvable model and supported effort at the time of the command. Step one supported
level, without wrapping. Indicate shared, separate, disabled or unknown cache behavior from the
provider contract; not a promise of a hit. Do not guess an unresolved native effort. Explain unavailable,
unsupported and end-of-range cases. Do not change the semantics of existing keywords.

Use the pending one-turn override lifecycle: one pending intent, newest explicit choice wins, cancel
clears it. Revalidate at consumption; consume once after a successful decision write. Do not silently
turn an unavailable effort override into another model. Preserve pin isolation, actual cache and usage
observations, hard safety limits and host fallback. On the next ordinary turn normal routing resumes.
Start with the command and a visible pending state. Add buttons only if they fit without a layout redesign.

Automatic effort preference is a separate experiment: stay on a warm shared-cache model when another
supported effort is at least as capable and no more costly within the same eligible payment pool.
No blanket effort-first rule. An unknown or provider-split cache is not a free switch.

## D5. Separate task difficulty from temporary work

Keep the classifier's goal tier and the step's phase distinct. First compare existing phase advice with a
single clarified instruction: a failure notification with no specified next action calls for reasoning,
not status reporting. Only compare an extra bounded/judgment question if it resolves real errors better.
No new mandatory field, classifier round trip, raw tool output or draft text. An adapter without the
signal retains existing behavior. Check probe provenance before changing the contract.

**Experiment, not a default change:** compare unchanged Auto with a temporary step override for confident
report/verify/execute on a continuing goal. No override on ambiguity, active failure, an explicit pin or
recovery. Preserve goal demand, votes and incumbent separately from the temporary choice. Keep actual
physical history, cost, cache and holds. Limit the trial to one half step, initially same-model only where
cache sharing is known. A new edit, failed check, delegation, conflicting phase or reset ends the override.
Reconsider goal demand on the next eligible step without waiting for a second classifier vote; stale low
advice must not veto restoration. Never bypass hard constraints. Do not regrant on the same goal after
revocation. If this needs a second state machine, keep it offline.

Do not ship a blanket “green means cheap” rule, fewer scheduled reviews, cached votes or blind retries.
A failed experiment is a valid result. The release must still deliver selection and effort improvements.

## D6. Measure the result honestly

Check observed pass/fail/unknown separately from independent task acceptance. Record only bounded,
text-free aggregates where needed; start in experiments, not a new persistent telemetry store.
Compare Table, unmodified Auto, each candidate alone and the combination. Fixed efficient/capable
models are controls for the paired task run. Separate credits, plan and unknown; include reversals,
missed upgrades, effort switches, cache counters, unpriced requests and task failures. Do not pool catalogs.
No paid run or publication is implied. Replay does not establish quality, an invoice or future behavior.

## Test and release boundaries

Run real pure functions and the hook harness; mock only system boundaries. Use synthetic inputs only in
Git. Capture the new text-free compatibility and cursor facts for Shadow, check packing and legacy reads,
and explicitly mark unverifiable historical comparisons. Check drift between actual and proposed routes.
Do not broaden trace contents to prompts, paths, commands, classifier bodies, secrets or tool outputs.
Keep engine-specific behavior in the hook and run integration checks on the supported floor. Name intended
golden changes. See the plan for counterexamples and stop conditions.

**Review conclusion:** model admission, billing selection, progress and overrides share routing state.
Serialize integration in those files. A bad temporary policy must be removable without removing the
history fixes or manual effort control. Default-engine cutover, new providers, self-learning and
cross-provider history rewriting are out of scope.
