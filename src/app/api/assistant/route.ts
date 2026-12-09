import { NextResponse } from "next/server";
import { getGlobalMarketOverview, searchCoins } from "@/lib/coingecko";
import { authorizeMonetaRequest } from "@/lib/auth/authorize-request";
import { monetaAiPolicyVersion } from "@/lib/ai/policy";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "private, no-store" };

export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const question = typeof body?.question === "string" ? body.question.trim() : "";
  const mode = body?.mode === "business" ? "business" : "personal";
  if (!question || question.length > 2000) return NextResponse.json({ error: "Ask a question in plain language." }, { status: 400, headers: noStore });
  const asksWorkspace = /wallet|portfolio|treasury|money|transaction|balance|holdings|pnl|p&l/i.test(question);
  if (asksWorkspace) {
    const auth = await authorizeMonetaRequest(request);
    if (!auth.authorized) return NextResponse.json({ error: "Sign in to ask about workspace records. Market research questions do not require sign-in." }, { status: auth.status, headers: noStore });
  }
  try {
    const [global, search] = await Promise.all([
      getGlobalMarketOverview(),
      /bitcoin|ethereum|solana|token|coin|asset|market/i.test(question) ? searchCoins(question.replace(/what|how|has|changed|this|week|about|price/gi, " ").trim() || "bitcoin") : Promise.resolve([]),
    ]);
    const marketChange = global.marketCapChangePercentage24hUsd;
    const answer = asksWorkspace
      ? `${mode === "business" ? "Your organisation workspace" : "Your personal workspace"} is connected, but I don’t have a synced wallet ledger to make up a balance or PnL number. I did check the live market context: total market cap is ${new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact" }).format(global.totalMarketCapUsd)}${marketChange === null ? "" : ` (${marketChange >= 0 ? "+" : ""}${marketChange.toFixed(2)}% in 24h)`}. Add or refresh a wallet to answer the wallet-specific part with evidence.`
      : `The latest market snapshot puts total crypto market cap at ${new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact" }).format(global.totalMarketCapUsd)}${marketChange === null ? "" : `, ${marketChange >= 0 ? "+" : ""}${marketChange.toFixed(2)}% over 24h`}. ${search.length ? `I found ${search.slice(0, 3).map(item => `${item.name} (${item.symbol})`).join(", ")} for a closer look.` : "Ask about a specific asset and I’ll search it."}`;
    return NextResponse.json({ answer, policyVersion: monetaAiPolicyVersion, evidence: [{ source: "coingecko", endpoint: "/global", observedAt: new Date().toISOString() }, ...(search.length ? [{ source: "coingecko", endpoint: "/search", records: search.length }] : [])], calculations: [], limitations: asksWorkspace ? ["No synced wallet ledger was available for this answer."] : [] }, { headers: noStore });
  } catch (error) {
    console.error("Assistant provider request failed", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "I couldn’t retrieve fresh market evidence right now. Try again in a moment." }, { status: 502, headers: noStore });
  }
}
