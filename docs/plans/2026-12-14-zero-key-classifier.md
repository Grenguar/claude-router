# Zero-key classifier spike

## Question and verdict

Can Router classify with the Claude Code session's credentials, without a separate classifier key?
**Conditional go for a 1.41 prototype; no default change yet.** The floor binary contains the model-call
implementation, but its exact public contract and runtime behavior at the floor remain unverified. Validate
those, privacy, recursion, quality and latency before shipping. Local Ollama remains an explicit zero-key option,
not an automatic default.

## Facts and sources

- The floor is Claude Code **2.1.332** ([config](../../lib/config.mjs)). `npm pack` downloaded the published
  `@anthropic-ai/claude-code-darwin-arm64@2.1.332` tarball into session scratch. Static `strings` inspection of
  its `package/claude` found `$.model.complete`, `model.classify`, `model.complete deadline reached`, and
  `timeoutMs must be a positive integer of milliseconds`. This establishes implementation symbols, not the
  public type declarations or runtime behavior. Execution was denied; the binary was not run.
- To reproduce the doc lookup, invoke `/plugin-authoring` on **2.1.346** and use the extracted skill directory
  it names: `plugin-authoring/reference.md:305` says `$.model.complete` runs "on the session's own client" and
  "What these calls cost is billed to the session's credentials". The file is read from the bundled skill,
  not from this repo. The build-generated `plugin-authoring/types/claude-code.d.ts:3613–3649` describes
  "Completions through the session's own client and credentials". It documents `timeoutMs`, an abort `signal`,
  and JSON `schema`; the reference says unsupported providers receive no schema. These are not floor contracts.
- The same **2.1.346** declarations (`types/claude-code.d.ts:3704–3725` under `plugin-authoring`) document
  `$.model.classify` as a public helper: it picks one label and defaults to the engine's small fast model. It
  returns a label, not the structured advice Router needs to evaluate, so test `complete` first.
- The current reference documents the `model.complete` hook. Whether Router's own `turn.*` or `agent.*` hooks
  fire at the floor, and whether the call works in Desktop at the floor: **not known**.
- Exact subscription accounting, API-key billing and eligibility limits at the floor are **not verified**.
  Latency, fastest available model, schema enforcement and billing: **not measured**. No paid call or live
  session was made.
- Session credentials do not necessarily mean Anthropic: a configured provider or gateway can receive the text.
  With first-party Claude, classifier text goes to the session's provider, not a separate classifier. Build
  all classifier text through `stateOf` after 1.40's redaction change; pattern masking is not a guarantee.
- Existing Ollama needs no key by default, but needs a running server and a pulled model
  ([configuration](../configuration.md#ollama)). Cold loading can exceed the 5-second default timeout. A turn
  without advice normally keeps the incumbent route; after three consecutive qualifying no-advice turns, or at
  once if the classifier is paused, Router returns to the session model with `classifier-unavailable` when
  eligible (see **Outage** in [architecture](../architecture.md)). Route and activity can require two requests.
  Reachability alone does not prove the chosen model is installed, local, compatible or warm. Startup probe
  cost: **not measured**. No auto-selection or probe is proposed for 1.40.

## 1.41 sketch

1. Test `$.model.complete` in `test:plugin`, which CI runs on exactly `MIN_CLAUDE_CODE`. Verify the floor contract,
   deadline and abort before product code depends on them. In isolated scratch sessions, check Desktop and
   terminal, hook recursion, first-party subscription and key accounting, and failure handling. Get the
   maintainer's approval before any live run in a new folder or billed request.
2. Measure p50/p95 latency for short structured route answers on the fastest allowed model, including cold and
   failure cases. Compare routing quality to the existing classifier and validate each response. Preserve provider
   boundaries, masking and existing no-advice behavior.
3. Only if those gates pass, design opt-in session-credential classification. Otherwise keep Ollama explicit;
   measure bounded detection and cold-start costs before considering auto-selection. No floor raise is justified
   by symbol presence alone.
