import test from 'node:test';
import assert from 'node:assert/strict';
import { createSurvivalState, tickSurvival, feedSurvival, stepJump, clampMissionProgress } from '../src/survival.js';

test('survival state clamps saved values and defaults to full', () => {
  assert.deepEqual(createSurvivalState({ health: 140, hunger: -3 }), { health: 100, hunger: 0, stamina: 100, warmth: 100 });
  assert.deepEqual(createSurvivalState({}), { health: 100, hunger: 100, stamina: 100, warmth: 100 });
});

test('hunger slowly decreases and sprinting costs more', () => {
  const walk = createSurvivalState();
  const run = createSurvivalState();
  tickSurvival(walk, 10, false);
  tickSurvival(run, 10, true);
  assert.ok(run.hunger < walk.hunger);
  assert.equal(walk.health, 100);
});

test('empty hunger gradually reduces health; berries restore both', () => {
  const state = createSurvivalState({ health: 80, hunger: 0 });
  tickSurvival(state, 10);
  assert.ok(state.health < 80);
  const result = feedSurvival(state, 2);
  assert.deepEqual(result, { eaten: true, berries: 1 });
  assert.equal(state.hunger, 22);
});

test('jump rises then lands at the ground plane', () => {
  const jump = { y: 1.7, velocity: 0, grounded: true };
  stepJump(jump, 0.016, 1.7, true);
  assert.ok(jump.y > 1.7);
  for (let i = 0; i < 300; i++) stepJump(jump, 0.016, 1.7);
  assert.equal(jump.y, 1.7);
  assert.equal(jump.grounded, true);
});

test('mission progress is bounded', () => {
  assert.deepEqual(clampMissionProgress(99, -4), { stage: 4, clues: 0 });
});

test('sprinting drains stamina and walking restores it', () => {
  const state = createSurvivalState();
  for (let i = 0; i < 50; i++) tickSurvival(state, 0.1, true);
  assert.ok(Math.abs(state.stamina - 10) < 1e-8);
  for (let i = 0; i < 20; i++) tickSurvival(state, 0.1, false);
  assert.ok(Math.abs(state.stamina - 36) < 1e-8);
});

test('rain cools the player while shelter and campfire warmth recover it', () => {
  const state = createSurvivalState();
  for (let i = 0; i < 1000; i++) tickSurvival(state, 0.1, false, 1, false);
  assert.ok(state.warmth < 100);
  const coldLevel = state.warmth;
  for (let i = 0; i < 100; i++) tickSurvival(state, 0.1, false, 1, true);
  assert.ok(state.warmth > coldLevel);
});

test('extreme cold affects health only after warmth is exhausted', () => {
  const state = createSurvivalState({ health: 80, warmth: 0, hunger: 100 });
  tickSurvival(state, 0.1, false, 1, false);
  assert.ok(state.health < 80);
});
