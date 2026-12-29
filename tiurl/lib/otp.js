import crypto from "crypto";
import { roleForEmail } from "@/lib/admin";
import { getDb, withTransaction } from "@/lib/db";

export class OtpError extends Error {
  constructor(code, message, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

function hashCode(code) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(code, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

function codeMatches(code, stored) {
  const [salt, expectedHex] = stored.split(":");
  const expected = Buffer.from(expectedHex, "hex");
  const actual = crypto.scryptSync(code, salt, expected.length);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

export async function createOtpChallenge(email, purpose, { passwordHash = null } = {}) {
  const id = crypto.randomUUID();
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  const now = new Date();

  await withTransaction(async (client) => {
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`otp:${email}`]);
    const { rows: users } = await client.query("SELECT id FROM users WHERE email = $1", [email]);
    if (purpose === "signup" && users.length > 0) {
      throw new OtpError("account_exists", "An account already uses this email. Log in instead.", 409);
    }
    if (purpose === "login" && users.length === 0) {
      throw new OtpError("account_not_found", "No account uses this email. Sign up first.", 404);
    }

    const { rows: recent } = await client.query(
      `SELECT created_at FROM otp_challenges
       WHERE email = $1 AND purpose = $2 AND created_at > $3
       ORDER BY created_at DESC`,
      [email, purpose, new Date(now.getTime() - 60 * 60 * 1000)]
    );
    if (recent.length >= 5) {
      throw new OtpError("otp_rate_limited", "Too many OTP requests. Try again in an hour.", 429);
    }
    if (recent[0] && new Date(recent[0].created_at).getTime() > now.getTime() - 60_000) {
      throw new OtpError("otp_rate_limited", "Wait 60 seconds before requesting another OTP.", 429);
    }

    await client.query(
      `INSERT INTO otp_challenges (id, email, purpose, code_hash, password_hash, created_at, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [id, email, purpose, hashCode(code), passwordHash, now, new Date(now.getTime() + 10 * 60 * 1000)]
    );
  });

  return { id, code };
}

export async function deleteOtpChallenge(id) {
  const db = await getDb();
  await db.query("DELETE FROM otp_challenges WHERE id = $1", [id]);
}

export async function verifyOtp(email, purpose, code) {
  const result = await withTransaction(async (client) => {
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`otp:${email}`]);
    const { rows } = await client.query(
      `SELECT * FROM otp_challenges
       WHERE email = $1 AND purpose = $2 AND consumed_at IS NULL
       ORDER BY created_at DESC LIMIT 1`,
      [email, purpose]
    );
    const challenge = rows[0];
    if (!challenge || new Date(challenge.expires_at) <= new Date() || challenge.attempts >= 5) {
      return { error: new OtpError("invalid_otp", "OTP is invalid or expired. Request a new code.") };
    }
    if (!codeMatches(code, challenge.code_hash)) {
      await client.query("UPDATE otp_challenges SET attempts = attempts + 1 WHERE id = $1", [challenge.id]);
      return { error: new OtpError("invalid_otp", "OTP is invalid or expired.") };
    }

    let user;
    if (purpose === "signup") {
      if (!challenge.password_hash) {
        return { error: new OtpError("password_required", "Create your registration with an email and password first.") };
      }
      const inserted = await client.query(
        `INSERT INTO users (email, password_hash, plan, role, email_verified_at, created_at)
         VALUES ($1, $2, 'free', $3, NOW(), NOW())
         ON CONFLICT (email) DO NOTHING
         RETURNING id, email, plan, role`,
        [email, challenge.password_hash, roleForEmail(email)]
      );
      if (inserted.rows.length === 0) {
        return { error: new OtpError("account_exists", "An account already uses this email. Log in instead.", 409) };
      }
      user = inserted.rows[0];
    } else {
      const existing = await client.query(
        `UPDATE users SET email_verified_at = COALESCE(email_verified_at, NOW())
         WHERE email = $1 RETURNING id, email, plan, role`,
        [email]
      );
      if (existing.rows.length === 0) {
        return { error: new OtpError("account_not_found", "No account uses this email. Sign up first.", 404) };
      }
      user = existing.rows[0];
    }

    await client.query("UPDATE otp_challenges SET consumed_at = NOW() WHERE id = $1", [challenge.id]);
    await client.query(
      "DELETE FROM otp_challenges WHERE email = $1 AND purpose = $2 AND id <> $3",
      [email, purpose, challenge.id]
    );
    return { user };
  });

  if (result.error) throw result.error;
  return result.user;
}
