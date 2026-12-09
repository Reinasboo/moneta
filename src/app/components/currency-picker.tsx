"use client";

import { useEffect, useState } from "react";

type Currency = { code: string; name: string };
export default function CurrencyPicker({ defaultValue = "USD" }: { defaultValue?: string }) {
  const [currencies, setCurrencies] = useState<Currency[]>([{ code: "USD", name: "United States Dollar" }]);
  const [value, setValue] = useState(defaultValue);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setStatus("loading");
    fetch("/api/fx/currencies", { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error("Unavailable");
        const payload = await response.json() as { data?: Currency[] };
        if (!Array.isArray(payload.data) || !payload.data.every(row => /^[A-Z]{3}$/.test(row.code) && typeof row.name === "string")) throw new Error("Invalid currencies");
        if (!controller.signal.aborted) { setCurrencies(payload.data); setStatus("ready"); }
      }).catch(() => { if (!controller.signal.aborted) setStatus("error"); });
    return () => controller.abort();
  }, [attempt]);
  return <>
    <select name="baseCurrency" value={value} onChange={event => setValue(event.target.value)} required aria-label="Reporting currency">
      {!currencies.some(currency => currency.code === value) && <option value={value}>{value} (current currency)</option>}
      {currencies.map(currency => <option key={currency.code} value={currency.code}>{currency.name} ({currency.code})</option>)}
    </select>
    {status === "loading" && <span className="foundation-note" role="status">Loading more currencies…</span>}
    {status === "error" && <span className="foundation-note" role="status">You can use US dollars for now, or <button type="button" className="foundation-back" onClick={() => setAttempt(value => value + 1)}>load currencies again</button>.</span>}
  </>;
}
