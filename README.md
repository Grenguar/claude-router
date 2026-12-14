# Claude Model Router

[![CI](https://github.com/alexei-led/claude-router/actions/workflows/ci.yml/badge.svg)](https://github.com/alexei-led/claude-router/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

**For Claude Code users with mixed work: each turn gets a fitting model and effort, picked automatically and shown above your prompt.**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/desktop-band-annotated-dark.png">
  <img src="docs/images/desktop-band-annotated-light.png" alt="The desktop Router band with a label under each part: the tier meter; model and effort, Opus 5.5 xhigh; activity, code; reason, clearly stronger; routing mode, balanced; the context and cache readings; and the Pin to a tier and Router controls." width="900">
</picture>

```mermaid
flowchart TB
  P["Prompt: “why does this test fail?”<br/>Classifier returns tier + activity"] --> C["Build eligibility from context,<br/>availability, holds and policy"]
  C --> E{"Engine"}
  E -->|Table · default| T["Configured tier/activity route"]
  E -->|Auto · opt-in| A["Rank eligible candidates<br/>by demand + mode"]
  E -->|Shadow · opt-in| S["Table route after its gates;<br/>Auto proposal is comparison only"]
  T --> G["Engine policy and move gates"]
  A --> G
  G --> R["Actual request"]
  S --> R
  R --> O["Band, decisions and<br/>optional Shadow trace"]
```

Eligibility filters candidates before Auto ranks them; a selected target still needs ordinary move evidence. Table applies its own route and move policy. Shadow sends the Table route and records an Auto proposal. The example prompt goes to the classifier you choose; Router does not proxy model requests.

_Illustrative example._

## Quick start

You need a Claude Code version at or above `MIN_CLAUDE_CODE` in [`lib/config.mjs`](lib/config.mjs) (on an older one the router names that minimum and keeps Claude's model), and credentials for one [classifier](#classifiers-and-privacy) or a local [Ollama](https://ollama.com) model.

```sh
claude plugin marketplace add alexei-led/claude-router
claude plugin install router@alexei-led-claude-router
claude --model claude-haiku-5-5
```

In Claude Code, run `/plugin configure router` and save the credentials. Jev is the default classifier; to use another, select it on the **Classifier** tab of the `/router` pane. Before the first turn, the band above the prompt shows a dim tier meter, the model, `ready` and the routing mode, such as `balanced`. Send a prompt. `/router off` stops routing. [Desktop app and VS Code set-up](docs/user-guide.md#start-a-session).

### From defaults to Auto

Table remains the default. Shadow compares without changing the Table request; Auto changes live selection only when explicitly enabled. Engine selection persists as a project/profile override and applies from the next turn. For safe setup, rollback, tuning and trace limits, follow the [user guide](docs/user-guide.md#choose-a-routing-path).

## See where your turns went

<table>
<tr>
<td width="50%" valign="top">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/desktop-pane-now-dark.png">
  <img src="docs/images/desktop-pane-now-light.png" alt="The Now tab: the current route, next-turn effort and a pin button per tier, plan usage bars, context and cache, and this session's cost against no routing with a strip of replies by tier.">
</picture>

_Now: the current route and why, next-turn controls, plan usage, context and this session. Sample data._

</td>
<td width="50%" valign="top">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/desktop-pane-usage-summary-dark.png">
  <img src="docs/images/desktop-pane-usage-summary-light.png" alt="The top of the Usage tab: period buttons with 7 days selected, and a summary of estimated cost against no routing for the main conversation and the subagents.">
</picture>

_Usage: estimated cost against no routing for the same tokens. Sample data, not a measured saving._

</td>
</tr>
</table>

Anthropic defaults: Haiku 5.5 for the `micro` and `low` tiers, Opus 5.5 for `medium` and `high`; some kinds of work use Sonnet 5.5 or Haiku instead. [All routes](docs/activity-routing.md#the-default-matrix).

The Classifier tab shows how often a cheaper route went back up, including when you raised it, and counts interruptions separately.

Savings and answer quality are not measured; costs shown are list-price estimates. [Evaluation](docs/evaluation.md).

## Control it

| To                                                  | Do                                                                                       |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Open the pane                                       | `/router`, or **Router** on the band                                                     |
| Turn routing on or off                              | `/router on`, `/router off`                                                              |
| Pin the next turn to a tier                         | `/router pin <micro\|low\|medium\|high>`, or the pin control                             |
| Lean cheaper or stronger                            | `/router mode cost\|balanced\|quality`                                                   |
| Change effort on the last served model for one turn | `/router effort up\|down` (or `cancel`)                                                  |
| Move one turn from the prompt                       | Start it with `morethink`, `highthink`, `maxthink`, `lessthink`, `lowthink` or `nothink` |
| See why each turn ran where it did                  | `/router decisions`                                                                      |

## Classifiers and privacy

| Classifier                                            | Credential                          | Prompt text goes to   |
| ----------------------------------------------------- | ----------------------------------- | --------------------- |
| Jev, the default ([typesafe.ai](https://typesafe.ai)) | Jev API key                         | typesafe.ai           |
| Clef 2, Clef Flash, Clef Omni                         | Cloudflare API token and account ID | Cloudflare            |
| OpenAI, `gpt-6-luna`                                  | OpenAI API key                      | OpenAI                |
| Valar Joey, Valar Elephant                           | Valar API key with Decisions access | api.valarhq.ai        |
| Ollama                                                | None by default                     | This machine by default |

Only the active classifier receives text. See [what Router sends and when](docs/architecture.md#request-flow). The table lists default destinations; a trusted profile can override them. Router masks [recognized secret patterns](docs/configuration.md#classifier-secret-redaction) by default, but can miss secrets, including fragments of clipped tokens.

## Go further

**Several providers in one session:** use [claude-proxy](https://github.com/alexei-led/claude-proxy), one local Anthropic API endpoint for Claude Code and multiple native model providers. With it and the `model-proxy` profile, one session can route turns across providers and mix your Claude subscription with API-key providers such as DeepSeek. It is a separate, optional program; the router itself does not proxy traffic. [Mix providers](docs/providers.md#mix-anthropic-and-deepseek-with-model-proxy).

- [Controls: pins, modes, prompt keywords, decisions](docs/user-guide.md#change-routing)
- [Classifiers: where your prompt text goes](docs/configuration.md#classifiers)
- [Other providers](docs/providers.md) (DeepSeek, z.ai, MiniMax, MiMo, Kimi, custom) and [routing engines](docs/configuration.md#routing-engine)
- [Architecture](docs/architecture.md) · [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md)
