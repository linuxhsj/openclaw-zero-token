import type { StreamFn } from "@mariozechner/pi-agent-core";
import { streamSimple } from "@mariozechner/pi-ai";

const MINIMAX_FAST_MODEL_IDS = new Map<string, string>([
  ["MiniMax-M2.7", "MiniMax-M2.7-highspeed"],
]);

export function shouldApplyMinimaxM3ThinkingCompat(params: {
  provider: string;
  modelId: string;
}): boolean {
  const id = params.modelId.trim().toLowerCase();
  if (params.provider === "minimax" || params.provider === "minimax-portal") {
    return ["minimax-m3", "minimax-m3.1-flash"].includes(id);
  }
  if (["opencode", "opencode-go"].includes(params.provider)) {
    return ["minimax-m3", "minimax-m3.1-flash-free"].includes(id);
  }
  return params.provider === "openrouter" && id === "minimax/minimax-m3.1-flash:free";
}

export function createMinimaxM3ThinkingWrapper(baseStreamFn: StreamFn | undefined): StreamFn {
  const underlying = baseStreamFn ?? streamSimple;
  return (model, context, options) => {
    if (!shouldApplyMinimaxM3ThinkingCompat({ provider: model.provider, modelId: model.id })) {
      return underlying(model, context, options);
    }
    const flash = model.id.toLowerCase().includes("minimax-m3.1-flash");
    if (!flash && model.api !== "anthropic-messages") {
      return underlying(model, context, options);
    }
    const patchPayload = (payloadObj: Record<string, unknown>) => {
      const thinking = payloadObj.thinking as { type?: string } | undefined;
      if (model.api === "anthropic-messages" && (flash || thinking?.type === "enabled")) {
        // Adaptive thinking manages its own budget; Flash cannot disable it.
        payloadObj.thinking = { type: "adaptive" };
      }
      if (!flash) {
        return;
      }
      delete payloadObj.service_tier;
      delete payloadObj.reasoning_split;
      const validEffort = (value: unknown) =>
        typeof value === "string" && ["low", "medium", "high", "xhigh", "max"].includes(value)
          ? value
          : "max";
      if (model.api === "anthropic-messages") {
        const output = (payloadObj.output_config ?? {}) as Record<string, unknown>;
        payloadObj.output_config = {
          ...output,
          effort: validEffort(output.effort ?? options?.reasoning),
        };
      } else if (model.api === "openai-completions" && model.provider === "openrouter") {
        payloadObj.reasoning = { enabled: true, effort: validEffort(options?.reasoning) };
        delete payloadObj.reasoning_effort;
      } else if (model.api === "openai-completions") {
        delete payloadObj.enable_thinking;
        payloadObj.reasoning_effort = validEffort(
          payloadObj.reasoning_effort ?? options?.reasoning,
        );
        payloadObj.thinking = { type: "adaptive" };
      } else if (model.api === "openai-responses") {
        const reasoning = (payloadObj.reasoning ?? {}) as Record<string, unknown>;
        payloadObj.reasoning = {
          ...reasoning,
          effort: validEffort(reasoning.effort ?? options?.reasoning),
        };
      }
    };
    return underlying(model, context, {
      ...options,
      onPayload: (payload) => {
        const finish = (replacement: unknown) => {
          const finalPayload = replacement ?? payload;
          if (finalPayload && typeof finalPayload === "object") {
            patchPayload(finalPayload as Record<string, unknown>);
          }
          return finalPayload;
        };
        const replacement = options?.onPayload?.(payload, model);
        return replacement instanceof Promise ? replacement.then(finish) : finish(replacement);
      },
    });
  };
}

function resolveMinimaxFastModelId(modelId: unknown): string | undefined {
  if (typeof modelId !== "string") {
    return undefined;
  }
  return MINIMAX_FAST_MODEL_IDS.get(modelId.trim());
}

export function createMinimaxFastModeWrapper(
  baseStreamFn: StreamFn | undefined,
  fastMode: boolean,
): StreamFn {
  const underlying = baseStreamFn ?? streamSimple;
  return (model, context, options) => {
    if (
      !fastMode ||
      model.api !== "anthropic-messages" ||
      (model.provider !== "minimax" && model.provider !== "minimax-portal")
    ) {
      return underlying(model, context, options);
    }

    const fastModelId = resolveMinimaxFastModelId(model.id);
    if (!fastModelId) {
      return underlying(model, context, options);
    }

    return underlying({ ...model, id: fastModelId }, context, options);
  };
}
