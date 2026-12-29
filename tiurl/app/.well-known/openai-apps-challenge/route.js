// OpenAI Apps domain verification for the ChatGPT submission of mcp.tiurl.in.
// The token is public by design: OpenAI reads it from this URL.
export const dynamic = "force-static";

export function GET() {
  return new Response("MG-bkRaYgUxmC4pWl_0-F7tViQvKc_CA4uGyOqdZ0E4", {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
