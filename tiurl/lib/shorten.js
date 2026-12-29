import {
  ANONYMOUS_PLAN,
  createLink,
  DAY_MS,
  HourlyRateLimitError,
  LinkLimitError,
  PLANS,
} from "@/lib/store";

export async function createShortUrl({ url: input, user, req }) {
  const url = typeof input === "string" ? input.trim() : "";
  if (!url) {
    return {
      status: 400,
      data: { error: "missing_url", message: 'Send {"url": "https://…"} in the body.' },
    };
  }

  let parsed = null;
  try {
    parsed = new URL(url);
  } catch {
    parsed = null;
  }
  if (!parsed || !/^https?:$/.test(parsed.protocol)) {
    return {
      status: 400,
      data: { error: "invalid_url", message: "Only http(s) URLs can be shortened." },
    };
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

    return {
      status: 201,
      data: {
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
    };
  } catch (error) {
    if (error instanceof HourlyRateLimitError) {
      return {
        status: 429,
        headers: { "retry-after": String(error.retryAfter) },
        data: {
          error: "rate_limit_exceeded",
          used: error.used,
          limit: error.limit,
          retry_after: error.retryAfter,
          window: "hour",
          message: user
            ? `Your ${plan.name} plan allows ${error.limit} links per hour. Try again in ${error.retryAfter} seconds.`
            : `Anonymous visitors can create 5 links per hour. Try again in ${error.retryAfter} seconds.`,
        },
      };
    }
    if (!(error instanceof LinkLimitError)) throw error;
    return {
      status: 429,
      data: {
        error: "free_limit_reached",
        used: error.used,
        limit: error.limit,
        message: "Your Free account allows 100 links per rolling 30 days.",
        upgrade: {
          pro: "$2/mo · 2,000 URLs with 1-year validity",
          scale: "$5/mo · 5,000 URLs with lifetime validity",
        },
      },
    };
  }
}
