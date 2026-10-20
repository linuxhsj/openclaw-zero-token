import type { OpenClawConfig } from "../config/config.js";

const CURRENT_MODELS: Record<string, string[]> = {
  minimax: ["MiniMax-M3.1-Flash", "MiniMax-M3"],
  openrouter: ["minimax/minimax-m3.1-flash:free", "minimax/minimax-m3"],
  opencode: ["minimax-m3.1-flash-free", "minimax-m3"],
  "opencode-go": ["minimax-m3.1-flash-free", "minimax-m3"],
};

/** Hide obsolete built-ins without changing saved selections or custom definitions. */
export function filterMinimaxCatalog<T extends { provider: string; id: string }>(
  entries: T[],
  config: OpenClawConfig,
): T[] {
  const saved = new Set<string>();
  const collect = (value: unknown): void => {
    if (typeof value === "string") {
      saved.add(value);
    } else if (Array.isArray(value)) {
      value.forEach(collect);
    } else if (value && typeof value === "object") {
      for (const [key, item] of Object.entries(value)) {
        saved.add(key);
        collect(item);
      }
    }
  };
  collect(config.agents);
  return entries.filter((entry) => {
    const current = CURRENT_MODELS[entry.provider];
    if (!current || !/^(?:minimax\/)?minimax-m\d/i.test(entry.id)) {
      return true;
    }
    return (
      current.includes(entry.id) ||
      saved.has(`${entry.provider}/${entry.id}`) ||
      config.models?.providers?.[entry.provider]?.models.some((model) => model.id === entry.id)
    );
  });
}

export function minimaxCatalogRank(provider: string, id: string): number {
  return id === CURRENT_MODELS[provider]?.[0] ? -1 : 0;
}
