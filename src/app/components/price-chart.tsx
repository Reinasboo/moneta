"use client";

import { useId, useState } from "react";
import { formatCurrencyAmount } from "@/lib/currency-format";

export default function PriceChart({ prices, name, currency }: { prices: { timestamp: number; value: number }[]; name: string; currency: string }) {
  const [selected, setSelected] = useState<number | null>(null);
  const id = useId();
  if (prices.length < 2) return <p className="chart-message">Not enough price history for a chart.</p>;
  const values = prices.map(p => p.value);
  const min = Math.min(...values), max = Math.max(...values), range = max - min || 1;
  const x = (index: number) => 12 + index / (prices.length - 1) * 576;
  const y = (value: number) => 154 - (value - min) / range * 132;
  const line = prices.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.value)}`).join(" ");
  const index = selected ?? prices.length - 1;
  const price = formatCurrencyAmount(values[index], currency, { maximumFractionDigits: values[index] < 1 ? 5 : 2 });
  const date = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(prices[index].timestamp));
  return <div className="price-chart">
    <div className="chart-readout"><strong>{price}</strong><span>{selected === null ? "Latest price" : date}</span></div>
    <svg viewBox="0 0 600 176" preserveAspectRatio="none" role="img" tabIndex={0} aria-label={`${name} seven-day price chart. Latest price ${price}. Use left and right arrows to inspect prices.`}
      onPointerMove={e => { const rect = e.currentTarget.getBoundingClientRect(); setSelected(Math.max(0, Math.min(prices.length - 1, Math.round(((e.clientX - rect.left) / rect.width) * (prices.length - 1))))); }}
      onPointerLeave={() => setSelected(null)} onBlur={() => setSelected(null)}
      onKeyDown={e => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); setSelected(Math.max(0, Math.min(prices.length - 1, index + (e.key === "ArrowLeft" ? -1 : 1)))); } }}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#cfb78b" stopOpacity=".12" /><stop offset="100%" stopColor="#cfb78b" stopOpacity="0" /></linearGradient></defs>
      {[35, 90, 145].map(v => <line key={v} x1="0" x2="600" y1={v} y2={v} stroke="#332e25" strokeDasharray="3 6" />)}
      <path d={`${line} L588,176 L12,176 Z`} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke="#cfb78b" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      {selected !== null && <><line x1={x(index)} x2={x(index)} y1="0" y2="176" stroke="#8c7651" strokeDasharray="3 4" /><circle cx={x(index)} cy={y(values[index])} r="4" fill="#cfb78b" stroke="#191817" strokeWidth="2" /></>}
    </svg>
    <div className="chart-date-range"><span>{new Date(prices[0].timestamp).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span><span>7-day price · {currency} · historical FX where applicable</span><span>{new Date(prices[prices.length - 1].timestamp).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span></div>
  </div>;
}
