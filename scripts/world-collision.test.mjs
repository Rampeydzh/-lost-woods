import test from 'node:test';
import assert from 'node:assert/strict';
import { circleOverlapsAabb, moveCircleAgainstAabbs, resolveCircleOverlaps } from '../src/world-collision.js';

const cabin = { minX: -1, maxX: 5, minZ: -48.5, maxZ: -43.5 };
const radius = 0.48;

test('player cannot enter a solid cabin wall', () => {
  const result = moveCircleAgainstAabbs(2, -40, 0, -10, radius, [cabin]);
  assert.ok(result.z >= cabin.maxZ + radius - 1e-6);
  assert.equal(circleOverlapsAabb(result.x, result.z, radius, cabin), false);
});

test('player slides along a wall instead of getting stuck', () => {
  const result = moveCircleAgainstAabbs(2, -40, 4, -10, radius, [cabin]);
  assert.ok(result.x > 5);
  // The player may pass the corner only after clearing the wall's end.
  assert.ok(result.x > cabin.maxX + radius);
  assert.ok(result.z < cabin.maxZ - radius);
  assert.equal(circleOverlapsAabb(result.x, result.z, radius, cabin), false);
});

test('spawn restored inside cabin is pushed outside', () => {
  const result = resolveCircleOverlaps(2, -46, radius, [cabin]);
  assert.equal(circleOverlapsAabb(result.x, result.z, radius, cabin), false);
});

test('high displacement cannot tunnel through a wall', () => {
  const result = moveCircleAgainstAabbs(2, -35, 0, -100, radius, [cabin]);
  assert.equal(circleOverlapsAabb(result.x, result.z, radius, cabin), false);
  assert.ok(result.z >= cabin.maxZ + radius - 1e-6);
});

test('movement remains unchanged when no collider is nearby', () => {
  const result = moveCircleAgainstAabbs(20, 20, 3, -2, radius, [cabin]);
  assert.ok(Math.abs(result.x - 23) < 1e-9);
  assert.ok(Math.abs(result.z - 18) < 1e-9);
});
