import { describe, expect, it } from "vitest";
import { filterMinimaxCatalog, minimaxCatalogRank } from "./minimax-catalog-policy.js";

const entries = [
  { provider: "minimax", id: "MiniMax-M2.7" },
  { provider: "minimax", id: "MiniMax-M3" },
  { provider: "minimax", id: "MiniMax-M3.1-Flash" },
  { provider: "minimax", id: "image-01" },
  { provider: "minimax", id: "private-model" },
  { provider: "minimax-portal", id: "MiniMax-M2.7" },
  { provider: "minimax-web", id: "MiniMax-M2.7" },
  { provider: "other", id: "MiniMax-M2.7" },
];

describe("MiniMax ordinary catalog", () => {
  it("hides only obsolete direct text defaults and ranks Flash first", () => {
    expect(filterMinimaxCatalog(entries, {})).toEqual(entries.slice(1));
    expect(minimaxCatalogRank("minimax", "MiniMax-M3.1-Flash")).toBe(-1);
    expect(minimaxCatalogRank("other", "MiniMax-M3.1-Flash")).toBe(0);
  });

  it("retains saved primary, fallback, alias and per-agent selections", () => {
    for (const agents of [
      { defaults: { model: { primary: "minimax/MiniMax-M2.7" } } },
      { defaults: { model: { fallbacks: ["minimax/MiniMax-M2.7"] } } },
      { defaults: { models: { "minimax/MiniMax-M2.7": { alias: "saved" } } } },
      { list: [{ id: "saved", model: "minimax/MiniMax-M2.7" }] },
    ]) {
      const before = structuredClone(agents);
      expect(filterMinimaxCatalog(entries, { agents })).toEqual(entries);
      expect(agents).toEqual(before);
    }
  });

  it("retains explicitly defined models without changing metadata", () => {
    const model = {
      id: "MiniMax-M2.7",
      name: "Saved",
      reasoning: false,
      input: ["text"] as ["text"],
      cost: { input: 1, output: 2, cacheRead: 3, cacheWrite: 4 },
      contextWindow: 12345,
      maxTokens: 678,
    };
    const config = {
      models: { providers: { minimax: { baseUrl: "https://custom.invalid", models: [model] } } },
    };
    const before = structuredClone(config);
    expect(filterMinimaxCatalog(entries, config)).toEqual(entries);
    expect(config).toEqual(before);
  });
});
