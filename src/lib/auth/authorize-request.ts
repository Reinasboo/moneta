import { getAuthBridgeConfiguration } from "@/lib/auth/config";
import {
  InvalidMonetaAccessTokenError,
  verifyMonetaAccessToken,
} from "@/lib/auth/tokens";
import { createSupabaseUserClient } from "@/lib/supabase/server";

export type MonetaRequestAuthorization =
  | {
      authorized: true;
      userId: string;
      supabase: ReturnType<typeof createSupabaseUserClient>;
    }
  | {
      authorized: false;
      status: 401 | 503;
      error: string;
    };

export async function authorizeMonetaRequest(
  request: Request,
): Promise<MonetaRequestAuthorization> {
  const configuration = getAuthBridgeConfiguration();
  if (!configuration.configured) {
    return {
      authorized: false,
      status: 503,
      error: configuration.error,
    };
  }

  const authorization = request.headers.get("authorization") ?? "";
  const match = /^Bearer ([^\s]+)$/i.exec(authorization);
  if (!match || match[1].length > 16_384) {
    return {
      authorized: false,
      status: 401,
      error: "A valid Moneta session is required.",
    };
  }

  try {
    const userId = await verifyMonetaAccessToken(
      match[1],
      configuration.value,
    );
    return {
      authorized: true,
      userId,
      supabase: createSupabaseUserClient(match[1]),
    };
  } catch (error) {
    if (error instanceof InvalidMonetaAccessTokenError) {
      return {
        authorized: false,
        status: 401,
        error: "A valid Moneta session is required.",
      };
    }
    console.error(
      "Moneta access token verification failed",
      error instanceof Error ? error.message : "Unknown server error",
    );
    return {
      authorized: false,
      status: 503,
      error: "Moneta authentication is temporarily unavailable.",
    };
  }
}
