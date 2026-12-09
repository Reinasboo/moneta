import { NextResponse } from "next/server";
import { authorizeMonetaRequest } from "@/lib/auth/authorize-request";
import { getWorkspaceFinance } from "@/lib/workspace-finance";
import { getWorkspaceIntelligence } from "@/lib/moneta-intelligence";
import { getLatestFxRate } from "@/lib/fx";
import { csvRows, financialReportPdf } from "@/lib/report-export";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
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
  const query = new URL(request.url).searchParams;
  const workspaceId = query.get("workspaceId") ?? "";
  if (!idPattern.test(workspaceId))
    return NextResponse.json({ error: "Choose a workspace." }, { status: 400 });
  let builder = auth.supabase
    .from("report_snapshots")
    .select(
      "id,report_type,period_start,period_end,status,methodology_version,source_snapshot,generated_at",
    )
    .eq("workspace_id", workspaceId)
    .order("generated_at", { ascending: false })
    .limit(100);
  if (query.get("reportId")) builder = builder.eq("id", query.get("reportId"));
  const { data, error } = await builder;
  if (error)
    return NextResponse.json(
      { error: "Reports could not be loaded." },
      { status: 503 },
    );
  const format = query.get("format");
  if (!format)
    return NextResponse.json({ data: data ?? [] }, { headers: noStore });
  if (!["csv", "pdf"].includes(format))
    return NextResponse.json({ error: "Choose CSV or PDF." }, { status: 400 });
  const report = data?.[0];
  if (!report)
    return NextResponse.json(
      { error: "Create a report first." },
      { status: 404 },
    );
  const snapshot = report.source_snapshot as Awaited<
    ReturnType<typeof getWorkspaceFinance>
  > & { fx?: unknown; intelligence?: Awaited<ReturnType<typeof getWorkspaceIntelligence>> };
  const rows: unknown[][] = [
    ["Moneta report", report.report_type],
    ["Generated", report.generated_at],
    ["Method", report.methodology_version],
    ["Imported value USD", snapshot.totalValueUsd ?? ""],
    ["Coverage", snapshot.status ?? "unknown"],
    ["Financial brief", snapshot.intelligence?.briefing.headline ?? ""],
    ["Previous snapshot value USD", snapshot.intelligence?.briefing.openingValueUsd ?? ""],
    ["Snapshot change USD", snapshot.intelligence?.briefing.changeValueUsd ?? ""],
    ...(snapshot.intelligence?.attention ?? []).map((item) => ["Needs attention", item.title, item.detail]),
    [],
    ["Wallet", "Asset", "Quantity", "Price USD", "Value USD", "Observed at"],
    ...(snapshot.holdings ?? []).map((item) => [
      item.walletName,
      item.symbol ?? item.tokenAddress,
      item.balance,
      item.priceUsd,
      item.valueUsd,
      item.observedAt,
    ]),
    [],
    ["Transaction", "When", "Direction", "Category", "Quantity", "Asset"],
    ...(snapshot.events ?? []).map((event) => [
      event.transaction_hash,
      event.occurred_at,
      event.direction,
      event.classification,
      event.quantity,
      event.asset_address,
    ]),
  ];
  if (format === "csv")
    return new Response(csvRows(rows), {
      headers: {
        ...noStore,
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename=moneta-${report.id}.csv`,
      },
    });
  const bytes = await financialReportPdf(
    `${snapshot.workspace?.name ?? "Workspace"} financial snapshot`,
    rows.map((row) => row.map((value) => String(value ?? "")).join(" | ")),
  );
  return new Response(Buffer.from(bytes), {
    headers: {
      ...noStore,
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename=moneta-${report.id}.pdf`,
    },
  });
}
export async function POST(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized)
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  const body = await request.json().catch(() => null);
  const workspaceId = body?.workspaceId ?? "";
  if (!idPattern.test(workspaceId))
    return NextResponse.json({ error: "Choose a workspace." }, { status: 400 });
  try {
    const snapshot = await getWorkspaceFinance(auth.supabase, workspaceId);
    const intelligence = await getWorkspaceIntelligence(auth.supabase, workspaceId);
    let fx = null;
    try {
      fx = await getLatestFxRate("USD", snapshot.workspace.base_currency);
    } catch {
      /* Preserve missing conversion instead of relabeling USD. */
    }
    const { data, error } = await createSupabaseServiceClient()
      .from("report_snapshots")
      .insert({
        workspace_id: workspaceId,
        report_type: "Financial snapshot",
        status: snapshot.status,
        methodology_version: snapshot.methodology,
        source_snapshot: { ...snapshot, fx, intelligence },
        generated_by: auth.userId,
      })
      .select("id,report_type,status,generated_at")
      .single();
    if (error) throw error;
    return NextResponse.json({ data }, { status: 201, headers: noStore });
  } catch {
    return NextResponse.json(
      {
        error:
          "A financial snapshot could not be generated from this workspace.",
      },
      { status: 503 },
    );
  }
}
