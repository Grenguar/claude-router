---
worth: yes
where: hooks/native-router.mjs:5072
added: 2026-12-15
---
# a cancelled `/model` turns routing off

Typing `/model` turns routing off even when the person keeps their model. Seen live on 2.1.347: **No, go back** in the
"Switch model?" dialog, and Esc in the picker. The model stays, the band says `routing off`, and an open cheaper move
counts as `by you` in **Cheaper → back up**.

The `command.run` hook treats the command as a choice, but the call returns before the person answers: it settled in
14 ms with the dialog still open. After **Yes**, `classic.PostModelSwitch` ran. That event could decide instead, with
`command.run` only marking that a person, not a plugin, typed `/model`.

Check first on `MIN_CLAUDE_CODE`: that the event runs there for a confirmed `/model`, and which `source` it carries. The
live log did not show the source.
