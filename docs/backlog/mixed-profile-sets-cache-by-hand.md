---
worth: yes
where: lib/config.mjs:336
added: 2026-12-15
---
# a mixed profile prices non-Claude models as Claude until each one sets its cache

In a profile with Claude's `explicit` cache, a DeepSeek, GLM, Kimi or GPT model without its own `cache` gets Claude's
write premium, so Router overestimates a switch to it up to twice. Nothing warns about it: on 2026-12-15 five of five
mixed profiles on one Mac had it, and so did the GLM example in `docs/configuration.md`. Three weeks of replies from
Valar, Codex and DeepSeek reported no cache-write tokens.

Router could treat a model whose ID names no Claude model as `automatic` when the profile's cache is `explicit` and the
model sets no `cache`. A fix must keep a `cache` the user wrote, Claude IDs with a gateway or cloud prefix (Bedrock,
Vertex), and a custom alias whose ID says nothing. A warning in the pane is the smaller version. It changes prices for
existing profiles, so it needs a CHANGELOG line.
