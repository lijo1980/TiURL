import "./globals.css";
import Analytics from "@/components/Analytics";

export const metadata = {
  metadataBase: new URL("https://www.tiurl.in"),
  title: "TiURL · Headless URL shortening for agents and APIs",
  description:
    "Create short URLs anonymously or with an account. Use the REST API or hosted MCP, track hits, manage expiry, and accept recurring payments. Anonymous links last 48 hours; Free accounts include 100 links per month.",
  keywords: [
    "URL shortener",
    "headless URL shortener",
    "URL shortening API",
    "MCP server",
    "AI agent links",
    "short link analytics",
    "Versalence AI",
  ],
  applicationName: "TiURL",
  authors: [{ name: "Versalence AI", url: "https://www.tiurl.in" }],
  creator: "Versalence AI",
  publisher: "Versalence AI",
  category: "Developer tools",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: "TiURL",
    title: "TiURL · Headless URL shortening for agents and APIs",
    description: "Shorten any URL with the REST API or hosted MCP. Anonymous links last 48 hours, with account analytics, expiry controls, and paid plans.",
  },
  twitter: {
    card: "summary_large_image",
    title: "TiURL · Headless URL shortening for agents and APIs",
    description: "Create short links with the REST API or hosted MCP, track hits, and manage expiry.",
  },
  robots: { index: true, follow: true },
  icons: { icon: "/icon.svg" },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://www.tiurl.in/#organization",
      name: "Versalence AI",
      url: "https://www.tiurl.in",
      email: "help@tiurl.in",
      address: {
        "@type": "PostalAddress",
        streetAddress: "Smart Avenue, 80 Feet Rd, Michael Palaya, Indiranagar",
        addressLocality: "Bengaluru",
        addressRegion: "Karnataka",
        postalCode: "560038",
        addressCountry: "IN",
      },
    },
    {
      "@type": "WebSite",
      "@id": "https://www.tiurl.in/#website",
      name: "TiURL",
      url: "https://www.tiurl.in",
      publisher: { "@id": "https://www.tiurl.in/#organization" },
    },
    {
      "@type": "SoftwareApplication",
      name: "TiURL",
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Any",
      url: "https://www.tiurl.in",
      description: "Headless URL shortening with REST API, hosted MCP, analytics, expiry, and revocation.",
      offers: [
        { "@type": "Offer", name: "Free", price: 0, priceCurrency: "USD" },
        { "@type": "Offer", name: "Pro", price: 2, priceCurrency: "USD" },
        { "@type": "Offer", name: "Scale", price: 5, priceCurrency: "USD" },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "How long do anonymous TiURL links last?",
          acceptedAnswer: { "@type": "Answer", text: "Anonymous links expire after 48 hours and have no monthly creation quota." },
        },
        {
          "@type": "Question",
          name: "What is included with a Free account?",
          acceptedAnswer: { "@type": "Answer", text: "A Free account includes 100 links per rolling 30 days, with each link valid for 30 days." },
        },
        {
          "@type": "Question",
          name: "What happens when a TiURL link expires?",
          acceptedAnswer: { "@type": "Answer", text: "Expired links return HTTP 410 Gone, and their destination and revoke token are discarded automatically." },
        },
      ],
    },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
        />
        <div className="bg-grid" aria-hidden="true" />
        <div className="bg-glow" aria-hidden="true" />
        <div className="content">{children}</div>
        <Analytics />
      </body>
    </html>
  );
}
