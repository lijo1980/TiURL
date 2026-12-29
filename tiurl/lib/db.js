import fs from "fs";
import path from "path";
import pg from "pg";

const globalForDatabase = globalThis;

function createPool() {
  return new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    max: Number(process.env.DATABASE_POOL_SIZE || 10),
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });
}

async function initialize(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id BIGSERIAL PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT,
      billing_phone TEXT,
      password_hash TEXT,
      plan TEXT NOT NULL DEFAULT 'free',
      role TEXT NOT NULL DEFAULT 'user',
      plan_renews_at TIMESTAMPTZ,
      email_verified_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL
    );

    CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS sessions_expiry_idx ON sessions(expires_at);

    CREATE TABLE IF NOT EXISTS links (
      code TEXT PRIMARY KEY,
      url TEXT,
      created_at TIMESTAMPTZ NOT NULL,
      expires_at TIMESTAMPTZ,
      plan TEXT NOT NULL,
      user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
      created_ip TEXT,
      revoke_token TEXT,
      clicks BIGINT NOT NULL DEFAULT 0,
      discarded_at TIMESTAMPTZ,
      discard_reason TEXT
    );

    CREATE INDEX IF NOT EXISTS links_user_created_idx ON links(user_id, created_at);
    CREATE INDEX IF NOT EXISTS links_ip_created_idx ON links(created_ip, created_at);
    CREATE INDEX IF NOT EXISTS links_expiry_idx ON links(expires_at);

    ALTER TABLE users ADD COLUMN IF NOT EXISTS name TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS billing_phone TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS plan_renews_at TIMESTAMPTZ;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user';
    ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL;

    UPDATE users
    SET role = CASE WHEN email = 'lijo@versalence.ai' THEN 'superadmin' ELSE 'user' END
    WHERE role IS DISTINCT FROM CASE WHEN email = 'lijo@versalence.ai' THEN 'superadmin' ELSE 'user' END;

    CREATE UNIQUE INDEX IF NOT EXISTS users_single_superadmin_idx ON users(role) WHERE role = 'superadmin';

    CREATE TABLE IF NOT EXISTS system_events (
      id BIGSERIAL PRIMARY KEY,
      source TEXT NOT NULL,
      event_key TEXT NOT NULL,
      message TEXT NOT NULL,
      context JSONB NOT NULL DEFAULT '{}'::jsonb,
      alerted_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS system_events_source_created_idx ON system_events(source, created_at);

    CREATE TABLE IF NOT EXISTS payment_plans (
      id BIGSERIAL PRIMARY KEY,
      provider TEXT NOT NULL,
      plan TEXT NOT NULL,
      external_id TEXT NOT NULL,
      currency TEXT NOT NULL,
      amount_cents INTEGER NOT NULL,
      tax_cents INTEGER NOT NULL,
      tax_country TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE(provider, plan, currency, amount_cents, tax_cents)
    );

    CREATE TABLE IF NOT EXISTS payment_subscriptions (
      id BIGSERIAL PRIMARY KEY,
      user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      provider TEXT NOT NULL,
      plan TEXT NOT NULL,
      provider_subscription_id TEXT NOT NULL UNIQUE,
      provider_customer_id TEXT,
      status TEXT NOT NULL,
      currency TEXT NOT NULL,
      amount_cents INTEGER NOT NULL,
      tax_cents INTEGER NOT NULL,
      tax_country TEXT,
      current_period_end TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS payment_subscriptions_user_idx ON payment_subscriptions(user_id, provider);

    CREATE TABLE IF NOT EXISTS payment_events (
      id BIGSERIAL PRIMARY KEY,
      provider TEXT NOT NULL,
      event_key TEXT NOT NULL,
      payload JSONB NOT NULL,
      processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE(provider, event_key)
    );

    CREATE TABLE IF NOT EXISTS api_keys (
      id BIGSERIAL PRIMARY KEY,
      user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      prefix TEXT NOT NULL,
      key_hash TEXT NOT NULL UNIQUE,
      created_at TIMESTAMPTZ NOT NULL,
      last_used_at TIMESTAMPTZ,
      revoked_at TIMESTAMPTZ
    );

    CREATE INDEX IF NOT EXISTS api_keys_user_idx ON api_keys(user_id);

    CREATE TABLE IF NOT EXISTS oauth_clients (
      client_id TEXT PRIMARY KEY,
      client_name TEXT NOT NULL,
      client_uri TEXT,
      redirect_uris JSONB NOT NULL,
      grant_types JSONB NOT NULL,
      response_types JSONB NOT NULL,
      scope TEXT NOT NULL,
      token_endpoint_auth_method TEXT NOT NULL,
      created_ip TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS oauth_clients_ip_created_idx ON oauth_clients(created_ip, created_at);

    CREATE TABLE IF NOT EXISTS oauth_authorization_codes (
      code_hash TEXT PRIMARY KEY,
      client_id TEXT NOT NULL REFERENCES oauth_clients(client_id) ON DELETE CASCADE,
      user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      redirect_uri TEXT NOT NULL,
      code_challenge TEXT NOT NULL,
      scope TEXT NOT NULL,
      resource TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      expires_at TIMESTAMPTZ NOT NULL,
      consumed_at TIMESTAMPTZ
    );

    CREATE INDEX IF NOT EXISTS oauth_codes_expiry_idx ON oauth_authorization_codes(expires_at);

    CREATE TABLE IF NOT EXISTS oauth_access_tokens (
      token_hash TEXT PRIMARY KEY,
      client_id TEXT NOT NULL REFERENCES oauth_clients(client_id) ON DELETE CASCADE,
      user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      scope TEXT NOT NULL,
      resource TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      expires_at TIMESTAMPTZ NOT NULL,
      last_used_at TIMESTAMPTZ,
      revoked_at TIMESTAMPTZ
    );

    CREATE INDEX IF NOT EXISTS oauth_access_user_idx ON oauth_access_tokens(user_id);
    CREATE INDEX IF NOT EXISTS oauth_access_expiry_idx ON oauth_access_tokens(expires_at);

    CREATE TABLE IF NOT EXISTS oauth_refresh_tokens (
      token_hash TEXT PRIMARY KEY,
      client_id TEXT NOT NULL REFERENCES oauth_clients(client_id) ON DELETE CASCADE,
      user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      scope TEXT NOT NULL,
      resource TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      expires_at TIMESTAMPTZ NOT NULL,
      revoked_at TIMESTAMPTZ
    );

    CREATE INDEX IF NOT EXISTS oauth_refresh_user_idx ON oauth_refresh_tokens(user_id);
    CREATE INDEX IF NOT EXISTS oauth_refresh_expiry_idx ON oauth_refresh_tokens(expires_at);

    CREATE TABLE IF NOT EXISTS otp_challenges (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      purpose TEXT NOT NULL,
      code_hash TEXT NOT NULL,
      password_hash TEXT,
      created_at TIMESTAMPTZ NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      consumed_at TIMESTAMPTZ
    );

    ALTER TABLE otp_challenges ADD COLUMN IF NOT EXISTS password_hash TEXT;

    CREATE INDEX IF NOT EXISTS otp_email_purpose_idx ON otp_challenges(email, purpose, created_at DESC);

    CREATE TABLE IF NOT EXISTS notifications (
      id BIGSERIAL PRIMARY KEY,
      dedupe_key TEXT NOT NULL UNIQUE,
      type TEXT NOT NULL,
      user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      link_code TEXT,
      send_after TIMESTAMPTZ NOT NULL,
      payload JSONB NOT NULL DEFAULT '{}'::jsonb,
      attempts INTEGER NOT NULL DEFAULT 0,
      sent_at TIMESTAMPTZ,
      locked_at TIMESTAMPTZ,
      last_error TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS notifications_pending_idx ON notifications(send_after) WHERE sent_at IS NULL;
    CREATE INDEX IF NOT EXISTS notifications_link_idx ON notifications(link_code);
  `);

  const { rows } = await pool.query("SELECT COUNT(*)::int AS count FROM links");
  const legacyFile = path.join(process.cwd(), "data", "links.json");

  if (rows[0].count === 0 && fs.existsSync(legacyFile)) {
    try {
      const legacyLinks = JSON.parse(fs.readFileSync(legacyFile, "utf8"));
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        for (const link of Object.values(legacyLinks)) {
          await client.query(
            `INSERT INTO links (
              code, url, created_at, expires_at, plan, created_ip, revoke_token, clicks
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            ON CONFLICT (code) DO NOTHING`,
            [
              link.code,
              link.url,
              link.createdAt,
              link.expiresAt,
              link.plan,
              link.createdIp,
              link.revokeToken,
              link.clicks,
            ]
          );
        }
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    } catch {
      // A malformed legacy file must not prevent the database from opening.
    }
  }
}

export async function getDb() {
  if (!globalForDatabase.__tiurlPgPool) {
    globalForDatabase.__tiurlPgPool = createPool();
  }
  if (!globalForDatabase.__tiurlPgReady) {
    globalForDatabase.__tiurlPgReady = initialize(globalForDatabase.__tiurlPgPool).catch((error) => {
      globalForDatabase.__tiurlPgReady = null;
      throw error;
    });
  }
  await globalForDatabase.__tiurlPgReady;
  return globalForDatabase.__tiurlPgPool;
}

export async function withTransaction(work) {
  const pool = await getDb();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
