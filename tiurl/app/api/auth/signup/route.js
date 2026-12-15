import { NextResponse } from "next/server";
import { hashPassword, normalizeEmail } from "@/lib/auth";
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
  const password = typeof body?.password === "string" ? body.password : "";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: "invalid_email", message: "Enter a valid email address." },
      { status: 400 }
    );
  }
  if (password.length < 8 || password.length > 128) {
    return NextResponse.json(
      { error: "invalid_password", message: "Password must be between 8 and 128 characters." },
      { status: 400 }
    );
  }

  let challenge = null;
  try {
    challenge = await createOtpChallenge(email, "signup", { passwordHash: hashPassword(password) });
    await sendOtpEmail({ email, code: challenge.code, purpose: "signup" });
    return NextResponse.json(
      { ok: true, pending_verification: true, email, expires_in: 600 },
      { status: 202 }
    );
  } catch (error) {
    if (challenge) await deleteOtpChallenge(challenge.id).catch(() => {});
    if (error instanceof OtpError) {
      return NextResponse.json({ error: error.code, message: error.message }, { status: error.status });
    }
    await reportError("smtp:registration", error, { eventKey: "registration-otp" });
    return NextResponse.json(
      { error: "email_unavailable", message: "Could not send the registration OTP. Try again shortly." },
      { status: 503 }
    );
  }
}
