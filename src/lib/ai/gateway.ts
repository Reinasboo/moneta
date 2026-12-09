import type { AiModel } from "@/lib/ai/models";

export type AiMessage = { role: "system" | "user" | "assistant"; content: string };
export type AiCompletion = { text: string; provider: AiModel["provider"]; model: string; inputTokens: number | null; outputTokens: number | null };

function asText(value: unknown) { return typeof value === "string" ? value : ""; }

async function jsonResponse(response: Response) {
  const body = await response.json().catch(() => null) as Record<string, unknown> | null;
  if (!response.ok) throw new Error(`AI provider returned HTTP ${response.status}.`);
  return body ?? {};
}

async function openAi(model: AiModel, messages: AiMessage[]): Promise<AiCompletion> {
  const isOpenRouter = model.provider === "openrouter";
  const key = (isOpenRouter ? process.env.OPENROUTER_API_KEY : process.env.OPENAI_API_KEY)?.trim();
  if (!key) throw new Error(`${isOpenRouter ? "OpenRouter" : "OpenAI"} is not configured.`);
  const base = isOpenRouter ? "https://openrouter.ai/api/v1" : (process.env.MONETA_OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1").replace(/\/$/, "");
  const providerModel = isOpenRouter ? model.id.slice("openrouter:".length) : model.id;
  const body = await jsonResponse(await fetch(`${base}/chat/completions`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}`, ...(isOpenRouter ? { "X-OpenRouter-Title": "Moneta" } : {}) }, body: JSON.stringify({ model: providerModel, messages, temperature: 0.1 }) }));
  const choices = Array.isArray(body.choices) ? body.choices : [];
  const first = choices[0] as Record<string, unknown> | undefined;
  const message = first?.message as Record<string, unknown> | undefined;
  const usage = body.usage as Record<string, unknown> | undefined;
  return { text: asText(message?.content), provider: model.provider, model: model.id, inputTokens: typeof usage?.prompt_tokens === "number" ? usage.prompt_tokens : null, outputTokens: typeof usage?.completion_tokens === "number" ? usage.completion_tokens : null };
}

async function anthropic(model: AiModel, messages: AiMessage[]): Promise<AiCompletion> {
  const key = process.env.ANTHROPIC_API_KEY?.trim();
  if (!key) throw new Error("Anthropic is not configured.");
  const system = messages.find((message) => message.role === "system")?.content;
  const body = await jsonResponse(await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "Content-Type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" }, body: JSON.stringify({ model: model.id, max_tokens: 1200, temperature: 0.1, ...(system ? { system } : {}), messages: messages.filter((message) => message.role !== "system") }) }));
  const content = Array.isArray(body.content) ? body.content : [];
  const text = content.map((item) => item && typeof item === "object" && "text" in item ? asText((item as { text?: unknown }).text) : "").join("\n");
  const usage = body.usage as Record<string, unknown> | undefined;
  return { text, provider: model.provider, model: model.id, inputTokens: typeof usage?.input_tokens === "number" ? usage.input_tokens : null, outputTokens: typeof usage?.output_tokens === "number" ? usage.output_tokens : null };
}

async function google(model: AiModel, messages: AiMessage[]): Promise<AiCompletion> {
  const key = process.env.GOOGLE_AI_API_KEY?.trim();
  if (!key) throw new Error("Google AI is not configured.");
  const contents = messages.filter((message) => message.role !== "system").map((message) => ({ role: message.role === "assistant" ? "model" : "user", parts: [{ text: message.content }] }));
  const system = messages.find((message) => message.role === "system")?.content;
  const body = await jsonResponse(await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model.id)}:generateContent?key=${encodeURIComponent(key)}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}), contents, generationConfig: { temperature: 0.1, maxOutputTokens: 1200 } }) }));
  const candidates = Array.isArray(body.candidates) ? body.candidates : [];
  const content = candidates[0] && typeof candidates[0] === "object" ? (candidates[0] as Record<string, unknown>).content : null;
  const parts = content && typeof content === "object" && Array.isArray((content as Record<string, unknown>).parts) ? (content as Record<string, unknown>).parts as unknown[] : [];
  return { text: parts.map((part) => part && typeof part === "object" && "text" in part ? asText((part as { text?: unknown }).text) : "").join("\n"), provider: model.provider, model: model.id, inputTokens: null, outputTokens: null };
}

export async function completeAi(model: AiModel, messages: AiMessage[]): Promise<AiCompletion> {
  if (model.provider === "anthropic") return anthropic(model, messages);
  if (model.provider === "google") return google(model, messages);
  return openAi(model, messages);
}

export async function completeWithFallback(models: AiModel[], messages: AiMessage[]) {
  const failures: string[] = [];
  for (const model of models) {
    try {
      const completion = await completeAi(model, messages);
      if (completion.text.trim()) return { completion, failures };
      failures.push(`${model.id}: empty response`);
    } catch (error) {
      failures.push(`${model.id}: ${error instanceof Error ? error.message : "provider error"}`);
    }
  }
  return { completion: null, failures };
}
