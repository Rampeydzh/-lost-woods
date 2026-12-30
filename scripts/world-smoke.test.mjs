import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createForestWorld, terrainHeight } from '../src/world.js';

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
  assert.ok(world.mist?.points?.isPoints, 'ground mist is a single soft-particle layer');
  world.mist.update(.34, { x: 0, z: 0 }, 2, .72, .15);
  assert.equal(world.mist.material.uniforms.uDensity.value, .72, 'mist density follows the weather state');
  assert.ok(world.floorDetails.counts.ferns >= 500, 'dense instanced fern understory is created');
  assert.ok(world.floorDetails.counts.fallenLogs >= 90, 'fallen timber adds readable forest structure');
  assert.ok(world.floorDetails.counts.mushrooms >= 300, 'mushroom groups add small-scale ground detail');
  assert.ok(world.streamChunks.some(({ mesh }) => mesh.name.startsWith('understory-ferns-sector-')), 'understory is split into streamable sectors');
  assert.ok(world.streamChunks.some(({ mesh }) => mesh.name.startsWith('understory-bioluminescent-mushrooms-sector-')), 'glowing mushrooms are split into streamable sectors');
  assert.ok(world.count >= 1100, `forest tree count is expanded (got ${world.count})`);
  assert.ok(world.pineLayerCount >= 3000, `conifer crowns use layered 3D boughs (got ${world.pineLayerCount})`);
  assert.ok(world.trunkGeometry?.isBufferGeometry, 'tree trunks use custom organic geometry');
  assert.ok(world.trunkGeometryVertexCount >= 300, 'trunk has a dense tapered ring mesh');
  assert.ok(world.coniferGeometryVertexCount > 500, 'conifer whorls contain detailed branch and needle geometry');

  const trunkPositions = world.trunkGeometry.attributes.position;
  const trunkNormals = world.trunkGeometry.attributes.normal;
  const radialSegments = 24;
  const rowSize = radialSegments + 1;
  let outwardNormals = 0;
  let testedNormals = 0;
  for (let row = 1; row < 14; row++) {
    for (let side = 0; side < radialSegments; side++) {
      const index = row * rowSize + side;
      const radialDot =
        trunkPositions.getX(index) * trunkNormals.getX(index) +
        trunkPositions.getZ(index) * trunkNormals.getZ(index);
      if (radialDot > 0) outwardNormals++;
      testedNormals++;
    }
  }
  assert.ok(
    outwardNormals / testedNormals > .95,
    'organic trunk normals point outward around the bark surface'
  );
  assert.equal(world.ancientTrees.length, 3, 'three huge ancient-tree landmarks are visible in the forest');
  assert.ok(world.ancientTrees[0].children.length >= 30, 'the nearest landmark has a large trunk, roots, branches and glowing growths');
  assert.ok(terrainHeight(0, -139) > terrainHeight(0, -80) + 5, 'northern ridge creates a distant elevated skyline');
});
