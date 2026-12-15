import crypto from "crypto";
import { NextResponse } from "next/server";
import { reportError } from "@/lib/monitoring.mjs";
import {
  activatePaymentSubscription,
  claimPaymentEvent,
  deactivatePaymentSubscription,
  releasePaymentEvent,
  safeEqual,
  updatePaymentSubscription,
} from "@/lib/payment-webhooks";

export const dynamic = "force-dynamic";

export async function POST(req) {
  const raw = await req.text();
  const timestamp = req.headers.get("x-webhook-timestamp") || "";
  const signature = req.headers.get("x-webhook-signature") || "";
  if (!timestamp || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) {
    return NextResponse.json({ error: "expired_webhook" }, { status: 401 });
  }
  const secret = process.env.CASHFREE_WEBHOOK_SECRET || process.env.CASHFREE_CLIENT_SECRET || "";
  const expected = crypto.createHmac("sha256", secret).update(timestamp + raw).digest("base64");
  if (!safeEqual(signature, expected)) {
    return NextResponse.json({ error: "invalid_signature" }, { status: 401 });
  }
  const payload = JSON.parse(raw);
  const eventKey = req.headers.get("x-webhook-id") || crypto.createHash("sha256").update(raw).digest("hex");
  if (!await claimPaymentEvent("cashfree", eventKey, payload)) {
    return NextResponse.json({ ok: true, duplicate: true });
  }

  try {
    const data = payload.data || {};
    const details = data.subscription_details || {};
    const subscriptionId = details.subscription_id || data.subscription_id;
    if (subscriptionId) {
      const status = details.subscription_status || "unknown";
      const nextSchedule = details.next_schedule_date || data.next_schedule_date;
      const periodEnd = nextSchedule
        ? new Date(nextSchedule)
        : payload.type === "SUBSCRIPTION_PAYMENT_SUCCESS" || status === "ACTIVE"
          ? new Date(Date.now() + 30 * 24 * 3600 * 1000)
          : null;
      if (payload.type === "SUBSCRIPTION_PAYMENT_SUCCESS" || status === "ACTIVE") {
        await activatePaymentSubscription("cashfree", subscriptionId, "active", periodEnd);
      } else if (["ON_HOLD", "COMPLETED", "CUSTOMER_CANCELLED", "EXPIRED", "LINK_EXPIRED", "CANCELLED"].includes(status)) {
        await deactivatePaymentSubscription("cashfree", subscriptionId, status.toLowerCase());
      } else {
        await updatePaymentSubscription("cashfree", subscriptionId, status.toLowerCase(), periodEnd);
      }
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    await reportError("webhook:cashfree", error, { eventKey });
    await releasePaymentEvent("cashfree", eventKey);
    throw error;
  }
}
