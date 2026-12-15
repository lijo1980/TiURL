import { ImageResponse } from "next/og";

export const alt = "TiURL · Headless URL shortening for agents and APIs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0a0e14",
          color: "#ffffff",
          padding: "64px 72px",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              width: 56,
              height: 56,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "3px solid #46e6cf",
              borderRadius: "50%",
              color: "#46e6cf",
              fontSize: 28,
              fontWeight: 700,
            }}
          >
            T
          </div>
          <div style={{ color: "#46e6cf", fontSize: 26, fontWeight: 700, letterSpacing: 6 }}>TIURL.IN</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 72, fontWeight: 800, letterSpacing: -3 }}>HEADLESS LINKS.</div>
          <div style={{ marginTop: 20, color: "#b3c1d1", fontSize: 34 }}>Shorten any URL with the REST API or hosted MCP.</div>
          <div style={{ marginTop: 28, color: "#46e6cf", fontSize: 25 }}>Anonymous links in 48 hours · Accounts, analytics, and expiry controls</div>
        </div>
        <div style={{ display: "flex", color: "#8ea2b7", fontSize: 22 }}>Versalence AI · api.tiurl.in · mcp.tiurl.in</div>
      </div>
    ),
    size
  );
}
