export const dynamic = "force-static";

const content = `# TiURL · Complete product reference

Operator: Versalence AI, Bengaluru, India.
Website: https://www.tiurl.in/
Documentation: https://www.tiurl.in/docs
Support: help@tiurl.in

## Product

TiURL creates and resolves short links through a web interface, REST API, and hosted MCP server. Accounts include a dashboard with active URL counts, total hits, expiring URLs, per-URL hit charts, link details, cloning, and revocation. Expired destinations and revoke tokens are discarded automatically while expired codes return 410 Gone.

## Plans

Anonymous: no monthly creation quota; links expire after 48 hours.
Free: 100 links per rolling 30 days; each link expires after 30 days.
Pro: 2,000 links per rolling 30 days for $2/month; links expire after 1 year.
Scale: 5,000 links per rolling 30 days for $5/month; lifetime validity subject to plan terms.
Pro add-on: 1,000 additional URLs for $2.
Scale add-on: 1,000 additional URLs for $1.

## Registration and login

1. Enter email and password.
2. The backend stores a password hash in a pending challenge and sends a six-digit OTP by email.
3. The OTP expires after 10 minutes and allows five validation attempts.
4. The verified account and session are created only after backend OTP validation.
5. Returning users can log in with OTP alone. Password login remains available.

## API keys

Log in and select create API key in the account card. Copy the key immediately because it is shown once. Keys are stored as SHA-256 hashes. Send the key as Authorization: Bearer sk_live_your_key, api-key: sk_live_your_key, or X-API-Key: sk_live_your_key.

## REST examples

Create a link:

curl -X POST https://api.tiurl.in/v1/shorten \\
  -H "Authorization: Bearer sk_live_your_key" \\
  -H "Content-Type: application/json" \\
  -d '{"url":"https://example.com/a/long/destination"}'

Successful creation returns code, short, target, created_at, expires_at, plan, link_type, revoke_token, and quota where applicable.

Inspect: curl https://api.tiurl.in/v1/links/kX92ab
Revoke: curl -X DELETE https://api.tiurl.in/v1/links/kX92ab -H "x-revoke-token: your_revoke_token"

## MCP configuration

For Claude.ai, open Customize → Connectors → Add custom connector. Enter https://mcp.tiurl.in/mcp and name TiURL MCP. Choose OAuth sign-in, then sign in to TiURL in the browser with OTP or a password and select Allow access. OAuth 2.1 uses authorization codes with S256 PKCE, dynamic client registration, resource indicators, one-hour access tokens, and rotating refresh tokens.

For Claude Desktop or Cursor with OAuth support, use this JSON configuration and complete the browser sign-in:

{
  "mcpServers": {
    "tiurl": {
      "url": "https://mcp.tiurl.in/mcp"
    }
  }
}

For clients that do not support OAuth, select API Key in Claude.ai and paste the raw sk_live_... key, or add this header to the Desktop/Cursor configuration:

"headers": { "Authorization": "Bearer sk_live_your_key" }

OAuth discovery:
- Resource metadata: https://mcp.tiurl.in/.well-known/oauth-protected-resource/mcp
- Authorization server metadata: https://www.tiurl.in/.well-known/oauth-authorization-server

Tools:
- shorten_url({url}): create an account short link.
- list_links({status, limit}): list active, expired, revoked, or all account links.
- revoke_link({code}): revoke a link owned by the account.
- get_current_user({}): return email, role, subscription plan, renewal date, and permitted tools.

The designated superadmin also receives list_accounts({search, limit, offset}) and get_admin_metrics({}). Account results contain identity, role, plan, verification and creation dates, link count, and active subscriptions. Metrics include customer counts by plan, URL counts including anonymous and free-generated links, click totals, subscription counts, and active-subscription MRR grouped by currency and provider. MRR includes gross, tax, and net cents. Regular accounts receive 403 for these admin tools.

## HTTP statuses

201 created; 202 accepted or OTP sent; 204 revocation/logout; 302 active redirect; 400 invalid request; 401 invalid authentication; 403 invalid revoke token; 404 missing link/account; 410 expired link; 422 checkout could not start; 429 account quota or OTP rate limit reached.

## Payments

Pro and Scale support recurring USD subscriptions through Cashfree and Razorpay. Users provide a billing phone with country code. Razorpay creates or reuses a customer and links customer_id. Cashfree receives customer_phone. Cashfree is the left/default provider and Razorpay is the alternate. Plan activation and cancellation are applied only after signed, deduplicated provider webhooks.

Webhook endpoints:
- https://www.tiurl.in/api/v1/payments/razorpay/webhook
- https://www.tiurl.in/api/v1/payments/cashfree/webhook

## Email notifications

Account events include new-link confirmations, a reminder 24 hours before link expiry, an expired-link notice, and subscription renewal reminders 3 days before and on the renewal date.

## Legal and privacy

Terms: https://www.tiurl.in/tos
Privacy: https://www.tiurl.in/privacy
Security contact: security@tiurl.in
`;

export async function GET() {
  return new Response(content, {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" },
  });
}
