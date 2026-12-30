import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createForestAnimals } from '../src/creatures.js';

function boundingSize(root) {
  root.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3());
}

test('deer and wolf expose the parts the animation loop drives', () => {
  const { deer, wolf } = createForestAnimals(null, null);
  for (const [label, animal] of [['deer', deer], ['wolf', wolf]]) {
    assert.equal(animal.legs.upper.length, 4, `${label} upper legs`);
    assert.equal(animal.legs.lower.length, 4, `${label} lower legs`);
    assert.ok(animal.head, `${label} head`);
    assert.ok(animal.tail, `${label} tail`);
    assert.equal(animal.ears.length, 2, `${label} ears`);
    assert.ok(animal.jaw, `${label} jaw`);
    let meshCount = 0;
    animal.root.traverse(o => { if (o.isMesh) meshCount++; });
    assert.ok(meshCount > 30, `${label} body is built from many lofted parts (got ${meshCount} meshes)`);
  }
  assert.ok(deer.neck, 'deer neck');
  assert.ok(wolf.teeth.length >= 8, `wolf teeth modelled, got ${wolf.teeth.length}`);
});

test('animal bodies are volumetric: longer than wide, believable heights', () => {
  const { deer, wolf } = createForestAnimals(null, null);
  const deerSize = boundingSize(deer.root);
  assert.ok(deerSize.z > deerSize.x * 1.6, `deer body should extend along Z not X (x=${deerSize.x.toFixed(2)} z=${deerSize.z.toFixed(2)})`);
  assert.ok(deerSize.y > 2.2 && deerSize.y < 3.4, `deer incl. antlers height sane, got ${deerSize.y.toFixed(2)}`);
  assert.ok(deerSize.x < 1.6, `deer antler spread sane, got ${deerSize.x.toFixed(2)}`);

  const wolfSize = boundingSize(wolf.root);
  assert.ok(wolfSize.z > wolfSize.x * 1.6, `wolf body should extend along Z not X (x=${wolfSize.x.toFixed(2)} z=${wolfSize.z.toFixed(2)})`);
  assert.ok(wolfSize.y > 1.2 && wolfSize.y < 2.0, `wolf height sane, got ${wolfSize.y.toFixed(2)}`);
});

test('deer hooves and wolf paws reach the ground plane of the rig', () => {
  const { deer, wolf } = createForestAnimals(null, null);
  const deerBox = new THREE.Box3().setFromObject(deer.root);
  const wolfBox = new THREE.Box3().setFromObject(wolf.root);
  assert.ok(Math.abs(deerBox.min.y) < .12, `deer hooves near y=0, got ${deerBox.min.y.toFixed(3)}`);
  assert.ok(wolfBox.min.y > -.12 && wolfBox.min.y < .12, `wolf paws near y=0, got ${wolfBox.min.y.toFixed(3)}`);
});

test('fox is a sculpted animal model with four articulated legs and a bushy tail', () => {
  const { fox } = createForestAnimals(null, null);
  assert.ok(fox && fox.root?.isGroup, 'fox root exists');
  assert.equal(fox.ears.length, 2, 'fox has two pointed ears');
  assert.equal(fox.legs.upper.length, 4, 'fox has four articulated upper legs');
  assert.equal(fox.legs.lower.length, 4, 'fox has four articulated lower legs');
  assert.ok(fox.head && fox.tail, 'fox has a separate animated head and tail');
  assert.equal(fox.root.userData.head, fox.head, 'animation data exposes the head pivot');
  assert.equal(fox.root.userData.tail, fox.tail, 'animation data exposes the tail pivot');
  let meshCount = 0;
  fox.root.traverse(o => { if (o.isMesh) meshCount++; });
  assert.ok(meshCount > 35, `fox is built from detailed 3D surfaces (got ${meshCount} meshes)`);
  const size = boundingSize(fox.root);
  assert.ok(size.z > 1.0, `fox body and brush tail have length, got ${size.z.toFixed(2)}`);
  assert.ok(size.y > .75 && size.y < 1.25, `fox has believable height, got ${size.y.toFixed(2)}`);
  const bounds = new THREE.Box3().setFromObject(fox.root);
  assert.ok(bounds.min.y > -.12 && bounds.min.y < .12, `fox paws stay near ground, got ${bounds.min.y.toFixed(3)}`);
});
