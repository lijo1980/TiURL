import { NextResponse } from "next/server";
import { getSessionUser, hashPassword, verifyLogin } from "@/lib/auth";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(req) {
  const user = await getSessionUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  let body;
  try {
    body = await req.json();
  } catch {
    body = null;
  }
  const currentPassword = typeof body?.currentPassword === "string" ? body.currentPassword : "";
  const newPassword = typeof body?.newPassword === "string" ? body.newPassword : "";
  if (newPassword.length < 8 || newPassword.length > 128) {
    return NextResponse.json({ error: "invalid_password", message: "New password must be between 8 and 128 characters." }, { status: 400 });
  }

  const db = await getDb();
  const { rows } = await db.query("SELECT password_hash FROM users WHERE id = $1", [user.id]);
  if (rows[0]?.password_hash && !await verifyLogin(user.email, currentPassword)) {
    return NextResponse.json({ error: "invalid_password", message: "Current password is incorrect." }, { status: 403 });
  }
  await db.query("UPDATE users SET password_hash = $1 WHERE id = $2", [hashPassword(newPassword), user.id]);
  return NextResponse.json({ ok: true });
}
