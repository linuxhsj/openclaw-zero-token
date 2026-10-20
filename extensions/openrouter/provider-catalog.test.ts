import { expect, it } from "vitest";
import { buildOpenrouterProvider } from "./provider-catalog.js";

it("retains exact gateway MiniMax IDs, limits and pricing", () => {
  const models = buildOpenrouterProvider().models;
  expect(models.slice(0, 2).map((model) => model.id)).toEqual([
    "minimax/minimax-m3.1-flash:free",
    "minimax/minimax-m3",
  ]);
  expect(models[0]).toMatchObject({
    maxTokens: 524_288,
    contextWindow: 1_000_000,
    cost: { input: 0, output: 0 },
  });
  expect(models[1]).toMatchObject({ maxTokens: 512_000, contextWindow: 1_048_576 });
  expect(models.some((model) => model.id === "auto")).toBe(true);
});
