import crypto from "crypto";
import { getDb, withTransaction } from "@/lib/db";

export const DAY_MS = 24 * 60 * 60 * 1000;
export const PLANS = {
  free: { name: "Free", price: 0, monthlyLimit: 100, hourlyLimit: 10, validityDays: 30 },
  pro: { name: "Pro", price: 2, monthlyLimit: 2000, hourlyLimit: 100, validityDays: 365 },
  scale: { name: "Scale", price: 5, monthlyLimit: 5000, hourlyLimit: 500, validityDays: 0 },
};
export const ANONYMOUS_PLAN = {
  name: "Anonymous",
  hourlyLimit: 5,
  validityHours: 48,
};

const ALPHABET = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function genCode(len = 6) {
  let code = "";
  for (let i = 0; i < len; i += 1) {
    code += ALPHABET[crypto.randomInt(ALPHABET.length)];
  }
  return code;
}

export async function purgeExpired() {
  const db = await getDb();
  await db.query(`
    UPDATE links
    SET url = NULL, revoke_token = NULL, discarded_at = expires_at, discard_reason = 'expired'
    WHERE discarded_at IS NULL AND expires_at IS NOT NULL AND expires_at <= NOW()
  `);
  await db.query("DELETE FROM sessions WHERE expires_at <= NOW()");
  await db.query("DELETE FROM otp_challenges WHERE expires_at <= NOW()");
}

export async function countLinks({ userId = null, ip = null, since, client = null }) {
  const db = client || await getDb();
  const userLinks = Boolean(userId);
  const where = userLinks ? "user_id = $1" : "user_id IS NULL AND created_ip = $1";
  const identity = userLinks ? userId : ip;
  const { rows } = await db.query(
    `SELECT COUNT(*)::int AS count FROM links WHERE ${where} AND created_at > $2`,
    [identity, since]
  );
  return rows[0].count;
}

export class LinkLimitError extends Error {
  constructor(used, limit) {
    super("Link quota exceeded");
    this.used = used;
    this.limit = limit;
  }
}

export class HourlyRateLimitError extends Error {
  constructor(used, limit, retryAfter) {
    super("Hourly creation limit exceeded");
    this.used = used;
    this.limit = limit;
    this.retryAfter = retryAfter;
  }
}

export async function createLink({ url, userId = null, createdIp = null, plan, monthlyLimit, hourlyLimit, validityMs, baseUrl }) {
  await purgeExpired();
  const now = Date.now();
  const createdAt = new Date(now);
  const expiresAt = validityMs > 0 ? new Date(now + validityMs) : null;
  const revokeToken = crypto.randomBytes(12).toString("hex");

  return withTransaction(async (client) => {
    let used = null;
    if (monthlyLimit || hourlyLimit) {
      const identity = userId ? `user:${userId}` : `ip:${createdIp}`;
      await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [identity]);

      if (monthlyLimit) {
        const since = new Date(now - 30 * DAY_MS);
        used = await countLinks({ userId, ip: createdIp, since, client });
        if (used >= monthlyLimit) throw new LinkLimitError(used, monthlyLimit);
      }

      if (hourlyLimit) {
        const since = new Date(now - 60 * 60 * 1000);
        const hourlyUsed = await countLinks({ userId, ip: createdIp, since, client });
        if (hourlyUsed >= hourlyLimit) {
          const where = userId ? "user_id = $1" : "user_id IS NULL AND created_ip = $1";
          const { rows } = await client.query(
            `SELECT created_at FROM links WHERE ${where} AND created_at > $2 ORDER BY created_at ASC LIMIT 1`,
            [userId || createdIp, since]
          );
          const retryAfter = Math.max(1, Math.ceil((new Date(rows[0].created_at).getTime() + 60 * 60 * 1000 - now) / 1000));
          throw new HourlyRateLimitError(hourlyUsed, hourlyLimit, retryAfter);
        }
      }
    }

    for (let attempt = 0; attempt < 20; attempt += 1) {
      const code = genCode();
      const { rows } = await client.query(
        `INSERT INTO links (
          code, url, created_at, expires_at, plan, user_id, created_ip, revoke_token, clicks
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 0)
        ON CONFLICT (code) DO NOTHING
        RETURNING code`,
        [code, url, createdAt, expiresAt, plan, userId, createdIp, revokeToken]
      );
      if (rows.length > 0) {
        const code = rows[0].code;
        if (userId) {
          await client.query(
            `INSERT INTO notifications (dedupe_key, type, user_id, link_code, send_after, payload)
             VALUES ($1, 'new_link', $2, $3, NOW(), $4::jsonb)
             ON CONFLICT (dedupe_key) DO NOTHING`,
            [
              `new_link:${code}`,
              userId,
              code,
              JSON.stringify({
                short: `${baseUrl}/${code}`,
                target: url,
                expiresAt: expiresAt?.toISOString() || null,
              }),
            ]
          );
        }
        return { code, used: used === null ? null : used + 1, createdAt, expiresAt, revokeToken };
      }
    }

    throw new Error("Could not allocate a short code");
  });
}

export async function getLink(code) {
  await purgeExpired();
  const db = await getDb();
  const { rows } = await db.query("SELECT * FROM links WHERE code = $1", [code]);
  return rows[0] || null;
}

export async function incrementClicks(code) {
  const db = await getDb();
  return db.query(`
    UPDATE links SET clicks = clicks + 1
    WHERE code = $1 AND discarded_at IS NULL AND url IS NOT NULL
  `, [code]);
}

export async function discardLink(code, reason = "revoked") {
  const db = await getDb();
  await db.query(`
    UPDATE links
    SET url = NULL, revoke_token = NULL, discarded_at = NOW(), discard_reason = $2
    WHERE code = $1
  `, [code, reason]);
}
