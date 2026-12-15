---
worth: yes
where: lib/evidence.mjs:387
added: 2026-12-15
---
# `deepseek-flash` evidence rates the 1017 build, but the API now serves 1214

The bundled `deepseek-flash` entry (checked 2026-11-22) aliases `deepseek-ai/DeepSeek-V4.1-Flash-1017`. Since 2026-12-14 DeepSeek's API alias `deepseek-flash` serves V4.1 Flash 1214 (model-cards `deepseek/deepseek-v4.1-flash-1214/source-evidence.md`), so `ce deepseek` and the model-proxy profiles are rated with the older build's numbers. Synthetic serves both builds under separate `hf:` IDs.

DeepSeek's own card (Claude Code harness) reports 1214 / 1017: Terminal-Bench 4.1 61.1 / 39.2, SWE-sweep 13.1 / 4.9, OSWorld V2.1 83.3 / 74.9; on the same card Kimi K3.1 Pro scores 68.2 and Opus 5.5 66.4 on Terminal-Bench 4.1. The price is unchanged. These are vendor numbers only.

MiniMax M4 (released 2026-12-03, the `minimax` provider default) has no entry either; its vendor report gives Terminal-Bench 4.1 56.6.

`lib/evidence.mjs` is generated from the dated snapshots in `data/evidence/`, which have no 1214 or M4 rows, so a fix needs a newer snapshot run, not a hand edit. Until then the 1017 rating understates 1214, which makes Auto escalate past it more than the evidence suggests.
