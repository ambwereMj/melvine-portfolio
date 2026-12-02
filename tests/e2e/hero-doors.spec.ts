import { test, expect, type Browser, type Page } from "@playwright/test";

async function open(browser: Browser, opts: Record<string, unknown>, size: { width: number; height: number }, mobile: boolean) {
  const ctx = await browser.newContext({ ...opts, viewport: size, isMobile: mobile, hasTouch: mobile });
  const page = await ctx.newPage();
  await page.goto("/");
  return { ctx, page };
}
const visibleLinks = (page: Page, sel: string) =>
  page.locator(sel).evaluateAll((els) => els.filter((e) => (e as HTMLElement).offsetParent !== null).map((e) => e.textContent!.trim()));

test("doors have the agreed headings and tags", async ({ page }) => {
  await page.goto("/");
  const business = page.locator('[data-door="business"]');
  const hiring = page.locator('[data-door="hiring"]');
  await expect(business.locator("h2")).toHaveText("Need an agent for your business?");
  await expect(business).toContainText("For businesses");
  await expect(hiring.locator("h2")).toHaveText("Hiring an engineer?");
  await expect(hiring).toContainText("For recruiters");
});

test("business door: Nairobi gets WhatsApp + See my work", async ({ browser, isMobile }) => {
  const { ctx, page } = await open(browser, { timezoneId: "Africa/Nairobi" }, isMobile ? { width: 375, height: 812 } : { width: 1440, height: 900 }, isMobile);
  expect(await visibleLinks(page, '[data-door="business"] a')).toEqual(["Chat on WhatsApp", "See my work"]);
  await expect(page.locator('[data-door="business"]').getByRole("link", { name: "See my work" })).toHaveAttribute("href", "#work");
  await ctx.close();
});

test("business door: London gets Book a call + WhatsApp (never hidden)", async ({ browser, isMobile }) => {
  const { ctx, page } = await open(browser, { timezoneId: "Europe/London" }, isMobile ? { width: 375, height: 812 } : { width: 1440, height: 900 }, isMobile);
  expect(await visibleLinks(page, '[data-door="business"] a')).toEqual(["Book a 15-min call", "Chat on WhatsApp"]);
  await ctx.close();
});

test("business door keeps the reassurance line", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('[data-door="business"] [data-testid="reassurance"]')).toHaveText("Replies within 12 hours · Pay via M-Pesa, Wise or Payoneer · Weekly progress demos");
});

test("hiring door: three numbered steps", async ({ page }) => {
  await page.goto("/");
  const hiring = page.locator('[data-door="hiring"]');
  await expect(hiring.getByRole("link", { name: /Read a case study/ })).toHaveAttribute("href", "/work/opportunity-finder/");
  await expect(hiring.getByRole("link", { name: /Read the code/ })).toHaveAttribute("href", "https://github.com/ambwereMj/melvine-portfolio");
  await expect(hiring).toContainText("CV — coming soon");
  await expect(hiring.getByRole("link", { name: /CV/ })).toHaveCount(0);
  await expect(hiring.locator("ol > li")).toHaveCount(3);
});

test("phone first screen: both doors fully visible, exactly one filled button", async ({ browser }) => {
  const { ctx, page } = await open(browser, { timezoneId: "Africa/Nairobi" }, { width: 375, height: 812 }, true);
  for (const d of ["business", "hiring"]) await expect(page.locator(`[data-door="${d}"]`)).toBeInViewport({ ratio: 1 });
  const filled = await page.locator("main a.bg-accent, main button.bg-accent").evaluateAll((els) =>
    els.filter((e) => { const r = e.getBoundingClientRect(); return (e as HTMLElement).offsetParent !== null && r.bottom > 0 && r.top < innerHeight; }).length,
  );
  expect(filled).toBe(1);
  await ctx.close();
});

test("desktop sidebar WhatsApp is the outline style", async ({ page, isMobile }) => {
  test.skip(isMobile, "desktop");
  await page.goto("/");
  await expect(page.getByTestId("sidebar").getByRole("link", { name: "Chat on WhatsApp" })).not.toHaveClass(/bg-accent/);
});

test("no sideways scroll at 320px, and doors survive 200% text", async ({ browser }) => {
  const { ctx, page } = await open(browser, {}, { width: 320, height: 640 }, true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
  for (const d of ["business", "hiring"]) {
    expect(await page.locator(`[data-door="${d}"]`).evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
  }
  await ctx.close();
});

test("door clicks are tracked", async ({ page }) => {
  await page.addInitScript(() => { (window as any).__ev = []; (window as any).umami = { track: (n: string, d: unknown) => (window as any).__ev.push({ n, d }) }; });
  await page.route("https://cloud.umami.is/**", (r) => r.abort());
  await page.goto("/");
  await page.evaluate(() => document.addEventListener("click", (e) => e.preventDefault(), { once: true }));
  await page.locator('[data-door="hiring"]').getByRole("link", { name: /Read a case study/ }).click();
  const ev = await page.evaluate(() => (window as any).__ev);
  expect(ev).toContainEqual({ n: "door-click", d: { location: "hero", door: "hiring", step: "1" } });
});
