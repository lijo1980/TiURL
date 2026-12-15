import crypto from "crypto";
import pg from "pg";
import { sendAlertEmail } from "./email.mjs";

function getPool() {
  if (!globalThis.__tiurlMonitoringPool) {
    globalThis.__tiurlMonitoringPool = new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      max: 2,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    });
  }
  return globalThis.__tiurlMonitoringPool;
}

export async function reportError(source, error, context = {}) {
  const message = String(error?.message || error || "Unknown error").slice(0, 1000);
  const eventKey = context.eventKey || crypto.createHash("sha256").update(`${source}:${message}`).digest("hex");
  try {
    const db = getPool();
    await db.query(
      "INSERT INTO system_events (source, event_key, message, context) VALUES ($1, $2, $3, $4::jsonb)",
      [source, eventKey, message, JSON.stringify(context)]
    );
    console.error(`${source}: ${message}`);

    const { rows } = await db.query(
      `SELECT id FROM system_events
       WHERE source = $1 AND event_key = $2 AND alerted_at IS NOT NULL
         AND created_at > NOW() - INTERVAL '15 minutes'
       ORDER BY id DESC LIMIT 1`,
      [source, eventKey]
    );
    if (rows.length > 0 || source.startsWith("smtp")) return;

    await sendAlertEmail({ source, message, eventKey });
    await db.query("UPDATE system_events SET alerted_at = NOW() WHERE source = $1 AND event_key = $2", [source, eventKey]);
  } catch (monitoringError) {
    console.error(`Monitoring failure: ${monitoringError.message}`);
  }
}
