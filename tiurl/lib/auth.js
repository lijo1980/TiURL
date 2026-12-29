import crypto from "crypto";
import { roleForEmail } from "@/lib/admin";
import { getDb } from "@/lib/db";

export const SESSION_COOKIE = "tiurl_session";
export const SESSION_MAX_AGE = 30 * 24 * 60 * 60;

export function normalizeEmail(email) {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored) return false;
  const [salt, expectedHex] = stored.split(":");
  if (!salt || !expectedHex) return false;
  const expected = Buffer.from(expectedHex, "hex");
  const actual = crypto.scryptSync(password, salt, expected.length);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

export async function createAccount(email, password) {
  const db = await getDb();
  const { rows } = await db.query(
    `INSERT INTO users (email, password_hash, plan, role, created_at)
     VALUES ($1, $2, 'free', $3, NOW())
     ON CONFLICT (email) DO NOTHING
     RETURNING id, email, plan, role`,
    [email, hashPassword(password), roleForEmail(email)]
  );
  return rows[0] || null;
}

export async function verifyLogin(email, password) {
  const db = await getDb();
  const { rows } = await db.query("SELECT * FROM users WHERE email = $1", [email]);
  if (!rows[0] || !verifyPassword(password, rows[0].password_hash)) return null;
  return { id: rows[0].id, email: rows[0].email, plan: rows[0].plan, role: rows[0].role };
}

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId) {
  const db = await getDb();
  const token = crypto.randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE * 1000);
  await db.query("DELETE FROM sessions WHERE expires_at <= NOW()");
  await db.query(
    "INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES ($1, $2, NOW(), $3)",
    [hashToken(token), userId, expiresAt]
  );
  return { token, expiresAt };
}

export async function getSessionUser(req) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const db = await getDb();
  const { rows } = await db.query(
    `SELECT users.id, users.email, users.name, users.billing_phone, users.plan, users.role, users.plan_renews_at
     FROM sessions JOIN users ON users.id = sessions.user_id
     WHERE sessions.token_hash = $1 AND sessions.expires_at > NOW()`,
    [hashToken(token)]
  );
  return rows[0] || null;
}

export async function destroySession(req) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return;
  const db = await getDb();
  await db.query("DELETE FROM sessions WHERE token_hash = $1", [hashToken(token)]);
}

function useSecureCookie(req) {
  return req.nextUrl.protocol === "https:" || req.headers.get("x-forwarded-proto") === "https";
}

export class ApiAuthError extends Error {}

export async function createApiKey(userId, name = "Default") {
  const db = await getDb();
  const key = `sk_live_${crypto.randomBytes(24).toString("base64url")}`;
  const { rows } = await db.query(
    `INSERT INTO api_keys (user_id, name, prefix, key_hash, created_at)
     VALUES ($1, $2, $3, $4, NOW())
     RETURNING id, name, prefix, created_at`,
    [userId, name.slice(0, 60) || "Default", key.slice(0, 16), hashToken(key)]
  );
  return { ...rows[0], key };
}

export async function getApiUser(req) {
  const authorization = req.headers.get("authorization") || "";
  const directKey = req.headers.get("api-key") || req.headers.get("x-api-key") || "";
  if (!authorization && !directKey) return null;
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  const apiKey = directKey || match?.[1];
  if (!apiKey) return null;
  const db = await getDb();
  const { rows } = await db.query(
    `UPDATE api_keys SET last_used_at = NOW()
     WHERE key_hash = $1 AND revoked_at IS NULL
     RETURNING user_id`,
    [hashToken(apiKey)]
  );
  if (!rows[0]) return null;
  const user = await db.query("SELECT id, email, name, billing_phone, plan, role, plan_renews_at FROM users WHERE id = $1", [rows[0].user_id]);
  return user.rows[0] || null;
}

export async function getRequestUser(req) {
  if (req.headers.has("authorization") || req.headers.has("api-key") || req.headers.has("x-api-key")) {
    const user = await getApiUser(req);
    if (!user) throw new ApiAuthError("Invalid API key");
    return user;
  }
  return getSessionUser(req);
}

export function setSessionCookie(response, token, req) {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: useSecureCookie(req),
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export function clearSessionCookie(response, req) {
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: useSecureCookie(req),
    path: "/",
    maxAge: 0,
  });
}
