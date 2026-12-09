"use client";
import { useEffect, useState } from "react";
import { useMonetaAuth } from "@/lib/auth/moneta-auth";
type Report = {
  id: string;
  report_type: string;
  status: string;
  generated_at: string;
  methodology_version?: string;
};
export default function ReportsPanel({ workspaceId }: { workspaceId: string }) {
  const auth = useMonetaAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const token = await auth.getSupabaseAccessToken();
        const r = await fetch(`/api/reports?workspaceId=${workspaceId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!r.ok) throw new Error();
        const j = await r.json();
        if (active) setReports(j.data);
      } catch {
        if (active) setError("Reports couldn’t be loaded.");
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [workspaceId, version, auth.getSupabaseAccessToken]);
  async function generate() {
    setBusy(true);
    setError("");
    try {
      const token = await auth.getSupabaseAccessToken();
      const r = await fetch("/api/reports", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ workspaceId }),
      });
      if (!r.ok) throw new Error();
      setVersion((v) => v + 1);
    } catch {
      setError("This report couldn’t be generated. Try again.");
    } finally {
      setBusy(false);
    }
  }
  async function download(id: string, format: "csv" | "pdf") {
    setError("");
    try {
      const token = await auth.getSupabaseAccessToken();
      const r = await fetch(
        `/api/reports?workspaceId=${workspaceId}&reportId=${id}&format=${format}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (!r.ok) throw new Error();
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = `moneta-${id}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("The download couldn’t be prepared. Please try again.");
    }
  }
  return (
    <section className="data-panel">
      <header className="data-panel-heading">
        <div>
          <h2>Your financial reports</h2>
          <p>
            Saved holdings and activity, with the source records kept alongside
            each report.
          </p>
        </div>
        <button
          className="primary-button"
          onClick={() => void generate()}
          disabled={busy}
        >
          {busy ? "Preparing…" : "Create snapshot"}
        </button>
      </header>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <div className="market-table-scroll">
        <table className="directory-table">
          <thead>
            <tr>
              <th>Report</th>
              <th>Created</th>
              <th>Coverage</th>
              <th>Download</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((report) => (
              <tr key={report.id}>
                <td>{report.report_type}</td>
                <td>{new Date(report.generated_at).toLocaleString()}</td>
                <td>{report.status}</td>
                <td>
                  <button
                    className="secondary-button"
                    onClick={() => void download(report.id, "csv")}
                  >
                    CSV
                  </button>{" "}
                  <button
                    className="secondary-button"
                    onClick={() => void download(report.id, "pdf")}
                  >
                    PDF
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {reports.length === 0 && (
        <div className="directory-empty">
          <h2>Keep a record of your finances</h2>
          <p>
            Create a snapshot after importing your wallets. You can download it
            as CSV or PDF.
          </p>
        </div>
      )}
    </section>
  );
}
