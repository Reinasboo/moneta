"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useMonetaAuth } from "@/lib/auth/moneta-auth";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { overviewDestination, type WorkspaceMode } from "@/lib/navigation";

export default function OpenOverview() {
  const auth = useMonetaAuth();
  const router = useRouter();
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!auth.ready) return;
    if (!auth.authenticated) {
      router.replace("/auth");
      return;
    }
    let active = true;
    setError(false);
    async function open() {
      try {
        const userId = await auth.getSupabaseUserId();
        if (!active) return;
        if (!userId) {
          router.replace("/auth");
          return;
        }
        const { data, error } = await createSupabaseBrowserClient(
          auth.getSupabaseAccessToken,
        )
          .from("workspaces")
          .select("id,type")
          .order("created_at", { ascending: true });
        if (error) throw error;
        const records = (data ?? []).filter(
          (row): row is { id: string; type: WorkspaceMode } =>
            typeof row.id === "string" &&
            (row.type === "personal" || row.type === "business"),
        );
        let preferred: string | null = null;
        try {
          preferred = window.localStorage.getItem("moneta.active-workspace");
        } catch {
          /* Storage is optional. */
        }
        const destination = overviewDestination(records, preferred);
        if (!active) return;
        if (destination.workspaceId)
          try {
            window.localStorage.setItem(
              "moneta.active-workspace",
              destination.workspaceId,
            );
          } catch {
            /* Storage is optional. */
          }
        router.replace(destination.href);
      } catch {
        if (active) setError(true);
      }
    }
    void open();
    return () => {
      active = false;
    };
  }, [
    auth.ready,
    auth.authenticated,
    auth.getSupabaseAccessToken,
    auth.getSupabaseUserId,
    router,
    attempt,
  ]);
  return (
    <main className="foundation-screen">
      <section className="foundation-panel" role="status">
        <h1>
          {error
            ? "Your workspace couldn’t be opened"
            : "Opening your overview…"}
        </h1>
        {error && (
          <>
            <p className="foundation-intro">Please try again.</p>
            <button
              className="primary-button"
              onClick={() => setAttempt((value) => value + 1)}
            >
              Try again
            </button>
          </>
        )}
      </section>
    </main>
  );
}
