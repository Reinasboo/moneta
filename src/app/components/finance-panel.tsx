"use client";
import { useEffect, useState } from "react";
import { useMonetaAuth } from "@/lib/auth/moneta-auth";
import { useFxRate } from "@/lib/fx-client";
import {
  convertCurrencyAmount,
  formatCurrencyAmount,
} from "@/lib/currency-format";
import type { getWorkspaceFinance } from "@/lib/workspace-finance";
type Finance = Awaited<ReturnType<typeof getWorkspaceFinance>>;
export default function FinancePanel({
  workspaceId,
  activity = false,
}: {
  workspaceId: string;
  activity?: boolean;
}) {
  const auth = useMonetaAuth();
  const [data, setData] = useState<Finance | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);
  const [notice, setNotice] = useState("");
  const [reviewId, setReviewId] = useState("");
  const [category, setCategory] = useState("unclassified");
  const [reason, setReason] = useState("");
  const fx = useFxRate(data?.workspace.base_currency ?? "USD");
  useEffect(() => {
    let active = true;
    setData(null);
    setError("");
    async function load() {
      try {
        const token = await auth.getSupabaseAccessToken();
        if (!token) return;
        const r = await fetch(`/api/finance?workspaceId=${workspaceId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const j = await r.json();
        if (!r.ok) throw new Error(j.error);
        if (active) setData(j.data);
      } catch {
        if (active)
          setError("Your financial records couldn’t be loaded. Try again.");
      }
    }
    void load();
    const interval = window.setInterval(() => { if (document.visibilityState === "visible") void load(); }, 10000);
    window.addEventListener("moneta:finance-updated", load);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("moneta:finance-updated", load);
    };
  }, [workspaceId, version, auth.getSupabaseAccessToken]);
  const money = (value: string | null) => {
    const converted = convertCurrencyAmount(
      value,
      fx.status === "ready" ? fx.rate : null,
    );
    return converted === null
      ? "—"
      : formatCurrencyAmount(converted, data?.workspace.base_currency ?? "USD");
  };
  async function sync() {
    if (!data) return;
    setBusy(true);
    setError("");
    try {
      const token = await auth.getSupabaseAccessToken();
      for (const wallet of data.wallets) {
        const r = await fetch("/api/imports", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ walletId: wallet.id }),
        });
        if (!r.ok) throw new Error();
      }
      setNotice(
        "Wallet imports are queued. They run in the background. Refresh here after processing.",
      );
    } catch {
      setError(
        "Imports couldn’t be queued. Check your workspace permissions and try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function review() {
    setBusy(true);
    setError("");
    try {
      const token = await auth.getSupabaseAccessToken();
      const r = await fetch("/api/finance/review", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          eventId: reviewId,
          classification: category,
          reason,
        }),
      });
      if (!r.ok) throw new Error();
      setReviewId("");
      setReason("");
      window.dispatchEvent(new Event("moneta:finance-updated"));
      setVersion((v) => v + 1);
    } catch {
      setError(
        "This change couldn’t be saved. A reviewer or finance manager can update categories.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="data-panel">
      <header className="data-panel-heading">
        <div>
          <h2>
            {activity ? "Your financial activity" : "Your tracked holdings"}
          </h2>
          <p>
            {data
              ? `${data.wallets.length} active wallets · ${data.status === "complete" ? "Latest imported holdings" : data.status === "empty" ? "Add a wallet to get started" : "Some wallet data is still missing"}`
              : "Loading financial records…"}
          </p>
        </div>
        <div className="workspace-header-actions">
          <button
            className="secondary-button"
            onClick={() => void sync()}
            disabled={busy || !data?.wallets.length}
          >
            {busy ? "Working…" : "Import wallets"}
          </button>
          <button
            className="secondary-button"
            onClick={() => setVersion((v) => v + 1)}
          >
            Refresh
          </button>
        </div>
      </header>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="form-notice" role="status">
          {notice}
        </p>
      )}
      {data && !activity && (
        <>
          <div className="global-market-summary">
            <div>
              <span>Imported asset value</span>
              <strong>{money(data.totalValueUsd)}</strong>
            </div>
            <div>
              <span>Token holdings</span>
              <strong>{data.holdings.length}</strong>
            </div>
            <div>
              <span>Awaiting first import</span>
              <strong>{data.missingWallets.length}</strong>
            </div>
            <div>
              <span>Without a price</span>
              <strong>{data.unpricedHoldings}</strong>
            </div>
          </div>
          <div className="market-table-scroll">
            <table className="directory-table">
              <thead>
                <tr>
                  <th>Asset</th>
                  <th>Wallet</th>
                  <th>Quantity</th>
                  <th>Value</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {data.holdings.map((holding, index) => (
                  <tr
                    key={`${holding.walletId}:${holding.tokenAddress}:${index}`}
                  >
                    <td>
                      {holding.name ?? holding.symbol ?? holding.tokenAddress}
                    </td>
                    <td>{holding.walletName}</td>
                    <td>{holding.balance ?? "—"}</td>
                    <td>{money(holding.valueUsd)}</td>
                    <td>{new Date(holding.observedAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {data && activity && (
        <div className="market-table-scroll">
          <table className="directory-table">
            <thead>
              <tr>
                <th>When</th>
                <th>Activity</th>
                <th>Category</th>
                <th>Quantity</th>
                <th>Transaction</th>
                <th>Review</th>
              </tr>
            </thead>
            <tbody>
              {data.events.map((event) => (
                <tr key={event.id}>
                  <td>{new Date(event.occurred_at).toLocaleString()}</td>
                  <td>{event.direction}</td>
                  <td>{event.classification.replaceAll("_", " ")}</td>
                  <td>{String(event.quantity ?? "—")}</td>
                  <td>
                    <a
                      href={`https://solscan.io/tx/${encodeURIComponent(event.transaction_hash)}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {event.transaction_hash.slice(0, 10)}…
                    </a>
                  </td>
                  <td>
                    <button
                      className="secondary-button"
                      onClick={() => setReviewId(event.id)}
                    >
                      Review
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {reviewId && (
        <form
          className="foundation-form"
          style={{ padding: 24 }}
          onSubmit={(event) => {
            event.preventDefault();
            void review();
          }}
        >
          <h3>Review this activity</h3>
          <label>
            Category
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              {[
                "income",
                "expense",
                "internal_transfer",
                "trade",
                "fee",
                "reward",
                "airdrop",
                "liquidity",
                "nft",
                "unclassified",
              ].map((item) => (
                <option key={item} value={item}>
                  {item.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </label>
          <label>
            Reason
            <input
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              required
              maxLength={2000}
            />
          </label>
          <div>
            <button className="primary-button" disabled={busy}>
              Save review
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={() => setReviewId("")}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
      {data &&
        (activity ? data.events.length === 0 : data.holdings.length === 0) && (
          <div className="directory-empty">
            <h2>No imported {activity ? "activity" : "holdings"} yet</h2>
            <p>
              Import your wallets to bring their available records into this
              workspace.
            </p>
          </div>
        )}
      {data && (
        <footer className="data-panel-foot">
          {data.snapshots.length} saved wallet snapshots · Values reflect the
          latest available import.
        </footer>
      )}
    </section>
  );
}
