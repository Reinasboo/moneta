export type SupabaseConfiguration =
  | {
      configured: true;
      url: string;
      publishableKey: string;
      error: null;
    }
  | { configured: false; error: string | null };

export function getSupabaseConfiguration(): SupabaseConfiguration {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ?? "";

  if (!url && !publishableKey) {
    return { configured: false, error: null };
  }

  if (!url || !publishableKey) {
    return {
      configured: false,
      error:
        "Set both NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local.",
    };
  }

  try {
    const parsedUrl = new URL(url);
    if (
      (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") ||
      parsedUrl.username ||
      parsedUrl.password ||
      parsedUrl.search ||
      parsedUrl.hash ||
      (parsedUrl.pathname !== "/" && parsedUrl.pathname !== "")
    ) {
      throw new Error("Supabase URL must be a project origin.");
    }
  } catch {
    return {
      configured: false,
      error:
        "NEXT_PUBLIC_SUPABASE_URL must be an HTTP or HTTPS Supabase project origin without credentials or a path.",
    };
  }

  return { configured: true, url, publishableKey, error: null };
}
