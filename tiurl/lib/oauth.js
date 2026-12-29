import crypto from "crypto";
import { getApiUser } from "@/lib/auth";
import { getDb, withTransaction } from "@/lib/db";

export const OAUTH_SCOPE = "mcp";
export const ACCESS_TOKEN_SECONDS = 60 * 60;
const REFRESH_TOKEN_SECONDS = 30 * 24 * 60 * 60;

const CORS_HEADERS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "Authorization, Content-Type, api-key, X-API-Key, MCP-Protocol-Version, MCP-Session-Id, Last-Event-ID",
  "access-control-expose-headers": "MCP-Protocol-Version, MCP-Session-Id, WWW-Authenticate",
  "access-control-max-age": "86400",
};

export class OAuthError extends Error {
  constructor(code, message, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
    this.redirectUri = null;
    this.state = "";
  }
}

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function randomToken(prefix) {
  return `${prefix}_${crypto.randomBytes(32).toString("base64url")}`;
}

export function getOAuthIssuer() {
  return (process.env.OAUTH_ISSUER || "https://www.tiurl.in").replace(/\/+$/, "");
}

export function getMcpResource() {
  return (process.env.MCP_RESOURCE_URL || "https://mcp.tiurl.in/mcp").replace(/\/+$/, "");
}

export function getMcpResourceMetadataUrl() {
  const resource = new URL(getMcpResource());
  const path = resource.pathname === "/" ? "" : resource.pathname.replace(/\/+$/, "");
  return `${resource.origin}/.well-known/oauth-protected-resource${path}`;
}

export function authorizationServerMetadata() {
  const issuer = getOAuthIssuer();
  return {
    issuer,
    authorization_endpoint: `${issuer}/oauth/authorize`,
    token_endpoint: `${issuer}/oauth/token`,
    registration_endpoint: `${issuer}/oauth/register`,
    revocation_endpoint: `${issuer}/oauth/revoke`,
    service_documentation: `${issuer}/docs#mcp`,
    scopes_supported: [OAUTH_SCOPE],
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    token_endpoint_auth_methods_supported: ["none"],
    revocation_endpoint_auth_methods_supported: ["none"],
    code_challenge_methods_supported: ["S256"],
    authorization_response_iss_parameter_supported: true,
  };
}

export function protectedResourceMetadata() {
  return {
    resource: getMcpResource(),
    authorization_servers: [getOAuthIssuer()],
    scopes_supported: [OAUTH_SCOPE],
    bearer_methods_supported: ["header"],
    resource_documentation: `${getOAuthIssuer()}/docs#mcp`,
  };
}

export function oauthJson(data, { status = 200, cacheControl = "no-store", headers = {} } = {}) {
  return Response.json(data, {
    status,
    headers: {
      ...CORS_HEADERS,
      "cache-control": cacheControl,
      ...(cacheControl === "no-store" ? { pragma: "no-cache" } : {}),
      ...headers,
    },
  });
}

export function oauthOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

function normalizeScope(scope) {
  const scopes = typeof scope === "string" && scope.trim() ? scope.trim().split(/\s+/) : [OAUTH_SCOPE];
  if (scopes.some((value) => value !== OAUTH_SCOPE)) {
    throw new OAuthError("invalid_scope", "Only the mcp scope is supported.");
  }
  return OAUTH_SCOPE;
}

function normalizeResource(resource) {
  const value = typeof resource === "string" && resource ? resource : getMcpResource();
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new OAuthError("invalid_target", "The resource must be an absolute HTTP(S) URL.");
  }
  if (!/^https?:$/.test(parsed.protocol) || parsed.username || parsed.password || parsed.search || parsed.hash) {
    throw new OAuthError("invalid_target", "The resource must be an absolute HTTP(S) URL without query or fragment.");
  }
  const normalized = `${parsed.origin}${parsed.pathname === "/" ? "" : parsed.pathname}`;
  if (normalized !== getMcpResource()) {
    throw new OAuthError("invalid_target", "The requested resource is not this TiURL MCP server.");
  }
  return getMcpResource();
}

function validateRedirectUri(value) {
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new OAuthError("invalid_redirect_uri", "Each redirect URI must be an absolute URL.");
  }
  const loopback = parsed.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname);
  if (parsed.protocol !== "https:" && !loopback) {
    throw new OAuthError("invalid_redirect_uri", "Redirect URIs must use HTTPS or an HTTP loopback address.");
  }
  if (parsed.username || parsed.password || parsed.hash) {
    throw new OAuthError("invalid_redirect_uri", "Redirect URIs cannot contain credentials or fragments.");
  }
  return parsed.toString();
}

async function findClient(queryable, clientId) {
  if (typeof clientId !== "string" || !clientId || clientId.length > 300) return null;
  const { rows } = await queryable.query("SELECT * FROM oauth_clients WHERE client_id = $1", [clientId]);
  return rows[0] || null;
}

export async function getOAuthClient(clientId) {
  return findClient(await getDb(), clientId);
}

export async function registerOAuthClient(body, createdIp) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new OAuthError("invalid_client_metadata", "Send OAuth client metadata as a JSON object.");
  }
  if (!Array.isArray(body.redirect_uris) || body.redirect_uris.length < 1 || body.redirect_uris.length > 10) {
    throw new OAuthError("invalid_redirect_uri", "Provide between 1 and 10 redirect URIs.");
  }
  const redirectUris = [...new Set(body.redirect_uris.map((uri) => {
    if (typeof uri !== "string" || uri.length > 2048) {
      throw new OAuthError("invalid_redirect_uri", "Each redirect URI must be a string of at most 2048 characters.");
    }
    return validateRedirectUri(uri);
  }))];

  const grantTypes = body.grant_types === undefined ? ["authorization_code", "refresh_token"] : body.grant_types;
  if (!Array.isArray(grantTypes) || !grantTypes.includes("authorization_code") ||
      grantTypes.some((value) => !["authorization_code", "refresh_token"].includes(value))) {
    throw new OAuthError("invalid_client_metadata", "Only authorization_code and refresh_token grants are supported.");
  }
  const responseTypes = body.response_types === undefined ? ["code"] : body.response_types;
  if (!Array.isArray(responseTypes) || responseTypes.length !== 1 || responseTypes[0] !== "code") {
    throw new OAuthError("invalid_client_metadata", "Only the code response type is supported.");
  }
  const authMethod = body.token_endpoint_auth_method || "none";
  if (authMethod !== "none") {
    throw new OAuthError("invalid_client_metadata", "MCP clients must use public-client authentication with PKCE.");
  }
  const scope = normalizeScope(body.scope);
  const clientName = typeof body.client_name === "string" && body.client_name.trim()
    ? body.client_name.trim().slice(0, 120)
    : "MCP client";
  let clientUri = null;
  if (body.client_uri) {
    try {
      const parsed = new URL(body.client_uri);
      if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.hash) throw new Error();
      clientUri = parsed.toString().slice(0, 2048);
    } catch {
      throw new OAuthError("invalid_client_metadata", "The client URI must be an HTTPS URL without credentials or fragments.");
    }
  }

  const db = await getDb();
  if (createdIp) {
    const { rows } = await db.query(
      "SELECT COUNT(*)::int AS count FROM oauth_clients WHERE created_ip = $1 AND created_at > NOW() - INTERVAL '1 hour'",
      [createdIp]
    );
    if (rows[0].count >= 60) {
      throw new OAuthError("rate_limit_exceeded", "Too many clients were registered from this IP. Try again later.", 429);
    }
  }

  const clientId = randomToken("tiurl_client");
  const issuedAt = Math.floor(Date.now() / 1000);
  await db.query(
    `INSERT INTO oauth_clients (
      client_id, client_name, client_uri, redirect_uris, grant_types, response_types,
      scope, token_endpoint_auth_method, created_ip
    ) VALUES ($1, $2, $3, $4::jsonb, $5::jsonb, $6::jsonb, $7, 'none', $8)`,
    [
      clientId,
      clientName,
      clientUri,
      JSON.stringify(redirectUris),
      JSON.stringify([...new Set(grantTypes)]),
      JSON.stringify(["code"]),
      scope,
      createdIp || null,
    ]
  );

  return {
    client_id: clientId,
    client_id_issued_at: issuedAt,
    client_name: clientName,
    ...(clientUri ? { client_uri: clientUri } : {}),
    redirect_uris: redirectUris,
    grant_types: [...new Set(grantTypes)],
    response_types: ["code"],
    scope,
    token_endpoint_auth_method: "none",
  };
}

export async function validateAuthorizationRequest(params) {
  const requestedState = params.get("state");
  const state = typeof requestedState === "string" ? requestedState : "";
  const client = await getOAuthClient(params.get("client_id"));
  if (!client) throw new OAuthError("invalid_client", "The OAuth client is not registered.");

  const requestedRedirect = params.get("redirect_uri");
  const redirectUri = requestedRedirect || (client.redirect_uris.length === 1 ? client.redirect_uris[0] : "");
  if (!redirectUri || !client.redirect_uris.includes(redirectUri)) {
    throw new OAuthError("invalid_redirect_uri", "The redirect URI does not match this client's registration.");
  }

  try {
    if (state.length > 2048) {
      throw new OAuthError("invalid_request", "The state parameter is too long.");
    }
    if (params.get("response_type") !== "code") {
      throw new OAuthError("unsupported_response_type", "Use response_type=code.");
    }
    const scope = normalizeScope(params.get("scope"));
    const resource = normalizeResource(params.get("resource"));
    const challenge = params.get("code_challenge") || "";
    if (params.get("code_challenge_method") !== "S256" || !/^[A-Za-z0-9_-]{43,128}$/.test(challenge)) {
      throw new OAuthError("invalid_request", "A valid S256 PKCE code challenge is required.");
    }
    return {
      client,
      redirectUri,
      scope,
      resource,
      codeChallenge: challenge,
      state,
    };
  } catch (error) {
    if (error instanceof OAuthError) {
      error.redirectUri = redirectUri;
      error.state = state;
    }
    throw error;
  }
}

export function authorizationErrorUrl(error) {
  const url = new URL(error.redirectUri);
  url.searchParams.set("error", error.code);
  url.searchParams.set("error_description", error.message);
  url.searchParams.set("iss", getOAuthIssuer());
  if (error.state) url.searchParams.set("state", error.state);
  return url.toString();
}

export async function createAuthorizationCode(userId, authorization) {
  const code = randomToken("tiurl_code");
  const db = await getDb();
  await db.query(
    `INSERT INTO oauth_authorization_codes (
      code_hash, client_id, user_id, redirect_uri, code_challenge, scope, resource, expires_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW() + INTERVAL '5 minutes')`,
    [
      hashToken(code),
      authorization.client.client_id,
      userId,
      authorization.redirectUri,
      authorization.codeChallenge,
      authorization.scope,
      authorization.resource,
    ]
  );
  const url = new URL(authorization.redirectUri);
  url.searchParams.set("code", code);
  url.searchParams.set("iss", getOAuthIssuer());
  if (authorization.state) url.searchParams.set("state", authorization.state);
  return url.toString();
}

function verifyPkce(verifier, challenge) {
  if (typeof verifier !== "string" || !/^[A-Za-z0-9._~-]{43,128}$/.test(verifier)) return false;
  const actual = Buffer.from(crypto.createHash("sha256").update(verifier).digest("base64url"));
  const expected = Buffer.from(challenge);
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

async function issueTokens(queryable, client, userId, scope, resource) {
  const accessToken = randomToken("tiurl_at");
  const refreshToken = randomToken("tiurl_rt");
  await queryable.query(
    `INSERT INTO oauth_access_tokens (token_hash, client_id, user_id, scope, resource, expires_at)
     VALUES ($1, $2, $3, $4, $5, NOW() + INTERVAL '1 hour')`,
    [hashToken(accessToken), client.client_id, userId, scope, resource]
  );
  const includeRefresh = client.grant_types.includes("refresh_token");
  if (includeRefresh) {
    await queryable.query(
      `INSERT INTO oauth_refresh_tokens (token_hash, client_id, user_id, scope, resource, expires_at)
       VALUES ($1, $2, $3, $4, $5, NOW() + INTERVAL '30 days')`,
      [hashToken(refreshToken), client.client_id, userId, scope, resource]
    );
  }
  return {
    access_token: accessToken,
    token_type: "Bearer",
    expires_in: ACCESS_TOKEN_SECONDS,
    scope,
    ...(includeRefresh ? { refresh_token: refreshToken } : {}),
  };
}

async function cleanExpiredTokens(queryable) {
  await queryable.query("DELETE FROM oauth_authorization_codes WHERE expires_at < NOW() - INTERVAL '1 day'");
  await queryable.query("DELETE FROM oauth_access_tokens WHERE expires_at < NOW() - INTERVAL '7 days'");
  await queryable.query("DELETE FROM oauth_refresh_tokens WHERE expires_at < NOW() - INTERVAL '7 days'");
}

export async function exchangeAuthorizationCode({ code, clientId, redirectUri, codeVerifier, resource }) {
  return withTransaction(async (db) => {
    const { rows } = await db.query(
      `UPDATE oauth_authorization_codes SET consumed_at = NOW()
       WHERE code_hash = $1 AND consumed_at IS NULL AND expires_at > NOW()
       RETURNING client_id, user_id, redirect_uri, code_challenge, scope, resource`,
      [hashToken(typeof code === "string" ? code : "")]
    );
    const authorization = rows[0];
    if (!authorization || authorization.client_id !== clientId || authorization.redirect_uri !== redirectUri ||
        !verifyPkce(codeVerifier, authorization.code_challenge)) {
      throw new OAuthError("invalid_grant", "The authorization code, redirect URI, client, or PKCE verifier is invalid.");
    }
    if (resource && normalizeResource(resource) !== authorization.resource) {
      throw new OAuthError("invalid_target", "The token resource does not match the authorization request.");
    }
    const client = await findClient(db, clientId);
    if (!client) throw new OAuthError("invalid_client", "The OAuth client is not registered.");
    const tokens = await issueTokens(
      db,
      client,
      authorization.user_id,
      authorization.scope,
      authorization.resource
    );
    await cleanExpiredTokens(db);
    return tokens;
  });
}

export async function refreshOAuthToken({ refreshToken, clientId, resource }) {
  return withTransaction(async (db) => {
    const { rows } = await db.query(
      `SELECT * FROM oauth_refresh_tokens
       WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > NOW()
       FOR UPDATE`,
      [hashToken(typeof refreshToken === "string" ? refreshToken : "")]
    );
    const grant = rows[0];
    if (!grant || grant.client_id !== clientId || !grant.scope.split(/\s+/).includes(OAUTH_SCOPE)) {
      throw new OAuthError("invalid_grant", "The refresh token or client is invalid.");
    }
    if (resource && normalizeResource(resource) !== grant.resource) {
      throw new OAuthError("invalid_target", "The token resource does not match the original grant.");
    }
    const client = await findClient(db, clientId);
    if (!client || !client.grant_types.includes("refresh_token")) {
      throw new OAuthError("invalid_client", "This client cannot use refresh tokens.");
    }
    await db.query("UPDATE oauth_refresh_tokens SET revoked_at = NOW() WHERE token_hash = $1", [hashToken(refreshToken)]);
    const tokens = await issueTokens(db, client, grant.user_id, grant.scope, grant.resource);
    await cleanExpiredTokens(db);
    return tokens;
  });
}

export async function revokeOAuthToken({ token, clientId }) {
  if (typeof token !== "string" || !token || typeof clientId !== "string" || !clientId) return;
  const db = await getDb();
  const tokenHash = hashToken(token);
  await db.query(
    "UPDATE oauth_access_tokens SET revoked_at = NOW() WHERE token_hash = $1 AND client_id = $2 AND revoked_at IS NULL",
    [tokenHash, clientId]
  );
  await db.query(
    "UPDATE oauth_refresh_tokens SET revoked_at = NOW() WHERE token_hash = $1 AND client_id = $2 AND revoked_at IS NULL",
    [tokenHash, clientId]
  );
}

export async function getMcpUser(req) {
  const apiUser = await getApiUser(req);
  if (apiUser) return apiUser;
  const match = (req.headers.get("authorization") || "").match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  const db = await getDb();
  const { rows } = await db.query(
    `UPDATE oauth_access_tokens AS tokens SET last_used_at = NOW()
     FROM users
     WHERE users.id = tokens.user_id AND tokens.token_hash = $1
       AND tokens.revoked_at IS NULL AND tokens.expires_at > NOW()
       AND tokens.resource = $2 AND tokens.scope = $3
     RETURNING users.id, users.email, users.name, users.billing_phone, users.plan, users.role, users.plan_renews_at`,
    [hashToken(match[1]), getMcpResource(), OAUTH_SCOPE]
  );
  return rows[0] || null;
}

export function mcpAuthenticateHeader() {
  return `Bearer resource_metadata="${getMcpResourceMetadataUrl()}", scope="${OAUTH_SCOPE}"`;
}

export { CORS_HEADERS as MCP_CORS_HEADERS, REFRESH_TOKEN_SECONDS };
