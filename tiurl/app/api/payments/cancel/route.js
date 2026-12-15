import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { reportError } from "@/lib/monitoring.mjs";
import { cashfreeBase, cashfreeHeaders, razorpayHeaders, requestJson } from "@/lib/payments";

export const dynamic = "force-dynamic";

export async function POST(req) {
  const user = await getSessionUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  let body;
  try {
    body = await req.json();
  } catch {
    body = null;
  }
  const subscriptionId = typeof body?.subscriptionId === "string" ? body.subscriptionId : "";
  const cycleEnd = Boolean(body?.cycleEnd);
  if (!subscriptionId) {
    return NextResponse.json({ error: "missing_subscription", message: "Choose a subscription to cancel." }, { status: 400 });
  }

  const db = await getDb();
  const { rows } = await db.query(
    `SELECT * FROM payment_subscriptions
     WHERE user_id = $1 AND provider_subscription_id = $2
       AND status IN ('created', 'authenticated', 'active', 'pending')
     LIMIT 1`,
    [user.id, subscriptionId]
  );
  const subscription = rows[0];
  if (!subscription) {
    return NextResponse.json({ error: "not_found", message: "No cancellable subscription uses this reference." }, { status: 404 });
  }
  if (subscription.provider === "cashfree" && cycleEnd) {
    return NextResponse.json({ error: "unsupported_cancellation", message: "Cashfree cancellation is immediate." }, { status: 400 });
  }

  try {
    if (subscription.provider === "razorpay") {
      await requestJson(`https://api.razorpay.com/v1/subscriptions/${encodeURIComponent(subscriptionId)}/cancel`, {
        method: "POST",
        headers: razorpayHeaders(),
        body: JSON.stringify({ cancel_at_cycle_end: cycleEnd }),
      }, "Razorpay");
    } else if (subscription.provider === "cashfree") {
      await requestJson(`${cashfreeBase()}/subscriptions/${encodeURIComponent(subscriptionId)}/manage`, {
        method: "POST",
        headers: cashfreeHeaders(),
        body: JSON.stringify({ subscription_id: subscriptionId, action: "CANCEL" }),
      }, "Cashfree");
    } else {
      return NextResponse.json({ error: "unknown_provider" }, { status: 400 });
    }

    const status = cycleEnd ? "cancel_at_cycle_end" : "cancel_requested";
    await db.query(
      "UPDATE payment_subscriptions SET status = $1, updated_at = NOW() WHERE id = $2",
      [status, subscription.id]
    );
    return NextResponse.json({
      ok: true,
      status,
      message: cycleEnd
        ? "Cancellation is scheduled for the end of the current billing cycle."
        : "Cancellation requested. Your plan updates after the provider confirms it.",
    });
  } catch (error) {
    await reportError(`billing:cancel:${subscription.provider}`, error, { userId: user.id, subscriptionId });
    return NextResponse.json({ error: "cancel_failed", message: error.message }, { status: 422 });
  }
}
