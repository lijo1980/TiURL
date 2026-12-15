import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    service: "tiurl",
    version: "v1",
    endpoints: {
      shorten: "POST /v1/shorten",
      inspect: "GET /v1/links/:code",
      revoke: "DELETE /v1/links/:code",
    },
    authentication: "Authorization: Bearer sk_live_..., api-key: sk_live_..., or X-API-Key: sk_live_...",
  });
}
