import pg from "pg";
import { sendNotificationEmail } from "../lib/email.mjs";
import { reportError } from "../lib/monitoring.mjs";

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 4,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

async function scheduleNotifications() {
  await pool.query(`
    INSERT INTO notifications (dedupe_key, type, user_id, link_code, send_after, payload)
    SELECT
      'link_expiring:' || code,
      'link_expiring',
      user_id,
      code,
      expires_at - INTERVAL '24 hours',
      jsonb_build_object('expiresAt', expires_at)
    FROM links
    WHERE user_id IS NOT NULL AND discarded_at IS NULL AND expires_at IS NOT NULL AND expires_at > NOW()
    ON CONFLICT (dedupe_key) DO NOTHING;

    INSERT INTO notifications (dedupe_key, type, user_id, link_code, send_after, payload)
    SELECT
      'link_expired:' || code,
      'link_expired',
      user_id,
      code,
      discarded_at,
      jsonb_build_object('expiresAt', expires_at)
    FROM links
    WHERE user_id IS NOT NULL AND discard_reason = 'expired'
    ON CONFLICT (dedupe_key) DO NOTHING;

    INSERT INTO notifications (dedupe_key, type, user_id, send_after, payload)
    SELECT
      'subscription_renewing:' || id || ':' || plan_renews_at,
      'subscription_renewing',
      id,
      plan_renews_at - INTERVAL '3 days',
      jsonb_build_object('plan', plan, 'renewsAt', plan_renews_at)
    FROM users
    WHERE plan IN ('pro', 'scale') AND plan_renews_at IS NOT NULL
    ON CONFLICT (dedupe_key) DO NOTHING;

    INSERT INTO notifications (dedupe_key, type, user_id, send_after, payload)
    SELECT
      'subscription_renewal:' || id || ':' || plan_renews_at,
      'subscription_renewal',
      id,
      plan_renews_at,
      jsonb_build_object('plan', plan, 'renewsAt', plan_renews_at)
    FROM users
    WHERE plan IN ('pro', 'scale') AND plan_renews_at IS NOT NULL
    ON CONFLICT (dedupe_key) DO NOTHING;
  `);
}

async function claimJobs() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query(`
      WITH due AS (
        SELECT id FROM notifications
        WHERE sent_at IS NULL AND send_after <= NOW()
          AND (locked_at IS NULL OR locked_at < NOW() - INTERVAL '10 minutes')
        ORDER BY send_after, id
        FOR UPDATE SKIP LOCKED
        LIMIT 10
      )
      UPDATE notifications AS jobs
      SET locked_at = NOW(), attempts = attempts + 1
      FROM due
      WHERE jobs.id = due.id
      RETURNING jobs.*
    `);
    await client.query("COMMIT");
    return rows;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function processJobs() {
  const jobs = await claimJobs();
  for (const job of jobs) {
    try {
      const { rows } = await pool.query("SELECT email FROM users WHERE id = $1", [job.user_id]);
      if (!rows[0]) throw new Error("Notification account no longer exists");
      await sendNotificationEmail({ job, email: rows[0].email });
      await pool.query(
        "UPDATE notifications SET sent_at = NOW(), locked_at = NULL, payload = '{}'::jsonb, last_error = NULL WHERE id = $1",
        [job.id]
      );
      console.log(`Sent ${job.type} notification ${job.id}`);
    } catch (error) {
      await pool.query(
        `UPDATE notifications
         SET locked_at = NULL, last_error = $2,
             send_after = NOW() + LEAST(attempts, 10) * INTERVAL '1 minute'
         WHERE id = $1`,
        [job.id, String(error.message || error).slice(0, 1000)]
      );
      await reportError("worker:notification", error, { eventKey: `notification:${job.id}:${job.type}`, jobId: job.id });
    }
  }
}

async function tick() {
  try {
    await scheduleNotifications();
    await processJobs();
  } catch (error) {
    await reportError("worker:scheduler", error);
  }
}

await tick();
const interval = setInterval(tick, 30_000);

async function shutdown() {
  clearInterval(interval);
  await pool.end();
  process.exit(0);
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
