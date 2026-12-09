"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import Logo from "./logo";
import WorkspacePage, { type WalletSummary } from "./workspace-page";
import {
  navigationFor,
  pageHref,
  pageLabel,
  pageDescriptions,
  type WorkspaceMode,
} from "@/lib/navigation";
import Icon from "./glyph";
import PriceChart from "./price-chart";
import ResearchWorkbench from "./research-workbench";
import MarketBrief from "./market-brief";
import IntelligencePanel from "./intelligence-panel";
import { useEffect, useState } from "react";
import type {
  CoinSearchResult,
  GlobalMarketOverview,
  HistoricalMarketChart,
  MarketCoin,
} from "@/lib/coingecko";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { getSupabaseConfiguration } from "@/lib/supabase/config";
import { useMonetaAuth } from "@/lib/auth/moneta-auth";
import {
  convertCurrencyAmount,
  formatCurrencyAmount,
} from "@/lib/currency-format";
import { useFxRate } from "@/lib/fx-client";

type MarketResponse = {
  data?: MarketCoin[];
  error?: string;
  asOf?: string;
};

type GlobalMarketResponse = {
  data?: GlobalMarketOverview;
  error?: string;
};

type CoinSearchResponse = {
  data?: CoinSearchResult[];
  error?: string;
};

type HistoricalMarketResponse = {
  data?: HistoricalMarketChart;
  error?: string;
};

type WorkspaceSummary = {
  id: string;
  name: string;
  type: "personal" | "business";
  base_currency: string;
};

function isWorkspaceSummary(value: unknown): value is WorkspaceSummary {
  if (typeof value !== "object" || value === null) return false;
  const workspace = value as Record<string, unknown>;
  return (
    typeof workspace.id === "string" &&
    typeof workspace.name === "string" &&
    (workspace.type === "personal" || workspace.type === "business") &&
    typeof workspace.base_currency === "string"
  );
}

function formatPrice(value: number | null, currency: string) {
  if (value === null) return "—";
  return formatCurrencyAmount(value, currency, {
    maximumFractionDigits: value < 1 ? 4 : 2,
  });
}

function formatMarketValue(value: number | null, currency: string) {
  if (value === null) return "—";
  return formatCurrencyAmount(value, currency, {
    notation: "compact",
    maximumFractionDigits: 2,
  });
}

function formatPercent(value: number | null) {
  if (value === null) return "—";
  return `${value > 0 ? "+" : ""}${value.toFixed(2)}%`;
}

function formatChartPrice(value: number, currency: string) {
  return formatCurrencyAmount(value, currency, {
    maximumSignificantDigits: 6,
  });
}

function convertMarketAmount(value: number | null, rate: string | null) {
  const converted = convertCurrencyAmount(value, rate);
  if (converted === null) return null;
  const numeric = Number(converted);
  return Number.isFinite(numeric) ? numeric : null;
}

function getChartPoints(prices: HistoricalMarketChart["prices"]) {
  if (prices.length < 2) return "";
  const values = prices.map((point) => point.value);
  const minimum = Math.min(...values);
  const range = Math.max(...values) - minimum || 1;
  return prices
    .map((point, index) => {
      const x = (index / (prices.length - 1)) * 480;
      const y = 124 - ((point.value - minimum) / range) * 112;
      return `${x},${y}`;
    })
    .join(" ");
}

export default function Dashboard({
  initialPage = "Overview",
  initialMode,
  initialAsset,
}: {
  initialPage?: string;
  initialMode?: WorkspaceMode;
  initialAsset?: string;
}) {
  const router = useRouter();
  const auth = useMonetaAuth();
  const [wallets, setWallets] = useState<WalletSummary[]>([]);
  const supabaseConfiguration = getSupabaseConfiguration();
  const activePage = initialPage;
  const [privacyMode, setPrivacyMode] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [currentWorkspace, setCurrentWorkspace] =
    useState<WorkspaceSummary | null>(null);
  const [workspaceAccess, setWorkspaceAccess] = useState<
    "checking" | "ready" | "signed-out" | "error"
  >("checking");
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [trackedWalletCount, setTrackedWalletCount] = useState<number | null>(
    null,
  );
  const [markets, setMarkets] = useState<MarketCoin[] | null>(null);
  const [marketUnavailable, setMarketUnavailable] = useState(false);
  const [marketUpdatedAt, setMarketUpdatedAt] = useState<string | null>(null);
  const [marketSearch, setMarketSearch] = useState("");
  const [globalMarket, setGlobalMarket] = useState<GlobalMarketOverview | null>(
    null,
  );
  const [globalMarketUnavailable, setGlobalMarketUnavailable] = useState(false);
  const [coinSearchResults, setCoinSearchResults] = useState<
    CoinSearchResult[]
  >([]);
  const [coinSearchLoading, setCoinSearchLoading] = useState(false);
  const [coinSearchError, setCoinSearchError] = useState<string | null>(null);
  const [selectedCoin, setSelectedCoin] = useState<CoinSearchResult | null>(
    null,
  );
  const [selectedHistory, setSelectedHistory] =
    useState<HistoricalMarketChart | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const filteredMarkets = markets?.filter((coin) => {
    const query = marketSearch.trim().toLowerCase();
    return (
      query.length === 0 ||
      coin.name.toLowerCase().includes(query) ||
      coin.symbol.toLowerCase().includes(query)
    );
  });
  const mode = currentWorkspace?.type ?? initialMode ?? "personal";
  const reportingCurrency = currentWorkspace?.base_currency ?? "USD";
  const fxRate = useFxRate(reportingCurrency);
  const currentFxRate = fxRate.status === "ready" ? fxRate.rate : null;
  const formatReportingPrice = (value: number | null) =>
    formatPrice(convertMarketAmount(value, currentFxRate), reportingCurrency);
  const formatReportingMarketValue = (value: number | null) =>
    formatMarketValue(
      convertMarketAmount(value, currentFxRate),
      reportingCurrency,
    );
  const navigation = navigationFor(mode);
  const marketPage = ["Markets", "Research", "Market intelligence"].includes(
    activePage,
  );
  const needsMarketData = marketPage || activePage === "Overview";
  function navigate(name: string, assetId?: string) {
    router.push(
      `${pageHref(mode, name)}${assetId ? `?asset=${encodeURIComponent(assetId)}` : ""}`,
    );
  }

  useEffect(() => {
    const coin = markets?.find((coin) => coin.id === initialAsset);
    if (coin)
      setSelectedCoin({
        id: coin.id,
        name: coin.name,
        symbol: coin.symbol,
        thumb: coin.image,
        marketCapRank: coin.marketCapRank,
      });
  }, [initialAsset, markets]);

  useEffect(() => {
    setCurrentWorkspace(null);
    setWallets([]);
    setTrackedWalletCount(null);
    if (
      !supabaseConfiguration.configured ||
      !auth.configured ||
      (auth.ready && !auth.authenticated)
    ) {
      setWorkspaceAccess("signed-out");
      return;
    }
    if (!auth.ready) return;

    let active = true;
    async function loadWorkspaceContext() {
      try {
        const supabase = createSupabaseBrowserClient(
          auth.getSupabaseAccessToken,
        );
        const userId = await auth.getSupabaseUserId();
        if (!userId) {
          if (active) setWorkspaceAccess("signed-out");
          return;
        }

        const { data, error: workspaceError } = await supabase
          .from("workspaces")
          .select("id, name, type, base_currency")
          .order("created_at", { ascending: true });
        if (workspaceError) throw workspaceError;
        const records: unknown = data;
        if (!Array.isArray(records) || !records.every(isWorkspaceSummary)) {
          throw new Error("Workspace response had an unexpected format.");
        }

        const savedWorkspaceId = window.localStorage.getItem(
          "moneta.active-workspace",
        );
        const selectedWorkspace =
          records.find(
            (workspace) =>
              workspace.id === savedWorkspaceId &&
              (!initialMode || workspace.type === initialMode),
          ) ??
          records.find(
            (workspace) => !initialMode || workspace.type === initialMode,
          ) ??
          null;
        if (active) {
          setCurrentWorkspace(selectedWorkspace);
          setWorkspaceAccess("ready");
        }
        if (!selectedWorkspace) {
          if (active) setTrackedWalletCount(0);
          return;
        }

        window.localStorage.setItem(
          "moneta.active-workspace",
          selectedWorkspace.id,
        );
        const { data: walletData, error: walletError } = await supabase
          .from("wallets")
          .select("id, label, address, network, status")
          .eq("workspace_id", selectedWorkspace.id)
          .order("created_at", { ascending: true });
        if (walletError) throw walletError;
        const rows = (walletData ?? []).filter(
          (row): row is WalletSummary =>
            typeof row.id === "string" &&
            typeof row.label === "string" &&
            typeof row.address === "string" &&
            typeof row.network === "string" &&
            (row.status === "active" || row.status === "archived"),
        );
        if (active) {
          setWallets(rows);
          setTrackedWalletCount(
            rows.filter((row) => row.status === "active").length,
          );
        }
      } catch (error) {
        console.error("Workspace context could not be loaded", error);
        if (active) {
          setWorkspaceAccess("error");
          setWorkspaceError(
            "Workspace details are unavailable. Check your database setup and membership.",
          );
        }
      }
    }

    void loadWorkspaceContext();
    return () => {
      active = false;
    };
  }, [
    supabaseConfiguration.configured,
    initialMode,
    auth.ready,
    auth.configured,
    auth.authenticated,
    auth.getSupabaseAccessToken,
    auth.getSupabaseUserId,
  ]);

  useEffect(() => {
    if (!needsMarketData) return;
    const controller = new AbortController();
    setMarketUnavailable(false);

    fetch("/api/markets", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Market request failed.");
        return (await response.json()) as MarketResponse;
      })
      .then((response) => {
        if (!response.data)
          throw new Error(response.error ?? "Market data unavailable.");
        setMarkets(response.data);
        setMarketUpdatedAt(response.asOf ?? null);
        const first = response.data[0];
        if (first)
          setSelectedCoin(
            (current) =>
              current ?? {
                id: first.id,
                name: first.name,
                symbol: first.symbol,
                thumb: first.image,
                marketCapRank: first.marketCapRank,
              },
          );
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        setMarketUnavailable(true);
      });

    return () => controller.abort();
  }, [refreshVersion, needsMarketData]);

  useEffect(() => {
    if (!marketPage) return;
    const controller = new AbortController();

    fetch("/api/global", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Global market request failed.");
        return (await response.json()) as GlobalMarketResponse;
      })
      .then((response) => {
        if (!response.data) {
          throw new Error(response.error ?? "Global market data unavailable.");
        }
        setGlobalMarket(response.data);
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        setGlobalMarketUnavailable(true);
      });

    return () => controller.abort();
  }, [activePage]);

  useEffect(() => {
    const query = marketSearch.trim();
    if (!marketPage || query.length < 2) {
      setCoinSearchResults([]);
      setCoinSearchLoading(false);
      setCoinSearchError(null);
      return;
    }

    const controller = new AbortController();
    let active = true;
    setCoinSearchResults([]);
    setCoinSearchError(null);
    setCoinSearchLoading(true);
    const timeout = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(query)}`, {
        signal: controller.signal,
      })
        .then(async (response) => {
          if (!response.ok) throw new Error("Coin search request failed.");
          return (await response.json()) as CoinSearchResponse;
        })
        .then((response) => {
          if (!response.data) {
            throw new Error(response.error ?? "Coin search is unavailable.");
          }
          if (active) setCoinSearchResults(response.data);
        })
        .catch((error: unknown) => {
          if (
            !active ||
            (error instanceof Error && error.name === "AbortError")
          )
            return;
          setCoinSearchError("Coin search is temporarily unavailable.");
        })
        .finally(() => {
          if (active) setCoinSearchLoading(false);
        });
    }, 300);

    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [activePage, marketSearch]);

  useEffect(() => {
    if ((!marketPage && activePage !== "Overview") || !selectedCoin) {
      setSelectedHistory(null);
      setHistoryLoading(false);
      setHistoryError(null);
      return;
    }

    const controller = new AbortController();
    let active = true;
    setSelectedHistory(null);
    setHistoryError(null);
    setHistoryLoading(true);

    fetch(
      `/api/history/${encodeURIComponent(selectedCoin.id)}?days=7&currency=${encodeURIComponent(reportingCurrency)}`,
      { signal: controller.signal },
    )
      .then(async (response) => {
        const payload = (await response.json()) as HistoricalMarketResponse;
        if (!response.ok) {
          throw new Error(payload.error ?? "Historical market request failed.");
        }
        return payload;
      })
      .then((response) => {
        if (!response.data || !Array.isArray(response.data.prices)) {
          throw new Error(
            response.error ?? "Historical market data unavailable.",
          );
        }
        if (active) setSelectedHistory(response.data);
      })
      .catch((error: unknown) => {
        if (!active || (error instanceof Error && error.name === "AbortError"))
          return;
        setHistoryError(
          error instanceof Error
            ? error.message
            : "Historical prices are temporarily unavailable.",
        );
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [activePage, selectedCoin, refreshVersion, reportingCurrency]);

  return (
    <main className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <aside className="sidebar">
        <Link className="brand" href="/overview" aria-label="Moneta overview">
          <Logo />
        </Link>

        <Link
          className="workspace-switcher"
          href="/workspaces"
          aria-label={
            currentWorkspace
              ? `Switch workspace. Current workspace: ${currentWorkspace.name}`
              : "Choose a workspace"
          }
        >
          <span className="workspace-avatar">
            <Icon name={mode === "business" ? "vault" : "wallet"} size={17} />
          </span>
          <span className="workspace-copy">
            <span className="workspace-label">
              {mode === "business" ? "BUSINESS" : "PERSONAL"}
            </span>
            <span className="workspace-name">
              {currentWorkspace?.name ??
                (workspaceAccess === "checking"
                  ? "Loading workspace…"
                  : workspaceAccess === "error"
                    ? "Workspace unavailable"
                    : "Choose a workspace")}
            </span>
          </span>
          <Icon name="chevron" size={16} />
        </Link>
        {workspaceError && (
          <p className="workspace-context-error" role="status">
            {workspaceError}
          </p>
        )}

        <div className="nav-label">WORKSPACE</div>
        <nav className="main-nav" aria-label="Main navigation">
          {navigation
            .filter(
              (item) =>
                !item.name.includes("settings") && item.name !== "Settings",
            )
            .map((item) => (
              <Link
                className={`nav-item${activePage === item.name ? " active" : ""}`}
                key={item.slug}
                href={pageHref(mode, item.name)}
                title={item.name}
                aria-current={activePage === item.name ? "page" : undefined}
              >
                <Icon name={item.icon} size={19} />
                <span>{pageLabel(item.name)}</span>
              </Link>
            ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <span className="note-icon">
              <Icon name="shield" size={16} />
            </span>
            <p>
              Your money stays yours.
              <br />
              <span>We only read public data.</span>
            </p>
          </div>
          <Link
            className={`nav-item settings-item${activePage === "Settings" || activePage === "Organisation settings" ? " active" : ""}`}
            title={mode === "business" ? "Organisation settings" : "Settings"}
            aria-current={
              activePage === "Settings" ||
              activePage === "Organisation settings"
                ? "page"
                : undefined
            }
            href={pageHref(
              mode,
              mode === "business" ? "Organisation settings" : "Settings",
            )}
          >
            <Icon name="sliders" size={19} />
            <span>
              {mode === "business" ? "Organisation settings" : "Settings"}
            </span>
          </Link>
          <Link
            className="profile-row profile-link"
            href={workspaceAccess === "ready" ? "/account" : "/auth"}
          >
            <span className="profile-avatar">
              <Icon name="users" size={17} />
            </span>
            <span className="profile-copy">
              <strong>
                {workspaceAccess === "ready"
                  ? "Account settings"
                  : "Sign in to Moneta"}
              </strong>
              <small>
                {workspaceAccess === "ready"
                  ? "Manage your Moneta account"
                  : "Your wallets, in one place"}
              </small>
            </span>
            <Icon name="arrow" size={15} />
          </Link>
        </div>
      </aside>

      <section className="main-column">
        <header className="topbar">
          <div className="breadcrumb">
            <span>
              {currentWorkspace?.name ??
                (mode === "business" ? "Business" : "Personal")}
            </span>
            <span className="crumb-slash">/</span>
            <strong>{pageLabel(activePage)}</strong>
          </div>
          <div className="topbar-actions">
            {needsMarketData && (
              <span className="market-status">
                <span
                  className={`status-dot${markets ? "" : marketUnavailable ? " status-error" : " status-pending"}`}
                />
                {markets
                  ? "Prices connected"
                  : marketUnavailable
                    ? "Prices unavailable"
                    : "Connecting prices"}
              </span>
            )}
            <Link
              className="topbar-account"
              href={workspaceAccess === "ready" ? "/account" : "/auth"}
            >
              {workspaceAccess === "ready" ? "My account" : "Sign in"}
              <Icon name="arrow" size={15} />
            </Link>
            <button
              className="help-button"
              type="button"
              aria-expanded={helpOpen}
              onClick={() => setHelpOpen(!helpOpen)}
            >
              Quick guide <Icon name="chevron" size={14} />
            </button>
          </div>
        </header>

        <div className="page-content" id="main-content" tabIndex={-1}>
          {helpOpen && (
            <aside className="quick-guide" aria-label="Getting started">
              <div>
                <strong>Getting started</strong>
                <p>
                  Create a workspace and paste a public wallet address. Then
                  open the wallet to see its balances and recent activity. You
                  never need to share a password or seed phrase.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                aria-label="Close quick guide"
              >
                ×
              </button>
            </aside>
          )}
          <div className="welcome-row">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-line" />{" "}
                {mode === "business"
                  ? "BUSINESS WORKSPACE"
                  : "PERSONAL WORKSPACE"}
              </div>
              <h1>
                {activePage === "Overview" ? (
                  <>
                    Overview<span className="heading-dot">.</span>
                  </>
                ) : marketPage ? (
                  <>
                    {pageLabel(activePage)}
                    <span className="heading-dot">.</span>
                  </>
                ) : (
                  pageLabel(activePage)
                )}
              </h1>
              <p className="welcome-subtitle">
                {mode === "business" && activePage === "Overview"
                  ? "Your treasury, company wallets, and the latest market prices."
                  : pageDescriptions[activePage]}
              </p>
            </div>
            {[
              "Overview",
              "My wallets",
              "Wallet directory",
              "Portfolio",
              "Treasury",
            ].includes(activePage) && (
              <Link className="primary-button" href="/workspaces">
                <Icon name="plus" size={17} /> Add a wallet
              </Link>
            )}
          </div>

          {activePage === "Research" ? (
            <ResearchWorkbench />
          ) : marketPage ? (
            <section
              className="market-explorer"
              aria-label="Cryptocurrency markets"
            >
              <MarketBrief />
              <div className="product-next"><span>Need to check another asset or data source?</span><Link href={`/${mode}/research`}>Open research tools →</Link></div>
              <details className="money-details"><summary>Wider market prices and charts</summary>
              {reportingCurrency !== "USD" && fxRate.status === "error" && (
                <p className="market-context-unavailable" role="status">
                  Local-currency values are unavailable: {fxRate.error}
                </p>
              )}
              {reportingCurrency !== "USD" && fxRate.status === "loading" && (
                <p className="market-context-unavailable" role="status">
                  Loading the {reportingCurrency} exchange rate…
                </p>
              )}
              {globalMarket && (
                <div
                  className="global-market-summary"
                  aria-label="Global market overview"
                >
                  <div>
                    <span>Global market cap</span>
                    <strong>
                      {formatReportingMarketValue(
                        globalMarket.totalMarketCapUsd,
                      )}
                    </strong>
                  </div>
                  <div>
                    <span>24h volume</span>
                    <strong>
                      {formatReportingMarketValue(globalMarket.totalVolumeUsd)}
                    </strong>
                  </div>
                  <div>
                    <span>Bitcoin dominance</span>
                    <strong>
                      {formatPercent(globalMarket.bitcoinDominance)}
                    </strong>
                  </div>
                  <div>
                    <span>Market cap change · 24h (USD)</span>
                    <strong
                      className={
                        globalMarket.marketCapChangePercentage24hUsd !== null &&
                        globalMarket.marketCapChangePercentage24hUsd < 0
                          ? "negative"
                          : "positive"
                      }
                    >
                      {formatPercent(
                        globalMarket.marketCapChangePercentage24hUsd,
                      )}
                    </strong>
                  </div>
                  <p>
                    {globalMarket.activeCryptocurrencies.toLocaleString(
                      "en-US",
                    )}{" "}
                    active assets across{" "}
                    {globalMarket.markets.toLocaleString("en-US")} markets ·
                    CoinGecko
                  </p>
                </div>
              )}
              {globalMarketUnavailable && (
                <p className="market-context-unavailable" role="status">
                  Global market context is temporarily unavailable.
                </p>
              )}
              {marketSearch.trim().length >= 2 && (
                <div className="coin-search-results" aria-live="polite">
                  <div className="coin-search-heading">
                    <strong>CoinGecko search</strong>
                    <span>
                      {coinSearchLoading
                        ? "Searching…"
                        : (coinSearchError ??
                          `${coinSearchResults.length} results`)}
                    </span>
                  </div>
                  {!coinSearchLoading &&
                    !coinSearchError &&
                    (coinSearchResults.length > 0 ? (
                      <ul>
                        {coinSearchResults.map((coin) => (
                          <li key={coin.id}>
                            <span className="coin-search-asset">
                              <img alt="" src={coin.thumb} />
                              <span>
                                <strong>{coin.name}</strong>
                                <small>
                                  {coin.symbol} · {coin.id}
                                </small>
                              </span>
                            </span>
                            <span className="coin-search-actions">
                              <span className="coin-search-rank">
                                {coin.marketCapRank === null
                                  ? "Unranked"
                                  : `Rank #${coin.marketCapRank}`}
                              </span>
                              <button
                                aria-label={`View seven-day price history for ${coin.name}`}
                                className="coin-history-button"
                                onClick={() => setSelectedCoin(coin)}
                                type="button"
                              >
                                History
                              </button>
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="coin-search-empty">
                        No CoinGecko assets found.
                      </p>
                    ))}
                </div>
              )}
              {selectedCoin && (
                <section
                  className="selected-asset-history"
                  aria-label={`${selectedCoin.name} seven-day history`}
                >
                  <div className="selected-asset-heading">
                    <div>
                      <strong>
                        {selectedCoin.name} <span>{selectedCoin.symbol}</span>
                      </strong>
                      <small>
                        Seven-day market price · {reportingCurrency} ·{" "}
                        {reportingCurrency === "USD"
                          ? "CoinGecko"
                          : "CoinGecko + Frankfurter"}
                      </small>
                    </div>
                    {historyLoading && <span>Loading…</span>}
                    {historyError && (
                      <span className="history-error" role="status">
                        {historyError}
                      </span>
                    )}
                    {selectedHistory && selectedHistory.prices.length > 0 && (
                      <div className="selected-asset-price">
                        <strong>
                          {formatChartPrice(
                            selectedHistory.prices[
                              selectedHistory.prices.length - 1
                            ].value,
                            reportingCurrency,
                          )}
                        </strong>
                        {selectedHistory.prices.length > 1 && (
                          <span
                            className={
                              selectedHistory.prices[
                                selectedHistory.prices.length - 1
                              ].value >= selectedHistory.prices[0].value
                                ? "positive"
                                : "negative"
                            }
                          >
                            {formatPercent(
                              selectedHistory.prices[0].value === 0
                                ? null
                                : ((selectedHistory.prices[
                                    selectedHistory.prices.length - 1
                                  ].value -
                                    selectedHistory.prices[0].value) /
                                    selectedHistory.prices[0].value) *
                                    100,
                            )}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  {selectedHistory && selectedHistory.prices.length > 1 && (
                    <svg
                      className="asset-history-chart"
                      viewBox="0 0 480 136"
                      role="img"
                      aria-label={`${selectedCoin.name} seven-day price chart`}
                    >
                      <polyline
                        fill="none"
                        points={getChartPoints(selectedHistory.prices)}
                        stroke="#c7ab76"
                        strokeWidth="2"
                        vectorEffect="non-scaling-stroke"
                      />
                    </svg>
                  )}
                  {selectedHistory && selectedHistory.prices.length === 0 && (
                    <p className="coin-search-empty">
                      No historical prices were returned for this asset.
                    </p>
                  )}
                </section>
              )}
              <div className="market-explorer-heading">
                <div>
                  <h2>Cryptoasset market</h2>
                  <p>
                    Ranked by market capitalisation · values shown in{" "}
                    {reportingCurrency}
                  </p>
                </div>
                <label className="market-search">
                  <Icon name="search" size={16} />
                  <input
                    type="search"
                    value={marketSearch}
                    maxLength={80}
                    onChange={(event) => setMarketSearch(event.target.value)}
                    placeholder="Search assets"
                    aria-label="Search assets"
                  />
                </label>
              </div>
              <div className="market-table-scroll">
                <table className="market-table">
                  <thead>
                    <tr>
                      <th scope="col">#</th>
                      <th scope="col">Asset</th>
                      <th scope="col">Price</th>
                      <th scope="col">24h</th>
                      <th scope="col">Market cap</th>
                      <th scope="col">24h volume</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMarkets?.map((coin) => (
                      <tr key={coin.id}>
                        <td>{coin.marketCapRank ?? "—"}</td>
                        <td>
                          <span className="market-asset">
                            <img
                              src={coin.image}
                              alt=""
                              width={28}
                              height={28}
                            />
                            <span>
                              <strong>{coin.name}</strong>
                              <small>{coin.symbol}</small>
                            </span>
                          </span>
                        </td>
                        <td>{formatReportingPrice(coin.priceUsd)}</td>
                        <td
                          className={
                            coin.change24h === null
                              ? ""
                              : coin.change24h >= 0
                                ? "positive"
                                : "negative"
                          }
                        >
                          {coin.change24h === null
                            ? "—"
                            : `${coin.change24h >= 0 ? "+" : ""}${coin.change24h.toFixed(2)}% USD`}
                        </td>
                        <td>{formatReportingMarketValue(coin.marketCapUsd)}</td>
                        <td>{formatReportingMarketValue(coin.volume24hUsd)}</td>
                      </tr>
                    ))}
                    {filteredMarkets?.length === 0 && (
                      <tr>
                        <td className="market-table-empty" colSpan={6}>
                          No assets match “{marketSearch}”.
                        </td>
                      </tr>
                    )}
                    {!markets && (
                      <tr>
                        <td className="market-table-empty" colSpan={6}>
                          {marketUnavailable
                            ? "Market data is temporarily unavailable."
                            : "Fetching live market data…"}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <div className="market-explorer-foot">
                <span>
                  {reportingCurrency === "USD"
                    ? "Market data from CoinGecko, denominated in USD."
                    : fxRate.status === "ready"
                      ? `CoinGecko USD market data converted at Frankfurter’s ${fxRate.date} rate.`
                      : "Local-currency conversion is unavailable until an exchange rate is available."}
                </span>
                <span>
                  {marketUpdatedAt
                    ? `Updated ${new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" }).format(new Date(marketUpdatedAt))}`
                    : "Waiting for data"}
                </span>
              </div>
              </details>
            </section>
          ) : activePage === "Overview" ? (
            <>
              {reportingCurrency !== "USD" && fxRate.status !== "ready" && (
                <p className="market-context-unavailable" role="status">
                  {fxRate.status === "loading"
                    ? `Loading the ${reportingCurrency} exchange rate…`
                    : `Local-currency values are unavailable: ${fxRate.error}`}
                </p>
              )}
              <div className="overview-tabs">
                <span className="overview-tab active">Overview</span>
                <button type="button" onClick={() => navigate("Markets")}>
                  Market watch <Icon name="external" size={14} />
                </button>
                <span className="overview-tab-note">
                  <Icon name="shield" size={14} /> Read-only. Always.
                </span>
              </div>
              {!currentWorkspace && <section className="market-snapshot" aria-label="Market snapshot">
                {markets ? (
                  markets.slice(0, 3).map((coin) => (
                    <button
                      type="button"
                      key={coin.id}
                      onClick={() => {
                        setSelectedCoin({
                          id: coin.id,
                          name: coin.name,
                          symbol: coin.symbol,
                          thumb: coin.image,
                          marketCapRank: coin.marketCapRank,
                        });
                        navigate("Markets", coin.id);
                      }}
                    >
                      <span className="snapshot-asset">
                        <img src={coin.image} alt="" width={30} height={30} />
                        <span>
                          <strong>{coin.name}</strong>
                          <small>
                            {coin.symbol} / {reportingCurrency}
                          </small>
                        </span>
                      </span>
                      <span className="snapshot-price">
                        {formatReportingPrice(coin.priceUsd)}
                        <small
                          className={
                            coin.change24h !== null && coin.change24h < 0
                              ? "negative"
                              : "positive"
                          }
                        >
                          {formatPercent(coin.change24h)} <span>24h · USD</span>
                        </small>
                      </span>
                      <Icon name="external" size={14} />
                    </button>
                  ))
                ) : (
                  <div className="snapshot-status">
                    <span
                      className={
                        marketUnavailable
                          ? "status-dot status-error"
                          : "loading-dot"
                      }
                    />
                    {marketUnavailable
                      ? "Market connection unavailable. Your workspace is still accessible."
                      : "Connecting to market data…"}
                  </div>
                )}
              </section>}
              {currentWorkspace ? (
                <>
                  <IntelligencePanel workspaceId={currentWorkspace.id} mode={mode} />
                </>
              ) : (
                <div className="summary-grid">
                  <section
                    className={`net-worth-card${privacyMode ? " values-hidden" : ""}`}
                    aria-label="Portfolio overview"
                  >
                    <div className="card-heading">
                      <span className="label-uppercase">WALLET BALANCES</span>
                      <button
                        className="privacy-button"
                        type="button"
                        aria-pressed={privacyMode}
                        onClick={() => setPrivacyMode(!privacyMode)}
                      >
                        {privacyMode ? "Show values" : "Hide values"}
                        <Icon name="shield" size={14} />
                      </button>
                    </div>
                    <div className="value-placeholder">
                      <span className="value-dash">
                        {privacyMode ? "••••••" : "—"}
                      </span>
                      <span className="value-currency">
                        {reportingCurrency}
                      </span>
                    </div>
                    <div className="value-caption">
                      {privacyMode
                        ? "Your values are hidden on this screen."
                        : trackedWalletCount
                          ? "Open a wallet to load its current balances."
                          : "Add a wallet to see your balances."}
                    </div>
                    <div className="portfolio-start">
                      <div
                        className="portfolio-illustration"
                        aria-hidden="true"
                      >
                        <div className="wallet-illustration">
                          <Icon name="wallet" size={42} />
                        </div>
                        <span className="illustration-plus">+</span>
                        <span className="illustration-line" />
                      </div>
                      <div>
                        <h2>Add your first wallet</h2>
                        <p>
                          Paste a public wallet address. We’ll help you see what
                          you own and where your money goes.
                        </p>
                        <Link className="portfolio-link" href="/workspaces">
                          {trackedWalletCount
                            ? "Open your wallets"
                            : "Add a wallet"}{" "}
                          <Icon name="arrow" size={16} />
                        </Link>
                      </div>
                    </div>
                    <div className="portfolio-foot">
                      <span>
                        <span className="status-dot" /> Your funds stay in your
                        wallet
                      </span>
                      <span>No seed phrase needed.</span>
                    </div>
                  </section>
                  <section
                    className="quick-stats"
                    aria-label="Workspace summary"
                  >
                    <div className="quick-stats-head">
                      <span className="label-uppercase">AT A GLANCE</span>
                      <Icon name="grid" size={16} />
                    </div>
                    <div className="stat-row">
                      <span className="stat-icon mint">
                        <Icon name="wallet" size={19} />
                      </span>
                      <span className="stat-copy">
                        <strong>Wallets added</strong>
                        <small>Connected public addresses</small>
                      </span>
                      <span className="stat-value">
                        {privacyMode ? "••" : (trackedWalletCount ?? "—")}
                      </span>
                    </div>
                    <div className="stat-row">
                      <span className="stat-icon lavender">
                        <Icon name="globe" size={19} />
                      </span>
                      <span className="stat-copy">
                        <strong>Assets in the market</strong>
                        <small>Top assets by market cap</small>
                      </span>
                      <span className="stat-value">
                        {markets?.length ?? "—"}
                      </span>
                    </div>
                    <div className="stat-row">
                      <span className="stat-icon peach">
                        <Icon name="shield" size={19} />
                      </span>
                      <span className="stat-copy">
                        <strong>Wallet access</strong>
                        <small>Your assets stay in your wallet</small>
                      </span>
                      <span className="access-badge">Read-only</span>
                    </div>
                    <Link className="connect-link" href="/workspaces">
                      Manage your workspace <Icon name="arrow" size={15} />
                    </Link>
                  </section>
                </div>
              )}

              {!currentWorkspace && <div className="lower-grid">
                <section className="activity-card">
                  <div className="section-heading">
                    <div>
                      <h2>Price action</h2>
                      <p>
                        {selectedCoin
                          ? `${selectedCoin.name} · Past 7 days`
                          : "See how prices changed this week"}
                      </p>
                    </div>
                    <span className="chart-range-badge">7D</span>
                  </div>
                  {markets && (
                    <div className="chart-asset-tabs">
                      {markets.slice(0, 3).map((coin) => (
                        <button
                          type="button"
                          key={coin.id}
                          aria-pressed={selectedCoin?.id === coin.id}
                          onClick={() =>
                            setSelectedCoin({
                              id: coin.id,
                              name: coin.name,
                              symbol: coin.symbol,
                              thumb: coin.image,
                              marketCapRank: coin.marketCapRank,
                            })
                          }
                        >
                          {coin.symbol}
                        </button>
                      ))}
                    </div>
                  )}
                  {selectedHistory && selectedCoin ? (
                    <PriceChart
                      prices={selectedHistory.prices}
                      name={selectedCoin.name}
                      currency={reportingCurrency}
                    />
                  ) : (
                    <div className="empty-activity">
                      <span className="empty-orbit">
                        <Icon name="chart" size={22} />
                      </span>
                      <strong>
                        {historyLoading || (!marketUnavailable && !historyError)
                          ? "Loading prices"
                          : "Prices couldn’t load"}
                      </strong>
                      <p>
                        {historyError ||
                          (marketUnavailable
                            ? "Live prices are temporarily unavailable. Try connecting again."
                            : "Loading seven-day market prices…")}
                      </p>
                      {(historyError || marketUnavailable) && (
                        <button
                          type="button"
                          onClick={() => setRefreshVersion((v) => v + 1)}
                        >
                          Retry connection <Icon name="arrow" size={14} />
                        </button>
                      )}
                    </div>
                  )}
                </section>

                <section className="market-card">
                  <div className="section-heading market-heading">
                    <div>
                      <div className="market-title">
                        <h2>Market prices</h2>
                        {markets && (
                          <span className="live-tag">
                            <span /> LIVE
                          </span>
                        )}
                      </div>
                      <p>Top assets by market cap</p>
                    </div>
                    <button
                      className="text-button"
                      type="button"
                      onClick={() => navigate("Markets")}
                    >
                      Markets <Icon name="arrow" size={14} />
                    </button>
                  </div>
                  <div className="coin-list">
                    {markets?.slice(0, 5).map((coin, index) => (
                      <button
                        type="button"
                        className="coin-row"
                        key={coin.id}
                        onClick={() => {
                          setSelectedCoin({
                            id: coin.id,
                            name: coin.name,
                            symbol: coin.symbol,
                            thumb: coin.image,
                            marketCapRank: coin.marketCapRank,
                          });
                          navigate("Markets", coin.id);
                        }}
                        aria-label={`Explore ${coin.name} price history`}
                      >
                        <span className="coin-rank">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <img
                          className="coin-image"
                          src={coin.image}
                          alt=""
                          width={28}
                          height={28}
                        />
                        <span className="coin-copy">
                          <strong>{coin.name}</strong>
                          <small>{coin.symbol}</small>
                        </span>
                        <span className="coin-price">
                          {formatReportingPrice(coin.priceUsd)}
                        </span>
                        <span
                          className={`coin-change${coin.change24h === null ? "" : coin.change24h >= 0 ? " positive" : " negative"}`}
                        >
                          {coin.change24h === null
                            ? "—"
                            : `${coin.change24h >= 0 ? "+" : ""}${coin.change24h.toFixed(2)}%`}
                        </span>
                      </button>
                    ))}
                    {!markets && (
                      <div className="market-empty">
                        {marketUnavailable ? (
                          "Market data is temporarily unavailable."
                        ) : (
                          <>
                            <span className="loading-dot" /> Fetching live
                            market data
                          </>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="market-foot">
                    <span>Market data by CoinGecko</span>
                    <span className="freshness">
                      <span
                        className={`status-dot${markets ? "" : marketUnavailable ? " status-error" : " status-pending"}`}
                      />{" "}
                      {marketUpdatedAt
                        ? `As of ${new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" }).format(new Date(marketUpdatedAt))}`
                        : marketUnavailable
                          ? "Unavailable"
                          : "Waiting for data"}
                    </span>
                  </div>
                </section>
              </div>}
            </>
          ) : (
            <WorkspacePage
              page={activePage}
              mode={mode}
              wallets={wallets}
              workspace={currentWorkspace}
              loading={workspaceAccess === "checking"}
              signedOut={workspaceAccess === "signed-out"}
              error={workspaceError}
            />
          )}

          <footer className="page-footer">
            <span>MONETA</span>
            <span>
              Market prices from CoinGecko · reporting values in{" "}
              {reportingCurrency} where available.
            </span>
          </footer>
        </div>
      </section>
    </main>
  );
}
