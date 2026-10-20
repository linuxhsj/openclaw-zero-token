import { expect, it } from "vitest";
import { MINIMAX_GATEWAY_MODELS } from "./provider-catalog.js";

it("uses the Go gateway contract independently of Zen", () => {
  expect(MINIMAX_GATEWAY_MODELS.map((model) => model.id)).toEqual([
    "minimax-m3.1-flash-free",
    "minimax-m3",
  ]);
  expect(MINIMAX_GATEWAY_MODELS[0]).toMatchObject({
    api: "openai-completions",
    contextWindow: 1_000_000,
    maxTokens: 512_000,
    cost: { input: 0, output: 0 },
  });
  expect(MINIMAX_GATEWAY_MODELS[1]).toMatchObject({
    api: "anthropic-messages",
    contextWindow: 1_000_000,
    maxTokens: 131_072,
  });
});
