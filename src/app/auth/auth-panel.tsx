"use client";

import Link from "next/link";
import Logo, { LogoMark } from "../components/logo";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useMonetaAuth } from "@/lib/auth/moneta-auth";
import { getSupabaseConfiguration } from "@/lib/supabase/config";

export default function AuthPanel() {
  const router = useRouter();
  const auth = useMonetaAuth();
  const supabaseConfiguration = getSupabaseConfiguration();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (auth.ready && auth.authenticated) router.replace("/onboarding");
  }, [auth.authenticated, auth.ready, router]);

  async function signIn() {
    setError(null);

    if (!auth.configured) {
      setError("Set NEXT_PUBLIC_PRIVY_APP_ID to enable Privy authentication.");
      return;
    }
    if (!supabaseConfiguration.configured) {
      setError(
        supabaseConfiguration.error ??
          "Configure the Supabase project URL and publishable key.",
      );
      return;
    }

    setSubmitting(true);
    try {
      await auth.login();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Authentication could not be completed.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="foundation-screen auth-screen">
      <aside className="auth-story" aria-label="About Moneta">
        <Link className="brand" href="/" aria-label="Moneta home"><Logo /></Link>
        <div className="auth-story-copy"><span className="eyebrow">PERSONAL & BUSINESS</span><h2>A better way to<br /><span>understand your money.</span></h2><p>See what’s in your wallets, follow your transactions, and keep up with the market.</p><div className="auth-orbits" aria-hidden="true"><div /><div /><div /><span><LogoMark /></span><i /><i /></div></div>
        <div className="auth-trust"><span className="status-dot" /> Your money stays in your wallet.</div>
      </aside>
      <section className="foundation-panel">
        <Link className="foundation-brand" href="/">
          <Logo />
        </Link>
        <div className="eyebrow"><span className="eyebrow-line" /> WELCOME TO MONETA</div>
        <h1>Welcome to Moneta</h1>
        <p className="foundation-intro">
          Create an account or sign in. We’ll help you set up your own workspace next.
        </p>

        {!auth.configured || !supabaseConfiguration.configured ? (
          <div className="foundation-message" role="status">
            <strong>Sign-in isn’t available yet.</strong>
            <p>We’re still setting up access to workspaces. You can browse market prices in the meantime.</p>
          </div>
        ) : !auth.ready ? (
          <p className="foundation-intro" role="status">
            Checking your sign-in…
          </p>
        ) : auth.authenticated ? (
          <p className="foundation-intro" role="status">
            Sign-in complete. Opening your workspaces…
          </p>
        ) : (
          <div className="foundation-form">
            {error && <p className="form-error" role="alert">{error}</p>}
            <button
              className="primary-button foundation-submit"
              disabled={submitting}
              onClick={() => void signIn()}
              type="button"
            >
              {submitting ? "Opening sign-in…" : "Create account or sign in"}
            </button>
            <p className="foundation-note">
              A secure sign-in window will open.
            </p>
          </div>
        )}

        <Link className="foundation-back" href="/personal/markets">Browse market prices</Link>
      </section>
    </main>
  );
}
