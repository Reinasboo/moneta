import { NextResponse } from "next/server";
import {
  FxProviderError,
  getHistoricalFxRates,
  getLatestFxRate,
} from "@/lib/fx";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const search = new URL(request.url).searchParams;
  const base = search.get("base") ?? "";
  const quote = search.get("quote") ?? "";
  const from = search.get("from");
  const to = search.get("to");

  if (!/^[A-Za-z]{3}$/.test(base) || !/^[A-Za-z]{3}$/.test(quote)) {
    return NextResponse.json(
      { error: "base and quote must be three-letter currency codes." },
      { status: 400 },
    );
  }
  if ((from === null) !== (to === null)) {
    return NextResponse.json(
      { error: "from and to must be provided together." },
      { status: 400 },
    );
  }
  if (from !== null && to !== null) {
    const rangeDays =
      (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) /
      86_400_000;
    if (Number.isFinite(rangeDays) && rangeDays > 366) {
      return NextResponse.json(
        { error: "Historical exchange-rate requests are limited to 366 days." },
        { status: 400 },
      );
    }
  }

  try {
    if (from !== null && to !== null) {
      const data = await getHistoricalFxRates(base, quote, from, to);
      return NextResponse.json(
        { data, source: "Frankfurter" },
        {
          headers: {
            "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=43200",
          },
        },
      );
    }

    const data = await getLatestFxRate(base, quote);
    return NextResponse.json(
      { data, source: base.toUpperCase() === quote.toUpperCase() ? "identity" : "Frankfurter" },
      {
        headers: {
          "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600",
        },
      },
    );
  } catch (error) {
    if (error instanceof FxProviderError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }
    console.error("Unexpected exchange-rate service failure", error);
    return NextResponse.json(
      { error: "Exchange rates are temporarily unavailable." },
      { status: 502 },
    );
  }
}
