import crypto from "crypto";
import { NextResponse } from "next/server";
import { discardLink, getLink } from "@/lib/store";

export const dynamic = "force-dynamic";

function tokenMatches(supplied, stored) {
  if (!stored || supplied.length !== stored.length) return false;
  return crypto.timingSafeEqual(Buffer.from(supplied), Buffer.from(stored));
}

export async function GET(req, { params }) {
  const { code } = await params;
  const link = await getLink(code);

  if (!link || link.discard_reason === "revoked") {
    return NextResponse.json({ error: "not_found", message: `No link tiurl.in/${code}.` }, { status: 404 });
  }

  const expired = link.discard_reason === "expired";

  return NextResponse.json({
    code: link.code,
    target: link.url,
    created_at: new Date(link.created_at).toISOString(),
    expires_at: link.expires_at ? new Date(link.expires_at).toISOString() : null,
    plan: link.plan,
    clicks: Number(link.clicks),
    status: expired ? "expired" : "active",
  });
}

export async function DELETE(req, { params }) {
  const { code } = await params;
  const link = await getLink(code);

  if (!link || link.discard_reason === "revoked") {
    return NextResponse.json({ error: "not_found", message: `No link tiurl.in/${code}.` }, { status: 404 });
  }

  const token = req.headers.get("x-revoke-token") || "";
  if (!tokenMatches(token, link.revoke_token)) {
    return NextResponse.json(
      { error: "forbidden", message: "A valid x-revoke-token header is required." },
      { status: 403 }
    );
  }

  await discardLink(code);
  return new NextResponse(null, { status: 204 });
}
