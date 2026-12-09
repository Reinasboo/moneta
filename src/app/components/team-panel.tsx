"use client";
import { useEffect, useState } from "react";
import { useMonetaAuth } from "@/lib/auth/moneta-auth";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
type Member = { user_id: string; role: string };
const roles = ["admin", "finance_manager", "analyst", "reviewer", "reader"];
export default function TeamPanel({ workspaceId }: { workspaceId: string }) {
  const auth = useMonetaAuth();
  const [members, setMembers] = useState<Member[]>([]);
  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("reader");
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const id = await auth.getSupabaseUserId();
        const { data, error } = await createSupabaseBrowserClient(
          auth.getSupabaseAccessToken,
        )
          .from("workspace_members")
          .select("user_id,role")
          .eq("workspace_id", workspaceId)
          .order("joined_at");
        if (error) throw error;
        if (active) {
          setMembers(data ?? []);
          setUserId(id ?? "");
        }
      } catch {
        if (active) setError("Your team couldn’t be loaded.");
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [
    workspaceId,
    version,
    auth.getSupabaseAccessToken,
    auth.getSupabaseUserId,
  ]);
  const ownRole = members.find((member) => member.user_id === userId)?.role;
  const canManage = ownRole === "owner" || ownRole === "admin";
  async function request(path: string, method: string, body: unknown) {
    setBusy(true);
    setError("");
    try {
      const token = await auth.getSupabaseAccessToken();
      const r = await fetch(path, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      if (j.inviteToken) {
        setCode(j.inviteToken);
        setEmail("");
      }
      setVersion((v) => v + 1);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "This change couldn’t be saved.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="data-panel">
      <header className="data-panel-heading">
        <div>
          <h2>Your finance team</h2>
          <p>Give each person the access they need for their work.</p>
        </div>
      </header>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {canManage && (
        <form
          className="foundation-form"
          style={{ padding: 24 }}
          onSubmit={(event) => {
            event.preventDefault();
            void request("/api/team/invitations", "POST", {
              workspaceId,
              email,
              role,
            });
          }}
        >
          <label>
            Email address
            <input
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label>
            Role
            <select
              value={role}
              onChange={(event) => setRole(event.target.value)}
            >
              {roles.map((value) => (
                <option key={value} value={value}>
                  {value.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </label>
          <button className="primary-button" disabled={busy}>
            {busy ? "Preparing…" : "Create invitation"}
          </button>
        </form>
      )}
      {code && (
        <div className="form-notice" role="status">
          <p>
            Share this invitation code directly with your teammate. They can
            enter it at Moneta’s Join workspace page.
          </p>
          <code style={{ overflowWrap: "anywhere" }}>{code}</code>
          <p>
            <a href="/invitations">Join workspace page</a>
          </p>
        </div>
      )}
      <div className="market-table-scroll">
        <table className="directory-table">
          <thead>
            <tr>
              <th>Member</th>
              <th>Role</th>
              <th>Access</th>
            </tr>
          </thead>
          <tbody>
            {members.map((member) => (
              <tr key={member.user_id}>
                <td>
                  {member.user_id === userId
                    ? "You"
                    : `Member ${member.user_id.slice(0, 8)}`}
                </td>
                <td>{member.role.replaceAll("_", " ")}</td>
                <td>
                  {canManage &&
                  member.role !== "owner" &&
                  (ownRole === "owner" || member.role !== "admin") ? (
                    <select
                      aria-label={`Role for member ${member.user_id.slice(0, 8)}`}
                      value={member.role}
                      disabled={busy}
                      onChange={(event) =>
                        void request("/api/team/members", "PATCH", {
                          workspaceId,
                          userId: member.user_id,
                          role: event.target.value,
                        })
                      }
                    >
                      {roles
                        .filter(
                          (role) => ownRole === "owner" || role !== "admin",
                        )
                        .map((value) => (
                          <option key={value} value={value}>
                            {value.replaceAll("_", " ")}
                          </option>
                        ))}
                    </select>
                  ) : member.role === "owner" ? (
                    "Workspace owner"
                  ) : (
                    "—"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
