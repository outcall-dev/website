type Layout = {
  width: number;
  height: number;
  panelTop: number;
  panelBottom: number;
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

// Cues are scroll positions in page space. Each tangent describes the
// direction and distance of travel through the middle of a bank.
export function flightRoute(layout: Layout, viewportHeight = Infinity) {
  const { width, height, panelTop, panelBottom, launch, resources, landing } = layout;
  const cruise = Math.min(75, width * .105);
  const panel = panelBottom - panelTop;
  const terminal = resources - launch;
  const links = landing - resources;
  const point = (cue: number, x: number, y: number, dx: number, dy: number, size: number): Waypoint =>
    ({ cue, x: x * width, y, dx: dx * width, dy, size });

  const route = [
    // The glider points 15 degrees below the leftward horizontal.
    point(0, .73, height * .39, -.10, width * .10 * Math.tan(Math.PI / 12), width * .30),
    point(height * .18, .64, height * .51, -.094, height * .20, cruise * 1.65),
    point(height * .35, .59, height * .71, -.09, height * .18, cruise * 1.28),
    point(height * .51, .42, height * .84, -.32, height * .04, cruise),
    point(height * .69, .17, height * .96, 0, height * .32, cruise * .74),
    // Let the plane dip into the steps, lift, then dive through the demo.
    point(height * .9, .53, height * .98, .51, -height * .11, cruise),
    point(height + 75, .87, height + 86, 0, 330, cruise * 1.1),
    point(panelTop + panel * .12, .48, panelTop - 9, -.56, 55, cruise * .85),
    point(panelTop + panel * .44, .14, panelTop + panel * .34, 0, panel * .82, cruise * .72),
    point(panelTop + panel * .72, .55, panelTop + panel * .66, .58, panel * .12, cruise),
    point(panelBottom + 10, .82, panelBottom + 5, 0, 340, cruise * .85),
    // Descend across the dark section, swing through the terminal and
    // climb briefly out over the wave before the last two turns.
    point(launch + terminal * .13, .22, launch + terminal * .10, 0, terminal * .83, cruise * 1.13),
    point(launch + terminal * .42, .60, launch + terminal * .34, .50, -terminal * .06, cruise * .84),
    point(launch + terminal * .65, .86, launch + terminal * .61, 0, terminal * .81, cruise),
    point(resources - 48, .47, resources - 45, -.54, -78, cruise * 1.12),
    point(resources + links * .19, .13, resources + links * .14, 0, links * .66, cruise * .78),
    point(resources + links * .54, .79, resources + links * .47, 0, links * .69, cruise),
    point(landing - 101, .32, landing - 81, 0, 230, cruise * .76),
    point(landing, .72, landing, .42, -125, cruise),
  ];

  // In a shallow viewport a long horizontal turn can scroll out of sight.
  // Weight timing toward vertical distance while preserving time to bank.
  const weight = Math.min(.65, Math.max(0, (700 - viewportHeight) / 400));
  if (weight) {
    const start = route[0].y;
    for (const point of route.slice(1, -1)) {
      const vertical = landing * (point.y - start) / (landing - start);
      point.cue += weight * (vertical - point.cue);
    }
  }
  // Express the handles as velocities per scroll pixel. Adjacent spans
  // share the same velocity even if their scroll durations differ.
  for (let i = 0; i < route.length; i++) {
    const prev = Math.max(0, i - 1);
    const next = Math.min(route.length - 1, i + 1);
    const duration = (route[next].cue - route[prev].cue) / (next - prev);
    route[i].dx /= duration;
    route[i].dy /= duration;
  }
  return route;
}

export function sampleFlight(route: Waypoint[], cue: number) {
  let index = 1;
  while (index < route.length - 1 && route[index].cue < cue) index++;
  const a = route[index - 1];
  const b = route[index];
  const duration = b.cue - a.cue;
  const t = Math.max(0, Math.min(1, (cue - a.cue) / duration));
  const blend = t * t * (3 - 2 * t);
  const enter = duration * t * (1 - t) ** 2;
  const leave = duration * t * t * (t - 1);
  return {
    x: (1 - blend) * a.x + blend * b.x + enter * a.dx + leave * b.dx,
    y: (1 - blend) * a.y + blend * b.y + enter * a.dy + leave * b.dy,
    size: a.size + blend * (b.size - a.size),
  };
}

// Compare the incoming and outgoing chords so the wings lean into the
// turn and level out through the inflection, including across ±180°.
export function bankAngle(route: Waypoint[], cue: number) {
  const a = sampleFlight(route, cue - 38);
  const b = sampleFlight(route, cue);
  const c = sampleFlight(route, cue + 38);
  const incoming = Math.atan2(b.y - a.y, b.x - a.x);
  const outgoing = Math.atan2(c.y - b.y, c.x - b.x);
  const turn = outgoing - incoming;
  const fade = Math.min(1, cue / 60, (route[route.length - 1].cue - cue) / 60);
  return 44 * Math.tanh(Math.atan2(Math.sin(turn), Math.cos(turn)) * 1.65) * fade;
}

// Reconstruct the last stretch of flight from scroll position, so reversing
// or jumping the scroll never leaves stale points behind.
function drawTrail(path: SVGPathElement, stage: HTMLElement, route: Waypoint[], cue: number, angle: number) {
  const head = sampleFlight(route, cue);
  const radians = angle * Math.PI / 180;
  const tailX = -Math.cos(radians) * head.size * .45;
  const tailY = -Math.sin(radians) * head.size * .45;
  const start = route[0];
  const progress = Math.min(1, cue / route[2].cue);
  const mix = progress * progress * (3 - 2 * progress);

  // Carry the original illustration with the tail until enough flight
  // history exists to form the narrower, flexible part of the ribbon.
  const dx = head.x + tailX - start.x - start.size * .43;
  const dy = head.y + tailY - start.y + start.size * 57 / 480;
  stage.style.setProperty('--sweep-transform', `translate(${dx}px,${dy}px) scale(${1 - mix * .7})`);
  stage.style.setProperty('--sweep-opacity', String(1 - mix));
  path.setAttribute('transform', `translate(${head.x} ${head.y})`);

  const length = Math.min(340, start.size * 1.45);
  const samples = [];
  let distance = 0;
  let previous = head;
  for (let i = 0; i <= 96; i++) {
    const p = sampleFlight(route, Math.max(0, cue - (i + 1) * 3));
    const vx = p.x - previous.x;
    const vy = p.y - previous.y;
    const step = Math.hypot(vx, vy);
    if (!step) break;
    samples.push({ point: previous, distance, nx: -vy / step, ny: vx / step });
    distance += step;
    previous = p;
    if (distance >= length) break;
  }

  const left = [], right = [];
  for (const { point, distance: along, nx, ny } of samples) {
    const t = along / distance;
    const width = Math.min(13, start.size * .06) * Math.sin(Math.PI * t) * (1 - .5 * t);
    // Let the tail steer just the leading edge through tight turns.
    const follow = (1 - t) ** 2;
    const x = point.x - head.x + tailX * follow;
    const y = point.y - head.y + tailY * follow;
    left.push([x + nx * width, y + ny * width]);
    right.push([x - nx * width, y - ny * width]);
  }
  left.push([previous.x - head.x, previous.y - head.y]);
  path.setAttribute('d', 'M' + left.concat(right.reverse()).join('L') + 'Z');
  return mix;
}

function clearTrail(path: SVGPathElement, stage: HTMLElement) {
  path.removeAttribute('d');
  stage.style.removeProperty('--sweep-transform');
  stage.style.removeProperty('--sweep-opacity');
}

export function bindFlight(node: HTMLDivElement, trail: SVGPathElement, view: Window & typeof globalThis) {
  const stage = node.parentElement!;
  const page = stage.closest('.marketing')!;
  const panel = page.querySelector('.policy')!;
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

  // Only check for overlap after scrolling settles. Keep the plane visible
  // in open space but let readers see through it over copy or controls.
  function overlapsContent(bounds: Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>) {
    const content = page.querySelectorAll(
      '.demo :is(button,input,h2,p,h3,dl,code,.controls), .launch :is(h2,p,code), .resources :is(a > *, .btn)',
    );
    for (const element of content) {
      for (const rect of element.getClientRects()) {
        if (bounds.right > rect.left && bounds.left < rect.right &&
            bounds.bottom > rect.top && bounds.top < rect.bottom) return true;
      }
    }
    return false;
  }

  function measure() {
    const { width, height, top } = stage.getBoundingClientRect();
    const box = panel.getBoundingClientRect();
    route = flightRoute({
      width, height,
      panelTop: box.top - top,
      panelBottom: box.bottom - top,
      launch: launch.getBoundingClientRect().top - top,
      resources: resources.getBoundingClientRect().top - top,
      landing: footer.getBoundingClientRect().top - top - 22,
    }, view.innerHeight);
    maxScroll = Math.max(1, page.getBoundingClientRect().height - view.innerHeight);
    // On short screens the artwork starts below the fold. Hold the original
    // pose until the plane comes into view, then use the remaining scroll.
    const originY = top + view.scrollY + route[0].y;
    takeoff = Math.min(maxScroll - 1, Math.max(0, originY - view.innerHeight * .8));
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
    const bank = bankAngle(route, cue);
    const dx = current.x - route[0].x;
    const dy = current.y - route[0].y;
    const scale = current.size / route[0].size;
    const settled = !frame && cue >= route[1].cue;
    const origin = settled && stage.getBoundingClientRect();
    const radius = current.size * .6;
    node.style.opacity = origin && overlapsContent({
      left: origin.left + current.x - radius, right: origin.left + current.x + radius,
      top: origin.top + current.y - radius, bottom: origin.top + current.y + radius,
    }) ? '.18' : '';
    node.style.transform = cue === 0 ? '' :
      `translate3d(${dx}px,${dy}px,0) perspective(600px) rotate(${angle}deg) scale(${scale}) rotateX(${bank}deg) rotate(-165deg)`;
    if (cue) {
      const mix = drawTrail(trail, stage, route, cue, angle);
      const dim = node.style.opacity || (settled && overlapsContent(trail.getBoundingClientRect()));
      trail.setAttribute('opacity', String(dim ? mix * .18 : mix));
    } else clearTrail(trail, stage);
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
    node.style.removeProperty('opacity');
    clearTrail(trail, stage);
  }

  function configure() {
    stop();
    if (preference.matches) return;
    for (const element of [page, stage, panel, launch, resources, footer]) observer.observe(element);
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
