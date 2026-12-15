---
worth: yes
where: lib/route.mjs:1039
added: 2026-12-15
---
# Synthetic's missed input is counted and priced twice

Synthetic (`api.synthetic.new/anthropic`, through `claude-proxy`) returns the same number in `input_tokens` and
`cache_creation_input_tokens`. Seen on 2026-12-15 in every `hf:deepseek-ai/DeepSeek-V4.1-Flash-1214` reply checked, for
example input 517, read 29,095, creation 517, then input 143, read 29,580, creation 143. The next read shows that the
prompt held input + read, not input + read + creation.

Router adds the three counters, so the context estimate is too high by the missed tokens (a first 29K turn reads as
58K), and `requestUsd` in `lib/savings.mjs` charges the miss twice. A long session hardly shows it; a cold start costs
double on the **Usage** tab and in the band.

A fix must keep real writes: Anthropic reports input and creation as separate tokens, and so did the direct Kimi API in
the same logs. Equal non-zero counts on a model with an `automatic` cache are a hint, not proof. Check first whether
Synthetic or `claude-proxy` repeats the number; if it is the proxy, fix it there.
