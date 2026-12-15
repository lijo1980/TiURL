import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { discardLink, getLink } from "@/lib/store";

export const dynamic = "force-dynamic";

async function ownedLink(req, code) {
  const user = await getSessionUser(req);
  if (!user) return { user: null, link: null };
  const link = await getLink(code);
  if (!link || String(link.user_id) !== String(user.id)) return { user, link: null };
  return { user, link };
}

export async function GET(req, { params }) {
  const { code } = await params;
  const { user, link } = await ownedLink(req, code);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!link) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const origin = `${req.headers.get("x-forwarded-proto") || "http"}://${req.headers.get("x-forwarded-host") || req.headers.get("host") || "www.tiurl.in"}`;
  return NextResponse.json({
    code: link.code,
    short: `${origin}/${link.code}`,
    target: link.url,
    created_at: new Date(link.created_at).toISOString(),
    expires_at: link.expires_at ? new Date(link.expires_at).toISOString() : null,
    plan: link.plan,
    clicks: Number(link.clicks),
    status: link.discard_reason || "active",
  });
}

export async function DELETE(req, { params }) {
  const { code } = await params;
  const { user, link } = await ownedLink(req, code);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!link) return NextResponse.json({ error: "not_found" }, { status: 404 });
  await discardLink(code);
  return new NextResponse(null, { status: 204 });
}
