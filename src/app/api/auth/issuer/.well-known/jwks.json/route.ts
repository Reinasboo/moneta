import { NextResponse } from "next/server";
import { getAuthBridgeConfiguration } from "@/lib/auth/config";
import { getMonetaJwks } from "@/lib/auth/tokens";

export const runtime = "nodejs";

export async function GET() {
  const configuration = getAuthBridgeConfiguration();
  if (!configuration.configured) {
    return NextResponse.json(
      { error: configuration.error },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const jwks = await getMonetaJwks(configuration.value);
    return NextResponse.json(jwks, {
      headers: { "Cache-Control": "public, max-age=300" },
    });
  } catch (error) {
    console.error(
      "Moneta signing public key could not be loaded",
      error instanceof Error ? error.message : "Unknown server error",
    );
    return NextResponse.json(
      { error: "The authentication signing key is not available." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
