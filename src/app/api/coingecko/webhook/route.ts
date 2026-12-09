import { NextResponse } from "next/server";
import { verifyCoinGeckoWebhook } from "@/lib/coingecko-webhook";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
export const runtime = "nodejs";
export async function POST(request: Request) {
  const secret = process.env.COINGECKO_WEBHOOK_SECRET?.trim();
  if (!secret)
    return NextResponse.json(
      { error: "Webhook is not configured." },
      { status: 503 },
    );
  if (Number(request.headers.get("content-length") ?? 0) > 1048576)
    return NextResponse.json({ error: "Payload too large." }, { status: 413 });
  const raw = await request.text();
  if (Buffer.byteLength(raw) > 1048576)
    return NextResponse.json({ error: "Payload too large." }, { status: 413 });
  if (!verifyCoinGeckoWebhook(raw, request.headers, secret))
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }
  const type = String(payload.type ?? payload.event_type ?? "unknown");
  const { error } = await createSupabaseServiceClient()
    .from("market_updates")
    .upsert(
      {
        event_id: request.headers.get("x-cg-event-id"),
        event_type: type,
        payload,
      },
      { onConflict: "event_id", ignoreDuplicates: true },
    );
  return error
    ? NextResponse.json({ error: "Event could not be saved." }, { status: 503 })
    : NextResponse.json({ received: true });
}
