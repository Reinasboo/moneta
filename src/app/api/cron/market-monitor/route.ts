import { NextResponse } from "next/server";
import { requestCoinGeckoJson } from "@/lib/coingecko";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

function authorised(request: Request) {
  const expected =
    process.env.CRON_SECRET?.trim() ||
    process.env.MONETA_CRON_SECRET?.trim() ||
    "";
  const supplied =
    request.headers
      .get("authorization")
      ?.replace(/^Bearer /, "")
      .trim() ||
    request.headers.get("x-moneta-cron-secret")?.trim() ||
    "";
  return Boolean(expected && supplied && supplied === expected);
}

export async function POST(request: Request) {
  if (!authorised(request))
    return NextResponse.json(
      { error: "A valid scheduler secret is required." },
      { status: 401 },
    );
  try {
    const supabase = createSupabaseServiceClient();
    const { data: alerts, error } = await supabase
      .from("market_alerts")
      .select("id,workspace_id,kind,target,threshold,direction")
      .eq("is_active", true);
    if (error) throw error;
    const targets = [
      ...new Set(
        (alerts ?? [])
          .filter((alert) =>
            ["price", "percentage", "volume"].includes(alert.kind),
          )
          .map((alert) => alert.target),
      ),
    ];
    const market: Array<{
      id: string;
      symbol: string;
      priceUsd: number;
      change24h: number | null;
      volume24hUsd: number | null;
    }> = [];
    for (let offset = 0; offset < targets.length; offset += 50) {
      const payload = await requestCoinGeckoJson(
        "/coins/markets",
        {
          vs_currency: "usd",
          ids: targets.slice(offset, offset + 50).join(","),
          per_page: "100",
        },
        60,
      );
      if (!Array.isArray(payload)) throw new Error("Invalid market response");
      for (const row of payload)
        if (
          row &&
          typeof row.id === "string" &&
          typeof row.current_price === "number"
        )
          market.push({
            id: row.id,
            symbol: String(row.symbol),
            priceUsd: row.current_price,
            change24h:
              typeof row.price_change_percentage_24h === "number"
                ? row.price_change_percentage_24h
                : null,
            volume24hUsd:
              typeof row.total_volume === "number" ? row.total_volume : null,
          });
    }
    const now = new Date();
    const events: Array<Record<string, unknown>> = [];
    for (const coin of market) {
      for (const alert of alerts ?? []) {
        if (
          alert.target.toLowerCase() !== coin.id.toLowerCase() &&
          alert.target.toLowerCase() !== coin.symbol.toLowerCase()
        )
          continue;
        if (!["price", "percentage", "volume"].includes(alert.kind)) continue;
        const value =
          alert.kind === "percentage"
            ? coin.change24h
            : alert.kind === "volume"
              ? coin.volume24hUsd
              : coin.priceUsd;
        if (
          value === null ||
          (alert.threshold !== null &&
            alert.direction === "above" &&
            value < Number(alert.threshold)) ||
          (alert.threshold !== null &&
            alert.direction === "below" &&
            value > Number(alert.threshold))
        )
          continue;
        events.push({
          alert_id: alert.id,
          workspace_id: alert.workspace_id,
          dedupe_key: `${coin.id}:${alert.kind}:${now.toISOString().slice(0, 13)}`,
          payload: {
            coinId: coin.id,
            symbol: coin.symbol,
            value,
            kind: alert.kind,
            observedAt: now.toISOString(),
          },
        });
      }
    }
    if (events.length) {
      const { error: eventError } = await supabase
        .from("alert_events")
        .upsert(events, {
          onConflict: "alert_id,dedupe_key",
          ignoreDuplicates: true,
        });
      if (eventError) throw eventError;
    }
    return NextResponse.json(
      {
        evaluated: alerts?.length ?? 0,
        created: events.length,
        observedAt: now.toISOString(),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error(
      "Market monitor failed",
      error instanceof Error ? error.message : "unknown",
    );
    return NextResponse.json(
      { error: "The market monitor could not complete." },
      { status: 503 },
    );
  }
}
export const GET = POST;
