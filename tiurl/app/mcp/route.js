import { NextResponse } from "next/server";
import { getApiUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { discardLink, getLink } from "@/lib/store";

export const dynamic = "force-dynamic";

const TOOLS = [
  {
    name: "shorten_url",
    description: "Create a short URL using the authenticated TiURL account.",
    inputSchema: {
      type: "object",
      properties: { url: { type: "string", description: "HTTP(S) destination URL" } },
      required: ["url"],
      additionalProperties: false,
    },
  },
  {
    name: "list_links",
    description: "List links owned by the authenticated TiURL account.",
    inputSchema: {
      type: "object",
      properties: {
        status: { type: "string", enum: ["active", "expired", "revoked", "all"], default: "active" },
        limit: { type: "number", minimum: 1, maximum: 100, default: 50 },
      },
      additionalProperties: false,
    },
  },
  {
    name: "revoke_link",
    description: "Revoke a link owned by the authenticated TiURL account.",
    inputSchema: {
      type: "object",
      properties: { code: { type: "string", description: "Short-link code" } },
      required: ["code"],
      additionalProperties: false,
    },
  },
];

function rpcResult(id, result, status = 200) {
  return NextResponse.json({ jsonrpc: "2.0", id, result }, { status });
}

function rpcError(id, code, message, status = 200) {
  return NextResponse.json({ jsonrpc: "2.0", id, error: { code, message } }, { status });
}

function toolPayload(data, isError = false) {
  return {
    content: [{ type: "text", text: JSON.stringify(data) }],
    structuredContent: data,
    ...(isError ? { isError: true } : {}),
  };
}

function baseUrl(req) {
  const proto = req.headers.get("x-forwarded-proto") || "http";
  const host = req.headers.get("host") || "mcp.tiurl.in";
  return `${proto}://${host}`;
}

async function callTool(req, user, name, args) {
  if (name === "shorten_url") {
    const response = await fetch(`http://127.0.0.1:${process.env.PORT || 3000}/api/shorten`, {
      method: "POST",
      headers: {
        authorization: req.headers.get("authorization") || "",
        "api-key": req.headers.get("api-key") || req.headers.get("x-api-key") || "",
        "content-type": "application/json",
        host: req.headers.get("host") || "mcp.tiurl.in",
        "x-forwarded-host": req.headers.get("host") || "mcp.tiurl.in",
        "x-forwarded-proto": req.headers.get("x-forwarded-proto") || "http",
      },
      body: JSON.stringify({ url: args?.url }),
    });
    const data = await response.json();
    return toolPayload(data, !response.ok);
  }

  if (name === "list_links") {
    const status = ["active", "expired", "revoked", "all"].includes(args?.status) ? args.status : "active";
    const limit = Math.min(100, Math.max(1, Number(args?.limit) || 50));
    const conditions = {
      active: "discarded_at IS NULL AND (expires_at IS NULL OR expires_at > NOW())",
      expired: "discard_reason = 'expired'",
      revoked: "discard_reason = 'revoked'",
      all: "TRUE",
    };
    const db = await getDb();
    const { rows } = await db.query(
      `SELECT code, url, created_at, expires_at, plan, clicks, discarded_at, discard_reason
       FROM links WHERE user_id = $1 AND ${conditions[status]}
       ORDER BY created_at DESC LIMIT $2`,
      [user.id, limit]
    );
    const origin = baseUrl(req);
    return toolPayload({
      links: rows.map((link) => ({
        code: link.code,
        short: `${origin}/${link.code}`,
        target: link.url,
        created_at: new Date(link.created_at).toISOString(),
        expires_at: link.expires_at ? new Date(link.expires_at).toISOString() : null,
        plan: link.plan,
        clicks: Number(link.clicks),
        status: link.discard_reason || "active",
      })),
    });
  }

  if (name === "revoke_link") {
    const code = typeof args?.code === "string" ? args.code : "";
    const link = await getLink(code);
    if (!link || String(link.user_id) !== String(user.id) || link.discard_reason === "revoked") {
      return toolPayload({ error: "not_found", message: "No account link uses this code." }, true);
    }
    await discardLink(code);
    return toolPayload({ code, status: "revoked" });
  }

  return toolPayload({ error: "unknown_tool", message: `Unknown tool: ${name}` }, true);
}

export async function GET() {
  return NextResponse.json({
    service: "tiurl-mcp",
    endpoint: "/mcp",
    transport: "streamable-http-json",
    authentication: "Authorization: Bearer sk_live_..., api-key: sk_live_..., or X-API-Key: sk_live_...",
    tools: TOOLS.map((tool) => tool.name),
  });
}

export async function POST(req) {
  let message;
  try {
    message = await req.json();
  } catch {
    return rpcError(null, -32700, "Parse error", 400);
  }
  const { id = null, method, params = {} } = message || {};
  if (message?.jsonrpc !== "2.0" || typeof method !== "string") {
    return rpcError(id, -32600, "Invalid JSON-RPC request", 400);
  }
  if (method.startsWith("notifications/")) {
    return new NextResponse(null, { status: 202 });
  }
  if (method === "initialize") {
    return rpcResult(id, {
      protocolVersion: typeof params.protocolVersion === "string" ? params.protocolVersion : "2025-03-26",
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: "tiurl", version: "1.0.0" },
      instructions: "Use an account API key as a bearer token to shorten, list, and revoke TiURL links.",
    });
  }
  if (method === "ping") return rpcResult(id, {});
  if (method === "tools/list") return rpcResult(id, { tools: TOOLS });
  if (method !== "tools/call") return rpcError(id, -32601, "Method not found");

  const user = await getApiUser(req);
  if (!user) return rpcError(id, -32001, "A valid bearer API key is required.", 401);
  const result = await callTool(req, user, params.name, params.arguments || {});
  return rpcResult(id, result);
}
