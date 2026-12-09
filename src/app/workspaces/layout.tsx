import WorkspaceShell from "../components/workspace-shell";

export default function WorkspacesLayout({ children }: { children: React.ReactNode }) {
  return <WorkspaceShell section="Workspaces">{children}</WorkspaceShell>;
}
