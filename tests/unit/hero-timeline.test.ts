import { it, expect } from "vitest";
import { HERO_CHAT, heroTimeline, LOOP_MS } from "../../src/lib/hero-timeline";

it("chat copy is exactly the approved four lines", () => {
  expect(HERO_CHAT).toEqual([
    { who: "guest", text: "Is the 2-bedroom free this weekend?" },
    { who: "agent", text: "Yes, Friday to Sunday is open. Want me to hold it and pass you to Melvine to confirm?" },
    { who: "guest", text: "Yes please" },
    { who: "system", text: "→ handed to Melvine" },
  ]);
});

it("timeline is ascending, fits in one loop and shows every line", () => {
  const t = heroTimeline();
  expect(LOOP_MS).toBe(6000);
  expect(t.map((s) => s.at)).toEqual([...t.map((s) => s.at)].sort((a, b) => a - b));
  expect(t.at(-1)!.at).toBeLessThan(LOOP_MS);
  expect(t.map((s) => s.step)).toEqual(["pulse", "agent", "line-0", "line-1", "line-2", "line-3"]);
  expect(t.map((s) => s.at)).toEqual([0, 1200, 1500, 2300, 3100, 3900]);
});
