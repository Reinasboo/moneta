"use client";

import { useEffect, useState } from "react";
import Icon from "../components/glyph";
import { useMonetaAuth } from "@/lib/auth/moneta-auth";

export default function AiPreferences() {
  const auth = useMonetaAuth();
  const [notes, setNotes] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!auth.authenticated) return;
    let active = true;
    async function load() {
      try {
        const token = await auth.getSupabaseAccessToken();
        if (!token) return;
        const response = await fetch("/api/ai/preferences", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
        if (!response.ok) throw new Error("Your preferences couldn’t be loaded. Please try again.");
        const payload = await response.json() as { data?: { system_notes?: string } };
        if (active) setNotes(payload.data?.system_notes ?? "");
      } catch {
        if (active) setError("Your preferences couldn’t be loaded. Please try again.");
      }
    }
    void load();
    return () => { active = false; };
  }, [auth.authenticated, auth.getSupabaseAccessToken]);

  async function save() {
    setNotice(null);
    setError(null);
    setSaving(true);
    try {
      const token = await auth.getSupabaseAccessToken();
      if (!token) throw new Error("Sign in to save your preferences.");
      const response = await fetch("/api/ai/preferences", { method: "PATCH", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ systemNotes: notes }) });
      if (!response.ok) throw new Error("Your preferences couldn’t be saved. Please try again.");
      setNotice("Your preferences are saved.");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Please try again.");
    } finally { setSaving(false); }
  }

  return <section className="ai-preferences">
    <div className="section-heading"><div><span className="label-uppercase">YOUR MONETA</span><h2>Make Moneta work your way</h2><p>Tell Moneta how you like your answers. These preferences stay with your account.</p></div><Icon name="message" size={22} /></div>
    <label>Personal instructions <span>Optional</span><textarea maxLength={4000} rows={3} value={notes} onChange={event => setNotes(event.target.value)} placeholder="For example: keep answers short and walk me through the numbers." /></label>
    <button className="secondary-button" type="button" disabled={saving} onClick={() => void save()}>{saving ? "Saving…" : "Save preferences"}</button>
    {notice && <p className="form-notice" role="status">{notice}</p>}
    {error && <p className="form-error" role="alert">{error}</p>}
  </section>;
}
