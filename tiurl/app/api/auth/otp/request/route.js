import { NextResponse } from "next/server";
import { normalizeEmail } from "@/lib/auth";
import { sendOtpEmail } from "@/lib/email.mjs";
import { createOtpChallenge, deleteOtpChallenge, OtpError } from "@/lib/otp";
import { reportError } from "@/lib/monitoring.mjs";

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
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: "invalid_email", message: "Enter a valid email address." },
      { status: 400 }
    );
  }

  if (purpose === "signup") {
    return NextResponse.json(
      { error: "password_required", message: "Register with your email and password first, then verify the OTP." },
      { status: 400 }
    );
  }

  let challenge = null;
  try {
    challenge = await createOtpChallenge(email, purpose);
    await sendOtpEmail({ email, code: challenge.code, purpose });
    return NextResponse.json({ ok: true, email, expires_in: 600 }, { status: 202 });
  } catch (error) {
    if (challenge) await deleteOtpChallenge(challenge.id).catch(() => {});
    if (error instanceof OtpError) {
      return NextResponse.json({ error: error.code, message: error.message }, { status: error.status });
    }
    await reportError("smtp:login-otp", error, { eventKey: "login-otp" });
    return NextResponse.json(
      { error: "email_unavailable", message: "Could not send the OTP email. Try again shortly." },
      { status: 503 }
    );
  }
}
