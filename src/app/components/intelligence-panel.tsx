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
    return converted === null ? formatCurrencyAmount(String(value), "USD") : formatCurrencyAmount(converted, data?.workspace.base_currency ?? "USD");
  }
  async function explain() {
    setAsking(true); setAnswer("");
    try {
      const token = await auth.getSupabaseAccessToken();
      const response = await fetch("/api/ai/chat", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ workspaceId, question: "Explain my finances in at most three short sentences using everyday language. Say what I hold, mention the most important thing to review, and give one next step. Use only retrieved records. Avoid headings, jargon and raw addresses." }) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error);
      setAnswer(payload.answer);
    } catch { setAnswer("This check could not be completed. Please try again."); }
    finally { setAsking(false); }
  }
  if (!data) return <section className="intelligence-panel"><p role="status">{error || "Checking your imported wallets..."}</p>{error && <button className="secondary-button" onClick={() => setVersion((v) => v + 1)}>Try again</button>}</section>;
  const selected = data.scenarios.find((item) => item.shock === scenario);
  const activityHref = `/${mode}/${mode === "business" ? "transactions" : "activity"}`;
  const portfolioHref = `/${mode}/${mode === "business" ? "treasury" : "portfolio"}`;
  const pending = data.imports.pending > 0;
  return <section className="money-summary" aria-label="Your money">
    <header className="money-summary-heading">
      <div><p className="money-caption">{mode === "business" ? "Treasury balance" : "Your wallet balance"}</p>
        <h2>{money(data.briefing.closingValueUsd)}</h2>
        <p className="money-support">{pending ? "We are updating your wallets. This page refreshes automatically." : data.exposure.length ? `Across ${data.exposure.length} assets in your tracked wallets.` : "Add a wallet to see your balance here."}</p>
      </div>
      <button className="secondary-button" disabled={asking || !data.exposure.length} onClick={() => void explain()}>{asking ? "Taking a look..." : "Explain this to me"}</button>
    </header>
    {error && <p role="status">{error} <button className="text-button" onClick={() => setVersion((v) => v + 1)}>Try again</button></p>}
    {data.workspace.base_currency !== "USD" && fx.status !== "ready" && <p className="intelligence-footnote">Showing USD while we fetch your {data.workspace.base_currency} exchange rate.</p>}
    {data.imports.failed > 0 && <p role="status">We could not update one of your wallets. <Link href={`/workspaces/${workspaceId}`}>Try importing again</Link></p>}
    {answer && <div className="money-explanation" role="status">{answer}</div>}
    <div className="money-next">
      <div><h3>{pending ? "Your wallets are updating" : data.briefing.unresolved ? `${data.briefing.unresolved} payments or transfers need a label` : data.exposure.length ? "Take a closer look at your money" : "Start with a wallet"}</h3>
      <p>{pending ? "You can keep using Moneta while we finish." : data.briefing.unresolved ? "Tell us which are income, spending or transfers between your wallets." : data.exposure.length ? "See what you own and where it is held." : "Add a public wallet address and we will put the picture together."}</p></div>
      <Link className="primary-button" href={pending || !data.exposure.length ? `/workspaces/${workspaceId}` : data.briefing.unresolved ? activityHref : portfolioHref}>{pending ? "View wallets" : !data.exposure.length ? "Add a wallet" : data.briefing.unresolved ? "Review activity" : "View holdings"}</Link>
    </div>
    {data.exposure.length > 0 && <div className="money-assets"><div className="block-heading"><h3>Your largest holdings</h3><Link href={portfolioHref}>View all</Link></div>
      {data.exposure.slice(0, 4).map((item) => <div className="money-asset" key={item.asset}><strong>{item.label}</strong><span>{money(item.valueUsd)}</span><small>{Math.round(item.share * 100)}% of priced holdings</small></div>)}
    </div>}
    <details className="money-details"><summary>More about this balance</summary>
      <p>{data.briefing.changeValueUsd === null ? "Your first import gives us a starting balance. Changes appear once we have another complete update." : `Your tracked value changed by ${money(data.briefing.changeValueUsd)} since the previous import. This includes money moving in or out and price changes.`}</p>
      <p>{data.limitations.join(" ")}</p>
      <Link href={`/${mode}/reports`}>Save a report</Link>
    </details>
    {data.exposure.length > 0 && <details className="money-details"><summary>What if prices fall?</summary><label className="scenario-label">If all priced holdings fall by<select value={scenario} onChange={(event) => setScenario(Number(event.target.value))}>{[10,20,30].map((value) => <option key={value} value={value}>{value}%</option>)}</select></label><p>Their estimated value would be {money(selected?.valueUsd ?? null)}.</p></details>}
  </section>;
}
