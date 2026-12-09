"use client";

import Link from "next/link";
import { useState } from "react";
import { pageHref, type WorkspaceMode } from "@/lib/navigation";
import Icon from "./glyph";
import { useEffect } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useMonetaAuth } from "@/lib/auth/moneta-auth";
import FinancePanel from "./finance-panel";
import ReportsPanel from "./reports-panel";
import AlertsPanel from "./alerts-panel";
import UsagePanel from "./usage-panel";
import TeamPanel from "./team-panel";
import IntelligencePanel from "./intelligence-panel";

export type WalletSummary = {
  id: string;
  label: string;
  address: string;
  network: string;
  status: "active" | "archived";
};
type Props = {
  page: string;
  mode: WorkspaceMode;
  wallets: WalletSummary[];
  workspace: { id: string; name: string; type: WorkspaceMode } | null;
  loading: boolean;
  signedOut: boolean;
  error: string | null;
};

export default function WorkspacePage({
  page,
  mode,
  wallets,
  workspace,
  loading,
  signedOut,
  error,
}: Props) {
  const [query, setQuery] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [activityType, setActivityType] = useState("All activity");
  const walletHref = workspace
    ? `/workspaces/${workspace.id}`
    : signedOut
      ? "/auth"
      : "/workspaces";
  const activeWallets = wallets.filter((wallet) => wallet.status === "active");
  const directoryPage = page === "My wallets" || page === "Wallet directory";
  const portfolioPage = page === "Portfolio" || page === "Treasury";
  const activityPage = page === "Activity" || page === "Transactions";
  const assistantPage = page === "Ask Moneta" || page === "AI finance";
  const visibleWallets = wallets.filter(
    (wallet) =>
      (showArchived || wallet.status === "active") &&
      `${wallet.label} ${wallet.address}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const auth = useMonetaAuth();
  const [records, setRecords] = useState<Array<Record<string, unknown>>>([]);
  const [recordError, setRecordError] = useState<string | null>(null);
  const [recordLoading, setRecordLoading] = useState(false);
  const [composer, setComposer] = useState("");
  const [assistantAnswer, setAssistantAnswer] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);

  useEffect(() => {
    if (
      !workspace ||
      signedOut ||
      !["Investigations", "Audit log"].includes(page)
    )
      return;
    const workspaceId = workspace.id;
    let cancelled = false;
    async function loadRecords() {
      setRecordLoading(true);
      setRecordError(null);
      try {
        const supabase = createSupabaseBrowserClient(
          auth.getSupabaseAccessToken,
        );
        const table =
          page === "Investigations" ? "investigations" : "audit_logs";
        const selection = "*";
        const orderColumn = "created_at";
        const { data, error: queryError } = await supabase
          .from(table)
          .select(selection)
          .eq("workspace_id", workspaceId)
          .order(orderColumn, { ascending: false })
          .limit(50);
        if (queryError) throw queryError;
        if (!cancelled)
          setRecords((data ?? []) as Array<Record<string, unknown>>);
      } catch (loadError) {
        if (!cancelled)
          setRecordError(
            loadError instanceof Error
              ? loadError.message
              : "This workspace record could not be loaded.",
          );
      } finally {
        if (!cancelled) setRecordLoading(false);
      }
    }
    void loadRecords();
    return () => {
      cancelled = true;
    };
  }, [auth.getSupabaseAccessToken, page, signedOut, workspace]);

  async function askAssistant() {
    const question = composer.trim();
    if (!question) return;
    setAssistantAnswer(
      "Checking your workspace and the latest market evidence…",
    );
    try {
      const accessToken = await auth.getSupabaseAccessToken();
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({
          workspaceId: workspace?.id ?? null,
          mode,
          question,
          conversationId,
        }),
      });
      const payload = (await response.json()) as {
        answer?: string;
        error?: string;
        conversationId?: string;
      };
      if (payload.conversationId) setConversationId(payload.conversationId);
      setAssistantAnswer(
        response.ok
          ? (payload.answer ?? "No answer was returned.")
          : (payload.error ?? "The assistant could not complete that check."),
      );
    } catch {
      setAssistantAnswer(
        "The assistant is temporarily unavailable. Your question was not used to make any financial change.",
      );
    }
  }

  const empty = (
    <div className="directory-empty">
      <span className="empty-icon">
        <Icon name="wallet" size={25} />
      </span>
      <h2>
        {loading
          ? "Loading your wallets…"
          : signedOut
            ? "Your wallets belong here"
            : "No wallets added yet"}
      </h2>
      <p>
        {loading
          ? "This should only take a moment."
          : "Add a public wallet address to see balances and recent transactions. Your money stays in your wallet."}
      </p>
      {!loading && (
        <Link className="primary-button" href={walletHref}>
          <Icon name="plus" size={16} />
          {signedOut ? "Sign in to add a wallet" : "Add a wallet"}
        </Link>
      )}
    </div>
  );

  if (page === "Overview" && workspace)
    return <IntelligencePanel workspaceId={workspace.id} mode={mode} />;

  if ((portfolioPage || activityPage || page === "Reconciliation") && workspace)
    return (
      <FinancePanel
        workspaceId={workspace.id}
        activity={activityPage || page === "Reconciliation"}
      />
    );
  if (directoryPage || portfolioPage || activityPage)
    return (
      <div className="workspace-page">
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {portfolioPage && (
          <div className="page-callout">
            <Icon name="chart" size={22} />
            <div>
              <strong>
                {mode === "business"
                  ? "See what’s in your treasury"
                  : "See what’s in your wallets"}
              </strong>
              <p>
                Open a wallet to load its balances and gains or losses. Combined
                balances and past portfolio values aren’t available yet.
              </p>
            </div>
            <Link href={walletHref}>
              Open wallets <Icon name="arrow" size={15} />
            </Link>
          </div>
        )}
        <section className="data-panel">
          <header className="data-panel-heading">
            <div>
              <h2>
                {activityPage
                  ? "Wallet activity"
                  : portfolioPage
                    ? "Wallet balances"
                    : "Your wallets"}
                <span className="count-badge">{activeWallets.length}</span>
              </h2>
              <p>
                {activityPage
                  ? "Choose a wallet to see its trades and transfers."
                  : "Public addresses added to this workspace."}
              </p>
            </div>
            {!activityPage && (
              <Link className="secondary-button" href={walletHref}>
                <Icon name="plus" size={15} />
                Add wallet
              </Link>
            )}
          </header>
          <div className="directory-toolbar">
            {activityPage ? (
              <div className="filter-tabs">
                {["All activity", "Trades", "Transfers"].map((type) => (
                  <button
                    type="button"
                    key={type}
                    aria-pressed={activityType === type}
                    onClick={() => setActivityType(type)}
                  >
                    {type}
                  </button>
                ))}
              </div>
            ) : (
              <label className="directory-search">
                <Icon name="search" size={17} />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Find a wallet"
                  aria-label="Find a wallet"
                />
              </label>
            )}
            {!activityPage && (
              <label className="archived-toggle">
                <input
                  type="checkbox"
                  checked={showArchived}
                  onChange={(e) => setShowArchived(e.target.checked)}
                />{" "}
                Show archived
              </label>
            )}
          </div>
          {wallets.length === 0 ? (
            empty
          ) : (
            <div className="market-table-scroll">
              <table className="directory-table">
                <thead>
                  <tr>
                    <th>Wallet</th>
                    <th>Network</th>
                    <th>{activityPage ? "Activity" : "Status"}</th>
                    <th>
                      <span className="sr-only">Action</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibleWallets.map((wallet) => (
                    <tr key={wallet.id}>
                      <td>
                        <span className="directory-wallet">
                          <span className="wallet-table-icon">
                            <Icon name="wallet" size={19} />
                          </span>
                          <span>
                            <strong>{wallet.label}</strong>
                            <small>
                              {wallet.address.slice(0, 6)}…
                              {wallet.address.slice(-5)}
                            </small>
                          </span>
                        </span>
                      </td>
                      <td className="network-name">{wallet.network}</td>
                      <td>
                        <span className={`table-status ${wallet.status}`}>
                          {activityPage
                            ? activityType
                            : wallet.status === "active"
                              ? "Active"
                              : "Archived"}
                        </span>
                      </td>
                      <td>
                        <Link
                          className="table-action"
                          href={`${walletHref}#wallet-${wallet.id}`}
                        >
                          {activityPage
                            ? "View activity"
                            : portfolioPage
                              ? "View balances"
                              : "Open wallet"}
                          <Icon name="arrow" size={15} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                  {visibleWallets.length === 0 && (
                    <tr>
                      <td colSpan={4} className="table-no-results">
                        No wallets match your search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
          <footer className="data-panel-foot">
            <Icon name="shield" size={14} /> We can read your wallet. We can’t
            move your funds.
          </footer>
        </section>
      </div>
    );

  if (assistantPage)
    return (
      <section className="assistant-page">
        <div className="assistant-welcome">
          <span className="assistant-mark">
            <Icon name="message" size={27} />
          </span>
          <h2>
            {mode === "business"
              ? "What would you like to look into?"
              : "What would you like to know?"}
          </h2>
          <p>
            Moneta checks live market data and your permitted workspace records,
            then shows what it used.
          </p>
        </div>
        <div className="question-suggestions">
          {[
            "What’s in my wallets?",
            "Where did my money go?",
            "How has Bitcoin changed this week?",
            "Which assets do I hold?",
          ].map((text) => (
            <button type="button" key={text} onClick={() => setComposer(text)}>
              {text}
              <Icon name="arrow" size={16} />
            </button>
          ))}
        </div>
        <div className="assistant-composer">
          <label className="sr-only" htmlFor="moneta-question">
            Your question
          </label>
          <textarea
            id="moneta-question"
            value={composer}
            onChange={(e) => setComposer(e.target.value)}
            placeholder="Ask a question about your money…"
            rows={3}
            maxLength={2000}
          />
          <div>
            <span>Read-only answers with source notes.</span>
            <button
              type="button"
              onClick={() => void askAssistant()}
              aria-label="Ask Moneta"
            >
              <Icon name="arrow" size={17} />
            </button>
          </div>
        </div>
        {assistantAnswer && (
          <div className="assistant-answer" role="status">
            <strong>Moneta checked</strong>
            <p>{assistantAnswer}</p>
          </div>
        )}
        <p className="assistant-note">
          You can also <Link href={walletHref}>check your wallets</Link> or{" "}
          <Link href={pageHref(mode, "Markets")}>look up a market price</Link>.
        </p>
      </section>
    );

  if (page === "Reports" && workspace)
    return <ReportsPanel workspaceId={workspace.id} />;

  if (page === "Settings" || page === "Organisation settings")
    return (
      <>
        <div className="settings-grid">
          <Link href="/account" className="settings-card">
            <Icon name="users" size={23} />
            <div>
              <h2>Your account</h2>
              <p>Update your name and manage your sign-in.</p>
            </div>
            <Icon name="arrow" />
          </Link>
          <Link
            href={workspace ? `/workspaces/${workspace.id}` : "/workspaces"}
            className="settings-card"
          >
            <Icon name="sliders" size={23} />
            <div>
              <h2>
                {mode === "business"
                  ? "Organisation details"
                  : "Workspace settings"}
              </h2>
              <p>Change your workspace name and reporting currency.</p>
            </div>
            <Icon name="arrow" />
          </Link>
          <Link href="/workspaces" className="settings-card">
            <Icon name="grid" size={23} />
            <div>
              <h2>Manage workspaces</h2>
              <p>Keep personal wallets separate from business wallets.</p>
            </div>
            <Icon name="arrow" />
          </Link>
        </div>
        {workspace && <UsagePanel workspaceId={workspace.id} />}
      </>
    );

  if (page === "Alerts" && workspace)
    return <AlertsPanel workspaceId={workspace.id} />;
  if (page === "Investigations")
    return (
      <section className="planned-page">
        <div className="planned-page-intro">
          <span className="empty-icon">
            <Icon name="search" size={26} />
          </span>
          <h2>Find out what changed</h2>
          <p>
            Start a reviewable investigation. Moneta keeps the question,
            evidence sources, calculations and limitations together.
          </p>
          <div className="inline-form">
            <input
              value={composer}
              onChange={(e) => setComposer(e.target.value)}
              placeholder="Why did our treasury change this week?"
              aria-label="Investigation question"
            />
            <button
              className="primary-button"
              type="button"
              onClick={async () => {
                if (!workspace || !composer.trim()) return;
                const response = await fetch("/api/investigations", {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${await auth.getSupabaseAccessToken()}`,
                  },
                  body: JSON.stringify({
                    workspaceId: workspace.id,
                    question: composer,
                  }),
                });
                const payload = (await response.json()) as {
                  data?: Record<string, unknown>;
                  error?: string;
                };
                if (response.ok && payload.data) {
                  setRecords((current) => [payload.data!, ...current]);
                  setComposer("");
                } else
                  setRecordError(
                    payload.error ?? "The investigation could not be started.",
                  );
              }}
            >
              <Icon name="search" size={15} />
              Start review
            </button>
          </div>
          {recordError && (
            <p className="form-error" role="alert">
              {recordError}
            </p>
          )}
        </div>
        <aside className="planned-page-detail">
          <h3>
            {recordLoading
              ? "Loading investigations…"
              : `${records.length} investigation${records.length === 1 ? "" : "s"}`}
          </h3>
          {records.map((row) => (
            <div key={String(row.id)}>
              <span>✓</span>
              <span>{String(row.question)}</span>
            </div>
          ))}
        </aside>
      </section>
    );
  if (page === "Team" && workspace)
    return <TeamPanel workspaceId={workspace.id} />;
  const content: Record<
    string,
    { icon: string; title: string; description: string; steps: string[] }
  > = {
    Reconciliation: {
      icon: "reconcile",
      title: "Keep internal transfers out of your expenses",
      description:
        "Use the transfer matcher to review movements between company wallets. Suggestions stay reversible until a reviewer approves them.",
      steps: [
        "Match transfers using wallet, asset, amount and time",
        "Review unmatched movements",
        "Keep a record of corrections",
      ],
    },
    Team: {
      icon: "users",
      title: "A workspace for your finance team",
      description:
        "Roles are enforced by workspace membership: owners and admins manage access, analysts investigate, reviewers approve, and readers stay read-only.",
      steps: [
        "Owners and administrators",
        "Finance managers and analysts",
        "Reviewers and read-only members",
      ],
    },
    "Audit log": {
      icon: "clock",
      title: "A record of changes",
      description:
        "Review wallet and workspace changes with actor and timestamp context. Audit entries are append-only to ordinary members.",
      steps: [
        "Wallet and workspace changes",
        "Transaction reviews",
        "Team and permission updates",
      ],
    },
  };
  const info = content[page] ?? content.Reconciliation;
  return (
    <section className="planned-page">
      <div className="planned-page-intro">
        <span className="empty-icon">
          <Icon name={info.icon} size={26} />
        </span>
        <h2>{info.title}</h2>
        <p>{info.description}</p>
        {page === "Reconciliation" ? (
          <Link
            className="secondary-button"
            href={pageHref(mode, "Transactions")}
          >
            Review wallet movements <Icon name="arrow" size={16} />
          </Link>
        ) : page === "Team" ? (
          <Link className="secondary-button" href="/workspaces">
            Manage workspace access <Icon name="arrow" size={16} />
          </Link>
        ) : (
          <Link className="secondary-button" href={walletHref}>
            Open workspace records <Icon name="arrow" size={16} />
          </Link>
        )}
        {recordError && (
          <p className="form-error" role="alert">
            {recordError}
          </p>
        )}
      </div>
      <aside className="planned-page-detail">
        <h3>
          {page === "Audit log"
            ? recordLoading
              ? "Loading audit trail…"
              : `${records.length} recorded change${records.length === 1 ? "" : "s"}`
            : "How this workflow works"}
        </h3>
        {page === "Audit log" && records.length > 0
          ? records.slice(0, 8).map((row) => (
              <div key={String(row.id)}>
                <span>•</span>
                {String(row.action ?? "Change")} ·{" "}
                {row.created_at
                  ? new Date(String(row.created_at)).toLocaleString()
                  : "—"}
              </div>
            ))
          : info.steps.map((step, i) => (
              <div key={step}>
                <span>{String(i + 1).padStart(2, "0")}</span>
                {step}
              </div>
            ))}
      </aside>
    </section>
  );
}
