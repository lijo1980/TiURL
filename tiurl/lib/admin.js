import { getDb } from "@/lib/db";

export const SUPERADMIN_EMAIL = "lijo@versalence.ai";
export const ACCOUNT_PERMISSIONS = ["shorten_url", "list_links", "revoke_link", "get_current_user"];
export const SUPERADMIN_PERMISSIONS = [...ACCOUNT_PERMISSIONS, "list_accounts", "get_admin_metrics"];

export class AdminAccessError extends Error {}

export function roleForEmail(email) {
  return typeof email === "string" && email.trim().toLowerCase() === SUPERADMIN_EMAIL ? "superadmin" : "user";
}

export function isSuperadmin(user) {
  return user?.role === "superadmin" && roleForEmail(user.email) === "superadmin";
}

export function permissionsForUser(user) {
  return isSuperadmin(user) ? SUPERADMIN_PERMISSIONS : ACCOUNT_PERMISSIONS;
}

function requireSuperadmin(user) {
  if (!isSuperadmin(user)) throw new AdminAccessError("Superadmin access required.");
}

function iso(value) {
  return value ? new Date(value).toISOString() : null;
}

export function currentUserPayload(user) {
  return {
    id: String(user.id),
    email: user.email,
    name: user.name || null,
    role: isSuperadmin(user) ? "superadmin" : "user",
    plan: user.plan,
    plan_renews_at: iso(user.plan_renews_at),
    permissions: permissionsForUser(user),
  };
}

export async function listAccounts(user, args = {}) {
  requireSuperadmin(user);
  const search = typeof args.search === "string" ? args.search.trim().slice(0, 254) : "";
  const limit = Math.min(100, Math.max(1, Math.trunc(Number(args.limit)) || 50));
  const offset = Math.max(0, Math.trunc(Number(args.offset)) || 0);
  const db = await getDb();
  const [accountsResult, countResult] = await Promise.all([
    db.query(
      `SELECT users.id, users.email, users.name, users.plan, users.role,
              users.email_verified_at, users.created_at,
              COUNT(DISTINCT links.code)::int AS link_count,
              COUNT(DISTINCT payment_subscriptions.id) FILTER (WHERE payment_subscriptions.status = 'active')::int AS active_subscriptions
       FROM users
       LEFT JOIN links ON links.user_id = users.id
       LEFT JOIN payment_subscriptions ON payment_subscriptions.user_id = users.id
       WHERE $1 = '' OR users.email ILIKE '%' || $1 || '%'
       GROUP BY users.id
       ORDER BY users.created_at DESC
       LIMIT $2 OFFSET $3`,
      [search, limit, offset]
    ),
    db.query(
      "SELECT COUNT(*)::int AS count FROM users WHERE $1 = '' OR email ILIKE '%' || $1 || '%'",
      [search]
    ),
  ]);
  return {
    accounts: accountsResult.rows.map((account) => ({
      id: String(account.id),
      email: account.email,
      name: account.name,
      role: account.role,
      plan: account.plan,
      email_verified_at: iso(account.email_verified_at),
      created_at: iso(account.created_at),
      link_count: account.link_count,
      active_subscriptions: account.active_subscriptions,
    })),
    pagination: { total: countResult.rows[0].count, limit, offset },
  };
}

export async function getAdminMetrics(user) {
  requireSuperadmin(user);
  const db = await getDb();
  const [accountsResult, linksResult, billingResult, revenueResult, providersResult] = await Promise.all([
    db.query(
      `SELECT COUNT(*)::int AS total,
              COUNT(*) FILTER (WHERE email_verified_at IS NOT NULL)::int AS verified,
              COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '30 days')::int AS new_last_30_days,
              COUNT(*) FILTER (WHERE plan = 'free')::int AS free,
              COUNT(*) FILTER (WHERE plan = 'pro')::int AS pro,
              COUNT(*) FILTER (WHERE plan = 'scale')::int AS scale,
              COUNT(*) FILTER (WHERE role = 'superadmin')::int AS superadmins
       FROM users`
    ),
    db.query(
      `SELECT COUNT(*)::int AS total,
              COUNT(*) FILTER (WHERE user_id IS NULL OR plan = 'free')::int AS free_generated,
              COUNT(*) FILTER (WHERE user_id IS NULL)::int AS anonymous,
              COUNT(*) FILTER (WHERE user_id IS NOT NULL AND plan = 'free')::int AS free,
              COUNT(*) FILTER (WHERE plan = 'pro')::int AS pro,
              COUNT(*) FILTER (WHERE plan = 'scale')::int AS scale,
              COUNT(*) FILTER (WHERE discarded_at IS NULL AND (expires_at IS NULL OR expires_at > NOW()))::int AS active,
              COUNT(*) FILTER (WHERE discard_reason = 'expired')::int AS expired,
              COUNT(*) FILTER (WHERE discard_reason = 'revoked')::int AS revoked,
              COALESCE(SUM(clicks), 0)::bigint AS clicks
       FROM links`
    ),
    db.query(
      `SELECT COUNT(*)::int AS total_subscriptions,
              COUNT(*) FILTER (WHERE status = 'active')::int AS active_subscriptions,
              COUNT(DISTINCT user_id) FILTER (WHERE status = 'active')::int AS paying_customers,
              COUNT(*) FILTER (WHERE status IN ('created', 'authenticated', 'pending'))::int AS pending_subscriptions
       FROM payment_subscriptions`
    ),
    db.query(
      `SELECT currency,
              SUM(amount_cents)::bigint AS gross_cents,
              SUM(tax_cents)::bigint AS tax_cents,
              SUM(amount_cents - tax_cents)::bigint AS net_cents
       FROM payment_subscriptions WHERE status = 'active'
       GROUP BY currency ORDER BY currency`
    ),
    db.query(
      `SELECT provider, plan, currency, COUNT(*)::int AS subscriptions,
              SUM(amount_cents)::bigint AS gross_cents
       FROM payment_subscriptions WHERE status = 'active'
       GROUP BY provider, plan, currency ORDER BY provider, plan, currency`
    ),
  ]);

  const accounts = accountsResult.rows[0];
  const links = linksResult.rows[0];
  const billing = billingResult.rows[0];
  return {
    generated_at: new Date().toISOString(),
    customers: {
      total: accounts.total,
      verified: accounts.verified,
      new_last_30_days: accounts.new_last_30_days,
      by_plan: { free: accounts.free, pro: accounts.pro, scale: accounts.scale },
      superadmins: accounts.superadmins,
    },
    urls: {
      total: links.total,
      free_generated: links.free_generated,
      active: links.active,
      expired: links.expired,
      revoked: links.revoked,
      clicks: Number(links.clicks),
      by_plan: {
        anonymous: links.anonymous,
        free: links.free,
        pro: links.pro,
        scale: links.scale,
      },
    },
    billing: {
      total_subscriptions: billing.total_subscriptions,
      active_subscriptions: billing.active_subscriptions,
      paying_customers: billing.paying_customers,
      pending_subscriptions: billing.pending_subscriptions,
      monthly_recurring_revenue: revenueResult.rows.map((row) => ({
        currency: row.currency,
        gross_cents: Number(row.gross_cents),
        tax_cents: Number(row.tax_cents),
        net_cents: Number(row.net_cents),
      })),
      active_by_provider: providersResult.rows.map((row) => ({
        provider: row.provider,
        plan: row.plan,
        currency: row.currency,
        subscriptions: row.subscriptions,
        gross_cents: Number(row.gross_cents),
      })),
    },
  };
}
