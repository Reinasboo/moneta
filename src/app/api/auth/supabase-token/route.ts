import { NextResponse } from "next/server";
import { getAuthBridgeConfiguration } from "@/lib/auth/config";
import {
  InvalidPrivyAccessTokenError,
  issueMonetaAccessToken,
  verifyPrivyAccessToken,
} from "@/lib/auth/tokens";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const noStoreHeaders = { "Cache-Control": "no-store" };
const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function unauthorized() {
  return NextResponse.json(
    { error: "A valid Privy session is required." },
    { status: 401, headers: noStoreHeaders },
  );
}

export async function POST(request: Request) {
  const configuration = getAuthBridgeConfiguration();
  if (!configuration.configured) {
    return NextResponse.json(
      { error: configuration.error },
      { status: 503, headers: noStoreHeaders },
    );
  }

  const authorization = request.headers.get("authorization") ?? "";
  const match = /^Bearer ([^\s]+)$/i.exec(authorization);
  if (!match || match[1].length > 16_384) return unauthorized();

  let privySubject: string;
  try {
    privySubject = await verifyPrivyAccessToken(
      match[1],
      configuration.value,
    );
  } catch (error) {
    if (error instanceof InvalidPrivyAccessTokenError) return unauthorized();
    console.error("Privy verification key could not be loaded", error);
    return NextResponse.json(
      { error: "Privy authentication is temporarily unavailable." },
      { status: 503, headers: noStoreHeaders },
    );
  }

  try {
    const supabase = createSupabaseServiceClient();
    const { data: userId, error } = await supabase.rpc(
      "ensure_privy_identity",
      {
        p_subject: privySubject,
        p_display_name: null,
      },
    );
    if (error) {
      console.error("Privy identity provisioning failed", error.message);
      return NextResponse.json(
        { error: "Your Moneta profile could not be initialized." },
        { status: 503, headers: noStoreHeaders },
      );
    }
    if (typeof userId !== "string" || !uuidPattern.test(userId)) {
      console.error("Privy identity provisioning returned an invalid user ID");
      return NextResponse.json(
        { error: "Your Moneta profile could not be initialized." },
        { status: 503, headers: noStoreHeaders },
      );
    }

    const session = await issueMonetaAccessToken(
      userId,
      configuration.value,
    );
    return NextResponse.json(
      { ...session, userId },
      { headers: noStoreHeaders },
    );
  } catch (error) {
    console.error(
      "Supabase session exchange failed",
      error instanceof Error ? error.message : "Unknown server error",
    );
    return NextResponse.json(
      { error: "A Supabase session could not be issued." },
      { status: 503, headers: noStoreHeaders },
    );
  }
}
