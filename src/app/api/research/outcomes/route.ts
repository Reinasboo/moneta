import { NextResponse } from "next/server";
import { CoinGeckoError } from "@/lib/coingecko";
import {
  getPlatformCapability,
  type CapabilityInput,
} from "@/lib/coingecko-platform";
import {
  participantOutcomeDatasetFromProvider,
  participantOutcomeTokenAddress,
  participantOutcomeTradeLimit,
} from "@/lib/participant-outcomes";
import { isSolanaPublicKey } from "@/lib/solana";

export const runtime = "nodejs";

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function tradeRows(payload: unknown): unknown[] {
  const rows = record(payload).data;
  if (!Array.isArray(rows))
    throw new Error("The token trade response has an unexpected shape.");
  return rows.slice(0, participantOutcomeTradeLimit);
}

function nextCursor(payload: unknown): string | null {
  const cursor = record(record(payload).meta).next_cursor;
  if (cursor === undefined || cursor === null || cursor === "") return null;
  if (
    typeof cursor !== "string" ||
    cursor.length > 2048 ||
    /[\u0000-\u001f\u007f]/.test(cursor)
  )
    throw new Error("The token trade response has an invalid pagination cursor.");
  return cursor;
}

function unavailableMarkHistory(error: unknown) {
  if (
    error instanceof CoinGeckoError &&
    [401, 403, 404].includes(error.status)
  )
    return {
      payload: { data: { attributes: { ohlcv_list: [] } } },
      status: "unavailable" as const,
    };
  throw error;
}

function errorResponse(error: unknown) {
  if (error instanceof CoinGeckoError && error.status === 429) {
    return NextResponse.json(
      { error: "Participant data is rate-limited. Please try again shortly." },
      { status: 429 },
    );
  }
  if (error instanceof CoinGeckoError && [401, 403].includes(error.status)) {
    return NextResponse.json(
      {
        error:
          "Token-wide trade history is not available on the configured CoinGecko plan.",
      },
      { status: 503 },
    );
  }
  return NextResponse.json(
    { error: "Participant outcomes are temporarily unavailable." },
    { status: 503 },
  );
}

export async function GET(request: Request) {
  const search = new URL(request.url).searchParams;
  const pool = search.get("pool") ?? "";
  if (!isSolanaPublicKey(pool)) {
    return NextResponse.json(
      { error: "Choose a valid Solana liquidity pool." },
      { status: 400 },
    );
  }

  const cursor = search.get("cursor");
  if (cursor !== null) {
    const token = search.get("token") ?? "";
    if (
      !isSolanaPublicKey(token) ||
      cursor.length === 0 ||
      cursor.length > 2048 ||
      /[\u0000-\u001f\u007f]/.test(cursor)
    ) {
      return NextResponse.json(
        { error: "A valid token-trade history cursor is required." },
        { status: 400 },
      );
    }

    try {
      const trades = await getPlatformCapability("token-trades", {
        network: "solana",
        address: token,
        perPage: participantOutcomeTradeLimit,
        cursor,
      } satisfies CapabilityInput);
      return NextResponse.json(
        { trades: tradeRows(trades), nextCursor: nextCursor(trades) },
        { headers: { "Cache-Control": "no-store" } },
      );
    } catch (error) {
      return errorResponse(error);
    }
  }

  try {
    const poolDetails = await getPlatformCapability("pool-details", {
      network: "solana",
      address: pool,
    });
    const token = participantOutcomeTokenAddress(poolDetails);
    const [trades, ohlcvResult] = await Promise.all([
      getPlatformCapability("token-trades", {
        network: "solana",
        address: token,
        perPage: participantOutcomeTradeLimit,
      }),
      getPlatformCapability("token-ohlcv", {
        network: "solana",
        address: token,
        timeframe: "hour",
      }).then(
        (payload) => ({ payload, status: "available" as const }),
        (error: unknown) => unavailableMarkHistory(error),
      ),
    ]);
    const initialTradeRows = tradeRows(trades);
    let remainingCursor = nextCursor(trades);
    const seenCursors = new Set<string>();
    // Establish a useful starting sample instead of making every reader load it.
    // Keep the request bounded; deeper history remains cursor-paginated.
    for (let page = 1; page < 4 && remainingCursor; page += 1) {
      if (seenCursors.has(remainingCursor)) break;
      seenCursors.add(remainingCursor);
      try {
        const older = await getPlatformCapability("token-trades", {
          network: "solana", address: token,
          perPage: participantOutcomeTradeLimit, cursor: remainingCursor,
        });
        const rows = tradeRows(older);
        if (!rows.length) { remainingCursor = null; break; }
        initialTradeRows.push(...rows);
        remainingCursor = nextCursor(older);
      } catch {
        // Preserve the successful sample and cursor so the reader can retry.
        break;
      }
    }
    const observedAt = new Date().toISOString();
    const data = participantOutcomeDatasetFromProvider(
      pool,
      poolDetails,
      { data: initialTradeRows },
      observedAt,
      ohlcvResult.payload,
      ohlcvResult.status,
    );
    const candleRows =
      record(record(record(ohlcvResult.payload).data).attributes).ohlcv_list;
    if (!Array.isArray(candleRows))
      throw new Error("The token price history response has an unexpected shape.");

    return NextResponse.json(
      {
        data,
        rawTradeRows: initialTradeRows,
        rawCandleRows: candleRows,
        nextCursor: remainingCursor,
        source: "CoinGecko Onchain",
        methodology: "token-sample-fifo-v3",
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
