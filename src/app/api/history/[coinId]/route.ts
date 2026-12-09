import { NextResponse } from "next/server";
import {
  CoinGeckoError,
  getHistoricalMarketChart,
} from "@/lib/coingecko";
import {
  FxProviderError,
  fxRateForDate,
  getHistoricalFxRates,
} from "@/lib/fx";
import { multiplyDecimalStrings } from "@/lib/financial-intelligence";

export const runtime = "nodejs";

const allowedDays = new Set(["1", "7", "14", "30", "90", "180", "365", "max"]);

export async function GET(
  request: Request,
  { params }: { params: Promise<{ coinId: string }> },
) {
  const { coinId } = await params;
  const search = new URL(request.url).searchParams;
  const days = search.get("days") ?? "30";
  const currency = (search.get("currency") ?? "USD").trim().toUpperCase();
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
  if (!/^[A-Z]{3}$/.test(currency)) {
    return NextResponse.json(
      { error: "currency must be a three-letter ISO code." },
      { status: 400 },
    );
  }
  if (currency !== "USD" && (days === "max" || Number(days) > 366)) {
    return NextResponse.json(
      { error: "Local-currency market history is limited to 366 days." },
      { status: 422 },
    );
  }

  try {
    let data = await getHistoricalMarketChart(coinId, days);
    if (currency !== "USD" && data.prices.length > 0) {
      const timestamps = [
        ...data.prices,
        ...data.marketCaps,
        ...data.volumes,
      ].map((point) => point.timestamp);
      const from = new Date(Math.min(...timestamps))
        .toISOString()
        .slice(0, 10);
      const to = new Date(Math.max(...timestamps))
        .toISOString()
        .slice(0, 10);
      const paddedFrom = new Date(
        Date.parse(`${from}T00:00:00Z`) - 7 * 86_400_000,
      )
        .toISOString()
        .slice(0, 10);
      const fxRates = await getHistoricalFxRates(
        "USD",
        currency,
        paddedFrom,
        to,
      );
      const convertSeries = (series: typeof data.prices) =>
        series.map((point) => {
          const date = new Date(point.timestamp).toISOString().slice(0, 10);
          const fxRate = fxRateForDate(date, fxRates);
          const converted = fxRate
            ? multiplyDecimalStrings(String(point.value), fxRate.rate)
            : null;
          const value = converted === null ? Number.NaN : Number(converted);
          if (!Number.isFinite(value)) {
            throw new FxProviderError(
              "A historical exchange rate is unavailable for part of this chart.",
              422,
            );
          }
          return { ...point, value };
        });
      data = {
        prices: convertSeries(data.prices),
        marketCaps: convertSeries(data.marketCaps),
        volumes: convertSeries(data.volumes),
      };
    }
    return NextResponse.json(
      {
        data,
        currency,
        source: currency === "USD" ? "coingecko" : "coingecko+frankfurter",
        asOf: new Date().toISOString(),
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      },
    );
  } catch (error) {
    if (error instanceof FxProviderError) {
      console.error("Frankfurter historical FX request failed", {
        status: error.status,
        message: error.message,
      });
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }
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
