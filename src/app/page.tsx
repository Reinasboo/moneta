"use client";

import { useEffect, useState } from "react";

type MarketCoin = {
  id: string;
  name: string;
  symbol: string;
  image: string;
  priceUsd: number;
  change24h: number | null;
  marketCapRank: number | null;
};

type MarketResponse = {
  data?: MarketCoin[];
  error?: string;
  asOf?: string;
};

const navigation = [
  { name: "Overview", icon: "grid" },
  { name: "My wallets", icon: "wallet" },
  { name: "Activity", icon: "activity" },
  { name: "Portfolio", icon: "chart" },
  { name: "Markets", icon: "globe" },
  { name: "Research", icon: "search" },
  { name: "Ask Moneta", icon: "sparkle" },
  { name: "Reports", icon: "file" },
];

function Icon({
  name,
  size = 18,
}: {
  name: string;
  size?: number;
}) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.65,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  const paths: Record<string, React.ReactNode> = {
    grid: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></>,
    wallet: <><path d="M4.5 6.5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2h12" /><path d="M16 13h4.5" /><circle cx="16" cy="13" r=".7" fill="currentColor" /></>,
    activity: <><path d="M3 12h4l3-7 4 14 3-7h4" /></>,
    chart: <><path d="M4 19V5" /><path d="M4 19h17" /><path d="m7 15 4-4 3 2 6-7" /></>,
    globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></>,
    sparkle: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" /><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" /></>,
    file: <><path d="M6 3.5h8l4.5 4.5v12a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4.5 20V5A1.5 1.5 0 0 1 6 3.5Z" /><path d="M14 4v5h5M8 14h8M8 17.5h6" /></>,
    chevron: <path d="m7 10 5 5 5-5" />,
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    bell: <><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
    sliders: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    external: <><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5" /></>,
    shield: <><path d="M12 3 20 6v5c0 5-3.4 8.5-8 10-4.6-1.5-8-5-8-10V6l8-3Z" /><path d="m9 12 2 2 4-4" /></>,
  };

  return <svg {...common}>{paths[name] ?? paths.grid}</svg>;
}

function formatPrice(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value < 1 ? 4 : 2,
  }).format(value);
}

export default function Home() {
  const [activePage, setActivePage] = useState("Overview");
  const [markets, setMarkets] = useState<MarketCoin[] | null>(null);
  const [marketUnavailable, setMarketUnavailable] = useState(false);
  const [marketUpdatedAt, setMarketUpdatedAt] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    fetch("/api/markets", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Market request failed.");
        return (await response.json()) as MarketResponse;
      })
      .then((response) => {
        if (!response.data) throw new Error(response.error ?? "Market data unavailable.");
        setMarkets(response.data);
        setMarketUpdatedAt(response.asOf ?? null);
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        setMarketUnavailable(true);
      });

    return () => controller.abort();
  }, []);

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="Moneta home" onClick={(event) => event.preventDefault()}>
          <span className="brand-mark">m</span>
          <span className="brand-word">moneta<span className="brand-period">.</span></span>
        </a>

        <button className="workspace-switcher" type="button" aria-label="Current workspace: Personal">
          <span className="workspace-avatar">P</span>
          <span className="workspace-copy">
            <span className="workspace-label">WORKSPACE</span>
            <span className="workspace-name">Personal</span>
          </span>
          <Icon name="chevron" size={16} />
        </button>

        <div className="nav-label">YOUR FINANCES</div>
        <nav className="main-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <button
              className={`nav-item${activePage === item.name ? " active" : ""}`}
              key={item.name}
              onClick={() => setActivePage(item.name)}
              type="button"
              aria-current={activePage === item.name ? "page" : undefined}
            >
              <Icon name={item.icon} size={17} />
              <span>{item.name}</span>
              {item.name === "Ask Moneta" && <span className="nav-new">NEW</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <span className="note-icon"><Icon name="shield" size={16} /></span>
            <p>Your keys stay yours.<br /><span>Read-only by design.</span></p>
          </div>
          <button className="nav-item settings-item" type="button" onClick={() => setActivePage("Settings")}>
            <Icon name="sliders" size={17} /><span>Settings</span>
          </button>
          <div className="profile-row">
            <span className="profile-avatar">M</span>
            <span className="profile-copy"><strong>Your account</strong><small>Personal workspace</small></span>
            <span className="profile-menu">···</span>
          </div>
        </div>
      </aside>

      <section className="main-column">
        <header className="topbar">
          <div className="breadcrumb"><span>Personal</span><span className="crumb-slash">/</span><strong>{activePage}</strong></div>
          <div className="topbar-actions">
            <span className="market-status">
              <span className={`status-dot${markets ? "" : marketUnavailable ? " status-error" : " status-pending"}`} />
              {markets ? "MARKET DATA CONNECTED" : marketUnavailable ? "MARKET DATA UNAVAILABLE" : "CONNECTING TO MARKETS"}
            </span>
            <button className="icon-button" aria-label="Notifications" type="button"><Icon name="bell" size={18} /><i /></button>
            <button className="help-button" type="button">Help center <Icon name="external" size={14} /></button>
          </div>
        </header>

        <div className="page-content">
          <div className="welcome-row">
            <div>
              <div className="eyebrow"><span className="eyebrow-line" /> YOUR FINANCIAL BRIEFING</div>
              <h1>{activePage === "Overview" ? <>A clearer view of<br /><em>your digital wealth.</em></> : activePage}</h1>
              <p className="welcome-subtitle">
                {activePage === "Overview"
                  ? "Your onchain life, brought into focus."
                  : `Your ${activePage.toLowerCase()} intelligence, all in one place.`}
              </p>
            </div>
            <button className="primary-button" type="button" onClick={() => setActivePage("My wallets")}>
              <Icon name="plus" size={17} /> Add a wallet
            </button>
          </div>

          <div className="summary-grid">
            <section className="net-worth-card">
              <div className="card-heading">
                <div>
                  <span className="label-uppercase">TOTAL TRACKED VALUE</span>
                  <button className="info-button" title="Available after you add a wallet" aria-label="Value calculation information">i</button>
                </div>
                <span className="period-chip"><Icon name="clock" size={13} /> Live overview</span>
              </div>
              <div className="value-placeholder"><span className="value-dash">—</span><span className="value-currency">USD</span></div>
              <div className="value-caption">Connect a wallet to see your position</div>
              <div className="chart-empty">
                <div className="chart-gridline line-one" /><div className="chart-gridline line-two" /><div className="chart-gridline line-three" />
                <svg className="empty-chart-svg" viewBox="0 0 680 88" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M0 65 C60 65 70 65 120 65 S205 65 245 65 S340 65 390 65 S480 65 520 65 S610 65 680 65" />
                </svg>
                <div className="chart-callout"><span className="callout-icon"><Icon name="wallet" size={15} /></span><span>Your history starts here</span></div>
              </div>
              <div className="chart-periods"><span className="selected">1W</span><span>1M</span><span>3M</span><span>1Y</span><span>ALL</span><button type="button">USD <Icon name="chevron" size={13} /></button></div>
            </section>

            <section className="quick-stats">
              <div className="quick-stats-head"><span className="label-uppercase">AT A GLANCE</span><button className="subtle-icon-button" aria-label="More overview options" type="button">···</button></div>
              <div className="stat-row">
                <span className="stat-icon mint"><Icon name="wallet" size={17} /></span>
                <span className="stat-copy"><strong>Wallets tracked</strong><small>Your connected addresses</small></span>
                <span className="stat-value">0 <span className="stat-unit">wallets</span></span>
              </div>
              <div className="stat-row">
                <span className="stat-icon lavender"><Icon name="activity" size={17} /></span>
                <span className="stat-copy"><strong>Recent activity</strong><small>Across all your wallets</small></span>
                <span className="stat-value">—</span>
              </div>
              <div className="stat-row">
                <span className="stat-icon peach"><Icon name="chart" size={17} /></span>
                <span className="stat-copy"><strong>Portfolio change</strong><small>Over the past 24 hours</small></span>
                <span className="stat-value">—</span>
              </div>
              <button className="connect-link" type="button" onClick={() => setActivePage("My wallets")}>Get started with a wallet <Icon name="arrow" size={15} /></button>
            </section>
          </div>

          <div className="lower-grid">
            <section className="activity-card">
              <div className="section-heading">
                <div><h2>Recent activity</h2><p>Your latest onchain movements</p></div>
                <button className="text-button" type="button" onClick={() => setActivePage("Activity")}>View all <Icon name="arrow" size={14} /></button>
              </div>
              <div className="empty-activity">
                <span className="empty-orbit"><Icon name="activity" size={20} /></span>
                <strong>Nothing moving just yet</strong>
                <p>Add a wallet and your activity will find its way here.</p>
                <button type="button" onClick={() => setActivePage("My wallets")}>Explore wallet tracking <Icon name="arrow" size={14} /></button>
              </div>
            </section>

            <section className="market-card">
              <div className="section-heading market-heading">
                <div><div className="market-title"><h2>Market pulse</h2>{markets && <span className="live-tag"><span /> LIVE</span>}</div><p>Top assets by market cap</p></div>
                <button className="text-button" type="button" onClick={() => setActivePage("Markets")}>Markets <Icon name="arrow" size={14} /></button>
              </div>
              <div className="coin-list">
                {markets?.map((coin, index) => (
                  <div className="coin-row" key={coin.id}>
                    <span className="coin-rank">{String(index + 1).padStart(2, "0")}</span>
                    <img className="coin-image" src={coin.image} alt="" width={28} height={28} />
                    <span className="coin-copy"><strong>{coin.name}</strong><small>{coin.symbol}</small></span>
                    <span className="coin-price">{formatPrice(coin.priceUsd)}</span>
                    <span className={`coin-change${coin.change24h === null ? "" : coin.change24h >= 0 ? " positive" : " negative"}`}>
                      {coin.change24h === null ? "—" : `${coin.change24h >= 0 ? "+" : ""}${coin.change24h.toFixed(2)}%`}
                    </span>
                  </div>
                ))}
                {!markets && (
                  <div className="market-empty">
                    {marketUnavailable ? "Market data is temporarily unavailable." : <><span className="loading-dot" /> Fetching live market data</>}
                  </div>
                )}
              </div>
              <div className="market-foot"><span>Market data by CoinGecko</span><span className="freshness"><span className={`status-dot${markets ? "" : marketUnavailable ? " status-error" : " status-pending"}`} /> {marketUpdatedAt ? `As of ${new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" }).format(new Date(marketUpdatedAt))}` : marketUnavailable ? "Unavailable" : "Waiting for data"}</span></div>
            </section>
          </div>

          <footer className="page-footer"><span>MONETA FINANCIAL INTELLIGENCE</span><span>Numbers you can trust. Evidence you can inspect.</span></footer>
        </div>
      </section>
    </main>
  );
}
