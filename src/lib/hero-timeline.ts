/** The hero illustration: an approved, clearly labelled example of how the WhatsApp agent will handle a guest. */
export const HERO_CHAT: { who: "guest" | "agent" | "system"; text: string }[] = [
  { who: "guest", text: "Is the 2-bedroom free this weekend?" },
  { who: "agent", text: "Yes, Friday to Sunday is open. Want me to hold it and pass you to Melvine to confirm?" },
  { who: "guest", text: "Yes please" },
  { who: "system", text: "→ handed to Melvine" },
];

export const LOOP_MS = 6000;
export const MAX_LOOPS = 3;
export const PULSE_MS = 1200;

export type HeroStep = "pulse" | "agent" | `line-${number}`;

/** When each beat happens within one loop (ms from loop start). The last line is the handoff. */
export function heroTimeline(): { at: number; step: HeroStep }[] {
  return [
    { at: 0, step: "pulse" },
    { at: PULSE_MS, step: "agent" },
    ...HERO_CHAT.map((_, i) => ({ at: 1500 + i * 800, step: `line-${i}` as HeroStep })),
  ];
}
