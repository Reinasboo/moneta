import { NextResponse } from "next/server";
import { getSupportedFxCurrencies } from "@/lib/fx";

export const runtime = "nodejs";
export async function GET() {
  try {
    return NextResponse.json({ data: await getSupportedFxCurrencies() }, { headers: { "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600" } });
  } catch {
    return NextResponse.json({ error: "Currencies couldn’t be loaded. You can continue in US dollars and change this later." }, { status: 503 });
  }
}
