"use client";

import { useEffect, useState } from "react";
import Icon from "../components/glyph";
import { useMonetaAuth } from "@/lib/auth/moneta-auth";

type Model = { id: string; provider: string; label: string; enabled: boolean };

export default function AiPreferences() {
  const auth = useMonetaAuth();
  const [models, setModels] = useState<Model[]>([]);
  const [model, setModel] = useState("");
  const [notes, setNotes] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { if (!auth.authenticated) return; auth.getSupabaseAccessToken().then(async (token) => { if (!token) return; const response = await fetch("/api/ai/preferences", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }); const payload = await response.json() as { data?: { default_model?: string | null; system_notes?: string }; models?: Model[] }; if (response.ok) { setModels(payload.models ?? []); setModel(payload.data?.default_model ?? ""); setNotes(payload.data?.system_notes ?? ""); } }).catch(() => setError("AI preferences could not be loaded.")); }, [auth.authenticated, auth.getSupabaseAccessToken]);
  async function save() { setNotice(null); setError(null); const token = await auth.getSupabaseAccessToken(); if (!token) { setError("Sign in to save AI preferences."); return; } const response = await fetch("/api/ai/preferences", { method: "PATCH", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ defaultModel: model || null, systemNotes: notes, temperature: 0.1 }) }); const payload = await response.json() as { error?: string }; if (!response.ok) setError(payload.error ?? "AI preferences could not be saved."); else setNotice("AI preferences saved for this account."); }
  return <section className="ai-preferences"><div className="section-heading"><div><span className="label-uppercase">YOUR AI</span><h2>Choose how Moneta thinks with you</h2><p>Your model choice and instructions belong to your account, not the whole workspace.</p></div><Icon name="message" size={22} /></div><label>Preferred model<select value={model} onChange={event => setModel(event.target.value)}><option value="">Automatic best available</option>{models.map(item => <option disabled={!item.enabled} key={item.id} value={item.id}>{item.label}{item.enabled ? "" : " · key not configured"}</option>)}</select></label><label>Personal instructions <span>Optional</span><textarea maxLength={4000} rows={3} value={notes} onChange={event => setNotes(event.target.value)} placeholder="For example: keep explanations short and show the calculation method." /></label><button className="secondary-button" type="button" onClick={() => void save()}>Save AI preferences</button>{notice && <p className="form-notice" role="status">{notice}</p>}{error && <p className="form-error" role="alert">{error}</p>}</section>;
}
