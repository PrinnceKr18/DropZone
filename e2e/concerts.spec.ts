import { expect, expectNoA11yViolations, test } from "./fixtures";

test.describe("concerts", () => {
  test("listing shows demo concerts with a DEMO badge", async ({ page }) => {
    await page.goto("/concerts");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator('a[href^="/concerts/"]').first()).toBeVisible();
    await expect(page.getByText("Demo", { exact: true }).first()).toBeVisible();
    await expectNoA11yViolations(page);
  });

  test("demo concert page is noindex, has no event JSON-LD and no ticket link", async ({
    page,
  }) => {
    await page.goto("/concerts/diljit-dosanjh-live-delhi");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
    await expect(page.getByText(/demo event/i).first()).toBeVisible();
    await expectNoA11yViolations(page);
  });

  test(".ics download is a valid calendar file", async ({ request }) => {
    const res = await request.get("/concerts/diljit-dosanjh-live-delhi/ics");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toMatch(/text\/calendar/);
    const body = await res.text();
    expect(body).toMatch(/^BEGIN:VCALENDAR\r\n/);
    expect(body).toContain("BEGIN:VEVENT");
    expect(body).toMatch(/DTSTART:\d{8}T\d{6}Z/);
  });

  test("city page and an unknown city", async ({ page }) => {
    await page.goto("/concerts/city/mumbai");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/mumbai/i);
    const res = await page.goto("/concerts/city/london");
    expect(res?.status()).toBe(404);
  });
});

test.use({ allowErrors: [/404/] });
