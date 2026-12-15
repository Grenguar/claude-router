---
worth: yes
where: lib/subcommands.mjs:41
added: 2026-12-14
---
# a one-turn pin takes a tier, not a model and effort

P0. Let the developer pin an exact model and effort for one turn. Keep it through tool calls, then return to automatic
routing. When the pin cannot run (a hold, the window, history boundaries), say why instead of silently running another
model.
