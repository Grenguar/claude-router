---
worth: yes
where: lib/ui/model/classifier.mjs:272
added: 2026-12-14
---
# the Cheaper → back up bar can pass 100%

**Delete history** in another session can empty the metrics record while an outcome still lands. Escalated plus
overridden can then exceed moves, and `verdictBar` divides without a clamp, so the pane shows more than 100%.

Fix the count or the bar, with a regression test. Clamping alone hides outcomes that have no move.
