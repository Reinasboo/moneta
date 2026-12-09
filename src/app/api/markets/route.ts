import { NextResponse } from "next/server";
import { CoinGeckoError, getMarketOverview } from "@/lib/coingecko";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const requestedPerPage = new URL(request.url).searchParams.get("perPage");
  const perPage = requestedPerPage === null ? 50 : Number(requestedPerPage);

  if (!Number.isInteger(perPage) || perPage < 1 || perPage > 100) {
    return NextResponse.json(
      { error: "perPage must be an integer between 1 and 100." },
      { status: 400 },
    );
  }

  try {
    const markets = await getMarketOverview(perPage);
    return NextResponse.json(
      { data: markets, source: "coingecko", asOf: new Date().toISOString() },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" } },
    );
  } catch (error) {
    if (error instanceof CoinGeckoError) {
      console.error("CoinGecko market request failed", {
        status: error.status,
        message: error.message,
        providerMessage: error.providerMessage,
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
