export const dynamic = "force-static";

const content = `# TiURL

TiURL is a headless URL-shortening product by Versalence AI for developers, automation, and AI agents. It provides anonymous short links, verified accounts, per-URL hit counts, expiry, revocation, a REST API, hosted MCP, recurring paid plans, and email notifications.

## Public resources

- Product and live demo: https://www.tiurl.in/
- Step-by-step documentation: https://www.tiurl.in/docs
- REST API root: https://api.tiurl.in/
- Hosted MCP endpoint: https://mcp.tiurl.in/mcp
- Terms of Service: https://www.tiurl.in/tos
- Privacy Policy: https://www.tiurl.in/privacy

## Link behavior

- Anonymous links: no monthly creation quota, valid for 48 hours.
- Free accounts: 100 links per rolling 30 days, each valid for 30 days.
- Pro: 2,000 links per rolling 30 days for $2/month, valid for 1 year.
- Scale: 5,000 links per rolling 30 days for $5/month, lifetime validity subject to plan terms.
- Add-ons: Pro adds 1,000 URLs for $2; Scale adds 1,000 URLs for $1.
- Active links return 302 redirects. Unknown or revoked links return 404. Expired links return 410 Gone.

## Authentication

Registration requires email and password, followed by a backend-generated six-digit OTP. The account is created only after OTP verification. Returning users can log in with OTP alone. Account API keys are generated from the account card and used with Authorization: Bearer sk_live_your_key, the api-key header, or the X-API-Key header.

## REST API

Create: POST https://api.tiurl.in/v1/shorten with Authorization: Bearer sk_live_your_key and JSON {"url":"https://example.com"}. Inspect: GET /v1/links/:code. Revoke: DELETE /v1/links/:code with x-revoke-token.

## Hosted MCP

For Claude.ai, add a custom connector with URL https://mcp.tiurl.in/mcp, choose OAuth sign-in, and approve access in the browser after signing in with OTP or a password. MCP OAuth uses authorization codes with S256 PKCE, dynamic client registration, resource indicators, one-hour access tokens, and rotating refresh tokens. API keys remain supported: choose API Key and paste the raw sk_live_... key, or configure Authorization: Bearer sk_live_your_key for Desktop/Cursor. Tools: shorten_url, list_links, revoke_link, get_current_user. The sole designated superadmin also receives list_accounts and get_admin_metrics for customer, URL, billing, and active-subscription MRR reporting; regular accounts receive 403 for admin calls. No npm package or local MCP server is required.

## Support

Contact help@tiurl.in. Security reports: security@tiurl.in.
`;

export async function GET() {
  return new Response(content, {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" },
  });
}
