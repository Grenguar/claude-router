# Agent guide

Router is a Claude Code Mod with zero runtime dependencies: `hooks/native-router.mjs` holds the engine calls, `lib/` the pure logic. The hook is about 5,000 lines: search it with grep and read line ranges. [CONTRIBUTING.md](CONTRIBUTING.md) has the commands, layering, test conventions and lessons from review; read the section your change touches.

- `npm run setup` once per clone or worktree: it installs `tools/` and turns on the git hooks. A root `npm install` would make Claude Code install packages with the plugin.
- `npm test` while you work. Pre-push runs `npm run verify` (all of CI) and gitleaks; fix a failure rather than skip it. `npm run pr:check` runs the PR rules: a `lib/` or `hooks/` change adds a line under `## Unreleased`, and only `release/*` sets the version.

What no tool checks:

- Functions that take the engine's `$` stay in the hook file, because the engine does not follow `$` across an import. Biome refuses Node built-ins, `process`, `fetch` and timers in `lib/`; `lib/` also keeps no module state, so it is tested without the engine.
- `ui.render` writes no state. Renderers draw only the model they get, with colours from `lib/ui/tokens.mjs`.
- No engine API newer than `MIN_CLAUDE_CODE` (`lib/config.mjs`). CI tests on that build; a local pass on a newer `claude` proves nothing.
- A bug fix starts with a failing regression test built on `test/harness.mjs`, whose stubs refuse what the engine refuses.
- Regenerate goldens (`UPDATE_GOLDEN=1`) only for an intended change, and name them in the PR.
- Write CHANGELOG lines in the user's words; label `skip-changelog` only when users cannot see the change.
- Errors and logs name a setting, never its value.
