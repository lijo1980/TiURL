import { NextResponse } from "next/server";
import { ApiAuthError, getRequestUser } from "@/lib/auth";
import { createShortUrl } from "@/lib/shorten";

export const dynamic = "force-dynamic";

export async function POST(req) {
  let body = null;
  try {
    body = await req.json();
  } catch {
    body = null;
  }

  let user;
  try {
    user = await getRequestUser(req);
  } catch (error) {
    if (!(error instanceof ApiAuthError)) throw error;
    return NextResponse.json(
      { error: "unauthorized", message: "A valid bearer API key is required." },
      { status: 401 }
    );
  }

  const result = await createShortUrl({ url: body?.url, user, req });
  return NextResponse.json(result.data, { status: result.status, headers: result.headers });
}
