import {
  exchangeAuthorizationCode,
  OAuthError,
  oauthJson,
  oauthOptions,
  refreshOAuthToken,
} from "@/lib/oauth";

export const dynamic = "force-dynamic";

export async function POST(req) {
  let form;
  try {
    form = await req.formData();
  } catch {
    return oauthJson(
      { error: "invalid_request", error_description: "Use application/x-www-form-urlencoded token parameters." },
      { status: 400 }
    );
  }

  try {
    const grantType = form.get("grant_type");
    const resource = form.get("resource");
    const clientId = form.get("client_id");
    let tokens;
    if (grantType === "authorization_code") {
      tokens = await exchangeAuthorizationCode({
        code: form.get("code"),
        clientId,
        redirectUri: form.get("redirect_uri"),
        codeVerifier: form.get("code_verifier"),
        resource,
      });
    } else if (grantType === "refresh_token") {
      tokens = await refreshOAuthToken({ refreshToken: form.get("refresh_token"), clientId, resource });
    } else {
      throw new OAuthError("unsupported_grant_type", "Use authorization_code or refresh_token.");
    }
    return oauthJson(tokens);
  } catch (error) {
    if (!(error instanceof OAuthError)) throw error;
    return oauthJson(
      { error: error.code, error_description: error.message },
      { status: error.status }
    );
  }
}

export { oauthOptions as OPTIONS };
