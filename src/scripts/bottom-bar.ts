/**
 * Phones: the sticky WhatsApp bar stays out of the way while the hero's two doors are on screen
 * (so the first screen has one obvious action), then slides in. Pages without doors always show it.
 */
export function initBottomBar(bar: HTMLElement, doors: HTMLElement | null): () => void {
  if (!doors || !("IntersectionObserver" in window)) return () => {};
  const links = [...bar.querySelectorAll<HTMLElement>("a, button")];

  function set(hidden: boolean) {
    bar.dataset.hidden = String(hidden);
    if (hidden) bar.setAttribute("aria-hidden", "true");
    else bar.removeAttribute("aria-hidden");
    for (const l of links) {
      if (hidden) l.setAttribute("tabindex", "-1");
      else l.removeAttribute("tabindex");
    }
  }

  // Never hide the bar while it holds keyboard focus; re-check once focus leaves it.
  let doorsVisible = false;
  const update = () => set(doorsVisible && !bar.contains(document.activeElement));
  const io = new IntersectionObserver(([entry]) => { doorsVisible = entry.isIntersecting; update(); }, { threshold: 0 });
  io.observe(doors);
  requestAnimationFrame(() => requestAnimationFrame(() => bar.setAttribute("data-ready", ""))); // slide only after first paint
  bar.addEventListener("focusout", () => setTimeout(update, 0));
  return () => io.disconnect();
}
