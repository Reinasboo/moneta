"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useMonetaAuth } from "@/lib/auth/moneta-auth";
import { useFxRate } from "@/lib/fx-client";
import { convertCurrencyAmount, formatCurrencyAmount } from "@/lib/currency-format";
import type { getWorkspaceIntelligence } from "@/lib/moneta-intelligence";
type Intelligence = Awaited<ReturnType<typeof getWorkspaceIntelligence>>;

export default function IntelligencePanel({ workspaceId, mode }: { workspaceId: string; mode: "personal" | "business" }) {
  const auth = useMonetaAuth();
  const [data, setData] = useState<Intelligence | null>(null);
  const [error, setError] = useState("");
  const [scenario, setScenario] = useState(20);
  const [answer, setAnswer] = useState("");
  const [asking, setAsking] = useState(false);
  const [version, setVersion] = useState(0);
  const fx = useFxRate(data?.workspace.base_currency ?? "USD");
  useEffect(() => {
    let active = true;
    let loading = false;
    setData(null); setError(""); setAnswer("");
    async function load() {
      if (loading) return;
      loading = true;
      try {
        const token = await auth.getSupabaseAccessToken();
        if (!token) return;
        const response = await fetch(`/api/intelligence?workspaceId=${encodeURIComponent(workspaceId)}`, { cache: "no-store", headers: { Authorization: `Bearer ${token}` } });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error);
        if (active) { setData(payload.data); setError(""); }
      } catch { if (active) setError("Your financial picture could not be updated. Try again."); }
      finally { loading = false; }
    }
    void load();
    const timer = window.setInterval(() => { if (document.visibilityState === "visible") void load(); }, 8000);
    window.addEventListener("moneta:finance-updated", load);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener("moneta:finance-updated", load); };
  }, [auth.getSupabaseAccessToken, workspaceId, version]);
  function money(value: number | string | null) {
    if (value === null) return "Not available";
    const converted = convertCurrencyAmount(String(value), fx.status === "ready" ? fx.rate : null);
    return converted === null ? "Rate unavailable" : formatCurrencyAmount(converted, data?.workspace.base_currency ?? "USD");
  }
  async function explain() {
    setAsking(true); setAnswer("");
    try {
      const token = await auth.getSupabaseAccessToken();
      const response = await fetch("/api/ai/chat", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ workspaceId, question: "Explain my imported holdings and wallet activity. What needs my attention? Use my current workspace records and give concrete next steps." }) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error);
      setAnswer(payload.answer);
    } catch { setAnswer("This check could not be completed. Please try again."); }
    finally { setAsking(false); }
  }
  if (!data) return <section className="intelligence-panel"><p role="status">{error || "Checking your imported wallets..."}</p>{error && <button className="secondary-button" onClick={() => setVersion((v) => v + 1)}>Try again</button>}</section>;
  const selected = data.scenarios.find((item) => item.shock === scenario);
  return <section className="intelligence-panel" aria-label="Your financial brief">
    <div className="intelligence-heading"><div><span className="eyebrow">YOUR FINANCIAL BRIEF</span><h2>{mode === "business" ? "Your treasury, explained" : "Your finances, explained"}</h2><p role="status">{data.imports.pending ? `Importing ${data.imports.pending} wallet(s). This view updates automatically.` : data.briefing.headline}</p></div><button className="secondary-button" onClick={() => setVersion((v) => v + 1)}>Refresh brief</button></div>
    {error && <p role="status">{error}</p>}
    {data.imports.failed > 0 && <p role="status">An import could not finish. Open your wallets to retry.</p>}
    <div className="intelligence-grid">
      <article className="intelligence-card"><span className="card-kicker">IMPORTED HOLDINGS</span><strong>{money(data.briefing.closingValueUsd)}</strong><p>{data.exposure.length} tracked assets across your imported wallets.</p></article>
      <article className="intelligence-card"><span className="card-kicker">ACTIVITY TO REVIEW</span><strong>{data.briefing.unresolved}</strong><p>{data.flow.eventCount} recorded movements. Give unclassified payments and transfers a category.</p></article>
      <article className="intelligence-card"><span className="card-kicker">SINCE PREVIOUS IMPORT</span><strong>{data.briefing.changeValueUsd === null ? data.imports.pending ? "Import in progress" : data.imports.latestStatus === "complete" ? "Starting point saved" : "Awaiting import" : money(data.briefing.changeValueUsd)}</strong><p>{data.briefing.openingValueUsd !== null ? "Change in tracked value, including deposits, withdrawals and market prices." : "Your first import establishes a baseline. Explore holdings and review activity once it finishes."}</p></article>
    </div>
    <div className="intelligence-block" style={{ marginBottom: 14 }}>
      <div className="block-heading"><h3>Your next steps</h3><span>Based on your imported records</span></div>
      {data.actions.length ? data.actions.map((action) => <div className="attention-row" key={action.kind}><div style={{ flex: 1 }}><strong>{action.title}</strong><small>{action.detail}</small></div><Link className="secondary-button" href={action.href}>{action.label}</Link></div>) : <p>Add a public wallet address to build your first financial picture. <Link href={`/workspaces/${workspaceId}`}>Add a wallet</Link></p>}
      {data.exposure.length > 0 && <button className="primary-button" style={{ marginTop: 14 }} disabled={asking} onClick={() => void explain()}>{asking ? "Checking your records..." : "Explain my wallet"}</button>}
      {answer && <div className="assistant-answer" role="status" style={{ whiteSpace: "pre-wrap", marginTop: 16 }}>{answer}</div>}
    </div>
    <div className="intelligence-columns">
      <div className="intelligence-block"><div className="block-heading"><h3>Where your money sits</h3><span>Priced holdings</span></div>{data.exposure.slice(0, 6).map((item) => <div className="exposure-row" key={item.asset}><div><strong>{item.label}</strong><small>{item.walletCount} wallet(s)</small></div><div className="exposure-value"><span>{money(item.valueUsd)}</span><small>{Math.round(item.share * 100)}%</small></div><div className="exposure-bar"><span style={{ width: `${Math.min(item.share * 100, 100)}%` }} /></div></div>)}</div>
      <div className="intelligence-block"><div className="block-heading"><h3>Explore a market move</h3><span>Scenario</span></div><label className="scenario-label">If priced holdings fall<select value={scenario} onChange={(event) => setScenario(Number(event.target.value))}>{[10, 20, 30].map((value) => <option value={value} key={value}>{value}%</option>)}</select></label><strong className="scenario-result">{money(selected?.valueUsd ?? null)}</strong><p>{selected?.deltaUsd != null ? `${money(selected.deltaUsd)} compared with your imported holdings.` : "Available once priced holdings are imported."}</p></div>
    </div>
    <p className="intelligence-footnote">{data.limitations.join(" ")}</p>
  </section>;
}
