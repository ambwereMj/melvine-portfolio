import { test, expect, type Browser } from "@playwright/test";

const board = "[data-hero-board]";
async function open(browser: Browser, opts: Record<string, unknown>) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "no-preference", ...opts });
  return { ctx, page: await ctx.newPage() };
}

test("reduced motion: nothing animates anywhere on the home page", async ({ browser }) => {
  const { ctx, page } = await open(browser, { reducedMotion: "reduce" });
  await page.goto("/");
  await page.waitForTimeout(600);
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight / 2, behavior: "instant" }));
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length)).toBe(0);
  await ctx.close();
});

test("full motion: the hero entrance animates the doors but never the headline", async ({ browser }) => {
  const { ctx, page } = await open(browser, {});
  await page.goto("/");
  const animated = await page.evaluate(() => ({
    doors: document.querySelector(".hero-doors")!.getAnimations().length > 0,
    h1: document.getElementById("hero-title")!.getAnimations().length,
  }));
  expect(animated.doors).toBe(true);
  expect(animated.h1).toBe(0);
  await ctx.close();
});

test("full motion: no layout shift and the headline is the LCP", async ({ browser }) => {
  const { ctx, page } = await open(browser, {});
  await page.addInitScript(() => {
    (window as any).__cls = 0;
    new PerformanceObserver((l) => { for (const e of l.getEntries() as any[]) if (!e.hadRecentInput) (window as any).__cls += e.value; }).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto("/");
  await page.waitForTimeout(2000);
  expect(await page.evaluate(() => (window as any).__cls)).toBeLessThanOrEqual(0.01);
  const lcp = await page.evaluate(() => new Promise<string | null>((res) => new PerformanceObserver((l) => res((l.getEntries().at(-1) as any)?.element?.id ?? null)).observe({ type: "largest-contentful-paint", buffered: true })));
  expect(lcp).toBe("hero-title");
  await ctx.close();
});

test("typing dots show after the guest's message and before the agent replies", async ({ browser }) => {
  const { ctx, page } = await open(browser, {});
  await page.clock.install();
  await page.goto("/");
  await page.locator(board).scrollIntoViewIfNeeded();
  // Step through the first loop and check each moment's state (timing-independent: the fake clock also drifts in real time).
  const seen: { typing: boolean; l0: boolean; l1: boolean }[] = [];
  for (let i = 0; i < 40; i++) {
    await page.clock.runFor(100);
    seen.push(await page.locator(board).evaluate((b) => ({
      typing: getComputedStyle(b.querySelector("[data-typing]")!).visibility === "visible",
      l0: b.querySelector('[data-line="0"]')!.hasAttribute("data-shown"),
      l1: b.querySelector('[data-line="1"]')!.hasAttribute("data-shown"),
    })));
  }
  expect(seen.some((s) => s.typing && s.l0 && !s.l1)).toBe(true); // dots appear after the guest's message…
  expect(seen.filter((s) => s.typing).every((s) => s.l0 && !s.l1)).toBe(true); // …and only until the agent replies
  expect(seen.some((s) => s.l1)).toBe(true);
  await ctx.close();
});

test("the board tilts with the mouse on desktop and settles on leave", async ({ browser, isMobile }) => {
  test.skip(isMobile, "desktop pointer only");
  const { ctx, page } = await open(browser, {});
  await page.goto("/");
  const area = page.locator(`${board} .board-area`);
  const b = (await area.boundingBox())!;
  await page.mouse.move(b.x + b.width * 0.9, b.y + b.height * 0.1);
  await expect.poll(() => area.evaluate((e) => getComputedStyle(e).getPropertyValue("--ry").trim())).not.toBe("0deg");
  await page.mouse.move(5, 5);
  await expect.poll(() => area.evaluate((e) => getComputedStyle(e).getPropertyValue("--ry").trim())).toBe("0deg");
  await ctx.close();
});

test("no tilt on touch screens or with reduced motion", async ({ browser }) => {
  for (const opts of [{ hasTouch: true, isMobile: true, viewport: { width: 1024, height: 768 } }, { reducedMotion: "reduce" }]) {
    const { ctx, page } = await open(browser, opts);
    await page.goto("/");
    const area = page.locator(`${board} .board-area`);
    const b = (await area.boundingBox())!;
    await page.mouse.move(b.x + b.width * 0.9, b.y + b.height * 0.1);
    await page.waitForTimeout(200);
    expect(await area.evaluate((e) => getComputedStyle(e).getPropertyValue("--ry").trim() || "0deg")).toBe("0deg");
    await ctx.close();
  }
});

test("phone header stays reachable while scrolling, and deep links aren't hidden under it", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto("/#services");
  await page.waitForTimeout(300);
  await expect(page.getByRole("button", { name: "Open menu" })).toBeInViewport();
  const header = (await page.locator("header").first().boundingBox())!;
  const h2 = (await page.locator("#services h2").boundingBox())!;
  expect(h2.y).toBeGreaterThanOrEqual(header.y + header.height - 1);
  await ctx.close();
});

test("palette: hovering doesn't scroll the list, and the page behind doesn't scroll", async ({ browser }) => {
  const { ctx, page } = await open(browser, {});
  await page.goto("/");
  await page.keyboard.press("Control+k");
  const list = page.locator("#palette-list");
  // Move the pointer onto an option that is only partly visible at the bottom of the list (no auto-scroll by the test).
  const point = await list.evaluate((l) => {
    const box = l.getBoundingClientRect();
    const opt = [...l.querySelectorAll<HTMLElement>("[role=option]")].find((o) => o.getBoundingClientRect().bottom > box.bottom)!;
    // Scroll so just the top 12px of that option peeks in at the bottom edge.
    l.scrollTop += opt.getBoundingClientRect().top - box.bottom + 12;
    const r = opt.getBoundingClientRect();
    return { x: r.left + 20, y: r.top + 4 };
  });
  const before = await list.evaluate((e) => e.scrollTop);
  await page.mouse.move(point.x, point.y);
  await page.waitForTimeout(150);
  expect(await list.evaluate((e) => e.scrollTop)).toBe(before);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY)).toBe("hidden");
  await ctx.close();
});

test("work cards lift with a glowing edge on hover", async ({ browser }) => {
  const { ctx, page } = await open(browser, { reducedMotion: "reduce" });
  await page.goto("/");
  const card = page.locator("#work article").first();
  await card.hover();
  expect(await card.evaluate((e) => getComputedStyle(e).boxShadow)).not.toBe("none");
  await ctx.close();
});
