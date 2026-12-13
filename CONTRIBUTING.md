# Contributing

This guide is for people and for AI coding agents. [AGENTS.md](AGENTS.md) is the short rule list; this file is the full one.

## What this is

Router is a Claude Code Mod: hooks that choose the model and effort of each turn. It has zero runtime npm dependencies. All engine calls live in `hooks/native-router.mjs`; the logic lives in `lib/`. Dev tools are installed under `tools/`, never at the repo root.

## Set up and commands

Needs Node 22 or newer (`engines`; CI runs 24.15.0) and `claude` on `PATH` for `validate`, `test:plugin` and `test:providers`. Run `npm run setup` once. It installs Biome and TypeScript into `tools/`. Never run `npm install` at the root: the plugin root keeps no lockfile, so Claude Code installs nothing with the plugin, and a test fails on a root lockfile.

To run the router from a checkout, start Claude Code in it with the directory as a local plugin and the full Haiku baseline model. Load only one copy of the router in a session:

```sh
claude --plugin-dir "$PWD" --model claude-haiku-5-5
```

In Claude Code, run `/plugin configure router` and save your classifier key in the sensitive plugin option. The Mod adds its status band and `/router` pane; no status-line setup or gateway environment variables are needed. The [user guide](docs/user-guide.md) covers the controls.

`npm run verify` runs the same checks as CI: `check`, `typecheck`, `test`, `pack:dry`, `validate` and `test:plugin`. `validate` and `test:plugin` load the Mod in the Claude Code engine, which refuses some faults that lint and unit tests miss. The pre-push hook runs it, so a push needs no separate run.

| Command                | What it checks                                                                          | When                          |
| ---------------------- | --------------------------------------------------------------------------------------- | ----------------------------- |
| `npm run setup`        | Installs Biome and TypeScript into `tools/` (`npm ci --prefix tools --ignore-scripts`) and sets `core.hooksPath` to `scripts/git-hooks` | Once per clone or worktree |
| `npm run verify`       | Everything CI runs, in order; the pre-push hook runs it                                 | Before pushing                |
| `npm run pr:check`     | CI's PR rules: a `lib/` or `hooks/` change adds a line under `## Unreleased`; only `release/*` sets the version | Before opening a PR |
| `npm run check`        | Biome lint and format; a warning fails                                                  | Before every commit           |
| `npm run typecheck`    | `tsc` over `lib/` and `hooks/`, `strictNullChecks`, `noUncheckedIndexedAccess`          | Before every commit           |
| `npm test`             | Unit tests (`test/*.test.mjs`, `experiments/mod-router/scripts/*.test.mjs`), 8 s each   | While you work               |
| `npm run test:ci`      | The same files with the CI reporter that annotates changed lines                        | Only to reproduce CI output   |
| `npm run test:plugin`  | Engine tests: `test/*.test.ts` run only here, through `claude plugin test`              | Before pushing                |
| `npm run validate`     | `claude plugin validate` on the plugin and marketplace manifests                        | Before pushing                |
| `npm run format`       | Rewrites formatting with Biome                                                          | When `check` reports format   |
| `npm run docs:images`  | Redraws `docs/*.svg` from the real renderers                                            | Only when the terminal UI changed |
| `npm run docs:desktop-images` | Redraws `docs/images/*.png` (desktop, VS Code and mobile band and pane) through headless Chrome | Only when the graphical UI changed |
| `npm run test:providers` | Real Claude Code and the Mod against a loopback Messages API; no credentials or paid calls | Before pushing a provider change |
| `npm run docs:modes`   | Rewrites the matrix in `docs/routing-modes.md`; `npm test` fails when it is stale        | After a change to modes or default routes |
| `npm run prices:check` | Compares `lib/prices.mjs` with each vendor's price page (`--write` rewrites it)          | When prices may have changed  |
| `npm run probe:results` | Regenerates `lib/probe-results.mjs` from the activity probe results                     | After a probe run             |
| `npm run pack:dry`     | `npm pack --dry-run`: what the package would ship                                       | Before pushing                |

`scripts/git-hooks/` holds `pre-commit` (staged Biome, ShellCheck, gitleaks) and `pre-push` (`verify`, gitleaks, and a check that `tools/` matches `tools/package.json`). `npm run setup` turns them on; they need `gitleaks` installed. A failing hook names the fix; don't skip it with `--no-verify`, because CI runs the same checks.

**Claude Code floor.** The minimum version is `MIN_CLAUDE_CODE` in `lib/config.mjs`, the one place it is written: tests and CI read it from there, so never repeat the number. CI installs exactly that build for `validate` and `test:plugin`. Never use an engine API that exists only in a newer build; `BACKLOG.md` lists what waits for a higher floor. `test:plugin` uses the `claude` on your `PATH`, so a green run on a newer build does not prove the floor.

## Architecture

Read [docs/architecture.md](docs/architecture.md) first, in particular Responsibilities and UI layout. The dependency direction is one way:

```
hooks/native-router.mjs  ->  lib/*.mjs  ->  lib/ui/model/  ->  lib/ui/terminal/ | lib/ui/graphical/
```

| You change                | Put it in                                                                                   |
| ------------------------- | ------------------------------------------------------------------------------------------- |
| A routing rule            | `lib/policy.mjs`, `lib/route.mjs`, `lib/activity.mjs`; docs in `docs/architecture.md`        |
| A config key              | `DEFAULTS` and validation in `lib/config.mjs`; document it in `docs/configuration.md`        |
| A `/router` word          | One row in `lib/subcommands.mjs`, one `case` in `runSubcommand` in the hook                  |
| A pane tab                | `lib/panel.mjs` tab table, a model in `lib/ui/model/`, a renderer in `terminal/` and `graphical/` |
| A band segment            | `lib/ui/model/band.mjs`; the band renderers only draw segments                               |
| A colour                  | `lib/ui/tokens.mjs`                                                                          |

Rules that keep the layers apart:

- `lib/` is pure: no `$`, no Node built-ins, `fetch`, `process` or timers (the hook passes them in; Biome refuses them in `lib/**`), no module state.
- `$` is never passed across an import. Every function that takes `$` lives in `hooks/native-router.mjs`; the engine does not follow `$` into an imported function (see the comment at the top of the hook).
- Models are plain data and renderers draw them. A renderer in `terminal/` or `graphical/` takes every fact from the model it draws, not from the loaded config or the `view` state; if it needs a fact, the model carries it. Shared constants such as `TIERS` may be imported.
- Every colour comes from `lib/ui/tokens.mjs`. A renderer that writes its own colour escapes the theme.
- A `ui.render` hook is pure: it writes no state while it draws.
- One source of truth per rule. `SUBCOMMANDS` feeds the command, its argument hint and its typeahead; add to the table, not to three places.

## Code style

- Biome formats: 2 spaces, single quotes, 120 columns (`biome.json`). Run `npm run format`.
- ESM `.mjs` with JSDoc types. `tsc` runs with `strictNullChecks` and `noUncheckedIndexedAccess`: no `!`, no `@ts-ignore`, avoid `any`, and model a value that can be missing as missing.
- Import Node built-ins with the `node:` prefix.
- A name says what the thing means. A comment says why, not what.
- No speculative options, flags or compatibility shims. Delete dead code; never comment it out. No `TODO` in place of in-scope work: put deferred ideas in `BACKLOG.md`.
- `biome-ignore` needs a one-line reason (see `lib/project-routing.mjs`).
- An error names the setting, never its value. Never log or show a key.

## Tests

- Name a test as a sentence of behaviour: `a resumed subagent keeps its first spawn's model`.
- One area per file, named after the unit: `test/<unit>.test.mjs`.
- A matrix is one `test()` per row, not a loop in one test.
- Use the helpers in `test/harness.mjs`: `harness()` (the engine stand-in), `recorder`, `quiet`, `find`, `texts`, `press`. Its element stubs refuse what the engine refuses; do not hand-roll your own.
- Mock only boundaries: network, files, clock, processes. Inject `now`; never wait on a real timer, and never depend on the time zone or machine load. A test with a real child process needs a generous deadline.
- A bug fix starts with a regression test that fails for the right reason. Run it before the fix and read the failure.
- Assert what a person sees: the label equals what pressing the button runs. Do not assert styling props.
- Goldens pin terminal output (`test/fixtures/ui-golden/*.txt`) and routing decisions (`test/fixtures/route-golden.json`). Change them only for an intended UI or routing change: `UPDATE_GOLDEN=1 node --test test/ui-golden.test.mjs test/route-golden.test.mjs`, and name the changed files in the PR.
- `test/*.test.ts` are engine tests, for what only the engine can refuse. They run under `npm run test:plugin`, not `npm test`.

## Lessons from review

- A label or doc that names a model must be tested against what actually runs. Pin labels went wrong more than once (`CHANGELOG.md` 1.25.0, Fixed).
- Fixing the quoted line is not enough. Search for the same construct everywhere.
- Measure through the hook before you assume a rule holds; a unit test of `lib/` does not prove what the engine does.
- `shownConfig` is the mode-adjusted display config. Do not read it where the configured route runs.
- `turn.start` also fires for subagents. Check `agentId` (the hook starts a main turn only when it is undefined).
- A resumed subagent's spawn can only be refused: it keeps the model of its first spawn.
- A workflow agent's own type does not apply: it is always `workflow-subagent` (`lib/subagents.mjs`).
- `$.store` is one JSON file per plugin: every `get`, `set`, `delete` and `keys` re-reads and parses all of it, and one plugin's store calls run one at a time. A store read in `ui.press`, `ui.render`, `session.start` or `turn.step` holds every other store call behind it, and a 3,000-key store once made `session.start` take 18 s. Keep reads off those paths, read in slices, and never scan every key per turn; `test/hook-store-calls.test.mjs` counts the calls.
- Model slots (routes, fallbacks, classifier pins, docs and tests) name only the newest model of each family. Replace a superseded model instead of keeping it beside the new one, and prefer another family's newest over an older model of the same family. Model IDs that Claude Code itself sends stay as the engine sends them.

## Pull requests

- Branch from `main` (a `git worktree` is fine). One concern per PR; small commits with conventional prefixes (`fix:`, `feat:`, `docs:`, `test:`, `refactor:`) and a body that says why.
- The pre-push hook runs `npm run verify`; `npm run pr:check` runs the PR rules below before you open the PR.
- A user-visible change adds a line to `CHANGELOG.md` under `## Unreleased` (create it if absent), in the user's words. The `PR rules` workflow fails a `lib/` or `hooks/` change without a new line there; label the PR `skip-changelog` only when users cannot see the change. Don't bump the version: the same workflow refuses a version change off a `release/*` branch, and the maintainer cuts releases.
- Update the docs your change makes stale: [user guide](docs/user-guide.md), [configuration](docs/configuration.md), [architecture](docs/architecture.md).
- Run `npm run docs:images` only when the terminal UI changed, and commit the changed `docs/*.svg`. Run `npm run docs:desktop-images` only when the graphical UI changed (`lib/ui/graphical/`, `lib/ui/model/`), and commit the changed `docs/images/*.png`; it needs Chrome (`CHROME` names the binary) and ImageMagick to shrink the PNGs.
- CI runs four jobs, each with annotations on the changed lines: `Lint (biome)`, `Types (tsc)`, `Unit tests (node --test)`, `Plugin (validate and engine tests)`; the `PR rules` workflow adds `PR rules (changelog, version)`. Fork PRs need a maintainer to approve the first run.
- Never push to `main`. gitleaks in both git hooks refuses secrets, and `test/plugin-root.test.mjs` refuses a root lockfile.

## Releases

The maintainer cuts releases; an agent prepares one only when asked. `scripts/release.mjs` edits local files and prints the outward commands, so each push, merge and tag stays the maintainer's call.

1. Make a worktree on `release/X.Y.Z` from `origin/main` and run `npm run setup` in it.
2. `npm run release -- prepare X.Y.Z` dates `## Unreleased` in `CHANGELOG.md` and sets the version in `package.json` and `.claude-plugin/plugin.json`. It refuses when another release PR is open: two sessions once released 1.25.1 and 1.26.0 at the same time.
3. Commit `Release X.Y.Z`, push, and open the PR. Merge it as a merge commit: `gh pr merge <n> -R alexei-led/claude-router --merge`.
4. `npm run release -- tag X.Y.Z` prints the signed-tag command for the merge commit and the tag push. Push the tag from the release worktree: the pre-push hook needs that worktree's current `tools/`.
5. `release.yml` checks that the tag is on `main`, matches `package.json` and has a dated `## X.Y.Z (YYYY-MM-DD)` section, then publishes to npm and GitHub. `npm run release -- wait X.Y.Z` waits up to 10 minutes for npm; the run log's early `E404 No match found` is its pre-publish check, not a failure.

Don't merge a content PR into `main` while a release PR from an older `main` is open.

## Pointers

Start with the [architecture](docs/architecture.md), then the [user guide](docs/user-guide.md) and [configuration](docs/configuration.md). Coding agents start with [AGENTS.md](AGENTS.md).

- [User guide](docs/user-guide.md): install, use the controls, read the panel, and troubleshoot.
- [Providers](docs/providers.md): provider names, router files, built-in defaults, and custom profiles.
- [Configuration](docs/configuration.md): router-file settings, classifier keys, cache policies, and migrations.
- [Architecture](docs/architecture.md): Mod event flow, state, safeguards, and runtime boundaries.
- [Activity routing](docs/activity-routing.md): the default matrix by activity, why each cell, and how to change or turn it off.
- [Routing modes](docs/routing-modes.md): `cost`, `balanced` and `quality`, where the mode comes from, and every decision per mode.
- [Native router details](docs/native-router.md): panel semantics, tuning, and accepted limits.
- [Automatic routing engine](docs/auto-engine.md): the opt-in `auto` engine's inputs, rules and limits.
- [Model evidence](docs/evidence.md): benchmark data and probes behind the `auto` engine's capability map.
- [Provider experiments](docs/provider-experiments.md): MiniMax, MiMo and Kimi evidence behind the default routes.
- [Evaluation](docs/evaluation.md): limits, text-free trace export and replay, and the paired benchmark proposal.
- [Changelog](CHANGELOG.md): user-visible changes by version.
