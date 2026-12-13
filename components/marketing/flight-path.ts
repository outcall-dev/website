// Coordinates refer to the ribbon's 1000 × 600 viewBox. The plane pivots at its tail.
const frames = [
  // scroll progress, x, y, scale, heading, bank
  [0,    720, 310, 1,     0,   0],
  [.12,  752, 275, .66,  28, -18],
  [.24,  847, 294, .42, 114, -38],
  [.36,  818, 396, .31, 182, -22],
  [.48,  666, 454, .25, 197,   8],
  [.60,  580, 510, .20, 118,  38],
  [.75,  680, 548, .17,  42,  15],
  [1,    940, 600, .14, 110,   0],
];

// Interpolate adjacent keyframes with a continuous tangent as the plane banks.
function pose(progress: number) {
  const end = frames.findIndex((f, index) => index > 0 && f[0] >= progress);
  const a = frames[end - 1];
  const b = frames[end];
  const previous = frames[end - 2] ?? a;
  const next = frames[end + 1] ?? b;
  const t = (progress - a[0]) / (b[0] - a[0]);
  return a.map((value, i) => {
    const entry = (b[i] - previous[i]) / 2;
    const exit = (next[i] - value) / 2;
    return value + (b[i] - value) * t * t * (3 - 2*t)
      + t * (1-t) * ((1-t) * entry - t * exit);
  });
}

export function bindFlight(node: HTMLDivElement, view: Window) {
  const stage = node.parentElement!;
  const preference = view.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;

  function paint() {
    frame = 0;
    const rect = stage.getBoundingClientRect();
    // Small screens stack the illustration below the headline.
    const start = Math.min(rect.top + view.scrollY, view.innerHeight * .48);
    const handoff = Math.min(260, rect.height * .45);
    const progress = Math.max(0, (start - rect.top) / (rect.height + start - handoff));
    const [, x, y, scale, heading, bank] = pose(Math.min(1, progress));
    // Continue down the outside edge of the demo, clear of its controls.
    const distance = Math.max(0, handoff - rect.bottom);
    const turn = Math.min(1, distance / 190);
    const dx = (x - 720 + turn * 30) * rect.width / 1000;
    const dy = (y - 310) * rect.height / 600 + distance * .76;
    node.style.transform = `translate3d(${dx}px, ${dy}px, 0) rotate(${heading + turn * 35}deg) scale(${scale}) perspective(800px) rotateY(${bank}deg)`;
  }

  function schedule() {
    if (!frame) frame = view.requestAnimationFrame(paint);
  }

  function stop() {
    view.cancelAnimationFrame(frame);
    frame = 0;
    view.removeEventListener('scroll', schedule);
    view.removeEventListener('resize', schedule);
    node.style.removeProperty('transform');
  }

  function configure() {
    stop();
    if (preference.matches) return;
    view.addEventListener('scroll', schedule, { passive: true });
    view.addEventListener('resize', schedule);
    schedule();
  }

  configure();
  preference.addEventListener('change', configure);
  return () => {
    preference.removeEventListener('change', configure);
    stop();
  };
}
