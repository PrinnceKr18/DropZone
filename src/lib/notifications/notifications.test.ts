import { describe, expect, it } from "vitest";

import { concertDigestEmail, escapeHtml } from "@/lib/email/templates";
import { unsubscribeToken, unsubscribeUrl, verifyUnsubscribeToken } from "@/lib/email/unsubscribe";
import { planNotifications } from "./match";

describe("planNotifications", () => {
  const concerts = [
    { id: "c1", city: "Jaipur", artistIds: ["diljit"] },
    { id: "c2", city: "Mumbai", artistIds: ["badshah", "neha"] },
  ];
  const follows = [
    { userId: "u1", artistId: "diljit", city: null },
    { userId: "u1", artistId: null, city: "jaipur" },
    { userId: "u2", artistId: null, city: "mumbai" },
    { userId: "u3", artistId: "arijit", city: null },
  ];

  it("matches artist and city follows, merging reasons per concert", () => {
    const plan = planNotifications(concerts, follows);
    expect(plan.get("u1")).toEqual([
      {
        concertId: "c1",
        reasons: [
          { kind: "artist", artistId: "diljit" },
          { kind: "city", city: "jaipur" },
        ],
      },
    ]);
    expect(plan.get("u2")?.map((x) => x.concertId)).toEqual(["c2"]);
    expect(plan.has("u3")).toBe(false);
  });

  it("never repeats a concert already sent to that user", () => {
    const plan = planNotifications(concerts, follows, new Set(["u1:c1"]));
    expect(plan.has("u1")).toBe(false);
    expect(plan.has("u2")).toBe(true);
  });
});

describe("unsubscribe tokens", () => {
  const key = "test-secret";
  it("verifies its own token", () =>
    expect(verifyUnsubscribeToken("u1", unsubscribeToken("u1", key), key)).toBe(true));
  it("rejects another user's token or a tampered one", () => {
    expect(verifyUnsubscribeToken("u2", unsubscribeToken("u1", key), key)).toBe(false);
    expect(verifyUnsubscribeToken("u1", "nope", key)).toBe(false);
  });
  it("builds a link", () =>
    expect(unsubscribeUrl("https://x.test", "u1", key)).toMatch(
      /^https:\/\/x\.test\/api\/unsubscribe\?u=u1&t=/,
    ));
});

describe("email templates", () => {
  it("escapes HTML", () =>
    expect(escapeHtml(`<a href="x">&'`)).toBe("&lt;a href=&quot;x&quot;&gt;&amp;&#39;"));
  it("builds a digest with an unsubscribe link and safe content", () => {
    const mail = concertDigestEmail(
      "Asha <script>",
      [
        {
          title: "Live <b>",
          url: "https://x.test/c",
          when: "Sat, 27 Dec",
          venue: "Stadium",
          artists: "A",
          because: "You follow A",
        },
      ],
      "https://x.test/unsub",
      "https://x.test/me",
    );
    expect(mail.subject).toBe("New: Live <b> — Sat, 27 Dec");
    expect(mail.html).toContain("https://x.test/unsub");
    expect(mail.html).not.toContain("<script>");
    expect(mail.html).toContain("Live &lt;b&gt;");
    expect(mail.text).toContain("Unsubscribe: https://x.test/unsub");
  });
});
