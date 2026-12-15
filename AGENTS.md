# Agent guide

Router is a Claude Code Mod with zero runtime dependencies: `hooks/native-router.mjs` holds the engine calls, `lib/` the pure logic. The hook is over 5,000 lines: search it with grep and read line ranges. [CONTRIBUTING.md](CONTRIBUTING.md) has the layering, test conventions and lessons from review; read the section your change touches.

- Run `npm run setup` once per clone. Worktrees install their own tools. Never run `npm install` at the root.
- Run `npm test` while you work. `git commit` fixes the format and checks lint and types; `git push` runs all of CI. Fix a failure rather than skip the hook.

What no tool checks:

- Functions that take the engine's `$` stay in the hook file, because the engine does not follow `$` across an import. `lib/` keeps no module state, so it is tested without the engine.
- `ui.render` writes no state. Renderers draw only the model they get, with colours from `lib/ui/tokens.mjs`.
- No engine API newer than `MIN_CLAUDE_CODE` (`lib/config.mjs`). CI tests on that build; a local pass on a newer `claude` proves nothing.
- A bug fix starts with a failing regression test built on `test/harness.mjs`, whose stubs refuse what the engine refuses.
- Regenerate goldens (`UPDATE_GOLDEN=1`) only for an intended change, and name them in the PR.
- Write CHANGELOG lines in the user's words.
- Errors and logs name a setting, never its value.
