import { test, expect, type Browser } from "@playwright/test";

const board = "[data-hero-board]";
async function ctxFor(browser: Browser, size: { width: number; height: number }, mobile: boolean, extra: Record<string, unknown> = {}) {
  const ctx = await browser.newContext({ viewport: size, isMobile: mobile, hasTouch: mobile, reducedMotion: "no-preference", ...extra });
  return { ctx, page: await ctx.newPage() };
}

test("switching reduce-motion on before the illustration starts shows the full chat", async ({ browser }) => {
  const { ctx, page } = await ctxFor(browser, { width: 375, height: 812 }, true);
  await page.goto("/");
  await expect(page.locator(board)).toHaveAttribute("data-state", "idle");
  await page.getByRole("button", { name: "Reduce motion" }).click();
  await expect(page.locator(board)).toHaveAttribute("data-state", "done");
  await expect(page.locator(`${board} li[data-shown]`)).toHaveCount(4);
  await ctx.close();
});

test("switching reduce-motion on mid-play stops the animation at the full chat", async ({ browser }) => {
  const { ctx, page } = await ctxFor(browser, { width: 1440, height: 900 }, false);
  await page.clock.install();
  await page.goto("/");
  await page.clock.runFor(600);
  await expect(page.locator(board)).toHaveAttribute("data-state", "playing");
  await page.getByTestId("sidebar").getByRole("button", { name: "Reduce motion" }).click();
  await page.clock.runFor(100);
  await expect(page.locator(board)).toHaveAttribute("data-state", "done");
  await expect(page.locator(`${board} li[data-shown]`)).toHaveCount(4);
  await ctx.close();
});

test("the bottom bar never hides while it holds keyboard focus", async ({ browser }) => {
  const { ctx, page } = await ctxFor(browser, { width: 375, height: 812 }, true);
  await page.goto("/");
  await page.evaluate(() => document.getElementById("work")!.scrollIntoView({ behavior: "instant" }));
  const bar = page.getByTestId("bottom-bar");
  await expect(bar).not.toHaveAttribute("data-hidden", "true");
  await bar.getByRole("link", { name: /WhatsApp/ }).focus();
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(300);
  const state = await bar.evaluate((el) => ({ hidden: el.getAttribute("aria-hidden") === "true" || (el as HTMLElement).inert, hasFocus: el.contains(document.activeElement) }));
  expect(state.hidden && state.hasFocus).toBe(false);
  await ctx.close();
});

for (const width of [375, 320]) {
  test(`Opportunity Finder chip stays on one line inside the board at ${width}px`, async ({ browser }) => {
    const { ctx, page } = await ctxFor(browser, { width, height: 800 }, true);
    await page.goto("/");
    const chip = page.getByRole("link", { name: "Opportunity Finder case study" });
    const area = page.locator(`${board} .board-area`);
    const [c, a] = [(await chip.boundingBox())!, (await area.boundingBox())!];
    expect(c.height).toBeLessThan(50);
    expect(c.x + c.width).toBeLessThanOrEqual(a.x + a.width + 1);
    expect(c.x).toBeGreaterThanOrEqual(a.x - 1);
    await ctx.close();
  });
}

test("chip, bubble and door-tag text grows with the reader's text size", async ({ page }) => {
  await page.goto("/");
  const sizes = () => page.evaluate(() => ["[data-hero-board] .chip-link", "[data-hero-board] .bubble", ".door-tag"].map((s) => parseFloat(getComputedStyle(document.querySelector(s)!).fontSize)));
  const before = await sizes();
  await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
  const after = await sizes();
  after.forEach((v, i) => expect(v).toBeGreaterThan(before[i] * 1.8));
});

test("screen readers hear who is speaking in the illustration", async ({ page }) => {
  await page.goto("/");
  const list = page.getByRole("list", { name: "Illustration: how the WhatsApp agent will handle a guest" });
  await expect(list.locator("li")).toHaveText([
    "Guest: Is the 2-bedroom free this weekend?",
    "Agent: Yes, Friday to Sunday is open. Want me to hold it and pass you to Melvine to confirm?",
    "Guest: Yes please",
    "→ handed to Melvine",
  ]);
});

test("at 1024px the phone mockup covers neither the AI agent chip nor the doors", async ({ browser }) => {
  const { ctx, page } = await ctxFor(browser, { width: 1024, height: 768 }, false);
  await page.goto("/");
  const overlap = (a: { x: number; y: number; width: number; height: number }, b: typeof a) =>
    a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
  const phone = (await page.locator(`${board} .phone`).boundingBox())!;
  const agent = (await page.locator(`${board} [data-agent-chip]`).boundingBox())!;
  const doors = (await page.locator(".hero-doors").boundingBox())!;
  expect(overlap(phone, agent)).toBe(false);
  expect(overlap(phone, doors)).toBe(false);
  await ctx.close();
});
