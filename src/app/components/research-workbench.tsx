"use client";
import { useEffect, useState } from "react";
import { useMonetaAuth } from "@/lib/auth/moneta-auth";
import type {
  CoinGeckoCapability,
  ResearchRow,
} from "@/lib/coingecko-platform";
import styles from "./research-workbench.module.css";
import LivePrice from "./live-price";

const fieldLabels: Record<string, string> = {
  assetId: "Asset ID",
  address: "Token or pool address",
  network: "Network",
  exchangeId: "Exchange ID",
  entityId: "Entity ID",
  categoryId: "Category",
  timeframe: "Chart interval",
};
export default function ResearchWorkbench() {
  const auth = useMonetaAuth();
  const [catalog, setCatalog] = useState<CoinGeckoCapability[]>([]);
  const [selected, setSelected] = useState("trending");
  const [family, setFamily] = useState("Discovery");
  const [inputs, setInputs] = useState<Record<string, string>>({
    network: "solana",
    assetId: "bitcoin",
    exchangeId: "binance",
    timeframe: "day",
  });
  const [rows, setRows] = useState<ResearchRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [observed, setObserved] = useState("");
  const [filter, setFilter] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/platform", { signal: controller.signal })
      .then((response) => response.json())
      .then((payload) => {
        if (!controller.signal.aborted) setCatalog(payload.data ?? []);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError("Research could not be loaded. Please refresh.");
      });
    return () => controller.abort();
  }, []);
  const capability = catalog.find((item) => item.id === selected);
  const fields = [
    ...new Set(
      [...(capability?.endpoint.matchAll(/\{(\w+)\}/g) ?? [])].map(
        (match) => match[1],
      ),
    ),
  ];
  if (["coin-search", "pool-search"].includes(selected)) fields.push("query");
  if (selected === "coin-historical-date") fields.push("date");
  async function explore() {
    setBusy(true);
    setError("");
    setRows([]);
    setObserved("");
    try {
      const token = await auth.getSupabaseAccessToken();
      if (!token) throw new Error("Sign in to explore market research.");
      const query = new URLSearchParams({ capability: selected });
      for (const field of fields)
        if (inputs[field]) query.set(field, inputs[field]);
      const response = await fetch(`/api/platform?${query}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = await response.json();
      if (!response.ok)
        throw new Error(
          payload.error ?? "This data is temporarily unavailable.",
        );
      setRows(payload.data);
      setObserved(payload.asOf);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  const visible = rows.filter((row) =>
    `${row.name} ${Object.values(row.values).join(" ")}`
      .toLowerCase()
      .includes(filter.toLowerCase()),
  );
  const columns = [
    ...new Set(rows.flatMap((row) => Object.keys(row.values))),
  ].filter(key => rows.some(row => row.values[key] !== null && row.values[key] !== undefined && row.values[key] !== "")).slice(0, 8);
  return (
    <section className={`data-panel ${styles.panel}`}>
      <LivePrice />
      <header className="data-panel-heading">
        <div>
          <h2>Go beyond the price</h2>
          <p>
            Explore assets, liquidity, exchanges and the markets around them.
          </p>
        </div>
      </header>
      <nav className={styles.tabs} aria-label="Research topics">
        {[...new Set(catalog.map((item) => item.family))].map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={family === name}
            onClick={() => {
              setFamily(name);
              setSelected(catalog.find((item) => item.family === name)!.id);
              setRows([]);
              setObserved("");
              setError("");
            }}
          >
            {name}
          </button>
        ))}
      </nav>
      <form
        className={styles.controls}
        onSubmit={(event) => {
          event.preventDefault();
          void explore();
        }}
      >
        <label>
          Explore
          <select
            value={selected}
            onChange={(event) => {
              setSelected(event.target.value);
              setRows([]);
              setObserved("");
            }}
          >
            {catalog
              .filter((item) => item.family === family)
              .map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
          </select>
        </label>
        {fields.map((field) => (
          <label key={field}>
            {fieldLabels[field] ??
              (field === "query" ? "Search" : "Date (DD-MM-YYYY)")}
            {field === "timeframe" ? (
              <select
                value={inputs[field] ?? "day"}
                onChange={(event) =>
                  setInputs((value) => ({
                    ...value,
                    [field]: event.target.value,
                  }))
                }
              >
                {["minute", "hour", "day"].map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            ) : (
              <input
                value={inputs[field] ?? ""}
                required
                maxLength={200}
                onChange={(event) =>
                  setInputs((value) => ({
                    ...value,
                    [field]: event.target.value,
                  }))
                }
              />
            )}
          </label>
        ))}
        <button
          className="primary-button"
          disabled={busy || !capability}
          type="submit"
        >
          {busy ? "Looking it up…" : "Explore"}
        </button>
      </form>
      {error && (
        <p className={styles.message} role="status">
          {error}
        </p>
      )}
      {rows.length > 0 && (
        <label className={styles.filter}>
          Find in results
          <input
            type="search"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            placeholder="Filter by name or value"
          />
        </label>
      )}
      {rows.length > 0 ? (
        <div className="market-table-scroll">
          <table className="directory-table">
            <thead>
              <tr>
                <th>Name</th>
                {columns.map((key) => (
                  <th key={key}>{key}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((row, index) => (
                <tr key={`${row.id}:${index}`}>
                  <td>
                    <span className={styles.asset}>
                      {row.image && (
                        <img
                          src={row.image}
                          alt=""
                          width={28}
                          height={28}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                        />
                      )}
                      <strong>{row.name}</strong>
                    </span>
                    <small className={styles.identifier}>{row.id}</small>
                  </td>
                  {columns.map((key) => (
                    <td key={key}>
                      {row.values[key] === null || row.values[key] === undefined
                        ? "—"
                        : typeof row.values[key] === "number"
                          ? Number(row.values[key]).toLocaleString(undefined, {
                              maximumFractionDigits: 6,
                            })
                          : String(row.values[key])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className={styles.message}>
          {busy
            ? "Retrieving the latest market data…"
            : observed
              ? "No matching records were returned."
              : "Choose a topic and explore the latest data."}
        </p>
      )}
      {observed && (
        <footer className="data-panel-foot">
          CoinGecko · Retrieved {new Date(observed).toLocaleString()} ·{" "}
          {rows.length} records
        </footer>
      )}
    </section>
  );
}
