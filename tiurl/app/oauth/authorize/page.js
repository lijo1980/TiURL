import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import OAuthAuthorize from "@/components/OAuthAuthorize";
import { getSessionUser } from "@/lib/auth";
import {
  authorizationErrorUrl,
  OAuthError,
  validateAuthorizationRequest,
} from "@/lib/oauth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Authorize MCP access · TiURL",
  robots: { index: false, follow: false },
};

function OAuthFrame({ children }) {
  return (
    <main className="oauth-page">
      <a className="brand" href="/"><span className="brand-name">TIURL.IN</span></a>
      {children}
    </main>
  );
}

export default async function AuthorizePage({ searchParams }) {
  const query = await searchParams;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    params.set(key, Array.isArray(value) ? value[0] || "" : value || "");
  }

  let authorization;
  try {
    authorization = await validateAuthorizationRequest(params);
  } catch (error) {
    if (!(error instanceof OAuthError)) throw error;
    if (error.redirectUri) redirect(authorizationErrorUrl(error));
    return (
      <OAuthFrame>
        <section className="oauth-card">
          <div className="kicker">oauth authorization</div>
          <h1>Unable to connect.</h1>
          <p>{error.message}</p>
          <a className="btn" href="/">Return to TiURL</a>
        </section>
      </OAuthFrame>
    );
  }

  const user = await getSessionUser({ cookies: await cookies() });
  const fields = {
    response_type: "code",
    client_id: authorization.client.client_id,
    redirect_uri: authorization.redirectUri,
    code_challenge: authorization.codeChallenge,
    code_challenge_method: "S256",
    scope: authorization.scope,
    resource: authorization.resource,
    state: authorization.state,
  };

  return (
    <OAuthFrame>
      <section className="oauth-card">
        <div className="kicker">secure mcp access</div>
        <h1>{user ? "Authorize connection" : "Connect with TiURL"}</h1>
        <OAuthAuthorize
          authorization={fields}
          clientName={authorization.client.client_name}
          initialUser={user}
        />
      </section>
      <p className="oauth-footnote">Authorization codes use PKCE and expire after 5 minutes. Access tokens expire after 1 hour.</p>
    </OAuthFrame>
  );
}
