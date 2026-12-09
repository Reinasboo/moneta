"use client";

import { useEffect, useState } from "react";

type Capability = { id: string; family: string; endpoint: string; status: string; note: string };

export default function CapabilityPanel({ mode }: { mode: "personal" | "business" }) {
  const [items, setItems] = useState<Capability[]>([]);
  const [probing, setProbing] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  useEffect(() => { fetch(`/api/platform?mode=${mode}`).then((response) => response.json()).then((payload: { data?: Capability[] }) => setItems(payload.data ?? [])).catch(() => setItems([])); }, [mode]);
  async function probe(item: Capability) {
    setProbing(item.id); setResult(null);
    const response = await fetch(`/api/platform?mode=${mode}&capability=${encodeURIComponent(item.id)}&probe=1${item.id.includes("onchain") || item.id === "holders" || item.id === "security" ? "&network=solana" : ""}${["holders","security"].includes(item.id) ? "&assetId=So11111111111111111111111111111111111111112" : ""}`);
    const payload = await response.json() as { error?: string; data?: unknown };
    setResult(response.ok ? `${item.id}: provider responded.` : `${item.id}: ${payload.error ?? "provider did not enable this endpoint"}`); setProbing(null);
  }
  return <section className="capability-panel" aria-label="CoinGecko capability coverage"><header><div><span className="label-uppercase">COINGECKO COVERAGE</span><h2>One market layer for every workspace</h2><p>Integrated families are live. Others can be probed against the current key without hiding provider limits.</p></div>{result && <span className="capability-result" role="status">{result}</span>}</header><div className="capability-grid">{items.map((item) => <article key={item.id}><div><strong>{item.id.replaceAll("-", " ")}</strong><span className={`capability-status ${item.status}`}>{item.status.replace("-", " ")}</span></div><small>{item.note}</small>{item.status !== "integrated" && <button type="button" onClick={() => void probe(item)} disabled={probing !== null}>{probing === item.id ? "Probing…" : "Probe access"}</button>}</article>)}</div></section>;
}
