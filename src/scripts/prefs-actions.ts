import { THEME_KEY, MOTION_KEY, THEMES, MOTIONS, resolvePref, readStored, writeStored } from "../lib/prefs";

/** Theme and motion switches shared by the toggle buttons, the palette and the terminal. */
const root = document.documentElement;
const THEME_COLOR = { dark: "#0B0F0E", light: "#F4F1EA" } as const;

export const isLight = () => root.dataset.theme === "light";
export const isReduced = () => root.dataset.motion === "reduce";

/** Keep every toggle button's pressed state, and the browser bar colour, in step with <html>. */
export function syncPrefButtons(): void {
  document.querySelectorAll<HTMLButtonElement>("button[data-pref]").forEach((b) => {
    b.setAttribute("aria-pressed", String(b.dataset.pref === "theme" ? isLight() : isReduced()));
  });
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLOR[isLight() ? "light" : "dark"]);
}

export function toggleTheme(): void {
  root.dataset.theme = isLight() ? "dark" : "light";
  writeStored(THEME_KEY, root.dataset.theme);
  syncPrefButtons();
}

export function toggleMotion(): void {
  root.dataset.motion = isReduced() ? "full" : "reduce";
  writeStored(MOTION_KEY, root.dataset.motion);
  syncPrefButtons();
}

/** Re-read stored choices (same rules as the head script): after a Back/Forward cache restore or a change in another tab. */
function applyStored(): void {
  const sys = (q: string) => window.matchMedia?.(q).matches ?? false;
  root.dataset.theme = resolvePref(readStored(THEME_KEY), THEMES, sys("(prefers-color-scheme: light)") ? "light" : "dark");
  root.dataset.motion = resolvePref(readStored(MOTION_KEY), MOTIONS, sys("(prefers-reduced-motion: reduce)") ? "reduce" : "full");
  syncPrefButtons();
}

window.addEventListener("pageshow", (e) => { if (e.persisted) applyStored(); });
window.addEventListener("storage", (e) => { if (e.key === THEME_KEY || e.key === MOTION_KEY) applyStored(); });
