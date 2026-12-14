# Plan: adaptive routing 1.39

## Overview

Build one candidate release in small, reversible changes. Test each decision at the hook boundary.
Keep the default engine. Do not wait for weeks of telemetry or equate fewer credits with better answers.

## Source artifact

[Design and contracts D1–D6](2026-12-13-adaptive-routing-design.md), base `0ede690`.
Read [the contributor guide](../../CONTRIBUTING.md) and [evaluation](../evaluation.md) before editing.
The coordinator owns integration and acceptance. Each writer has an isolated worktree. Never have
two workers edit an integration file at the same time. The task order below is integration order;
independent tests, the selection rule and the checkpoint investigation can start in parallel.

## Success criteria

- No Router-selected incompatible main route. No stale check can release a downgrade.
- Auto can prefer an equivalent plan fallback without knowingly lowering capability or bypassing policy.
- One-turn effort control changes the requested effort of the intended model, or explains why it cannot.
- Difficulty experiments have a control, a reproducible result and a ship/hold decision.
- No default change, new runtime dependency, private evidence in Git or unapproved paid run.

## Validation Commands

Run `npm run setup` once in each new worktree. Use `npm test` during development and
`npm run verify` on the integrated result. Also run `npm run pr:check` with a valid comparison base
when preparing a PR; it must examine the changes, not a clean base commit. Check `git diff --check`.
No Archfit configuration at this base. Use the existing Biome, type, harness and engine gates.
If a worktree lacks a usable GitNexus index, record that and use `rg` for callers and
`git diff --name-only` plus `git status --short` for impact. Do not rebuild an unrelated tree.

## Implementation Steps

### Task 1: Reproduce and repair history and checkpoint boundaries

Justification: F1, F2; D1, D2. Precondition: clean baseline and isolated tests.
Postcondition: eligibility and work-completion evidence agree in live and replay paths.

Files: `lib/route.mjs`, `lib/facts.mjs`, `lib/auto-engine.mjs`, `lib/auto-route.mjs`,
`hooks/native-router.mjs`, `lib/replay-trace.mjs`, `lib/replay.mjs`; focused tests in `test/`.
Use `lib/trace-codec.mjs` only if the wire change requires it. Integrate the cursor work before
editing the same Table and hook seams for history.

- [ ] Reproduce ordinary upgrade and pin into an exclusive model in Table and Auto. Test reverse direction,
  startup followed by no-route, stale incumbent, keyword, observed move, smaller window, image refit,
  holds, aliases and same-model effort. Independent spawns are not main history.
- [ ] Reproduce raw count above and below normalized length. Keep the normalized messages identical.
  Cover green → edit, green → delegation, known shell write, background, failed recheck, and reverify.
- [ ] Use one compatible-model rule. Separate engine shrink detection from normalized evidence cursors.
  Reject unknown shortcuts. Cover compaction, reload, rewind, interruption and a lost state write.
- [ ] Preserve text-free traces, old readers and real-versus-proposed routing. Add hook assertions for
  the actual sent request and visible refusal reason. Add the user-facing changelog line at integration.

Fitness gate: failing regressions before fixes; deterministic parity and store-call budget afterwards.
Impact: `gitnexus impact nativeFacts`, `gitnexus impact continueRoute`, `gitnexus detect-changes`.
Verify: `node --test test/facts.test.mjs test/route.test.mjs test/hook-auto.test.mjs test/replay*.test.mjs test/hook-replay*.test.mjs test/hook-store-calls.test.mjs` plus new files.
Manual checks: inspect no-route pass-through and engine-floor observations; distinguish host choices.

### Task 2: Improve Auto payment selection without reducing declared capability

Justification: F3; D3. Precondition: existing eligibility and cost calculations.
Postcondition: the choice changes only in the intended fallback cases.

Files: `lib/auto-engine.mjs`, relevant reason mapping in `lib/decisions.mjs` and `lib/display.mjs`
if needed; `test/auto-engine.test.mjs`, `test/hook-auto.test.mjs`, `test/replay.test.mjs`.

- [ ] Use a synthetic catalog: demand 3; a 3-rated credit route fails the cold-write cap; a credit route
  rates 2.5 everywhere; two plan efforts tie on planning, but one rates only 2 on code and debugging.
  Match upper estimates. Demonstrate the original order matters and test permutations.
- [ ] Select only a plan contender that satisfies D3. Preserve the shortfall and the capped alternative.
  Prove ineligibility, higher price, weaker columns, missing ratings, pressure, mode exclusions, pins,
  keywords, recovery and incumbent protection. Verify user declarations take precedence.
- [ ] Test a later hold and later pressure separately. Check actual requests through the hook and the
  same policy in replay and Shadow. A recommendation is not a forced move.

Fitness gate: no loss of declared capability in the affected choice; reject unsupported evidence.
Impact: `gitnexus impact selectTarget`, `gitnexus impact decideMove`, `gitnexus detect-changes`.
Verify: `node --test test/auto-engine.test.mjs test/auto-activity.test.mjs test/hook-auto.test.mjs test/replay.test.mjs` plus new files.
Manual checks: inspect the shortfall explanation; do not label an insufficient route adequate.

### Task 3: Give the user a one-turn effort override

Justification: F4; D4. Precondition: D1 applied to one-turn choices.
Postcondition: no implicit model substitution under the name of an effort change.

Files: `lib/subcommands.mjs`, `hooks/native-router.mjs`, `lib/route.mjs`, `lib/auto-route.mjs`,
existing `lib/modes.mjs` and `lib/cost.mjs` helpers, UI model/decision and trace files only as needed.

- [ ] Characterize the difference from tier pins and prompt keywords. Add command parsing, help and
  autocomplete. Resolve a supported adjacent effort from the last served physical model, not a future target.
- [ ] Reuse pending override handling, revalidate at use and clear on cancellation. Test replacement,
  manual mode, no prior route, changed catalog, numeric/absent effort, min/max, unavailable model, holds,
  same-turn tool calls, interrupt, normal next turn and real billing/cache observation.
- [ ] Show pending model and effort with an honest cache hint. Cover shared, separate, unknown and disabled.
  Do not add a separate panel. Include UI controls only if both surfaces can express the command reliably.

Fitness gate: displayed and sent choices match; no change to normal keyword or pin behavior.
Impact: `gitnexus impact servesOneTurn`, `gitnexus impact autoRoute`, `gitnexus detect-changes`.
Verify: `node --test test/hook-command.test.mjs test/hook-keywords.test.mjs test/hook-auto.test.mjs test/band.test.mjs test/ui-golden.test.mjs test/replay.test.mjs` plus new files.
Manual checks: inspect pending, cancelled and refused actions in narrow terminal and desktop layouts.

### Task 4: Test adaptive difficulty against alternatives

Justification: F5; D2, D4–D6. Precondition: unchanged baseline identifiable and trace fidelity checked.
Postcondition: reproducible offline comparisons and a decision per variant. Do not require a positive result.

Files: targeted synthetic fixtures and tests under `test/`, offline comparisons under `experiments/`;
reuse `scripts/replay-traces.mjs`, `scripts/benchmark-routing.mjs`, `lib/replay.mjs`,
`lib/classifier-contract.mjs`, `lib/activity.mjs` and the Auto modules. Keep research-only changes out of production.

- [ ] Compare current phase criteria, a one-line failure-notification clarification, and only if useful
  an added judgment question. Prepare at least 20 synthetic failure notices and 20 bounded notices;
  hide reference labels and freeze a held-out slice before tuning. Include approvals, unknown briefs,
  red CI vs status-only, code after verification, ambiguous commands and multiple languages.
- [ ] Prototype an isolated step override, not the failed permanent demand discount. Split progress and
  direct cohorts. Check stale advice, one revocation per goal, exit on fresh contrary evidence, no
  synthetic votes or delayed recovery. Retain the existing cadence. Do not replay missing classifier answers.
- [ ] Compare Table, baseline Auto, D3 alone, step-only and combined. Report per-catalog request counts,
  switch and reversal counts, cost ranges including cache effects, plan/credits/unknown, missing evidence
  and capability regressions. Verify baseline fidelity before counterfactuals. Use synthetic traces by default.
- [ ] Design a separate costed dry run for 12 engineering tasks × 4 arms: fixed efficient, fixed capable,
  baseline Auto and candidate. Add Table if approved. Use identical isolated fixtures, hidden checks,
  randomized order, attempt/time/spend ceilings and paired pass/fail flips. Existing table-only smoke is
  not this experiment. Keep the live adapter disabled until approved and safely isolated.

Fitness gate: no unapproved network evaluation. No promotion on replay alone. Proposed phase gate:
at most 2 false-bounded decisions on 20 failure notices and at most a 10-point bounded recall loss
against baseline. Reject added cost without demonstrated benefit, unreviewed regressions, unsafe switches
or extra oscillation. Report “not measured” when labels or execution are unavailable. Check outcomes
are diagnostic, not answer quality. Keep D3 and D4 independent of the experiment.
Impact: `gitnexus impact advanceDemand`, `gitnexus impact replayAuto`, `gitnexus detect-changes`.
Verify: `node --test test/goal-phase.test.mjs test/hook-goal-phase.test.mjs test/benchmark-routing.test.mjs test/replay.test.mjs` plus offline experiment tests; `node scripts/benchmark-routing.mjs --dry-run --smoke` checks the existing harness only.
Manual checks: review discordant cases and write a go/no-go for each experiment. Seek separate operator approval for paid runs.

### Task 5: Final verification and documentation

Justification: D1–D6. Precondition: manager has integrated reviewed patches into one candidate.
Postcondition: a tested local handoff, not a version bump or publication.

Files: `CHANGELOG.md` under Unreleased, `docs/user-guide.md`, `docs/providers.md`,
`docs/configuration.md`, `docs/auto-engine.md`, `docs/architecture.md`, `docs/evaluation.md`
and generated docs/goldens only where behavior actually changed.

- [ ] Independently review the integrated diff and the rejected paths. Verify no profile edits, private
  data, telemetry expansion, dependency drift, prompts in traces or misleading savings claims.
- [ ] Update only affected docs and labels. Name intentional golden changes. Check links, generated
  assets and UI behavior per CONTRIBUTING. Leave blocked experiments clearly separate.
- [ ] Run the validation commands above. Include `npm run test:providers` for affected provider paths.
  Identify the Claude Code build used; a newer host is not floor verification. Record unavailable gates.
- [ ] Report changed files, test outputs, limitations, rollback by change and remaining approvals.
  Stop before push, PR, version bump, merge, installation or publication.

Fitness gate: project checks on the integrated diff, plus explicit evidence gaps.
Impact: `gitnexus detect-changes`, `git diff --stat`, `git status --short`.
Verify: `npm run verify` and `git diff --check`; include newly added files in review.
Manual checks: one terminal and one graphical walk-through, plus an independent scoped review of the safety, selection and override boundaries.

## Acceptance criteria

The main-thread invariant holds, stale work cannot authorize a downgrade, user-controlled effort stays
on its model, and equivalent plan alternatives survive negative controls. The report explicitly identifies
which experimental policies shipped, which did not, and why. Unavailable tests are not passes.

## Safety notes

Do not copy credentials or session histories, modify installed profiles, spend on live evaluation, alter
global hooks, or publish. Use the project setup command, not root install. Keep review independent of
implementation. Roll back each concern independently; do not discard another writer's changes.
The manager owns the final verification and handoff to the operator for release decisions.

## Re-review

After integration, review the actual code against D1–D6, specifically legacy trace interpretation,
native fallback, payment preferences and temporary overrides. Do not start an unbounded review loop.
