import { NextResponse } from "next/server";
import { createSession, normalizeEmail, setSessionCookie } from "@/lib/auth";
import { OtpError, verifyOtp } from "@/lib/otp";
import { countLinks, DAY_MS, PLANS } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    body = null;
  }

  const email = normalizeEmail(body?.email);
  const purpose = body?.mode === "signup" ? "signup" : "login";
  const code = typeof body?.code === "string" ? body.code.trim() : "";
  if (!email || !/^\d{6}$/.test(code)) {
    return NextResponse.json(
      { error: "invalid_input", message: "Enter your email and 6-digit OTP." },
      { status: 400 }
    );
  }

  try {
    const user = await verifyOtp(email, purpose, code);
    const plan = PLANS[user.plan] || PLANS.free;
    const used = await countLinks({ userId: user.id, since: new Date(Date.now() - 30 * DAY_MS) });
    const session = await createSession(user.id);
    const response = NextResponse.json({ user, quota: { used, limit: plan.monthlyLimit } });
    setSessionCookie(response, session.token, req);
    return response;
  } catch (error) {
    if (!(error instanceof OtpError)) throw error;
    return NextResponse.json({ error: error.code, message: error.message }, { status: error.status });
  }
}
