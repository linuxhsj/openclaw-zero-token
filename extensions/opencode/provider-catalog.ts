import type { ModelDefinitionConfig } from "openclaw/plugin-sdk/provider-model-shared";

// Gateway-specific limits from models.dev's opencode catalog.
export const MINIMAX_GATEWAY_MODELS: ModelDefinitionConfig[] = [
  {
    id: "minimax-m3.1-flash-free",
    name: "MiniMax M3.1 Flash Free",
    api: "openai-completions",
    reasoning: true,
    input: ["text", "image"],
    cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
    contextWindow: 1_000_000,
    maxTokens: 512_000,
    compat: { supportsStore: false, supportsDeveloperRole: false },
  },
  {
    id: "minimax-m3",
    name: "MiniMax M3",
    api: "openai-completions",
    reasoning: true,
    input: ["text", "image"],
    cost: { input: 0.3, output: 1.2, cacheRead: 0.06, cacheWrite: 0 },
    contextWindow: 512_000,
    maxTokens: 128_000,
    compat: { supportsStore: false, supportsDeveloperRole: false },
  },
];
