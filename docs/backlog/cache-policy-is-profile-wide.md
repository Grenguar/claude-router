---
worth: yes
where: lib/config.mjs:138
added: 2026-12-14
---
# one cache policy covers every model in a profile

P0. `cache.mode` and `cache.effortScope` apply to the whole profile, so a mixed profile prices some models wrongly. Let
a model override the mode, the write costs and the sharing across efforts (`lib/cost.mjs:17`). In a mixed profile,
compare the warm incumbent with a cold switch. Keep "unknown reuse" distinct from a miss.
