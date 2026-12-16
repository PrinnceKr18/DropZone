import { z } from "zod";

import { db } from "@/lib/db";
import { escapeHtml } from "@/lib/email/templates";
import { verifyUnsubscribeToken } from "@/lib/email/unsubscribe";

const schema = z.object({ u: z.string().min(1).max(40), t: z.string().min(10).max(100) });

function page(title: string, body: string, status = 200) {
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0b10;color:#f5f5f7;font-family:Inter,Segoe UI,Arial,sans-serif">
<main style="max-width:420px;padding:24px;text-align:center"><h1 style="font-size:28px">${escapeHtml(title)}</h1>${body}
<p><a href="/" style="color:#22d3ee">Back to DROPZONE</a></p></main></body></html>`,
    { status, headers: { "Content-Type": "text/html; charset=utf-8" } },
  );
}

function parse(req: Request) {
  const p = new URL(req.url).searchParams;
  const parsed = schema.safeParse({ u: p.get("u"), t: p.get("t") });
  if (!parsed.success || !verifyUnsubscribeToken(parsed.data.u, parsed.data.t)) return null;
  return parsed.data.u;
}

/** GET shows a confirm button (so link scanners can't unsubscribe people by prefetching). */
export async function GET(req: Request) {
  if (!parse(req)) return page("Invalid link", "<p>This unsubscribe link is invalid.</p>", 400);
  const action = escapeHtml(new URL(req.url).pathname + new URL(req.url).search);
  return page(
    "Stop concert emails?",
    `<p style="color:#a1a1b5">You'll stop getting emails about new concerts. You can turn them back on in your library.</p>
<form method="post" action="${action}"><button style="background:#ff2e88;color:#0b0b10;border:0;border-radius:999px;padding:12px 24px;font-weight:700;cursor:pointer">Unsubscribe</button></form>`,
  );
}

/** POST performs it — also used by mail clients' one-click unsubscribe (RFC 8058). */
export async function POST(req: Request) {
  const userId = parse(req);
  if (!userId) return page("Invalid link", "<p>This unsubscribe link is invalid.</p>", 400);
  await db.user.updateMany({ where: { id: userId }, data: { emailAlerts: false } });
  return page(
    "You're unsubscribed",
    `<p style="color:#a1a1b5">No more concert emails. Turn them back on any time in your library.</p>`,
  );
}
