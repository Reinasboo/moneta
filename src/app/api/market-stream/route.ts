import { NextResponse } from "next/server";
import { authorizeMonetaRequest } from "@/lib/auth/authorize-request";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
export const runtime = "nodejs";
export const maxDuration = 60;
export async function GET(request: Request) {
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized)
    return NextResponse.json(
      { error: "Sign in to view a live price." },
      { status: auth.status },
    );
  const coinId = new URL(request.url).searchParams.get("coinId") ?? "";
  if (!/^[a-z0-9-]{1,100}$/.test(coinId))
    return NextResponse.json({ error: "Choose an asset." }, { status: 400 });
  const key = process.env.COINGECKO_API_KEY?.trim();
  if (!key)
    return NextResponse.json(
      { error: "Live prices are unavailable." },
      { status: 503 },
    );
  const { data: lease, error } = await auth.supabase.rpc(
    "acquire_market_stream",
  );
  if (error || !lease)
    return NextResponse.json(
      { error: "Live sessions are busy. Please try again shortly." },
      { status: 429 },
    );
  let socket: WebSocket | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let closed = false;
  const release = () => {
    if (closed) return;
    closed = true;
    if (timer) clearTimeout(timer);
    socket?.close();
    void createSupabaseServiceClient()
      .from("market_stream_leases")
      .delete()
      .eq("id", lease)
      .then(() => {});
  };
  const stream = new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder();
      const send = (data: unknown) => {
        if (!closed)
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(data)}\n\n`),
          );
      };
      const end = () => {
        if (closed) return;
        send({ status: "ended" });
        controller.close();
        release();
      };
      try {
        socket = new WebSocket(
          `wss://stream.coingecko.com/v1?x_cg_pro_api_key=${encodeURIComponent(key)}`,
        );
        const identifier = JSON.stringify({ channel: "CGSimplePrice" });
        socket.onopen = () =>
          socket?.send(JSON.stringify({ command: "subscribe", identifier }));
        socket.onmessage = (event) => {
          try {
            const msg = JSON.parse(String(event.data));
            if (msg.type === "confirm_subscription")
              socket?.send(
                JSON.stringify({
                  command: "message",
                  identifier,
                  data: JSON.stringify({
                    coin_id: [coinId],
                    vs_currencies: ["usd"],
                    action: "set_tokens",
                  }),
                }),
              );
            const value = msg.message ?? msg;
            if (
              value.c === "C1" &&
              value.i === coinId &&
              typeof value.p === "number"
            )
              send({
                coinId,
                priceUsd: value.p,
                observedAt:
                  typeof value.t === "number"
                    ? new Date(value.t * 1000).toISOString()
                    : new Date().toISOString(),
              });
          } catch {
            /* Ignore non-price control messages. */
          }
        };
        socket.onerror = () => {
          send({
            error:
              "Live prices are temporarily unavailable. You can still use the market snapshot.",
          });
          end();
        };
        socket.onclose = end;
        timer = setTimeout(end, 45000);
        request.signal.addEventListener("abort", end, { once: true });
      } catch {
        end();
      }
    },
    cancel() {
      release();
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "private, no-store",
      "X-Accel-Buffering": "no",
    },
  });
}
