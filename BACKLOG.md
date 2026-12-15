# Backlog

Ideas and minor issues that can wait for the next release. Add an item when you meet one; remove it when it ships. Larger work gets a plan in `docs/plans/`.

## Routing

- **Model holds across resume.** Decide whether to persist them: account holds outlive a session, model holds do not. A resumed agent keeps its first model.
- **Incremental tool evidence.** Measure transcript reads on long tool loops. Share one snapshot per step before considering `PostToolUse` and `PostToolUseFailure`. Preserve rewind, compaction and interrupted-turn behavior.
- **Session-credential classifier (1.41 candidate).** The [1.40 spike](docs/plans/2026-12-14-zero-key-classifier.md) found `$.model.complete` in the floor build, but its contract and runtime behavior there are not verified. First add a `test:plugin` engine test, which CI runs on `MIN_CLAUDE_CODE`. Then measure latency, routing quality, billing and hook recursion before an opt-in design. Ollama stays the explicit zero-key option.
- **Classification while typing.** Defer until measured waits justify it. Never send a draft without explicit opt-in.

## Outcomes and proof

- **Randomized holdout.** Design one after the **Cheaper → back up** counts have run for a few weeks, so the result can say whether routing helped.
- **`/router report`.** A paste-able summary of the counts and savings, once there is data to report.
- **Review moves.** A background review's mid-turn cheaper move opens no watch, so the counts undercount moves. Count them if the data shows such moves are common.
- **Move-turn switches.** A model switch or `/router off` during the cheaper-move turn drops that sample instead of counting an override. Revisit if the counts stay thin.
- **Bar over 100%.** Delete history in another session can empty the metrics record while an outcome still lands, so escalated and overridden can exceed moves. `verdictBar` does not clamp.
- **Secret masking.** The compound key rule takes only an exact `api`, `secret`, `private` or `access` prefix, so `myapikey` stays unmasked. Match the prefix as an ending.
- **Undecodable trace.** A stored trace that stays unreadable blocks that session's trace writes and fails `/router trace export` instead of exporting the readable traces of other sessions.

## Developer routing

### P0

- **Exact one-turn pin.** Let the developer pin a model and effort instead of a tier. Keep the selection through tool calls, then restore automatic routing. Explain a blocked pin instead of silently substituting another model.
- **Named routing profiles.** Save and switch policies within a session. Reuse the trusted connection, model catalog and credentials.
- **Classifier-free routing.** Make local rules an explicit choice, distinct from missing credentials or a classifier outage. Use pins, task signals and a baseline for unknown work. Make no classifier calls, including reviews and subagent starts.
- **Per-model cache policy.** Let models override the profile cache mode, write costs and sharing across efforts. Compare a warm incumbent with a cold switch in a mixed profile. Keep unknown cache reuse distinct from a miss.

### P1

- **Task overrides.** Apply a mode, profile or model across turns until the developer clears it. Show the active override. Give a one-turn pin priority, then resume the task policy. Measure task boundaries before adding automatic expiry.
- **Local System One.** Try the existing `system-one` adapter with Ollama at `/v1/systemone`. Compare tier, activity, phase, continuation and cold and warm latency with the current chat adapter. Keep the chat path for other models.
- **Catalog diagnostics.** Compare the effective routes, Auto candidates, fallbacks and subagent models with a local `claude-proxy` catalog snapshot. Report missing IDs, effort conflicts and missing capability evidence separately. Do not change permissions or send prompts.
- **Operation classification in shadow.** Distinguish operations such as rename, refactor and diagnose from goal, phase and difficulty. Measure whether operation-specific evidence improves selection before changing live routes. Fall back to activity evidence for sparse results.
- **More evidence sources.** Add public benchmarks to the bundled Auto evidence, in this order: [ReviewBench](https://github.com/review-bench/ReviewBench) and [harnesseval](https://github.com/dsifry/harnesseval) for review, [tau2-bench](https://github.com/sierra-research/tau2-bench) as a weak signal for ops and plan. All three were MIT with machine-readable rows on 2026-11-22. They rate an agent with its configuration, not a raw model. Check the license and the model coverage again first.
- **Paired task evaluation.** Use the [paired benchmark plan](docs/plans/paired-benchmark.md) to compare fixed strong and economical models, local rules, Table and Auto. Report acceptance, cost per accepted task, time, retries, switches, cache reuse, classifier overhead and manual overrides.

### P2

- **Managed profiles.** Pilot a versioned team default through a marketplace, a managed installer or a development image. Exercise updates and rollback. Preserve local overrides without letting a repository redirect credentials or classifier traffic.

## Live checks

- **Engine floor (`MIN_CLAUDE_CODE`).** On managed machines first confirm that the builtin security plugin passes `classic.StopFailure` to Router; see [failover evidence](docs/evaluation.md#compatibility-checks). Verify a real overload holds the failed model and the next turn uses another. Check that the model picker turns routing off and that a late desktop attachment sees the notice once. The 1.40 live QA ran on 2.1.346: a local npm policy blocks the floor package's `postinstall`, so install it with scripts allowed first.
- **Terminal and desktop.** Below 72 columns, click the effort buttons on Now, pin a tier, then pick **No pin**; the 1.40 QA saw them in bounds but could not click them. On desktop, check narrow tabs, the wrapping **?** and `/router` typeahead. On both surfaces, check agent Open/Back and denial toasts, and the `+N` overflow with four recorded agents at normal width or two in a narrow pane.
- **Desktop screenshots.** The README and guide use rendered examples. Capture the band, Now, Routes, Policy, Classifier, Usage and the key card in both themes.

## Terminal and desktop

- **Command echo.** The transcript can drop arguments from `/router pin high` while the reply is correct. Try the command while idle, then test without `immediate` and without `argumentHint` separately, reloading between changes. If neither helps, report upstream.
- **Spinner.** Show the route after “Choosing model” without replacing engine messages.
- **Retry on higher.** Add a manual action and consider an inline `~high` tier pin. This is separate from automatic recovery after an API failure.
- **Dynamic command description.** Evaluate `command.describe` for `/router`.
- **Agents.** Evaluate Open on the tool row itself via `ToolUse`. The band currently needs a spawn record, so agents started while routing was off or by another plugin can be missing. Desktop buttons have no model colour.
- **Meter.** Compare `Progress` with the four SVG bars in `lib/ui/graphical/meter.mjs`.
- **Route line.** Consider the previous route, per-turn cost comparison, a detail card and a Policy control for `/router line`. Bound state growth: `$.state` has no delete, so each placed row keeps a record until session end.
- **Narrow verdict notes.** Below 72 columns a Classifier verdict note can break inside a part (`· 1` / `interrupted`). Wrap at ` · ` instead.
- **Delete history out of reach.** In a short pane the Usage tab clips its last line, so **Delete history** is out of view and no key reaches it; in the 1.40 QA the maintainer could not find it. Keep it reachable, for example with a hotkey or near the top.

## Packaging

- The marketplace clones tests and experiments too. Compare the published npm package with the GitHub source in a clean install; check the file list with `npm run pack:dry`.

## Tests and code quality

- `fitSegments` cannot shorten a first segment whose text parts are each no longer than the overflow (a route of short words in a window of about 14 columns); it draws the segment whole.
- Add a hook test for a trace flush that merges a record another session wrote (`mergeHeld`). Reset, eviction and failed-write races already have tests.
- Only `test/hook-store-calls.test.mjs` checks that a turn with classification off writes metrics once per outcome turn. Add a test if a later change touches `recordFinishedTurn`.
- `types/index.d.ts` is outside `tsc -p tsconfig.json`; only plugin validation reads it, so `RouterActivityMetrics` drifted unnoticed in 1.40. Check whether it can join the tsconfig include, or tie the type to the JSDoc of `readMetrics`.
- Pass a time zone to formatters so tests need not set `process.env.TZ`.
- Test hover spans as band model data instead of inferring them from `left` and absolute positioning.
- Split the largest test files: `auto-engine`, `replay`, `hook-failover`, `route`, `hook-replay-trace` and `hook-auto` each exceed 1,100 lines.
- **Hook file size.** A call-graph scan of `hooks/native-router.mjs` on 2026-12-13 (4,992 lines) found about 2.5% that can move to `lib/`: almost every function takes `$` or router state. The one candidate is `shadowProposal` (about 120 lines, built from `lib/` calls, covered by about 60 hook tests). Measure again before you propose a wider split.
