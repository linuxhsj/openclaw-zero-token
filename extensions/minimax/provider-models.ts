import type { ModelDefinitionConfig } from "openclaw/plugin-sdk/provider-model-shared";

export const MINIMAX_DEFAULT_MODEL_ID = "MiniMax-M3.1-Flash";
export const MINIMAX_DEFAULT_MODEL_REF = `minimax/${MINIMAX_DEFAULT_MODEL_ID}`;

export const MINIMAX_TEXT_MODEL_ORDER = ["MiniMax-M3.1-Flash", "MiniMax-M3"] as const;
// Subscription access is separate from the public API model contract.
export const MINIMAX_PORTAL_MODEL_ORDER = ["MiniMax-M2.7", "MiniMax-M2.7-highspeed"] as const;

type MinimaxModelCatalogEntry = Pick<
  ModelDefinitionConfig,
  "name" | "reasoning" | "input" | "cost" | "contextWindow" | "maxTokens"
>;

export const MINIMAX_TEXT_MODEL_CATALOG = {
  "MiniMax-M3.1-Flash": {
    name: "MiniMax M3.1 Flash",
    reasoning: true,
    input: ["text", "image"],
    // The schema requires a number; zero denotes an unpublished cache-write price.
    cost: { input: 0.15, output: 0.6, cacheRead: 0.015, cacheWrite: 0 },
    contextWindow: 1_000_000,
    maxTokens: 524_288,
  },
  "MiniMax-M3": {
    name: "MiniMax M3",
    reasoning: true,
    input: ["text", "image"],
    cost: { input: 0.3, output: 1.2, cacheRead: 0.06, cacheWrite: 0 },
    contextWindow: 1_000_000,
    maxTokens: 131_072,
  },
  // Retain metadata for explicitly configured legacy models and subscription auth.
  "MiniMax-M2.7": {
    name: "MiniMax M2.7",
    reasoning: true,
    input: ["text"],
    cost: { input: 0.3, output: 1.2, cacheRead: 0.06, cacheWrite: 0.375 },
    contextWindow: 204_800,
    maxTokens: 131_072,
  },
  "MiniMax-M2.7-highspeed": {
    name: "MiniMax M2.7 Highspeed",
    reasoning: true,
    input: ["text"],
    cost: { input: 0.3, output: 1.2, cacheRead: 0.06, cacheWrite: 0.375 },
    contextWindow: 204_800,
    maxTokens: 131_072,
  },
} satisfies Record<string, MinimaxModelCatalogEntry>;

export const MINIMAX_TEXT_MODEL_REFS = MINIMAX_TEXT_MODEL_ORDER.map(
  (modelId) => `minimax/${modelId}`,
);

export function isMiniMaxModernModelId(modelId: string): boolean {
  return MINIMAX_TEXT_MODEL_ORDER.some((id) => id.toLowerCase() === modelId.trim().toLowerCase());
}
