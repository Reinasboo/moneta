import { NextResponse } from "next/server";
import { getAuthBridgeConfiguration } from "@/lib/auth/config";

export async function GET() {
  const configuration = getAuthBridgeConfiguration();
  if (!configuration.configured) {
    return NextResponse.json(
      { error: configuration.error },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  const issuer = configuration.value.issuer;
  return NextResponse.json(
    {
      issuer,
      jwks_uri: `${issuer}/.well-known/jwks.json`,
      response_types_supported: ["id_token"],
      subject_types_supported: ["public"],
      id_token_signing_alg_values_supported: ["ES256"],
    },
    { headers: { "Cache-Control": "public, max-age=300" } },
  );
}
