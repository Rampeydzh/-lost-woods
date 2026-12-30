import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceWorldMinutes, getDaylightFactor, getWorldClockLabel, nextMorningMinutes,
  craftMedicalKit, useMedicalKit, tickCampfireFuel, refuelCampfireFuel,
  normalizeWaypoints, addWaypoint, normalizeLandmarkIds,
} from '../src/world-features.js';

test('world clock advances minutes and rolls over to the next day', () => {
  assert.equal(advanceWorldMinutes(1439, 2, 1), 1441);
  assert.deepEqual(getWorldClockLabel(1441), { day: 2, time: '00:01' });
});

test('daylight is strongest at noon and absent around midnight', () => {
  assert.equal(getDaylightFactor(0), 0);
  assert.equal(getDaylightFactor(720), 1);
  assert.equal(getDaylightFactor(1080), 0);
});

test('sleep advances to the next 06:30 rather than moving backwards', () => {
  assert.equal(nextMorningMinutes(22 * 60), 24 * 60 + 390);
  assert.equal(nextMorningMinutes(5 * 60), 390);
  assert.equal(nextMorningMinutes(6 * 60 + 30), 24 * 60 + 390);
});

test('clock formatting includes day number and zero-padded time', () => {
  assert.deepEqual(getWorldClockLabel(2 * 1440 + 7 * 60 + 4), { day: 3, time: '07:04' });
});

test('medical kits require three herbs and consume them on craft', () => {
  assert.deepEqual(craftMedicalKit(2, 0), { crafted: false, herbs: 2, kits: 0 });
  assert.deepEqual(craftMedicalKit(7, 1), { crafted: true, herbs: 4, kits: 2 });
});

test('medical kit heals up to 100 and cannot be used with full health', () => {
  assert.deepEqual(useMedicalKit(80, 1), { used: true, health: 100, kits: 0 });
  assert.deepEqual(useMedicalKit(100, 1), { used: false, health: 100, kits: 1 });
  assert.deepEqual(useMedicalKit(50, 0), { used: false, health: 50, kits: 0 });
});

test('campfire fuel counts down to zero without going negative', () => {
  assert.equal(tickCampfireFuel(4, 10), 0);
  assert.equal(tickCampfireFuel(120, 30), 90);
});

test('campfire refueling spends two wood and respects fuel cap', () => {
  assert.deepEqual(refuelCampfireFuel(50, 3), { added: true, fuel: 200, wood: 1 });
  assert.deepEqual(refuelCampfireFuel(350, 6), { added: true, fuel: 360, wood: 4 });
  assert.deepEqual(refuelCampfireFuel(0, 1), { added: false, fuel: 0, wood: 1 });
});

test('waypoints keep only valid coordinates and newest four', () => {
  let points = [];
  for (let i = 0; i < 6; i++) points = addWaypoint(points, { x: i, z: -i, label: 'МЕТКА ' + i });
  assert.deepEqual(points.map((p) => p.x), [2, 3, 4, 5]);
  assert.equal(normalizeWaypoints([{ x: 'bad', z: 1 }, { x: 2, z: 3 }]).length, 1);
});

test('landmark IDs are unique and malformed entries are rejected', () => {
  assert.deepEqual(normalizeLandmarkIds(['lake-1', 'lake-1', null, 'cabin']), ['lake-1', 'cabin']);
});
