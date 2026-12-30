import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';

// Shape generation uses local seeds, independent of the world placement RNG.
// Three.js itself uses Math.random for BufferGeometry UUIDs, not vertex data.
// Foliage uses folded leaf/needle surfaces, not solid proxy volumes. Render with
// DoubleSide and vertexColors; the neutral tints multiply the instance colour.
const TAU = Math.PI * 2;
const v = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function builder() {
  const positions = [], colors = [], uvs = [], indices = [];
  return {
    vertex(p, color, u = 0, t = 0) {
      const index = positions.length / 3;
      positions.push(p.x, p.y, p.z);
      colors.push(...color);
      uvs.push(u, t);
      return index;
    },
    tri(a, b, c) { indices.push(a, b, c); },
    finish(name, detail = {}) {
      const g = new BufferGeometry();
      g.name = name;
      g.setAttribute('position', new Float32BufferAttribute(positions, 3));
      g.setAttribute('color', new Float32BufferAttribute(colors, 3));
      g.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
      g.setIndex(indices);
      g.computeVertexNormals();
      g.computeBoundingBox();
      g.computeBoundingSphere();
      g.userData = { procedural: true, ...detail };
      return g;
    },
  };
}
function frame(direction) {
  const d = direction.clone().normalize();
  const side = new Vector3().crossVectors(Math.abs(d.y) < .92 ? v(0, 1, 0) : v(1, 0, 0), d).normalize();
  return [side, new Vector3().crossVectors(d, side).normalize()];
}
// A tapered polygonal twig following a bent centreline. Shared ring vertices
// produce smooth longitudinal normals, with a UV seam for future bark maps.
function twig(b, points, radius, color, sides = 4) {
  const rings = [];
  for (let j = 0; j < points.length; j++) {
    const d = points[Math.min(j + 1, points.length - 1)].clone().sub(points[Math.max(j - 1, 0)]);
    const [side, up] = frame(d);
    const r = radius * (1 - .88 * j / (points.length - 1));
    const ring = [];
    for (let k = 0; k <= sides; k++) {
      const a = k / sides * TAU;
      ring.push(b.vertex(points[j].clone().addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r), color, k / sides, j / (points.length - 1)));
    }
    rings.push(ring);
  }
  for (let j = 1; j < rings.length; j++) {
    for (let k = 0; k < sides; k++) {
      b.tri(rings[j - 1][k], rings[j - 1][k + 1], rings[j][k]);
      b.tri(rings[j - 1][k + 1], rings[j][k + 1], rings[j][k]);
    }
  }
}
// Eight triangles per leaf: two intermediate cross-sections share a curved,
// raised midrib. The left/right edges droop and the tip curls independently.
function leaf(b, base, direction, length, width, roll, tint) {
  const d = direction.clone().normalize();
  const [s, n] = frame(d);
  const side = s.clone().multiplyScalar(Math.cos(roll)).addScaledVector(n, Math.sin(roll));
  const normal = new Vector3().crossVectors(d, side).normalize();
  const root = b.vertex(base, tint.map(c => c * .84), .5, 0);
  const rows = [];
  for (const t of [.32, .68]) {
    const center = base.clone().addScaledVector(d, length * t).addScaledVector(normal, length * .17 * Math.sin(Math.PI * t));
    const spread = width * Math.sin(Math.PI * t);
    const left = center.clone().addScaledVector(side, -spread).addScaledVector(normal, -length * .085);
    const right = center.clone().addScaledVector(side, spread).addScaledVector(normal, -length * .07);
    rows.push([b.vertex(left, tint, 0, t), b.vertex(center, tint.map(c => Math.min(1, c * 1.035)), .5, t), b.vertex(right, tint, 1, t)]);
  }
  const tip = b.vertex(base.clone().addScaledVector(d, length).addScaledVector(normal, -length * .09), tint, .5, 1);
  b.tri(root, rows[0][0], rows[0][1]); b.tri(root, rows[0][1], rows[0][2]);
  for (let k = 0; k < 2; k++) {
    b.tri(rows[0][k], rows[1][k], rows[1][k + 1]);
    b.tri(rows[0][k], rows[1][k + 1], rows[0][k + 1]);
  }
  b.tri(rows[1][0], tip, rows[1][1]); b.tri(rows[1][1], tip, rows[1][2]);
}
function organicCrown(shrub, detail = 1) {
  const random = seeded(shrub ? 617 : 1539), b = builder();
  const count = Math.max(3, Math.round((shrub ? 7 : 15) * detail));
  twig(b, [v(0, -.65, 0), v(.025, -.2, -.02), v(-.02, .38, .03), v(.015, .68, 0)], .035, [.58, .52, .39]);
  for (let i = 0; i < count; i++) {
    // Phyllotaxis avoids rings or stacked spherical masses.
    const a = i * 2.399963 + random() * .4;
    const level = i / (count - 1);
    const reach = .62 + .23 * Math.sin(level * Math.PI);
    const start = v(.02 * Math.sin(i), -.49 + level * .9, 0);
    const end = v(Math.cos(a) * reach, -.34 + level * .98, Math.sin(a) * reach);
    const mid = start.clone().lerp(end, .52).add(v(0, -.05, 0));
    twig(b, [start, mid, end], .021, [.65, .58, .44]);
    for (let j = 0; j < 5; j++) {
      const t = .29 + j * .155;
      const root = start.clone().lerp(end, t);
      root.y -= .05 * Math.sin(t * Math.PI);
      const sign = j % 2 ? 1 : -1;
      const lateral = v(Math.cos(a + sign * .86), .20 + random() * .2, Math.sin(a + sign * .86)).normalize();
      const tip = root.clone().addScaledVector(lateral, .14 + random() * .07);
      twig(b, [root, tip], .0075, [.69, .63, .47], 3);
      for (let k = 0; k < 2; k++) {
        const dir = lateral.clone().add(v((random() - .5) * .7, (random() - .5) * .9, (random() - .5) * .7)).normalize();
        const tint = .83 + random() * .15;
        leaf(b, root.clone().lerp(tip, .52 + .39 * k), dir, .17 + random() * .08, .044 + random() * .022, random() * TAU, [tint * .96, tint, tint * .89]);
      }
    }
  }
  const g = b.finish(shrub ? 'organic-shrub-leaves' : 'organic-broadleaf-crown', { leafCount: count * 10, doubleSided: true });
  // A single uniform normalization preserves the organic proportions. Crown
  // AABB midpoint is at the origin; horizontal radius is approximately one.
  const center = g.boundingBox.getCenter(v());
  g.translate(-center.x, -center.y, -center.z);
  const size = g.boundingBox.getSize(v());
  const scale = 2 / Math.max(size.x, size.z);
  g.scale(scale, scale * (shrub ? .78 : 1), scale);
  g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
}
export function createBroadleafGeometry(detail = 1) { return organicCrown(false, detail); }
export function createShrubGeometry(detail = 1) { return organicCrown(true, detail); }

export function createConiferGeometry(detail = 1) {
  const b = builder(), random = seeded(7191);
  twig(b, [v(0, -.98, 0), v(.015, -.25, -.01), v(-.015, .48, .01), v(0, .99, 0)], .026, [.59, .52, .39]);
  for (let tier = 0; tier < 5; tier++) {
    const y = -.78 + tier * .34;
    const reach = .91 - tier * .147;
    const arms = detail < 1 ? 4 : 7;
    for (let arm = 0; arm < arms; arm++) {
      const a = arm / arms * TAU + tier * 1.37 + (random() - .5) * .17;
      const start = v(0, y + .10, 0);
      const end = v(Math.cos(a) * reach, y - .08 + random() * .05, Math.sin(a) * reach);
      const mid = start.clone().lerp(end, .56).add(v(0, -.085, 0));
      twig(b, [start, mid, end], .015 - tier * .0016, [.63, .57, .43]);
      for (let j = 0; j < 7; j += detail < 1 ? 2 : 1) {
        const t = .25 + j * .105;
        const root = start.clone().lerp(end, t).add(v(0, -.06 * Math.sin(t * Math.PI), 0));
        // Three narrow, bent needles fan out in 3D at each attachment.
        for (let k = 0; k < 3; k++) {
          const angle = a + (k - 1) * .85;
          const d = v(Math.cos(angle), .32 + random() * .45, Math.sin(angle)).normalize();
          const length = (.15 + random() * .065) * (1 - tier * .065);
          const [side, up] = frame(d);
          const center = root.clone().addScaledVector(d, length * .48).addScaledVector(up, length * .10);
          const shade = .77 + random() * .2;
          const tint = [shade * .90, shade, shade * .93];
          const base = b.vertex(root, tint, .5, 0);
          const left = b.vertex(center.clone().addScaledVector(side, length * .105), tint, 0, .48);
          const right = b.vertex(center.clone().addScaledVector(side, -length * .105), tint, 1, .48);
          const tip = b.vertex(root.clone().addScaledVector(d, length), tint, .5, 1);
          b.tri(base, left, right); b.tri(left, tip, right);
        }
      }
    }
  }
  return b.finish('radiating-conifer-needle-boughs', { needleCount: 735, boughCount: 35, doubleSided: true });
}

export function createTrunkGeometry() {
  const b = builder(), rings = [], sides = 24, segments = 14;
  for (let j = 0; j <= segments; j++) {
    const t = j / segments, y = (t - .5) * 6.1;
    const cx = .055 * Math.sin(t * 5.7), cz = .038 * Math.sin(t * 8.1);
    const ring = [];
    for (let k = 0; k <= sides; k++) {
      const a = k / sides * TAU;
      const root = .12 * Math.pow(1 - t, 9) * Math.pow(.5 + .5 * Math.cos(a * 5 + .4), 3);
      const radius = (.38 - .21 * t) * (1 + .065 * Math.cos(a * 8 + t * .7) + .027 * Math.sin(a * 13 - t)) + root;
      const shade = .82 + .13 * (.5 + .5 * Math.cos(a * 8 + t * .7));
      ring.push(b.vertex(v(cx + Math.cos(a) * radius, y, cz + Math.sin(a) * radius), [shade, shade * .98, shade * .94], k / sides, t));
    }
    rings.push(ring);
  }
  for (let j = 1; j <= segments; j++) {
    for (let k = 0; k < sides; k++) {
      b.tri(rings[j - 1][k], rings[j][k], rings[j - 1][k + 1]);
      b.tri(rings[j - 1][k + 1], rings[j][k], rings[j][k + 1]);
    }
  }
  for (const j of [0, segments]) {
    const t = j / segments;
    const center = b.vertex(v(.055 * Math.sin(t * 5.7), (t - .5) * 6.1, .038 * Math.sin(t * 8.1)), [.86, .83, .77], .5, .5);
    for (let k = 0; k < sides; k++) {
      if (j === 0) b.tri(center, rings[j][k], rings[j][k + 1]);
      else b.tri(center, rings[j][k + 1], rings[j][k]);
    }
  }
  return b.finish('fluted-crooked-root-flared-trunk', { height: 6.1 });
}

export function createGrassGeometry() {
  const b = builder(), random = seeded(219), blades = 14;
  for (let i = 0; i < blades; i++) {
    const a = i * 2.399963, radius = .025 + random() * .09;
    const origin = v(Math.cos(a) * radius, 0, Math.sin(a) * radius);
    const height = i === 0 ? .42 : .25 + random() * .17;
    const bend = .06 + random() * .10, width = .008 + random() * .009;
    const side = v(-Math.sin(a + .2), 0, Math.cos(a + .2));
    const rows = [];
    for (const t of [0, .36, .72]) {
      const center = origin.clone().add(v(Math.cos(a) * bend * t * t, height * t, Math.sin(a) * bend * t * t));
      const tint = [.64 + t * .27, .72 + t * .25, .55 + t * .23];
      rows.push([b.vertex(center.clone().addScaledVector(side, -width * (1 - t * .8)), tint, 0, t), b.vertex(center.clone().addScaledVector(side, width * (1 - t * .8)), tint, 1, t)]);
    }
    for (let j = 1; j < rows.length; j++) {
      b.tri(rows[j - 1][0], rows[j][0], rows[j - 1][1]);
      b.tri(rows[j - 1][1], rows[j][0], rows[j][1]);
    }
    const tip = b.vertex(origin.clone().add(v(Math.cos(a) * bend, height, Math.sin(a) * bend)), [.91, .97, .78], .5, 1);
    b.tri(rows[2][0], tip, rows[2][1]);
  }
  return b.finish('curved-individual-grass-blades', { bladeCount: blades, doubleSided: true });
}
