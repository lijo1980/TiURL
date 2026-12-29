import Playground from "@/components/Playground";
import CopyButton from "@/components/CopyButton";
import NavAuth from "@/components/NavAuth";
import PaymentButtons from "@/components/PaymentButtons";

const CURL = `curl -X POST https://api.tiurl.in/v1/shorten \\
  -H "Authorization: Bearer sk_live_9f2…" \\
  -H "Content-Type: application/json" \\
  -d '{"url":"https://status.internal/incidents/4471?full=1"}'`;

const RESP = `{
  "code": "kX92ab",
  "short": "https://tiurl.in/kX92ab",
  "expires_at": "2027-12-15T00:00:00.000Z",
  "revoke_token": "b41d2f9c0a7e…",
  "plan": "scale"
}`;

const GONE = `HTTP/2 410 Gone

{"error":"link_expired","code":"kX92ab",
 "message":"this free link hit its 30-day limit"}`;

const MCP_JSON = `{
  "mcpServers": {
    "tiurl": {
      "url": "https://mcp.tiurl.in/mcp"
    }
  }
}`;

function Logo() {
  return (
    <svg className="brand-mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
      <circle cx="12" cy="12" r="10.6" strokeWidth="1.4" />
      <g
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        transform="translate(12 12) scale(0.6) translate(-12 -12)"
      >
        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
      </g>
    </svg>
  );
}

function Nav() {
  return (
    <nav className="nav">
      <div className="nav-inner">
        <a className="brand" href="#top">
          <Logo />
          <span className="brand-name">TIURL.IN</span>
        </a>
        <div className="nav-links">
          <a className="hide-m hide-s" href="#why">why</a>
          <a className="hide-s" href="/docs">docs</a>
          <a className="hide-s" href="#api">api</a>
          <a className="hide-s" href="#mcp">mcp</a>
          <a href="#pricing">pricing</a>
          <NavAuth loginHref="#account" />
        </div>
      </div>
    </nav>
  );
}

function Hero() {
  return (
    <header className="hero" id="top">
      <div>
        <h1 className="hero-title">HEADLESS</h1>
        <p className="hero-sub">
          A dashboard is not an <span className="accent-cyan">API</span>.
          <br />
          Shorten <span className="accent-amber">any URL</span> without a UI.
        </p>
        <div className="pills">
          <a className="pill" href="#why">why tiurl</a>
          <a className="pill" href="#api">api</a>
          <a className="pill" href="#mcp">mcp</a>
          <a className="pill" href="#pricing">pricing</a>
          <a className="pill" href="#try">try it</a>
        </div>
      </div>
      <aside className="stack">
        <div className="code-card">
          <div className="l1 c-cyan">shorten(url)</div>
          <div className="l2">→ tiurl.in/kX92ab · zero clicks, zero UI</div>
        </div>
        <div className="code-card">
          <div className="l1 c-blue">mcp.tools.shorten_url()</div>
          <div className="l2">→ agent-ready links in one tool call</div>
        </div>
        <div className="code-card warn">
          <div className="l1 c-red">GET tiurl.in/kX92ab</div>
          <div className="l2 c-amber">⚠ 410 Gone · the link that reached its expiry</div>
        </div>
      </aside>
    </header>
  );
}

function Try() {
  return (
    <section className="section" id="try" style={{ paddingTop: 64 }}>
      <div className="kicker">live demo</div>
      <h2 className="section-title">Shorten one right now.</h2>
      <p className="section-lede">
        This page ships with the real tiurl API running on it · the same route handlers production
        exposes. No key, no signup: anonymous links live for 48 hours. A free account gives you
        100 links per rolling 30 days, each valid for 30 days.
      </p>
      <Playground />
    </section>
  );
}

function Why() {
  const cards = [
    {
      icon: "POST",
      title: "API-first, by default",
      body: "One POST returns a short link. No login walls, no captchas, no dashboard detours. If your service can speak HTTP, it can shorten.",
    },
    {
      icon: "MCP",
      title: "MCP-native",
      body: "Drop the tiurl MCP server into Claude, Cursor or any MCP client. Your agent gains shorten, list and revoke as first-class tools.",
    },
    {
      icon: "410",
      title: "Expires on schedule",
      body: "Anonymous links live 48 hours, Free account links 30 days, Pro links a year, and Scale links forever. Expired destinations are discarded and answer 410 Gone.",
    },
    {
      icon: "DEL",
      title: "Revoke anytime",
      body: "On paid tiers one DELETE kills a link instantly · the cancel-anytime promise applies to individual URLs, not just your subscription.",
    },
  ];

  return (
    <section className="section" id="why">
      <div className="kicker">why tiurl</div>
      <h2 className="section-title">Built for machines, not mouse clicks.</h2>
      <p className="section-lede">
        Dashboard-era shorteners assume a human in the loop. tiurl assumes a script: agents, cron
        jobs, webhooks and CI pipelines that need short links without anyone opening a browser.
      </p>
      <div className="cards">
        {cards.map((c) => (
          <div className="why-card" key={c.title}>
            <div className="why-icon">{c.icon}</div>
            <h3>{c.title}</h3>
            <p>{c.body}</p>
          </div>
        ))}
      </div>
      <div className="compare">
        <div className="compare-col">
          <div className="compare-head dim">the dashboard way</div>
          <ul>
            <li className="cmp-x">open a new tab</li>
            <li className="cmp-x">sign in · again</li>
            <li className="cmp-x">paste, click, wait</li>
            <li className="cmp-x">captcha</li>
            <li className="cmp-x">copy the result off a web page</li>
          </ul>
        </div>
        <div className="compare-col">
          <div className="compare-head cy">the headless way</div>
          <ul>
            <li className="cmp-ok">curl -X POST api.tiurl.in/v1/shorten</li>
            <li className="cmp-ok">{"→ {\"short\":\"tiurl.in/kX92ab\"}"}</li>
            <li className="cmp-ok">done in one round-trip</li>
          </ul>
        </div>
      </div>
    </section>
  );
}

function Api() {
  const endpoints = [
    {
      method: "POST",
      path: "/v1/shorten",
      desc: "Create a short link. Body is {\"url\": \"https://…\"}. Account quotas count per rolling month; anonymous links are free for 48 hours.",
    },
    {
      method: "GET",
      path: "/v1/links/:code",
      desc: "Inspect a link: target, creation date, expiry, anonymous click count, active/expired status.",
    },
    {
      method: "DELETE",
      path: "/v1/links/:code",
      desc: "Revoke instantly on paid tiers. Requires the link's revoke token from creation.",
    },
    {
      method: "GET",
      path: "/:code",
      desc: "The redirect itself · 302 to the target, 404 for unknown codes, 410 Gone once expired.",
    },
  ];

  return (
    <section className="section" id="api">
      <div className="kicker">api</div>
      <h2 className="section-title">One endpoint. Any runtime.</h2>
      <p className="section-lede">
        Production base URL is <span className="inline-code">https://api.tiurl.in</span> · bearer
        auth, JSON in, JSON out. Call it from cron jobs, serverless functions, CI pipelines or your
        agent loop. The demo below runs the same contract live at <span className="inline-code">/api/*</span>.
      </p>
      <div className="api-grid">
        <div className="endpoints">
          {endpoints.map((e) => (
            <div className="endpoint" key={e.path + e.method}>
              <div className={`method m-${e.method}`}>{e.method}</div>
              <div className="ep-body">
                <div className="ep-path">{e.path}</div>
                <div className="ep-desc">{e.desc}</div>
              </div>
            </div>
          ))}
        </div>
        <div>
          <div className="code-head">
            <span>request</span>
            <CopyButton text={CURL} />
          </div>
          <pre className="codeblock">{CURL}</pre>
          <div className="code-head">
            <span>response · 201</span>
            <CopyButton text={RESP} />
          </div>
          <pre className="codeblock">{RESP}</pre>
          <div className="code-head">
            <span>after expiry</span>
          </div>
          <pre className="codeblock">{GONE}</pre>
        </div>
      </div>
    </section>
  );
}

function Mcp() {
  const tools = [
    { name: "shorten_url", args: "({ url })", out: "→ { short, expires_at }" },
    { name: "list_links", args: "({ status })", out: "→ paginated link inventory" },
    { name: "revoke_link", args: "({ code })", out: "→ revoked on demand" },
    { name: "get_current_user", args: "({})", out: "→ email, role, plan, permissions" },
  ];

  return (
    <section className="section" id="mcp">
      <div className="kicker">hosted mcp</div>
      <h2 className="section-title">Hosted MCP. Ready for your agent.</h2>
      <p className="section-lede">
        Use our hosted MCP server with Claude Desktop, Cursor, or any MCP client. Connect to <a className="inline-code" href="https://mcp.tiurl.in/mcp">https://mcp.tiurl.in/mcp</a>,
        choose OAuth and approve access in your browser, or use an API key from your account card.
        Your account plan and quota apply to every tool call.
      </p>
      <div className="mcp-grid">
        <div>
          <div className="tools">
            {tools.map((t) => (
              <div className="tool-row" key={t.name}>
                <span className="tool-name">{t.name}</span>
                <span className="tool-args">{t.args}</span>
                <span className="tool-out">{t.out}</span>
              </div>
            ))}
          </div>
          <p className="section-lede" style={{ marginTop: 26, fontSize: 15 }}>
            In Claude.ai, add a custom connector and choose <strong>OAuth</strong> to sign in and
            approve access in your browser. Clients without OAuth can still use an API key. No npm
            package or local server is needed.
          </p>
        </div>
        <div>
          <div className="code-head">
            <span>claude_desktop_config.json / .mcp.json</span>
            <CopyButton text={MCP_JSON} />
          </div>
          <pre className="codeblock">{MCP_JSON}</pre>
        </div>
      </div>
    </section>
  );
}

function Pricing() {
  const plans = [
    {
      name: "free",
      price: "$0",
      per: "/ month",
      hot: false,
      feats: ["100 URLs per month with signup", "links valid for 30 days", "10 creations per hour", "full REST API + MCP access"],
      cta: ["get started", "#account", false],
    },
    {
      name: "pro",
      price: "$2",
      per: "/ month",
      tag: "most picked",
      hot: true,
      feats: ["2,000 URLs per month", "links valid for 1 year", "revoke any link anytime", "additional 1,000 URLs for $2"],
      cta: ["get pro", "mailto:hello@tiurl.in?subject=tiurl-pro", true],
    },
    {
      name: "scale",
      price: "$5",
      per: "/ month",
      hot: false,
      feats: ["5,000 URLs per month", "links valid for life", "revoke any link anytime", "additional 1,000 URLs for $1"],
      cta: ["go lifetime", "mailto:hello@tiurl.in?subject=tiurl-scale", true],
    },
  ];

  return (
    <section className="section" id="pricing">
      <div className="kicker">pricing</div>
      <h2 className="section-title">Free for experiments. Cheap for production.</h2>
      <p className="section-lede">
        Every tier speaks the same API · the only thing that changes is how many links you get and
        how long they stay alive.
      </p>
      <div className="plans">
        {plans.map((p) => (
          <div className={`plan${p.hot ? " hot" : ""}`} key={p.name}>
            {p.tag ? <div className="plan-tag">{p.tag}</div> : <div className="plan-spacer" />}
            <div className="plan-name">{p.name}</div>
            <div>
              <span className="plan-price">{p.price}</span>
              <span className="plan-per">{p.per}</span>
            </div>
            <ul className="plan-feats">
              {p.feats.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            {p.name === "free" ? (
              <a className="btn" href={p.cta[1]}>{p.cta[0]} →</a>
            ) : (
              <PaymentButtons plan={p.name} hot={p.hot} />
            )}
          </div>
        ))}
      </div>
      <p className="fineprint">
        anonymous links live 48 hours · Free account links live 30 days · expired links return 410 Gone ·
        links keep the validity of the plan they were created on, even if you cancel
      </p>
    </section>
  );
}

function Faq() {
  const items = [
    {
      q: "What happens when a link expires?",
      a: "It answers HTTP 410 Gone, and its destination and revoke token are discarded automatically. Anonymous links expire after 48 hours; links made with a Free account expire after 30 days. The code is retired and never reassigned, so an old link never points somewhere unexpected.",
    },
    {
      q: "What counts toward my Free quota?",
      a: "Every successful authenticated POST /v1/shorten counts toward the 100 links included with a Free account per rolling 30 days. Anonymous creation has no monthly quota and produces 48-hour links. Revoking an account link doesn't refund its quota slot, identical targets consume one slot each, and unused slots don't roll over.",
    },
    {
      q: "Can I really cancel a paid plan anytime?",
      a: "Yes. Pro is $2/month and Scale is $5/month, month to month. Links created while the plan was active keep their full validity · Pro links for a year from creation, Scale links forever · even if you cancel the subscription a minute later.",
    },
    {
      q: "How does revoking a single link work?",
      a: "Every short link is created with a revoke token. One DELETE /v1/links/:code with that token in the x-revoke-token header kills it instantly · the rest of your links keep working. Expired links are also discarded automatically on schedule.",
    },
    {
      q: "Does tiurl profile the people who click?",
      a: "No. Redirects carry an anonymous click counter and nothing else: no fingerprints, no ad pixels, no third-party scripts. A short link handed out by an agent shouldn't leak who followed it.",
    },
  ];

  return (
    <section className="section" id="faq">
      <div className="kicker">faq</div>
      <h2 className="section-title">The fine print, in plain text.</h2>
      <div className="faq-list">
        {items.map((it) => (
          <details className="faq" key={it.q}>
            <summary>{it.q}</summary>
            <p>{it.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function CtaBanner() {
  return (
    <div className="cta-banner">
      <div className="cta-inner">
        <div>
          <h2>Stop clicking. Start shortening.</h2>
          <p>
            Anonymous shortening needs no card, no login, no dashboard. Or create a free account
            for 100 links with 30-day validity.
          </p>
        </div>
        <div className="cta-actions">
          <a className="btn btn-solid" href="#try">try it now →</a>
          <a className="btn" href="#api">read the api</a>
        </div>
      </div>
    </div>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div>
          <a className="brand" href="#top">
            <Logo />
            <span className="brand-name">TIURL.IN</span>
          </a>
          <div className="footer-tag">HEADLESS LINK INFRASTRUCTURE</div>
          <p className="footer-blurb">
            Short links for services that never open a browser. API and MCP in, 302s out · with
            expiry and revocation you can actually control.
          </p>
        </div>
        <div className="footer-col">
          <h4>product</h4>
          <ul>
            <li><a href="#why">why tiurl</a></li>
            <li><a href="/docs">documentation</a></li>
            <li><a href="#api">api reference</a></li>
            <li><a href="#mcp">mcp server</a></li>
            <li><a href="#pricing">pricing</a></li>
          </ul>
        </div>
        <div className="footer-col">
          <h4>demo</h4>
          <ul>
            <li><a href="#try">try it live</a></li>
            <li><a href="#faq">fine print</a></li>
            <li><a href="/tos">terms of service</a></li>
            <li><a href="/privacy">privacy policy</a></li>
            <li><a href="mailto:hello@tiurl.in">hello@tiurl.in</a></li>
          </ul>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© 2026 tiurl.in · shorten anything, touch nothing.</span>
        <span>made for the MCP era</span>
      </div>
    </footer>
  );
}

export default function Page() {
  return (
    <>
      <Nav />
      <Hero />
      <Try />
      <Why />
      <Api />
      <Mcp />
      <Pricing />
      <Faq />
      <CtaBanner />
      <Footer />
    </>
  );
}
