---
worth: yes
where: hooks/native-router.mjs:1644
added: 2026-12-14
---
# an override lasts one turn or the whole session

P1. Let a mode, profile or model apply across turns until the developer clears it, and show that it is active. A
one-turn pin wins over it, and then the task override resumes. Measure task boundaries before adding any automatic
expiry.

Easier after `pin-cannot-name-a-model` and `no-named-routing-profiles`.
