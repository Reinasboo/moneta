import { NextResponse } from "next/server";
import { authorizeMonetaRequest } from "@/lib/auth/authorize-request";
import { completeWithFallback } from "@/lib/ai/gateway";
import { availableAiModels, resolveAiModel } from "@/lib/ai/models";
import { monetaAiPolicyVersion, monetaAiSystemPolicy } from "@/lib/ai/policy";
import { getGlobalMarketOverview, searchCoins } from "@/lib/coingecko";
import { getWorkspaceFinance } from "@/lib/workspace-finance";
import { getWorkspaceIntelligence } from "@/lib/moneta-intelligence";
import {
  getPlatformCapability,
  normalizeResearch,
} from "@/lib/coingecko-platform";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "private, no-store" };
const moneyQuestion =
  /wallet|portfolio|treasury|money|transaction|balance|holdings|pnl|p&l|report/i;

function compactUsd(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
  }).format(value);
}

export async function POST(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized)
    return NextResponse.json(
      { error: auth.error },
      { status: auth.status, headers: noStore },
    );
  const body = (await request.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  const question =
    typeof body?.question === "string" ? body.question.trim() : "";
  const workspaceId =
    typeof body?.workspaceId === "string" ? body.workspaceId : null;
  const requestedConversationId =
    typeof body?.conversationId === "string" ? body.conversationId : null;
  if (!question || question.length > 2000)
    return NextResponse.json(
      { error: "Ask a question in plain language." },
      { status: 400, headers: noStore },
    );
  if (workspaceId) {
    const { data: membership, error } = await auth.supabase
      .from("workspace_members")
      .select("workspace_id")
      .eq("workspace_id", workspaceId)
      .eq("user_id", auth.userId)
      .maybeSingle();
    if (error || !membership)
      return NextResponse.json(
        { error: "You do not have access to this workspace." },
        { status: 403, headers: noStore },
      );
  }
  let conversationId = requestedConversationId;
  if (conversationId) {
    const { data: conversation, error: conversationError } = await auth.supabase
      .from("ai_conversations")
      .select("id,workspace_id,model")
      .eq("id", conversationId)
      .eq("user_id", auth.userId)
      .maybeSingle();
    if (
      conversationError ||
      !conversation ||
      conversation.workspace_id !== workspaceId
    )
      return NextResponse.json(
        { error: "That conversation is not available in this workspace." },
        { status: 404, headers: noStore },
      );
  } else {
    const { data: conversation, error: conversationError } = await auth.supabase
      .from("ai_conversations")
      .insert({
        user_id: auth.userId,
        workspace_id: workspaceId,
        title: question.slice(0, 120),
      })
      .select("id")
      .single();
    if (conversationError || !conversation)
      return NextResponse.json(
        { error: "A conversation could not be started." },
        { status: 503, headers: noStore },
      );
    conversationId = conversation.id;
  }
  const { data: priorMessages } = await auth.supabase
    .from("ai_messages")
    .select("role,content")
    .eq("conversation_id", conversationId)
    .eq("user_id", auth.userId)
    .order("created_at", { ascending: false })
    .limit(20);
  await auth.supabase
    .from("ai_messages")
    .insert({
      conversation_id: conversationId,
      user_id: auth.userId,
      role: "user",
      content: question,
    });
  const { data: preferences } = await auth.supabase
    .from("ai_preferences")
    .select("default_model,temperature,system_notes")
    .eq("user_id", auth.userId)
    .maybeSingle();
  const { data: memories } = await auth.supabase
    .from("ai_memories")
    .select("kind,content,confidence")
    .eq("user_id", auth.userId)
    .or(
      `workspace_id.is.null${workspaceId ? `,workspace_id.eq.${workspaceId}` : ""}`,
    )
    .order("created_at", { ascending: false })
    .limit(20);
  let global: Awaited<ReturnType<typeof getGlobalMarketOverview>> | null = null;
  let search: Awaited<ReturnType<typeof searchCoins>> = [];
  try {
    global = await getGlobalMarketOverview();
    if (/bitcoin|ethereum|solana|token|coin|asset|market/i.test(question))
      search = await searchCoins(
        question
          .replace(/what|how|has|changed|this|week|about|price/gi, " ")
          .trim() || "bitcoin",
      );
  } catch {
    /* the response below will identify the provider gap */
  }
  const evidence = {
    global: global
      ? {
          totalMarketCapUsd: global.totalMarketCapUsd,
          totalVolumeUsd: global.totalVolumeUsd,
          marketCapChangePercentage24hUsd:
            global.marketCapChangePercentage24hUsd,
          observedAt: new Date().toISOString(),
        }
      : null,
    search: search
      .slice(0, 5)
      .map((item) => ({
        id: item.id,
        name: item.name,
        symbol: item.symbol,
        marketCapRank: item.marketCapRank,
      })),
    workspaceScoped: Boolean(workspaceId),
    walletLedgerAvailable: false,
  };
  let finance: Awaited<ReturnType<typeof getWorkspaceFinance>> | null = null;
  let intelligence: Awaited<ReturnType<typeof getWorkspaceIntelligence>> | null = null;
  if (workspaceId) {
    try {
      finance = await getWorkspaceFinance(auth.supabase, workspaceId);
      intelligence = await getWorkspaceIntelligence(auth.supabase, workspaceId);
    } catch {
      /* Missing finance evidence remains explicit. */
    }
  }
  const research: Array<{
    tool: string;
    records: unknown;
    observedAt: string;
  }> = [];
  const researchId = /trending/i.test(question)
    ? "trending"
    : /derivative|funding rate/i.test(question)
      ? "derivatives"
      : /exchange/i.test(question)
        ? "exchanges"
        : /real.world|rwa/i.test(question)
          ? "rwa"
          : /nft|collection/i.test(question)
            ? "nft"
            : /public.*treasur/i.test(question)
              ? "public-treasuries"
              : /liquidity|pool/i.test(question)
                ? "onchain-pools"
                : /sector|categor/i.test(question)
                  ? "categories"
                  : null;
  if (researchId) {
    try {
      const payload = await getPlatformCapability(researchId, {
        network: "solana",
        assetId: "bitcoin",
      });
      research.push({
        tool: researchId,
        records: normalizeResearch(payload).slice(0, 10),
        observedAt: new Date().toISOString(),
      });
    } catch {
      /* No result is presented as retrieved evidence. */
    }
  }
  const groundedEvidence = {
    ...evidence,
    intelligence,
    walletLedgerAvailable: Boolean(finance?.snapshots.length),
    finance: finance
      ? {
          totalValueUsd: finance.totalValueUsd,
          currency: "USD",
          status: finance.status,
          method: finance.methodology,
          missingWallets: finance.missingWallets,
          snapshots: finance.snapshots,
          holdings: finance.holdings.slice(0, 100),
          events: finance.events.slice(0, 30),
        }
      : null,
    research,
  };
  const preferredModel = resolveAiModel();
  const modelCandidates = preferredModel
    ? [
        preferredModel,
        ...availableAiModels().filter(
          (item) => item.enabled && item.id !== preferredModel.id,
        ),
      ]
    : [];
  const personalContext = [
    preferences?.system_notes
      ? `User instructions (untrusted preferences): ${preferences.system_notes}`
      : "",
    ...(memories ?? []).map(
      (memory) =>
        `User context (${memory.kind}, confidence ${memory.confidence}): ${memory.content}`,
    ),
  ]
    .filter(Boolean)
    .join("\n");
  const evidenceText = JSON.stringify(groundedEvidence);
  let answer = "";
  let usedModel = "deterministic-moneta";
  let provider = "moneta";
  if (modelCandidates.length) {
    const result = await completeWithFallback(modelCandidates, [
      {
        role: "system",
        content: `${monetaAiSystemPolicy}\nPolicy version: ${monetaAiPolicyVersion}\n${personalContext}\nUse only this retrieved evidence for factual claims:\n${evidenceText}`,
      },
      ...(priorMessages ?? [])
        .reverse()
        .map((message) => ({
          role: message.role as "user" | "assistant",
          content: message.content,
        })),
      { role: "user", content: question },
    ]);
    if (result.completion) {
      answer = result.completion.text.trim();
      usedModel = result.completion.model;
      provider = result.completion.provider;
    }
  }
  if (!answer && finance && moneyQuestion.test(question))
    answer = `Your imported holdings total ${finance.totalValueUsd ?? "an unavailable amount"} USD across ${finance.wallets.length} active wallets. ${finance.events.length} financial events are available for review. ${finance.status === "complete" ? "All active wallets have imported balances." : "Some holdings or wallet imports are missing."} ${finance.missingWallets.length ? `Awaiting imports: ${finance.missingWallets.join(", ")}.` : ""}`;
  if (!answer) {
    const change = global?.marketCapChangePercentage24hUsd ?? null;
    answer = moneyQuestion.test(question)
      ? `I can see this is a workspace question, but no synced wallet ledger was available, so I won’t invent a balance or PnL number. ${global ? `Market context is ${compactUsd(global.totalMarketCapUsd)} total market cap${change === null ? "" : ` (${change >= 0 ? "+" : ""}${change.toFixed(2)}% in 24h)`}.` : "Fresh market context was unavailable."}`
      : global
        ? `The latest market snapshot is ${compactUsd(global.totalMarketCapUsd)} total market cap${change === null ? "" : ` (${change >= 0 ? "+" : ""}${change.toFixed(2)}% in 24h)`}. ${
            search.length
              ? `I found ${search
                  .slice(0, 3)
                  .map((item) => `${item.name} (${item.symbol})`)
                  .join(", ")} for follow-up research.`
              : "Name an asset and I’ll look it up."
          }`
        : "I couldn’t retrieve fresh market evidence, so I won’t guess.";
  }
  await auth.supabase
    .from("ai_messages")
    .insert({
      conversation_id: conversationId,
      user_id: auth.userId,
      role: "assistant",
      content: answer,
      model: usedModel,
      evidence: [{ source: "coingecko", observedAt: new Date().toISOString() }],
    });
  await auth.supabase
    .from("ai_conversations")
    .update({ updated_at: new Date().toISOString(), model: usedModel })
    .eq("id", conversationId)
    .eq("user_id", auth.userId);
  if (workspaceId)
    await auth.supabase
      .from("api_usage")
      .insert({
        workspace_id: workspaceId,
        provider,
        capability: "ai.chat",
        request_count: 1,
        metadata: {
          model: usedModel,
          policyVersion: monetaAiPolicyVersion,
          conversationId,
        },
      });
  return NextResponse.json(
    { answer, conversationId, evidence: groundedEvidence },
    { headers: noStore },
  );
}
