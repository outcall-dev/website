type Layout = {
  width: number;
  height: number;
  panelTop: number;
  panelBottom: number;
  divider?: number;
  launch: number;
  resources: number;
  landing: number;
};

type Waypoint = {
  cue: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  size: number;
};

// Cues are scroll positions in page space. Each point has a tangent so the
// plane can turn even while travelling horizontally across a section break.
export function flightRoute(layout: Layout, viewportHeight = Infinity) {
  const { width, height, panelTop, panelBottom, divider, launch, resources, landing } = layout;
  const cruise = Math.min(75, width * .105);
  const edge = Math.min(50, width * .058);
  const point = (cue: number, x: number, y: number, dx: number, dy: number, size: number): Waypoint =>
    ({ cue, x: x * width, y, dx: dx * width, dy, size });

  const route = [
    // Lift off from the painted ribbon and follow its bend to the left.
    point(0, .72, height * .516667, .08, -width * .075, width * (width <= 740 ? .37 : .32)),
    point(height * .18, .81, height * .47, .07, height * .045, cruise * 1.65),
    point(height * .35, .81, height * .66, -.12, height * .22, cruise * 1.35),
    point(height * .49, .62, height * .825, -.27, height * .06, cruise),
    point(height * .66, .18, height * .91, 0, height * .12, cruise * .75),
    // Cross above Run / Allow / Inspect, then tuck around the live controls.
    point(height * .88, .68, height * .89, .44, -height * .035, cruise),
    point(height, .93, height - 23, .055, 75, edge),
    point(panelTop - 63, .95, panelTop - 58, 0, 94, edge),
    point(panelTop + 72, .5, panelTop - 28, -.75, 0, cruise * .66),
    point(panelTop + 170, .04, panelTop + 32, 0, 136, edge),
    // On a phone the two columns stack. Use the extra gap for a crossover.
    ...(divider === undefined ? [
      point(panelBottom, .04, panelBottom, 0, 110, edge),
      point(panelBottom + 75, .10, launch - 58, .24, 64, edge),
    ] : [
      point(divider + 5, .04, divider - 45, 0, 86, edge),
      point(divider + 90, .5, divider, .72, 0, Math.min(37, cruise)),
      point(divider + 160, .95, divider + 46, 0, 103, edge),
      point(panelBottom + 42, .95, launch - 66, 0, 65, edge),
      point(panelBottom + 84, .82, launch - 44, -.35, 18, edge),
    ]),
    // Ride the waves around the terminal and return over the footer.
    point(launch - 15, divider ? .34 : .52, launch - 34, divider ? 0 : .68, divider ? 54 : 0, cruise),
    point(launch + 116, .953, launch + 30, .022, 134, edge),
    point(resources - 135, .94, resources - 144, -.05, 165, edge),
    point(resources, .55, resources - 50, -.64, -35, cruise),
    point(resources + 132, .055, resources + 12, -.04, 130, edge),
    point(landing - 155, .09, landing - 64, .18, 110, edge),
    point(landing, .72, landing, .45, -90, cruise),
  ];

  // In a shallow viewport a long horizontal turn can scroll out of sight.
  // Weight timing toward vertical distance while preserving time to bank.
  const weight = Math.min(.65, Math.max(0, (700 - viewportHeight) / 400));
  if (weight) {
    const start = route[0].y;
    for (const point of route.slice(2, -1)) {
      const vertical = landing * (point.y - start) / (landing - start);
      point.cue += weight * (vertical - point.cue);
    }
    // The opening loop rises before descending, so time it as one turn.
    route[1].cue = route[2].cue / 2;
  }
  return route;
}

export function sampleFlight(route: Waypoint[], cue: number) {
  let index = 1;
  while (index < route.length - 1 && route[index].cue < cue) index++;
  const a = route[index - 1];
  const b = route[index];
  const t = Math.max(0, Math.min(1, (cue - a.cue) / (b.cue - a.cue)));
  const blend = t * t * (3 - 2 * t);
  const enter = t * (1 - t) ** 2;
  const leave = t * t * (t - 1);
  return {
    x: a.x + blend * (b.x - a.x) + enter * a.dx + leave * b.dx,
    y: a.y + blend * (b.y - a.y) + enter * a.dy + leave * b.dy,
    size: a.size + blend * (b.size - a.size),
  };
}

function drawTrail(path: SVGPathElement, route: Waypoint[], cue: number) {
  const head = sampleFlight(route, cue);
  path.setAttribute('transform', `translate(${head.x} ${head.y})`);
  let d = 'M0 0';
  // Limit the wake to the recent curve, including when scrolling back up.
  for (let i = 1; i <= 36; i++) {
    const p = sampleFlight(route, Math.max(0, cue - i * 4));
    d += 'L' + (p.x - head.x) + ' ' + (p.y - head.y);
    if (i * 4 >= cue || Math.hypot(head.x - p.x, head.y - p.y) > 220) break;
  }
  path.setAttribute('d', d);
}

export function bindFlight(node: HTMLDivElement, trail: SVGPathElement, view: Window & typeof globalThis) {
  const stage = node.parentElement!;
  const page = stage.closest('.marketing')!;
  const panel = page.querySelector('.policy')!;
  const verdict = panel.querySelector('.verdict')!;
  const launch = page.querySelector('.launch')!;
  const resources = page.querySelector('.resources')!;
  const footer = page.querySelector('.site-end')!;
  const preference = view.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  let route: Waypoint[];
  let takeoff = 0;
  let maxScroll = 0;
  let needsLayout = true;
  let cursor = 0;
  let lastTime = 0;

  function measure() {
    const { width, height, top } = stage.getBoundingClientRect();
    const box = panel.getBoundingClientRect();
    const result = verdict.getBoundingClientRect();
    route = flightRoute({
      width, height,
      panelTop: box.top - top,
      panelBottom: box.bottom - top,
      divider: result.width > box.width * .6 ? result.top - top : undefined,
      launch: launch.getBoundingClientRect().top - top,
      resources: resources.getBoundingClientRect().top - top,
      landing: footer.getBoundingClientRect().top - top - 22,
    }, view.innerHeight);
    maxScroll = Math.max(1, page.getBoundingClientRect().height - view.innerHeight);
    // On short screens the artwork starts below the fold. Hold the original
    // pose until the tail comes into view, then use the remaining scroll.
    const tail = top + view.scrollY + route[0].y;
    takeoff = Math.min(maxScroll - 1, Math.max(0, tail - view.innerHeight * .8));
    needsLayout = false;
  }

  function paint(time: number) {
    frame = 0;
    if (needsLayout) {
      measure();
      lastTime = 0;
    }
    const progress = (view.scrollY - takeoff) / (maxScroll - takeoff);
    const target = route[route.length - 1].cue * Math.min(1, Math.max(0, progress));
    // Ease small wheel increments. Page jumps and restored scroll positions
    // should settle immediately instead of flying through intervening content.
    const remaining = target - cursor;
    if (!lastTime || Math.abs(remaining) > 200 || Math.abs(remaining) < .25) {
      cursor = target;
    } else {
      // Cap the lag on a fast flick so the viewport cannot outrun the plane.
      const lag = remaining * Math.exp(-Math.min(32, time - lastTime) / 55);
      const limit = view.innerHeight * .06;
      cursor = target - Math.max(-limit, Math.min(limit, lag));
      schedule();
    }
    lastTime = time;
    const cue = cursor;
    const current = sampleFlight(route, cue);
    const before = sampleFlight(route, cue - 2);
    const after = sampleFlight(route, cue + 2);
    const angle = Math.atan2(after.y - before.y, after.x - before.x) * 180 / Math.PI;
    const dx = current.x - route[0].x;
    const dy = current.y - route[0].y;
    const scale = current.size / route[0].size;
    // The SVG points 43 degrees above horizontal. Pivot at its tail at rest
    // and near its centre in flight so the wings stay inside the gutters.
    const centre = Math.min(1, cue / route[1].cue);
    node.style.transform = cue === 0 ? '' :
      `translate3d(${dx}px,${dy}px,0) rotate(${angle + 43}deg) scale(${scale}) translate(${-30 * centre}%,${45 * centre}%)`;
    if (cue) drawTrail(trail, route, cue);
    else trail.removeAttribute('d');
  }

  function schedule() {
    if (!frame) frame = view.requestAnimationFrame(paint);
  }

  function resize() {
    needsLayout = true;
    schedule();
  }

  const observer = new view.ResizeObserver(resize);

  function stop() {
    observer.disconnect();
    view.cancelAnimationFrame(frame);
    frame = 0;
    view.removeEventListener('scroll', schedule);
    view.removeEventListener('resize', resize);
    node.style.removeProperty('transform');
    trail.removeAttribute('d');
  }

  function configure() {
    stop();
    if (preference.matches) return;
    for (const element of [page, stage, panel, verdict, launch, resources, footer]) observer.observe(element);
    view.addEventListener('scroll', schedule, { passive: true });
    view.addEventListener('resize', resize);
    resize();
  }

  configure();
  preference.addEventListener('change', configure);
  return () => {
    preference.removeEventListener('change', configure);
    stop();
  };
}
