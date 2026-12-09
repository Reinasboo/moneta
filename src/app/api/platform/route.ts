import { NextResponse } from "next/server";
import { capabilitiesFor, getPlatformCapability } from "@/lib/coingecko-platform";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "private, no-store" };

export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("mode") === "business" ? "business" : "personal";
  const id = url.searchParams.get("capability");
  if (!id) return NextResponse.json({ data: capabilitiesFor(mode), asOf: new Date().toISOString() }, { headers: noStore });
  try {
    const data = await getPlatformCapability(id, {
      network: url.searchParams.get("network") ?? undefined,
      address: url.searchParams.get("address") ?? undefined,
      assetId: url.searchParams.get("assetId") ?? undefined,
      query: url.searchParams.get("query") ?? undefined,
      page: url.searchParams.has("page") ? Number(url.searchParams.get("page")) : undefined,
      perPage: url.searchParams.has("perPage") ? Number(url.searchParams.get("perPage")) : undefined,
      probe: url.searchParams.get("probe") === "1",
    });
    return NextResponse.json({ data, capability: id, source: "coingecko", asOf: new Date().toISOString() }, { headers: noStore });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Provider data is unavailable.";
    const status = /unknown|invalid|required/i.test(message) ? 400 : 502;
    return NextResponse.json({ error: message, capability: id, asOf: new Date().toISOString() }, { status, headers: noStore });
  }
}
