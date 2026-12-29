import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  authorizationErrorUrl,
  createAuthorizationCode,
  OAuthError,
  validateAuthorizationRequest,
} from "@/lib/oauth";

export const dynamic = "force-dynamic";

export async function POST(req) {
  const origin = req.headers.get("origin");
  const expectedOrigin = `${req.headers.get("x-forwarded-proto") || req.nextUrl.protocol.replace(":", "")}://${req.headers.get("host")}`;
  if (origin && origin !== expectedOrigin) {
    return NextResponse.json({ error: "invalid_origin" }, { status: 403 });
  }
  const user = await getSessionUser(req);
  if (!user) return NextResponse.json({ error: "login_required" }, { status: 401 });
  const form = await req.formData();
  try {
    const authorization = await validateAuthorizationRequest(form);
    if (form.get("decision") !== "allow") {
      const error = new OAuthError("access_denied", "The user declined the authorization request.");
      error.redirectUri = authorization.redirectUri;
      error.state = authorization.state;
      return NextResponse.redirect(authorizationErrorUrl(error), 302);
    }
    return NextResponse.redirect(await createAuthorizationCode(user.id, authorization), 302);
  } catch (error) {
    if (!(error instanceof OAuthError)) throw error;
    if (error.redirectUri) return NextResponse.redirect(authorizationErrorUrl(error), 302);
    return NextResponse.json(
      { error: error.code, error_description: error.message },
      { status: error.status }
    );
  }
}
