"use client";

import { useState } from "react";

function date(value) {
  return value ? new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Not scheduled";
}

export default function SubscriptionManager({ payments, onChanged }) {
  const [expanded, setExpanded] = useState(null);
  const [cycleEnd, setCycleEnd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const subscriptions = payments.filter((payment) => ["created", "authenticated", "active", "pending"].includes(payment.status));

  async function cancel(subscription) {
    setBusy(true);
    setError("");
    setNote("");
    try {
      const res = await fetch("/api/payments/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscriptionId: subscription.provider_subscription_id, cycleEnd }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Could not cancel this subscription.");
      setNote(data.message);
      setExpanded(null);
      await onChanged();
    } catch (cancelError) {
      setError(cancelError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="dash-panel">
      <div className="dash-panel-head"><h2>Subscription management</h2><span>{subscriptions.length} active</span></div>
      {note && <div className="dash-success">{note}</div>}
      {error && <div className="dash-error">{error}</div>}
      {subscriptions.length === 0 ? (
        <div className="dash-empty">No active paid subscriptions. Choose an upgrade above to start one.</div>
      ) : (
        <div className="subscription-list">
          {subscriptions.map((subscription) => (
            <div className="subscription-item" key={subscription.provider_subscription_id}>
              <div className="subscription-summary">
                <div>
                  <strong>{subscription.plan}</strong>
                  <span>{subscription.provider} · {subscription.currency} {(subscription.amount_cents / 100).toFixed(2)} / month</span>
                </div>
                <div>
                  <span>Next renewal: {date(subscription.current_period_end)}</span>
                  <button className="dash-secondary" type="button" onClick={() => { setExpanded(expanded === subscription.provider_subscription_id ? null : subscription.provider_subscription_id); setCycleEnd(false); setError(""); }}>
                    {expanded === subscription.provider_subscription_id ? "Keep subscription" : "Manage cancellation"}
                  </button>
                </div>
              </div>
              {expanded === subscription.provider_subscription_id && (
                <div className="subscription-cancel-panel">
                  <p>Choose when to end this subscription. Provider confirmation updates your account plan.</p>
                  {subscription.provider === "razorpay" && (
                    <div className="plan-provider-options" role="radiogroup" aria-label="Cancellation timing">
                      <label><input type="radio" name="cancel-timing" checked={!cycleEnd} onChange={() => setCycleEnd(false)} />Cancel now</label>
                      <label><input type="radio" name="cancel-timing" checked={cycleEnd} onChange={() => setCycleEnd(true)} />At cycle end</label>
                    </div>
                  )}
                  <div className="dash-action-group">
                    <button className="dash-danger" type="button" onClick={() => cancel(subscription)} disabled={busy}>
                      {busy ? "Cancelling…" : cycleEnd ? "Schedule cancellation" : "Confirm cancellation"}
                    </button>
                    <button className="dash-secondary" type="button" onClick={() => setExpanded(null)} disabled={busy}>Keep subscription</button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
