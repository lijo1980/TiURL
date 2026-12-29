import { authorizationServerMetadata, oauthJson, oauthOptions } from "@/lib/oauth";

export const dynamic = "force-dynamic";

export async function GET() {
  return oauthJson(authorizationServerMetadata(), { cacheControl: "public, max-age=300" });
}

export { oauthOptions as OPTIONS };
