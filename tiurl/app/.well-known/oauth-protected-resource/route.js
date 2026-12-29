import { oauthJson, oauthOptions, protectedResourceMetadata } from "@/lib/oauth";

export const dynamic = "force-dynamic";

export async function GET() {
  return oauthJson(protectedResourceMetadata(), { cacheControl: "public, max-age=300" });
}

export { oauthOptions as OPTIONS };
