import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createOperativeModel } from '../src/character-model.js';

test('full-body operative has a complete human silhouette and layered field clothing', () => {
  const model = createOperativeModel();
  assert.ok(model.group?.isGroup, 'operative root exists');
  assert.ok(model.parts.head && model.parts.torso && model.parts.backpack, 'head, torso and pack exist');
  assert.equal(model.parts.arms.length, 2, 'both arm rigs exist');
  assert.equal(model.parts.legs.length, 2, 'both leg rigs exist');
  const names = [];
  let meshCount = 0;
  model.group.traverse(o => {
    if (o.name) names.push(o.name);
    if (o.isMesh) meshCount++;
  });
  assert.ok(names.includes('operative-head'), 'head has a stable rig name');
  assert.ok(names.includes('field-pack'), 'backpack has a stable rig name');
  assert.ok(meshCount > 55, `model has detailed clothing and equipment (got ${meshCount} meshes)`);
  const bounds = new THREE.Box3().setFromObject(model.group);
  const size = bounds.getSize(new THREE.Vector3());
  assert.ok(size.y > 1.8 && size.y < 2.2, `human proportions stay near 1.9 m, got ${size.y.toFixed(2)}`);
  assert.ok(size.x > .45 && size.x < 1.0, `human shoulders and pack have believable width, got ${size.x.toFixed(2)}`);
  assert.ok(bounds.min.y >= -.02 && bounds.min.y < .15, `boots are grounded, got ${bounds.min.y.toFixed(3)}`);
});

test('operative idle animation keeps all articulated parts finite', () => {
  const model = createOperativeModel();
  for (const t of [0, .5, 1.25, 8.4]) model.update(t);
  model.group.updateMatrixWorld(true);
  for (const part of [...model.parts.arms, ...model.parts.legs]) {
    assert.ok(Number.isFinite(part.shoulder?.rotation.x ?? part.hip?.rotation.x ?? 0));
    assert.ok(Number.isFinite(part.elbow?.rotation.x ?? part.knee?.rotation.x ?? 0));
  }
  assert.ok(Number.isFinite(model.parts.head.rotation.y));
});
