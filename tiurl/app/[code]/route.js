import { getLink, incrementClicks } from "@/lib/store";

export const dynamic = "force-dynamic";

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function page(title, line1, line2, status) {
  const html = `<!doctype html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>${title} · tiurl.in</title>
<style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0a0e14;color:#f5f8fc;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;background-image:linear-gradient(rgba(127,164,204,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(127,164,204,.07) 1px,transparent 1px);background-size:46px 46px}
.card{border:1px solid #3a4c61;background:#17212e;border-radius:14px;padding:36px 42px;max-width:600px;margin:24px}
h1{font-size:42px;margin:0 0 12px;letter-spacing:-.02em;color:#fff}
.c{color:#b3c1d1;font-size:15px;line-height:1.75;margin:0}
a.tag{display:inline-block;margin-top:20px;font-size:13px;color:#61e7ca;border:1px solid #2a6658;background:#12352f;border-radius:8px;padding:7px 13px;text-decoration:none}
</style></head>
<body><div class="card"><h1>${title}</h1><p class="c">${line1}</p><p class="c" style="margin-top:8px">${line2}</p><a class="tag" href="/">tiurl.in · headless links</a></div></body></html>`;
  return new Response(html, {
    status,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}

export async function GET(req, { params }) {
  const { code } = await params;
  const safeCode = escapeHtml(code);

  if (!/^[A-Za-z0-9]{4,12}$/.test(code)) {
    return page("404", `No link lives at tiurl.in/${safeCode}.`, "That doesn't look like a tiurl code at all.", 404);
  }

  const link = await getLink(code);

  if (!link || link.discard_reason === "revoked") {
    return page(
      "404",
      `No link lives at tiurl.in/${safeCode}.`,
      "Codes are never recycled · once gone, always gone.",
      404
    );
  }

  if (link.discard_reason === "expired") {
    const expiry = new Date(link.expires_at).toISOString().slice(0, 10);
    return page(
      "410 GONE",
      `tiurl.in/${safeCode} expired on ${expiry}.`,
      "The destination was discarded automatically. Anonymous links live 48 hours; Free account links live 30 days.",
      410
    );
  }

  await incrementClicks(code);

  return new Response(null, {
    status: 302,
    headers: { location: link.url, "cache-control": "no-store" },
  });
}
