export type AiProvider = "openai" | "anthropic" | "google" | "openai-compatible";

export type AiModel = {
  id: string;
  provider: AiProvider;
  label: string;
  contextWindow: number;
  enabled: boolean;
};

const builtInModels: AiModel[] = [
  { id: "gpt-4o-mini", provider: "openai", label: "OpenAI · fast", contextWindow: 128000, enabled: true },
  { id: "claude-3-5-haiku-latest", provider: "anthropic", label: "Anthropic · fast", contextWindow: 200000, enabled: true },
  { id: "gemini-2.0-flash", provider: "google", label: "Google · fast", contextWindow: 1000000, enabled: true },
];

function configuredKeys() {
  return {
    openai: Boolean(process.env.OPENAI_API_KEY?.trim()),
    anthropic: Boolean(process.env.ANTHROPIC_API_KEY?.trim()),
    google: Boolean(process.env.GOOGLE_AI_API_KEY?.trim()),
  };
}

export function availableAiModels(): AiModel[] {
  const keys = configuredKeys();
  const configured = (process.env.MONETA_AI_MODELS ?? "").split(",").map((value) => value.trim()).filter(Boolean);
  const models = configured.length
    ? configured.map((id) => {
        const known = builtInModels.find((model) => model.id === id);
        return known ?? { id, provider: "openai-compatible" as const, label: id, contextWindow: 128000, enabled: true };
      })
    : builtInModels;
  return models.map((model) => ({ ...model, enabled: model.provider === "openai-compatible" || keys[model.provider] === true }));
}

export function resolveAiModel(requested?: string | null): AiModel | null {
  const models = availableAiModels();
  const preferred = requested?.trim() || process.env.MONETA_AI_DEFAULT_MODEL?.trim();
  return models.find((model) => model.id === preferred && model.enabled) ?? models.find((model) => model.enabled) ?? null;
}

export function publicAiModels() {
  return availableAiModels().map(({ id, provider, label, contextWindow, enabled }) => ({ id, provider, label, contextWindow, enabled }));
}
