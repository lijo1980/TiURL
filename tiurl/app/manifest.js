export default function manifest() {
  return {
    name: "TiURL · Headless URL shortening",
    short_name: "TiURL",
    description: "Shorten URLs with the REST API or hosted MCP, track hits, and manage expiry.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#0a0e14",
    theme_color: "#0a0e14",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
