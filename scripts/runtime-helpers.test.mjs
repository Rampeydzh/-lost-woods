import test from 'node:test';
import assert from 'node:assert/strict';
import { getViewportMetrics, isGameControlKey } from '../src/runtime-helpers.js';

test('viewport metrics clamp invalid dimensions and excessive pixel ratios', () => {
  assert.deepEqual(getViewportMetrics(1920, 1080, 2, 1.45), {
    width: 1920, height: 1080, pixelRatio: 1.45,
  });
  assert.deepEqual(getViewportMetrics(0, -1, NaN, 1.2), {
    width: 1, height: 1, pixelRatio: 1,
  });
});

test('keyboard controls include movement, actions and both modifier sides', () => {
  for (const code of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyF', 'KeyM', 'KeyP', 'KeyR', 'ShiftRight', 'ControlRight', 'Escape', 'Space', 'Tab']) {
    assert.equal(isGameControlKey(code), true, code);
  }
});

test('browser fullscreen shortcut is not intercepted by game controls', () => {
  assert.equal(isGameControlKey('F11'), false);
});
