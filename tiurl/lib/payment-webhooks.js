import crypto from "crypto";
import { getDb } from "@/lib/db";

export async function claimPaymentEvent(provider, eventKey, payload) {
  const db = await getDb();
  const { rows } = await db.query(
    `INSERT INTO payment_events (provider, event_key, payload)
     VALUES ($1, $2, $3::jsonb) ON CONFLICT (provider, event_key) DO NOTHING RETURNING id`,
    [provider, eventKey, JSON.stringify(payload)]
  );
  return rows.length > 0;
}

export async function releasePaymentEvent(provider, eventKey) {
  const db = await getDb();
  await db.query("DELETE FROM payment_events WHERE provider = $1 AND event_key = $2", [provider, eventKey]);
}

async function subscription(provider, id) {
  const db = await getDb();
  const { rows } = await db.query(
    "SELECT * FROM payment_subscriptions WHERE provider = $1 AND provider_subscription_id = $2",
    [provider, id]
  );
  return rows[0] || null;
}

export async function activatePaymentSubscription(provider, id, status, periodEnd = null) {
  const existing = await subscription(provider, id);
  if (!existing) return false;
  const db = await getDb();
  await db.query(
    `UPDATE payment_subscriptions
     SET status = $3, current_period_end = $4, updated_at = NOW()
     WHERE provider = $1 AND provider_subscription_id = $2`,
    [provider, id, status, periodEnd]
  );
  await db.query(
    "UPDATE users SET plan = $2, plan_renews_at = $3 WHERE id = $1",
    [existing.user_id, existing.plan, periodEnd]
  );
  return true;
}

export async function updatePaymentSubscription(provider, id, status, periodEnd = null) {
  const db = await getDb();
  const { rowCount } = await db.query(
    `UPDATE payment_subscriptions
     SET status = $3, current_period_end = COALESCE($4, current_period_end), updated_at = NOW()
     WHERE provider = $1 AND provider_subscription_id = $2`,
    [provider, id, status, periodEnd]
  );
  return rowCount > 0;
}

export async function deactivatePaymentSubscription(provider, id, status) {
  const existing = await subscription(provider, id);
  if (!existing) return false;
  const db = await getDb();
  await db.query(
    `UPDATE payment_subscriptions SET status = $3, updated_at = NOW()
     WHERE provider = $1 AND provider_subscription_id = $2`,
    [provider, id, status]
  );
  await db.query(
    `UPDATE users SET plan = 'free', plan_renews_at = NULL
     WHERE id = $1 AND NOT EXISTS (
       SELECT 1 FROM payment_subscriptions
       WHERE user_id = $1 AND provider_subscription_id <> $2 AND status IN ('active', 'authenticated')
     )`,
    [existing.user_id, id]
  );
  return true;
}

export function safeEqual(actual, expected) {
  const left = Buffer.from(actual || "");
  const right = Buffer.from(expected || "");
  return left.length === right.length && left.length > 0 && crypto.timingSafeEqual(left, right);
}
