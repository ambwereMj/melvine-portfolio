import { heroTimeline, LOOP_MS, MAX_LOOPS, PULSE_MS } from "../lib/hero-timeline";

/**
 * Drives the hero illustration. States: idle (default markup; CSS shows the finished chat when there's no JS
 * or motion is reduced), playing, paused (scrolled away), done (after MAX_LOOPS or reduced motion).
 * One rAF clock; Replay restarts from zero and works again if motion is switched back on.
 */
export function initHeroIllustration(root: HTMLElement): void {
  const reduced = () => document.documentElement.dataset.motion === "reduce";

  const lines = [...root.querySelectorAll<HTMLElement>("[data-line]")];
  const pulse = root.querySelector<SVGCircleElement>("[data-pulse]");
  const trace = root.querySelector<SVGPathElement>("[data-input-trace]");
  const agent = root.querySelector<SVGElement>("[data-agent-chip]");
  const replay = root.querySelector<HTMLButtonElement>("[data-replay]");
  const timeline = heroTimeline();
  const traceLen = trace?.getTotalLength() ?? 0;

  let elapsed = 0;
  let last = 0;
  let frame = 0;
  let visible = false;

  const set = (state: string) => (root.dataset.state = state);

  function render(t: number) {
    const reached = new Set(timeline.filter((s) => s.at <= t).map((s) => s.step));
    lines.forEach((l, i) => l.toggleAttribute("data-shown", reached.has(`line-${i}`)));
    agent?.toggleAttribute("data-on", reached.has("agent"));
    trace?.toggleAttribute("data-on", t >= PULSE_MS);
    if (pulse && trace) {
      const p = Math.min(1, t / PULSE_MS);
      const pt = trace.getPointAtLength(traceLen * p);
      pulse.setAttribute("transform", `translate(${pt.x} ${pt.y})`);
      pulse.style.opacity = t < PULSE_MS ? "1" : "0";
    }
  }

  function finish() {
    cancelAnimationFrame(frame);
    frame = 0;
    lines.forEach((l) => l.setAttribute("data-shown", ""));
    if (pulse) pulse.style.opacity = "0";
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
    set("playing");
    last = 0;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(tick);
  }

  function pause() {
    if (root.dataset.state !== "playing") return;
    cancelAnimationFrame(frame);
    frame = 0;
    set("paused");
  }

  function restart() {
    if (reduced()) return;
    elapsed = 0;
    lines.forEach((l) => l.removeAttribute("data-shown"));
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
