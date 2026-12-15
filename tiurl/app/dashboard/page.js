"use client";

import Link from "next/link";
import { useDashboard } from "@/components/dashboard/DashboardShell";

function date(value) {
  return value ? new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "No expiry";
}

export default function DashboardPage() {
  const { data } = useDashboard();
  const links = data?.links || [];
  const topLinks = [...links].sort((a, b) => b.clicks - a.clicks).slice(0, 6);
  const maxClicks = Math.max(1, ...topLinks.map((link) => link.clicks));
  const stats = [
    { label: "Active URLs", value: data?.stats.active ?? 0, note: "ready to redirect" },
    { label: "Total hits", value: data?.stats.hits ?? 0, note: "across all URLs" },
    { label: "Expiring soon", value: data?.stats.expiring ?? 0, note: "within 7 days" },
    { label: "Total URLs", value: data?.stats.total ?? 0, note: "including retired links" },
  ];

  return (
    <>
      <div className="dash-page-actions">
        <p>Monitor your links, traffic, and account activity.</p>
        <Link className="dash-primary" href="/#try">Create short URL</Link>
      </div>
      <div className="dash-metrics">
        {stats.map((stat) => (
          <div className="dash-metric" key={stat.label}>
            <span>{stat.label}</span>
            <strong>{stat.value.toLocaleString()}</strong>
            <small>{stat.note}</small>
          </div>
        ))}
      </div>
      <div className="dash-panels">
        <section className="dash-panel dash-chart-panel">
          <div className="dash-panel-head"><h2>Hits by URL</h2><Link href="/dashboard/urls">View all</Link></div>
          {topLinks.length === 0 ? (
            <div className="dash-empty">Create your first short URL to start measuring hits.</div>
          ) : (
            <div className="dash-bars">
              {topLinks.map((link) => (
                <div className="dash-bar-row" key={link.code}>
                  <Link href={`/dashboard/urls/${link.code}`}>/{link.code}</Link>
                  <div className="dash-bar-track"><div className="dash-bar-fill" style={{ width: `${Math.max(2, link.clicks / maxClicks * 100)}%` }} /></div>
                  <strong>{link.clicks.toLocaleString()}</strong>
                </div>
              ))}
            </div>
          )}
        </section>
        <section className="dash-panel">
          <div className="dash-panel-head"><h2>Account overview</h2></div>
          <dl className="dash-definition-list">
            <div><dt>Current plan</dt><dd>{data?.user.plan}</dd></div>
            <div><dt>Plan renewal</dt><dd>{date(data?.user.plan_renews_at)}</dd></div>
            <div><dt>URLs returned</dt><dd>{links.length}</dd></div>
            <div><dt>Account email</dt><dd>{data?.user.email}</dd></div>
          </dl>
        </section>
      </div>
      <section className="dash-panel">
        <div className="dash-panel-head"><h2>Recent URLs</h2><Link href="/dashboard/urls">Manage URLs</Link></div>
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead><tr><th>Short URL</th><th>Status</th><th>Expiry</th><th>Hits</th><th /></tr></thead>
            <tbody>
              {links.slice(0, 5).map((link) => (
                <tr key={link.code}>
                  <td><span className="dash-code">/{link.code}</span><small>{link.target}</small></td>
                  <td><span className={`dash-status ${link.status}`}>{link.status}</span></td>
                  <td>{date(link.expires_at)}</td>
                  <td>{link.clicks.toLocaleString()}</td>
                  <td><Link href={`/dashboard/urls/${link.code}`}>Details</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
