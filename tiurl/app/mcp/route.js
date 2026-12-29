import { NextResponse } from "next/server";
import {
  AdminAccessError,
  currentUserPayload,
  getAdminMetrics,
  isSuperadmin,
  listAccounts,
} from "@/lib/admin";
import { getDb } from "@/lib/db";
import {
  getMcpResourceMetadataUrl,
  getMcpUser,
  mcpAuthenticateHeader,
  MCP_CORS_HEADERS,
} from "@/lib/oauth";
import { createShortUrl } from "@/lib/shorten";
import { discardLink, getLink } from "@/lib/store";

export const dynamic = "force-dynamic";

// Every tool declares all three hints explicitly; ChatGPT app review rejects tools that omit one.
// openWorldHint marks tools that change what is publicly reachable on the internet.
const READ_ONLY = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };

// Sent to the model on initialize. ChatGPT app review reads it: keep it to how the tools
// fit together, with nothing about sign-in or credentials and nothing that varies by user.
const SERVER_INSTRUCTIONS = [
  "TiURL creates and manages short links for the signed-in account.",
  "Use shorten_url to shorten an http or https URL.",
  "Use list_links to see the account's links, their click counts and their expiry dates.",
  "revoke_link takes a code from shorten_url or list_links.",
  "Revoking is permanent, so confirm the link with the user first.",
].join(" ");

const TOOLS = [
  {
    name: "shorten_url",
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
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
    annotations: READ_ONLY,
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
    annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: true },
    description: "Revoke a link owned by the authenticated TiURL account.",
    inputSchema: {
      type: "object",
      properties: { code: { type: "string", description: "Short-link code" } },
      required: ["code"],
      additionalProperties: false,
    },
  },
  {
    name: "get_current_user",
    annotations: READ_ONLY,
    description: "Return the authenticated account's email, role, subscription plan, and permitted MCP tools.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
];

const ADMIN_TOOLS = [
  {
    name: "list_accounts",
    annotations: READ_ONLY,
    description: "Superadmin only. List TiURL accounts with plan, role, link count, and active subscriptions.",
    inputSchema: {
      type: "object",
      properties: {
        search: { type: "string", description: "Optional email search" },
        limit: { type: "number", minimum: 1, maximum: 100, default: 50 },
        offset: { type: "number", minimum: 0, default: 0 },
      },
      additionalProperties: false,
    },
  },
  {
    name: "get_admin_metrics",
    annotations: READ_ONLY,
    description: "Superadmin only. Return customer, URL, subscription, and active-subscription MRR metrics.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
];

function availableTools(user) {
  return isSuperadmin(user) ? [...TOOLS, ...ADMIN_TOOLS] : TOOLS;
}

function rpcResult(id, result, status = 200) {
  return NextResponse.json({ jsonrpc: "2.0", id, result }, { status, headers: MCP_CORS_HEADERS });
}

function rpcError(id, code, message, status = 200, headers = {}) {
  return NextResponse.json(
    { jsonrpc: "2.0", id, error: { code, message } },
    { status, headers: { ...MCP_CORS_HEADERS, ...headers } }
  );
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
    const result = await createShortUrl({ url: args?.url, user, req });
    return toolPayload(result.data, result.status < 200 || result.status >= 300);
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

  if (name === "get_current_user") return toolPayload(currentUserPayload(user));
  if (name === "list_accounts") return toolPayload(await listAccounts(user, args));
  if (name === "get_admin_metrics") return toolPayload(await getAdminMetrics(user));

  return toolPayload({ error: "unknown_tool", message: `Unknown tool: ${name}` }, true);
}

export async function GET() {
  return NextResponse.json({
    service: "tiurl-mcp",
    endpoint: "/mcp",
    transport: "streamable-http-json",
    authentication: {
      oauth: getMcpResourceMetadataUrl(),
      api_key: "Authorization: Bearer sk_live_..., api-key: sk_live_..., or X-API-Key: sk_live_...",
    },
    tools: [...TOOLS, ...ADMIN_TOOLS].map((tool) => tool.name),
  }, { headers: MCP_CORS_HEADERS });
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: MCP_CORS_HEADERS });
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
    return new NextResponse(null, { status: 202, headers: MCP_CORS_HEADERS });
  }

  const user = await getMcpUser(req);
  if (!user) {
    return rpcError(
      id,
      -32001,
      "A valid API key or OAuth access token is required.",
      401,
      { "www-authenticate": mcpAuthenticateHeader() }
    );
  }

  if (method === "initialize") {
    return rpcResult(id, {
      protocolVersion: typeof params.protocolVersion === "string" ? params.protocolVersion : "2025-03-26",
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: "tiurl", version: "1.2.0" },
      instructions: SERVER_INSTRUCTIONS,
    });
  }
  if (method === "ping") return rpcResult(id, {});
  if (method === "tools/list") return rpcResult(id, { tools: availableTools(user) });
  if (method !== "tools/call") return rpcError(id, -32601, "Method not found");

  try {
    const result = await callTool(req, user, params.name, params.arguments || {});
    return rpcResult(id, result);
  } catch (error) {
    if (!(error instanceof AdminAccessError)) throw error;
    return rpcError(id, -32003, "Superadmin access required.", 403);
  }
}
