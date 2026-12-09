import "server-only";

import { createClient } from "@supabase/supabase-js";
import { getAuthBridgeConfiguration } from "@/lib/auth/config";
import { getSupabaseConfiguration } from "@/lib/supabase/config";

const noSessionPersistence = {
  auth: {
    autoRefreshToken: false,
    detectSessionInUrl: false,
    persistSession: false,
  },
};

export function createSupabaseServiceClient() {
  const bridgeConfiguration = getAuthBridgeConfiguration();
  if (!bridgeConfiguration.configured) {
    throw new Error(bridgeConfiguration.error);
  }
  return createClient(
    bridgeConfiguration.value.supabaseUrl,
    bridgeConfiguration.value.supabaseServiceRoleKey,
    noSessionPersistence,
  );
}

export function createSupabaseUserClient(accessToken: string) {
  const configuration = getSupabaseConfiguration();
  if (!configuration.configured) {
    throw new Error(
      configuration.error ?? "Supabase is not configured for this application.",
    );
  }
  return createClient(configuration.url, configuration.publishableKey, {
    ...noSessionPersistence,
    accessToken: async () => accessToken,
  });
}
