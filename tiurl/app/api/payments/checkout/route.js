import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createPaymentCheckout } from "@/lib/payments";
import { reportError } from "@/lib/monitoring.mjs";

export const dynamic = "force-dynamic";

export async function POST(req) {
  const user = await getSessionUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized", message: "Log in before upgrading." }, { status: 401 });
  let body;
  try {
    body = await req.json();
  } catch {
    body = null;
  }
  const plan = body?.plan;
  const provider = body?.provider;
  if (!["pro", "scale"].includes(plan) || !["razorpay", "cashfree"].includes(provider)) {
    return NextResponse.json({ error: "invalid_checkout", message: "Choose a plan and payment provider." }, { status: 400 });
  }
  const proto = req.headers.get("x-forwarded-proto") || "http";
  const host = req.headers.get("host") || "www.tiurl.in";
  try {
    const checkout = await createPaymentCheckout({
      user,
      plan,
      provider,
      phone: typeof body?.phone === "string" ? body.phone.trim() : "",
      origin: `${proto}://${host}`,
    });
    return NextResponse.json(checkout, { status: 201 });
  } catch (error) {
    await reportError(`checkout:${provider}`, error, { userId: user.id, plan });
    return NextResponse.json({ error: "checkout_failed", message: error.message }, { status: 422 });
  }
}
