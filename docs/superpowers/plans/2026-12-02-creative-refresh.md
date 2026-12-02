# Creative refresh — circuit hero and clear starting points Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the text-only hero with the approved board-plus-phone illustration and two clearly separated "doors" (business, hiring), give work cards diagram art, and keep one filled CTA on the first screen.

**Architecture:** The hero becomes three focused components — `HeroDoors.astro` (copy + CTAs), `HeroBoard.astro` (inline SVG board + HTML phone chat) and the existing proof strip — composed by `Hero.astro`. One small script (`hero-illustration.ts`) drives a CSS-class timeline via `IntersectionObserver`; all states exist in HTML so no-JS/reduced-motion show the end state. Bottom-bar visibility is driven by observing the doors.

**Tech Stack:** Astro 7, Tailwind v4, plain TS, inline SVG/CSS, Vitest, Playwright + axe, Lighthouse. Base: `HEAD` of `main` (Umami + Web3Forms live).

**Spec:** `docs/superpowers/specs/2026-12-02-creative-refresh-design.md` · approved mockup: `.superpowers/brainstorm/18339-1796233416/content/refresh-design.html`

## Global Constraints

- Door headings (exact): "Need an agent for your business?" (tag "For businesses"), "Hiring an engineer?" (tag "For recruiters").
- Business door: primary filled local *Chat on WhatsApp* / international *Book a 15-min call*; secondary outline *See my work* (`#work`); reassurance line inside the door, unchanged text.
- Hiring door steps (exact labels): "1 Read a case study" → `/work/opportunity-finder/`; "2 Read the code" → `https://github.com/ambwereMj/melvine-portfolio`; "3 CV" → `PROFILE.cvUrl` link "Download CV" when set, else plain text "CV — coming soon".
- Chat copy (exact, four lines): "Is the 2-bedroom free this weekend?" / "Yes, Friday to Sunday is open. Want me to hold it and pass you to Melvine to confirm?" / "Yes please" / "→ handed to Melvine". Label "Illustration". Replay control text "Replay".
- One filled button in the first screen of main content; phones hide the bottom bar while the doors intersect the viewport (JS only); desktop sidebar WhatsApp uses the outline variant.
- No new libraries; whole-site JS ≤ 8 KB gzipped; animate only transform/opacity/stroke-dashoffset; h1 stays the LCP element; CLS ≤ 0.01.
- Analytics: existing CTA events keep working; add `door-click` with `door` (`business`|`hiring`) and, for hiring steps, `step` (`1`|`2`|`3`).
- Single commit after Melvine approves screenshots; push only on his go-ahead.

## Review Focus

1. **Bottom bar never reappearing** (e.g. landing on `/#contact`, or doors never intersecting) → bar visible whenever doors are off-screen, including on load below the hero. Test in Task 3.
2. **Replay pressed mid-animation / many times** → restarts cleanly, no stacked timers, ends in the same final state. Test in Task 2.
3. **Tab switching / off-screen** → animation pauses (no CPU in background) and never leaves half-visible bubbles when stopped. Test in Task 2 (end state after 3 loops; paused when hero scrolled away).
4. **Very narrow phones (320px) and 200% text** → doors don't overflow horizontally; steps wrap. Test in Task 1.
5. **Screen readers** → board is hidden, chat list always fully readable, chips are real links with names. Test in Task 2 (accessibility tree).

---

### Task 1: Hero doors and layout

**Files:** Create `src/components/HeroDoors.astro`, `tests/e2e/hero-doors.spec.ts`; modify `src/components/Hero.astro` (compose: badge, h1, subline, doors, board slot, proof strip; desktop 2-column), `src/components/Sidebar.astro` (WhatsApp `variant="secondary"`), `tests/e2e/hero.spec.ts` (update old CTA/recruiter assertions to the doors).

**Interfaces:** `HeroDoors.astro` (no props) reads `PROFILE`, site constants; door roots `[data-door="business"]`, `[data-door="hiring"]`; links carry `data-event="door-click" data-event-door=… data-event-step=…` alongside existing CTA events where applicable (business primary keeps `whatsapp-click`/`booking-click`; door-click is sent by a second attribute pass → implement by extending `eventFromElement` to read `data-event-door`/`data-event-step` into data).

- [ ] **Step 1: E2E tests:** headings/tags exact; Nairobi business primary "Chat on WhatsApp", London "Book a 15-min call"; "See my work" href `#work`; hiring steps hrefs/labels per Global Constraints and "CV — coming soon" not a link; at 375×812 both door roots are fully inside the viewport on load and exactly one visible element in `main` with the filled class (`bg-accent`) is in the viewport; desktop sidebar WhatsApp link no longer has `bg-accent`; 320×640 no horizontal scroll; 200% text: doors' scrollWidth ≤ clientWidth.
- [ ] **Step 2:** FAIL. **Step 3:** Implement (unit-test `eventFromElement` extension: reads `door`/`step`). **Step 4:** PASS + full suite (update older hero tests as listed).

### Task 2: Board + phone illustration

**Files:** Create `src/components/HeroBoard.astro`, `src/scripts/hero-illustration.ts`, `src/lib/hero-timeline.ts`, `tests/unit/hero-timeline.test.ts`, `tests/e2e/hero-board.spec.ts`.

**Interfaces:** `HERO_CHAT: { who: "guest" | "agent" | "system"; text: string }[]` (the four lines) and `heroTimeline(): { at: number; step: "pulse" | "agent" | `line-${number}` | "handoff" }[]` (ms offsets: pulse 0, agent 1200, line-0 1500, line-1 2300, line-2 3100, handoff 3900; loop length 6000) in `src/lib/hero-timeline.ts`. Board root `[data-hero-board]` sets `data-state="idle|playing|done"` and `data-step`; lines are `li[data-line]` that get `data-shown`; CSS shows everything when `data-state="done"`, under `[data-motion=reduce]`, and when JS hasn't run (default markup = done). Replay `button[data-replay]` (44×44). Chips: links to `/work/opportunity-finder/` and `/work/applaude/` (accessible names "Opportunity Finder case study", "Applaude case study"), agent chip non-interactive.

- [ ] **Step 1: Tests.** Unit: four chat lines exact; timeline ascending, ends < 6000, contains every line. E2E: chat list labelled "Illustration: how the WhatsApp agent will handle a guest" has 4 items with exact text (present before/after animation); board SVG `aria-hidden="true"`; chips are links with the names above; no-JS → `data-state` done, all lines visible; reduced motion → no running `getAnimations()` and all lines visible; with motion: state reaches `done` after 3 loops (use `page.clock` to fast-forward 18 s); scrolling hero out of view sets `data-state` to `paused` (or stops advancing); Replay twice quickly → single timeline (state ends `done` once, line count 4, no duplicate `data-shown` toggling beyond 4); CLS ≤ 0.01; LCP element is `#hero-title`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement (timers via one `requestAnimationFrame` clock against `heroTimeline`; IntersectionObserver start/pause; 3-loop cap; replay resets). **Step 4:** PASS + full suite + bundle ≤ 8 KB.

### Task 3: Bottom bar follows the doors

**Files:** Modify `src/components/BottomBar.astro` (hidden state class + script), `tests/e2e/layout.spec.ts`, `tests/e2e/review-fixes.spec.ts` where they assume the bar is visible at top; create `tests/e2e/bottom-bar-doors.spec.ts`.

**Interfaces:** `initBottomBar(bar: HTMLElement, doors: HTMLElement | null): () => void` in `src/scripts/bottom-bar.ts`; bar gets `data-hidden="true"` (translateY(100%), `aria-hidden`, links `tabindex=-1`) while doors intersect; no doors on page (case studies, Lab, 404) → always shown; no JS → shown.

- [ ] **Step 1: E2E (phone):** on `/` at top the bar is hidden and not focusable; after scrolling past the doors it is visible within 500 ms; on `/#contact` load it's visible; on `/work/applaude/` visible at top; no JS → visible; the 200%-text footer-overlap test still passes after scrolling to bottom.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS + full suite.

### Task 4: Work card art

**Files:** Modify `src/components/WorkCard.astro` (render `<CircuitDiagram id={data.diagram} compact />` as decorative art above the text), `src/components/CircuitDiagram.astro` (`compact` prop: no figcaption, `aria-hidden`, smaller), `tests/e2e/work.spec.ts`.

- [ ] **Step 1: E2E:** each `#work article` contains one `svg[aria-hidden="true"]` art element and no figcaption; case pages still have the full accessible figure (existing diagram.spec passes); card tap targets and stretched link still work.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS + full suite.

### Task 5: Verify, screenshots, review, ship

- [ ] `npm run build && npm run test:unit && npm run test:e2e` green; `npm run build:prod` OK.
- [ ] Lighthouse mobile on local preview for `/`: ≥ 95 / 100 / 95 / 100, LCP ≤ 2.5 s, CLS ≤ 0.01 — record in `docs/launch/lighthouse-refresh-2026-12-02.md`.
- [ ] Screenshots 375 and 1440 (dark + light) of the first screen, plus a short sequence (3 frames) of the animation; show Melvine in the browser companion.
- [ ] Fresh reviewer; fix Critical/Important test-first.
- [ ] After approval: one commit `feat: creative refresh — circuit hero and clear starting points`; push only on Melvine's go-ahead, then verify live (first screen screenshot, Lighthouse, events).
