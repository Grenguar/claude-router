---
worth: later
where: hooks/native-router.mjs:1813
added: 2026-12-16
---
# `effortSplitsCacheOf` takes a custom `ANTHROPIC_BASE_URL` as proof that effort splits the cache

`effortSplitsCacheOf` sets `config.effortSplitsCache` when a custom `ANTHROPIC_BASE_URL` is set, so Router prices an effort
change as a cache miss on a gateway. The check on Claude Code 2.1.348 (`experiments/fork-effort-check/README.md`, branch
`research/fork-effort-check`) shows that the base URL does not change how Claude Code states effort:

- It always sends the top-level `output_config.effort`. For 5.x Claude models, with the experimental betas on, it also sends
  per-message rows `{role: "system", content: [], output_config: {effort}}` and the beta `per-turn-control-2026-07-01`. What
  decides the rows is the model and `CLAUDE_CODE_DISABLE_EXPERIMENTAL_BETAS`, not the login and not the base URL. A loopback
  URL, `http://api.anthropic.com` and no base URL gave the same rows and the same top-level values.
- Opus 4.8, Kimi and GLM ids, and any model with the experimental betas off, get the top-level value only.

So the base URL alone is a weak signal. A gateway that receives a 5.x model id gets per-message rows and may or may not honor
them; whether the provider keys its cache on the rows or on the top-level value cannot be seen from the client.

What would settle it is one real call per provider, with `usage` read from the reply:

1. Send a turn at `medium` with a cacheable prefix; note `cache_creation_input_tokens`.
2. Send a second request with the same prefix and a different effort, once as a new top-level value with no row, once with a
   per-message row and the same top-level value. Read `cache_read_input_tokens` of each.
3. A read of the prefix means effort does not split the cache for that way of stating it; a full write means it does.

Do not change `effortSplitsCacheOf` before this: the current rule is cautious (it may price a hit as a miss), and a rule built
on the rows alone could price a miss as a hit on a gateway that keys on the top-level value.
