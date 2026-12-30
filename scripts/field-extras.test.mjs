import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { FIELD_SECRETS, getModelTriangleCounts, createFieldSecrets } from '../src/field-extras.js';

test('field collection contains 200 uniquely named secrets', () => {
  assert.equal(FIELD_SECRETS.length, 200);
  assert.equal(new Set(FIELD_SECRETS.map(item => item.id)).size, 200);
  assert.equal(new Set(FIELD_SECRETS.map(item => item.title)).size, 200);
});

test('every detailed collectible archetype contains at least 10,000 triangles', () => {
  const counts = getModelTriangleCounts();
  assert.equal(counts.length, 10);
  for (const count of counts) assert.ok(count >= 10000, 'Expected >= 10,000 triangles, received ' + count);
});

test('200 models are instanced by sector and collection persists through restore', () => {
  const scene = new THREE.Scene();
  const field = createFieldSecrets(scene, () => 0, () => 1000);
  assert.equal(field.points.length, 200);
  assert.ok(field.chunks.length > 0);
  assert.ok(field.chunks.every(chunk => chunk.meshes.length > 0));
  assert.ok(field.points.every(point => point.mesh && point.mesh.geometry));
  assert.equal(new Set(field.points.map(point => point.mesh.geometry)).size, 200);
  for (const point of field.points) {
    const triangles = point.mesh.geometry.index ? point.mesh.geometry.index.count / 3 : point.mesh.geometry.attributes.position.count / 3;
    assert.ok(triangles >= 10000, 'Every collectible must have at least 10,000 triangles');
  }
  const sample = field.points[0];
  assert.equal(field.collect(sample), true);
  assert.equal(sample.found, true);
  field.restore([sample.id]);
  assert.equal(sample.found, true);
  field.restore([]);
  assert.equal(sample.found, false);
});
