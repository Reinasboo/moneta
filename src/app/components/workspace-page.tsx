"use client";

import Link from "next/link";
import { useState } from "react";
import { pageHref, type WorkspaceMode } from "@/lib/navigation";
import Icon from "./glyph";
import { useEffect } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useMonetaAuth } from "@/lib/auth/moneta-auth";

export type WalletSummary = { id: string; label: string; address: string; network: string; status: "active" | "archived" };
type Props = { page: string; mode: WorkspaceMode; wallets: WalletSummary[]; workspace: { id: string; name: string; type: WorkspaceMode } | null; loading: boolean; signedOut: boolean; error: string | null };

export default function WorkspacePage({ page, mode, wallets, workspace, loading, signedOut, error }: Props) {
  const [query, setQuery] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [activityType, setActivityType] = useState("All activity");
  const [question, setQuestion] = useState("");
  const walletHref = workspace ? `/workspaces/${workspace.id}` : signedOut ? "/auth" : "/workspaces";
  const activeWallets = wallets.filter(wallet => wallet.status === "active");
  const directoryPage = page === "My wallets" || page === "Wallet directory";
  const portfolioPage = page === "Portfolio" || page === "Treasury";
  const activityPage = page === "Activity" || page === "Transactions";
  const assistantPage = page === "Ask Moneta" || page === "AI finance";
  const visibleWallets = wallets.filter(wallet => (showArchived || wallet.status === "active") && `${wallet.label} ${wallet.address}`.toLowerCase().includes(query.toLowerCase()));
  const auth = useMonetaAuth();
  const [records, setRecords] = useState<Array<Record<string, unknown>>>([]);
  const [recordError, setRecordError] = useState<string | null>(null);
  const [recordLoading, setRecordLoading] = useState(false);
  const [composer, setComposer] = useState("");
  const [assistantAnswer, setAssistantAnswer] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [alertKind, setAlertKind] = useState("price");
  const [alertTarget, setAlertTarget] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("reader");
  const [inviteToken, setInviteToken] = useState<string | null>(null);
  const [invitations, setInvitations] = useState<Array<Record<string, unknown>>>([]);
  const [reportGenerating, setReportGenerating] = useState(false);

  useEffect(() => {
    if (!workspace || signedOut || !["Alerts", "Investigations", "Reports", "Audit log", "Team"].includes(page)) return;
    const workspaceId = workspace.id;
    let cancelled = false;
    async function loadRecords() {
      setRecordLoading(true); setRecordError(null);
      try {
        const supabase = createSupabaseBrowserClient(auth.getSupabaseAccessToken);
        const table = page === "Alerts" ? "market_alerts" : page === "Investigations" ? "investigations" : page === "Reports" ? "report_snapshots" : page === "Audit log" ? "audit_logs" : "workspace_members";
        const selection = "*";
        const orderColumn = page === "Team" ? "joined_at" : "created_at";
        const { data, error: queryError } = await supabase.from(table).select(selection).eq("workspace_id", workspaceId).order(orderColumn, { ascending: false }).limit(50);
        if (queryError) throw queryError;
        if (!cancelled) setRecords((data ?? []) as Array<Record<string, unknown>>);
        if (page === "Team") {
          const accessToken = await auth.getSupabaseAccessToken();
          if (accessToken) {
            const invitationResponse = await fetch(`/api/team/invitations?workspaceId=${workspaceId}`, { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" });
            const invitationPayload = await invitationResponse.json() as { data?: Array<Record<string, unknown>> };
            if (!cancelled && invitationResponse.ok) setInvitations(invitationPayload.data ?? []);
          }
        }
      } catch (loadError) { if (!cancelled) setRecordError(loadError instanceof Error ? loadError.message : "This workspace record could not be loaded."); }
      finally { if (!cancelled) setRecordLoading(false); }
    }
    void loadRecords(); return () => { cancelled = true; };
  }, [auth.getSupabaseAccessToken, page, signedOut, workspace]);

  async function createAlert() {
    if (!workspace || !alertTarget.trim()) return;
    try {
      const supabase = createSupabaseBrowserClient(auth.getSupabaseAccessToken);
      const userId = await auth.getSupabaseUserId();
      if (!userId) throw new Error("Sign in to create an alert.");
      const { data, error: insertError } = await supabase.from("market_alerts").insert({ workspace_id: workspace.id, kind: alertKind, target: alertTarget.trim(), direction: "any", created_by: userId }).select("*").single();
      if (insertError) throw insertError;
      setRecords(current => [data as Record<string, unknown>, ...current]); setAlertTarget("");
    } catch (createError) { setRecordError(createError instanceof Error ? createError.message : "The alert could not be saved."); }
  }

  async function askAssistant() {
    const question = composer.trim(); if (!question) return;
    setAssistantAnswer("Checking your workspace and the latest market evidence…");
    try {
      const accessToken = await auth.getSupabaseAccessToken();
      const response = await fetch("/api/ai/chat", { method: "POST", headers: { "Content-Type": "application/json", ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) }, body: JSON.stringify({ workspaceId: workspace?.id ?? null, mode, question, conversationId }) });
      const payload = await response.json() as { answer?: string; error?: string; model?: string; modelFallback?: boolean; conversationId?: string };
      if (payload.conversationId) setConversationId(payload.conversationId);
      setAssistantAnswer(response.ok ? `${payload.answer ?? "No answer was returned."}${payload.model ? `\n\nAnswered with ${payload.model}${payload.modelFallback ? " (evidence-only fallback)" : ""}.` : ""}` : payload.error ?? "The assistant could not complete that check.");
    } catch { setAssistantAnswer("The assistant is temporarily unavailable. Your question was not used to make any financial change."); }
  }

  async function inviteMember() {
    if (!workspace || !inviteEmail.trim()) return;
    setRecordError(null); setInviteToken(null);
    try {
      const accessToken = await auth.getSupabaseAccessToken();
      if (!accessToken) throw new Error("Sign in to invite a teammate.");
      const response = await fetch("/api/team/invitations", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` }, body: JSON.stringify({ workspaceId: workspace.id, email: inviteEmail, role: inviteRole }) });
      const payload = await response.json() as { data?: Record<string, unknown>; inviteToken?: string; error?: string };
      if (!response.ok || !payload.data) throw new Error(payload.error ?? "The invitation could not be created.");
      setInvitations(current => [payload.data!, ...current]); setInviteToken(payload.inviteToken ?? null); setInviteEmail("");
    } catch (inviteError) { setRecordError(inviteError instanceof Error ? inviteError.message : "The invitation could not be created."); }
  }

  async function createReportSnapshot() {
    if (!workspace) return;
    setReportGenerating(true); setRecordError(null);
    try {
      const accessToken = await auth.getSupabaseAccessToken();
      if (!accessToken) throw new Error("Sign in to create a report snapshot.");
      const response = await fetch("/api/reports", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` }, body: JSON.stringify({ workspaceId: workspace.id, reportType: mode === "business" ? "Treasury snapshot" : "Portfolio snapshot", methodologyVersion: "snapshot-v1", sourceSnapshot: { wallets: wallets.map(wallet => ({ id: wallet.id, label: wallet.label, network: wallet.network, status: wallet.status })), capturedAt: new Date().toISOString() } }) });
      const payload = await response.json() as { data?: Record<string, unknown>; error?: string };
      if (!response.ok || !payload.data) throw new Error(payload.error ?? "The report could not be generated.");
      setRecords(current => [payload.data!, ...current]);
    } catch (reportError) { setRecordError(reportError instanceof Error ? reportError.message : "The report could not be generated."); }
    finally { setReportGenerating(false); }
  }

  function exportWallets() {
    const escape = (value: string) => `"${value.replaceAll('"', '""')}"`;
    const rows = [["Name", "Network", "Address", "Status"], ...wallets.map(w => [w.label, w.network, w.address, w.status])];
    // Quoting alone does not prevent spreadsheet formula execution.
    const csv = rows.map(row => row.map(value => escape(/^[=+@\-\t\r]/.test(value) ? `'${value}` : value)).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = "moneta-wallets.csv"; a.click(); URL.revokeObjectURL(url);
  }

  const empty = <div className="directory-empty"><span className="empty-icon"><Icon name="wallet" size={25} /></span><h2>{loading ? "Loading your wallets…" : signedOut ? "Your wallets belong here" : "No wallets added yet"}</h2><p>{loading ? "This should only take a moment." : "Add a public wallet address to see balances and recent transactions. Your money stays in your wallet."}</p>{!loading && <Link className="primary-button" href={walletHref}><Icon name="plus" size={16} />{signedOut ? "Sign in to add a wallet" : "Add a wallet"}</Link>}</div>;

  if (directoryPage || portfolioPage || activityPage) return <div className="workspace-page">
    {error && <p className="form-error" role="alert">{error}</p>}
    {portfolioPage && <div className="page-callout"><Icon name="chart" size={22} /><div><strong>{mode === "business" ? "See what’s in your treasury" : "See what’s in your wallets"}</strong><p>Open a wallet to load its balances and gains or losses. Combined balances and past portfolio values aren’t available yet.</p></div><Link href={walletHref}>Open wallets <Icon name="arrow" size={15} /></Link></div>}
    <section className="data-panel">
      <header className="data-panel-heading"><div><h2>{activityPage ? "Wallet activity" : portfolioPage ? "Wallet balances" : "Your wallets"}<span className="count-badge">{activeWallets.length}</span></h2><p>{activityPage ? "Choose a wallet to see its trades and transfers." : "Public addresses added to this workspace."}</p></div>{!activityPage && <Link className="secondary-button" href={walletHref}><Icon name="plus" size={15} />Add wallet</Link>}</header>
      <div className="directory-toolbar">{activityPage ? <div className="filter-tabs">{["All activity", "Trades", "Transfers"].map(type => <button type="button" key={type} aria-pressed={activityType === type} onClick={() => setActivityType(type)}>{type}</button>)}</div> : <label className="directory-search"><Icon name="search" size={17} /><input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Find a wallet" aria-label="Find a wallet" /></label>}{!activityPage && <label className="archived-toggle"><input type="checkbox" checked={showArchived} onChange={e => setShowArchived(e.target.checked)} /> Show archived</label>}</div>
      {wallets.length === 0 ? empty : <div className="market-table-scroll"><table className="directory-table"><thead><tr><th>Wallet</th><th>Network</th><th>{activityPage ? "Activity" : "Status"}</th><th><span className="sr-only">Action</span></th></tr></thead><tbody>{visibleWallets.map(wallet => <tr key={wallet.id}><td><span className="directory-wallet"><span className="wallet-table-icon"><Icon name="wallet" size={19} /></span><span><strong>{wallet.label}</strong><small>{wallet.address.slice(0, 6)}…{wallet.address.slice(-5)}</small></span></span></td><td className="network-name">{wallet.network}</td><td><span className={`table-status ${wallet.status}`}>{activityPage ? activityType : wallet.status === "active" ? "Active" : "Archived"}</span></td><td><Link className="table-action" href={`${walletHref}#wallet-${wallet.id}`}>{activityPage ? "View activity" : portfolioPage ? "View balances" : "Open wallet"}<Icon name="arrow" size={15} /></Link></td></tr>)}{visibleWallets.length === 0 && <tr><td colSpan={4} className="table-no-results">No wallets match your search.</td></tr>}</tbody></table></div>}
      <footer className="data-panel-foot"><Icon name="shield" size={14} /> We can read your wallet. We can’t move your funds.</footer>
    </section>
  </div>;

  if (assistantPage) return <section className="assistant-page"><div className="assistant-welcome"><span className="assistant-mark"><Icon name="message" size={27} /></span><h2>{mode === "business" ? "What would you like to look into?" : "What would you like to know?"}</h2><p>Moneta checks live market data and your permitted workspace records, then shows what it used.</p></div><div className="question-suggestions">{["What’s in my wallets?", "Where did my money go?", "How has Bitcoin changed this week?", "Which assets do I hold?"].map(text => <button type="button" key={text} onClick={() => setComposer(text)}>{text}<Icon name="arrow" size={16} /></button>)}</div><div className="assistant-composer"><label className="sr-only" htmlFor="moneta-question">Your question</label><textarea id="moneta-question" value={composer} onChange={e => setComposer(e.target.value)} placeholder="Ask a question about your money…" rows={3} maxLength={2000} /><div><span>Read-only answers with source notes.</span><button type="button" onClick={() => void askAssistant()} aria-label="Ask Moneta"><Icon name="arrow" size={17} /></button></div></div>{assistantAnswer && <div className="assistant-answer" role="status"><strong>Moneta checked</strong><p>{assistantAnswer}</p></div>}<p className="assistant-note">You can also <Link href={walletHref}>check your wallets</Link> or <Link href={pageHref(mode, "Markets")}>look up a market price</Link>.</p></section>;

  if (page === "Reports") return <div className="report-grid">{[{ title: "Wallet list", description: "All the names, addresses, and networks in this workspace.", icon: "wallet", action: exportWallets, available: wallets.length > 0 }, { title: "Saved reports", description: "Your generated snapshots, with their methodology and timestamps.", icon: "file", action: createReportSnapshot, available: Boolean(workspace) }, { title: "Gains and losses", description: "Provider PnL and Moneta calculations are kept as separate measures.", icon: "chart", action: undefined, available: false }, { title: "Transaction history", description: "Export wallet activity after a wallet has been synced.", icon: "activity", action: undefined, available: false }].map(report => <section className="report-card" key={report.title}><span className="report-icon"><Icon name={report.icon} size={23} /></span><h2>{report.title}</h2><p>{report.description}</p>{report.action ? <button className="secondary-button" type="button" disabled={!report.available || reportGenerating} onClick={() => void report.action?.()}><Icon name={reportGenerating ? "clock" : "download"} size={15} />{report.title === "Saved reports" ? (reportGenerating ? "Generating…" : "Create snapshot") : "Download CSV"}</button> : report.available ? <span className="table-status active">{records.length} saved</span> : <span className="unavailable-label">Connect a wallet to generate</span>}</section>)}{recordError && <p className="form-error" role="alert">{recordError}</p>}<div className="data-panel"><header className="data-panel-heading"><div><h2>Report snapshots</h2><p>{recordLoading ? "Loading saved snapshots…" : "Every snapshot keeps its source and methodology."}</p></div><a className="secondary-button" href={workspace ? `/api/reports?workspaceId=${workspace.id}&format=csv` : "#"}><Icon name="download" size={15} />Export index</a></header>{records.length > 0 && <div className="market-table-scroll"><table className="directory-table"><thead><tr><th>Report</th><th>Status</th><th>Method</th><th>Generated</th></tr></thead><tbody>{records.map(row => <tr key={String(row.id)}><td>{String(row.report_type ?? "Financial report")}</td><td><span className="table-status active">{String(row.status ?? "complete")}</span></td><td>{String(row.methodology_version ?? "—")}</td><td>{row.generated_at ? new Date(String(row.generated_at)).toLocaleDateString() : "—"}</td></tr>)}</tbody></table></div>}</div></div>;

  if (page === "Settings" || page === "Organisation settings") return <div className="settings-grid"><Link href="/account" className="settings-card"><Icon name="users" size={23} /><div><h2>Your account</h2><p>Update your name and manage your sign-in.</p></div><Icon name="arrow" /></Link><Link href={workspace ? `/workspaces/${workspace.id}` : "/workspaces"} className="settings-card"><Icon name="sliders" size={23} /><div><h2>{mode === "business" ? "Organisation details" : "Workspace settings"}</h2><p>Change your workspace name and reporting currency.</p></div><Icon name="arrow" /></Link><Link href="/workspaces" className="settings-card"><Icon name="grid" size={23} /><div><h2>Manage workspaces</h2><p>Keep personal wallets separate from business wallets.</p></div><Icon name="arrow" /></Link></div>;

  if (page === "Alerts") return <section className="planned-page"><div className="planned-page-intro"><span className="empty-icon"><Icon name="bell" size={26} /></span><h2>Keep an eye on what matters</h2><p>Create a watch rule for a price, token or market condition. Alerts are scoped to this workspace.</p><div className="inline-form"><select value={alertKind} onChange={e => setAlertKind(e.target.value)} aria-label="Alert type"><option value="price">Price</option><option value="percentage">Percentage move</option><option value="volume">Trading volume</option><option value="liquidity">Liquidity</option><option value="market">Market condition</option></select><input value={alertTarget} onChange={e => setAlertTarget(e.target.value)} placeholder="bitcoin or a wallet address" aria-label="Alert target" /><button className="primary-button" type="button" onClick={() => void createAlert()}><Icon name="plus" size={15} />Create alert</button></div>{recordError && <p className="form-error" role="alert">{recordError}</p>}</div><aside className="planned-page-detail"><h3>{recordLoading ? "Loading alerts…" : `${records.length} saved alert${records.length === 1 ? "" : "s"}`}</h3>{records.map(row => <div key={String(row.id)}><span>•</span>{String(row.kind)} · {String(row.target)}</div>)}{records.length === 0 && <div><span>01</span>No rules yet. Add one above.</div>}</aside></section>;
  if (page === "Investigations") return <section className="planned-page"><div className="planned-page-intro"><span className="empty-icon"><Icon name="search" size={26} /></span><h2>Find out what changed</h2><p>Start a reviewable investigation. Moneta keeps the question, evidence sources, calculations and limitations together.</p><div className="inline-form"><input value={composer} onChange={e => setComposer(e.target.value)} placeholder="Why did our treasury change this week?" aria-label="Investigation question" /><button className="primary-button" type="button" onClick={async () => { if (!workspace || !composer.trim()) return; const response = await fetch("/api/investigations", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${await auth.getSupabaseAccessToken()}` }, body: JSON.stringify({ workspaceId: workspace.id, question: composer }) }); const payload = await response.json() as { data?: Record<string, unknown>; error?: string }; if (response.ok && payload.data) { setRecords(current => [payload.data!, ...current]); setComposer(""); } else setRecordError(payload.error ?? "The investigation could not be started."); }}><Icon name="search" size={15} />Start review</button></div>{recordError && <p className="form-error" role="alert">{recordError}</p>}</div><aside className="planned-page-detail"><h3>{recordLoading ? "Loading investigations…" : `${records.length} investigation${records.length === 1 ? "" : "s"}`}</h3>{records.map(row => <div key={String(row.id)}><span>✓</span><span>{String(row.question)}</span></div>)}</aside></section>;
  if (page === "Team") return <section className="team-page"><div className="team-panel"><div className="planned-page-intro"><span className="empty-icon"><Icon name="users" size={26} /></span><h2>Your finance team</h2><p>Owners and admins manage access. Analysts investigate. Reviewers approve. Readers stay read-only.</p><div className="inline-form"><input value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} placeholder="teammate@company.com" aria-label="Teammate email" type="email" /><select value={inviteRole} onChange={e => setInviteRole(e.target.value)} aria-label="Invite role"><option value="reader">Reader</option><option value="analyst">Analyst</option><option value="reviewer">Reviewer</option><option value="finance_manager">Finance manager</option><option value="admin">Admin</option></select><button className="primary-button" type="button" onClick={() => void inviteMember()}><Icon name="plus" size={15} />Invite</button></div>{inviteToken && <p className="form-notice" role="status">Invitation created. Copy this one-time token to your trusted email channel: <code>{inviteToken}</code></p>}{recordError && <p className="form-error" role="alert">{recordError}</p>}</div></div><aside className="planned-page-detail"><h3>{recordLoading ? "Loading team…" : `${records.length} member${records.length === 1 ? "" : "s"}`}</h3>{records.map(row => <div key={String(row.user_id)}><span>{String(row.role).slice(0, 1).toUpperCase()}</span><span>{String(row.role).replaceAll("_", " ")} · {String(row.user_id).slice(0, 8)}…</span></div>)}{records.length === 0 && <div><span>01</span>No members found for this workspace.</div>}<h3>Pending invitations</h3>{invitations.map(row => <div key={String(row.id)}><span>✉</span><span>{String(row.email)} · {String(row.role).replaceAll("_", " ")}</span></div>)}{invitations.length === 0 && <div><span>—</span>No pending invitations.</div>}</aside></section>;
  const content: Record<string, { icon: string; title: string; description: string; steps: string[] }> = {
    Reconciliation: { icon: "reconcile", title: "Keep internal transfers out of your expenses", description: "Use the transfer matcher to review movements between company wallets. Suggestions stay reversible until a reviewer approves them.", steps: ["Match transfers using wallet, asset, amount and time", "Review unmatched movements", "Keep a record of corrections"] },
    Team: { icon: "users", title: "A workspace for your finance team", description: "Roles are enforced by workspace membership: owners and admins manage access, analysts investigate, reviewers approve, and readers stay read-only.", steps: ["Owners and administrators", "Finance managers and analysts", "Reviewers and read-only members"] },
    "Audit log": { icon: "clock", title: "A record of changes", description: "Review wallet and workspace changes with actor and timestamp context. Audit entries are append-only to ordinary members.", steps: ["Wallet and workspace changes", "Transaction reviews", "Team and permission updates"] },
  };
  const info = content[page] ?? content.Reconciliation;
  return <section className="planned-page"><div className="planned-page-intro"><span className="empty-icon"><Icon name={info.icon} size={26} /></span><h2>{info.title}</h2><p>{info.description}</p>{page === "Reconciliation" ? <Link className="secondary-button" href={pageHref(mode, "Transactions")}>Review wallet movements <Icon name="arrow" size={16} /></Link> : page === "Team" ? <Link className="secondary-button" href="/workspaces">Manage workspace access <Icon name="arrow" size={16} /></Link> : <Link className="secondary-button" href={walletHref}>Open workspace records <Icon name="arrow" size={16} /></Link>}{recordError && <p className="form-error" role="alert">{recordError}</p>}</div><aside className="planned-page-detail"><h3>{page === "Audit log" ? (recordLoading ? "Loading audit trail…" : `${records.length} recorded change${records.length === 1 ? "" : "s"}`) : "How this workflow works"}</h3>{page === "Audit log" && records.length > 0 ? records.slice(0, 8).map(row => <div key={String(row.id)}><span>•</span>{String(row.action ?? "Change")} · {row.created_at ? new Date(String(row.created_at)).toLocaleString() : "—"}</div>) : info.steps.map((step, i) => <div key={step}><span>{String(i + 1).padStart(2, "0")}</span>{step}</div>)}</aside></section>;
}
