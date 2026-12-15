import { NextResponse } from "next/server";
import { ApiAuthError, getRequestUser } from "@/lib/auth";
import {
  ANONYMOUS_PLAN,
  createLink,
  DAY_MS,
  HourlyRateLimitError,
  LinkLimitError,
  PLANS,
} from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(req) {
  let body = null;
  try {
    body = await req.json();
  } catch {
    body = null;
  }

  const url = typeof body?.url === "string" ? body.url.trim() : "";
  if (!url) {
    return NextResponse.json(
      { error: "missing_url", message: 'Send {"url": "https://…"} in the body.' },
      { status: 400 }
    );
  }

  let parsed = null;
  try {
    parsed = new URL(url);
  } catch {
    parsed = null;
  }
  if (!parsed || !/^https?:$/.test(parsed.protocol)) {
    return NextResponse.json(
      { error: "invalid_url", message: "Only http(s) URLs can be shortened." },
      { status: 400 }
    );
  }

  let user;
  try {
    user = await getRequestUser(req);
  } catch (error) {
    if (!(error instanceof ApiAuthError)) throw error;
    return NextResponse.json(
      { error: "unauthorized", message: "A valid bearer API key is required." },
      { status: 401 }
    );
  }
  const plan = user ? PLANS[user.plan] || PLANS.free : ANONYMOUS_PLAN;
  const ip = (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
  const validityMs = user ? plan.validityDays * DAY_MS : plan.validityHours * 60 * 60 * 1000;
  const proto = req.headers.get("x-forwarded-proto") || "http";
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "tiurl.in";
  const baseUrl = `${proto}://${host}`;

  try {
    const link = await createLink({
      url,
      userId: user?.id || null,
      createdIp: user ? null : ip,
      plan: user?.plan || "free",
      monthlyLimit: user ? plan.monthlyLimit : null,
      hourlyLimit: plan.hourlyLimit,
      validityMs,
      baseUrl,
    });

    return NextResponse.json(
      {
        ok: true,
        code: link.code,
        short: `${proto}://${host}/${link.code}`,
        target: url,
        created_at: link.createdAt.toISOString(),
        expires_at: link.expiresAt?.toISOString() || null,
        plan: user?.plan || "free",
        link_type: user ? "account" : "anonymous",
        revoke_token: link.revokeToken,
        quota: user ? { used: link.used, limit: plan.monthlyLimit } : null,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof HourlyRateLimitError) {
      return NextResponse.json(
        {
          error: "rate_limit_exceeded",
          used: error.used,
          limit: error.limit,
          retry_after: error.retryAfter,
          window: "hour",
          message: user
            ? `Your ${plan.name} plan allows ${error.limit} links per hour. Try again in ${error.retryAfter} seconds.`
            : `Anonymous visitors can create 5 links per hour. Try again in ${error.retryAfter} seconds.`,
        },
        { status: 429, headers: { "retry-after": String(error.retryAfter) } }
      );
    }
    if (!(error instanceof LinkLimitError)) throw error;
    return NextResponse.json(
      {
        error: "free_limit_reached",
        used: error.used,
        limit: error.limit,
        message: "Your Free account allows 100 links per rolling 30 days.",
        upgrade: {
          pro: "$2/mo · 2,000 URLs with 1-year validity",
          scale: "$5/mo · 5,000 URLs with lifetime validity",
        },
      },
      { status: 429 }
    );
  }
}
