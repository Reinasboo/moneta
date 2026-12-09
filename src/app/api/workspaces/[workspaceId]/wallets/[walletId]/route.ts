import { NextResponse } from "next/server";
import { CoinGeckoError } from "@/lib/coingecko";
import {
  getProviderReportedWalletPnl,
  getWalletBalances,
  getWalletTrades,
  getWalletTransfers,
} from "@/lib/coingecko-wallet";
import { authorizeMonetaRequest } from "@/lib/auth/authorize-request";
import { isSolanaPublicKey } from "@/lib/solana";

export const runtime = "nodejs";

const noStoreHeaders = { "Cache-Control": "private, no-store" };
const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function positiveInteger(
  value: string | null,
  fallback: number,
  maximum: number,
) {
  if (value === null) return fallback;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 && parsed <= maximum
    ? parsed
    : null;
}

function unavailable(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: noStoreHeaders });
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ workspaceId: string; walletId: string }> },
) {
  const { workspaceId, walletId } = await params;
  if (!uuidPattern.test(workspaceId) || !uuidPattern.test(walletId)) {
    return unavailable("Workspace and wallet identifiers must be valid UUIDs.", 400);
  }

  const url = new URL(request.url);
  const view = url.searchParams.get("view") ?? "balances";
  if (!["balances", "trades", "transfers", "provider-pnl"].includes(view)) {
    return unavailable(
      "view must be balances, trades, transfers or provider-pnl.",
      400,
    );
  }

  const page = positiveInteger(url.searchParams.get("page"), 1, 100000);
  const perPage = positiveInteger(url.searchParams.get("perPage"), 50, 100);
  if (page === null || perPage === null) {
    return unavailable("page or perPage is outside the supported range.", 400);
  }
  const cursor = url.searchParams.get("cursor");
  if (cursor !== null && (!cursor.trim() || cursor.length > 2048)) {
    return unavailable("cursor is invalid.", 400);
  }

  try {
    const authorization = await authorizeMonetaRequest(request);
    if (!authorization.authorized) {
      return unavailable(authorization.error, authorization.status);
    }
    const { supabase } = authorization;

    const { data: wallet, error: walletError } = await supabase
      .from("wallets")
      .select("id, network, address, status")
      .eq("workspace_id", workspaceId)
      .eq("id", walletId)
      .maybeSingle();
    if (walletError) {
      console.error("Wallet API authorization lookup failed", walletError.message);
      return unavailable("Unable to authorize wallet access.", 503);
    }
    if (!wallet) {
      return unavailable("Wallet not found or workspace access denied.", 404);
    }
    if (wallet.status !== "active") {
      return unavailable("Archived wallets cannot be refreshed.", 409);
    }
    if (wallet.network !== "solana") {
      return unavailable("This wallet network is not verified for provider syncing.", 422);
    }
    if (!isSolanaPublicKey(wallet.address)) {
      return unavailable("The registered wallet address is not a valid Solana public key.", 422);
    }

    let data;
    let coverageNote: string | undefined;
    if (view === "balances") {
      data = await getWalletBalances(wallet.address, page, perPage);
    } else if (view === "trades") {
      data = await getWalletTrades(wallet.address, cursor, perPage);
      coverageNote = "The provider's default trade window is the most recent seven days.";
    } else if (view === "transfers") {
      data = await getWalletTransfers(wallet.address, cursor, perPage);
      coverageNote = "Native SOL transfers are not included by this provider endpoint.";
    } else {
      data = await getProviderReportedWalletPnl(wallet.address, page, perPage);
      coverageNote = "This is provider-reported PnL, not a Moneta accounting calculation.";
    }

    return NextResponse.json(
      {
        data,
        source: "coingecko",
        asOf: new Date().toISOString(),
        ...(coverageNote ? { coverageNote } : {}),
      },
      { headers: noStoreHeaders },
    );
  } catch (error) {
    if (error instanceof CoinGeckoError) {
      console.error("CoinGecko wallet request failed", {
        status: error.status,
        message: error.message,
        providerMessage: error.providerMessage,
      });
      return unavailable(
        "Wallet data is temporarily unavailable from the provider.",
        error.status === 429 ? 503 : 502,
      );
    }

    console.error("Unexpected wallet data service failure", error);
    return unavailable("Wallet data is temporarily unavailable.", 500);
  }
}
