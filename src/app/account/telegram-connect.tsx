"use client";

import { useEffect, useState } from "react";
import Icon from "../components/glyph";
import { useMonetaAuth } from "@/lib/auth/moneta-auth";

type Connection = { id: string; telegram_username: string | null; workspace_id: string | null; linked_at: string; last_seen_at: string };

export default function TelegramConnect() {
  const auth = useMonetaAuth();
  const [connections, setConnections] = useState<Connection[]>([]);
  const [deepLink, setDeepLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { if (!auth.authenticated) return; auth.getSupabaseAccessToken().then(async (token) => { if (!token) return; const response = await fetch("/api/telegram/link", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }); const payload = await response.json() as { data?: Connection[]; error?: string }; if (response.ok) setConnections(payload.data ?? []); else setError(payload.error ?? "Telegram connections could not be loaded."); }).catch(() => setError("Telegram connections could not be loaded.")); }, [auth.authenticated, auth.getSupabaseAccessToken]);
  async function createLink() { setError(null); const token = await auth.getSupabaseAccessToken(); if (!token) { setError("Sign in to link Telegram."); return; } const response = await fetch("/api/telegram/link", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({}) }); const payload = await response.json() as { deepLink?: string; error?: string }; if (!response.ok) setError(payload.error ?? "A Telegram link could not be created."); else setDeepLink(payload.deepLink ?? null); }
  return <section className="ai-preferences telegram-connect"><div className="section-heading"><div><span className="label-uppercase">TELEGRAM</span><h2>Ask Moneta from Telegram</h2><p>Link this account with a one-time code. Telegram uses the same workspace permissions, evidence and AI policy as the dashboard.</p></div><Icon name="message" size={22} /></div><button className="secondary-button" type="button" onClick={() => void createLink()}><Icon name="plus" size={15} />Create secure link</button>{deepLink && <div className="telegram-link"><a href={deepLink} target="_blank" rel="noreferrer">Open Telegram to link this account</a><small>{deepLink}</small></div>}{connections.map(connection => <div className="telegram-connection" key={connection.id}><span><strong>{connection.telegram_username ? `@${connection.telegram_username}` : "Telegram chat"}</strong><small>Last seen {new Date(connection.last_seen_at).toLocaleString()}</small></span><span className="table-status active">Linked</span></div>)}{connections.length === 0 && <p className="foundation-note">No Telegram chats are linked yet.</p>}{error && <p className="form-error" role="alert">{error}</p>}</section>;
}
