---
worth: later
where: hooks/native-router.mjs:3360
added: 2026-12-13
---
# the band omits agents that have no spawn record

`runningAgents` lists only agents that Router recorded at spawn. An agent started while routing was off, or by another
plugin, can be missing from the band while it runs.

Unknown: whether a row without a routing decision is useful there, since Claude Code's own list shows those agents.
