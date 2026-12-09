import { NextResponse } from "next/server";
import { CoinGeckoError, getMarketCategories } from "@/lib/coingecko";

export const runtime = "nodejs";

export async function GET() {
  try {
    const data = await getMarketCategories();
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
      console.error("CoinGecko category request failed", {
        status: error.status,
        message: error.message,
        providerMessage: error.providerMessage,
      });
      return NextResponse.json(
        { error: "Market categories are temporarily unavailable." },
        { status: 502 },
      );
    }

    console.error("Unexpected CoinGecko category failure", error);
    return NextResponse.json(
      { error: "Market categories are temporarily unavailable." },
      { status: 500 },
    );
  }
}
