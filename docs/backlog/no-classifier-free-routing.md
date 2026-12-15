---
worth: yes
where: lib/policy.mjs:19
added: 2026-12-14
---
# routing without a classifier is not an explicit choice

P0. Without a usable classifier Router ends in `classifier-unavailable` and returns to the session model. Make local
rules a choice of their own, distinct from a missing key or an outage: pins, task signals and a baseline for unknown
work. It must make no classifier call at all, including background reviews and subagent starts.

The paired benchmark wants this as a comparison arm (`paired-benchmark-not-run`).
