import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createForestWorld } from '../src/world.js';

function makeCanvasContext() {
  const noop = () => {};
  const gradient = { addColorStop: noop };
  return {
    fillStyle: '', strokeStyle: '', lineWidth: 1,
    fillRect: noop, clearRect: noop, beginPath: noop,
    ellipse: noop, arc: noop, fill: noop, stroke: noop,
    moveTo: noop, lineTo: noop,
    createRadialGradient: () => gradient,
    createLinearGradient: () => gradient,
  };
}

test('forest world builds the ranger cabin and all base landmarks without missing helpers', () => {
  const context = makeCanvasContext();
  globalThis.document = {
    createElement(tag) {
      assert.equal(tag, 'canvas');
      return { width: 0, height: 0, getContext: () => context };
    },
  };

  const scene = new THREE.Scene();
  const world = createForestWorld(scene);

  assert.ok(world.cabin?.group?.isGroup, 'ranger cabin group is created');
  assert.equal(world.cabin.group.name, 'ranger-cabin');
  const cabinMeshes = world.cabin.group.children.filter(child => child.isMesh);
  assert.ok(cabinMeshes.length >= 20, `cabin walls, roof and trims exist (got ${cabinMeshes.length})`);
  assert.ok(scene.children.includes(world.cabin.group), 'cabin is attached to the world scene');
  assert.ok(world.interactables.length >= 50, 'signals, crates and resources are present');
  assert.ok(world.rain && typeof world.rain.update === 'function', 'rain system is initialized');
});
