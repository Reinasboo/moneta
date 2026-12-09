import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { availableAiModels, resolveAiModel } from "@/lib/ai/models";
import { completeAi } from "@/lib/ai/gateway";

it("routes OpenRouter models with their own key and strips the registry prefix", async (t) => {
  const previous = { key: process.env.OPENROUTER_API_KEY, models: process.env.MONETA_AI_MODELS };
  try {
    process.env.MONETA_AI_MODELS = "openrouter:openai/gpt-4o-mini";
    delete process.env.OPENROUTER_API_KEY;
    assert.equal(availableAiModels()[0].enabled, false);
    process.env.OPENROUTER_API_KEY = "test-openrouter-key";
    const model = resolveAiModel("openrouter:openai/gpt-4o-mini");
    assert.equal(model?.provider, "openrouter");
    assert.ok(model);
    t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
      assert.equal(url, "https://openrouter.ai/api/v1/chat/completions");
      assert.equal((init.headers as Record<string, string>).Authorization, "Bearer test-openrouter-key");
      assert.equal(JSON.parse(String(init.body)).model, "openai/gpt-4o-mini");
      return Response.json({ choices: [{ message: { content: "Grounded answer" } }] });
    });
    assert.equal((await completeAi(model, [{ role: "user", content: "Hello" }])).text, "Grounded answer");
  } finally {
    if (previous.key === undefined) delete process.env.OPENROUTER_API_KEY; else process.env.OPENROUTER_API_KEY = previous.key;
    if (previous.models === undefined) delete process.env.MONETA_AI_MODELS; else process.env.MONETA_AI_MODELS = previous.models;
  }
});

describe("AI model registry", () => {
  it("does not advertise a provider as enabled without its server key", () => {
    const models = availableAiModels();
    assert.equal(models.some((model) => model.provider === "openai" && model.enabled), Boolean(process.env.OPENAI_API_KEY));
  });
  it("never resolves an unconfigured requested model", () => {
    assert.equal(resolveAiModel("definitely-not-configured"), null);
  });
});
