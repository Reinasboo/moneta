import { NextResponse } from "next/server";
import { CoinGeckoError, searchCoins } from "@/lib/coingecko";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query.length < 2 || query.length > 80) {
    return NextResponse.json(
      { error: "q must contain between 2 and 80 characters." },
      { status: 400 },
    );
  }

  try {
    const data = await searchCoins(query);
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
      console.error("CoinGecko coin search failed", {
        status: error.status,
        message: error.message,
        providerMessage: error.providerMessage,
      });
      return NextResponse.json(
        { error: "Coin search is temporarily unavailable." },
        { status: 502 },
      );
    }

    console.error("Unexpected CoinGecko search failure", error);
    return NextResponse.json(
      { error: "Coin search is temporarily unavailable." },
      { status: 500 },
    );
  }
}
