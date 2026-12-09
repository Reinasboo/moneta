import { NextResponse } from "next/server";
import { authorizeMonetaRequest } from "@/lib/auth/authorize-request";
import { getGlobalMarketOverview } from "@/lib/coingecko";
import { getWorkspaceFinance } from "@/lib/workspace-finance";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "private, no-store" };
const idPattern = /^[0-9a-f-]{36}$/i;

export async function GET(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized)
    return NextResponse.json(
      { error: auth.error },
      { status: auth.status, headers: noStore },
    );
  const workspaceId = new URL(request.url).searchParams.get("workspaceId");
  if (!workspaceId || !idPattern.test(workspaceId))
    return NextResponse.json(
      { error: "A valid workspaceId is required." },
      { status: 400, headers: noStore },
    );
  const { data, error } = await auth.supabase
    .from("investigations")
    .select(
      "id,question,status,findings,evidence_manifest,calculations,limitations,created_at,updated_at",
    )
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });
  if (error)
    return NextResponse.json(
      { error: "Investigations could not be loaded." },
      { status: 503, headers: noStore },
    );
  return NextResponse.json(
    { data: data ?? [], asOf: new Date().toISOString() },
    { headers: noStore },
  );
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
  const workspaceId =
    typeof body?.workspaceId === "string" ? body.workspaceId : "";
  const question =
    typeof body?.question === "string" ? body.question.trim() : "";
  if (!idPattern.test(workspaceId) || !question || question.length > 2000)
    return NextResponse.json(
      { error: "Workspace and question are required." },
      { status: 400, headers: noStore },
    );
  let finance: Awaited<ReturnType<typeof getWorkspaceFinance>>;
  try {
    finance = await getWorkspaceFinance(auth.supabase, workspaceId);
  } catch {
    return NextResponse.json(
      { error: "Workspace financial records are unavailable." },
      { status: 403 },
    );
  }
  let global: Awaited<ReturnType<typeof getGlobalMarketOverview>> | null = null;
  try {
    global = await getGlobalMarketOverview();
  } catch {
    /* keep the investigation honest when the provider is down */
  }
  const findings = [
    {
      claim: global
        ? "Global market context was retrieved."
        : "Market context could not be retrieved.",
      value: global
        ? {
            marketCapUsd: global.totalMarketCapUsd,
            volume24hUsd: global.totalVolumeUsd,
            change24hPercent: global.marketCapChangePercentage24hUsd,
          }
        : null,
      explanation: global
        ? "This is context, not a conclusion about wallet flows."
        : "The provider did not return data, so no market conclusion was made.",
      confidence: global ? 0.99 : 0,
      evidence_refs: global ? ["coingecko:/global"] : [],
    },
  ];
  const record = {
    workspace_id: workspaceId,
    question,
    status: "complete",
    findings,
    evidence_manifest: {
      sources: global
        ? [
            {
              source: "coingecko",
              endpoint: "/global",
              observedAt: new Date().toISOString(),
            },
          ]
        : [],
      workspaceScoped: true,
    },
    calculations: [],
    limitations: global
      ? ["Wallet-level movements require an active wallet sync."]
      : [
          "Market provider unavailable; retry before relying on this investigation.",
        ],
    created_by: auth.userId,
  };
  const ledgerFindings = [
    {
      claim: "Latest imported holdings",
      value: finance.totalValueUsd,
      currency: "USD",
      explanation:
        "Sum of priced holdings from the latest import of each active wallet.",
      confidence: finance.status === "complete" ? 1 : 0.5,
      evidence_refs: finance.snapshots.map((item) => item.id),
    },
    {
      claim: "Movements awaiting classification",
      value: finance.events.filter(
        (item) => item.classification === "unclassified",
      ).length,
      explanation: "Imported movements without an approved category.",
      confidence: 1,
      evidence_refs: finance.events
        .filter((item) => item.classification === "unclassified")
        .map((item) => item.id),
    },
    {
      claim: "Internal movements",
      value: finance.events.filter(
        (item) => item.classification === "internal_transfer",
      ).length,
      explanation:
        "Transfers between registered workspace addresses or reviewed by the finance team. Excluded from operating income and expenses.",
      confidence: 1,
      evidence_refs: finance.events
        .filter((item) => item.classification === "internal_transfer")
        .map((item) => item.id),
    },
  ];
  const { data, error } = await auth.supabase
    .from("investigations")
    .insert({
      ...record,
      status: finance.status === "complete" ? "complete" : "partial",
      findings: [...ledgerFindings, ...findings],
      evidence_manifest: {
        ...record.evidence_manifest,
        walletSnapshots: finance.snapshots,
        eventCount: finance.events.length,
      },
      calculations: [
        {
          formula: "sum(latest priced holdings per active wallet)",
          result: finance.totalValueUsd,
          currency: "USD",
          methodology_version: finance.methodology,
        },
      ],
      limitations: [
        ...(finance.missingWallets.length
          ? [`Wallets awaiting import: ${finance.missingWallets.join(", ")}`]
          : []),
        "Historical performance requires opening balances and complete period activity.",
      ],
    })
    .select(
      "id,question,status,findings,evidence_manifest,calculations,limitations,created_at,updated_at",
    )
    .single();
  if (error)
    return NextResponse.json(
      { error: "Investigation could not be saved." },
      { status: 503, headers: noStore },
    );
  return NextResponse.json({ data }, { status: 201, headers: noStore });
}
