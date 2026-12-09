import { getSupabaseConfiguration } from "@/lib/supabase/config";

export type AuthBridgeConfiguration = {
  appId: string;
  supabaseUrl: string;
  supabasePublishableKey: string;
  supabaseServiceRoleKey: string;
  issuer: string;
  keyId: string;
  signingPrivateKey: string;
};

export type AuthBridgeConfigurationResult =
  | { configured: true; value: AuthBridgeConfiguration }
  | { configured: false; error: string };

export function getAuthBridgeConfiguration(): AuthBridgeConfigurationResult {
  const supabase = getSupabaseConfiguration();
  const appId = process.env.NEXT_PUBLIC_PRIVY_APP_ID?.trim() ?? "";
  const supabaseServiceRoleKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";
  const issuer = (process.env.MONETA_AUTH_ISSUER?.trim() ?? "").replace(
    /\/+$/,
    "",
  );
  const keyId =
    process.env.MONETA_AUTH_KEY_ID?.trim() || "moneta-auth-v1";
  const signingPrivateKey =
    process.env.MONETA_AUTH_PRIVATE_KEY?.replace(/\\n/g, "\n").trim() ?? "";

  if (
    !supabase.configured ||
    !appId ||
    !supabaseServiceRoleKey ||
    !issuer ||
    !signingPrivateKey
  ) {
    return {
      configured: false,
      error:
        "Privy and the server-side Supabase authentication bridge are not fully configured.",
    };
  }

  let issuerUrl: URL;
  try {
    issuerUrl = new URL(issuer);
  } catch {
    return {
      configured: false,
      error: "MONETA_AUTH_ISSUER must be a valid absolute URL.",
    };
  }
  const localHttpHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);
  if (
    (issuerUrl.protocol !== "https:" &&
      !(issuerUrl.protocol === "http:" &&
        localHttpHosts.has(issuerUrl.hostname))) ||
    issuerUrl.username ||
    issuerUrl.password ||
    issuerUrl.search ||
    issuerUrl.hash
  ) {
    return {
      configured: false,
      error:
        "MONETA_AUTH_ISSUER must use HTTPS, except for localhost development, and cannot include credentials, a query, or a fragment.",
    };
  }
  if (!/^[A-Za-z0-9._-]{1,64}$/.test(keyId)) {
    return {
      configured: false,
      error: "MONETA_AUTH_KEY_ID contains unsupported characters.",
    };
  }
  if (!signingPrivateKey.includes("BEGIN PRIVATE KEY")) {
    return {
      configured: false,
      error:
        "The Moneta signing key must be a PEM-encoded private key.",
    };
  }

  return {
    configured: true,
    value: {
      appId,
      supabaseUrl: supabase.url,
      supabasePublishableKey: supabase.publishableKey,
      supabaseServiceRoleKey,
      issuer: issuerUrl.toString().replace(/\/+$/, ""),
      keyId,
      signingPrivateKey,
    },
  };
}
