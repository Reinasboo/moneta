import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { monetaAiPolicyVersion, monetaAiSystemPolicy, refuseWithoutEvidence } from "@/lib/ai/policy";

describe("Moneta AI policy", () => {
  it("keeps the non-negotiable safety rules in the canonical policy", () => {
    assert.match(monetaAiSystemPolicy, /Never invent/);
    assert.match(monetaAiSystemPolicy, /internal transfer/);
    assert.match(monetaAiSystemPolicy, /Read-only by default/);
  });
  it("returns a structured refusal when evidence is absent", () => {
    const answer = refuseWithoutEvidence("No wallet ledger was available.");
    assert.equal(answer.answerStatus, "refused");
    assert.equal(answer.policyVersion, monetaAiPolicyVersion);
    assert.deepEqual(answer.findings, []);
  });
});
