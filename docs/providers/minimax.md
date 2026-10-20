---
summary: "Use MiniMax M3.1 Flash and M3 in OpenClaw"
read_when:
  - You want MiniMax models in OpenClaw
  - You need MiniMax setup or endpoint guidance
title: "MiniMax"
---

# MiniMax

The bundled MiniMax API-key provider defaults to **MiniMax-M3.1-Flash**, followed by
**MiniMax-M3** in its ordinary text catalog. Saved model selections and explicit legacy
or custom model definitions remain available. Image generation, media understanding,
browser sessions, and subscription authentication have separate capabilities.

## Configure with the wizard

```bash
openclaw setup --wizard --auth-choice minimax-global-api
# Or select the CN API endpoint:
openclaw setup --wizard --auth-choice minimax-cn-api
```

API-key onboarding uses the Anthropic-compatible endpoint. OAuth retains its existing
subscription catalog; public API availability does not establish model entitlement for
an OAuth account or domestic Coding Plan. Check your account's plan before selecting a
model manually. This change does not add browser model availability.

## Model catalog

| Model ID             | Context window | Maximum output | Input declaration | Thinking             |
| -------------------- | -------------: | -------------: | ----------------- | -------------------- |
| `MiniMax-M3.1-Flash` |      1,000,000 |        524,288 | Text and image    | Adaptive only        |
| `MiniMax-M3`         |      1,000,000 |        131,072 | Text and image    | Adaptive or disabled |

The input declaration reflects the agent runtime's text and image support. It does not
remove video support from the upstream API or change separate media providers.

Flash always uses adaptive thinking. The request wrapper maps disabled or absent
thinking to adaptive and accepts effort `low`, `medium`, `high`, `xhigh`, or `max`
(default `max`). Unsupported effort values, including `none`, use `max`. The protocol
fields are `output_config.effort` for Messages, `reasoning_effort` for Chat Completions,
and `reasoning.effort` for Responses. Flash requests omit `service_tier` and
`reasoning_split`.

M3 thinking defaults depend on the protocol: Messages defaults off and Chat Completions
defaults on. The Messages wrapper translates enabled thinking to adaptive without a
fixed token budget; explicitly disabled M3 thinking remains disabled.

## Manual API-key configuration

```json5
{
  agents: {
    defaults: {
      model: { primary: "minimax/MiniMax-M3.1-Flash" },
      models: {
        "minimax/MiniMax-M3.1-Flash": { alias: "minimax" },
        "minimax/MiniMax-M3": { alias: "minimax-m3" },
      },
    },
  },
  models: {
    mode: "merge",
    providers: {
      minimax: {
        baseUrl: "https://api.minimax.io/anthropic",
        apiKey: "${MINIMAX_API_KEY}",
        api: "anthropic-messages",
        authHeader: true,
        models: [
          {
            id: "MiniMax-M3.1-Flash",
            name: "MiniMax M3.1 Flash",
            reasoning: true,
            input: ["text", "image"],
            cost: { input: 0.15, output: 0.6, cacheRead: 0.015, cacheWrite: 0 },
            contextWindow: 1000000,
            maxTokens: 524288,
          },
        ],
      },
    },
  },
}
```

## Region and protocol endpoints

| Region | Protocol         | `baseUrl`                            | `api`                |
| ------ | ---------------- | ------------------------------------ | -------------------- |
| Global | Messages         | `https://api.minimax.io/anthropic`   | `anthropic-messages` |
| Global | Chat Completions | `https://api.minimax.io/v1`          | `openai-completions` |
| CN     | Messages         | `https://api.minimaxi.com/anthropic` | `anthropic-messages` |
| CN     | Chat Completions | `https://api.minimaxi.com/v1`        | `openai-completions` |

The Messages client appends `/v1/messages`; the Chat Completions client appends
`/chat/completions`. Native Flash Responses is documented at the global
`https://api.minimax.io/v1/responses` endpoint. The existing default remains Messages;
regional and gateway Responses availability must be verified separately. Responses
clients must retain complete client-side history because server-side conversation
storage and previous-response references are not supported.

## Gateway catalogs

The bundled catalogs retain provider-specific IDs and limits from
[OpenRouter](https://openrouter.ai/api/v1/models) and
[models.dev](https://models.dev/api.json), checked on 2026-10-20:

| Provider     | Flash ID / output limit                     | M3 ID / context / output                   |
| ------------ | ------------------------------------------- | ------------------------------------------ |
| OpenRouter   | `minimax/minimax-m3.1-flash:free` / 524,288 | `minimax/minimax-m3` / 1,048,576 / 512,000 |
| OpenCode Zen | `minimax-m3.1-flash-free` / 512,000         | `minimax-m3` / 512,000 / 128,000           |
| OpenCode Go  | `minimax-m3.1-flash-free` / 512,000         | `minimax-m3` / 1,000,000 / 131,072         |

Flash has 1,000,000 context on these gateways. Free gateway variants have zero listed
input/output costs. OpenRouter uses its `reasoning` object; OpenCode Flash and Zen M3
use Chat Completions, while Go M3 uses Messages. Gateway routing and pricing may change.

## Pricing

Catalog costs are USD per million tokens:

| Model                                 | Input | Output | Cache read | Cache write   |
| ------------------------------------- | ----: | -----: | ---------: | ------------- |
| MiniMax M3.1 Flash                    | $0.15 |  $0.60 |     $0.015 | Not published |
| MiniMax M3, standard up to 512K input | $0.30 |  $1.20 |      $0.06 | Not published |

The numeric schema uses `cacheWrite: 0` for an unpublished price; this is not a claim
that cache writes are free. M3 standard pricing above 512K input is $0.60/$2.40/$0.12;
priority pricing is 1.5 times standard. Flat catalog estimates cannot represent these
tiers. Flash does not accept the priority service tier.

Official references:

- [Models](https://platform.minimax.io/docs/guides/models-intro.md)
- [Pricing](https://platform.minimax.io/docs/guides/pricing-paygo)
- [Responses](https://platform.minimax.io/docs/api-reference/responses-create.md)
