import AxeBuilder from "@axe-core/playwright";
import { test as base, expect, type Page } from "@playwright/test";

/** Third-party noise that isn't ours to fix (YouTube embeds, map tiles). */
const IGNORED = [/youtube\.com/i, /googlevideo/i, /ytimg/i, /tile\.openstreetmap/i, /favicon/i];

/**
 * Every test fails if the page logs a console error or throws — that is how hydration
 * mismatches and runtime crashes surface. Opt out per test with `allowErrors`.
 */
export const test = base.extend<{ allowErrors: RegExp[]; consoleGuard: void }>({
  allowErrors: [[], { option: true }],
  consoleGuard: [
    async ({ page, allowErrors }, use) => {
      const errors: string[] = [];
      const ignored = (text: string) => [...IGNORED, ...allowErrors].some((re) => re.test(text));
      page.on("console", (msg) => {
        if (msg.type() === "error" && !ignored(msg.text() + (msg.location().url ?? "")))
          errors.push(msg.text());
      });
      page.on("pageerror", (err) => {
        if (!ignored(err.message)) errors.push(`pageerror: ${err.message}`);
      });
      await use();
      expect(errors, "console errors on the page").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/** WCAG 2.1 A/AA scan; fails on serious or critical violations. */
export async function expectNoA11yViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    // the fixed YouTube stage is a third-party iframe
    .exclude("iframe")
    .analyze();
  const serious = results.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical",
  );
  expect(
    serious.map(
      (v) => `${v.id}: ${v.help} (${v.nodes.length}× e.g. ${v.nodes[0]?.target.join(" ")})`,
    ),
  ).toEqual([]);
}
