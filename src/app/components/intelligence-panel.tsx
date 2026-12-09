"use client";

import { useEffect, useState } from "react";
import { useMonetaAuth } from "@/lib/auth/moneta-auth";
import Icon from "./glyph";

type Props = { workspaceId: string; mode: "personal" | "business" };
type Intelligence = {
  briefing: { headline: string; openingValueUsd: number | null; closingValueUsd: string | null; changeValueUsd: number | null; unresolved: number; staleWallets: number; coverage: string };
  flow: { byClassification: Record<string, number>; eventCount: number };
  exposure: Array<{ asset: string; valueUsd: number; share: number; walletCount: number }>;
  attention: Array<{ title: string; detail: string; kind: string }>;
  scenarios: Array<{ shock: number; valueUsd: number | null; deltaUsd: number | null }>;
  researchQueue: Array<{ asset: string; prompts: string[] }>;
  limitations: string[];
};

const money = (value: number | string | null) => value === null ? "—" : new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Number(value));

export default function IntelligencePanel({ workspaceId, mode }: Props) {
  const auth = useMonetaAuth();
  const [data, setData] = useState<Intelligence | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scenario, setScenario] = useState(20);
  useEffect(() => { let cancelled = false; void (async () => { try { const token = await auth.getSupabaseAccessToken(); const response = await fetch(`/api/intelligence?workspaceId=${encodeURIComponent(workspaceId)}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} }); const payload = await response.json(); if (!response.ok) throw new Error(payload.error); if (!cancelled) setData(payload.data); } catch (cause) { if (!cancelled) setError(cause instanceof Error ? cause.message : "Intelligence could not be loaded."); } })(); return () => { cancelled = true; }; }, [auth.getSupabaseAccessToken, workspaceId]);
  if (error) return <p className="form-error" role="alert">{error}</p>;
  if (!data) return <section className="intelligence-panel"><p className="muted-copy">Building your financial picture…</p></section>;
  const selected = data.scenarios.find((item) => item.shock === scenario);
  return <section className="intelligence-panel" aria-label="Moneta financial intelligence">
    <div className="intelligence-heading"><div><span className="eyebrow"><span className="eyebrow-line" /> MONETA INTELLIGENCE</span><h2>{mode === "business" ? "Your treasury, explained" : "Your finances, explained"}</h2><p>{data.briefing.headline}</p></div><span className={`coverage-pill ${data.briefing.coverage}`}>{data.briefing.coverage === "complete" ? "Current view" : "Partial view"}</span></div>
    <div className="intelligence-grid">
      <article className="intelligence-card intelligence-card-wide"><span className="card-kicker">POSITION CHANGE</span><strong>{money(data.briefing.changeValueUsd)}</strong><p>{data.briefing.openingValueUsd ? `Compared with the previous recorded snapshot. Current value: ${money(data.briefing.closingValueUsd)}.` : "A comparison will appear after the next wallet snapshot."}</p></article>
      <article className="intelligence-card"><span className="card-kicker">NEEDS ATTENTION</span><strong>{data.briefing.unresolved + data.briefing.staleWallets}</strong><p>{data.briefing.unresolved ? "Unclassified movements" : "Nothing urgent"}{data.briefing.staleWallets ? ` · ${data.briefing.staleWallets} stale wallet${data.briefing.staleWallets === 1 ? "" : "s"}` : ""}</p></article>
      <article className="intelligence-card"><span className="card-kicker">TRACKED ASSETS</span><strong>{data.exposure.length}</strong><p>Grouped by asset and wallet exposure.</p></article>
    </div>
    <div className="intelligence-columns"><div className="intelligence-block"><div className="block-heading"><h3>Where your value sits</h3><span>Priced holdings</span></div>{data.exposure.length ? data.exposure.slice(0, 6).map((item) => <div className="exposure-row" key={item.asset}><div><strong>{item.asset}</strong><small>{item.walletCount} wallet{item.walletCount === 1 ? "" : "s"}</small></div><div className="exposure-value"><span>{money(item.valueUsd)}</span><small>{Math.round(item.share * 100)}%</small></div><div className="exposure-bar"><span style={{ width: `${Math.min(item.share * 100, 100)}%` }} /></div></div>) : <p className="muted-copy">Import a wallet to see exposure.</p>}</div><div className="intelligence-block"><div className="block-heading"><h3>What needs your attention</h3><span>Next actions</span></div>{data.attention.length ? data.attention.slice(0, 5).map((item) => <div className="attention-row" key={`${item.kind}:${item.title}`}><Icon name={item.kind === "review" ? "check" : "bell"} size={15} /><div><strong>{item.title}</strong><small>{item.detail}</small></div></div>) : <p className="muted-copy">You are caught up.</p>}</div></div>
    <div className="intelligence-columns"><div className="intelligence-block"><div className="block-heading"><h3>Scenario lab</h3><span>What-if, not a forecast</span></div><label className="scenario-label">If priced holdings move <select value={scenario} onChange={(event) => setScenario(Number(event.target.value))}>{[10, 20, 30].map((value) => <option value={value} key={value}>down {value}%</option>)}</select></label><strong className="scenario-result">{money(selected?.valueUsd ?? null)}</strong><p>{!selected || selected.deltaUsd === null ? "A scenario becomes available after a priced import." : `${money(selected.deltaUsd)} change from the current tracked value.`}</p></div><div className="intelligence-block"><div className="block-heading"><h3>Research queue</h3><span>Questions worth asking</span></div>{data.researchQueue.slice(0, 4).map((item) => <div className="research-row" key={item.asset}><strong>{item.asset}</strong><span>{item.prompts[0]}</span></div>)}</div></div>
    {data.limitations.length > 0 && <p className="intelligence-footnote">{data.limitations.join(" ")}</p>}
  </section>;
}
