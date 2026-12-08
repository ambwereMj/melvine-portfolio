# Premium polish (design)

Status: approved by Melvine, 2026-12-02 (list A–G, including D). Built on branch `polish/premium`; goes live only after he
approves a screen recording.

## Why
First impression for clients and recruiters: the site must feel crafted ("premium"), not just correct.

## Scope (approved list)
- **A. Hero entrance:** badge, subline and both doors glide in one after another on load (headline stays instant: it's the
  LCP element). Board traces draw themselves before the first pulse.
- **B. Living board:** "typing…" dots before the agent's reply; agent-chip pins light in sequence when the pulse arrives; the
  pulse has a short comet trail; the LED blinks at the handoff.
- **C. Depth:** soft glow behind the board, faint PCB dot grid across the hero, breathing amber availability dot.
- **D. Pointer-reactive board (desktop, fine pointer only):** ≤3° 3D tilt following the cursor and a light that brightens
  traces near it; eases back on leave.
- **E. Scroll reveals:** work cards rise in, card diagrams draw on, How I work step pads "solder" in sequence. CSS
  scroll-driven animations inside `@supports (animation-timeline: view())`; unsupported browsers show everything.
- **F. Micro-interactions:** sheen across the filled button on hover + soft press, cards lift with a glowing edge,
  underline sweeps on quiet links.
- **G. Review fixes:** sticky phone header (menu always reachable), no Android tap flash, palette list doesn't jump on hover,
  page behind the open palette doesn't scroll, softer phone shadow in light theme, no frozen pulse dot when paused.

## Constraints (unchanged guarantees)
Reduced motion (OS or site toggle) and no-JS: nothing animates, everything visible. Only transform/opacity/stroke-dashoffset/
filter animate. h1 remains LCP and is never animated; CLS ≤ 0.01. Client JS stays ≤ 8 KB gzipped (≈0.6 KB headroom), so
A, B (except the trail), C, E, F and most of G are CSS-only. AA contrast and 44px targets unchanged.

## Verification
Reduced motion: zero running animations on `/` after load. Full motion: CLS ≤ 0.01, LCP = h1. Typing dots visible between
the guest's first line and the agent's reply (fake clock). Tilt variables change on pointer move only with a fine pointer and
full motion. Deep links not hidden under the sticky phone header. Palette: hover doesn't scroll the list; `html` doesn't
scroll while open. Bundle ≤ 8 KB. Lighthouse mobile ≥ 95/100/100/100. Screen recordings (phone + desktop) for approval.
