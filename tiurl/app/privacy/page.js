export const metadata = {
  title: "Privacy Policy · tiurl.in",
  description: "How Versalence AI collects, uses, shares, retains, and protects personal information through TiURL.",
  alternates: { canonical: "/privacy" },
};

const sections = [
  {
    id: "who-we-are",
    title: "1. Who We Are",
    paragraphs: [
      "The Service is operated by Versalence AI, located at Smart Avenue, 80 Feet Rd, Michael Palaya, Indiranagar, Bengaluru, Karnataka 560038, India. For purposes of applicable data-protection law, Versalence AI is generally the data controller or data fiduciary for personal information processed through the Service, unless we state otherwise.",
      "Contact details:",
    ],
    items: [
      "Privacy inquiries: privacy@tiurl.in",
      "Legal notices: legal@tiurl.in",
      "Grievance Officer: Versalence AI Grievance Officer, grievance@tiurl.in",
      "Postal address: Smart Avenue, 80 Feet Rd, Michael Palaya, Indiranagar, Bengaluru, Karnataka 560038, India",
    ],
  },
  {
    id: "scope",
    title: "2. Scope of This Policy",
    paragraphs: ["This Privacy Policy applies to personal information we process when you:"],
    items: [
      "create or use an account, API key, bearer token, or MCP connection",
      "call the tiurl.in API or MCP server",
      "submit a Target URL to be shortened",
      "visit tiurl.in or our documentation",
      "contact support or communicate with us",
      "subscribe to a paid plan",
      "interact with us in connection with the Service",
    ],
    closing: "It does not apply to third-party websites you reach through a shortened link. Those destinations have their own privacy practices, and we do not control them.",
  },
  {
    id: "information",
    title: "3. Information We Collect",
    paragraphs: ["We collect information in the following categories."],
    subsections: [
      {
        title: "3.1 Account and Contact Information",
        paragraphs: ["If you register or subscribe, we may collect:"],
        items: ["name", "email address", "organization name", "billing contact details", "plan and subscription status", "account identifiers", "communications with support or legal teams"],
      },
      {
        title: "3.2 API Credentials and Authentication Data",
        paragraphs: ["To provide API and MCP access, we may process:"],
        items: ["API key identifiers", "bearer token metadata", "revoke tokens or token hashes", "authentication timestamps", "account or project identifiers", "scopes, permissions, and quota settings"],
        closing: "We recommend that you do not send secrets, passwords, or sensitive personal data in Target URLs.",
      },
      {
        title: "3.3 Short-Link Data",
        paragraphs: ["When you create or manage a short link, we may process:"],
        items: ["the Target URL you submit", "the generated short code and short URL", "creation, update, expiry, and revocation timestamps", "link status, including active, expired, or revoked", "click counts and aggregate redirect statistics", "revoke-token metadata", "plan-based expiry settings", "associated account, API key, or project identifiers"],
        closing: "A Target URL may itself contain personal information if you include it. You are responsible for ensuring you have a lawful basis to submit that URL.",
      },
      {
        title: "3.4 Technical and Usage Data",
        paragraphs: ["When you call the Service or visit our website, we may automatically collect:"],
        items: ["IP address", "user agent and device/browser information", "request timestamps", "requested endpoint, method, and response status", "API request metadata", "MCP tool-call metadata", "referrer information, where applicable", "approximate location derived from IP address", "error and diagnostic logs", "security and abuse-prevention signals"],
      },
      {
        title: "3.5 Billing and Payment Data",
        paragraphs: ["If you purchase a paid plan, we may collect:"],
        items: ["billing name and address", "tax identifiers, where required", "payment method metadata", "transaction and invoice records", "payment processor identifiers"],
        closing: "We do not generally store full payment card numbers. Payment card data may be processed by our payment processors under their own privacy terms.",
      },
      {
        title: "3.6 Communications Data",
        paragraphs: ["If you contact us, we may collect:"],
        items: ["your name, email address, and organization", "the content of your message", "attachments you provide", "records of our response and any related support or legal correspondence"],
      },
      {
        title: "3.7 Cookies and Similar Technologies",
        paragraphs: [
          "The Service is primarily API-first and may not use a traditional user dashboard. Our website and documentation may use strictly necessary cookies or similar technologies for security, load balancing, authentication, and basic functionality. With your consent, we use Microsoft Clarity to understand how visitors use the website and dashboard and to improve reliability and usability. Clarity may set analytics cookies and process device, browser, session, and interaction data. You can allow or decline analytics through the consent control; declining does not prevent use of the Service.",
        ],
      },
    ],
  },
  {
    id: "use",
    title: "4. How We Use Personal Information",
    paragraphs: ["We use personal information for the following purposes:"],
    items: [
      "Providing the Service: creating short links, resolving redirects, enforcing expiry, counting clicks, supporting revocation, and operating API and MCP access.",
      "Account and credential management: authenticating requests, managing roles and quotas, maintaining account and plan settings, and restricting administrative account and business-metric access to the designated superadmin.",
      "Security and abuse prevention: detecting spam, phishing, malware, fraud, rate-limit abuse, unauthorized access, and other misuse.",
      "Billing and administration: processing payments, issuing invoices, managing subscriptions, and maintaining financial records.",
      "Support: responding to inquiries, troubleshooting, and communicating service notices.",
      "Legal compliance: complying with applicable law, lawful requests, tax obligations, and enforcing our Terms.",
      "Service improvement: analyzing aggregate usage, diagnosing errors, and improving reliability and performance.",
      "Dispute resolution: establishing, exercising, or defending legal claims.",
    ],
    closing: "We do not sell personal information. We do not use personal information for automated decision-making that produces legal or similarly significant effects without human review, unless required or permitted by law.",
  },
  {
    id: "legal-bases",
    title: "5. Legal Bases for Processing",
    paragraphs: ["Where applicable law requires a legal basis, we rely on:"],
    items: [
      "Contract: processing necessary to provide the Service, manage accounts, and fulfil paid plans.",
      "Legitimate interests: securing the Service, preventing abuse, improving reliability, and managing our business, balanced against your rights.",
      "Consent: where we expressly ask for consent, including certain cookies or communications. You may withdraw consent at any time.",
      "Legal obligation: complying with tax, accounting, lawful requests, and other legal requirements.",
      "Vital interests or public interest: where strictly necessary and permitted by law.",
    ],
    closing: "For users in India, we process personal data in accordance with applicable Indian law, including the Digital Personal Data Protection Act, 2023, where applicable. For users in the EEA/UK, we rely on the legal bases above as applicable under GDPR/UK GDPR.",
  },
  {
    id: "sharing",
    title: "6. Sharing and Disclosure",
    paragraphs: ["We may share personal information with:"],
    items: [
      "Service providers and processors: hosting, cloud infrastructure, database, logging, security, email, support, and payment processing providers that process data on our behalf under contractual obligations.",
      "Professional advisers: lawyers, auditors, and insurers where necessary.",
      "Affiliates: where necessary for internal administration, subject to appropriate safeguards.",
      "Legal and regulatory authorities: where required by law, lawful request, court order, or to protect our rights, users, or the public.",
      "Business transfers: in connection with a merger, acquisition, financing, reorganization, or sale of assets, subject to applicable law.",
      "With your direction or consent: where you ask us to share information.",
    ],
    closing: "We do not sell personal information. We may disclose aggregated or de-identified information that does not identify you.",
  },
  {
    id: "retention",
    title: "7. Data Retention",
    paragraphs: ["We retain personal information only for as long as necessary for the purposes described in this Privacy Policy, unless a longer period is required by law. Retention periods vary by data type and plan:"],
    items: [
      "Anonymous links: typically expire after 48 hours and may be deleted after expiry.",
      "Free-account links: typically expire after 30 days and may be deleted after expiry.",
      "Pro links: typically expire after 1 year and may be deleted after expiry.",
      "Scale links: may persist indefinitely according to plan terms, unless revoked or deleted.",
      "Click and redirect logs: retained for a limited period for security, abuse prevention, and aggregate analytics, unless longer retention is required for legal or security reasons.",
      "API and security logs: retained for a limited period for troubleshooting, security, and abuse prevention.",
      "Billing and tax records: retained as required by applicable tax and accounting law.",
      "Support communications: retained for as long as needed to resolve the matter and maintain business records.",
      "Backups: may persist for a limited period until overwritten or deleted in the ordinary course.",
    ],
    closing: "When data is no longer needed, we may delete, anonymize, or aggregate it.",
  },
  {
    id: "security",
    title: "8. Security",
    paragraphs: [
      "We use reasonable technical, administrative, and organizational safeguards designed to protect personal information, including access controls, credential management, encryption where appropriate, logging, and abuse monitoring. However, no method of transmission or storage is completely secure. We cannot guarantee absolute security.",
      "You are responsible for safeguarding your API keys, bearer tokens, revoke tokens, and account credentials. Notify us promptly at security@tiurl.in if you believe your credentials have been compromised.",
    ],
  },
  {
    id: "transfers",
    title: "9. International Transfers",
    paragraphs: [
      "We may process and store personal information in India and in other countries where we or our service providers operate. Where we transfer personal information across borders, we will use safeguards required by applicable law, such as contractual protections or other lawful transfer mechanisms.",
    ],
  },
  {
    id: "rights",
    title: "10. Your Rights and Choices",
    paragraphs: ["Depending on your location and applicable law, you may have the right to:"],
    items: [
      "access personal information we hold about you",
      "request correction of inaccurate or incomplete information",
      "request deletion of personal information",
      "withdraw consent where processing is based on consent",
      "object to or restrict certain processing",
      "request portability of personal information, where applicable",
      "opt out of marketing communications",
      "nominate a person to exercise rights in the event of death or incapacity, where applicable under Indian law",
      "lodge a complaint with a supervisory authority",
    ],
    closing: "To exercise your rights, contact privacy@tiurl.in. We may need to verify your identity before acting on a request. We will respond within the timeframe required by applicable law. If you are in India, you may also contact our Grievance Officer at grievance@tiurl.in and, if unsatisfied, complain to the Data Protection Board of India or other competent authority. If you are in the EEA/UK, you may complain to your local data-protection authority.",
  },
  {
    id: "children",
    title: "11. Children’s Privacy",
    paragraphs: [
      "The Service is not directed to children and is not intended for use by anyone under the age of legal majority in their jurisdiction. We do not knowingly collect personal information from children. If you believe a child has provided personal information to us, contact privacy@tiurl.in and we will take appropriate steps.",
    ],
  },
  {
    id: "third-parties",
    title: "12. Third-Party Destinations and Services",
    paragraphs: [
      "Short links may redirect to third-party websites. We do not control those websites and are not responsible for their privacy practices. We encourage you to review the privacy policies of any destination you visit. Our Service may also integrate with third-party tools, such as MCP clients or payment processors, which have their own privacy terms.",
    ],
  },
  {
    id: "changes",
    title: "13. Changes to This Privacy Policy",
    paragraphs: [
      "We may update this Privacy Policy from time to time. We will post the updated policy on this page and update the “Last updated” date. Material changes may be notified by email or through the Service where appropriate. Continued use of the Service after the effective date constitutes acceptance of the updated policy, to the extent permitted by law.",
    ],
  },
];

function LegalBlock({ block }) {
  return (
    <>
      {block.paragraphs?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      {block.items && <ul>{block.items.map((item) => <li key={item}>{item}</li>)}</ul>}
      {block.closing && <p>{block.closing}</p>}
    </>
  );
}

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

export default function PrivacyPage() {
  return (
    <>
      <nav className="nav">
        <div className="nav-inner">
          <a className="brand" href="/">
            <Logo />
            <span className="brand-name">TIURL.IN</span>
          </a>
          <div className="nav-links"><a className="nav-cta" href="/">back to tiurl</a></div>
        </div>
      </nav>
      <main className="legal-page">
        <header className="legal-hero">
          <div className="kicker">privacy</div>
          <h1>Privacy Policy</h1>
          <p>Last updated: 15 December 2026 · Effective date: 15 December 2026</p>
        </header>
        <div className="legal-intro">
          <p>
            This Privacy Policy explains how Versalence AI (“Versalence,” “we,” “us,” or “our”) collects,
            uses, shares, retains, and protects personal information when you access or use tiurl.in and its
            related APIs, MCP server, documentation, and services (collectively, the “Service”). It also
            explains your rights and choices.
          </p>
          <p>
            This Privacy Policy should be read together with our <a href="/tos">Terms of Service</a>.
            Capitalized terms not defined here have the meanings given in the Terms.
          </p>
        </div>
        <div className="legal-sections">
          {sections.map((section) => (
            <section id={section.id} key={section.id}>
              <h2>{section.title}</h2>
              <LegalBlock block={section} />
              {section.subsections?.map((subsection) => (
                <div className="legal-subsection" key={subsection.title}>
                  <h3>{subsection.title}</h3>
                  <LegalBlock block={subsection} />
                </div>
              ))}
            </section>
          ))}
          <section id="contact">
            <h2>14. Contact Us</h2>
            <p>For privacy questions, requests, or complaints, contact:</p>
            <address>
              <strong>Versalence AI</strong><br />
              Privacy: <a href="mailto:privacy@tiurl.in">privacy@tiurl.in</a><br />
              Legal: <a href="mailto:legal@tiurl.in">legal@tiurl.in</a><br />
              Grievance Officer: <a href="mailto:grievance@tiurl.in">Versalence AI Grievance Officer</a><br /><br />
              Smart Avenue, 80 Feet Rd, Michael Palaya, Indiranagar<br />
              Bengaluru, Karnataka 560038<br />
              India
            </address>
          </section>
        </div>
      </main>
      <footer className="legal-footer">
        <span>© 2026 tiurl.in · Versalence AI</span>
        <a href="/tos">Read the Terms of Service</a>
      </footer>
    </>
  );
}
