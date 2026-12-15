import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { purgeExpired } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(req) {
  const user = await getSessionUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  await purgeExpired();
  const db = await getDb();
  const origin = `${req.headers.get("x-forwarded-proto") || "http"}://${req.headers.get("x-forwarded-host") || req.headers.get("host") || "www.tiurl.in"}`;

  const [statsResult, linksResult, paymentsResult] = await Promise.all([
    db.query(
      `SELECT
         COUNT(*)::int AS total,
         COUNT(*) FILTER (WHERE discarded_at IS NULL AND (expires_at IS NULL OR expires_at > NOW()))::int AS active,
         COUNT(*) FILTER (WHERE discarded_at IS NULL AND expires_at > NOW() AND expires_at <= NOW() + INTERVAL '7 days')::int AS expiring,
         COALESCE(SUM(clicks), 0)::bigint AS hits
       FROM links WHERE user_id = $1`,
      [user.id]
    ),
    db.query(
      `SELECT code, url, created_at, expires_at, plan, clicks, discarded_at, discard_reason
       FROM links WHERE user_id = $1 ORDER BY created_at DESC LIMIT 200`,
      [user.id]
    ),
    db.query(
      `SELECT provider, plan, provider_subscription_id, status, currency, amount_cents,
              tax_cents, tax_country, current_period_end, created_at
       FROM payment_subscriptions WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50`,
      [user.id]
    ),
  ]);

  const stats = statsResult.rows[0];
  return NextResponse.json({
    user,
    stats: {
      total: stats.total,
      active: stats.active,
      expiring: stats.expiring,
      hits: Number(stats.hits),
    },
    links: linksResult.rows.map((link) => ({
      code: link.code,
      short: `${origin}/${link.code}`,
      target: link.url,
      created_at: new Date(link.created_at).toISOString(),
      expires_at: link.expires_at ? new Date(link.expires_at).toISOString() : null,
      plan: link.plan,
      clicks: Number(link.clicks),
      status: link.discard_reason || "active",
    })),
    payments: paymentsResult.rows.map((payment) => ({
      ...payment,
      current_period_end: payment.current_period_end ? new Date(payment.current_period_end).toISOString() : null,
      created_at: new Date(payment.created_at).toISOString(),
    })),
  });
}
