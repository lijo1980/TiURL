import { NextResponse } from "next/server";

export function proxy(request) {
  const entry = {
    type: "payment_webhook_request",
    method: request.method,
    path: request.nextUrl.pathname,
    host: request.headers.get("host"),
    eventId: request.headers.get("x-razorpay-event-id"),
    userAgent: request.headers.get("user-agent"),
    cloudflareRay: request.headers.get("cf-ray"),
    authorizationPresent: request.headers.has("authorization"),
    apiKeyPresent: request.headers.has("api-key") || request.headers.has("x-api-key"),
  };
  console.log(JSON.stringify(entry));
  const response = NextResponse.next();
  response.headers.set("x-tiurl-webhook-seen", "true");
  return response;
}

export const config = {
  matcher: ["/api/v1/payments/:provider/webhook", "/v1/payments/:provider/webhook"],
};
