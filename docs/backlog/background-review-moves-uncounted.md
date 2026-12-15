---
worth: later
where: hooks/native-router.mjs:2525
added: 2026-12-14
---
# a cheaper move by a background review is not counted

Only the first decision of a turn can start a watch (`advanceDown` in `lib/activity-stats.mjs`), so a mid-turn review
that moves to a cheaper route adds nothing to **Cheaper → back up**. The bar undercounts moves.

Unknown: how common such moves are. The decision records can tell.
