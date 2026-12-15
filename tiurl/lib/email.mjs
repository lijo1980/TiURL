import nodemailer from "nodemailer";

let transporter;

function getTransporter() {
  if (transporter) return transporter;
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS) {
    throw new Error("SMTP is not configured");
  }
  const port = Number(SMTP_PORT);
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    requireTLS: port === 587,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  return transporter;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

async function deliver({ to, subject, title, lines }) {
  const text = `${title}\n\n${lines.join("\n")}\n\n— TiURL\n`;
  const html = `<!doctype html><html><body style="margin:0;background:#0a0e14;padding:32px;font-family:Arial,sans-serif;color:#f5f8fc"><div style="max-width:560px;margin:auto;border:1px solid #35485d;border-radius:14px;padding:28px;background:#17212e"><div style="color:#46e6cf;font-size:12px;letter-spacing:2px;font-weight:bold">TIURL.IN</div><h1 style="font-size:24px;line-height:1.3;color:#fff">${escapeHtml(title)}</h1>${lines.map((line) => `<p style="font-size:15px;line-height:1.65;color:#b3c1d1">${escapeHtml(line)}</p>`).join("")}<p style="font-size:13px;color:#8ea2b7">— TiURL</p></div></body></html>`;
  return getTransporter().sendMail({
    from: process.env.EMAIL_FROM || `TiURL <${process.env.SMTP_USER}>`,
    to,
    subject,
    text,
    html,
  });
}

export async function sendOtpEmail({ email, code, purpose }) {
  const action = purpose === "signup" ? "registration" : "login";
  await deliver({
    to: email,
    subject: `${code} is your TiURL ${action} code`,
    title: `Your TiURL ${action} code is ${code}`,
    lines: ["Enter this code within 10 minutes.", "If you did not request this code, you can ignore this email."],
  });
}

export async function sendAlertEmail({ source, message, eventKey }) {
  await deliver({
    to: process.env.ALERT_EMAIL || process.env.SMTP_USER,
    subject: `TiURL alert: ${source}`,
    title: `TiURL operational alert: ${source}`,
    lines: [`Error: ${message}`, `Event key: ${eventKey}`, "This alert is rate-limited to avoid repeated notifications for the same failure."],
  });
}

export async function sendNotificationEmail({ job, email }) {
  const payload = job.payload || {};
  if (job.type === "new_link") {
    await deliver({
      to: email,
      subject: `Your new TiURL link is ready: ${payload.short}`,
      title: "Your new short link is ready.",
      lines: [`Short URL: ${payload.short}`, `Destination: ${payload.target}`, `Valid until: ${payload.expiresAt || "no expiry"}`],
    });
    return;
  }
  if (job.type === "link_expiring") {
    await deliver({
      to: email,
      subject: `TiURL link ${job.link_code} expires in 24 hours`,
      title: "Your short link expires in 24 hours.",
      lines: [`Link code: ${job.link_code}`, `Expires at: ${payload.expiresAt}`, "Create a new link before expiry if the destination must remain available."],
    });
    return;
  }
  if (job.type === "link_expired") {
    await deliver({
      to: email,
      subject: `TiURL link ${job.link_code} has expired`,
      title: "Your short link has expired.",
      lines: [`Link code: ${job.link_code}`, `Expired at: ${payload.expiresAt}`, "The destination was discarded and the short URL now returns 410 Gone."],
    });
    return;
  }
  if (job.type === "subscription_renewing" || job.type === "subscription_renewal") {
    const today = job.type === "subscription_renewal";
    await deliver({
      to: email,
      subject: today ? `Your TiURL ${payload.plan} subscription renews today` : `Your TiURL ${payload.plan} subscription renews in 3 days`,
      title: today ? "Your subscription renewal date is today." : "Your subscription renews in 3 days.",
      lines: [`Plan: ${payload.plan}`, `Renewal date: ${payload.renewsAt}`, "This is a renewal reminder for your subscription."],
    });
    return;
  }
  throw new Error(`Unknown notification type: ${job.type}`);
}
