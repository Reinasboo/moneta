import Link from "next/link";
import Icon from "./glyph";
import Logo from "./logo";

export default function WorkspaceShell({
  children,
  section,
}: {
  children: React.ReactNode;
  section: "Workspaces" | "Account";
}) {
  return (
    <div className="workspace-shell">
      <a className="skip-link" href="#workspace-content">
        Skip to content
      </a>
      <aside className="workspace-rail">
        <Link className="brand" href="/overview" aria-label="Moneta overview">
          <Logo />
        </Link>
        <span className="rail-caption">YOUR ACCOUNT</span>
        <nav aria-label="Workspace navigation">
          <Link href="/overview" title="Overview">
            <Icon name="grid" />
            <span>Overview</span>
          </Link>
          <Link href="/personal/overview" title="Personal">
            <Icon name="wallet" />
            <span>Personal</span>
          </Link>
          <Link href="/business/overview" title="Business">
            <Icon name="vault" />
            <span>Business</span>
          </Link>
          <Link
            href="/workspaces"
            title="Workspaces"
            aria-current={section === "Workspaces" ? "page" : undefined}
          >
            <Icon name="wallet" />
            <span>Workspaces</span>
          </Link>
          <Link
            href="/account"
            title="Account settings"
            aria-current={section === "Account" ? "page" : undefined}
          >
            <Icon name="sliders" />
            <span>Account settings</span>
          </Link>
        </nav>
        <div className="rail-trust">
          <span className="status-dot" />
          <div>
            Your money stays yours.<small>We only read public data.</small>
          </div>
        </div>
        <Link className="rail-back" href="/overview">
          ← <span>Back to overview</span>
        </Link>
      </aside>
      <div className="workspace-main">
        <header className="workspace-topbar">
          <span>
            Moneta <span className="crumb-slash">/</span>{" "}
            <strong>{section}</strong>
          </span>
          <span className="workspace-security">
            <span className="status-dot" /> Your funds stay in your wallet
          </span>
        </header>
        <div id="workspace-content">{children}</div>
      </div>
    </div>
  );
}
