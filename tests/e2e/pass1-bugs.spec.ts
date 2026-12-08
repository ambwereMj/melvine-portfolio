import { test, expect } from "@playwright/test";

test("booking buttons go to the contact form until a Cal.com link exists", async ({ page }) => {
  await page.goto("/");
  const hrefs = await page.locator("a").filter({ hasText: /Book (a 15-min )?call/ }).evaluateAll((els) => els.map((e) => e.getAttribute("href")));
  expect(hrefs.length).toBeGreaterThan(0);
  for (const h of hrefs) expect(h).toBe("#contact");
});

test("back/forward cache restore picks up a theme changed on another page", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await page.evaluate(() => {
    localStorage.setItem("mj-theme", "light");
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
  });
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe("light");
  await expect(page.locator('button[data-pref="theme"]').first()).toHaveAttribute("aria-pressed", "true");
});

test("phone bottom bar is already hidden on the first frame of the home page", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    // Record the bar's state on the first frame in which it exists (under load a frame can be drawn before it is parsed).
    const check = () => {
      const bar = document.querySelector('[data-testid="bottom-bar"]');
      // What the visitor sees: is the bar pushed below the screen edge?
      if (bar) (window as any).__firstFrame = String(bar.getBoundingClientRect().top >= innerHeight - 1);
      else requestAnimationFrame(check);
    };
    requestAnimationFrame(check);
  });
  await page.goto("/");
  expect(await page.evaluate(() => (window as any).__firstFrame)).toBe("true");
  await ctx.close();
});

test("hero chat bubbles are already hidden on the first frame (no flash of the finished chat)", async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: "no-preference" });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    requestAnimationFrame(() => {
      const b = document.querySelector("[data-hero-board] [data-line='1']");
      (window as any).__vis = b ? getComputedStyle(b).visibility : "missing";
    });
  });
  await page.goto("/");
  expect(await page.evaluate(() => (window as any).__vis)).toBe("hidden");
  await ctx.close();
});

test("terminal input is 16px so iPhones don't zoom", async ({ page, isMobile }) => {
  test.skip(isMobile, "desktop is enough");
  await page.goto("/");
  expect(await page.locator("#terminal-input").evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(16);
});

test("Replay is hidden under reduced motion and works after motion is switched back on", async ({ browser, isMobile }) => {
  test.skip(isMobile, "uses the sidebar toggle");
  const ctx = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Replay" })).toBeHidden();
  await page.getByTestId("sidebar").getByRole("button", { name: "Reduce motion" }).click(); // turn motion back on
  const replay = page.getByRole("button", { name: "Replay" });
  await expect(replay).toBeVisible();
  await replay.click();
  await expect(page.locator("[data-hero-board]")).toHaveAttribute("data-state", "playing");
  await ctx.close();
});

test("browser bar colour follows the site's theme toggle", async ({ page, isMobile }) => {
  test.skip(isMobile, "desktop toggle");
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  const meta = page.locator('meta[name="theme-color"]');
  await expect(meta).toHaveCount(1);
  await expect(meta).toHaveAttribute("content", "#0B0F0E");
  await page.getByTestId("sidebar").getByRole("button", { name: "Light theme" }).click();
  await expect(meta).toHaveAttribute("content", "#F4F1EA");
});

test("theme toggle shows its pressed look on the first frame in light theme", async ({ browser, isMobile }) => {
  test.skip(isMobile, "desktop toggle");
  const ctx = await browser.newContext({ colorScheme: "light" });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    requestAnimationFrame(() => {
      const b = document.querySelector('[data-testid="sidebar"] button[data-pref="theme"]');
      (window as any).__border = b ? getComputedStyle(b).borderTopColor : "missing";
    });
  });
  await page.goto("/");
  expect(await page.evaluate(() => (window as any).__border)).toBe("rgb(11, 122, 75)"); // light accent #0B7A4B
  await ctx.close();
});

test("favicon.ico and apple-touch-icon exist", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute("href", "/apple-touch-icon.png");
  for (const p of ["/favicon.ico", "/apple-touch-icon.png"]) expect((await request.get(p)).status()).toBe(200);
});

test("contact form still sends on browsers without AbortSignal.timeout (iOS 15)", async ({ page, isMobile }) => {
  test.skip(isMobile, "desktop is enough");
  await page.addInitScript(() => { delete (AbortSignal as any).timeout; });
  await page.route("https://api.web3forms.com/submit", (r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"success":true}' }));
  await page.goto("/#contact");
  await page.getByLabel("Your name").fill("A");
  await page.getByLabel("WhatsApp number or email").fill("a@b.co");
  await page.getByLabel("What do you need?").fill("x");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.locator("#contact-status")).toHaveText("Thanks, I'll reply within 12 hours.");
});
