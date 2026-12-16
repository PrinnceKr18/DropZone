import { expect, expectNoA11yViolations, test } from "./fixtures";

test.describe("browsing", () => {
  test("home page shows sets and navigation", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/DROPZONE/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator('a[href^="/songs/"]').first()).toBeVisible();
    await expectNoA11yViolations(page);
  });

  test("/songs search narrows results and updates the URL", async ({ page }) => {
    await page.goto("/songs");
    await expect(page.getByRole("heading", { name: /party sets/i })).toBeVisible();
    const status = page
      .locator("[aria-live=polite]")
      .filter({ hasText: /\d+ songs?/ })
      .first();
    await expect(status).toBeVisible();
    const before = Number((await status.innerText()).match(/(\d+)/)?.[1]);

    await page.getByRole("searchbox").fill("kala chashma");
    await expect(page).toHaveURL(/q=kala/);
    await expect(status).not.toHaveText(new RegExp(`^${before} songs`));
    await expect(
      page
        .getByRole("table", { name: /search results/i })
        .or(page.getByLabel(/search results/i))
        .first(),
    ).toContainText(/kala chashma/i);
    await expectNoA11yViolations(page);
  });

  test("a bad filter value in the URL doesn't break the page", async ({ page }) => {
    const res = await page.goto("/songs?yearMin=abc&bpmMax=99999&sort=nope");
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: /party sets/i })).toBeVisible();
  });

  test("set page has playlist structured data and a play button", async ({ page }) => {
    await page.goto("/songs/punjabi-bangers");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const ld = JSON.parse(
      (await page.locator('script[type="application/ld+json"]').first().textContent()) ?? "{}",
    );
    expect(ld["@type"]).toBe("MusicPlaylist");
    expect(ld.track.length).toBeGreaterThan(0);
    await expect(page.getByRole("button", { name: /play/i }).first()).toBeVisible();
    await expectNoA11yViolations(page);
  });

  test("genres hub and a genre page", async ({ page }) => {
    await page.goto("/genres");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.goto("/genres/bhangra");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/bhangra/i);
    await expectNoA11yViolations(page);
  });

  test("unknown pages return 404", async ({ page }) => {
    // the 404 document request itself logs a console error in Chrome
    test.info().annotations.push({ type: "note", description: "404 console noise allowed" });
    const res = await page.goto("/songs/this-set-does-not-exist");
    expect(res?.status()).toBe(404);
  });
});

test.use({ allowErrors: [/404/] });
