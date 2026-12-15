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
  const signature = req.headers.get("x-razorpay-signature") || "";
  const expected = crypto.createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET || "").update(raw).digest("hex");
  if (!safeEqual(signature, expected)) {
    return NextResponse.json({ error: "invalid_signature" }, { status: 401 });
  }
  const payload = JSON.parse(raw);
  const eventKey = req.headers.get("x-razorpay-event-id") || crypto.createHash("sha256").update(raw).digest("hex");
  if (!await claimPaymentEvent("razorpay", eventKey, payload)) {
    return NextResponse.json({ ok: true, duplicate: true });
  }

  try {
    const subscription = payload.payload?.subscription?.entity;
    if (subscription?.id) {
      const periodEnd = subscription.current_end
        ? new Date(subscription.current_end * 1000)
        : payload.event === "subscription.charged" || payload.event === "subscription.activated"
          ? new Date(Date.now() + 30 * 24 * 3600 * 1000)
          : null;
      if (["subscription.activated", "subscription.charged"].includes(payload.event)) {
        await activatePaymentSubscription("razorpay", subscription.id, "active", periodEnd);
      } else if (["subscription.cancelled", "subscription.halted", "subscription.completed", "subscription.expired"].includes(payload.event)) {
        await deactivatePaymentSubscription("razorpay", subscription.id, subscription.status || payload.event.split(".")[1]);
      } else {
        await updatePaymentSubscription("razorpay", subscription.id, subscription.status || payload.event, periodEnd);
      }
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    await reportError("webhook:razorpay", error, { eventKey });
    await releasePaymentEvent("razorpay", eventKey);
    throw error;
  }
}
