# TiURL Agent Guide

## Project overview

TiURL is a headless URL shortener with a marketing landing page, anonymous link creation, and email/password accounts. The runnable application lives in `tiurl/`.

Anonymous visitors can create free links with 48-hour validity, no monthly quota, and a rolling limit of 5 per IP per hour. A signed-up Free account can create 100 links per rolling 30 days and 10 per hour, with 30-day validity. Pro allows 100 creations/hour and Scale allows 500/hour. Pro includes 2,000 URLs for $2/month with 1-year validity; Scale includes 5,000 URLs for $5/month with lifetime validity. Pro add-ons are 1,000 URLs for $2; Scale add-ons are 1,000 URLs for $1. The app supports inspection, token-authorized revocation, redirects, click counting, and automatic expiry cleanup.

The hosted REST API is available at `https://api.tiurl.in/v1/*`, and hosted MCP is available at `https://mcp.tiurl.in/mcp`. Both accept per-account bearer API keys generated from the signed-in account card. MCP also supports OAuth 2.1 authorization codes with S256 PKCE, dynamic client registration, resource indicators, one-hour access tokens, rotating refresh tokens, and revocation. `lijo@versalence.ai` is the sole superadmin; every other account has the regular `user` role. Superadmin-only MCP tools can read account summaries and business metrics, while regular accounts remain restricted to their own links. The separate `@tiurl/mcp` npm package is not implemented. Pro and Scale subscriptions support recurring USD checkout through Razorpay and Cashfree, with signed webhook plan activation and cancellation. Cashfree checkout currently requires activation of the merchant's Cashfree profile. Subscription emails use the `plan_renews_at` account field and are reminders only.

Login defaults to OTP. Registration requires email and password first, then backend-generated OTP validation before the verified account and session are created. Password authentication remains available as a login fallback. SMTP also delivers new-link confirmations, link expiry reminders, and subscription renewal reminders through a database-backed worker.

All project documentation and comments are in English.

## Technology stack

- **Framework:** Next.js 16.5.1, App Router, Turbopack, and standalone production output.
- **UI:** React 19.3.1 with JavaScript and JSX; no TypeScript source.
- **Styling:** Plain global CSS with custom properties and breakpoints at 1020, 880, and 640 pixels.
- **Persistence:** PostgreSQL through `pg`, with a connection pool, indexes, transactions, and per-identity advisory locks for quota enforcement.
- **Authentication:** Six-digit OTPs expire after 10 minutes, use salted scrypt hashes, allow five attempts, and are rate-limited. Passwords use salted scrypt hashes. Sessions are stored as SHA-256 token hashes in HTTP-only, SameSite=Lax cookies that are Secure on HTTPS requests. Users have `user` or `superadmin` roles, with a unique partial index permitting only one superadmin.
- **Email:** Nodemailer with STARTTLS SMTP. PostgreSQL-backed notification jobs use locked claims, deduplication keys, and retry backoff.
- **Payments:** Razorpay hosted subscription links and Cashfree hosted subscription sessions. Provider plans use monthly USD amounts with configured tax, and signed webhook events are deduplicated in PostgreSQL.
- **Package management:** npm with `tiurl/package-lock.json`.
- **Runtime:** Node.js 20.9.0 or newer; the Dockerfile uses Node 24 Alpine.
- **Dependencies:** `next`, `react`, `react-dom`, `pg`, and `nodemailer`.
- **Imports:** `@/*` maps to `tiurl/*` through `tiurl/jsconfig.json`.

## Repository layout

- `tiurl/app/page.js` — server-rendered landing page and product copy.
- `tiurl/app/layout.js` — canonical/social metadata, JSON-LD structured data, global CSS import, and background layers.
- `tiurl/proxy.js` — payment webhook request logging and response markers without credential values.
- `tiurl/app/v1/payments/{razorpay,cashfree}/webhook/route.js` — direct public webhook routes that work without API-host path rewriting.
- `tiurl/components/Analytics.js` — consent-aware Microsoft Clarity integration across marketing, documentation, legal pages, and dashboard. Consent is stored in `tiurl_analytics_consent` localStorage.
- `tiurl/app/sitemap.js`, `robots.js`, and `manifest.js` — XML sitemap, crawler rules, and web manifest. Dashboard and payment-confirmation routes are noindex.
- `tiurl/app/opengraph-image.js` — generated 1200×630 Open Graph/Twitter image.
- `tiurl/app/llms.txt/route.js` and `llms-full.txt/route.js` — concise and complete LLM-readable product references.
- `tiurl/app/tos/page.js` — Terms of Service for Versalence AI, dated 15 December 2026, linked from the marketing footer.
- `tiurl/app/privacy/page.js` — Privacy Policy with data-processing, retention, rights, and grievance-contact details, linked from the footer and Terms.
- `tiurl/app/docs/page.js` — step-by-step product documentation for accounts, REST API, MCP, links, payments, and errors. Claude.ai setup supports browser OAuth and API Key sign-in.
- `tiurl/app/payment/success/page.js` — post-checkout confirmation page; Cashfree returns here with its subscription reference.
- `tiurl/components/Playground.js` — separate account and shortening cards; login is the default account tab. Includes signup/logout, URL creation, results, quota, copying, and revocation.
- `tiurl/app/dashboard/` — protected dashboard with exactly four menu items: Dashboard, URLs, Profile, and Logout. Includes metrics, per-URL hits, details, cloning, profile/password management, plan checkout, and payment history.
- `tiurl/components/dashboard/DashboardShell.js` — client dashboard context, session loading, navigation, and logout.
- `tiurl/app/api/dashboard/route.js` — account metrics, recent links, and payment history.
- `tiurl/app/api/dashboard/links/[code]/route.js` — owner-only URL details and revocation.
- `tiurl/app/api/profile/route.js` and `tiurl/app/api/auth/password/route.js` — profile name, billing phone, and password updates. Billing phone is prefilled and updated during checkout.
- `tiurl/components/CopyButton.js` — Clipboard API with a textarea fallback.
- `tiurl/app/api/auth/{signup,login,logout,session}/route.js` — password account and session endpoints.
- `tiurl/app/api/auth/otp/{request,verify}/route.js` — OTP request and verification endpoints.
- `tiurl/lib/otp.js` — OTP hashing, rate limits, attempts, and account verification.
- `tiurl/lib/email.mjs` — shared Nodemailer transport and email templates.
- `tiurl/worker/notifications.mjs` — notification scheduling, locked job claims, delivery, and retries.
- `tiurl/scripts/backup.sh` — daily PostgreSQL dump, temporary-database restore verification, and 14-day retention.
- `tiurl/lib/monitoring.mjs` — centralized system-event logging and throttled operational alert emails.
- `tiurl/components/ApiKeyManager.js` — API-key creation, rotation, revocation, and one-time key display.
- `tiurl/app/api/shorten/route.js` — creation, validation, session/bearer authentication, plan selection, and quota responses.
- `tiurl/app/api/v1/{shorten,links/[code]}/route.js` — hosted `/v1` REST aliases.
- `tiurl/app/api/auth/api-keys/route.js` — API-key creation, metadata listing, and revocation.
- `tiurl/app/mcp/route.js` — streamable HTTP JSON MCP endpoint with API-key/OAuth authentication, account tools, identity reporting, and role-filtered admin tools. Every tool must declare `readOnlyHint`, `destructiveHint`, and `openWorldHint` explicitly (ChatGPT app review requires all three).
- `tiurl/lib/admin.js` — sole-superadmin identity checks, account permissions, paginated account summaries, and customer/URL/subscription/MRR queries. Admin functions enforce authorization independently of MCP dispatch.
- `tiurl/app/.well-known/oauth-{authorization-server,protected-resource}/route.js` — OAuth authorization-server and MCP protected-resource discovery. The resource metadata is also available under `/mcp`.
- `tiurl/app/.well-known/openai-apps-challenge/route.js` — plain-text OpenAI domain-verification token for the ChatGPT app submission.
- `tiurl/app/oauth/register/route.js` — dynamic registration for public OAuth clients using HTTPS or loopback redirect URIs.
- `tiurl/app/oauth/authorize/page.js` and `components/OAuthAuthorize.js` — session-aware sign-in and explicit MCP consent.
- `tiurl/app/oauth/authorize/confirm/route.js` — validated consent, one-time authorization codes, and RFC 9207 issuer responses.
- `tiurl/app/oauth/{token,revoke}/route.js` — PKCE code exchange, audience-bound access tokens, rotating refresh tokens, and token revocation.
- `tiurl/lib/oauth.js` — OAuth client, code, token, discovery, CORS, and MCP bearer-validation helpers. `OAUTH_ISSUER` and `MCP_RESOURCE_URL` can override their production URLs for local testing.
- `tiurl/lib/shorten.js` — shared REST/MCP URL creation without forwarding OAuth tokens to another internal endpoint.
- `tiurl/lib/payments.js` — tax pricing, provider plan creation, and hosted checkout creation.
- `tiurl/lib/payment-webhooks.js` — event deduplication and subscription activation/status transitions.
- `tiurl/app/api/payments/{checkout,config,razorpay/webhook,cashfree/webhook}/route.js` — billing API and signed webhooks, mirrored under `/v1/payments/*` where applicable.
- `tiurl/components/PaymentButtons.js` — provider checkout, Cashfree billing phone, and tax display.
- `tiurl/components/PlanBilling.js` — three-plan dashboard selector with current-plan highlighting, upgrade actions, Cashfree/Razorpay radio selection, and Pay Now checkout.
- `tiurl/components/SubscriptionManager.js` — billing self-service with owner-verified immediate and cycle-end cancellation.
- `tiurl/app/api/payments/cancel/route.js` — Razorpay immediate/cycle-end and Cashfree immediate cancellation through provider APIs.
- `tiurl/app/api/links/[code]/route.js` — public metadata and token-authorized revocation.
- `tiurl/app/[code]/route.js` — redirects, click increments, and escaped HTML error pages.
- `tiurl/lib/db.js` — lazy PostgreSQL pool, schema initialization, legacy JSON import, and transaction helper.
- `tiurl/lib/auth.js` — password hashing, account lookup, sessions, and cookie helpers.
- `tiurl/lib/store.js` — plan constants, quotas, code generation, link persistence, and expiry cleanup.
- `tiurl/app/globals.css` — all styles and responsive layouts.
- `tiurl/Dockerfile` — standalone Next.js production image.
- `tiurl/compose.yaml` — app and PostgreSQL services with health checks and persistent database storage.
- `tiurl/data/links.json` — legacy data imported only when the PostgreSQL links table is empty.
- `tiurl/.next/` — generated output; do not hand-edit it.

## Install, develop, build, and run

Run application commands from `tiurl/`. Set `DATABASE_URL` in the environment or in `tiurl/.env.local`:

```bash
cd tiurl
npm ci
npm run dev
```

The development server listens on `0.0.0.0:3000`. Production commands are `npm run build` followed by `npm start`. Standalone output is also generated in `.next/standalone`.

There are no `test`, `lint`, or `format` scripts and no separate development dependencies.

## Runtime architecture and API contract

`layout.js` and `page.js` are React Server Components. `Playground.js` and `CopyButton.js` are client components. Route handlers are dynamic, use async database calls, and await dynamic route parameters.

| Method and path | Behavior |
| --- | --- |
| `POST /api/auth/signup` | Accepts `{ "email", "password" }`; passwords are 8–128 characters. Stores the password hash in a pending challenge and returns 202 after sending OTP. No account or session is created until OTP verification. |
| `POST /api/auth/login` | Returns a session cookie and account quota, 400 for missing input, or 401 for bad credentials. |
| `POST /api/auth/logout` | Deletes the session and clears its cookie; returns 204. |
| `GET /api/auth/session` | Returns the current user or null. Signed-in users receive their rolling quota; anonymous responses have `quota: null`. |
| `POST /api/auth/otp/request` | Accepts `{ "email", "mode": "login" or "signup" }`, sends a 10-minute OTP, and returns 202. Rate limits return 429; SMTP failures return 503. |
| `POST /api/auth/otp/verify` | Accepts `{ "email", "mode", "code" }`, verifies the OTP, creates or loads the account, and returns a session cookie and quota. |
| `GET/POST/DELETE /api/auth/api-keys` | Session-authenticated API-key listing, creation, and revocation. Raw keys are returned only at creation and stored as SHA-256 hashes. |
| `POST /api/shorten` | Accepts `{ "url": "https://example.com" }`. Returns 201 with code, short URL, target, timestamps, plan, link type, revoke token, and quota. Invalid input returns 400; quota exhaustion returns 429. |
| `POST /api/payments/checkout` | Session-authenticated Razorpay or Cashfree recurring checkout for Pro/Scale. Both providers accept billing phone customer details; Razorpay uses a customer record and `customer_id`. |
| `GET /api/payments/config` | Public currency, tax, Cashfree mode, and configured-provider flags. |
| `POST /api/payments/razorpay/webhook` | Razorpay HMAC-SHA256 verification and subscription lifecycle processing. Invalid signatures are logged and acknowledged with 200 without processing, preventing provider retries; valid events process normally. |
| `POST /api/payments/cashfree/webhook` | Cashfree timestamped HMAC-SHA256 verification and subscription/payment lifecycle processing. |
| `GET /api/links/:code` | Returns public metadata, clicks, and active/expired status. Unknown or revoked codes return 404. Expired records have a null target. |
| `DELETE /api/links/:code` | Requires `x-revoke-token`. Bad tokens return 403; success discards the destination and token and returns 204. |
| `GET /:code` | Active links increment clicks and return 302 with `Cache-Control: no-store`. Unknown, revoked, or malformed codes return HTML 404; expired links return HTML 410. |

`/v1/shorten` and `/v1/links/:code` mirror the local link handlers. HAProxy maps public API `/v1/*` paths to the Next.js `/api/v1/*` handlers. MCP supports JSON-RPC `initialize`, `ping`, `tools/list`, and `tools/call`. Every non-notification MCP request requires a valid API key or an OAuth access token issued for `https://mcp.tiurl.in/mcp`; missing or invalid authentication returns 401 with `WWW-Authenticate` resource metadata and `mcp` scope. OAuth discovery is at `https://mcp.tiurl.in/.well-known/oauth-protected-resource/mcp` and `https://www.tiurl.in/.well-known/oauth-authorization-server`. Public clients register at `/oauth/register`, authorize at `/oauth/authorize`, and use form-encoded `/oauth/token` and `/oauth/revoke`. Authorization codes expire after 5 minutes, access tokens after 1 hour, and refresh tokens after 30 days. MCP shortening preserves the original hostname; listing and revocation are restricted to links owned by the authenticated account. `get_current_user` returns email, role, plan, renewal date, and permitted tools. The superadmin tool list additionally contains `list_accounts` and `get_admin_metrics`; regular accounts receive 403 when calling them. Metrics cover customers, URLs, clicks, subscriptions, and active-subscription MRR by currency/provider with gross, tax, and net cents.

Codes contain six characters from an alphabet excluding look-alikes. Revoke tokens are 24 hexadecimal characters. Public JSON uses snake_case; PostgreSQL columns also use snake_case.

Free account quotas are grouped by user ID. Anonymous creation has no quota and returns `quota: null`. Revocation does not refund account quota. A transaction-level PostgreSQL advisory lock prevents concurrent requests for the same account from bypassing its limit.

Expired links retain their code and timestamps but have their destination and revoke token cleared, allowing a 410 response without retaining the destination. Revoked links similarly retain a tombstone and return 404. Codes are never reused.

Account link creation queues a `new_link` email in the same database transaction. The worker schedules `link_expiring` emails 24 hours before expiry and `link_expired` emails after expiry. Pro/Scale accounts with `plan_renews_at` receive `subscription_renewing` emails 3 days before and `subscription_renewal` emails on the renewal date. Notification payloads are cleared after successful delivery.

## Code style and change conventions

- Use JavaScript ES modules, JSX, two-space indentation, double quotes, and semicolons.
- Keep static landing-page sections on the server and browser state in client components.
- Keep Node-only database and crypto imports out of client components.
- Reuse CSS variables and kebab-case class names; preserve responsive breakpoints.
- Keep tier limits and copy consistent across `lib/store.js`, `app/page.js`, `app/layout.js`, and `components/Playground.js`.
- Preserve status distinctions: 302 redirects, 400 invalid input, 401 bad login, 403 bad revoke token, 404 missing, 409 duplicate account, 410 expired, 429 quota exhaustion, 201 creation, and 204 revocation/logout.
- Avoid generated `.next/` edits. Read `tiurl/AGENTS.md` and the installed Next.js docs before framework changes.
- Check `git status` after builds because this repository tracks some generated output.

## Testing and verification

1. Run `npm run build` from `tiurl/`.
2. Start with a real PostgreSQL database and load `/`.
3. Verify anonymous creation returns 201, a 48-hour expiry, and `quota: null`, including more than 10 consecutive creations without a 429.
4. Verify OTP registration and login, invalid codes, Secure session cookies, and the password fallback.
5. Verify account creation returns a 30-day expiry and limit of 100. Check session and logout.
6. Verify invalid creation input, metadata, 302 destination, click increments, 403/204 revocation, and 404 after revocation.
7. Insert a controlled expired record and verify null-target metadata, a 410 redirect, and automatic clearing of its destination and revoke token.
8. Check quota exhaustion and concurrent creation where relevant.
9. Verify SMTP OTP delivery and worker-sent new-link, expiry, and subscription renewal notifications. Clean up all test accounts and jobs.
10. Create an account API key and verify public `/v1` creation, inspection, redirects, and revocation plus MCP initialize, role-aware tool listing, account tools, `get_current_user`, and invalid-key rejection. Exercise OAuth discovery, dynamic registration, signed-in consent, PKCE exchange, all MCP tools, refresh rotation, reuse rejection, revocation, and audience/expiry rejection. Verify authorization codes cannot be replayed and OAuth tokens are not accepted by the REST API. Use disposable regular and superadmin accounts to verify account summaries, customer/URL/billing/MRR calculations, 403 admin rejection, and the single-superadmin constraint.
11. Validate provider credentials and uncharged checkout creation. Use controlled signed events to verify activation, duplicate suppression, and cancellation; cancel provider test subscriptions and remove test records.
12. Verify dashboard authentication, active counts, hit counts, cloning, owner-only details/revocation, profile/password updates, payment history, and the four-item navigation.
13. Check desktop and responsive layouts at 1020, 880, and 640 pixels, including account, dashboard, error, result, loading, and quota states.

Smoke tests mutate the configured database. Use a disposable database and clean up test records; do not run destructive tests against shared production data.

## Security considerations

- A root `.env` exists and is tracked. Do not print or expose its contents.
- Database credentials come from `DATABASE_URL`; Compose reads database, SMTP, Razorpay, Cashfree, and tax settings from its protected `.env` file. SMTP uses `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `EMAIL_FROM`. Payments use `PAYMENT_MODE=LIVE`, `RAZORPAY_*`, `CASHFREE_*`, `PAYMENT_CURRENCY`, `TAX_RATE` (or `TAX`), and `TAX_COUNTRY`. Do not commit runtime secrets or PostgreSQL data.
- Passwords are hashed with scrypt, and raw session tokens exist only in the browser cookie. API keys, sessions, OAuth authorization codes, access tokens, and refresh tokens are stored as SHA-256 hashes; raw API keys are shown only once. API clients can authenticate with `Authorization: Bearer ...`, `api-key`, or `X-API-Key`; OAuth access tokens use only the bearer header and are restricted to their registered MCP resource. OAuth requires exact registered redirect matching and S256 PKCE, binds authorization responses with `iss`, rotates refresh tokens, and never forwards access tokens to the REST API. Superadmin authorization requires both the designated email and `superadmin` role, is enforced inside admin data functions, and never exposes password hashes, sessions, API keys, or OAuth tokens in account summaries. Destination URLs, creator IPs, OAuth client redirect URIs, and active revoke tokens remain sensitive plaintext application data.
- Creation and metadata inspection do not require an API key. Anonymous creation has no quota; account creation enforces the Free plan quota and revocation requires the link token.
- Forwarding and host headers must be sanitized by a trusted proxy in public deployments.
- The shortener redirects to arbitrary HTTP(S) destinations and does not fetch them during creation.
- Preserve HTML escaping and `Cache-Control: no-store` in redirect error responses.

## Docker deployment

`compose.yaml` starts PostgreSQL 17, the standalone Next.js app, the notification worker, and the daily backup/restore-verification service. Backups are stored in `./backups` and retained for 14 days. It publishes only app port 3000; PostgreSQL is private to the Compose network. The PostgreSQL data directory is the `./postgres` bind mount beside the Compose file.

From the deployment directory containing `compose.yaml`, `Dockerfile`, application source, and a protected `.env` with `POSTGRES_PASSWORD` plus the SMTP settings listed above:

```bash
docker compose up -d --build
docker compose ps
```

The remote layout is `/srv/tiurl`, with persistent database files in `/srv/tiurl/postgres`. `192.168.10.107` is deprecated and inaccessible; do not connect to it or deploy from it. The only active application host is `192.168.100.110`, exposed directly at `http://192.168.100.110:3000`. HAProxy on `192.168.10.100` routes `tiurl.in`, `www.tiurl.in`, `api.tiurl.in`, and `mcp.tiurl.in` to the app, forwards Cloudflare client IPs only from trusted Cloudflare sources, and sets `X-Forwarded-Proto: https`. The public hostname is `https://www.tiurl.in`. Cloudflare DNS must contain resolvable origin records for both `www` and `@`; an origin DNS failure presents as Cloudflare error 1016 before requests reach HAProxy.
