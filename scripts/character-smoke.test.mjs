import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createOperativeModel } from '../src/character-model.js';

test('operative uses full-height anatomical geometry with smooth custom meshes', () => {
  const model = createOperativeModel();
  const bounds = new THREE.Box3().setFromObject(model.group);
  const size = new THREE.Vector3();
  bounds.getSize(size);

  const meshes = [];
  model.group.traverse(object => {
    if (object.isMesh) meshes.push(object);
  });
  const sculptedMeshes = meshes.filter(mesh =>
    mesh.geometry?.isBufferGeometry &&
    mesh.geometry.getAttribute('position')?.count >= 300 &&
    mesh.geometry.getAttribute('normal')?.count >= 300
  );

  assert.ok(size.y > 1.75 && size.y < 2.15, `human height is plausible (${size.y.toFixed(2)} m)`);
  assert.ok(meshes.length >= 65, `detailed character meshes exist (${meshes.length})`);
  assert.ok(sculptedMeshes.length >= 25, `anatomical loft meshes exist (${sculptedMeshes.length})`);
  assert.equal(model.parts.arms.length, 2, 'both articulated arms exist');
  assert.equal(model.parts.legs.length, 2, 'both articulated legs exist');

  const neckBounds = new THREE.Box3().setFromObject(model.parts.neck);
  const neckSize = new THREE.Vector3();
  neckBounds.getSize(neckSize);
  assert.ok(neckSize.y < .18, `neck remains short and integrated (${neckSize.y.toFixed(3)} m)`);
  assert.ok(model.parts.head.children.length >= 15, 'head contains facial features and hair, not a blank sphere');
  assert.ok(model.parts.backpack.children.length >= 5, 'backpack has separate shaped details');

  model.group.traverse(object => {
    if (!object.isMesh) return;
    assert.ok(object.geometry.getAttribute('normal'), 'every character mesh has normals');
  });
});
