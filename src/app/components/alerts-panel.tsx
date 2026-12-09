"use client";
import { useEffect, useState } from "react";
import { useMonetaAuth } from "@/lib/auth/moneta-auth";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
type Rule = {
  id: string;
  kind: string;
  target: string;
  threshold: number;
  direction: string;
  is_active: boolean;
};
export default function AlertsPanel({ workspaceId }: { workspaceId: string }) {
  const auth = useMonetaAuth();
  const [rules, setRules] = useState<Rule[]>([]);
  const [events, setEvents] = useState<
    Array<{ id: string; payload: Record<string, unknown>; created_at: string }>
  >([]);
  const [kind, setKind] = useState("price");
  const [target, setTarget] = useState("bitcoin");
  const [threshold, setThreshold] = useState("");
  const [direction, setDirection] = useState("above");
  const [version, setVersion] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const token = await auth.getSupabaseAccessToken();
        const r = await fetch(`/api/alerts?workspaceId=${workspaceId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!r.ok) throw new Error();
        const j = await r.json();
        const { data, error } = await createSupabaseBrowserClient(
          auth.getSupabaseAccessToken,
        )
          .from("alert_events")
          .select("id,payload,created_at")
          .eq("workspace_id", workspaceId)
          .order("created_at", { ascending: false })
          .limit(30);
        if (error) throw error;
        if (active) {
          setRules(j.data);
          setEvents(data ?? []);
        }
      } catch {
        if (active) setError("Alerts couldn’t be loaded.");
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [workspaceId, version, auth.getSupabaseAccessToken]);
  async function change(method: string, body?: unknown, id?: string) {
    setBusy(true);
    setError("");
    try {
      const token = await auth.getSupabaseAccessToken();
      const r = await fetch(`/api/alerts${id ? `?id=${id}` : ""}`, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setVersion((v) => v + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="data-panel">
      <header className="data-panel-heading">
        <div>
          <h2>Keep an eye on what matters</h2>
          <p>
            Choose a price or market threshold. New matches appear here after
            the scheduled check.
          </p>
        </div>
      </header>
      <form
        className="foundation-form"
        style={{ padding: 24 }}
        onSubmit={(event) => {
          event.preventDefault();
          void change("POST", {
            workspaceId,
            kind,
            target,
            threshold: Number(threshold),
            direction,
          });
        }}
      >
        <label>
          Asset ID
          <input
            required
            value={target}
            onChange={(event) => setTarget(event.target.value)}
            placeholder="For example, bitcoin or solana"
          />
        </label>
        <label>
          Watch
          <select
            value={kind}
            onChange={(event) => setKind(event.target.value)}
          >
            <option value="price">Price in USD</option>
            <option value="percentage">24-hour price change (%)</option>
            <option value="volume">24-hour trading volume in USD</option>
          </select>
        </label>
        <label>
          Direction
          <select
            value={direction}
            onChange={(event) => setDirection(event.target.value)}
          >
            <option value="above">Above</option>
            <option value="below">Below</option>
          </select>
        </label>
        <label>
          Threshold
          <input
            required
            type="number"
            step="any"
            value={threshold}
            onChange={(event) => setThreshold(event.target.value)}
          />
        </label>
        <button className="primary-button" disabled={busy}>
          {busy ? "Saving…" : "Create alert"}
        </button>
      </form>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="market-table-scroll">
        <table className="directory-table">
          <thead>
            <tr>
              <th>Asset</th>
              <th>Watch</th>
              <th>Rule</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rules.map((rule) => (
              <tr key={rule.id}>
                <td>{rule.target}</td>
                <td>{rule.kind}</td>
                <td>
                  {rule.direction} {rule.threshold}
                </td>
                <td>
                  <button
                    className="secondary-button"
                    disabled={busy}
                    onClick={() =>
                      void change("PATCH", {
                        id: rule.id,
                        active: !rule.is_active,
                      })
                    }
                  >
                    {rule.is_active ? "Pause" : "Resume"}
                  </button>{" "}
                  <button
                    className="secondary-button"
                    disabled={busy}
                    onClick={() => void change("DELETE", undefined, rule.id)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <header className="data-panel-heading">
        <h3>Recent matches</h3>
      </header>
      {events.length ? (
        events.map((event) => (
          <p className="foundation-intro" key={event.id}>
            {String(event.payload.coinId ?? "Asset")} ·{" "}
            {String(event.payload.kind ?? "Alert")} ·{" "}
            {String(event.payload.value ?? "")} ·{" "}
            {new Date(event.created_at).toLocaleString()}
          </p>
        ))
      ) : (
        <p className="foundation-intro">No matches yet.</p>
      )}
    </section>
  );
}
