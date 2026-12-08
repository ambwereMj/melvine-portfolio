import { test, expect } from "@playwright/test";

const board = '[data-hero-board]';
const LINES = ["Is the 2-bedroom free this weekend?", "Yes, Friday to Sunday is open. Want me to hold it and pass you to Melvine to confirm?", "Yes please", "→ handed to Melvine"];

test("chat is a labelled list with all four lines, board art hidden from screen readers", async ({ page }) => {
  await page.goto("/");
  const list = page.getByRole("list", { name: "Illustration: how the WhatsApp agent will handle a guest" });
  // Screen-reader copy names the speaker; the visual bubbles show the bare lines.
  await expect(list.locator("li")).toHaveText(["Guest: " + LINES[0], "Agent: " + LINES[1], "Guest: " + LINES[2], LINES[3]]);
  await expect(page.locator(`${board} svg[data-board-art]`)).toHaveAttribute("aria-hidden", "true");
  await expect(page.locator(board)).toContainText("Illustration");
});

test("board chips are real links to case studies", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Opportunity Finder case study" })).toHaveAttribute("href", "/work/opportunity-finder/");
  await expect(page.getByRole("link", { name: "Applaude case study" })).toHaveAttribute("href", "/work/applaude/");
});

test("without JavaScript the finished chat is shown", async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto("/");
  // No JS: the markup is the idle state, and CSS shows the whole conversation.
  await expect(page.locator(`${board} [data-chat-visual] li.bubble`)).toHaveText(LINES);
  for (const li of await page.locator(`${board} [data-chat-visual] li.bubble`).all()) await expect(li).toBeVisible();
  await ctx.close();
});

test("reduced motion: finished chat, nothing animating", async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto("/");
  await page.waitForTimeout(400);
  await expect(page.locator(board)).toHaveAttribute("data-state", "done");
  expect(await page.evaluate((sel) => document.querySelector(sel)!.getAnimations({ subtree: true }).length, board)).toBe(0);
  await ctx.close();
});

test.describe("with motion", () => {
  test.use({ reducedMotion: "no-preference" });

  test("plays, then stops in the finished state after three loops", async ({ page }) => {
    await page.clock.install();
    await page.goto("/");
    await page.locator(board).scrollIntoViewIfNeeded();
    await page.clock.runFor(500);
    await expect(page.locator(board)).toHaveAttribute("data-state", "playing");
    await page.clock.runFor(19000);
    await expect(page.locator(board)).toHaveAttribute("data-state", "done");
    await expect(page.locator(`${board} li[data-shown]`)).toHaveCount(4);
  });

  test("pauses when scrolled away", async ({ page }) => {
    await page.clock.install();
    await page.goto("/");
    await page.locator(board).scrollIntoViewIfNeeded();
    await page.clock.runFor(500);
    await expect(page.locator(board)).toHaveAttribute("data-state", "playing");
    await page.evaluate(() => document.getElementById("contact")!.scrollIntoView({ behavior: "instant" }));
    await page.clock.runFor(300);
    await expect(page.locator(board)).toHaveAttribute("data-state", "paused");
  });

  test("Replay pressed twice quickly restarts once and ends cleanly", async ({ page }) => {
    await page.clock.install();
    await page.goto("/");
    await page.locator(board).scrollIntoViewIfNeeded();
    await page.clock.runFor(19500);
    const replay = page.getByRole("button", { name: "Replay" });
    await replay.click();
    await replay.click();
    await page.clock.runFor(300);
    await expect(page.locator(board)).toHaveAttribute("data-state", "playing");
    await expect(page.locator(`${board} li[data-shown]`)).toHaveCount(0);
    await page.clock.runFor(19500);
    await expect(page.locator(board)).toHaveAttribute("data-state", "done");
    await expect(page.locator(`${board} li[data-shown]`)).toHaveCount(4);
  });
});

test("the headline is still the largest content and nothing shifts", async ({ page }) => {
  await page.addInitScript(() => {
    (window as any).__cls = 0;
    new PerformanceObserver((l) => { for (const e of l.getEntries() as any[]) if (!e.hadRecentInput) (window as any).__cls += e.value; }).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto("/");
  const lcp = await page.evaluate(() => new Promise<string | null>((res) => new PerformanceObserver((l) => { const e = l.getEntries() as any[]; res(e.at(-1)?.element?.id ?? null); }).observe({ type: "largest-contentful-paint", buffered: true })));
  expect(lcp).toBe("hero-title");
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => (window as any).__cls)).toBeLessThanOrEqual(0.01);
});
