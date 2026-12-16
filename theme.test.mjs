import assert from 'node:assert/strict';
import test from 'node:test';
import { toggleGrant, swipeStep } from './components/marketing/demo-state.ts';
import { bankAngle, bindFlight, restingRibbon, flightRoute, sampleFlight } from './components/marketing/flight-path.ts';

test('a custom grant belongs to the selected agent and can be revoked independently', () => {
  const initial = { Codex: [], 'Claude Code': [] };
  const host = 'example.com';
  const codex = toggleGrant(initial, 'Codex', host);
  assert.deepEqual(codex, { Codex: [host], 'Claude Code': [] });
  const both = toggleGrant(codex, 'Claude Code', host);
  assert.deepEqual(toggleGrant(both, 'Claude Code', host), codex);
  assert.deepEqual(toggleGrant(codex, 'Codex', host), initial);
});

test('swiping distinguishes taps from gestures and stops at both ends', () => {
  assert.equal(swipeStep(1, 45), null);
  assert.equal(swipeStep(1, 80), 0);
  assert.equal(swipeStep(1, -80), 2);
  assert.equal(swipeStep(2, -80), 2);
  assert.equal(swipeStep(0, 80), 0);
});

const wide = { width: 1265, height: 819, panelTop: 1060, panelBottom: 1440, launch: 1670, resources: 2260, landing: 2918 };
const phone = { width: 375, height: 293, panelTop: 493, panelBottom: 1060, launch: 1200, resources: 1638, landing: 2169 };

// Keep the taller layouts for regression coverage alongside the centered hero.
function shorterStage(layout, height) {
  const offset = layout.height - height;
  const result = { ...layout, height };
  for (const key of ['panelTop', 'panelBottom', 'launch', 'resources', 'landing']) {
    result[key] -= offset;
  }
  return result;
}

for (const layout of [wide, phone, shorterStage(wide, 480), shorterStage(wide, 400), shorterStage(phone, 229)]) {
  test(`launch starts centered and travels left at ${layout.width} × ${layout.height}`, () => {
    const route = flightRoute(layout);
    const start = sampleFlight(route, 0);
    const first = sampleFlight(route, 1);
    const heading = Math.atan2(first.y - start.y, first.x - start.x) * 180 / Math.PI;
    assert.equal(start.x, layout.width / 2);
    assert.ok(Math.abs(heading - 180) < 2);
    for (let cue = 1; cue < layout.height * .65; cue++) {
      assert.ok(sampleFlight(route, cue).x < sampleFlight(route, cue - 1).x);
    }
  });

  test(`long glides curve between turns at ${layout.width} × ${layout.height}`, () => {
    const route = flightRoute(layout);
    for (let i = 1; i < route.length; i++) {
      const a = route[i - 1];
      const b = route[i];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      if (Math.abs(dx) < layout.width * .2) continue;
      // Check distance from the chord, even on S bends whose midpoint
      // may lie directly on the line between the two waypoints.
      const deviations = [.25, .5, .75].map(t => {
        const p = sampleFlight(route, a.cue + (b.cue - a.cue) * t);
        return Math.abs(dx * (p.y - a.y) - dy * (p.x - a.x)) / Math.hypot(dx, dy);
      });
      assert.ok(Math.max(...deviations) > layout.width * .02, `straight glide at ${a.cue}`);
    }
  });

  test(`flight crosses the page beyond the hero at ${layout.width} × ${layout.height}`, () => {
    const route = flightRoute(layout);
    for (let i = 1; i < route.length; i++) assert.ok(route[i].cue > route[i - 1].cue);
    const at = cue => sampleFlight(route, cue);
    const { width, panelTop, panelBottom, launch, resources, landing } = layout;
    const samples = [];
    for (let cue = 0; cue <= landing; cue += 2) {
      const { x, y, size } = at(cue);
      assert.ok(x > 0 && x < width && Number.isFinite(y) && size > 0);
      samples.push({ x, y, bank: bankAngle(route, cue) });
    }
    // Sample by position on the page, independent of the scroll timing.
    for (const [top, bottom] of [[panelTop, panelBottom], [launch, resources], [resources, landing]]) {
      const section = samples.filter(p => p.y > top && p.y < bottom);
      assert.ok(section.some(p => p.x < width * .25 && Math.abs(p.bank) > 20));
      assert.ok(section.some(p => p.x > width * .75 && Math.abs(p.bank) > 20));
      assert.ok(section.some(p => Math.abs(p.x / width - .5) < .04 && p.y > top + .25 * (bottom - top)));
      assert.ok(section.some(p => p.bank < -20) && section.some(p => p.bank > 20));
    }
    assert.equal(Math.abs(bankAngle(route, 0)), 0);
    assert.equal(Math.abs(bankAngle(route, landing)), 0);
    assert.equal(at(landing).y, landing);
    assert.ok(at(landing).x < width * .8);
  });
}

function flightFixture(layout, top, innerHeight) {
  const media = Object.assign(new EventTarget(), { matches: true });
  let resize;
  let render;
  const view = Object.assign(new EventTarget(), {
    ResizeObserver: class {
      constructor(callback) { resize = callback; }
      observe() {}
      disconnect() {}
    },
    innerHeight, scrollY: 0,
    matchMedia(query) {
      assert.equal(query, '(prefers-reduced-motion: reduce)');
      return media;
    },
    requestAnimationFrame(fn) { render = fn; return 1; },
    cancelAnimationFrame() { render = undefined; },
  });
  const element = (offset, width, height) => ({
    getBoundingClientRect: () => ({
      left: 0, top: top + offset - view.scrollY, bottom: top + offset + height - view.scrollY, width, height,
    }),
  });
  const sections = {
    '.policy': element(layout.panelTop, layout.width, layout.panelBottom - layout.panelTop),
    '.launch': element(layout.launch, layout.width, 500),
    '.resources': element(layout.resources, layout.width, 500),
    '.site-end': element(layout.landing + 22, layout.width, 154),
  };
  const pageHeight = top + layout.landing + 22 + 154;
  const page = {
    ...element(-top, layout.width, pageHeight),
    querySelector: name => sections[name],
    querySelectorAll: () => [{ getClientRects: () => [
      { ...sections['.policy'].getBoundingClientRect(), right: layout.width },
    ] }],
  };
  const trail = {
    getBoundingClientRect: () => ({ left: 0, right: 0, top: 0, bottom: 0 }),
    setAttribute(name, value) { this[name] = value; },
    removeAttribute(name) { delete this[name]; },
  };
  const plane = {
    parentElement: {
      style: { setProperty(k, v) { this[k] = v; }, removeProperty(k) { delete this[k]; } },
      ...element(0, layout.width, layout.height),
      closest: () => page,
    },
    style: { removeProperty(name) { delete this[name]; } },
  };
  const dispose = bindFlight(plane, trail, view);
  return { view, media, plane, trail, dispose, resize, pageHeight, get render() { return render; } };
}

const landscape = { width: 652, height: 500, panelTop: 683, panelBottom: 1236, launch: 1376, resources: 1770, landing: 2229 };
for (const [layout, top, height] of [[landscape, 478, 375], [landscape, 478, 320], [wide, 110, 375]]) {
  test(`plane stays in view from takeoff to landing at ${layout.width} × ${height}`, () => {
    const flight = flightFixture(layout, top, height);
    const { view, media, trail, plane, pageHeight } = flight;
    media.matches = false;
    media.dispatchEvent(new Event('change'));
    const start = top + layout.height * .39 - height * .8;
    view.scrollY = Math.floor(start);
    flight.render(1);
    assert.equal(plane.style.transform, '');
    assert.equal(trail.d, restingRibbon);
    const end = pageHeight - height;
    let time = 1;
    function scrollTo(yPos) {
      view.scrollY = yPos;
      view.dispatchEvent(new Event('scroll'));
      flight.render(time += 1000 / 60);
      assert.ok(trail.d);
      const y = top + layout.height * .39 + Number(trail.transform.split(' ')[1].slice(0, -1)) * layout.width / 1000 - view.scrollY;
      assert.ok(y > 30 && y < height - 30, `y=${y} at scroll ${view.scrollY}`);
    }
    while (view.scrollY < end) scrollTo(Math.min(end, view.scrollY + 50));
    flight.resize();
    flight.render(time += 16);
    const [x, y] = trail.transform.slice(10, -1).split(' ').map(Number);
    assert.ok(Math.abs(x - 220) < .001);
    assert.ok(Math.abs(y * layout.width / 1000 + layout.height * .39 - layout.landing) < .001);
    while (view.scrollY > start + 50) scrollTo(view.scrollY - 50);
    flight.dispose();
  });
}

test('the plane follows scroll and stops immediately on reduced motion or cleanup', () => {
  const flight = flightFixture(wide, 0, 800);
  const { media, view, plane, trail, dispose, resize } = flight;
  assert.equal(flight.render, undefined);
  media.matches = false;
  media.dispatchEvent(new Event('change'));
  flight.render(1);
  const original = plane.style.transform;
  view.scrollY = 250;
  view.dispatchEvent(new Event('scroll'));
  flight.render(17);
  assert.notEqual(plane.style.transform, original);
  assert.match(trail.d, /^M.+L.+Z$/);
  assert.doesNotMatch(trail.d, /NaN|Infinity/);
  assert.notEqual(trail.d, restingRibbon);
  assert.equal(trail.opacity, '1');
  const ribbon = trail.d;
  const opacity = Number(trail.opacity);
  assert.equal(plane.style.opacity, '');
  trail.getBoundingClientRect = () => ({
    left: 20, right: 120, top: wide.panelTop - view.scrollY, bottom: wide.panelBottom - view.scrollY,
  });
  view.dispatchEvent(new Event('scroll'));
  flight.render(20);
  assert.equal(Number(trail.opacity), opacity * .18);
  assert.equal(plane.style.opacity, '');
  view.scrollY = 1000;
  view.dispatchEvent(new Event('scroll'));
  flight.render(25);
  assert.notEqual(trail.d, ribbon);
  assert.equal(plane.style.opacity, '.18');
  view.scrollY = 0;
  resize();
  flight.render(33);
  assert.equal(plane.style.transform, original);
  assert.equal(trail.d, restingRibbon);
  assert.equal(trail.transform, undefined);
  assert.equal(trail.opacity, undefined);
  assert.equal(plane.style.opacity, '');
  view.dispatchEvent(new Event('scroll'));
  media.matches = true;
  media.dispatchEvent(new Event('change'));
  assert.equal(flight.render, undefined);
  assert.equal(plane.style.transform, undefined);
  assert.equal(plane.style.opacity, undefined);
  assert.equal(trail.d, restingRibbon);
  dispose();
  media.matches = false;
  media.dispatchEvent(new Event('change'));
  view.dispatchEvent(new Event('scroll'));
  assert.equal(flight.render, undefined);
});

test('the first pixel of scroll retains the full resting swish', () => {
  for (const layout of [shorterStage(wide, 400), shorterStage(phone, 229)]) {
    const flight = flightFixture(layout, 0, 800);
    const { media, view, trail } = flight;
    media.matches = false;
    media.dispatchEvent(new Event('change'));
    flight.render(1);
    assert.equal(trail.d, restingRibbon);
    const span = d => {
      const xs = d.slice(1, -1).split('L').map(pair => Number(pair.split(',')[0]));
      return Math.max(...xs) - Math.min(...xs);
    };
    view.scrollY = 1;
    flight.resize();
    flight.render(17);
    assert.equal(trail.opacity, '1');
    assert.ok(Math.abs(span(trail.d) / span(restingRibbon) - 1) < .05);
    flight.dispose();
  }
});

test('the opening ribbon runs level behind the tail and curls upward on the right', () => {
  const points = restingRibbon.slice(1, -1).split('L').map(pair => pair.split(',').map(Number));
  const [tailX, tailY] = points[0];
  const [tipX, tipY] = points[(points.length - 1) / 2];
  assert.ok(Math.abs(tailY) < 1 && tailX > 75);
  assert.ok(points.every(([x, y]) => x >= tailX && (x > 270 || Math.abs(y) < 20)));
  assert.ok(tipX > 430 && tipX < 500 && tipY < -200);
});
