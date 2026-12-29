export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/dashboard", "/api/", "/mcp", "/oauth/", "/payment/success"],
    },
    sitemap: "https://www.tiurl.in/sitemap.xml",
    host: "https://www.tiurl.in",
  };
}
