import { NextResponse } from "next/server";
import { authorizeMonetaRequest } from "@/lib/auth/authorize-request";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "private, no-store" };

export async function POST(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized) return NextResponse.json({ error: auth.error }, { status: auth.status, headers: noStore });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const workspaceId = typeof body?.workspaceId === "string" ? body.workspaceId : "";
  const target = typeof body?.target === "string" ? body.target.trim() : "";
  const value = typeof body?.value === "number" && Number.isFinite(body.value) ? body.value : null;
  if (!workspaceId || !target || value === null) return NextResponse.json({ error: "workspaceId, target and a numeric value are required." }, { status: 400, headers: noStore });
  const { data: alerts, error } = await auth.supabase.from("market_alerts").select("id,kind,target,threshold,direction,is_active").eq("workspace_id", workspaceId).eq("is_active", true);
  if (error) return NextResponse.json({ error: "Alert rules could not be evaluated." }, { status: 503, headers: noStore });
  const matched = (alerts ?? []).filter((alert) => alert.target.toLowerCase() === target.toLowerCase() && (alert.threshold === null || (alert.direction === "above" && value >= Number(alert.threshold)) || (alert.direction === "below" && value <= Number(alert.threshold)) || alert.direction === "any"));
  const events = matched.map((alert) => ({ alert_id: alert.id, workspace_id: workspaceId, dedupe_key: `${target}:${value}:${new Date().toISOString().slice(0, 13)}`, payload: { target, value, observedAt: new Date().toISOString() } }));
  if (events.length) await auth.supabase.from("alert_events").upsert(events, { onConflict: "alert_id,dedupe_key", ignoreDuplicates: true });
  return NextResponse.json({ data: matched.map((alert) => ({ alertId: alert.id, kind: alert.kind, target: alert.target, value })), evaluated: alerts?.length ?? 0, asOf: new Date().toISOString() }, { headers: noStore });
}
