import CopyButton from "@/components/CopyButton";
import NavAuth from "@/components/NavAuth";

export const metadata = {
  title: "Documentation · tiurl.in",
  description: "Step-by-step TiURL setup for anonymous links, accounts, REST API, hosted MCP, payments, and link management.",
  alternates: { canonical: "/docs" },
};

const CREATE_EXAMPLE = `curl -X POST https://api.tiurl.in/v1/shorten \\
  -H "Authorization: Bearer sk_live_your_key" \\
  -H "Content-Type: application/json" \\
  -d '{"url":"https://example.com/a/long/destination"}'`;

const INSPECT_EXAMPLE = `curl https://api.tiurl.in/v1/links/kX92ab`;

const REVOKE_EXAMPLE = `curl -X DELETE https://api.tiurl.in/v1/links/kX92ab \\
  -H "x-revoke-token: your_revoke_token"`;

const MCP_EXAMPLE = `{
  "mcpServers": {
    "tiurl": {
      "url": "https://mcp.tiurl.in/mcp"
    }
  }
}`;

const MCP_API_KEY_EXAMPLE = `{
  "mcpServers": {
    "tiurl": {
      "url": "https://mcp.tiurl.in/mcp",
      "headers": {
        "Authorization": "Bearer sk_live_your_key"
      }
    }
  }
}`;

function Logo() {
  return (
    <svg className="brand-mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
      <circle cx="12" cy="12" r="10.6" strokeWidth="1.4" />
      <g strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" transform="translate(12 12) scale(0.6) translate(-12 -12)">
        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
      </g>
    </svg>
  );
}

function CodeExample({ title, code }) {
  return (
    <div className="docs-code">
      <div className="code-head"><span>{title}</span><CopyButton text={code} /></div>
      <pre className="codeblock">{code}</pre>
    </div>
  );
}

export default function DocsPage() {
  return (
    <>
      <nav className="nav">
        <div className="nav-inner">
          <a className="brand" href="/"><Logo /><span className="brand-name">TIURL.IN</span></a>
          <div className="nav-links">
            <a className="hide-s" href="/#api">api</a>
            <a className="hide-s" href="/#mcp">mcp</a>
            <NavAuth loginHref="/#account" />
          </div>
        </div>
      </nav>
      <main className="legal-page docs-page">
        <header className="legal-hero">
          <div className="kicker">documentation</div>
          <h1>Start shortening in minutes.</h1>
          <p>Anonymous links, accounts, REST API, hosted MCP, payments, and link lifecycle.</p>
        </header>

        <div className="legal-intro docs-intro">
          <p>Choose the quickest path: create an anonymous link now, or create a free account for 100 links per rolling 30 days, 30-day validity, API keys, and hosted MCP access.</p>
          <div className="docs-actions">
            <a className="btn btn-solid" href="/#try">create a free link</a>
            <a className="btn" href="#api">use the REST API</a>
            <a className="btn" href="#mcp">connect MCP</a>
          </div>
        </div>

        <div className="legal-sections">
          <section id="anonymous">
            <h2>1. Create an anonymous link</h2>
            <ol className="docs-steps">
              <li>Open <a href="/#try">Shorten one right now</a>.</li>
              <li>Paste an HTTP or HTTPS destination into the URL field.</li>
              <li>Select <strong>shorten</strong>, then copy the generated short URL.</li>
            </ol>
            <p>Anonymous links are free, limited to 5 creations per IP per hour, have no monthly creation quota, and expire after 48 hours. No account or API key is required.</p>
          </section>

          <section id="account">
            <h2>2. Create your free account</h2>
            <ol className="docs-steps">
              <li>Open the <a href="/#account">account card</a>. Log in is selected by default; choose <strong>sign up</strong> if you are new.</li>
              <li>Enter your email and password, then select <strong>send registration OTP</strong>.</li>
              <li>Enter the six-digit code sent to your email. It expires after 10 minutes. Your account is created only after backend verification.</li>
              <li>Your account session starts after verification. You can also select <strong>use password instead</strong>.</li>
            </ol>
            <p>A Free account includes 100 links per rolling 30 days, with each link valid for 30 days and up to 10 creations per hour. Account links also support email confirmations and expiry reminders.</p>
          </section>

          <section id="manage-links">
            <h2>3. Create and manage account links</h2>
            <ol className="docs-steps">
              <li>Log in and paste a destination in the shortening card.</li>
              <li>Copy the short URL and its expiry details.</li>
              <li>Keep the revoke token returned by the API if you need token-based revocation.</li>
              <li>Use <strong>revoke</strong> in the result card to disable a link immediately.</li>
            </ol>
            <p>Active links return 302 redirects. Unknown or revoked links return 404. Expired links return 410 Gone, and their destinations and revoke tokens are discarded automatically.</p>
          </section>

          <section id="api-key">
            <h2>4. Create an API key</h2>
            <ol className="docs-steps">
              <li>Log in to your account.</li>
              <li>Select <strong>create API key</strong> in the account card.</li>
              <li>Copy the key immediately. For security, the full key is shown only once.</li>
              <li>Use any supported header: <code>Authorization: Bearer sk_live_your_key</code>, <code>api-key: sk_live_your_key</code>, or <code>X-API-Key: sk_live_your_key</code>.</li>
            </ol>
            <p>TiURL stores a hash of the key, not the raw key. Your API activity uses the account plan and quota associated with that key.</p>
          </section>

          <section id="api">
            <h2>5. Use the REST API</h2>
            <p>The public API base URL is <a href="https://api.tiurl.in">https://api.tiurl.in</a>. Create a link with a JSON POST:</p>
            <CodeExample title="create a short link" code={CREATE_EXAMPLE} />
            <p>A successful response includes <code>code</code>, <code>short</code>, <code>target</code>, <code>expires_at</code>, <code>revoke_token</code>, and your account quota.</p>
            <CodeExample title="inspect a link" code={INSPECT_EXAMPLE} />
            <CodeExample title="revoke a link" code={REVOKE_EXAMPLE} />
          </section>

          <section id="mcp">
            <h2>6. Connect the hosted MCP server</h2>
            <ol className="docs-steps">
              <li>In Claude.ai, open <strong>Customize → Connectors → Add custom connector</strong>.</li>
              <li>Enter <code>https://mcp.tiurl.in/mcp</code> as the Server URL and <strong>TiURL MCP</strong> as the name.</li>
              <li>Choose <strong>OAuth</strong> as the sign-in method. Your browser opens TiURL's secure authorization page.</li>
              <li>Sign in with your email OTP or password, review the requested MCP permissions, and select <strong>Allow access</strong>.</li>
              <li>Return to your MCP client. It receives and refreshes tokens automatically; no raw key is copied into the client configuration.</li>
            </ol>
            <CodeExample title="Claude Desktop / Cursor OAuth configuration" code={MCP_EXAMPLE} />
            <p>For a client without OAuth support, create an API key as described above. In Claude.ai, choose <strong>Sign-in method → API Key</strong> and paste the raw key, or use this configuration:</p>
            <CodeExample title="alternative: API-key configuration" code={MCP_API_KEY_EXAMPLE} />
            <p>The hosted endpoint is <a href="https://mcp.tiurl.in/mcp">https://mcp.tiurl.in/mcp</a>. OAuth uses authorization codes with S256 PKCE, dynamic client registration, resource indicators, one-hour access tokens, and rotating refresh tokens. Discovery is available at <code>https://mcp.tiurl.in/.well-known/oauth-protected-resource/mcp</code> and <code>https://www.tiurl.in/.well-known/oauth-authorization-server</code>. No npm package or local server is needed.</p>
            <ul>
              <li><strong>shorten_url:</strong> create an account short link.</li>
              <li><strong>list_links:</strong> list active, expired, revoked, or all account links.</li>
              <li><strong>revoke_link:</strong> revoke a link owned by your account.</li>
              <li><strong>get_current_user:</strong> return your email, role, subscription plan, renewal date, and permitted MCP tools.</li>
            </ul>
            <p>The designated superadmin also receives <strong>list_accounts</strong> for paginated account searches and <strong>get_admin_metrics</strong> for customer counts, URL counts by plan, subscriptions, and active-subscription monthly recurring revenue with gross, tax, and net amounts. Regular accounts cannot list other accounts or access admin metrics; direct admin tool calls return 403.</p>
          </section>

          <section id="plans">
            <h2>7. Plans and link validity</h2>
            <div className="docs-table-wrap">
              <table className="docs-table">
                <thead><tr><th>Access</th><th>Creation allowance</th><th>Link validity</th></tr></thead>
                <tbody>
                  <tr><td>Anonymous</td><td>No monthly quota</td><td>48 hours</td></tr>
                  <tr><td>Free account</td><td>100 links per rolling 30 days</td><td>30 days</td></tr>
                  <tr><td>Pro · $2/month</td><td>2,000 links per rolling 30 days</td><td>1 year</td></tr>
                  <tr><td>Scale · $5/month</td><td>5,000 links per rolling 30 days</td><td>Lifetime, subject to plan terms</td></tr>
                </tbody>
              </table>
            </div>
            <p>Add-ons: Pro adds 1,000 URLs for $2. Scale adds 1,000 URLs for $1.</p>
            <p>Hourly creation limits: 5 per IP for anonymous visitors, 10 for Free accounts, 100 for Pro, and 500 for Scale. Monthly plan quotas still apply.</p>
          </section>

          <section id="payments">
            <h2>8. Upgrade with Razorpay or Cashfree</h2>
            <ol className="docs-steps">
              <li>Log in and open <a href="/#pricing">Pricing</a>.</li>
              <li>Choose <strong>Cashfree</strong> on the left or <strong>Razorpay</strong> on the right.</li>
              <li>Enter your billing phone number with country code. It is used in the customer details for both providers and saved to your profile for future checkouts.</li>
              <li>Complete mandate authorization on the provider’s hosted page.</li>
              <li>Return to TiURL. Your paid plan activates after the provider confirms the subscription through a signed webhook.</li>
            </ol>
            <p>Provider confirmation can take a short time. The pricing displayed includes the configured tax for your billing country. Subscription charges are handled by the payment provider.</p>
            <p>To cancel, open Profile → Subscription management. Razorpay supports immediate or end-of-cycle cancellation; Cashfree cancellation is immediate. Your account plan changes after provider confirmation.</p>
            <p>Provider webhook URLs are <code>https://www.tiurl.in/api/v1/payments/razorpay/webhook</code> and <code>https://www.tiurl.in/api/v1/payments/cashfree/webhook</code>.</p>
          </section>

          <section id="errors">
            <h2>9. Understand responses and errors</h2>
            <div className="docs-table-wrap">
              <table className="docs-table">
                <thead><tr><th>Status</th><th>Meaning</th></tr></thead>
                <tbody>
                  <tr><td>201</td><td>Link, account, API key, or checkout created.</td></tr>
                  <tr><td>204</td><td>Revocation or logout completed.</td></tr>
                  <tr><td>302</td><td>The short link is redirecting to its destination.</td></tr>
                  <tr><td>400</td><td>The request or destination URL is invalid.</td></tr>
                  <tr><td>401</td><td>Login, OTP, session, or bearer key is missing or invalid.</td></tr>
                  <tr><td>403</td><td>The revoke token is invalid or superadmin access is required.</td></tr>
                  <tr><td>404</td><td>The link or account does not exist.</td></tr>
                  <tr><td>410</td><td>The link existed but has expired.</td></tr>
                  <tr><td>422</td><td>The payment provider could not start checkout.</td></tr>
                  <tr><td>429</td><td>The account quota or OTP rate limit was reached.</td></tr>
                </tbody>
              </table>
            </div>
          </section>

          <section id="security">
            <h2>10. Keep your integration secure</h2>
            <ul>
              <li>Keep API keys, passwords, OTPs, and revoke tokens out of public repositories and browser code.</li>
              <li>Do not include credentials or sensitive personal data in destination URLs.</li>
              <li>Use HTTPS for API and MCP traffic.</li>
              <li>Revoke compromised API keys and contact <a href="mailto:security@tiurl.in">security@tiurl.in</a>.</li>
              <li>Read the <a href="/tos">Terms of Service</a> and <a href="/privacy">Privacy Policy</a> before production use.</li>
            </ul>
          </section>
        </div>
      </main>
      <footer className="legal-footer">
        <span>Need help? <a href="mailto:help@tiurl.in">help@tiurl.in</a></span>
        <a href="/">Return to tiurl.in</a>
      </footer>
    </>
  );
}
