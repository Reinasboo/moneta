import { NextResponse } from "next/server";
import {
  capabilitiesFor,
  getPlatformCapability,
} from "@/lib/coingecko-platform";
import { normalizeResearch } from "@/lib/coingecko-platform";
import { authorizeMonetaRequest } from "@/lib/auth/authorize-request";
import { CoinGeckoError } from "@/lib/coingecko";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "private, no-store" };

export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode =
    url.searchParams.get("mode") === "business" ? "business" : "personal";
  const id = url.searchParams.get("capability");
  if (!id)
    return NextResponse.json(
      { data: capabilitiesFor(mode), asOf: new Date().toISOString() },
      { headers: noStore },
    );
  const auth = await authorizeMonetaRequest(request);
  if (!auth.authorized)
    return NextResponse.json(
      { error: "Sign in to explore market research." },
      { status: auth.status, headers: noStore },
    );
  try {
    const data = await getPlatformCapability(id, {
      network: url.searchParams.get("network") ?? undefined,
      address: url.searchParams.get("address") ?? undefined,
      assetId: url.searchParams.get("assetId") ?? undefined,
      query: url.searchParams.get("query") ?? undefined,
      exchangeId: url.searchParams.get("exchangeId") ?? undefined,
      entityId: url.searchParams.get("entityId") ?? undefined,
      categoryId: url.searchParams.get("categoryId") ?? undefined,
      timeframe: url.searchParams.get("timeframe") ?? undefined,
      days: url.searchParams.get("days") ?? undefined,
      date: url.searchParams.get("date") ?? undefined,
      page: url.searchParams.has("page")
        ? Number(url.searchParams.get("page"))
        : undefined,
      perPage: url.searchParams.has("perPage")
        ? Number(url.searchParams.get("perPage"))
        : undefined,
      probe: url.searchParams.get("probe") === "1",
    });
    return NextResponse.json(
      {
        data: normalizeResearch(data),
        capability: id,
        source: "coingecko",
        asOf: new Date().toISOString(),
      },
      { headers: noStore },
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Provider data is unavailable.";
    const gated =
      error instanceof CoinGeckoError && [401, 403].includes(error.status);
    const status = gated
      ? 403
      : error instanceof CoinGeckoError && error.status === 429
        ? 429
        : /unknown|invalid|required/i.test(message)
          ? 400
          : 502;
    return NextResponse.json(
      {
        error: gated
          ? "This research data is not available on the current data plan."
          : message,
        capability: id,
        asOf: new Date().toISOString(),
      },
      { status, headers: noStore },
    );
  }
}
