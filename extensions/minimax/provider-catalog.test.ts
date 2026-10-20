import { describe, expect, it } from "vitest";
import { buildMinimaxProvider, buildMinimaxPortalProvider } from "./provider-catalog.js";

describe("MiniMax catalog provenance", () => {
  it("advertises Flash then M3 for API keys", () => {
    expect(buildMinimaxProvider().models.map((model) => model.id)).toEqual([
      "MiniMax-M3.1-Flash",
      "MiniMax-M3",
    ]);
  });
  it("does not infer subscription entitlement from the public API", () => {
    expect(buildMinimaxPortalProvider().models.map((model) => model.id)).toEqual([
      "MiniMax-M2.7",
      "MiniMax-M2.7-highspeed",
    ]);
  });
});
