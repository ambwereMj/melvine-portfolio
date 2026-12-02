import { test, expect, type Browser } from "@playwright/test";

test.skip(({ isMobile }) => !isMobile, "the bottom bar only exists on phones");

const bar = '[data-testid="bottom-bar"]';
async function phone(browser: Browser, opts: Record<string, unknown> = {}) {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true, ...opts });
  return { ctx, page: await ctx.newPage() };
}
const shown = (page: import("@playwright/test").Page) => page.locator(bar).evaluate((el) => el.getAttribute("data-hidden") !== "true");

test("hidden while the doors are on screen, and not focusable", async ({ browser }) => {
  const { ctx, page } = await phone(browser);
  await page.goto("/");
  await expect.poll(() => shown(page)).toBe(false);
  await expect(page.locator(bar)).toHaveAttribute("aria-hidden", "true");
  for (const a of await page.locator(`${bar} a`).all()) await expect(a).toHaveAttribute("tabindex", "-1");
  await ctx.close();
});

test("slides in once the doors scroll away", async ({ browser }) => {
  const { ctx, page } = await phone(browser);
  await page.goto("/");
  await page.evaluate(() => document.getElementById("work")!.scrollIntoView({ behavior: "instant" }));
  await expect.poll(() => shown(page), { timeout: 1500 }).toBe(true);
  await expect(page.locator(bar)).not.toHaveAttribute("aria-hidden", "true");
  await ctx.close();
});

test("landing straight on #contact shows the bar", async ({ browser }) => {
  const { ctx, page } = await phone(browser);
  await page.goto("/#contact");
  await expect.poll(() => shown(page), { timeout: 1500 }).toBe(true);
  await ctx.close();
});

test("pages without doors always show the bar", async ({ browser }) => {
  const { ctx, page } = await phone(browser);
  await page.goto("/work/applaude/");
  await expect.poll(() => shown(page)).toBe(true);
  await ctx.close();
});

test("without JavaScript the bar is shown", async ({ browser }) => {
  const { ctx, page } = await phone(browser, { javaScriptEnabled: false });
  await page.goto("/");
  await expect(page.locator(bar)).toBeVisible();
  await expect(page.locator(bar)).not.toHaveAttribute("data-hidden", "true");
  await ctx.close();
});
