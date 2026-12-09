import { NextResponse } from "next/server";
import { authorizeMonetaRequest } from "@/lib/auth/authorize-request";
import { getGlobalMarketOverview } from "@/lib/coingecko";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "private, no-store" };
const idPattern = /^[0-9a-f-]{36}$/i;

export async function GET(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized) return NextResponse.json({ error: auth.error }, { status: auth.status, headers: noStore });
  const workspaceId = new URL(request.url).searchParams.get("workspaceId");
  if (!workspaceId || !idPattern.test(workspaceId)) return NextResponse.json({ error: "A valid workspaceId is required." }, { status: 400, headers: noStore });
  const { data, error } = await auth.supabase.from("investigations").select("id,question,status,findings,evidence_manifest,calculations,limitations,created_at,updated_at").eq("workspace_id", workspaceId).order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: "Investigations could not be loaded." }, { status: 503, headers: noStore });
  return NextResponse.json({ data: data ?? [], asOf: new Date().toISOString() }, { headers: noStore });
}

export async function POST(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized) return NextResponse.json({ error: auth.error }, { status: auth.status, headers: noStore });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const workspaceId = typeof body?.workspaceId === "string" ? body.workspaceId : "";
  const question = typeof body?.question === "string" ? body.question.trim() : "";
  if (!idPattern.test(workspaceId) || !question || question.length > 2000) return NextResponse.json({ error: "Workspace and question are required." }, { status: 400, headers: noStore });
  let global: Awaited<ReturnType<typeof getGlobalMarketOverview>> | null = null;
  try { global = await getGlobalMarketOverview(); } catch { /* keep the investigation honest when the provider is down */ }
  const findings = [{ claim: global ? "Global market context was retrieved." : "Market context could not be retrieved.", value: global ? { marketCapUsd: global.totalMarketCapUsd, volume24hUsd: global.totalVolumeUsd, change24hPercent: global.marketCapChangePercentage24hUsd } : null, explanation: global ? "This is context, not a conclusion about wallet flows." : "The provider did not return data, so no market conclusion was made.", confidence: global ? 0.99 : 0, evidence_refs: global ? ["coingecko:/global"] : [] }];
  const record = { workspace_id: workspaceId, question, status: "complete", findings, evidence_manifest: { sources: global ? [{ source: "coingecko", endpoint: "/global", observedAt: new Date().toISOString() }] : [], workspaceScoped: true }, calculations: [], limitations: global ? ["Wallet-level movements require an active wallet sync."] : ["Market provider unavailable; retry before relying on this investigation."], created_by: auth.userId };
  const { data, error } = await auth.supabase.from("investigations").insert(record).select("id,question,status,findings,evidence_manifest,calculations,limitations,created_at,updated_at").single();
  if (error) return NextResponse.json({ error: "Investigation could not be saved." }, { status: 503, headers: noStore });
  return NextResponse.json({ data }, { status: 201, headers: noStore });
}
