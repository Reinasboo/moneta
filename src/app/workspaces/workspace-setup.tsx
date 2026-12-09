"use client";

import Link from "next/link";
import Logo from "../components/logo";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useMonetaAuth } from "@/lib/auth/moneta-auth";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { getSupabaseConfiguration } from "@/lib/supabase/config";
import { assertSupportedCurrency } from "@/lib/fx-client";
import CurrencyPicker from "../components/currency-picker";

type Workspace = {
  id: string;
  name: string;
  type: "personal" | "business";
  base_currency: string;
};

function isWorkspace(value: unknown): value is Workspace {
  if (typeof value !== "object" || value === null) return false;
  const workspace = value as Record<string, unknown>;
  return (
    typeof workspace.id === "string" &&
    typeof workspace.name === "string" &&
    (workspace.type === "personal" || workspace.type === "business") &&
    typeof workspace.base_currency === "string"
  );
}

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "The request could not be completed.";
}

export default function WorkspaceSetup({
  onboarding = false,
}: {
  onboarding?: boolean;
}) {
  const router = useRouter();
  const auth = useMonetaAuth();
  const configuration = getSupabaseConfiguration();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(configuration.configured);
  const [submitting, setSubmitting] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [error, setError] = useState<string | null>(
    configuration.configured ? null : configuration.error,
  );
  const [workspaceType, setWorkspaceType] =
    useState<Workspace["type"]>("personal");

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
    setLoading(true);
    setLoadFailed(false);
    setError(null);

    async function loadWorkspaces() {
      try {
        const userId = await auth.getSupabaseUserId();
        if (!userId) {
          router.replace("/auth");
          return;
        }

        const supabase = createSupabaseBrowserClient(
          auth.getSupabaseAccessToken,
        );
        const { data, error: queryError } = await supabase
          .from("workspaces")
          .select("id, name, type, base_currency")
          .order("created_at", { ascending: true });
        if (queryError) throw queryError;

        const records: unknown = data;
        if (!Array.isArray(records) || !records.every(isWorkspace)) {
          throw new Error("The workspace response had an unexpected format.");
        }
        if (active) {
          if (onboarding && records.length > 0) {
            router.replace(`/workspaces/${records[0].id}`);
            return;
          }
          if (!onboarding && records.length === 0) {
            router.replace("/onboarding");
            return;
          }
          setWorkspaces(records);
        }
      } catch (loadError) {
        console.error("Workspace setup could not be loaded", loadError);
        if (active) setLoadFailed(true);
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadWorkspaces();
    return () => {
      active = false;
    };
  }, [
    auth.authenticated,
    auth.configured,
    auth.getSupabaseAccessToken,
    auth.getSupabaseUserId,
    auth.ready,
    configuration.configured,
    router,
    onboarding,
    loadAttempt,
  ]);

  async function createWorkspace(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setError(null);
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "").trim();
    const baseCurrency = String(formData.get("baseCurrency") ?? "USD")
      .trim()
      .toUpperCase();
    const legalName = String(formData.get("legalName") ?? "").trim();

    if (!name || name.length > 120) {
      setError("Workspace name must be between 1 and 120 characters.");
      return;
    }
    if (!/^[A-Z]{3}$/.test(baseCurrency)) {
      setError("Reporting currency must be a three-letter code.");
      return;
    }
    if (workspaceType === "business" && !legalName) {
      setError("Enter the organisation's legal name.");
      return;
    }

    setSubmitting(true);
    try {
      await assertSupportedCurrency(baseCurrency);
      const userId = await auth.getSupabaseUserId();
      if (!userId) {
        router.replace("/auth");
        return;
      }

      const supabase = createSupabaseBrowserClient(auth.getSupabaseAccessToken);
      const { data, error: createError } = await supabase.rpc(
        "create_workspace",
        {
          p_name: name,
          p_type: workspaceType,
          p_base_currency: baseCurrency,
          p_legal_name: workspaceType === "business" ? legalName : null,
        },
      );
      if (createError) throw createError;
      if (typeof data !== "string" || !/^[0-9a-f-]{36}$/i.test(data)) {
        throw new Error("Workspace creation returned an invalid identifier.");
      }

      router.push(`/workspaces/${data}`);
      router.refresh();
    } catch (createError) {
      setError(errorMessage(createError));
    } finally {
      setSubmitting(false);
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
          <h1>Workspaces aren’t ready yet</h1>
          <p className="foundation-intro">
            We’re still setting up access to workspaces. You can browse market
            prices in the meantime.
          </p>
          <Link className="foundation-back" href="/personal/markets">
            Browse market prices
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="foundation-screen">
      <section className="foundation-panel foundation-panel-wide">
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
              <span className="eyebrow-line" /> YOUR WORKSPACES
            </div>
            <h1>
              {onboarding ? "Make yourself at home" : "Your workspaces"}
              <span className="heading-dot">.</span>
            </h1>
          </div>
          <div className="workspace-header-actions">
            <Link className="secondary-button" href="/account">
              Account
            </Link>
            <button
              className="secondary-button"
              onClick={signOut}
              type="button"
            >
              Sign out
            </button>
          </div>
        </header>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {loading ? (
          <p className="foundation-intro">Loading workspaces…</p>
        ) : loadFailed ? (
          <div role="status">
            <p className="foundation-intro">
              We couldn’t finish loading your account. Please try again.
            </p>
            <button
              className="secondary-button"
              type="button"
              onClick={() => setLoadAttempt((value) => value + 1)}
            >
              Try again
            </button>
          </div>
        ) : (
          <>
            <p className="foundation-intro">
              {onboarding
                ? "Tell us how you’ll use Moneta. We’ll create a private workspace for your wallets, insights and conversations."
                : "Keep your own wallets separate from the wallets you manage for work."}
            </p>
            <div className="workspace-list">
              {workspaces.map((workspace) => (
                <Link
                  className="workspace-card"
                  href={`/workspaces/${workspace.id}`}
                  key={workspace.id}
                >
                  <span className="workspace-avatar">
                    {workspace.type === "personal" ? "P" : "B"}
                  </span>
                  <span className="workspace-card-copy">
                    <strong>{workspace.name}</strong>
                    <small>
                      {workspace.type === "personal" ? "Personal" : "Business"}{" "}
                      · {workspace.base_currency}
                    </small>
                  </span>
                  <span className="workspace-card-arrow">→</span>
                </Link>
              ))}
              {!onboarding && workspaces.length === 0 && (
                <p className="foundation-message">
                  No workspaces yet. Create a Personal or Business workspace to
                  get started.
                </p>
              )}
            </div>

            <form
              className="foundation-form workspace-create-form"
              onSubmit={createWorkspace}
            >
              <h2>
                {onboarding
                  ? "Set up your first workspace"
                  : "Create a workspace"}
              </h2>
              <p className="foundation-note">
                Already invited to a team?{" "}
                <Link href="/invitations">Join an existing workspace</Link>
              </p>
              <label>
                Workspace type
                <select
                  onChange={(event) =>
                    setWorkspaceType(
                      event.target.value === "business"
                        ? "business"
                        : "personal",
                    )
                  }
                  value={workspaceType}
                >
                  <option value="personal">Personal</option>
                  <option value="business">Business</option>
                </select>
              </label>
              <label>
                Workspace name
                <input
                  autoComplete="organization"
                  maxLength={120}
                  name="name"
                  required
                />
              </label>
              {workspaceType === "business" && (
                <label>
                  Organisation legal name
                  <input maxLength={200} name="legalName" required />
                </label>
              )}
              <label>
                Reporting currency
                <CurrencyPicker />
              </label>
              <button
                className="primary-button foundation-submit"
                disabled={submitting}
                type="submit"
              >
                {submitting ? "Creating…" : "Create workspace"}
              </button>
            </form>
          </>
        )}
      </section>
    </main>
  );
}
