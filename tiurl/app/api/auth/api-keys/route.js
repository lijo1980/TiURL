import { NextResponse } from "next/server";
import { createApiKey, getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req) {
  const user = await getSessionUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const db = await getDb();
  const { rows } = await db.query(
    `SELECT id, name, prefix, created_at, last_used_at, revoked_at
     FROM api_keys WHERE user_id = $1 ORDER BY created_at DESC`,
    [user.id]
  );
  return NextResponse.json({ keys: rows });
}

export async function POST(req) {
  const user = await getSessionUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  let body = null;
  try {
    body = await req.json();
  } catch {
    body = null;
  }
  const name = typeof body?.name === "string" ? body.name.trim() : "Default";
  const key = await createApiKey(user.id, name);
  return NextResponse.json(key, { status: 201 });
}

export async function DELETE(req) {
  const user = await getSessionUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  let body = null;
  try {
    body = await req.json();
  } catch {
    body = null;
  }
  const id = Number(body?.id);
  if (!Number.isInteger(id)) {
    return NextResponse.json({ error: "invalid_key_id" }, { status: 400 });
  }
  const db = await getDb();
  await db.query(
    "UPDATE api_keys SET revoked_at = NOW() WHERE id = $1 AND user_id = $2 AND revoked_at IS NULL",
    [id, user.id]
  );
  return new NextResponse(null, { status: 204 });
}
