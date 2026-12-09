import { NextResponse } from "next/server";
import {
  CoinGeckoError,
  getHistoricalMarketChart,
} from "@/lib/coingecko";

export const runtime = "nodejs";

const allowedDays = new Set(["1", "7", "14", "30", "90", "180", "365", "max"]);

export async function GET(
  request: Request,
  { params }: { params: Promise<{ coinId: string }> },
) {
  const { coinId } = await params;
  const days = new URL(request.url).searchParams.get("days") ?? "30";
  if (!/^[a-z0-9-]{1,100}$/.test(coinId)) {
    return NextResponse.json(
      { error: "coinId must be a valid CoinGecko asset identifier." },
      { status: 400 },
    );
  }
  if (!allowedDays.has(days)) {
    return NextResponse.json(
      { error: "days must be one of 1, 7, 14, 30, 90, 180, 365 or max." },
      { status: 400 },
    );
  }

  try {
    const data = await getHistoricalMarketChart(coinId, days);
    return NextResponse.json(
      { data, source: "coingecko", asOf: new Date().toISOString() },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      },
    );
  } catch (error) {
    if (error instanceof CoinGeckoError) {
      console.error("CoinGecko historical market request failed", {
        status: error.status,
        message: error.message,
        providerMessage: error.providerMessage,
      });
      return NextResponse.json(
        { error: "Historical market data is temporarily unavailable." },
        { status: 502 },
      );
    }

    console.error("Unexpected historical market service failure", error);
    return NextResponse.json(
      { error: "Historical market data is temporarily unavailable." },
      { status: 500 },
    );
  }
}
