"use client";
import { useEffect, useRef, useState } from "react";
import { useMonetaAuth } from "@/lib/auth/moneta-auth";
export default function LivePrice() {
  const auth = useMonetaAuth();
  const [coin, setCoin] = useState("bitcoin");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  async function connect() {
    controller.current?.abort();
    const abort = new AbortController();
    controller.current = abort;
    setBusy(true);
    setStatus("Connecting…");
    try {
      const token = await auth.getSupabaseAccessToken();
      const response = await fetch(
        `/api/market-stream?coinId=${encodeURIComponent(coin)}`,
        { headers: { Authorization: `Bearer ${token}` }, signal: abort.signal },
      );
      if (!response.ok) {
        const j = await response.json();
        throw new Error(j.error);
      }
      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const result = await reader.read();
        if (result.done) break;
        buffer += decoder.decode(result.value, { stream: true });
        let boundary;
        while ((boundary = buffer.indexOf("\n\n")) >= 0) {
          const frame = buffer.slice(0, boundary);
          buffer = buffer.slice(boundary + 2);
          if (!frame.startsWith("data: ")) continue;
          const value = JSON.parse(frame.slice(6));
          if (value.error) setStatus(value.error);
          else if (value.priceUsd !== undefined)
            setStatus(
              `${value.coinId} · ${new Intl.NumberFormat(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 6 }).format(value.priceUsd)} · ${new Date(value.observedAt).toLocaleTimeString()}`,
            );
          else if (value.status === "ended")
            setStatus((s) =>
              s === "Connecting…"
                ? "No price update arrived during this session. Try again."
                : s + " · Session ended",
            );
        }
      }
    } catch (e) {
      if (!abort.signal.aborted)
        setStatus(
          e instanceof Error ? e.message : "Live prices are unavailable.",
        );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="data-panel-heading">
      <div>
        <h3>Live market price</h3>
        <p role="status">{status || "Watch a 45-second live price session."}</p>
      </div>
      <div className="inline-form">
        <label className="sr-only" htmlFor="live-coin">
          Asset ID
        </label>
        <input
          id="live-coin"
          value={coin}
          onChange={(event) => setCoin(event.target.value)}
          disabled={busy}
        />
        <button
          className="secondary-button"
          disabled={busy}
          onClick={() => void connect()}
        >
          {busy ? "Watching…" : "Watch live"}
        </button>
        {busy && (
          <button
            className="secondary-button"
            onClick={() => controller.current?.abort()}
          >
            Stop
          </button>
        )}
      </div>
    </div>
  );
}
