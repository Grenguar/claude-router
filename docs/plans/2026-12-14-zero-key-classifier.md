# Zero-key classifier spike

## Question and verdict

Can Router classify with the Claude Code session's credentials, without a separate classifier key?
**Conditional go for a 1.41 prototype; no default change yet.** The floor binary contains the model-call implementation, but its exact public contract and runtime behavior at the floor remain unverified. Validate those, privacy, recursion, quality and latency before shipping. Local Ollama remains an explicit zero-key option, not an automatic default.

## Facts and sources

- The floor is Claude Code **2.1.332** ([config](../../lib/config.mjs)); static `strings` inspection of the published npm platform binary `@anthropic-ai/claude-code-darwin-arm64@2.1.332` found `$.model.complete`, `model.classify`, `model.complete deadline reached`, and `timeoutMs must be a positive integer of milliseconds`. This establishes implementation symbols, **not** the public type declarations or actual runtime behavior. The floor binary was not executed.
- The Mod API reference shipped with **2.1.346**, not the floor, says `$.model.complete({ model, prompt })` runs "on the session's own client" and "What these calls cost is billed to the session's credentials" (plugin-authoring `reference.md`, “model” section). Its generated `claude-code.d.ts` describes "Completions through the session's own client and credentials" and supports `timeoutMs`, an abort `signal`, and a JSON `schema`; unsupported providers may receive no schema, so validate the answer. Do not assume every 2.1.346 option exists on 2.1.332.
- The same current reference says the call is heard as `model.complete`; it does not establish whether Router's own `turn.*` or `agent.*` hooks fire at the floor. Recursion and recording effects: **not known**. Desktop availability at the floor: **not known**.
- Plan usage versus API-key billing: the current reference says session credentials, but the exact subscription accounting and any eligibility limits are **not verified**. Latency, fastest available model, schema enforcement and billing: **not measured**. No paid call or live session was made.
- Session credentials do not necessarily mean Anthropic: a configured provider or gateway can receive the text. With first-party Claude, classifier text goes to the same provider as the session, not a separate third-party classifier. Preserve masking by constructing all classifier text through `stateOf` after 1.40's redaction change; pattern masking is not a guarantee.
- Existing Ollama needs no key by default, but requires a running server and a pulled model ([configuration](../configuration.md#ollama)). Its default timeout is 5 seconds; cold model loading can exceed it and Router keeps the baseline. Route and activity can require two requests. Reachability alone does not prove the configured model is installed, local, compatible or warm. Startup probe cost: **not measured**; no auto-selection or probe currently proposed for 1.40.

## 1.41 sketch

1. Start with an engine test calling `$.model.complete` in `test:plugin`, which CI runs on exactly `MIN_CLAUDE_CODE`; verify the floor contract, deadline and abort semantics before product code depends on it. In an isolated, trusted scratch session, test desktop and terminal, hook events and recursion, first-party subscription and key accounting, and fallback on failure. Get maintainer approval through TM before any live run in a new folder or billed request.
2. Measure short structured route answers and p50/p95 latency on the fastest allowed model, including cold and failure cases; evaluate routing quality against the existing classifier and validate every response. Respect provider routing and masking; fail closed to the existing baseline.
3. Only if those gates pass, design opt-in session-credential classification without a separate key. Otherwise retain explicit Ollama setup; measure bounded detection and cold-start costs before considering automatic selection. No floor raise is justified by symbol presence alone.
