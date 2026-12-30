import test from 'node:test';
import assert from 'node:assert/strict';
import { addJournalEntry, normalizeJournalEntries, calculateCompassDirection } from '../src/field-systems.js';

test('journal appends entries and keeps only the newest records', () => {
  let entries = [];
  entries = addJournalEntry(entries, { time: '21:10', category: 'НАХОДКА', text: 'Найдена старая рация', x: 4.4, z: -8.7 }, 2);
  entries = addJournalEntry(entries, { time: '21:11', category: 'ЦЕЛЬ', text: 'Сигнал восстановлен' }, 2);
  entries = addJournalEntry(entries, { time: '21:12', category: 'ОПЕРАЦИЯ', text: 'Возвращаюсь на базу' }, 2);
  assert.deepEqual(entries.map((entry) => entry.text), ['Сигнал восстановлен', 'Возвращаюсь на базу']);
});

test('journal restoration filters malformed data and rounds coordinates', () => {
  const result = normalizeJournalEntries([
    null,
    { time: '21:00', category: 'РАЗВЕДКА', text: '  Осмотрен контейнер  ', x: 2.2, z: -3.8 },
    { time: 42, category: 'BAD', text: 'invalid time' },
  ]);
  assert.equal(result.length, 1);
  assert.equal(result[0].text, 'Осмотрен контейнер');
  assert.equal(result[0].x, 2);
  assert.equal(result[0].z, -4);
});

test('compass points north when the target is directly ahead at yaw zero', () => {
  const result = calculateCompassDirection(0, 0, 0, { x: 0, z: -12 });
  assert.equal(result.cardinal, 'С');
  assert.ok(Math.abs(result.angle) < 1e-8);
  assert.equal(result.distance, 12);
});

test('compass aligns with east when the player faces east', () => {
  const result = calculateCompassDirection(0, 0, -Math.PI / 2, { x: 10, z: 0 });
  assert.equal(result.cardinal, 'В');
  assert.ok(Math.abs(result.angle) < 1e-8);
});

test('compass returns null for an incomplete target', () => {
  assert.equal(calculateCompassDirection(0, 0, 0, { x: 5 }), null);
});
