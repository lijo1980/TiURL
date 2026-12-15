import crypto from "crypto";
import { getDb } from "@/lib/db";
import { PLANS } from "@/lib/store";

function cashfreeMode() {
  if (process.env.PAYMENT_MODE) return process.env.PAYMENT_MODE === "LIVE" ? "production" : "sandbox";
  return process.env.CASHFREE_ENV === "sandbox" ? "sandbox" : "production";
}

export function paymentPublicConfig() {
  return {
    currency: process.env.PAYMENT_CURRENCY || "USD",
    taxRate: Number(process.env.TAX_RATE || process.env.TAX || 0),
    taxCountry: process.env.TAX_COUNTRY || "",
    cashfreeMode: cashfreeMode(),
    providers: {
      razorpay: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
      cashfree: Boolean(process.env.CASHFREE_CLIENT_ID && process.env.CASHFREE_CLIENT_SECRET),
    },
  };
}

export function planPricing(plan) {
  const selected = PLANS[plan];
  if (!selected || selected.price <= 0) throw new Error("Invalid paid plan");
  const config = paymentPublicConfig();
  const subtotalCents = selected.price * 100;
  const taxCents = Math.round(subtotalCents * config.taxRate / 100);
  return {
    plan,
    currency: config.currency,
    subtotalCents,
    taxCents,
    totalCents: subtotalCents + taxCents,
    taxRate: config.taxRate,
    taxCountry: config.taxCountry,
  };
}

export async function requestJson(url, options, provider) {
  const response = await fetch(url, {
    ...options,
    headers: { "content-type": "application/json", accept: "application/json", ...options.headers },
    signal: AbortSignal.timeout(20_000),
  });
  const text = await response.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = { message: text.slice(0, 300) };
  }
  if (!response.ok) {
    const message = data.error?.description || data.message || `${provider} returned ${response.status}`;
    throw new Error(message);
  }
  return data;
}

export function razorpayHeaders() {
  const token = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
  return { authorization: `Basic ${token}` };
}

export function cashfreeHeaders() {
  return {
    "x-client-id": process.env.CASHFREE_CLIENT_ID,
    "x-client-secret": process.env.CASHFREE_CLIENT_SECRET,
    "x-api-version": process.env.CASHFREE_API_VERSION || "2025-01-01",
  };
}

export function cashfreeBase() {
  return cashfreeMode() === "sandbox" ? "https://sandbox.cashfree.com/pg" : "https://api.cashfree.com/pg";
}

async function cachedPlan(provider, plan, pricing) {
  const db = await getDb();
  const { rows } = await db.query(
    `SELECT external_id FROM payment_plans
     WHERE provider = $1 AND plan = $2 AND currency = $3 AND amount_cents = $4 AND tax_cents = $5`,
    [provider, plan, pricing.currency, pricing.totalCents, pricing.taxCents]
  );
  return rows[0]?.external_id || null;
}

async function savePlan(provider, plan, pricing, externalId) {
  const db = await getDb();
  await db.query(
    `INSERT INTO payment_plans (provider, plan, external_id, currency, amount_cents, tax_cents, tax_country)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (provider, plan, currency, amount_cents, tax_cents) DO NOTHING`,
    [provider, plan, externalId, pricing.currency, pricing.totalCents, pricing.taxCents, pricing.taxCountry]
  );
}

async function ensureRazorpayPlan(plan, pricing) {
  const configured = process.env[`RAZORPAY_${plan.toUpperCase()}_PLAN_ID`];
  if (configured) return configured;
  const cached = await cachedPlan("razorpay", plan, pricing);
  if (cached) return cached;
  const data = await requestJson("https://api.razorpay.com/v1/plans", {
    method: "POST",
    headers: razorpayHeaders(),
    body: JSON.stringify({
      period: "monthly",
      interval: 1,
      item: {
        name: `TiURL ${PLANS[plan].name} monthly`,
        amount: pricing.totalCents,
        currency: pricing.currency,
        description: `TiURL ${PLANS[plan].name} subscription including ${pricing.taxCents} cents tax`,
      },
      notes: { tax_country: pricing.taxCountry || "not_set" },
    }),
  }, "Razorpay");
  await savePlan("razorpay", plan, pricing, data.id);
  return data.id;
}

async function ensureCashfreePlan(plan, pricing) {
  const cached = await cachedPlan("cashfree", plan, pricing);
  if (cached) return cached;
  const externalId = `tiurl_${plan}_${pricing.currency.toLowerCase()}_${pricing.totalCents}`;
  const body = {
    plan_id: externalId,
    plan_name: `TiURL ${PLANS[plan].name} monthly`,
    plan_type: "PERIODIC",
    plan_currency: pricing.currency,
    plan_recurring_amount: pricing.totalCents / 100,
    plan_max_amount: pricing.totalCents / 100,
    plan_max_cycles: 1200,
    plan_intervals: 1,
    plan_interval_type: "MONTH",
    plan_note: `Recurring TiURL ${PLANS[plan].name} plan with tax ${pricing.taxCents} cents`,
  };
  try {
    await requestJson(`${cashfreeBase()}/plans`, {
      method: "POST",
      headers: cashfreeHeaders(),
      body: JSON.stringify(body),
    }, "Cashfree");
  } catch (error) {
    if (!/already|exist|duplicate/i.test(error.message)) throw error;
  }
  await savePlan("cashfree", plan, pricing, externalId);
  return externalId;
}

async function recordSubscription(user, provider, plan, pricing, subscriptionId, status, customerId = null) {
  const db = await getDb();
  await db.query(
    `INSERT INTO payment_subscriptions (
      user_id, provider, plan, provider_subscription_id, provider_customer_id,
      status, currency, amount_cents, tax_cents, tax_country
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    ON CONFLICT (provider_subscription_id) DO NOTHING`,
    [
      user.id,
      provider,
      plan,
      subscriptionId,
      customerId,
      status,
      pricing.currency,
      pricing.totalCents,
      pricing.taxCents,
      pricing.taxCountry,
    ]
  );
}

export async function createPaymentCheckout({ user, plan, provider, phone, origin }) {
  const pricing = planPricing(plan);
  const contact = String(phone || user.billing_phone || "").replace(/[^\d+]/g, "");
  if (!/^\+?\d{8,15}$/.test(contact)) {
    throw new Error("Enter a valid billing phone number with country code");
  }
  if (contact !== user.billing_phone) {
    const db = await getDb();
    await db.query("UPDATE users SET billing_phone = $1 WHERE id = $2", [contact, user.id]);
  }
  if (provider === "razorpay") {
    const planId = await ensureRazorpayPlan(plan, pricing);
    const customer = await requestJson("https://api.razorpay.com/v1/customers", {
      method: "POST",
      headers: razorpayHeaders(),
      body: JSON.stringify({
        name: (user.name || user.email.split("@")[0] || "TiURL Customer").slice(0, 50),
        email: user.email,
        contact,
        fail_existing: "0",
      }),
    }, "Razorpay");
    const subscription = await requestJson("https://api.razorpay.com/v1/subscriptions", {
      method: "POST",
      headers: razorpayHeaders(),
      body: JSON.stringify({
        plan_id: planId,
        customer_id: customer.id,
        total_count: 1200,
        quantity: 1,
        customer_notify: true,
        notes: {
          user_id: String(user.id),
          tiurl_plan: plan,
          tax_country: pricing.taxCountry || "not_set",
        },
      }),
    }, "Razorpay");
    await recordSubscription(user, provider, plan, pricing, subscription.id, subscription.status, customer.id);
    return { provider, checkoutUrl: subscription.short_url, subscriptionId: subscription.id, pricing };
  }

  if (provider === "cashfree") {
    const planId = await ensureCashfreePlan(plan, pricing);
    const subscriptionId = `tiurl_${user.id}_${plan}_${Date.now()}`;
    const subscription = await requestJson(`${cashfreeBase()}/subscriptions`, {
      method: "POST",
      headers: {
        ...cashfreeHeaders(),
        "x-idempotency-key": crypto.randomUUID(),
      },
      body: JSON.stringify({
        subscription_id: subscriptionId,
        customer_details: {
          customer_name: user.email.split("@")[0],
          customer_email: user.email,
          customer_phone: contact,
        },
        plan_details: { plan_id: planId },
        authorization_details: {
          authorization_amount: pricing.totalCents / 100,
          authorization_amount_refund: false,
          payment_methods: ["card"],
        },
        subscription_meta: {
          return_url: `${origin}/payment/success?provider=cashfree&subscription=${encodeURIComponent(subscriptionId)}`,
          notification_channel: ["EMAIL"],
        },
        subscription_expiry_time: new Date(Date.now() + 100 * 365 * 24 * 3600 * 1000).toISOString(),
        subscription_tags: {
          user_id: String(user.id),
          tiurl_plan: plan,
          tax_country: pricing.taxCountry || "not_set",
        },
      }),
    }, "Cashfree");
    await recordSubscription(user, provider, plan, pricing, subscriptionId, subscription.subscription_status, subscription.cf_subscription_id);
    return {
      provider,
      mode: paymentPublicConfig().cashfreeMode,
      subscriptionSessionId: subscription.subscription_session_id,
      subscriptionId,
      pricing,
    };
  }

  throw new Error("Unknown payment provider");
}
