import { heroTimeline, LOOP_MS, MAX_LOOPS, PULSE_MS } from "../lib/hero-timeline";

/**
 * Drives the hero illustration. States: idle (default markup; CSS shows the finished chat when there's no JS
 * or motion is reduced), playing, paused (scrolled away), done (after MAX_LOOPS or reduced motion).
 * One rAF clock; Replay restarts from zero and works again if motion is switched back on.
 */
export function initHeroIllustration(root: HTMLElement): void {
  const reduced = () => document.documentElement.dataset.motion === "reduce";

  const lines = [...root.querySelectorAll<HTMLElement>("[data-line]")];
  // Head of the pulse plus two trailing dots (the comet trail), each a little behind the last.
  const dots = [...root.querySelectorAll<HTMLElement>("[data-pulse], [data-trail]")].map((el) => ({ el, lag: 0.07 * Number(el.dataset.trail ?? 0) }));
  const trace = root.querySelector<SVGPathElement>("[data-input-trace]");
  const art = root.querySelector<SVGSVGElement>("[data-board-art]");
  const agent = root.querySelector<SVGElement>("[data-agent-chip]");
  const replay = root.querySelector<HTMLButtonElement>("[data-replay]");
  const timeline = heroTimeline();
  const traceLen = trace?.getTotalLength() ?? 0;

  let elapsed = 0;
  let last = 0;
  let frame = 0;
  let visible = false;

  const set = (state: string) => (root.dataset.state = state);

  // Only touch the DOM when something changes: re-writing the same attributes every frame forces style work.
  let lastKey = "";
  function render(t: number) {
    const pulsing = t < PULSE_MS;
    const reached = timeline.filter((s) => s.at <= t).map((s) => s.step);
    const key = `${reached.join()}|${pulsing}`;
    if (key !== lastKey) {
      lastKey = key;
      lines.forEach((l, i) => l.toggleAttribute("data-shown", reached.includes(`line-${i}`)));
      agent?.toggleAttribute("data-on", reached.includes("agent"));
      trace?.toggleAttribute("data-on", !pulsing);
      root.toggleAttribute("data-pulsing", pulsing);
    }
    if (trace && art && pulsing) {
      const k = art.clientWidth / art.viewBox.baseVal.width; // SVG units → CSS px
      for (const { el, lag } of dots) {
        const pt = trace.getPointAtLength(traceLen * Math.max(0, Math.min(1, t / PULSE_MS - lag)));
        el.style.transform = `translate(${(pt.x * k).toFixed(1)}px, ${(pt.y * k).toFixed(1)}px)`;
      }
    }
  }

  function finish() {
    cancelAnimationFrame(frame);
    frame = 0;
    lines.forEach((l) => l.setAttribute("data-shown", ""));
    root.removeAttribute("data-pulsing");
    lastKey = "";
    set("done");
  }

  function tick(now: number) {
    if (root.dataset.state !== "playing") return;
    elapsed += last ? now - last : 0;
    last = now;
    if (elapsed >= LOOP_MS * MAX_LOOPS) return finish();
    render(elapsed % LOOP_MS);
    frame = requestAnimationFrame(tick);
  }

  function play() {
    if (reduced()) return finish();
    if (root.dataset.state === "done") return;
    root.setAttribute("data-drawn", ""); // traces draw themselves once (CSS)
    set("playing");
    last = 0;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(tick);
  }

  function pause() {
    if (root.dataset.state !== "playing") return;
    cancelAnimationFrame(frame);
    frame = 0;
    root.removeAttribute("data-pulsing"); // no frozen dot while paused
    lastKey = "";
    set("paused");
  }

  function restart() {
    if (reduced()) return;
    elapsed = 0;
    lines.forEach((l) => l.removeAttribute("data-shown"));
    lastKey = "";
    set("idle");
    if (visible) play();
  }

  replay?.addEventListener("click", restart);
  // Reduce-motion switched on at any time (site toggle or palette): jump straight to the finished chat.
  new MutationObserver(() => { if (reduced()) finish(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) play();
    else pause();
  }, { threshold: 0.25 }).observe(root);

  // Reduced at load: show the finished chat; otherwise wait (idle) until the observer sees it.
  if (reduced()) finish();
}

/** D: desktop only (fine pointer, full motion). The board tilts ≤3° toward the cursor and a soft light follows it. */
export function initBoardTilt(root: HTMLElement): void {
  const area = root.querySelector<HTMLElement>(".board-area");
  if (!area || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  let frame = 0;
  area.addEventListener("pointermove", (e) => {
    if (document.documentElement.dataset.motion === "reduce" || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const r = area.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      const s = area.style;
      s.setProperty("--ry", `${((x - 0.5) * 6).toFixed(2)}deg`);
      s.setProperty("--rx", `${((0.5 - y) * 6).toFixed(2)}deg`);
      s.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
      s.setProperty("--my", `${(y * 100).toFixed(1)}%`);
      s.setProperty("--glow", "1");
    });
  });
  area.addEventListener("pointerleave", () => {
    cancelAnimationFrame(frame);
    frame = 0;
    for (const [k, v] of [["--rx", "0deg"], ["--ry", "0deg"], ["--glow", "0"]]) area.style.setProperty(k, v);
  });
}
