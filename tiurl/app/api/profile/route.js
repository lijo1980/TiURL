import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function PATCH(req) {
  const user = await getSessionUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  let body;
  try {
    body = await req.json();
  } catch {
    body = null;
  }
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (name.length > 80) {
    return NextResponse.json({ error: "invalid_name", message: "Name must be 80 characters or fewer." }, { status: 400 });
  }
  const billingPhone = typeof body?.billingPhone === "string" ? body.billingPhone.replace(/[^\d+]/g, "") : "";
  if (billingPhone && !/^\+?\d{8,15}$/.test(billingPhone)) {
    return NextResponse.json({ error: "invalid_phone", message: "Enter a valid billing phone with country code." }, { status: 400 });
  }
  const db = await getDb();
  const { rows } = await db.query(
    "UPDATE users SET name = $1, billing_phone = $2 WHERE id = $3 RETURNING id, email, name, billing_phone, plan, plan_renews_at",
    [name || null, billingPhone || null, user.id]
  );
  return NextResponse.json({ user: rows[0] });
}
