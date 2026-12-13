# Backlog

Ideas and minor issues that can wait for the next release. Add an item when you meet one; remove it when it ships. Larger work gets a plan in `docs/plans/`.

## Routing

- **Failover attribution and resume.** `StopFailure` gives neither the model ID nor retry-after. Check attribution when Claude Code falls back after the last Router request. Decide whether to persist model holds across resume. Availability holds already back off; account holds persist. A resumed agent keeps its first model.
- **Incremental tool evidence.** Measure transcript reads on long tool loops. Share one snapshot per step before considering `PostToolUse` and `PostToolUseFailure`. Preserve rewind, compaction and interrupted-turn behavior.
- **Session-credential classifier.** Check whether the supported engine can classify with the session's credentials and how that counts against quota. Ollama already works without a key.
- **Classification while typing.** Defer until measured waits justify it. Never send a draft without explicit opt-in.

## Live checks

- **Engine floor (`MIN_CLAUDE_CODE`).** On managed machines first confirm that the builtin security plugin passes `classic.StopFailure` to Router; see [failover evidence](docs/evaluation.md#compatibility-checks). Verify a real overload holds the failed model and the next turn uses another. Check that the model picker turns routing off and that a late desktop attachment sees the notice once.
- **Terminal and desktop.** Below 72 columns, pin a tier on Now, then pick **No pin**. Verify Auto labels a tier rather than promising an exact model. On desktop, check narrow tabs, the wrapping **?** and `/router` typeahead. On both surfaces, check agent Open/Back and denial toasts, and the `+N` overflow with four recorded agents at normal width or two in a narrow pane.
- **Desktop screenshots.** The README and guide use rendered examples. Capture the band, Now, Routes, Policy, Classifier, Usage and the key card in both themes.
- **Agent model IDs.** With `claude --debug-file`, check whether a routed spawn still logs a model-schema `ZodError`. Confirm the agent's transcript `api-request` carries the full configured ID. A family alias can resolve to the parent's model.

## Terminal and desktop

- **Command echo.** The transcript can drop arguments from `/router pin high` while the reply is correct. Try the command while idle, then test without `immediate` and without `argumentHint` separately, reloading between changes. If neither helps, report upstream.
- **Spinner.** Show the route after “Choosing model” without replacing engine messages.
- **Retry on higher.** Add a manual action and consider an inline `~high` tier pin. This is separate from automatic recovery after an API failure.
- **Dynamic command description.** Evaluate `command.describe` for `/router`.
- **Agents.** Evaluate Open on the tool row itself via `ToolUse`. The band currently needs a spawn record, so agents started while routing was off or by another plugin can be missing. Desktop buttons have no model colour.
- **Meter.** Compare `Progress` with the four SVG bars in `lib/ui/graphical/meter.mjs`.
- **Route line.** Consider the previous route, per-turn cost comparison, a detail card and a Policy control for `/router line`. Bound state growth: `$.state` has no delete, so each placed row keeps a record until session end.

## Packaging

- The marketplace clones tests and experiments too. Compare the published npm package with the GitHub source in a clean install; check the file list with `npm run pack:dry`.
- Check whether the npm allowlist needs `CHANGELOG.md` and developer docs.

## Tests and code quality

- `fitSegments` cannot shorten a first segment whose text parts are each no longer than the overflow (a route of short words in a window of about 14 columns); it draws the segment whole.
- Add deterministic concurrent-store tests for writers racing a trace reset, conflict merge or failed write. Single-writer reset and failure tests already exist.
- Pass a time zone to formatters so tests need not set `process.env.TZ`.
- Test hover spans as band model data instead of inferring them from `left` and absolute positioning.
- Split the large `hook-pane`, `hook-auto`, `auto-engine`, `config`, `panel` and view test files.
- **Hook file size.** A call-graph scan of `hooks/native-router.mjs` on 2026-12-13 (4,992 lines) found about 2.5% that can move to `lib/`: almost every function takes `$` or router state. The one candidate is `shadowProposal` (about 120 lines, built from `lib/` calls, covered by about 60 hook tests). Measure again before you propose a wider split.
