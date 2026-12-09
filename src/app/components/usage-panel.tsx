"use client";
import { useEffect, useState } from "react";
import { useMonetaAuth } from "@/lib/auth/moneta-auth";
export default function UsagePanel({ workspaceId }: { workspaceId: string }) {
  const auth = useMonetaAuth();
  const [data, setData] = useState<{
    requests: number;
    credits: number | null;
    jobs: Array<{
      id: string;
      status: string;
      attempts: number;
      error: string | null;
    }>;
  } | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const token = await auth.getSupabaseAccessToken();
        const r = await fetch(`/api/usage?workspaceId=${workspaceId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!r.ok) throw new Error();
        const j = await r.json();
        if (active) setData(j);
      } catch {
        if (active) setError("Data status could not be loaded.");
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [workspaceId, auth.getSupabaseAccessToken]);
  return (
    <section className="data-panel" style={{ marginTop: 24 }}>
      <header className="data-panel-heading">
        <div>
          <h2>Data and imports</h2>
          <p>Workspace activity over the last 24 hours.</p>
        </div>
      </header>
      {error && <p role="status">{error}</p>}
      {data && (
        <>
          <div className="global-market-summary">
            <div>
              <span>Recorded requests</span>
              <strong>{data.requests}</strong>
            </div>
            <div>
              <span>Reported data credits</span>
              <strong>{data.credits ?? "—"}</strong>
            </div>
          </div>
          <div className="market-table-scroll">
            <table className="directory-table">
              <thead>
                <tr>
                  <th>Import</th>
                  <th>Status</th>
                  <th>Attempts</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {data.jobs.map((job) => (
                  <tr key={job.id}>
                    <td>{job.id.slice(0, 8)}</td>
                    <td>{job.status}</td>
                    <td>{job.attempts}</td>
                    <td>{job.error ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
