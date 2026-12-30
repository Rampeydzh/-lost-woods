import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import {
  createBroadleafGeometry, createConiferGeometry, createShrubGeometry,
  createTrunkGeometry, createGrassGeometry,
} from '../src/vegetation-geometry.js';

const cases = [
  ['broadleaf', createBroadleafGeometry, 2300, 1914],
  ['conifer', createConiferGeometry, 2300, 2054],
  ['shrub', createShrubGeometry, 1000, 906],
  ['trunk', createTrunkGeometry, 1000, 720],
  ['grass', createGrassGeometry, 150, 70],
];
for (const [name, create, budget, triangleCount] of cases) {
  test(`${name}: indexed geometry has complete finite attributes and a bounded triangle budget`, () => {
    const g = create();
    assert.ok(g.isBufferGeometry);
    const p = g.getAttribute('position');
    assert.ok(p.count > 0);
    for (const [attribute, size] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]]) {
      const a = g.getAttribute(attribute);
      assert.equal(a.itemSize, size, `${attribute} item size`);
      assert.equal(a.count, p.count, `${attribute} covers every vertex`);
      assert.ok([...a.array].every(Number.isFinite), `${attribute} is finite`);
    }
    assert.equal(g.index.count / 3, triangleCount);
    assert.ok(triangleCount < budget, `${triangleCount} < ${budget}`);
    assert.ok([...g.index.array].every(i => Number.isInteger(i) && i >= 0 && i < p.count));
    const n = g.getAttribute('normal');
    for (let i = 0; i < n.count; i++) {
      assert.ok(Math.abs(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) - 1) < 1e-5, `normal ${i} has unit length`);
    }
    assert.ok([...g.getAttribute('color').array].every(c => c > 0 && c <= 1));
    const uv = g.getAttribute('uv');
    assert.ok([...uv.array].every(c => c >= 0 && c <= 1));
    assert.ok(g.boundingBox && g.boundingSphere);
    assert.ok(Number.isFinite(g.boundingSphere.radius) && g.boundingSphere.radius > 0);
    for (let i = 0; i < p.count; i++) {
      const point = new Vector3().fromBufferAttribute(p, i);
      assert.ok(g.boundingBox.containsPoint(point));
      assert.ok(point.distanceTo(g.boundingSphere.center) <= g.boundingSphere.radius + 1e-6);
    }
    g.dispose();
  });
  test(`${name}: no degenerate triangles`, () => {
    const g = create(), p = g.getAttribute('position'), indices = g.index.array;
    const a = new Vector3(), b = new Vector3(), c = new Vector3();
    for (let i = 0; i < indices.length; i += 3) {
      a.fromBufferAttribute(p, indices[i]);
      b.fromBufferAttribute(p, indices[i + 1]);
      c.fromBufferAttribute(p, indices[i + 2]);
      const doubleAreaSq = b.sub(a).cross(c.sub(a)).lengthSq();
      assert.ok(doubleAreaSq > 1e-16, `triangle ${i / 3} area squared ${doubleAreaSq}`);
    }
    g.dispose();
  });
  test(`${name}: deterministic, fresh CPU-only geometry independent of global randomness`, () => {
    const oldRandom = Math.random;
    let a, b;
    try {
      // BufferGeometry UUIDs use Math.random internally; vertex data must not.
      Math.random = () => .1;
      a = create();
      Math.random = () => .9;
      b = create();
    } finally { Math.random = oldRandom; }
    assert.notEqual(a, b);
    for (const attr of ['position', 'normal', 'color', 'uv']) {
      assert.deepEqual(a.attributes[attr].array, b.attributes[attr].array);
      assert.notEqual(a.attributes[attr].array, b.attributes[attr].array);
    }
    assert.deepEqual(a.index.array, b.index.array);
    assert.deepEqual(a.boundingBox, b.boundingBox);
    assert.deepEqual(a.boundingSphere, b.boundingSphere);
    a.attributes.position.array[0] += 1;
    assert.notEqual(a.attributes.position.array[0], b.attributes.position.array[0]);
    a.dispose(); b.dispose();
  });
}

test('broadleaf and shrub have centered, roughly unit-radius branching crowns', () => {
  for (const create of [createBroadleafGeometry, createShrubGeometry]) {
    const g = create(), size = g.boundingBox.getSize(new Vector3());
    assert.ok(g.boundingBox.getCenter(new Vector3()).length() < 1e-6);
    assert.ok(Math.abs(Math.max(size.x, size.z) - 2) < 1e-6);
    assert.ok(size.y > 1 && size.y < 1.8);
    assert.equal(g.userData.doubleSided, true);
    assert.equal(g.userData.leafCount, create === createBroadleafGeometry ? 150 : 70);
    // Curved midribs and leaves are truly distributed in all three axes.
    assert.ok(size.z > 1.6);
    g.dispose();
  }
});

test('conifer keeps the two-unit, centered silhouette with separated radiating boughs', () => {
  const g = createConiferGeometry(), box = g.boundingBox;
  assert.ok(box.min.y > -1.01 && box.min.y < -.95);
  assert.ok(box.max.y < 1.01 && box.max.y > .95);
  assert.ok(Math.abs(box.getCenter(new Vector3()).y) < .02);
  assert.ok(box.getSize(new Vector3()).x > 1.7 && box.getSize(new Vector3()).x < 2.1);
  assert.ok(box.getSize(new Vector3()).z > 1.7 && box.getSize(new Vector3()).z < 2.1);
  assert.equal(g.userData.boughCount, 35);
  assert.equal(g.userData.needleCount, 735);
  g.dispose();
});

test('trunk preserves original height, crooked centerline, flutes and wider roots', () => {
  const g = createTrunkGeometry(), p = g.attributes.position;
  assert.ok(Math.abs(g.boundingBox.max.y - 3.05) < 1e-6);
  assert.ok(Math.abs(g.boundingBox.min.y + 3.05) < 1e-6);
  const bottom = [], top = [];
  for (let i = 0; i < 24; i++) {
    bottom.push(Math.hypot(p.getX(i), p.getZ(i)));
    const j = 14 * 25 + i;
    const cx = .055 * Math.sin(5.7), cz = .038 * Math.sin(8.1);
    top.push(Math.hypot(p.getX(j) - cx, p.getZ(j) - cz));
  }
  assert.ok(Math.max(...bottom) > .49 && Math.max(...bottom) < .55, 'root flare');
  assert.ok(Math.min(...top) > .14 && Math.max(...top) < .20, 'original top radius near .17');
  assert.ok(Math.max(...bottom) - Math.min(...bottom) > .08, 'non-circular buttresses');
  assert.ok(Math.abs(p.getX(7 * 25) - p.getX(0)) > .04, 'centerline is not a straight cylinder');
  g.dispose();
});

test('grass has grounded, individually curved blades at the original scale', () => {
  const g = createGrassGeometry(), p = g.attributes.position;
  assert.equal(g.boundingBox.min.y, 0);
  assert.ok(Math.abs(g.boundingBox.max.y - .42) < 1e-6);
  assert.equal(g.userData.bladeCount, 14);
  const size = g.boundingBox.getSize(new Vector3());
  assert.ok(size.x > .25 && size.x < .5 && size.z > .25 && size.z < .5);
  // First blade tip has a lateral displacement, not a straight billboard.
  const baseX = (p.getX(0) + p.getX(1)) / 2;
  const baseZ = (p.getZ(0) + p.getZ(1)) / 2;
  assert.ok(Math.hypot(p.getX(6) - baseX, p.getZ(6) - baseZ) > .05);
  g.dispose();
});
