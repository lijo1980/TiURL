import { NextResponse } from "next/server";
import {
  createSession,
  normalizeEmail,
  setSessionCookie,
  verifyLogin,
} from "@/lib/auth";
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
  const password = typeof body?.password === "string" ? body.password : "";
  if (!email || !password || email.length > 254 || password.length > 128) {
    return NextResponse.json(
      { error: "invalid_input", message: "Enter your email and password." },
      { status: 400 }
    );
  }

  const user = await verifyLogin(email, password);
  if (!user) {
    return NextResponse.json(
      { error: "invalid_credentials", message: "Email or password is incorrect." },
      { status: 401 }
    );
  }

  const plan = PLANS[user.plan] || PLANS.free;
  const used = await countLinks({
    userId: user.id,
    since: new Date(Date.now() - 30 * DAY_MS),
  });
  const session = await createSession(user.id);
  const response = NextResponse.json({ user, quota: { used, limit: plan.monthlyLimit } });
  setSessionCookie(response, session.token, req);
  return response;
}
