import { NextResponse } from "next/server";
import { CoinGeckoError, getMarketOverview } from "@/lib/coingecko";

export const runtime = "nodejs";

export async function GET() {
  try {
    const markets = await getMarketOverview();
    return NextResponse.json(
      { data: markets, source: "coingecko", asOf: new Date().toISOString() },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" } },
    );
  } catch (error) {
    if (error instanceof CoinGeckoError) {
      console.error("CoinGecko market request failed", {
        status: error.status,
        message: error.message,
      });
      return NextResponse.json(
        { error: "Market data is temporarily unavailable." },
        { status: 502 },
      );
    }

    console.error("Unexpected market data service failure", error);
    return NextResponse.json(
      { error: "Market data is temporarily unavailable." },
      { status: 500 },
    );
  }
}
