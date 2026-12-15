---
worth: later
where: hooks/native-router.mjs:4600
added: 2026-12-14
---
# an override during the cheaper-move turn is dropped

The watch opens when the turn finishes. A model switch or `/router off` during that same turn drops the sample instead
of counting an override.

Unknown: whether the counts stay thin enough for these samples to matter.
