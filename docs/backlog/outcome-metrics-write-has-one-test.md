---
worth: later
where: hooks/native-router.mjs:3153
added: 2026-12-14
---
# one test guards the metrics write with activity routing off

Only `test/hook-store-calls.test.mjs` checks that a turn with activity routing off writes metrics once per outcome turn.

The condition: add a test when a change touches `recordFinishedTurn`. Until then the one test is enough.
