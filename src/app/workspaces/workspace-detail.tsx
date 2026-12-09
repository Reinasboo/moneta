"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { fetchWithMonetaAuth } from "@/lib/auth/authorized-fetch";
import { useMonetaAuth } from "@/lib/auth/moneta-auth";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { getSupabaseConfiguration } from "@/lib/supabase/config";
import { isSolanaPublicKey } from "@/lib/solana";
import {
  convertCurrencyAmount,
  formatCurrencyAmount,
} from "@/lib/currency-format";
import { assertSupportedCurrency, useFxRate } from "@/lib/fx-client";
import CurrencyPicker from "../components/currency-picker";
import IntelligencePanel from "../components/intelligence-panel";
import type {
  WalletBalanceSnapshot,
  WalletTrade,
  WalletTransfer,
} from "@/lib/coingecko-wallet";

type Workspace = {
  id: string;
  name: string;
  type: "personal" | "business";
  base_currency: string;
};

type Wallet = {
  id: string;
  network: string;
  address: string;
  label: string;
  purpose: string | null;
  status: "active" | "archived";
};

type Organization = {
  legal_name: string;
  business_type: string | null;
};

type WalletActivity =
  | { view: "trades"; items: WalletTrade[]; nextCursor: string | null }
  | { view: "transfers"; items: WalletTransfer[]; nextCursor: string | null };

type ProviderPnlSummary = {
  walletAddress: string;
  methodology: "provider_reported";
  totalRealizedPnlUsd: string | null;
  totalUnrealizedPnlUsd: string | null;
  totalTokens: number;
  source: "coingecko";
  observedAt: string;
};

type WorkspaceRole =
  "owner" | "admin" | "finance_manager" | "analyst" | "reviewer" | "reader";

function isWorkspace(value: unknown): value is Workspace {
  if (typeof value !== "object" || value === null) return false;
  const workspace = value as Record<string, unknown>;
  return (
    typeof workspace.id === "string" &&
    typeof workspace.name === "string" &&
    (workspace.type === "personal" || workspace.type === "business") &&
    typeof workspace.base_currency === "string"
  );
}

function isWallet(value: unknown): value is Wallet {
  if (typeof value !== "object" || value === null) return false;
  const wallet = value as Record<string, unknown>;
  return (
    typeof wallet.id === "string" &&
    typeof wallet.network === "string" &&
    typeof wallet.address === "string" &&
    typeof wallet.label === "string" &&
    (typeof wallet.purpose === "string" || wallet.purpose === null) &&
    (wallet.status === "active" || wallet.status === "archived")
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

function isNullableNumber(value: unknown): value is number | null {
  return (
    value === null || (typeof value === "number" && Number.isFinite(value))
  );
}

function isWalletBalance(
  value: unknown,
): value is WalletBalanceSnapshot["balances"][number] {
  if (!isRecord(value)) return false;
  return (
    value.network === "solana" &&
    typeof value.tokenAddress === "string" &&
    typeof value.tokenType === "string" &&
    isNullableString(value.name) &&
    isNullableString(value.symbol) &&
    (value.decimals === null ||
      (typeof value.decimals === "number" &&
        Number.isSafeInteger(value.decimals) &&
        value.decimals >= 0)) &&
    isNullableString(value.coinGeckoCoinId) &&
    typeof value.rawBalance === "string" &&
    isNullableString(value.balance) &&
    isNullableString(value.priceUsd) &&
    isNullableString(value.valueUsd) &&
    isNullableNumber(value.priceChange24hPercent) &&
    isNullableString(value.totalReserveUsd)
  );
}

function isWalletBalanceSnapshot(
  value: unknown,
): value is WalletBalanceSnapshot {
  if (!isRecord(value)) return false;
  return (
    typeof value.walletAddress === "string" &&
    (typeof value.totalValueUsd === "string" || value.totalValueUsd === null) &&
    Number.isSafeInteger(value.totalHoldings) &&
    Number(value.totalHoldings) >= 0 &&
    Array.isArray(value.networks) &&
    value.networks.every(
      (network) =>
        isRecord(network) &&
        typeof network.network === "string" &&
        isNullableString(network.valueUsd) &&
        Number.isSafeInteger(network.holdings) &&
        Number(network.holdings) >= 0 &&
        isNullableString(network.lastUpdatedAt),
    ) &&
    Array.isArray(value.balances) &&
    value.balances.every(isWalletBalance) &&
    Number.isSafeInteger(value.page) &&
    Number(value.page) > 0 &&
    Number.isSafeInteger(value.perPage) &&
    Number(value.perPage) > 0 &&
    (typeof value.hasMore === "boolean" || value.hasMore === null) &&
    value.source === "coingecko" &&
    typeof value.observedAt === "string" &&
    Number.isFinite(Date.parse(value.observedAt))
  );
}

function isWalletTrade(value: unknown): value is WalletTrade {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    isNullableNumber(value.blockNumber) &&
    typeof value.blockTimestamp === "string" &&
    Number.isFinite(Date.parse(value.blockTimestamp)) &&
    typeof value.transactionHash === "string" &&
    isNullableString(value.traderAddress) &&
    typeof value.kind === "string" &&
    isNullableString(value.fromTokenAddress) &&
    isNullableString(value.fromTokenAmount) &&
    isNullableString(value.toTokenAddress) &&
    isNullableString(value.toTokenAmount) &&
    isNullableString(value.fromTokenPriceUsd) &&
    isNullableString(value.toTokenPriceUsd) &&
    isNullableString(value.volumeUsd) &&
    isNullableString(value.poolAddress) &&
    isNullableString(value.poolDex) &&
    (typeof value.anomalous === "boolean" || value.anomalous === null)
  );
}

function isWalletTransfer(value: unknown): value is WalletTransfer {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    isNullableNumber(value.blockNumber) &&
    typeof value.blockTimestamp === "string" &&
    Number.isFinite(Date.parse(value.blockTimestamp)) &&
    typeof value.transactionHash === "string" &&
    (value.direction === "in" || value.direction === "out") &&
    typeof value.tokenAddress === "string" &&
    typeof value.amountRaw === "string" &&
    isNullableString(value.amount) &&
    typeof value.fromAddress === "string" &&
    typeof value.toAddress === "string" &&
    isNullableString(value.name) &&
    isNullableString(value.symbol) &&
    isNullableNumber(value.decimals)
  );
}

function isWalletPage<T>(
  value: unknown,
  isItem: (item: unknown) => item is T,
): value is {
  walletAddress: string;
  network: string;
  data: T[];
  nextCursor: string | null;
  source: "coingecko";
  observedAt: string;
} {
  return (
    isRecord(value) &&
    typeof value.walletAddress === "string" &&
    value.network === "solana" &&
    Array.isArray(value.data) &&
    value.data.every(isItem) &&
    (typeof value.nextCursor === "string" || value.nextCursor === null) &&
    value.source === "coingecko" &&
    typeof value.observedAt === "string" &&
    Number.isFinite(Date.parse(value.observedAt))
  );
}

function isProviderPnlSummary(value: unknown): value is ProviderPnlSummary {
  return (
    isRecord(value) &&
    typeof value.walletAddress === "string" &&
    value.methodology === "provider_reported" &&
    isNullableString(value.totalRealizedPnlUsd) &&
    isNullableString(value.totalUnrealizedPnlUsd) &&
    Number.isSafeInteger(value.totalTokens) &&
    value.source === "coingecko" &&
    typeof value.observedAt === "string" &&
    Number.isFinite(Date.parse(value.observedAt))
  );
}

function isOrganization(value: unknown): value is Organization {
  if (typeof value !== "object" || value === null) return false;
  const organization = value as Record<string, unknown>;
  return (
    typeof organization.legal_name === "string" &&
    (typeof organization.business_type === "string" ||
      organization.business_type === null)
  );
}

function isWorkspaceRole(value: unknown): value is WorkspaceRole {
  return (
    value === "owner" ||
    value === "admin" ||
    value === "finance_manager" ||
    value === "analyst" ||
    value === "reviewer" ||
    value === "reader"
  );
}

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "The request could not be completed.";
}

export default function WorkspaceDetail({
  workspaceId,
}: {
  workspaceId: string;
}) {
  const router = useRouter();
  const auth = useMonetaAuth();
  const configuration = getSupabaseConfiguration();
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const reportingCurrency = workspace?.base_currency ?? "USD";
  const fxRate = useFxRate(reportingCurrency);
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [balanceSnapshots, setBalanceSnapshots] = useState<
    Record<string, WalletBalanceSnapshot>
  >({});
  const [walletActivity, setWalletActivity] = useState<
    Record<string, WalletActivity>
  >({});
  const [providerPnlByWallet, setProviderPnlByWallet] = useState<
    Record<string, ProviderPnlSummary>
  >({});
  const [canManageWorkspace, setCanManageWorkspace] = useState(false);
  const [canManageWallets, setCanManageWallets] = useState(false);
  const [loading, setLoading] = useState(configuration.configured);
  const [saving, setSaving] = useState(false);
  const [savingOrganization, setSavingOrganization] = useState(false);
  const [savingWorkspace, setSavingWorkspace] = useState(false);
  const [updatingWalletId, setUpdatingWalletId] = useState<string | null>(null);
  const [refreshingBalanceWalletId, setRefreshingBalanceWalletId] = useState<
    string | null
  >(null);
  const [loadingActivityKey, setLoadingActivityKey] = useState<string | null>(
    null,
  );
  const [loadingProviderPnlWalletId, setLoadingProviderPnlWalletId] = useState<
    string | null
  >(null);
  const [error, setError] = useState<string | null>(
    configuration.configured ? null : configuration.error,
  );
  const [notice, setNotice] = useState<string | null>(null);
  const walletDataLoading =
    refreshingBalanceWalletId !== null ||
    loadingActivityKey !== null ||
    loadingProviderPnlWalletId !== null;

  function formatUsdAmount(value: string | null, nullLabel = "Unpriced") {
    if (value === null) return nullLabel;
    if (reportingCurrency === "USD") {
      return formatCurrencyAmount(value, "USD", { maximumFractionDigits: 2 });
    }
    if (fxRate.status === "loading")
      return `Loading ${reportingCurrency} rate…`;
    if (fxRate.status === "error")
      return `${reportingCurrency} conversion unavailable`;
    const converted = convertCurrencyAmount(value, fxRate.rate);
    return converted === null
      ? "Unavailable"
      : formatCurrencyAmount(converted, reportingCurrency, {
          maximumFractionDigits: 2,
        });
  }

  useEffect(() => {
    if (!auth.ready) return;
    if (!auth.authenticated) {
      router.replace("/auth");
      setLoading(false);
      return;
    }
    if (!configuration.configured) {
      setLoading(false);
      return;
    }
    let active = true;

    async function loadWorkspace() {
      try {
        const userId = await auth.getSupabaseUserId();
        if (!userId) {
          router.replace("/auth");
          return;
        }
        const supabase = createSupabaseBrowserClient(
          auth.getSupabaseAccessToken,
        );

        const { data: workspaceData, error: workspaceError } = await supabase
          .from("workspaces")
          .select("id, name, type, base_currency")
          .eq("id", workspaceId)
          .maybeSingle();
        if (workspaceError) throw workspaceError;
        if (!isWorkspace(workspaceData)) {
          throw new Error("Workspace not found or you do not have access.");
        }

        const { data: membership, error: membershipError } = await supabase
          .from("workspace_members")
          .select("role")
          .eq("workspace_id", workspaceId)
          .eq("user_id", userId)
          .maybeSingle();
        if (membershipError) throw membershipError;
        if (!membership || !isWorkspaceRole(membership.role)) {
          throw new Error("Workspace membership could not be verified.");
        }
        if (active)
          try {
            window.localStorage.setItem("moneta.active-workspace", workspaceId);
          } catch {
            /* Storage is optional. */
          }

        let organizationRecord: Organization | null = null;
        if (workspaceData.type === "business") {
          const { data: organizationData, error: organizationError } =
            await supabase
              .from("organizations")
              .select("legal_name, business_type")
              .eq("workspace_id", workspaceId)
              .maybeSingle();
          if (organizationError) throw organizationError;
          if (!isOrganization(organizationData)) {
            throw new Error("Business profile could not be loaded.");
          }
          organizationRecord = organizationData;
        }

        const { data: walletData, error: walletError } = await supabase
          .from("wallets")
          .select("id, network, address, label, purpose, status")
          .eq("workspace_id", workspaceId)
          .order("created_at", { ascending: false });
        if (walletError) throw walletError;
        const walletRecords: unknown = walletData;
        if (!Array.isArray(walletRecords) || !walletRecords.every(isWallet)) {
          throw new Error("The wallet response had an unexpected format.");
        }

        if (active) {
          setWorkspace(workspaceData);
          setOrganization(organizationRecord);
          setWallets(walletRecords);
          setCanManageWorkspace(
            membership.role === "owner" || membership.role === "admin",
          );
          setCanManageWallets(
            membership.role === "owner" ||
              membership.role === "admin" ||
              membership.role === "finance_manager",
          );
        }
      } catch (loadError) {
        if (active) setError(getErrorMessage(loadError));
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadWorkspace();
    return () => {
      active = false;
    };
  }, [
    auth.authenticated,
    auth.getSupabaseAccessToken,
    auth.getSupabaseUserId,
    auth.ready,
    configuration.configured,
    router,
    workspaceId,
  ]);

  async function addWallet(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    const form = event.currentTarget;
    const formData = new FormData(event.currentTarget);
    const address = String(formData.get("address") ?? "").trim();
    const label = String(formData.get("label") ?? "").trim();
    const purpose = String(formData.get("purpose") ?? "").trim();

    if (!isSolanaPublicKey(address)) {
      setError("Enter a valid Solana address (a 32-byte Base58 public key).");
      return;
    }
    if (!label || label.length > 120) {
      setError("Wallet label must be between 1 and 120 characters.");
      return;
    }

    setSaving(true);
    try {
      const userId = await auth.getSupabaseUserId();
      if (!userId) {
        router.replace("/auth");
        return;
      }

      const supabase = createSupabaseBrowserClient(auth.getSupabaseAccessToken);
      const { error: insertError } = await supabase.from("wallets").insert({
        workspace_id: workspaceId,
        network: "solana",
        address,
        label,
        purpose: purpose || null,
        created_by: userId,
      });
      if (insertError) throw insertError;

      const { data, error: queryError } = await supabase
        .from("wallets")
        .select("id, network, address, label, purpose, status")
        .eq("workspace_id", workspaceId)
        .order("created_at", { ascending: false });
      if (queryError) throw queryError;
      const records: unknown = data;
      if (!Array.isArray(records) || !records.every(isWallet)) {
        throw new Error("The wallet response had an unexpected format.");
      }

      setWallets(records);
      form.reset();
      const added = records.find((wallet) => wallet.address === address);
      if (added) {
        const importResponse = await fetchWithMonetaAuth(auth.getSupabaseAccessToken, "/api/imports", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ walletId: added.id }),
        });
        if (!importResponse.ok) throw new Error("Your wallet was added, but its import could not start. Please retry from the dashboard.");
      }
      window.dispatchEvent(new Event("moneta:finance-updated"));
      setNotice(
        "Wallet added. Its first import is queued and will continue in the background.",
      );
    } catch (insertError) {
      setError(getErrorMessage(insertError));
    } finally {
      setSaving(false);
    }
  }

  async function toggleWalletStatus(wallet: Wallet) {
    setError(null);
    setNotice(null);
    setUpdatingWalletId(wallet.id);
    const status = wallet.status === "active" ? "archived" : "active";

    try {
      const { data, error: updateError } = await createSupabaseBrowserClient(
        auth.getSupabaseAccessToken,
      )
        .from("wallets")
        .update({ status })
        .eq("workspace_id", workspaceId)
        .eq("id", wallet.id)
        .select("id, network, address, label, purpose, status")
        .maybeSingle();
      if (updateError) throw updateError;
      if (!isWallet(data)) {
        throw new Error(
          "Wallet was not updated. Confirm that you have wallet-management permissions.",
        );
      }

      setWallets((current) =>
        current.map((item) => (item.id === data.id ? data : item)),
      );
      setNotice(
        status === "archived"
          ? "Wallet archived. Its registration has been retained."
          : "Wallet restored.",
      );
    } catch (updateError) {
      setError(getErrorMessage(updateError));
    } finally {
      setUpdatingWalletId(null);
    }
  }

  async function refreshWalletBalances(wallet: Wallet, page = 1) {
    setError(null);
    setNotice(null);
    setRefreshingBalanceWalletId(wallet.id);
    try {
      const response = await fetchWithMonetaAuth(
        auth.getSupabaseAccessToken,
        `/api/workspaces/${workspaceId}/wallets/${wallet.id}?view=balances&page=${page}&perPage=50`,
      );
      const payload: unknown = await response.json();
      if (!response.ok) {
        const message =
          isRecord(payload) && typeof payload.error === "string"
            ? payload.error
            : "Wallet balances could not be refreshed.";
        throw new Error(message);
      }
      if (!isRecord(payload) || !isWalletBalanceSnapshot(payload.data)) {
        throw new Error(
          "The wallet balance response had an unexpected format.",
        );
      }
      const snapshot = payload.data;
      if (snapshot.walletAddress !== wallet.address) {
        throw new Error("The provider returned data for a different wallet.");
      }

      setBalanceSnapshots((current) => {
        const previous = current[wallet.id];
        if (page === 1 || !previous) {
          return { ...current, [wallet.id]: snapshot };
        }
        const knownTokens = new Set(
          previous.balances.map(
            (balance) => `${balance.network}:${balance.tokenAddress}`,
          ),
        );
        return {
          ...current,
          [wallet.id]: {
            ...snapshot,
            balances: [
              ...previous.balances,
              ...snapshot.balances.filter(
                (balance) =>
                  !knownTokens.has(
                    `${balance.network}:${balance.tokenAddress}`,
                  ),
              ),
            ],
          },
        };
      });
      setNotice("Wallet balances refreshed from CoinGecko.");
    } catch (refreshError) {
      setError(getErrorMessage(refreshError));
    } finally {
      setRefreshingBalanceWalletId(null);
    }
  }

  async function loadWalletActivity(
    wallet: Wallet,
    view: "trades" | "transfers",
    cursor: string | null = null,
  ) {
    const loadingKey = `${wallet.id}:${view}`;
    setError(null);
    setNotice(null);
    setLoadingActivityKey(loadingKey);
    try {
      const query = new URLSearchParams({ view, perPage: "25" });
      if (cursor) query.set("cursor", cursor);
      const response = await fetchWithMonetaAuth(
        auth.getSupabaseAccessToken,
        `/api/workspaces/${workspaceId}/wallets/${wallet.id}?${query}`,
      );
      const payload: unknown = await response.json();
      if (!response.ok) {
        const message =
          isRecord(payload) && typeof payload.error === "string"
            ? payload.error
            : "Wallet activity could not be loaded.";
        throw new Error(message);
      }
      if (!isRecord(payload) || !isRecord(payload.data)) {
        throw new Error(
          "The wallet activity response had an unexpected format.",
        );
      }

      const result = payload.data;
      if (view === "trades") {
        if (
          !isWalletPage(result, isWalletTrade) ||
          result.walletAddress !== wallet.address
        ) {
          throw new Error(
            "The wallet activity response had an unexpected format.",
          );
        }
        setWalletActivity((current) => {
          const previous = current[wallet.id];
          const previousItems =
            cursor && previous?.view === "trades" ? previous.items : [];
          return {
            ...current,
            [wallet.id]: {
              view: "trades",
              items: [...previousItems, ...result.data],
              nextCursor: result.nextCursor,
            },
          };
        });
      } else {
        if (
          !isWalletPage(result, isWalletTransfer) ||
          result.walletAddress !== wallet.address
        ) {
          throw new Error(
            "The wallet activity response had an unexpected format.",
          );
        }
        setWalletActivity((current) => {
          const previous = current[wallet.id];
          const previousItems =
            cursor && previous?.view === "transfers" ? previous.items : [];
          return {
            ...current,
            [wallet.id]: {
              view: "transfers",
              items: [...previousItems, ...result.data],
              nextCursor: result.nextCursor,
            },
          };
        });
      }

      setNotice(
        view === "trades"
          ? "Recent trades loaded from CoinGecko."
          : "Recent token transfers loaded. Native SOL transfers are not included.",
      );
    } catch (activityError) {
      setError(getErrorMessage(activityError));
    } finally {
      setLoadingActivityKey(null);
    }
  }

  async function loadProviderPnl(wallet: Wallet) {
    setError(null);
    setNotice(null);
    setLoadingProviderPnlWalletId(wallet.id);
    try {
      const response = await fetchWithMonetaAuth(
        auth.getSupabaseAccessToken,
        `/api/workspaces/${workspaceId}/wallets/${wallet.id}?view=provider-pnl`,
      );
      const payload: unknown = await response.json();
      if (!response.ok) {
        const message =
          isRecord(payload) && typeof payload.error === "string"
            ? payload.error
            : "Provider-reported PnL could not be loaded.";
        throw new Error(message);
      }
      if (!isRecord(payload)) {
        throw new Error("The provider PnL response had an unexpected format.");
      }
      const summary = payload.data;
      if (!isProviderPnlSummary(summary)) {
        throw new Error("The provider PnL response had an unexpected format.");
      }
      if (summary.walletAddress !== wallet.address) {
        throw new Error("The provider returned data for a different wallet.");
      }
      setProviderPnlByWallet((current) => ({
        ...current,
        [wallet.id]: summary,
      }));
      setNotice(
        "Gains and losses loaded. These figures are calculated by CoinGecko.",
      );
    } catch (pnlError) {
      setError(getErrorMessage(pnlError));
    } finally {
      setLoadingProviderPnlWalletId(null);
    }
  }

  async function saveOrganization(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    const formData = new FormData(event.currentTarget);
    const legalName = String(formData.get("legalName") ?? "").trim();
    const businessType = String(formData.get("businessType") ?? "").trim();
    if (!legalName || legalName.length > 200) {
      setError("Legal name must be between 1 and 200 characters.");
      return;
    }
    if (businessType.length > 120) {
      setError("Business type must be 120 characters or fewer.");
      return;
    }

    setSavingOrganization(true);
    try {
      const { data, error: updateError } = await createSupabaseBrowserClient(
        auth.getSupabaseAccessToken,
      )
        .from("organizations")
        .update({
          legal_name: legalName,
          business_type: businessType || null,
        })
        .eq("workspace_id", workspaceId)
        .select("legal_name, business_type")
        .maybeSingle();
      if (updateError) throw updateError;
      if (!isOrganization(data)) {
        throw new Error(
          "Business profile was not saved. Confirm that you have workspace-admin permissions.",
        );
      }

      setOrganization(data);
      setNotice("Business profile saved.");
    } catch (updateError) {
      setError(getErrorMessage(updateError));
    } finally {
      setSavingOrganization(false);
    }
  }

  async function saveWorkspace(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("workspaceName") ?? "").trim();
    const baseCurrency = String(formData.get("baseCurrency") ?? "")
      .trim()
      .toUpperCase();
    if (!name || name.length > 120) {
      setError("Workspace name must be between 1 and 120 characters.");
      return;
    }
    if (!/^[A-Z]{3}$/.test(baseCurrency)) {
      setError("Reporting currency must be a three-letter code.");
      return;
    }

    setSavingWorkspace(true);
    try {
      await assertSupportedCurrency(baseCurrency);
      const { data, error: updateError } = await createSupabaseBrowserClient(
        auth.getSupabaseAccessToken,
      )
        .from("workspaces")
        .update({ name, base_currency: baseCurrency })
        .eq("id", workspaceId)
        .select("id, name, type, base_currency")
        .maybeSingle();
      if (updateError) throw updateError;
      if (!isWorkspace(data)) {
        throw new Error(
          "Workspace settings were not saved. Confirm that you have workspace-admin permissions.",
        );
      }

      setWorkspace(data);
      setNotice("Workspace settings saved.");
    } catch (updateError) {
      setError(getErrorMessage(updateError));
    } finally {
      setSavingWorkspace(false);
    }
  }

  function openWorkspaceDashboard() {
    try {
      window.localStorage.setItem("moneta.active-workspace", workspaceId);
    } catch {
      /* Workspace access does not depend on browser storage. */
    }
    router.push(`/${workspace?.type ?? "personal"}/overview`);
    router.refresh();
  }

  if (!configuration.configured || !auth.configured) {
    return (
      <main className="foundation-screen">
        <section className="foundation-panel">
          <h1>This workspace isn’t ready yet</h1>
          <p className="foundation-intro">
            We’re still setting up access to this workspace. You can browse
            market prices in the meantime.
          </p>
          <Link className="foundation-back" href="/overview">
            Back to overview
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="foundation-screen">
      <section className="foundation-panel foundation-panel-wide">
        <Link className="foundation-back" href="/workspaces">
          ← All workspaces
        </Link>
        {loading ? (
          <p className="foundation-intro">Loading workspace…</p>
        ) : workspace ? (
          <>
            <div className="workspace-detail-title">
              <div>
                <div className="eyebrow">
                  <span className="eyebrow-line" />{" "}
                  {workspace.type.toUpperCase()} WORKSPACE
                </div>
                <h1>{workspace.name}</h1>
              </div>
              <button
                className="secondary-button"
                onClick={openWorkspaceDashboard}
                type="button"
              >
                Open dashboard
              </button>
            </div>
            <p className="foundation-intro">
              Amounts shown in {workspace.base_currency}. Open a wallet to check
              its latest balances.
            </p>
            {reportingCurrency !== "USD" && (
              <p
                className="foundation-note"
                role={fxRate.status === "error" ? "status" : undefined}
              >
                {fxRate.status === "ready"
                  ? `USD-denominated wallet data is converted using Frankfurter’s ${fxRate.date} reference rate.`
                  : fxRate.status === "loading"
                    ? `Loading the ${reportingCurrency} exchange rate.`
                    : `Local-currency conversion is unavailable: ${fxRate.error}`}
              </p>
            )}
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

            {wallets.length > 0 && <IntelligencePanel workspaceId={workspaceId} mode={workspace.type} />}
            <section className="organization-profile">
              <h2>Workspace settings</h2>
              {canManageWorkspace ? (
                <form className="foundation-form" onSubmit={saveWorkspace}>
                  <label>
                    Workspace name
                    <input
                      defaultValue={workspace.name}
                      maxLength={120}
                      name="workspaceName"
                      required
                    />
                  </label>
                  <label>
                    Reporting currency
                    <CurrencyPicker
                      key={workspace.id + workspace.base_currency}
                      defaultValue={workspace.base_currency}
                    />
                  </label>
                  <button
                    className="secondary-button"
                    disabled={savingWorkspace}
                    type="submit"
                  >
                    {savingWorkspace ? "Saving…" : "Save workspace"}
                  </button>
                </form>
              ) : (
                <p className="foundation-note">
                  {workspace.name} · {workspace.base_currency}
                </p>
              )}
            </section>

            {workspace.type === "business" && organization && (
              <section className="organization-profile">
                <h2>Organisation profile</h2>
                {canManageWorkspace ? (
                  <form className="foundation-form" onSubmit={saveOrganization}>
                    <label>
                      Legal name
                      <input
                        defaultValue={organization.legal_name}
                        maxLength={200}
                        name="legalName"
                        required
                      />
                    </label>
                    <label>
                      Business type <span>Optional</span>
                      <input
                        defaultValue={organization.business_type ?? ""}
                        maxLength={120}
                        name="businessType"
                      />
                    </label>
                    <button
                      className="secondary-button"
                      disabled={savingOrganization}
                      type="submit"
                    >
                      {savingOrganization ? "Saving…" : "Save organisation"}
                    </button>
                  </form>
                ) : (
                  <p className="foundation-note">
                    {organization.legal_name}
                    {organization.business_type
                      ? ` · ${organization.business_type}`
                      : ""}
                  </p>
                )}
              </section>
            )}

            <div className="wallet-list">
              <h2>Your wallets</h2>
              {wallets.map((wallet) => {
                const balanceSnapshot = balanceSnapshots[wallet.id];
                const providerUpdatedAt =
                  balanceSnapshot?.networks.find(
                    (network) => network.network === "solana",
                  )?.lastUpdatedAt ?? null;
                const activity = walletActivity[wallet.id];
                return (
                  <div
                    className="wallet-entry"
                    id={`wallet-${wallet.id}`}
                    key={wallet.id}
                  >
                    <span className="workspace-avatar">S</span>
                    <span className="workspace-card-copy">
                      <strong>{wallet.label}</strong>
                      <small>
                        {wallet.network} · {wallet.address.slice(0, 5)}…
                        {wallet.address.slice(-5)}
                      </small>
                    </span>
                    <span
                      className={`wallet-status${wallet.status === "archived" ? " archived" : ""}`}
                    >
                      {wallet.status}
                    </span>
                    {wallet.status === "active" && (
                      <button
                        className="secondary-button wallet-action"
                        disabled={walletDataLoading}
                        onClick={() => void refreshWalletBalances(wallet)}
                        type="button"
                      >
                        {refreshingBalanceWalletId === wallet.id
                          ? "Refreshing…"
                          : "Refresh balances"}
                      </button>
                    )}
                    {wallet.status === "active" && (
                      <div className="wallet-data-actions">
                        <button
                          className="secondary-button"
                          disabled={walletDataLoading}
                          onClick={() =>
                            void loadWalletActivity(wallet, "trades")
                          }
                          type="button"
                        >
                          {loadingActivityKey === `${wallet.id}:trades`
                            ? "Loading trades…"
                            : "Recent trades"}
                        </button>
                        <button
                          className="secondary-button"
                          disabled={walletDataLoading}
                          onClick={() =>
                            void loadWalletActivity(wallet, "transfers")
                          }
                          type="button"
                        >
                          {loadingActivityKey === `${wallet.id}:transfers`
                            ? "Loading transfers…"
                            : "Token transfers"}
                        </button>
                        <button
                          className="secondary-button"
                          disabled={walletDataLoading}
                          onClick={() => void loadProviderPnl(wallet)}
                          type="button"
                        >
                          {loadingProviderPnlWalletId === wallet.id
                            ? "Loading gains and losses…"
                            : "Gains and losses"}
                        </button>
                      </div>
                    )}
                    {canManageWallets && (
                      <button
                        aria-label={`${wallet.status === "active" ? "Archive" : "Restore"} ${wallet.label}`}
                        className="secondary-button wallet-action"
                        disabled={updatingWalletId !== null}
                        onClick={() => void toggleWalletStatus(wallet)}
                        type="button"
                      >
                        {updatingWalletId === wallet.id
                          ? "Saving…"
                          : wallet.status === "active"
                            ? "Archive"
                            : "Restore"}
                      </button>
                    )}
                    {balanceSnapshot && (
                      <section className="wallet-balance-details">
                        <div className="wallet-balance-summary">
                          <strong>
                            {balanceSnapshot.totalValueUsd === null
                              ? "Unpriced"
                              : formatUsdAmount(balanceSnapshot.totalValueUsd)}
                          </strong>
                          <span>
                            {balanceSnapshot.totalHoldings} holdings · CoinGecko
                            · provider updated{" "}
                            {providerUpdatedAt
                              ? new Date(providerUpdatedAt).toLocaleString()
                              : "time unavailable"}
                          </span>
                        </div>
                        {balanceSnapshot.balances.map((balance, index) => (
                          <div
                            className="wallet-balance-token"
                            key={`${balance.network}:${balance.tokenAddress}:${index}`}
                          >
                            <span>
                              <strong>
                                {balance.symbol ??
                                  balance.name ??
                                  balance.tokenAddress}
                              </strong>
                              <small>
                                {balance.balance ??
                                  `Unresolved (${balance.rawBalance} raw)`}
                              </small>
                            </span>
                            <span>
                              {balance.valueUsd === null
                                ? "Unpriced"
                                : formatUsdAmount(balance.valueUsd)}
                            </span>
                          </div>
                        ))}
                        {(balanceSnapshot.hasMore === true ||
                          (balanceSnapshot.hasMore === null &&
                            balanceSnapshot.balances.length <
                              balanceSnapshot.totalHoldings)) && (
                          <button
                            className="secondary-button wallet-more-button"
                            disabled={refreshingBalanceWalletId !== null}
                            onClick={() =>
                              void refreshWalletBalances(
                                wallet,
                                balanceSnapshot.page + 1,
                              )
                            }
                            type="button"
                          >
                            Load more balances
                          </button>
                        )}
                      </section>
                    )}
                    {providerPnlByWallet[wallet.id] && (
                      <section className="wallet-pnl-details">
                        <div className="wallet-activity-heading">
                          <h3>Gains and losses from CoinGecko</h3>
                          <span>
                            {providerPnlByWallet[wallet.id].totalTokens} tokens
                          </span>
                        </div>
                        <div className="wallet-pnl-values">
                          <span>
                            <small>
                              From sold assets · {reportingCurrency}
                              {reportingCurrency === "USD"
                                ? ""
                                : " (USD at latest FX rate)"}
                            </small>
                            <strong>
                              {formatUsdAmount(
                                providerPnlByWallet[wallet.id]
                                  .totalRealizedPnlUsd,
                                "Unavailable",
                              )}
                            </strong>
                          </span>
                          <span>
                            <small>
                              From assets still held · {reportingCurrency}
                              {reportingCurrency === "USD"
                                ? ""
                                : " (USD at latest FX rate)"}
                            </small>
                            <strong>
                              {formatUsdAmount(
                                providerPnlByWallet[wallet.id]
                                  .totalUnrealizedPnlUsd,
                                "Unavailable",
                              )}
                            </strong>
                          </span>
                        </div>
                        <p className="foundation-note">
                          CoinGecko methodology · retrieved{" "}
                          {new Date(
                            providerPnlByWallet[wallet.id].observedAt,
                          ).toLocaleString()}
                          . This is not a Moneta accounting result.
                        </p>
                      </section>
                    )}
                    {activity && (
                      <section className="wallet-activity-details">
                        <div className="wallet-activity-heading">
                          <h3>
                            Recent{" "}
                            {activity.view === "trades"
                              ? "trades"
                              : "token transfers"}
                          </h3>
                          <span>CoinGecko · Solana</span>
                        </div>
                        <p className="foundation-note">
                          {activity.view === "trades"
                            ? "Showing trades from the past seven days."
                            : "Showing token transfers. SOL transfers aren’t included in this view."}
                        </p>
                        {activity.items.length === 0 ? (
                          <p className="foundation-note">
                            No activity found for this wallet in this period.
                          </p>
                        ) : activity.view === "trades" ? (
                          activity.items.map((trade) => (
                            <div className="wallet-activity-row" key={trade.id}>
                              <span>
                                <strong>{trade.kind}</strong>
                                <small>
                                  {trade.fromTokenAmount ?? "Unknown amount"}{" "}
                                  {trade.fromTokenAddress?.slice(0, 7) ??
                                    "asset"}{" "}
                                  → {trade.toTokenAmount ?? "Unknown amount"}{" "}
                                  {trade.toTokenAddress?.slice(0, 7) ?? "asset"}
                                </small>
                              </span>
                              <time dateTime={trade.blockTimestamp}>
                                {new Date(
                                  trade.blockTimestamp,
                                ).toLocaleString()}
                              </time>
                            </div>
                          ))
                        ) : (
                          activity.items.map((transfer) => (
                            <div
                              className="wallet-activity-row"
                              key={transfer.id}
                            >
                              <span>
                                <strong>
                                  {transfer.direction === "in"
                                    ? "Received"
                                    : "Sent"}{" "}
                                  {transfer.symbol ??
                                    transfer.tokenAddress.slice(0, 7)}
                                </strong>
                                <small>
                                  {transfer.amount ??
                                    `Unresolved (${transfer.amountRaw} raw)`}
                                </small>
                              </span>
                              <time dateTime={transfer.blockTimestamp}>
                                {new Date(
                                  transfer.blockTimestamp,
                                ).toLocaleString()}
                              </time>
                            </div>
                          ))
                        )}
                        {activity.nextCursor && (
                          <button
                            className="secondary-button wallet-more-button"
                            disabled={loadingActivityKey !== null}
                            onClick={() =>
                              void loadWalletActivity(
                                wallet,
                                activity.view,
                                activity.nextCursor,
                              )
                            }
                            type="button"
                          >
                            Load more
                          </button>
                        )}
                      </section>
                    )}
                  </div>
                );
              })}
              {wallets.length === 0 && (
                <p className="foundation-message">
                  No wallets added yet. Add a public Solana address below to get
                  started.
                </p>
              )}
            </div>

            {canManageWallets && (
              <form
                className="foundation-form workspace-create-form"
                onSubmit={addWallet}
              >
                <h2>Add a Solana wallet</h2>
                <p className="foundation-note">
                  Use a public address only. Moneta never asks for seed phrases
                  or private keys. Adding an address doesn’t prove ownership.
                  Balances are checked when you refresh them.
                </p>
                <label>
                  Public address
                  <input
                    autoComplete="off"
                    name="address"
                    required
                    spellCheck={false}
                  />
                </label>
                <label>
                  Wallet name
                  <input maxLength={120} name="label" required />
                </label>
                <label>
                  Purpose <span>Optional</span>
                  <input maxLength={500} name="purpose" />
                </label>
                {error && (
                  <p className="form-error" role="alert">
                    {error}
                  </p>
                )}
                <button
                  className="primary-button foundation-submit"
                  disabled={saving}
                  type="submit"
                >
                  {saving ? "Adding wallet…" : "Add wallet"}
                </button>
              </form>
            )}
          </>
        ) : !error ? (
          <p className="foundation-message">
            Workspace not found or you do not have access.
          </p>
        ) : null}
      </section>
    </main>
  );
}
