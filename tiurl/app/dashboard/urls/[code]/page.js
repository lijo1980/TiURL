"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import CopyButton from "@/components/CopyButton";
import { useDashboard } from "@/components/dashboard/DashboardShell";

function date(value, withTime = false) {
  if (!value) return "No expiry";
  return new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

export default function UrlDetailsPage() {
  const { code } = useParams();
  const router = useRouter();
  const { data, refresh } = useDashboard();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const link = data?.links.find((item) => item.code === code);

  async function clone() {
    setBusy("clone");
    const res = await fetch("/api/shorten", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: link.target }),
    });
    const created = await res.json();
    if (res.ok) {
      await refresh();
      router.push(`/dashboard/urls/${created.code}`);
    } else {
      setError(created.message || "Could not clone this URL.");
      setBusy("");
    }
  }

  async function revoke() {
    setBusy("revoke");
    const res = await fetch(`/api/dashboard/links/${link.code}`, { method: "DELETE" });
    if (res.status === 204) {
      await refresh();
      router.push("/dashboard/urls");
    } else {
      setError("Could not revoke this URL.");
      setBusy("");
    }
  }

  if (!link) return <div className="dash-empty">This URL was not found in your account.</div>;

  return (
    <>
      <div className="dash-page-actions">
        <Link className="dash-back" href="/dashboard/urls">← Back to URLs</Link>
        <div className="dash-action-group">
          <button className="dash-secondary" type="button" onClick={clone} disabled={!link.target || Boolean(busy)}>{busy === "clone" ? "Cloning…" : "Clone URL"}</button>
          {link.status === "active" && <button className="dash-danger" type="button" onClick={revoke} disabled={Boolean(busy)}>{busy === "revoke" ? "Revoking…" : "Revoke URL"}</button>}
        </div>
      </div>
      {error && <div className="dash-error">{error}</div>}
      <section className="dash-panel dash-detail-hero">
        <span className={`dash-status ${link.status}`}>{link.status}</span>
        <h2>{link.short}</h2>
        <p>{link.target}</p>
        <div className="dash-copy"><CopyButton text={link.short} label="copy short URL" /></div>
      </section>
      <div className="dash-detail-grid">
        <section className="dash-panel">
          <div className="dash-panel-head"><h2>Traffic</h2></div>
          <div className="dash-big-number">{link.clicks.toLocaleString()}</div>
          <p>Total redirect hits recorded for this URL.</p>
        </section>
        <section className="dash-panel">
          <div className="dash-panel-head"><h2>Link details</h2></div>
          <dl className="dash-definition-list">
            <div><dt>Code</dt><dd>{link.code}</dd></div>
            <div><dt>Plan at creation</dt><dd>{link.plan}</dd></div>
            <div><dt>Created</dt><dd>{date(link.created_at, true)}</dd></div>
            <div><dt>Expires</dt><dd>{date(link.expires_at, true)}</dd></div>
          </dl>
        </section>
      </div>
    </>
  );
}
