import type { StreamFn } from "@mariozechner/pi-agent-core";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createMinimaxFastModeWrapper,
  createMinimaxM3ThinkingWrapper,
} from "./minimax-stream-wrappers.js";

const history = {
  systemPrompt: "Keep context",
  messages: [
    { role: "user", content: "Earlier question", timestamp: 1 },
    {
      role: "assistant",
      content: [
        { type: "toolCall", id: "call_123", name: "lookup", arguments: { query: "saved" } },
      ],
      api: "anthropic-messages",
      provider: "minimax",
      model: "MiniMax-M3.1-Flash",
      usage: {
        input: 1,
        output: 1,
        cacheRead: 0,
        cacheWrite: 0,
        totalTokens: 2,
        cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 },
      },
      stopReason: "toolUse",
      timestamp: 2,
    },
    {
      role: "toolResult",
      toolCallId: "call_123",
      toolName: "lookup",
      content: [{ type: "text", text: "saved result" }],
      isError: false,
      timestamp: 3,
    },
    {
      role: "user",
      content: [
        { type: "text", text: "Continue from the saved result" },
        { type: "image", data: "aW1hZ2UtZml4dHVyZQ==", mimeType: "image/png" },
      ],
      timestamp: 4,
    },
  ],
  tools: [
    {
      name: "lookup",
      description: "Look up",
      parameters: { type: "object", properties: { query: { type: "string" } } },
    },
  ],
} as Parameters<StreamFn>[1];

async function capture(
  api: string,
  baseUrl: string,
  id = "MiniMax-M3.1-Flash",
  reasoning?: string,
  provider = "minimax",
  fastMode = true,
  onPayload?: NonNullable<Parameters<StreamFn>[2]>["onPayload"],
) {
  const requests: { url: string; body: Record<string, any> }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const request = new Request(input, init);
      requests.push({ url: request.url, body: JSON.parse(await request.text()) });
      // Stop after serialization. No network or provider key is used.
      return new Response(
        JSON.stringify({ error: { message: "fixture boundary", type: "invalid_request_error" } }),
        {
          status: 400,
          headers: { "content-type": "application/json" },
        },
      );
    }),
  );
  const model = {
    api,
    baseUrl,
    id,
    name: id,
    provider,
    reasoning: true,
    input: ["text", "image"],
    contextWindow: 1_000_000,
    maxTokens: 524_288,
    cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
  } as Parameters<StreamFn>[0];
  const stream = createMinimaxM3ThinkingWrapper(createMinimaxFastModeWrapper(undefined, fastMode));
  await stream(model, structuredClone(history), {
    apiKey: "test-not-a-secret",
    maxTokens: 128,
    reasoning,
    onPayload,
  } as Parameters<StreamFn>[2]).result();
  expect(requests).toHaveLength(1);
  return requests[0];
}

afterEach(() => vi.unstubAllGlobals());

describe("MiniMax serialized SDK HTTP boundary", () => {
  for (const host of ["api.minimax.io", "api.minimaxi.com"]) {
    for (const [api, path, endpoint] of [
      ["anthropic-messages", "/anthropic", "/anthropic/v1/messages"],
      ["openai-completions", "/v1", "/v1/chat/completions"],
    ]) {
      it(`${host} ${api}: exact model, adaptive effort, full tool history`, async () => {
        const { url, body } = await capture(api, `https://${host}${path}`);
        expect(url).toBe(`https://${host}${endpoint}`);
        expect(body.model).toBe("MiniMax-M3.1-Flash");
        expect(body.thinking).toEqual({ type: "adaptive" });
        expect(
          api === "anthropic-messages" ? body.output_config.effort : body.reasoning_effort,
        ).toBe("max");
        expect(body).not.toHaveProperty("service_tier");
        expect(body).not.toHaveProperty("reasoning_split");
        const serialized = JSON.stringify(body);
        for (const text of [
          "Earlier question",
          "lookup",
          "saved result",
          "Continue from the saved result",
          "aW1hZ2UtZml4dHVyZQ==",
        ]) {
          expect(serialized).toContain(text);
        }
        expect(body.tools).toHaveLength(1);
      });
    }
  }
  it("serializes native global Responses with complete input and no server conversation reference", async () => {
    const { url, body } = await capture("openai-responses", "https://api.minimax.io/v1");
    expect(url).toBe("https://api.minimax.io/v1/responses");
    expect(body.reasoning.effort).toBe("max");
    expect(body.store).toBe(false);
    expect(body).not.toHaveProperty("previous_response_id");
    expect(JSON.stringify(body.input)).toContain("saved result");
    expect(JSON.stringify(body.input)).toContain("Earlier question");
    expect(body.tools).toHaveLength(1);
  });
  for (const effort of ["low", "medium", "high", "xhigh", "max", "none"]) {
    it(`normalizes Flash Messages effort ${effort}`, async () => {
      const { body } = await capture(
        "anthropic-messages",
        "https://api.minimax.io/anthropic",
        undefined,
        effort,
      );
      expect(body.thinking).toEqual({ type: "adaptive" });
      expect(body.output_config.effort).toBe(effort === "none" ? "max" : effort);
    });
  }
  for (const [provider, id, baseUrl] of [
    ["opencode", "minimax-m3.1-flash-free", "https://opencode.ai/zen/v1"],
    ["opencode-go", "minimax-m3.1-flash-free", "https://opencode.ai/zen/go/v1"],
    ["openrouter", "minimax/minimax-m3.1-flash:free", "https://openrouter.ai/api/v1"],
  ]) {
    it(`keeps ${provider} gateway identity and protocol`, async () => {
      const { url, body } = await capture("openai-completions", baseUrl, id, "high", provider);
      expect(url).toBe(`${baseUrl}/chat/completions`);
      expect(body.model).toBe(id);
      expect(provider === "openrouter" ? body.reasoning.effort : body.reasoning_effort).toBe(
        "high",
      );
      expect(body).not.toHaveProperty("service_tier");
      expect(JSON.stringify(body.messages)).toContain("saved result");
    });
  }
  it("keeps M3 Messages off by default and translates enabled thinking", async () => {
    const off = await capture(
      "anthropic-messages",
      "https://api.minimax.io/anthropic",
      "MiniMax-M3",
    );
    expect(off.body.thinking).toBeUndefined();
    const on = await capture(
      "anthropic-messages",
      "https://api.minimax.io/anthropic",
      "MiniMax-M3",
      "high",
    );
    expect(on.body.thinking).toEqual({ type: "adaptive" });
  });
  it("normalizes disabled thinking and strips unsupported fields after an async payload replacement", async () => {
    const { body } = await capture(
      "anthropic-messages",
      "https://api.minimax.io/anthropic",
      undefined,
      undefined,
      "minimax",
      true,
      async (payload) => ({
        ...(payload as object),
        thinking: { type: "disabled", budget_tokens: 500 },
        output_config: { effort: "none" },
        service_tier: "priority",
        reasoning_split: true,
      }),
    );
    expect(body.thinking).toEqual({ type: "adaptive" });
    expect(body.output_config.effort).toBe("max");
    expect(body).not.toHaveProperty("service_tier");
    expect(body).not.toHaveProperty("reasoning_split");
  });
  it("preserves explicit custom model identity and endpoint", async () => {
    const { url, body } = await capture(
      "openai-completions",
      "https://custom.invalid/v1",
      "private-model",
      undefined,
      "minimax",
    );
    expect(url).toBe("https://custom.invalid/v1/chat/completions");
    expect(body.model).toBe("private-model");
    expect(body.thinking).toBeUndefined();
  });
  it("retains legacy model identity and SDK enabled thinking", async () => {
    const { body } = await capture(
      "anthropic-messages",
      "https://api.minimax.io/anthropic",
      "MiniMax-M2.7",
      "high",
      "minimax",
      false,
    );
    expect(body.model).toBe("MiniMax-M2.7");
    expect(body.thinking.type).toBe("enabled");
  });
});
