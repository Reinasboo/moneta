import { NextResponse } from "next/server";
import { authorizeMonetaRequest } from "@/lib/auth/authorize-request";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "private, no-store" };
const idPattern = /^[0-9a-f-]{36}$/i;

export async function GET(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized) return NextResponse.json({ error: auth.error }, { status: auth.status, headers: noStore });
  const url = new URL(request.url);
  const workspaceId = url.searchParams.get("workspaceId");
  if (!workspaceId || !idPattern.test(workspaceId)) return NextResponse.json({ error: "A valid workspaceId is required." }, { status: 400, headers: noStore });
  const { data, error } = await auth.supabase.from("report_snapshots").select("id,report_type,period_start,period_end,status,methodology_version,source_snapshot,generated_at").eq("workspace_id", workspaceId).order("generated_at", { ascending: false });
  if (error) return NextResponse.json({ error: "Reports could not be loaded." }, { status: 503, headers: noStore });
  if (url.searchParams.get("format") === "csv") {
    const rows = [["Report","Period start","Period end","Status","Methodology","Generated at"], ...(data ?? []).map((row) => [row.report_type, row.period_start ?? "", row.period_end ?? "", row.status, row.methodology_version, row.generated_at])];
    const csv = rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\r\n");
    return new Response(csv, { headers: { ...noStore, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": "attachment; filename=moneta-reports.csv" } });
  }
  return NextResponse.json({ data: data ?? [], asOf: new Date().toISOString(), methodology: "Records retain their source snapshot and calculation version." }, { headers: noStore });
}

export async function POST(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized) return NextResponse.json({ error: auth.error }, { status: auth.status, headers: noStore });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const workspaceId = typeof body?.workspaceId === "string" ? body.workspaceId : "";
  const reportType = typeof body?.reportType === "string" ? body.reportType.trim() : "";
  if (!idPattern.test(workspaceId) || !reportType || reportType.length > 120) return NextResponse.json({ error: "Workspace and report type are required." }, { status: 400, headers: noStore });
  const sourceSnapshot = body?.sourceSnapshot && typeof body.sourceSnapshot === "object" ? body.sourceSnapshot : {};
  const { data, error } = await auth.supabase.from("report_snapshots").insert({ workspace_id: workspaceId, report_type: reportType, period_start: typeof body?.periodStart === "string" ? body.periodStart : null, period_end: typeof body?.periodEnd === "string" ? body.periodEnd : null, methodology_version: typeof body?.methodologyVersion === "string" ? body.methodologyVersion : "snapshot-v1", source_snapshot: sourceSnapshot, generated_by: auth.userId }).select("id,report_type,period_start,period_end,status,methodology_version,source_snapshot,generated_at").single();
  if (error) return NextResponse.json({ error: "Report snapshot could not be saved." }, { status: 503, headers: noStore });
  return NextResponse.json({ data }, { status: 201, headers: noStore });
}
