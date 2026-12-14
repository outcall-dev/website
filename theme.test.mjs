import assert from 'node:assert/strict';
import test from 'node:test';
import { toggleGrant, swipeStep } from './components/marketing/demo-state.ts';
import { bindFlight, flightRoute, sampleFlight } from './components/marketing/flight-path.ts';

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
const phone = { width: 375, height: 293, panelTop: 493, divider: 779, panelBottom: 1060, launch: 1200, resources: 1638, landing: 2169 };

for (const layout of [wide, phone]) {
  test(`flight crosses the page beyond the hero at ${layout.width}px`, () => {
    const route = flightRoute(layout);
    for (let i = 1; i < route.length; i++) assert.ok(route[i].cue > route[i - 1].cue);
    const at = cue => sampleFlight(route, cue);
    const { width, height, panelTop, divider, launch, resources, landing } = layout;
    for (let cue = 0; cue <= landing; cue += 2) {
      const { x, y, size } = at(cue);
      assert.ok(x > 0 && x < width && Number.isFinite(y) && size > 0);
    }
    assert.ok(at(height).x > width * .8);
    assert.ok(at(panelTop + 170).x < width * .15);
    if (divider) assert.equal(at(divider + 90).y, divider);
    assert.ok(at(launch + 116).x > width * .8);
    assert.ok(at(resources + 132).x < width * .15);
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
      top: top + offset - view.scrollY, bottom: top + offset + height - view.scrollY, width, height,
    }),
  });
  const sections = {
    '.policy': element(layout.panelTop, layout.width, layout.panelBottom - layout.panelTop),
    '.launch': element(layout.launch, layout.width, 500),
    '.resources': element(layout.resources, layout.width, 500),
    '.site-end': element(layout.landing + 22, layout.width, 154),
  };
  sections['.policy'].querySelector = () => element(layout.divider ?? layout.panelTop, layout.divider ? layout.width : 400, 290);
  const pageHeight = top + layout.landing + 22 + 154;
  const page = { ...element(-top, layout.width, pageHeight), querySelector: name => sections[name] };
  const trail = {
    setAttribute(name, value) { this[name] = value; },
    removeAttribute(name) { delete this[name]; },
  };
  const plane = {
    parentElement: { ...element(0, layout.width, layout.height), closest: () => page },
    style: { removeProperty(name) { delete this[name]; } },
  };
  const dispose = bindFlight(plane, trail, view);
  return { view, media, plane, trail, dispose, resize, pageHeight, get render() { return render; } };
}

const landscape = { width: 652, height: 500, panelTop: 683, divider: 987, panelBottom: 1236, launch: 1376, resources: 1770, landing: 2229 };
for (const [layout, top, height] of [[landscape, 478, 375], [landscape, 478, 320], [wide, 110, 375]]) {
  test(`plane stays in view from takeoff to landing at ${layout.width} × ${height}`, () => {
    const flight = flightFixture(layout, top, height);
    const { view, media, trail, plane, pageHeight } = flight;
    media.matches = false;
    media.dispatchEvent(new Event('change'));
    const start = top + layout.height * .516667 - height * .8;
    view.scrollY = Math.floor(start);
    flight.render(1);
    assert.equal(plane.style.transform, '');
    assert.equal(trail.d, undefined);
    const end = pageHeight - height;
    let time = 1;
    function scrollTo(yPos) {
      view.scrollY = yPos;
      view.dispatchEvent(new Event('scroll'));
      flight.render(time += 1000 / 60);
      assert.ok(trail.d);
      const y = top + Number(trail.transform.split(' ')[1].slice(0, -1)) - view.scrollY;
      assert.ok(y > 30 && y < height - 30, `y=${y} at scroll ${view.scrollY}`);
    }
    while (view.scrollY < end) scrollTo(Math.min(end, view.scrollY + 50));
    flight.resize();
    flight.render(time += 16);
    assert.equal(trail.transform, `translate(${layout.width * .72} ${layout.landing})`);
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
  assert.ok(trail.d.includes('L'));
  view.scrollY = 0;
  resize();
  flight.render(33);
  assert.equal(plane.style.transform, original);
  view.dispatchEvent(new Event('scroll'));
  media.matches = true;
  media.dispatchEvent(new Event('change'));
  assert.equal(flight.render, undefined);
  assert.equal(plane.style.transform, undefined);
  assert.equal(trail.d, undefined);
  dispose();
  media.matches = false;
  media.dispatchEvent(new Event('change'));
  view.dispatchEvent(new Event('scroll'));
  assert.equal(flight.render, undefined);
});
