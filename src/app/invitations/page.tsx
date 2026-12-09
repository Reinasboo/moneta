"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMonetaAuth } from "@/lib/auth/moneta-auth";
import Logo from "../components/logo";
export default function JoinWorkspace() {
  const auth = useMonetaAuth();
  const router = useRouter();
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function join() {
    setBusy(true);
    setError("");
    try {
      const access = await auth.getSupabaseAccessToken();
      const r = await fetch("/api/team/invitations/accept", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${access}`,
        },
        body: JSON.stringify({ token }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      router.replace(`/workspaces/${j.workspaceId}`);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "The invitation couldn’t be accepted.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="foundation-screen">
      <section className="foundation-panel">
        <Link href="/" className="foundation-brand">
          <Logo />
        </Link>
        <h1>Join your team</h1>
        <p className="foundation-intro">
          Enter the invitation code shared by your workspace administrator.
        </p>
        {!auth.ready ? (
          <p>Checking your account…</p>
        ) : !auth.authenticated ? (
          <Link className="primary-button" href="/auth">
            Sign in to continue
          </Link>
        ) : (
          <form
            className="foundation-form"
            onSubmit={(event) => {
              event.preventDefault();
              void join();
            }}
          >
            <label>
              Invitation code
              <input
                type="password"
                autoComplete="off"
                required
                maxLength={256}
                value={token}
                onChange={(event) => setToken(event.target.value)}
              />
            </label>
            <button className="primary-button" disabled={busy}>
              {busy ? "Joining…" : "Join workspace"}
            </button>
          </form>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <Link href="/workspaces" className="foundation-back">
          Your workspaces
        </Link>
      </section>
    </main>
  );
}
