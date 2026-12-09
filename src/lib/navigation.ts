export type WorkspaceMode = "personal" | "business";
export type NavigationItem = { name: string; slug: string; icon: string };

export function overviewDestination(
  workspaces: readonly { id: string; type: WorkspaceMode }[],
  preferredId: string | null,
) {
  const workspace =
    workspaces.find((item) => item.id === preferredId) ?? workspaces[0];
  return {
    href: workspace ? `/${workspace.type}/overview` : "/onboarding",
    workspaceId: workspace?.id ?? null,
  };
}

export const personalNavigation: NavigationItem[] = [
  { name: "Overview", slug: "overview", icon: "grid" },
  { name: "My wallets", slug: "wallets", icon: "wallet" },
  { name: "Activity", slug: "activity", icon: "activity" },
  { name: "Portfolio", slug: "portfolio", icon: "chart" },
  { name: "Markets", slug: "markets", icon: "globe" },
  { name: "Research", slug: "research", icon: "search" },
  { name: "Ask Moneta", slug: "assistant", icon: "message" },
  { name: "Reports", slug: "reports", icon: "file" },
  { name: "Alerts", slug: "alerts", icon: "bell" },
  { name: "Settings", slug: "settings", icon: "sliders" },
];

export const businessNavigation: NavigationItem[] = [
  { name: "Overview", slug: "overview", icon: "grid" },
  { name: "Treasury", slug: "treasury", icon: "vault" },
  { name: "Wallet directory", slug: "wallets", icon: "wallet" },
  { name: "Transactions", slug: "transactions", icon: "activity" },
  { name: "Reconciliation", slug: "reconciliation", icon: "reconcile" },
  { name: "Market intelligence", slug: "markets", icon: "globe" },
  { name: "Investigations", slug: "investigations", icon: "search" },
  { name: "AI finance", slug: "assistant", icon: "message" },
  { name: "Reports", slug: "reports", icon: "file" },
  { name: "Team", slug: "team", icon: "users" },
  { name: "Audit log", slug: "audit-log", icon: "clock" },
  { name: "Organisation settings", slug: "settings", icon: "sliders" },
];

export function navigationFor(mode: WorkspaceMode) {
  return mode === "business" ? businessNavigation : personalNavigation;
}

export function pageHref(mode: WorkspaceMode, name: string) {
  const item = navigationFor(mode).find((item) => item.name === name);
  return `/${mode}/${item?.slug ?? (name === "Markets" ? "markets" : "overview")}`;
}

export const pageDescriptions: Record<string, string> = {
  Overview: "Your balances, wallets, and the latest market prices.",
  "My wallets": "Name your wallets and keep them together.",
  "Wallet directory":
    "Keep track of your organisation’s wallets and what they’re used for.",
  Activity: "Follow the transfers and trades in your wallets.",
  Transactions:
    "Review money coming in, going out, and moving between wallets.",
  Portfolio: "See what you own and how it’s doing.",
  Treasury: "See what your organisation holds and where it’s kept.",
  Markets: "Look up a coin, check its price, and see how it’s changed.",
  Research: "Find a coin and take a closer look at its price history.",
  "Market intelligence": "Follow the markets that matter to your treasury.",
  "Ask Moneta": "Ask a question about your wallets or the market.",
  "AI finance": "Ask a question about your organisation’s money.",
  Reports: "Download records and review your finances.",
  Alerts: "Keep an eye on price changes and wallet movements.",
  Reconciliation: "Match transfers between your company’s wallets.",
  Investigations: "Look into a change in your balances.",
  Team: "Manage who can access your organisation’s workspace.",
  "Audit log": "See who changed what, and when.",
  Settings: "Manage your account and workspace preferences.",
  "Organisation settings":
    "Manage your organisation’s details and preferences.",
};
