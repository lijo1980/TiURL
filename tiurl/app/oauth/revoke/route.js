import { oauthJson, oauthOptions, revokeOAuthToken } from "@/lib/oauth";

export const dynamic = "force-dynamic";

export async function POST(req) {
  let form;
  try {
    form = await req.formData();
  } catch {
    return oauthJson({ error: "invalid_request", error_description: "Use form-encoded revocation parameters." }, { status: 400 });
  }
  await revokeOAuthToken({ token: form.get("token"), clientId: form.get("client_id") });
  return new Response(null, { status: 200, headers: { "cache-control": "no-store", "access-control-allow-origin": "*" } });
}

export { oauthOptions as OPTIONS };
