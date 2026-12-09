import { NextResponse } from "next/server";
import {
  CoinGeckoError,
  getGlobalMarketOverview,
} from "@/lib/coingecko";

export const runtime = "nodejs";

export async function GET() {
  try {
    const data = await getGlobalMarketOverview();
    return NextResponse.json(
      { data, source: "coingecko", asOf: new Date().toISOString() },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
        },
      },
    );
  } catch (error) {
    if (error instanceof CoinGeckoError) {
      console.error("CoinGecko global market request failed", {
        status: error.status,
        message: error.message,
        providerMessage: error.providerMessage,
      });
      return NextResponse.json(
        { error: "Global market data is temporarily unavailable." },
        { status: 502 },
      );
    }

    console.error("Unexpected global market service failure", error);
    return NextResponse.json(
      { error: "Global market data is temporarily unavailable." },
      { status: 500 },
    );
  }
}
