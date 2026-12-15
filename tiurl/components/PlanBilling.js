"use client";

import { useEffect, useState } from "react";
import { loadCashfree } from "./PaymentButtons";

const PLANS = [
  {
    id: "free",
    name: "Free",
    price: "$0 / month",
    features: ["100 URLs per rolling 30 days", "30-day link validity", "API keys and hosted MCP", "Email expiry reminders"],
  },
  {
    id: "pro",
    name: "Pro",
    price: "$2 / month",
    features: ["2,000 URLs per rolling 30 days", "1-year link validity", "Revoke links anytime", "Additional 1,000 URLs for $2"],
  },
  {
    id: "scale",
    name: "Scale",
    price: "$5 / month",
    features: ["5,000 URLs per rolling 30 days", "Lifetime link validity", "Revoke links anytime", "Additional 1,000 URLs for $1"],
  },
];

export default function PlanBilling({ currentPlan, billingPhone = "" }) {
  const [expanded, setExpanded] = useState(null);
  const [provider, setProvider] = useState("cashfree");
  const [phone, setPhone] = useState(billingPhone);
  const [config, setConfig] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/payments/config")
      .then((res) => res.json())
      .then(setConfig)
      .catch(() => setError("Payment configuration is unavailable."));
  }, []);

  function showPayment(plan) {
    setExpanded(plan);
    setProvider("cashfree");
    setError("");
  }

  async function payNow(plan) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan, provider, phone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Could not start checkout.");
      if (provider === "razorpay") {
        window.location.assign(data.checkoutUrl);
        return;
      }
      await loadCashfree();
      const cashfree = window.Cashfree({ mode: data.mode });
      const result = await cashfree.subscriptionsCheckout({
        subsSessionId: data.subscriptionSessionId,
        redirectTarget: "_self",
      });
      if (result.error) throw new Error(result.error.message);
    } catch (checkoutError) {
      setError(checkoutError.message);
      setBusy(false);
    }
  }

  return (
    <div className="plan-billing-grid">
      {PLANS.map((plan) => {
        const current = currentPlan === plan.id;
        return (
          <article className={current ? "plan-billing-card current" : "plan-billing-card"} key={plan.id}>
            <div className="plan-billing-head">
              <div>
                <h3>{plan.name}</h3>
                <span>{plan.price}</span>
              </div>
              {current && <span className="plan-current-badge">current plan</span>}
            </div>
            <ul className="plan-feature-list">
              {plan.features.map((feature) => <li key={feature}>{feature}</li>)}
            </ul>
            {!current && plan.id !== "free" && (
              <button className="dash-secondary plan-upgrade-button" type="button" onClick={() => showPayment(plan.id)}>
                Upgrade to {plan.name}
              </button>
            )}
            {expanded === plan.id && !current && (
              <div className="plan-payment-panel">
                <div className="plan-provider-options" role="radiogroup" aria-label={`Payment provider for ${plan.name}`}>
                  {["cashfree", "razorpay"].map((option) => (
                    <label key={option}>
                      <input
                        type="radio"
                        name={`provider-${plan.id}`}
                        value={option}
                        checked={provider === option}
                        onChange={() => setProvider(option)}
                        disabled={!config?.providers?.[option] || busy}
                      />
                      {option === "cashfree" ? "Cashfree" : "Razorpay"}
                    </label>
                  ))}
                </div>
                <input
                  className="plan-billing-phone"
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="Billing phone with country code"
                  aria-label={`Billing phone for ${plan.name}`}
                  autoComplete="tel"
                  required
                />
                <button className="dash-primary plan-pay-button" type="button" onClick={() => payNow(plan.id)} disabled={busy || !config?.providers?.[provider]}>
                  {busy ? "Opening…" : "Pay Now"}
                </button>
                {config?.taxRate > 0 && <small>{config.taxRate}% tax for {config.taxCountry || "your billing country"} applies.</small>}
              </div>
            )}
            {error && expanded === plan.id && <p className="plan-payment-error" role="alert">{error}</p>}
          </article>
        );
      })}
    </div>
  );
}
