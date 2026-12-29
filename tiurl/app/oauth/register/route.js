import { OAuthError, oauthJson, oauthOptions, registerOAuthClient } from "@/lib/oauth";

export const dynamic = "force-dynamic";

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return oauthJson({ error: "invalid_client_metadata", error_description: "Send valid JSON client metadata." }, { status: 400 });
  }
  const createdIp = (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
  try {
    const client = await registerOAuthClient(body, createdIp);
    return oauthJson(client, { status: 201 });
  } catch (error) {
    if (!(error instanceof OAuthError)) throw error;
    return oauthJson(
      { error: error.code, error_description: error.message },
      { status: error.status }
    );
  }
}

export { oauthOptions as OPTIONS };
