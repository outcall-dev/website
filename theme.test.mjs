import assert from 'node:assert/strict';
import test from 'node:test';
import { toggleGrant, swipeStep } from './components/marketing/demo-state.ts';
import { bindFlight } from './components/marketing/flight-path.ts';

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

test('the plane follows scroll and stops immediately on reduced motion or cleanup', () => {
  const media = Object.assign(new EventTarget(), { matches: true });
  let render;
  const view = Object.assign(new EventTarget(), {
    innerHeight: 800, scrollY: 0,
    matchMedia(query) {
      assert.equal(query, '(prefers-reduced-motion: reduce)');
      return media;
    },
    requestAnimationFrame(fn) { render = fn; return 1; },
    cancelAnimationFrame() { render = undefined; },
  });
  const plane = {
    parentElement: {
      getBoundingClientRect: () => ({ top: 100 - view.scrollY, bottom: 700 - view.scrollY, width: 1000, height: 600 }),
    },
    style: { removeProperty(name) { delete this[name]; } },
  };
  const dispose = bindFlight(plane, view);
  assert.equal(render, undefined);
  media.matches = false;
  media.dispatchEvent(new Event('change'));
  render();
  const original = plane.style.transform;
  view.scrollY = 250;
  view.dispatchEvent(new Event('scroll'));
  render();
  assert.notEqual(plane.style.transform, original);
  view.dispatchEvent(new Event('scroll'));
  media.matches = true;
  media.dispatchEvent(new Event('change'));
  assert.equal(render, undefined);
  assert.equal(plane.style.transform, undefined);
  dispose();
  media.matches = false;
  media.dispatchEvent(new Event('change'));
  view.dispatchEvent(new Event('scroll'));
  assert.equal(render, undefined);
});
