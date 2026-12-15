import { NextResponse } from "next/server";
import { clearSessionCookie, destroySession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req) {
  await destroySession(req);
  const response = new NextResponse(null, { status: 204 });
  clearSessionCookie(response, req);
  return response;
}
