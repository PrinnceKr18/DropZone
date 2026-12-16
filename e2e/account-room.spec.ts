import { expect, expectNoA11yViolations, test } from "./fixtures";

test.describe("accounts, admin and party rooms (signed out)", () => {
  test("library and admin send you to sign in, and come back after", async ({ page }) => {
    await page.goto("/me");
    await expect(page).toHaveURL(/\/signin\?callbackUrl=%2Fme/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/signin\?callbackUrl=%2Fadmin/);
    await expect(page.getByRole("textbox", { name: /email/i })).toBeVisible();
    await expectNoA11yViolations(page);
  });

  test("admin actions and APIs refuse anonymous callers", async ({ request }) => {
    const res = await request.get("/api/me");
    expect(await res.json()).toEqual({ user: null });
    const cron = await request.get("/api/cron/notify");
    expect(cron.status()).toBe(401);
  });

  test("party room: join form validates the code", async ({ page }) => {
    await page.goto("/room");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const code = page.getByRole("textbox", { name: /room code/i });
    await code.fill("12");
    await page.getByRole("button", { name: /join/i }).click();
    await expect(page.getByText(/room codes are 6/i)).toBeVisible();
    await expectNoA11yViolations(page);
  });

  test("party room: unknown code is a 404 and the API rejects bad input", async ({
    page,
    request,
  }) => {
    const res = await page.goto("/room/ABCDEF");
    expect(res?.status()).toBe(404);
    const bad = await request.post("/api/rooms/ABCDEF/requests", {
      data: "songId=x",
      headers: { "content-type": "application/x-www-form-urlencoded" },
    });
    expect(bad.status()).toBe(415);
  });
});

test.describe("SEO endpoints", () => {
  test("robots.txt blocks private areas and points at the sitemap", async ({ request }) => {
    const body = await (await request.get("/robots.txt")).text();
    expect(body).toContain("Disallow: /admin");
    expect(body).toContain("Disallow: /api/");
    expect(body).toMatch(/Sitemap: .*\/sitemap\.xml/);
  });

  test("sitemap lists indexable pages only", async ({ request }) => {
    const xml = await (await request.get("/sitemap.xml")).text();
    expect(xml).toContain("/songs/punjabi-bangers");
    expect(xml).toContain("/concerts/city/mumbai");
    // all seeded concerts are demo data → never in the sitemap
    expect(xml).not.toContain("/concerts/diljit-dosanjh-live-delhi");
    expect(xml).not.toContain("/admin");
  });

  test("social card images render", async ({ request }) => {
    for (const path of [
      "/opengraph-image",
      "/songs/punjabi-bangers/opengraph-image",
      "/icon",
      "/apple-icon",
    ]) {
      const res = await request.get(path);
      expect(res.status(), path).toBe(200);
      expect(res.headers()["content-type"], path).toBe("image/png");
    }
  });
});

test.use({ allowErrors: [/404/] });
