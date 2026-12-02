# Creative refresh — circuit hero and clear starting points (design)

Status: approved by Melvine, 2026-12-02 (after seeing the visual mockup).

## Intent and why
Melvine judged the live site "too basic": as a senior hiring developer it would not catch the eye. The site is fast, accessible
and honest but looks like a careful template, the hero is text-only, the work section has no visuals, and his signature idea
(circuits → code → agents) is a 2px line in a sidebar. Goal: one memorable, on-brand moment that also *demonstrates* what he
builds, and a page where **every visitor knows exactly where to start** (his explicit requirement: "a senior developer
recruiter must not be confused where to start").

## Chosen direction (Melvine, 2026-12-02)
**C — Circuit board + phone.** In the hero, a glowing pulse travels from a guest's WhatsApp message along PCB traces into an
"AI agent" chip, then reaches a phone where a short conversation plays out and ends "→ handed to Melvine". Labelled
**"Illustration"** until the real agent is live (January 2027). Mocked in the browser; approved as "perfect".

## Goals
1. **Circuit hero (desktop and phone)** as above, with the headline still real text and the LCP element.
2. **Clear starting points — "two doors"** directly under the headline, so nobody hunts:
   - **"Need an agent for your business?"** → primary button (local: *Chat on WhatsApp*; international: *Book a 15-min call*)
     + quiet secondary *See the agent in action* (scrolls to the phone/illustration on phones, replays it on desktop).
   - **"Hiring an engineer?"** → a recruiter path in three labelled steps: *1 Read a case study* (Opportunity Finder, the live,
     fully documented project) → *2 Read the code* (GitHub repo of this site) → *3 CV* (shown as "CV coming soon" until supplied).
   Each door is a visibly separate block with its own heading; exactly one filled (primary) button on the screen at a time.
3. **Work cards get visuals**: each card shows its project's circuit diagram (already exists) as card art, so the section is
   no longer text-only; real screenshots replace/augment them when Melvine supplies them.
4. **The Signal Path stays** (sidebar trace + phone top bar) and now visibly "continues" from the hero board (same trace style
   and colours), so the page reads as one circuit.

## Non-goals
Rewriting copy beyond the hero/doors; new sections; 3D/WebGL; a real agent demo (Stage 5, January); changing prices or services.

## Anti-goals
- Confusing first screen: more than one filled button, competing animations, or CTAs below the fold on a 375×812 phone.
- Invented facts in the illustration (no prices, no real guest names, no claims the agent is live).
- Motion that ignores reduced-motion, layout shift, or a hero that's slower than today (LCP must stay text, ≤ 2.5 s mobile).
- Breaking the existing guarantees: AA contrast, 44px tap targets, keyboard and screen-reader use, no-JS fallback.

## Constraints
- Plain HTML/CSS/SVG + the existing small TS scripts; no animation or UI libraries. Whole-site JS stays ≤ 8 KB gzipped.
- Animation uses CSS/SVG on `transform`/`opacity`/`stroke-dashoffset` only; one orchestrated loop (pulse → agent → phone chat
  → handoff), pausing when off-screen.
- Illustration chat copy (draft, Melvine approves): guest "Is the 2-bedroom free this weekend?"; agent "Yes, Friday to Sunday
  is open. Want me to hold it and pass you to Melvine to confirm?"; guest "Yes please"; system "→ handed to Melvine".
  No price, no name. Marked `draft: true` until approved.

## Approaches
1. **Inline SVG board + HTML phone, CSS-driven timeline (chosen, my call).** Crisp at any size, tiny, accessible (phone chat is
   real text in a list), easy to pause under reduced motion.
2. Canvas/WebGL animation: richer effects, but heavier, not accessible text, and risks LCP on mid-range phones.
3. Pre-rendered video/Lottie: easy to make pretty, but large files on slow connections and not editable as text.

## Behaviour details (my calls)
- **Timeline** (~6 s loop): pulse along the input trace (1.2 s) → agent chip glows → bubbles appear one by one (each ~0.8 s)
  → "handed to Melvine" lights the output LED → 2 s rest → repeat. Runs only while the hero is in view
  (`IntersectionObserver`), stops after 3 loops, replays when "See the agent in action" is pressed.
- **Reduced motion / no JS**: the final state is shown statically (full chat visible, traces lit, LED on). Nothing moves.
- **Phones (< 1024px)**: headline → two doors → board+phone (board above a compact phone), so both doors are on the first
  screen; the illustration starts when scrolled into view.
- **Screen readers**: the board is `aria-hidden`; the chat is a labelled list "Illustration: how the WhatsApp agent will
  handle a guest" with all four lines present from the start (animation only changes visibility styling).
- **Board chips**: AI agent (amber, dashed = planned), plus links to the three case studies as chips around the board
  (keyboard-focusable, 44px targets).
- **Two doors**: audience-ordered like today (`data-for`); recruiter door is the same for everyone. Analytics: existing
  events plus `door-click` with `door: business|hiring` and `step` for recruiter steps.

## Settled after builder check (my calls)
- **Hero contents and order.** Phones: availability badge (small) → h1 → *business door* → *hiring door* → subline →
  board + phone → proof strip. Desktop (≥1024px): left column badge, h1, subline, both doors; right column board + phone;
  proof strip below both. The reassurance line ("Replies within 12 hours · Pay via M-Pesa, Wise or Payoneer · Weekly
  progress demos") moves *inside the business door* under its button. The old "Hiring? CV coming soon · View GitHub" line
  is replaced by the hiring door. No new sections.
- **Business door buttons.** Primary (filled): *Chat on WhatsApp* (local) / *Book a 15-min call* (international).
  Secondary (outline): *See my work* (scrolls to Work). Replaying the illustration is a small *Replay* control on the phone
  itself, not a hero CTA.
- **"Exactly one filled button" means the main content's first screen.** On phones the sticky bottom bar (which also has a
  filled WhatsApp button) **stays hidden while the hero doors are on screen** and slides in once they scroll away; without
  JavaScript it is always shown (no-JS keeps today's behaviour). On desktop the sidebar is persistent navigation; its
  WhatsApp button becomes the outline style so the hero's button is the only filled one.
- **"Read the code" links to** `https://github.com/ambwereMj/melvine-portfolio` (public).
- **Illustration chat copy** is the exact text in Constraints above. It differs from the mockup only by removing the price;
  Melvine's approval of this document approves that copy (no draft flag needed).

## Verification
Unit: timeline config (step order/durations), door content. E2E: at 375×812 both doors and exactly one filled button are in
the first viewport; recruiter steps link to `/work/opportunity-finder/`, the GitHub repo, and show "CV coming soon"; chat list
has 4 items and "Illustration" label; reduced-motion shows the static end state with no running animations; animation pauses
off-screen; no CLS; LCP element is still the h1; axe clean both themes; bundle ≤ 8 KB. Lighthouse mobile ≥ 95/100/95/100.
Screenshots at 375 and 1440 (dark/light) for approval before commit.

## Left to the builder
Exact board geometry, chip placement, easing, and spacing, within the approved mockup's look.
