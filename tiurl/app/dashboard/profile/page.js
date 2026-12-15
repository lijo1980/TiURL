"use client";

import { useState } from "react";
import PlanBilling from "@/components/PlanBilling";
import ApiKeyManager from "@/components/ApiKeyManager";
import SubscriptionManager from "@/components/SubscriptionManager";
import { useDashboard } from "@/components/dashboard/DashboardShell";

function date(value) {
  return value ? new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Not scheduled";
}

export default function ProfilePage() {
  const { data, refresh } = useDashboard();
  const [name, setName] = useState(data?.user.name || "");
  const [billingPhone, setBillingPhone] = useState(data?.user.billing_phone || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function saveName(event) {
    event.preventDefault();
    setBusy("profile");
    setMessage("");
    setError("");
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, billingPhone }),
    });
    const result = await res.json();
    if (res.ok) {
      await refresh();
      setMessage("Personal profile updated.");
    } else {
      setError(result.message || "Could not update your profile.");
    }
    setBusy("");
  }

  async function changePassword(event) {
    event.preventDefault();
    setBusy("password");
    setMessage("");
    setError("");
    const res = await fetch("/api/auth/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const result = await res.json();
    if (res.ok) {
      setCurrentPassword("");
      setNewPassword("");
      setMessage("Password updated. Your current session remains active.");
    } else {
      setError(result.message || "Could not update your password.");
    }
    setBusy("");
  }

  return (
    <>
      <div className="dash-page-actions"><p>Manage your identity, security, plan, and billing history.</p></div>
      {message && <div className="dash-success">{message}</div>}
      {error && <div className="dash-error">{error}</div>}
      <div className="dash-profile-grid">
        <section className="dash-panel">
          <div className="dash-panel-head"><h2>Personal Profile</h2></div>
          <form className="dash-form" onSubmit={saveName}>
            <label>Name<input value={name} onChange={(event) => setName(event.target.value)} maxLength={80} placeholder="Your name" /></label>
            <label>Email <span>cannot edit</span><input value={data?.user.email || ""} readOnly aria-readonly="true" /></label>
            <label>Billing phone<input type="tel" value={billingPhone} onChange={(event) => setBillingPhone(event.target.value)} autoComplete="tel" placeholder="Country code and phone number" /></label>
            <button className="dash-primary" type="submit" disabled={busy === "profile"}>{busy === "profile" ? "Saving…" : "Save profile"}</button>
          </form>
        </section>
        <section className="dash-panel">
          <div className="dash-panel-head"><h2>Password</h2></div>
          <form className="dash-form" onSubmit={changePassword}>
            <label>Current password<input type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} autoComplete="current-password" placeholder="Required if you already have one" /></label>
            <label>New password<input type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} autoComplete="new-password" minLength={8} maxLength={128} required placeholder="8+ characters" /></label>
            <button className="dash-primary" type="submit" disabled={busy === "password"}>{busy === "password" ? "Updating…" : "Update password"}</button>
          </form>
        </section>
      </div>
      <section className="dash-panel">
        <div className="dash-panel-head"><h2>Plan</h2><span className="dash-status active">{data?.user.plan}</span></div>
        <div className="dash-plan-summary">
          <div><span>Current plan</span><strong>{data?.user.plan}</strong></div>
          <div><span>Next renewal</span><strong>{date(data?.user.plan_renews_at)}</strong></div>
        </div>
        <PlanBilling currentPlan={data?.user.plan} billingPhone={data?.user.billing_phone} />
      </section>
      <SubscriptionManager payments={data?.payments || []} onChanged={refresh} />
      <ApiKeyManager />
      <section className="dash-panel">
        <div className="dash-panel-head"><h2>Payment history</h2><span>{data?.payments.length || 0} records</span></div>
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead><tr><th>Date</th><th>Provider</th><th>Plan</th><th>Amount</th><th>Status</th><th>Renewal</th></tr></thead>
            <tbody>
              {(data?.payments || []).map((payment) => (
                <tr key={payment.provider_subscription_id}>
                  <td>{date(payment.created_at)}</td>
                  <td>{payment.provider}</td>
                  <td>{payment.plan}</td>
                  <td>{payment.currency} {(payment.amount_cents / 100).toFixed(2)}<small>{payment.tax_cents ? `${payment.currency} ${(payment.tax_cents / 100).toFixed(2)} tax` : "No tax"}</small></td>
                  <td><span className={`dash-status ${payment.status === "active" ? "active" : "expired"}`}>{payment.status}</span></td>
                  <td>{date(payment.current_period_end)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {(!data?.payments || data.payments.length === 0) && <div className="dash-empty">No payment records yet.</div>}
        </div>
      </section>
    </>
  );
}
