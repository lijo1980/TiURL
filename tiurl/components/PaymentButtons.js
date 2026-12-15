"use client";

import { useEffect, useState } from "react";

export function loadCashfree() {
  if (window.Cashfree) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector("script[data-cashfree-sdk]");
    if (existing) {
      existing.addEventListener("load", resolve, { once: true });
      existing.addEventListener("error", reject, { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = "https://sdk.cashfree.com/js/v3/cashfree.js";
    script.dataset.cashfreeSdk = "true";
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

export default function PaymentButtons({ plan, hot }) {
  const [config, setConfig] = useState(null);
  const [busy, setBusy] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/payments/config")
      .then((res) => res.json())
      .then(setConfig)
      .catch(() => setError("Payment configuration is unavailable."));
  }, []);

  async function checkout(provider) {
    if (busy) return;
    setBusy(provider);
    setError("");
    try {
      const res = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan, provider, phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) window.location.hash = "account";
        throw new Error(data.message || "Checkout failed.");
      }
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
      setBusy("");
    }
  }

  return (
    <div className="payment-buttons">
      <input
        className="billing-phone"
        type="tel"
        value={phone}
        onChange={(event) => setPhone(event.target.value)}
        placeholder="billing phone with country code"
        aria-label={`Billing phone for ${plan} checkout`}
        autoComplete="tel"
      />
      <div className="payment-provider-row">
        {["cashfree", "razorpay"].map((provider, index) => (
          <button
            className={`btn${hot && index === 0 ? " btn-solid" : ""}`}
            type="button"
            key={provider}
            onClick={() => checkout(provider)}
            disabled={!config?.providers?.[provider] || Boolean(busy)}
          >
            {busy === provider ? "opening…" : provider}
          </button>
        ))}
      </div>
      {config?.taxRate > 0 && (
        <span className="payment-tax">{config.taxRate}% tax for {config.taxCountry || "your billing country"} applies</span>
      )}
      {error && <span className="payment-error" role="alert">{error}</span>}
    </div>
  );
}
