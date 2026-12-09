import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { availableAiModels, resolveAiModel } from "@/lib/ai/models";

describe("AI model registry", () => {
  it("does not advertise a provider as enabled without its server key", () => {
    const models = availableAiModels();
    assert.equal(models.some((model) => model.provider === "openai" && model.enabled), Boolean(process.env.OPENAI_API_KEY));
  });
  it("never resolves an unconfigured requested model", () => {
    assert.equal(resolveAiModel("definitely-not-configured"), null);
  });
});
