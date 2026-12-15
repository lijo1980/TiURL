"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useDashboard } from "@/components/dashboard/DashboardShell";

function date(value) {
  return value ? new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "No expiry";
}

export default function UrlsPage() {
  const { data, refresh } = useDashboard();
  const router = useRouter();
  const [status, setStatus] = useState("all");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const links = (data?.links || []).filter((link) => {
    const matchesStatus = status === "all" || link.status === status;
    const matchesQuery = `${link.code} ${link.target}`.toLowerCase().includes(query.toLowerCase());
    return matchesStatus && matchesQuery;
  });

  async function clone(link) {
    setBusy(link.code);
    setError("");
    try {
      const res = await fetch("/api/shorten", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: link.target }),
      });
      const created = await res.json();
      if (!res.ok) throw new Error(created.message || "Could not clone this URL.");
      await refresh();
      router.push(`/dashboard/urls/${created.code}`);
    } catch (cloneError) {
      setError(cloneError.message);
    } finally {
      setBusy("");
    }
  }

  return (
    <>
      <div className="dash-page-actions">
        <p>Search, inspect, and clone your short URLs.</p>
        <Link className="dash-primary" href="/#try">Create short URL</Link>
      </div>
      <div className="dash-filters">
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search code or destination" aria-label="Search URLs" />
        <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter URL status">
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="expired">Expired</option>
          <option value="revoked">Revoked</option>
        </select>
        <span>{links.length} URLs</span>
      </div>
      {error && <div className="dash-error">{error}</div>}
      <section className="dash-panel">
        <div className="dash-table-wrap">
          <table className="dash-table dash-url-table">
            <thead><tr><th>Short URL</th><th>Status</th><th>Expiry date</th><th>Total hits</th><th>Details</th><th>Clone</th></tr></thead>
            <tbody>
              {links.map((link) => (
                <tr key={link.code}>
                  <td><span className="dash-code">/{link.code}</span><small>{link.target}</small></td>
                  <td><span className={`dash-status ${link.status}`}>{link.status}</span></td>
                  <td>{date(link.expires_at)}</td>
                  <td>{link.clicks.toLocaleString()}</td>
                  <td><Link href={`/dashboard/urls/${link.code}`}>View details</Link></td>
                  <td><button className="dash-secondary" type="button" onClick={() => clone(link)} disabled={!link.target || Boolean(busy)}>{busy === link.code ? "Cloning…" : "Clone"}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {links.length === 0 && <div className="dash-empty">No URLs match these filters.</div>}
        </div>
      </section>
    </>
  );
}
