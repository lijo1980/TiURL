export const metadata = {
  title: "Terms of Service · tiurl.in",
  description: "Terms governing access to and use of TiURL, its APIs, hosted MCP server, and related services.",
  alternates: { canonical: "/tos" },
};

const sections = [
  {
    id: "service",
    title: "1. The Service",
    paragraphs: [
      "tiurl.in is an API-first, headless URL-shortening service. It allows developers, automation scripts, and AI agents to create, inspect, manage, expire, and revoke short links through API calls and, where available, an MCP server. The Service is intended primarily for programmatic use and may not provide a traditional user dashboard.",
      "We may modify, suspend, or discontinue any part of the Service at any time, subject to applicable law and any separate written agreement.",
    ],
  },
  {
    id: "accounts",
    title: "2. Eligibility and Accounts",
    paragraphs: [
      "You must be at least the age of legal majority in your jurisdiction and legally capable of entering into these Terms. You are responsible for all activity under your account, API keys, tokens, and MCP connections.",
      "You must provide accurate information where registration is required and keep it current. We may refuse, suspend, or terminate accounts that contain false information or are used in violation of these Terms.",
    ],
  },
  {
    id: "security",
    title: "3. API Keys, Tokens, and Security",
    paragraphs: [
      "You are responsible for maintaining the confidentiality of API keys, bearer tokens, revoke tokens, and other credentials. You must not share credentials publicly, embed them in client-side code, or allow unauthorized access.",
      "You must notify us promptly at security@tiurl.in if you believe your credentials have been compromised. You are responsible for all actions taken using your credentials until you notify us and we process the revocation.",
    ],
  },
  {
    id: "acceptable-use",
    title: "4. Acceptable Use",
    paragraphs: [
      "You may use the Service only for lawful purposes and in accordance with these Terms and applicable law. You must not use the Service to:",
    ],
    items: [
      "shorten, redirect to, or distribute links to malware, phishing pages, credential-harvesting pages, scams, fraud, or deceptive redirects",
      "distribute spam, unsolicited bulk messages, or links designed to manipulate engagement",
      "host, promote, or facilitate illegal goods, services, or content",
      "distribute child sexual abuse material, non-consensual intimate imagery, or content that exploits minors",
      "harass, threaten, defame, or promote violence or hatred",
      "infringe intellectual property, privacy, or other rights",
      "collect personal data without lawful basis or consent",
      "bypass rate limits, quotas, authentication, or security controls",
      "probe, scan, or test the vulnerability of the Service without authorization",
      "reverse engineer, decompile, scrape, or copy the Service except as permitted by law",
      "use the Service to build a competing product or resell access without our written permission",
      "interfere with the Service or its infrastructure",
      "use automated systems in a way that imposes unreasonable load",
      "violate any export, sanctions, or other applicable law",
    ],
    closing: "You are solely responsible for every Target URL you submit and for the content, legality, and accuracy of that destination. We do not endorse any Target URL.",
  },
  {
    id: "links",
    title: "5. Link Expiry, Quotas, and Revocation",
    paragraphs: [
      "Short links are subject to expiry and usage limits based on the plan or access method used. Unless otherwise stated in the Service documentation:",
    ],
    items: [
      "anonymous links expire after 48 hours",
      "free-account links expire after 30 days",
      "Pro links expire after 1 year",
      "Scale links may be configured to persist indefinitely, subject to plan terms",
    ],
    closing: "Expired links may return a 410 Gone response and may be deleted. We may impose rate limits, quotas, and anti-abuse limits. Paid plans may allow revocation of links using a revoke token or authenticated API call. Revocation is irreversible.",
  },
  {
    id: "fees",
    title: "6. Fees and Payment",
    paragraphs: [
      "Paid plans are billed according to the pricing displayed on the Service or in an order form. You agree to pay all applicable fees and taxes. Unless required by law or expressly stated otherwise, fees are non-refundable.",
      "We may suspend or terminate paid access for non-payment. We may change pricing prospectively with notice as required by law.",
    ],
  },
  {
    id: "privacy",
    title: "7. Privacy and Data",
    paragraphs: [
      "We may process short-link codes, Target URLs, timestamps, expiry data, click counts, IP addresses, API metadata, logs, and account information to operate, secure, and improve the Service. Our Privacy Policy at https://www.tiurl.in/privacy explains our data practices.",
      "Do not submit sensitive personal data, secrets, or confidential information in Target URLs unless you are authorized to do so. You are responsible for ensuring that your use of the Service complies with applicable privacy and data-protection laws.",
    ],
  },
  {
    id: "intellectual-property",
    title: "8. Intellectual Property",
    paragraphs: [
      "The Service, including software, APIs, documentation, MCP tools, logos, and content, is owned by Versalence or its licensors and is protected by intellectual property laws. Subject to these Terms, we grant you a limited, non-exclusive, non-transferable, revocable license to use the Service for your internal or business purposes.",
      "You may not copy, modify, distribute, sell, lease, reverse engineer, or create derivative works from the Service except as expressly permitted by law or written agreement.",
    ],
  },
  {
    id: "third-parties",
    title: "9. Third-Party Services and Destinations",
    paragraphs: [
      "The Service may redirect to third-party websites. We do not control and are not responsible for third-party content, availability, security, or privacy practices. You access third-party destinations at your own risk.",
    ],
  },
  {
    id: "warranty",
    title: "10. No Warranty",
    paragraphs: [
      "THE SERVICE IS PROVIDED “AS IS” AND “AS AVAILABLE.” TO THE MAXIMUM EXTENT PERMITTED BY LAW, WE DISCLAIM ALL WARRANTIES, EXPRESS OR IMPLIED, INCLUDING WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, TITLE, NON-INFRINGEMENT, AND UNINTERRUPTED OR ERROR-FREE OPERATION.",
      "We do not warrant that the Service will be available, secure, accurate, or free of errors, or that links will remain active for any particular period beyond the applicable plan terms.",
    ],
  },
  {
    id: "liability",
    title: "11. Limitation of Liability",
    paragraphs: [
      "TO THE MAXIMUM EXTENT PERMITTED BY LAW, VERSALENCE AND ITS AFFILIATES, DIRECTORS, EMPLOYEES, AND AGENTS WILL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR FOR LOSS OF PROFITS, REVENUE, DATA, GOODWILL, OR BUSINESS OPPORTUNITY, ARISING FROM OR RELATED TO THE SERVICE.",
      "OUR TOTAL LIABILITY FOR ANY CLAIM ARISING FROM OR RELATED TO THE SERVICE WILL NOT EXCEED THE GREATER OF: (A) THE AMOUNT YOU PAID TO US FOR THE SERVICE IN THE TWELVE MONTHS BEFORE THE CLAIM; OR (B) INR 5,000. SOME JURISDICTIONS DO NOT ALLOW CERTAIN LIMITATIONS, SO THESE LIMITS MAY NOT APPLY TO YOU.",
    ],
  },
  {
    id: "indemnification",
    title: "12. Indemnification",
    paragraphs: [
      "You agree to indemnify, defend, and hold harmless Versalence and its affiliates, directors, employees, and agents from any claims, damages, losses, liabilities, and expenses, including reasonable legal fees, arising from: (a) your use of the Service; (b) your Target URLs or content; (c) your violation of these Terms; or (d) your infringement of any third-party rights.",
    ],
  },
  {
    id: "termination",
    title: "13. Termination",
    paragraphs: [
      "We may suspend or terminate your access to the Service immediately if we reasonably believe you have violated these Terms, created risk or legal exposure, or engaged in abuse. You may stop using the Service at any time. On termination, your right to use the Service ends, and we may delete links, tokens, and data in accordance with our retention practices.",
      "Sections that by their nature should survive termination, including intellectual property, disclaimers, limitation of liability, indemnification, and governing law, will survive.",
    ],
  },
  {
    id: "changes",
    title: "14. Changes to These Terms",
    paragraphs: [
      "We may update these Terms from time to time. We will post the updated Terms on this page and update the “Last updated” date. Material changes may be notified by email or through the Service where appropriate. Continued use of the Service after the effective date constitutes acceptance of the updated Terms.",
    ],
  },
  {
    id: "governing-law",
    title: "15. Governing Law and Disputes",
    paragraphs: [
      "These Terms are governed by the laws of India, without regard to conflict-of-law principles. Subject to applicable law, the courts located in Bengaluru, India will have exclusive jurisdiction over disputes arising from or relating to these Terms or the Service.",
    ],
  },
  {
    id: "miscellaneous",
    title: "16. Miscellaneous",
    paragraphs: [
      "These Terms, together with any policies referenced herein, constitute the entire agreement between you and Versalence regarding the Service. If any provision is found unenforceable, the remaining provisions will remain in effect. Our failure to enforce any provision is not a waiver. You may not assign these Terms without our written consent; we may assign them in connection with a merger, acquisition, or sale of assets. We are not liable for delays caused by events beyond our reasonable control.",
    ],
  },
];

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

export default function TermsPage() {
  return (
    <>
      <nav className="nav">
        <div className="nav-inner">
          <a className="brand" href="/">
            <Logo />
            <span className="brand-name">TIURL.IN</span>
          </a>
          <div className="nav-links">
            <a className="nav-cta" href="/">back to tiurl</a>
          </div>
        </div>
      </nav>
      <main className="legal-page">
        <header className="legal-hero">
          <div className="kicker">legal</div>
          <h1>Terms of Service</h1>
          <p>Last updated: 15 December 2026 · Effective date: 15 December 2026</p>
        </header>
        <div className="legal-intro">
          <p>
            These Terms of Service (“Terms”) govern your access to and use of tiurl.in and its related APIs,
            MCP server, documentation, and services (collectively, the “Service”), operated by Versalence AI
            (“Versalence,” “we,” “us,” or “our”). By accessing or using the Service, you agree to these Terms.
            If you do not agree, do not use the Service.
          </p>
          <p>
            If you use the Service on behalf of an organization, you represent that you have authority to bind
            that organization, and “you” includes that organization.
          </p>
        </div>
        <div className="legal-sections">
          {sections.map((section) => (
            <section id={section.id} key={section.id}>
              <h2>{section.title}</h2>
              {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              {section.items && (
                <ul>
                  {section.items.map((item) => <li key={item}>{item}</li>)}
                </ul>
              )}
              {section.closing && <p>{section.closing}</p>}
            </section>
          ))}
          <section id="contact">
            <h2>17. Contact</h2>
            <p>Questions about these Terms may be sent to:</p>
            <address>
              <strong>Versalence AI</strong><br />
              Email: <a href="mailto:legal@tiurl.in">legal@tiurl.in</a><br />
              Support: <a href="mailto:support@tiurl.in">support@tiurl.in</a><br /><br />
              Smart Avenue, 80 Feet Rd, Michael Palaya, Indiranagar<br />
              Bengaluru, Karnataka 560038<br />
              India
            </address>
          </section>
        </div>
      </main>
      <footer className="legal-footer">
        <span>© 2026 tiurl.in · Versalence AI</span>
        <a href="/">Return to the service</a>
      </footer>
    </>
  );
}
