"use client";

import Link from "next/link";
import Logo from "../components/logo";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useMonetaAuth } from "@/lib/auth/moneta-auth";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { getSupabaseConfiguration } from "@/lib/supabase/config";
import AiPreferences from "./ai-preferences";
import TelegramConnect from "./telegram-connect";

function isProfile(
  value: unknown,
): value is { id: string; display_name: string } {
  if (typeof value !== "object" || value === null) return false;
  const profile = value as Record<string, unknown>;
  return (
    typeof profile.id === "string" && typeof profile.display_name === "string"
  );
}

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "The request could not be completed.";
}

export default function AccountPanel() {
  const router = useRouter();
  const auth = useMonetaAuth();
  const configuration = getSupabaseConfiguration();
  const [email, setEmail] = useState("");
  const [profileId, setProfileId] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(configuration.configured);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!auth.ready) return;
    if (!auth.authenticated) {
      router.replace("/auth");
      setLoading(false);
      return;
    }
    if (!configuration.configured) {
      setLoading(false);
      return;
    }
    let active = true;

    async function loadProfile() {
      try {
        const supabase = createSupabaseBrowserClient(
          auth.getSupabaseAccessToken,
        );
        const { data, error: profileError } = await supabase
          .from("profiles")
          .select("id, display_name")
          .maybeSingle();
        if (profileError) throw profileError;
        if (!isProfile(data)) {
          throw new Error("Your profile could not be loaded.");
        }

        if (active) {
          setProfileId(data.id);
          setEmail(auth.user?.email ?? "");
          setDisplayName(data.display_name);
        }
      } catch (loadError) {
        if (active) setError(errorMessage(loadError));
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadProfile();
    return () => {
      active = false;
    };
  }, [
    auth.authenticated,
    auth.getSupabaseAccessToken,
    auth.ready,
    auth.user,
    configuration.configured,
    router,
  ]);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    const name = displayName.trim();
    if (name.length > 120) {
      setError("Your name must be 120 characters or fewer.");
      return;
    }

    setSaving(true);
    try {
      if (!auth.authenticated || !profileId) {
        router.replace("/auth");
        return;
      }

      const supabase = createSupabaseBrowserClient(auth.getSupabaseAccessToken);
      const { data, error: updateError } = await supabase
        .from("profiles")
        .update({ display_name: name })
        .eq("id", profileId)
        .select("id, display_name")
        .maybeSingle();
      if (updateError) throw updateError;
      if (!isProfile(data)) {
        throw new Error(
          "Profile was not saved. Confirm that your session is active.",
        );
      }

      setProfileId(data.id);
      setDisplayName(data.display_name);
      setNotice("Profile saved.");
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function signOut() {
    setError(null);
    try {
      await auth.logout();
      router.replace("/auth");
    } catch (signOutError) {
      setError(errorMessage(signOutError));
    }
  }

  if (!configuration.configured || !auth.configured) {
    return (
      <main className="foundation-screen">
        <section className="foundation-panel">
          <Link className="foundation-brand" href="/" aria-label="Moneta home">
            <Logo />
          </Link>
          <h1>Account settings aren’t ready yet</h1>
          <p className="foundation-intro">
            We’re still setting up sign-in. You can browse market prices without
            an account.
          </p>
          <Link className="foundation-back" href="/overview">
            Back to overview
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="foundation-screen">
      <section className="foundation-panel">
        <header className="foundation-header">
          <div>
            <Link
              className="foundation-brand"
              href="/"
              aria-label="Moneta home"
            >
              <Logo />
            </Link>
            <div className="eyebrow">
              <span className="eyebrow-line" /> ACCOUNT SETTINGS
            </div>
            <h1>Your profile.</h1>
          </div>
          <button className="secondary-button" onClick={signOut} type="button">
            Sign out
          </button>
        </header>

        {loading ? (
          <p className="foundation-intro">Loading profile…</p>
        ) : (
          <>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            {notice && (
              <p className="form-notice" role="status">
                {notice}
              </p>
            )}
            <form className="foundation-form" onSubmit={saveProfile}>
              <label>
                Email
                <input autoComplete="email" disabled value={email} />
              </label>
              <label>
                Display name <span>Optional</span>
                <input
                  autoComplete="name"
                  maxLength={120}
                  onChange={(event) => setDisplayName(event.target.value)}
                  value={displayName}
                />
              </label>
              <button
                className="primary-button foundation-submit"
                disabled={saving}
                type="submit"
              >
                {saving ? "Saving…" : "Save profile"}
              </button>
            </form>
            <AiPreferences />
            <TelegramConnect />
          </>
        )}
        <Link className="foundation-back" href="/workspaces">
          Back to workspaces
        </Link>
      </section>
    </main>
  );
}
