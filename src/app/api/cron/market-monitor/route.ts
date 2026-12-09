import { NextResponse } from "next/server";
import { getMarketOverview } from "@/lib/coingecko";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

function authorised(request: Request) {
  const expected = process.env.MONETA_CRON_SECRET?.trim() ?? "";
  const supplied = request.headers.get("x-moneta-cron-secret")?.trim() ?? "";
  return Boolean(expected && supplied && supplied === expected);
}

export async function POST(request: Request) {
  if (!authorised(request)) return NextResponse.json({ error: "A valid scheduler secret is required." }, { status: 401 });
  try {
    const supabase = createSupabaseServiceClient();
    const market = await getMarketOverview(100);
    const { data: alerts, error } = await supabase.from("market_alerts").select("id,workspace_id,kind,target,threshold,direction").eq("is_active", true);
    if (error) throw error;
    const now = new Date();
    const events: Array<Record<string, unknown>> = [];
    for (const coin of market) {
      for (const alert of alerts ?? []) {
        if (alert.target.toLowerCase() !== coin.id.toLowerCase() && alert.target.toLowerCase() !== coin.symbol.toLowerCase()) continue;
        const value = alert.kind === "percentage" ? coin.change24h : coin.priceUsd;
        if (value === null || (alert.threshold !== null && alert.direction === "above" && value < Number(alert.threshold)) || (alert.threshold !== null && alert.direction === "below" && value > Number(alert.threshold))) continue;
        events.push({ alert_id: alert.id, workspace_id: alert.workspace_id, dedupe_key: `${coin.id}:${alert.kind}:${now.toISOString().slice(0, 13)}`, payload: { coinId: coin.id, symbol: coin.symbol, value, kind: alert.kind, observedAt: now.toISOString() } });
      }
    }
    if (events.length) await supabase.from("alert_events").upsert(events, { onConflict: "alert_id,dedupe_key", ignoreDuplicates: true });
    return NextResponse.json({ evaluated: alerts?.length ?? 0, created: events.length, observedAt: now.toISOString() }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Market monitor failed", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "The market monitor could not complete." }, { status: 503 });
  }
}
