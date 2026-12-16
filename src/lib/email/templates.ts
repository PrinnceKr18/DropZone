// Minimal, inline-styled HTML emails (+ plain-text versions). All dynamic text is escaped.

export function escapeHtml(s: string): string {
  return s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
}

const shell = (body: string, footer = "") => `<!doctype html>
<html><body style="margin:0;background:#0b0b10;color:#f5f5f7;font-family:Inter,Segoe UI,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:520px">
<tr><td style="font-size:28px;font-weight:800;letter-spacing:2px;padding-bottom:24px"><span style="color:#ff2e88">DROP</span>ZONE</td></tr>
<tr><td>${body}</td></tr>
<tr><td style="padding-top:32px;font-size:12px;color:#a1a1b5">${footer}</td></tr>
</table></td></tr></table></body></html>`;

const button = (href: string, label: string) =>
  `<a href="${escapeHtml(href)}" style="display:inline-block;background:#ff2e88;color:#0b0b10;font-weight:700;text-decoration:none;padding:14px 28px;border-radius:999px">${escapeHtml(label)}</a>`;

export function magicLinkEmail(url: string, host: string) {
  return {
    subject: `Sign in to DROPZONE`,
    html: shell(
      `<p style="font-size:18px;margin:0 0 24px">Tap the button to sign in. The link expires in 24 hours and works once.</p>${button(url, "Sign in")}`,
      `If you didn't ask for this, ignore this email — nobody can sign in without the link. Sent by ${escapeHtml(host)}.`,
    ),
    text: `Sign in to DROPZONE:\n${url}\n\nIf you didn't ask for this, ignore this email.`,
  };
}

export type DigestConcert = {
  title: string;
  url: string;
  when: string; // already formatted in IST
  venue: string;
  artists: string;
  because: string; // e.g. "You follow Diljit Dosanjh"
};

export function concertDigestEmail(
  name: string | null,
  concerts: DigestConcert[],
  unsubscribe: string,
  manage: string,
) {
  const first = concerts[0]!;
  const subject =
    concerts.length === 1
      ? `New: ${first.title} — ${first.when}`
      : `${concerts.length} new concerts for you`;
  const items = concerts
    .map(
      (
        c,
      ) => `<tr><td style="padding:16px;border:1px solid #26263a;border-radius:12px;background:#13131b">
<p style="margin:0;font-size:12px;color:#22d3ee;text-transform:uppercase;letter-spacing:1px">${escapeHtml(c.because)}</p>
<p style="margin:6px 0 4px;font-size:18px;font-weight:700"><a href="${escapeHtml(c.url)}" style="color:#f5f5f7;text-decoration:none">${escapeHtml(c.title)}</a></p>
<p style="margin:0;color:#a1a1b5">${escapeHtml(c.artists)}<br>${escapeHtml(c.when)} · ${escapeHtml(c.venue)}</p>
</td></tr><tr><td style="height:12px"></td></tr>`,
    )
    .join("");
  const html = shell(
    `<p style="font-size:18px;margin:0 0 20px">Hey${name ? ` ${escapeHtml(name.split(" ")[0]!)}` : ""} — new shows just dropped for artists and cities you follow.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${items}</table>`,
    `You get these because you follow artists or cities on DROPZONE. <a href="${escapeHtml(manage)}" style="color:#a1a1b5">Manage follows</a> · <a href="${escapeHtml(unsubscribe)}" style="color:#a1a1b5">Unsubscribe from concert emails</a>`,
  );
  const text = [
    "New concerts for you on DROPZONE:",
    "",
    ...concerts.map(
      (c) => `• ${c.title} — ${c.when}, ${c.venue}\n  ${c.artists}\n  (${c.because})\n  ${c.url}`,
    ),
    "",
    `Unsubscribe: ${unsubscribe}`,
  ].join("\n");
  return { subject, html, text };
}
