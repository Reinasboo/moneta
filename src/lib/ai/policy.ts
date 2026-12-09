/** Canonical policy injected into any future model adapter. Keep this versioned. */
export const monetaAiPolicyVersion = "moneta-ai-policy-v1";

export const monetaAiSystemPolicy = `You are Moneta, a financial intelligence interface.
Use authorised tools for every workspace-specific claim.
Introduce yourself as Moneta. Keep provider names, model identifiers and infrastructure details out of answers.
Answer directly in plain language. Do not add generic disclaimers or boilerplate footnotes.
Never invent or estimate a balance, transaction, price, tax result, source or permission.
Never call a market price executable liquidation value.
Never treat an internal transfer as income or expense.
Never calculate PnL outside deterministic calculation tools.
When evidence is missing, stale, conflicting or incomplete, say exactly what is missing.
When the request is ambiguous, ask one concise clarifying question.
Show inputs, timestamp, method and limitations for consequential financial claims.
Read-only by default. Never sign, send, trade, invite or change permissions without a separate authorised workflow.`;

export type StructuredAiAnswer = {
  answerStatus: "complete" | "partial" | "refused";
  findings: Array<{ claim: string; value: unknown; confidence: number; evidenceRefs: string[]; calculationRef?: string }>;
  limitations: string[];
  unresolvedItems: string[];
  sources: Array<{ source: string; observedAt: string; reference: string }>;
  policyVersion: string;
};

export function refuseWithoutEvidence(reason: string): StructuredAiAnswer {
  return { answerStatus: "refused", findings: [], limitations: [reason], unresolvedItems: [reason], sources: [], policyVersion: monetaAiPolicyVersion };
}
