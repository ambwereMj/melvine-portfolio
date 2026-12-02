import { test, expect } from "@playwright/test";

// Booking-link behaviour without Cal.com is now covered by pass1-bugs.spec.ts (goes to the contact form).

test("availability badge shows during its month", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-15T09:00:00+03:00"));
  await page.goto("/");
  await expect(page.getByTestId("availability")).toBeVisible();
});

test("availability badge hides itself after its month ends", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2027-01-01T00:30:00+03:00"));
  await page.goto("/");
  await expect(page.getByTestId("availability")).toBeHidden();
});
