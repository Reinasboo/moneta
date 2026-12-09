"use client";

import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfiguration } from "@/lib/supabase/config";

export function createSupabaseBrowserClient(
  getAccessToken: () => Promise<string | null>,
): SupabaseClient {
  const configuration = getSupabaseConfiguration();
  if (!configuration.configured) {
    throw new Error(
      configuration.error ?? "Supabase is not configured for this application.",
    );
  }

  return createClient(
    configuration.url,
    configuration.publishableKey,
    {
      accessToken: getAccessToken,
      auth: {
        autoRefreshToken: false,
        detectSessionInUrl: false,
        persistSession: false,
      },
    },
  );
}
