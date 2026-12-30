import * as THREE from 'three';

// ---------------------------------------------------------------------------
// Forest animals — sculpted procedural deer & wolf.
//
// Every body part is a continuous lofted mesh swept along a spine curve
// with elliptical cross-sections (never a pile of spheres/boxes): the torso
// is one loft from tail to chest, the neck flows into the head, the skull
// flows into the muzzle, and each leg segment is a tapered tube along its
// joint chain with muscle bulges. Coat colour (dark saddle / pale belly /
// white tail underside) is baked into vertex colours, and 2–3 offset
// "fur shell" layers with a strand alpha-map give a fluffy silhouette.
//
// Rig returned to the game loop:
//   { root, legs:{upper,lower}, head, tail, neck, ears, jaw, teeth }
// Legs order: [leftFront, leftBack, rightFront, rightBack].
// Forward is -Z. The neck is a pivot group at the chest containing the
// neck loft and the head group, so grazing is one smooth rotation.
// ---------------------------------------------------------------------------

const catmull = (a, b, c, d, t) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp01 = v => Math.max(0, Math.min(1, v));

// Sweep elliptical rings along a Catmull-Rom spine. `radii` holds one
// [rx, ry] pair per control point and is interpolated smoothly between
// them, so muscle bulges and tapers are part of the surface itself.
function loftAlongCurve(points, radii, material, opts = {}) {
  const { segments = 44, radialSegs = 22, colorFn = null, uvV = 3 } = opts;
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), false, 'catmullrom', .5);
  const centers = curve.getSpacedPoints(segments);
  const radAt = t => {
    const f = t * (radii.length - 1), j = Math.min(radii.length - 2, Math.floor(f)), u = f - j;
    const g = k => radii[Math.max(0, Math.min(radii.length - 1, k))];
    const a = g(j - 1), b = g(j), c = g(j + 1), d = g(j + 2);
    return [Math.max(.004, catmull(a[0], b[0], c[0], d[0], u)), Math.max(.004, catmull(a[1], b[1], c[1], d[1], u))];
  };
  const positions = [], uvs = [], indices = [], colors = [];
  const up = new THREE.Vector3(0, 1, 0);
  let normal = null;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments, center = centers[i];
    const prev = centers[Math.max(0, i - 1)], next = centers[Math.min(segments, i + 1)];
    const tangent = next.clone().sub(prev).normalize();
    if (!normal) normal = Math.abs(tangent.y) < .9 ? new THREE.Vector3().crossVectors(up, tangent) : new THREE.Vector3(1, 0, 0);
    normal = normal.clone().projectOnPlane(tangent).normalize();
    const binormal = new THREE.Vector3().crossVectors(tangent, normal).normalize();
    const [rx, ry] = radAt(t);
    for (let k = 0; k < radialSegs; k++) {
      const a = k / radialSegs * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      const v = center.clone().addScaledVector(normal, ca * rx).addScaledVector(binormal, sa * ry);
      positions.push(v.x, v.y, v.z);
      uvs.push(k / radialSegs, t * uvV);
      if (colorFn) colors.push(...colorFn(a, t, v));
      if (i < segments) {
        const n = i * radialSegs + k, nt = i * radialSegs + (k + 1) % radialSegs;
        indices.push(n, nt, n + radialSegs, nt, nt + radialSegs, n + radialSegs);
      }
    }
  }
  const cap = (center, dirVec, ringStart, flip, t) => {
    const c = center.clone().addScaledVector(dirVec, .03);
    const ci = positions.length / 3;
    positions.push(c.x, c.y, c.z); uvs.push(.5, t * uvV);
    if (colorFn) colors.push(...colorFn(0, t, c));
    for (let k = 0; k < radialSegs; k++) {
      const nt = (k + 1) % radialSegs;
      if (flip) indices.push(ci, ringStart + nt, ringStart + k);
      else indices.push(ci, ringStart + k, ringStart + nt);
    }
  };
  cap(centers[0], centers[0].clone().sub(centers[1]).normalize(), 0, true, 0);
  cap(centers[segments], centers[segments].clone().sub(centers[segments - 1]).normalize(), segments * radialSegs, false, 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  if (colorFn) g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, material);
  mesh.castShadow = false; mesh.receiveShadow = false;
  return mesh;
}

// --- fur shells -------------------------------------------------------------
let furAlphaTexture = null;
function getFurAlphaTexture() {
  if (furAlphaTexture) return furAlphaTexture;
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 13000; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, len = 8 + Math.random() * 16;
    ctx.strokeStyle = `rgba(255,255,255,${.35 + Math.random() * .65})`;
    ctx.lineWidth = 1 + Math.random() * 1.2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (Math.random() - .5) * 3, y + len); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 3);
  furAlphaTexture = tex;
  return tex;
}

function addFurShells(parent, mesh, layers, thickness, rootColor, tipColor) {
  const alpha = getFurAlphaTexture();
  if (!alpha || layers <= 0) return;
  // One fine shell keeps the coat silhouette without stacking transparent draw calls.
  const shellCount = 1;
  for (let i = 1; i <= shellCount; i++) {
    const geo = mesh.geometry.clone();
    const pos = geo.attributes.position, nor = geo.attributes.normal, d = thickness * i / layers;
    for (let v = 0; v < pos.count; v++) pos.setXYZ(v, pos.getX(v) + nor.getX(v) * d, pos.getY(v) + nor.getY(v) * d, pos.getZ(v) + nor.getZ(v) * d);
    pos.needsUpdate = true;
    geo.computeBoundingSphere();
    const col = rootColor.clone().lerp(tipColor, (i / layers) * .65).multiplyScalar(.8 + .2 * i / layers);
    const shell = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: col, alphaMap: alpha, alphaTest: .34, roughness: 1 }));
    shell.castShadow = false; shell.receiveShadow = false;
    parent.add(shell);
  }
}

// --- materials ---------------------------------------------------------------
function makeFurTexture(base, dark, light) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = base; ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 12 + Math.random() * 60;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, Math.random() > .5 ? dark : light);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  }
  for (let i = 0; i < 12000; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, len = 5 + Math.random() * 14;
    ctx.strokeStyle = Math.random() > .5 ? dark : light;
    ctx.globalAlpha = .05 + Math.random() * .12;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (Math.random() - .5) * 3, y + len); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

function furMaterial(texture, color, sheenColor, roughness = .95, vertexColors = false) {
  return new THREE.MeshStandardMaterial({
    color, map: texture || null,
    normalMap: texture?.userData?.normalMap || null,
    normalScale: new THREE.Vector2(.4, .4),
    roughness: Math.max(.85, roughness),
    vertexColors,
  });
}

const sphereGeo = new THREE.SphereGeometry(1, 16, 12);
function ball(parent, material, pos, scale, rotation = [0, 0, 0]) {
  const m = new THREE.Mesh(sphereGeo, material);
  m.position.set(...pos);
  m.scale.set(...scale);
  m.rotation.set(...rotation);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}

// Eyes are the one place a sphere is anatomically right: eyeball + iris +
// pupil + catchlight, capped by a partial-sphere eyelid.
function eyeAssembly(parent, side, x, y, z, mats) {
  ball(parent, mats.socket, [x, y, z], [.06, .066, .048]);
  const eyeball = ball(parent, mats.eyeball, [x + side * .005, y, z - .022], [.042, .047, .04]);
  eyeball.scale.set(.042, .047, .04);
  ball(parent, mats.iris, [x + side * .01, y, z - .05], [.03, .034, .018]);
  ball(parent, mats.pupil, [x + side * .012, y, z - .063], [.014, .019, .01]);
  ball(parent, mats.glint, [x + side * .017, y + .02, z - .07], [.008, .009, .006]);
  const lid = new THREE.Mesh(new THREE.SphereGeometry(.053, 12, 8, 0, Math.PI * 2, 0, Math.PI * .45), mats.lid);
  lid.position.set(x, y + .014, z - .024);
  lid.rotation.x = -.95;
  lid.scale.set(1.05, .85, .92);
  lid.castShadow = true; lid.receiveShadow = true;
  parent.add(lid);
}

function whiskers(parent, side, ox, oy, oz, opacity = .38) {
  const pts = [];
  for (let i = 0; i < 4; i++) pts.push(ox, oy, oz, side * (.24 + (i % 2) * .06), oy + (i - 1.5) * .024 - .012, oz - .12 - (i % 2) * .05);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xd8d2c0, transparent: true, opacity }));
  parent.add(lines);
  return lines;
}

function tooth(parent, material, x, y, z, len, r, down = true) {
  const s = down ? -1 : 1;
  const m = loftAlongCurve([[0, 0, 0], [0, s * len * .55, .004], [0, s * len, .013]], [[r, r], [r * .62, r * .62], [.0015, .0015]], material, { segments: 8, radialSegs: 10, uvV: .4 });
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

function mouthLine(parent, material, halfWidth, y, zFront, zSide) {
  const m = loftAlongCurve([[-halfWidth, y + .022, zSide], [-halfWidth * .45, y, zFront], [0, y - .006, zFront - .015], [halfWidth * .45, y, zFront], [halfWidth, y + .022, zSide]],
    [[.007, .007], [.009, .009], [.009, .009], [.009, .009], [.007, .007]], material, { segments: 20, radialSegs: 8, uvV: .5 });
  parent.add(m);
  return m;
}

// Legs: two articulated lofted tubes per leg. Front knees fold backwards,
// hind hocks point backwards — the lower-pivot offsets preserve that even
// though the game drives rotation.x around zero each frame.
function buildLegs(parent, fur, lowerMat, endMat, opts) {
  const upper = [], lower = [];
  for (const x of [-opts.width, opts.width]) for (const z of [opts.frontZ, opts.backZ]) {
    const hind = z === opts.backZ;
    const top = hind ? opts.hindRadius : opts.frontRadius;
    const leg = new THREE.Group();
    leg.position.set(x, opts.hipY, z);
    parent.add(leg);
    const upperPts = hind
      ? [[0, .20, .10], [0, -.02, .155], [0, -opts.kneeDrop * .55, .13], [0, -opts.kneeDrop, .065]]
      : [[0, .20, .01], [0, -.06, 0], [0, -opts.kneeDrop * .6, -.005], [0, -opts.kneeDrop, -.01]];
    const upperRad = (hind
      ? [[top * 1.35, top * 1.65], [top * 1.15, top * 1.9], [top * .9, top * 1.2], [top * .68, top * .72]]
      : [[top * 1.45, top * 1.5], [top * 1.15, top * 1.25], [top * .85, top * .92], [top * .65, top * .68]]);
    leg.add(loftAlongCurve(upperPts, upperRad, fur, { segments: 34, radialSegs: 24, uvV: 1.2 }));

    const lowerPivot = new THREE.Group();
    lowerPivot.position.set(0, -opts.kneeDrop, hind ? .065 : -.01);
    leg.add(lowerPivot);
    const lowPts = hind
      ? [[0, .07, -.02], [0, -opts.lowerDrop * .5, -.045], [0, -opts.lowerDrop + .06, -.03], [0, -opts.lowerDrop, -.04]]
      : [[0, .07, 0], [0, -opts.lowerDrop * .5, -.01], [0, -opts.lowerDrop + .06, -.015], [0, -opts.lowerDrop, -.035]];
    const lowRad = [[top * .66, top * .7], [top * .44, top * .46], [top * .5, top * .5], [top * .4, top * .42]];
    lowerPivot.add(loftAlongCurve(lowPts, lowRad, lowerMat, { segments: 30, radialSegs: 22, uvV: 1 }));

    if (opts.type === 'hoof') {
      for (const toe of [-1, 1]) {
        lowerPivot.add(loftAlongCurve(
          [[toe * .034, -opts.lowerDrop + .03, -.03], [toe * .036, -opts.lowerDrop - .02, -.075], [toe * .034, -opts.lowerDrop - .05, -.095]],
          [[.037, .05], [.04, .05], [.03, .026]], endMat, { segments: 10, radialSegs: 12, uvV: .6 }));
      }
      lowerPivot.add(loftAlongCurve([[0, -opts.lowerDrop + .12, .045], [0, -opts.lowerDrop + .09, .078]], [[.016, .016], [.006, .006]], endMat, { segments: 6, radialSegs: 8, uvV: .3 }));
    } else {
      lowerPivot.add(loftAlongCurve([[0, -opts.lowerDrop + .05, .03], [0, -opts.lowerDrop, -.05], [0, -opts.lowerDrop - .005, -.135]],
        [[.06, .052], [.07, .046], [.052, .034]], fur, { segments: 12, radialSegs: 16, uvV: .8 }));
      for (let ti = -1; ti <= 1; ti++) {
        lowerPivot.add(loftAlongCurve([[ti * .046, -opts.lowerDrop + .01, -.11], [ti * .048, -opts.lowerDrop - .012, -.165]],
          [[.027, .024], [.02, .017]], fur, { segments: 6, radialSegs: 10, uvV: .4 }));
        lowerPivot.add(loftAlongCurve([[ti * .046, -opts.lowerDrop - .01, -.16], [ti * .046, -opts.lowerDrop - .028, -.205]],
          [[.010, .010], [.002, .002]], endMat, { segments: 6, radialSegs: 8, uvV: .3 }));
      }
    }
    upper.push(leg);
    lower.push(lowerPivot);
  }
  return { upper, lower };
}

function createDeer(texture) {
  const root = new THREE.Group(); root.name = 'deer';
  const furTex = texture || makeFurTexture('#7d6240', 'rgba(46,34,20,.35)', 'rgba(214,192,150,.30)');
  const fur = furMaterial(furTex, 0xd8c6a4, 0x9a825e);
  const furVC = furMaterial(furTex, 0xd8c6a4, 0x9a825e, .95, true);
  const cream = furMaterial(furTex, 0xeee3c8, 0xd9c9a4, 1);
  const legDark = furMaterial(furTex, 0x77644c, 0x5f4c36, 1);
  const socket = new THREE.MeshStandardMaterial({ color: 0x46331f, roughness: .95 });
  const antlerMat = new THREE.MeshStandardMaterial({ color: 0xa8906c, map: furTex, bumpMap: furTex, bumpScale: .02, roughness: .9 });
  const hoofMat = new THREE.MeshPhysicalMaterial({ color: 0x2e2a24, roughness: .42, clearcoat: .5, clearcoatRoughness: .5 });
  const noseMat = new THREE.MeshPhysicalMaterial({ color: 0x201913, roughness: .25, clearcoat: .9, clearcoatRoughness: .32 });
  const mouthMat = new THREE.MeshStandardMaterial({ color: 0x33261a, roughness: .8 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x14100c, roughness: .35 });
  const innerEarMat = new THREE.MeshStandardMaterial({ color: 0xb59a80, roughness: .9 });
  const eyeMats = {
    socket, lid: fur,
    eyeball: new THREE.MeshPhysicalMaterial({ color: 0x2a1a0c, roughness: .07, clearcoat: 1, clearcoatRoughness: .08 }),
    iris: new THREE.MeshPhysicalMaterial({ color: 0x7a5226, roughness: .16, clearcoat: 1 }),
    pupil: darkMat,
    glint: new THREE.MeshBasicMaterial({ color: 0xf2f0e2 }),
  };
  const coat = (a) => {
    const s = Math.sin(a);
    return s > 0 ? mix3([1, 1, 1], [.78, .70, .60], Math.pow(s, 1.5) * .85) : mix3([1, 1, 1], [1.12, 1.08, .98], Math.pow(-s, 1.2) * .8);
  };

  const body = loftAlongCurve(
    [[0, 1.24, 1.06], [0, 1.18, .78], [0, 1.12, .38], [0, 1.10, -.05], [0, 1.12, -.55], [0, 1.15, -.85], [0, 1.22, -1.08], [0, 1.18, -1.18]],
    [[.035, .045], [.38, .38], [.50, .45], [.52, .46], [.48, .45], [.39, .39], [.23, .26], [.09, .11]],
    furVC, { segments: 56, radialSegs: 24, colorFn: coat });
  root.add(body);
  // Brisket/chest and withers lofts fused over the barrel give the torso obvious depth from front and side.
  root.add(loftAlongCurve([[0, .98, -.92], [0, .84, -1.06], [0, .80, -.90]], [[.27, .25], [.23, .21], [.17, .15]], furVC, { segments: 24, radialSegs: 24, colorFn: coat }));
  root.add(loftAlongCurve([[0, 1.40, -.58], [0, 1.50, -.34], [0, 1.42, -.08]], [[.20, .10], [.25, .13], [.19, .10]], furVC, { segments: 24, radialSegs: 20, colorFn: coat }));
  addFurShells(root, body, 4, .05, new THREE.Color(0x8a7154), new THREE.Color(0xd8c6a4));

  const neck = new THREE.Group();
  neck.position.set(0, 1.04, -.68);
  root.add(neck);
  const neckMesh = loftAlongCurve(
    [[0, -.10, .06], [0, .16, -.08], [0, .42, -.20], [0, .66, -.30]],
    [[.285, .305], [.23, .26], [.185, .21], [.15, .17]], furVC, { segments: 26, radialSegs: 18, colorFn: coat });
  neck.add(neckMesh);
  addFurShells(neck, neckMesh, 2, .03, new THREE.Color(0x8a7154), new THREE.Color(0xd8c6a4));

  const head = new THREE.Group();
  head.position.set(0, .72, -.34);
  neck.add(head);
  const skull = loftAlongCurve(
    [[0, .06, .26], [0, .05, .05], [0, .07, -.14], [0, -.02, -.32], [0, -.045, -.50]],
    [[.10, .12], [.185, .20], [.155, .16], [.115, .115], [.075, .07]], fur, { segments: 32, radialSegs: 20 });
  head.add(skull);
  addFurShells(head, skull, 1, .016, new THREE.Color(0xa8906c), new THREE.Color(0xd8c6a4));
  head.add(loftAlongCurve([[0, -.03, -.47], [0, -.045, -.56], [0, -.05, -.62]], [[.07, .055], [.085, .06], [.05, .035]], noseMat, { segments: 12, radialSegs: 18, uvV: .6 }));
  mouthLine(head, mouthMat, .075, -.135, -.43, -.33);

  const jaw = new THREE.Group();
  jaw.position.set(0, -.09, .06);
  jaw.rotation.x = -.02;
  head.add(jaw);
  jaw.add(loftAlongCurve([[0, -.01, .08], [0, -.025, -.12], [0, -.04, -.32]], [[.065, .045], [.08, .05], [.055, .038]], cream, { segments: 18, radialSegs: 16, uvV: 1 }));

  const ears = [];
  for (const side of [-1, 1]) {
    ball(head, darkMat, [side * .04, -.045, -.60], [.024, .017, .014], [0, -side * .4, 0]);
    eyeAssembly(head, side, side * .175, .065, -.135, eyeMats);
    whiskers(head, side, side * .07, -.09, -.46, .25);

    const ear = new THREE.Group();
    ear.position.set(side * .19, .17, .04);
    const baseZ = -side * .42;
    ear.rotation.set(-.12, 0, baseZ);
    ear.userData = { side, baseZ };
    head.add(ear);
    ear.add(loftAlongCurve([[0, 0, 0], [side * .02, .09, .005], [side * .035, .17, .01], [side * .045, .24, .015]],
      [[.058, .02], [.066, .022], [.045, .016], [.012, .007]], fur, { segments: 18, radialSegs: 14, uvV: .8 }));
    ear.add(loftAlongCurve([[0, .015, -.016], [side * .015, .08, -.022], [side * .025, .15, -.018]],
      [[.034, .01], [.036, .011], [.014, .006]], innerEarMat, { segments: 12, radialSegs: 12, uvV: .6 }));
    ears.push(ear);

    const beam = [[side * .10, .16, .04], [side * .15, .38, .07], [side * .22, .58, .10], [side * .24, .80, .16], [side * .20, 1.0, .24]];
    head.add(loftAlongCurve(beam, [[.042, .042], [.038, .038], [.032, .032], [.026, .026], [.015, .015]], antlerMat, { segments: 36, radialSegs: 12, uvV: 1.5 }));
    head.add(loftAlongCurve([[side * .16, .42, .05], [side * .20, .52, -.10], [side * .22, .66, -.14]], [[.026, .026], [.018, .018], [.007, .007]], antlerMat, { segments: 18, radialSegs: 10, uvV: 1 }));
    head.add(loftAlongCurve([[side * .22, .58, .10], [side * .30, .74, .08], [side * .34, .92, .06]], [[.024, .024], [.016, .016], [.006, .006]], antlerMat, { segments: 18, radialSegs: 10, uvV: 1 }));
    head.add(loftAlongCurve([[side * .24, .80, .16], [side * .38, .92, .20], [side * .46, 1.08, .24]], [[.022, .022], [.014, .014], [.006, .006]], antlerMat, { segments: 18, radialSegs: 10, uvV: 1 }));
    head.add(loftAlongCurve([[side * .20, 1.0, .24], [side * .14, 1.18, .30]], [[.018, .018], [.005, .005]], antlerMat, { segments: 12, radialSegs: 10, uvV: .8 }));
    head.add(loftAlongCurve([[side * .20, 1.0, .24], [side * .29, 1.16, .34]], [[.018, .018], [.005, .005]], antlerMat, { segments: 12, radialSegs: 10, uvV: .8 }));
  }

  const tail = new THREE.Group();
  tail.position.set(0, 1.26, .98);
  tail.rotation.x = .3;
  root.add(tail);
  const tailMesh = loftAlongCurve([[0, .02, -.02], [0, -.08, .06], [0, -.18, .12], [0, -.25, .18]],
    [[.07, .09], [.095, .115], [.08, .095], [.045, .05]], furVC,
    { segments: 24, radialSegs: 18, colorFn: a => { const s = Math.sin(a); return mix3([.55, .48, .40], [1.15, 1.12, 1.05], clamp01((-s + .25) / .7)); } });
  tail.add(tailMesh);
  addFurShells(tail, tailMesh, 2, .025, new THREE.Color(0x77644c), new THREE.Color(0xe6dcc2));

  const legs = buildLegs(root, fur, legDark, hoofMat, {
    width: .30, hipY: .88, frontZ: -.62, backZ: .62,
    frontRadius: .105, hindRadius: .145, kneeDrop: .40, lowerDrop: .40, type: 'hoof',
  });
  return { root, legs, head, tail, neck, ears, jaw, teeth: [] };
}

function createWolf(texture) {
  const root = new THREE.Group(); root.name = 'wolf';
  const furTex = texture || makeFurTexture('#4a4f4a', 'rgba(18,20,18,.4)', 'rgba(196,198,182,.3)');
  const fur = furMaterial(furTex, 0xc4c7bc, 0x8b8d80);
  const furVC = furMaterial(furTex, 0xc4c7bc, 0x8b8d80, .95, true);
  const cream = furMaterial(furTex, 0xe0dbc6, 0xcabfa2, 1);
  const socket = new THREE.MeshStandardMaterial({ color: 0x2e322e, roughness: .95 });
  const noseMat = new THREE.MeshPhysicalMaterial({ color: 0x14161a, roughness: .22, clearcoat: .9, clearcoatRoughness: .3 });
  const mouthMat = new THREE.MeshStandardMaterial({ color: 0x1e201e, roughness: .75 });
  const teethMat = new THREE.MeshStandardMaterial({ color: 0xe9e2cb, roughness: .32 });
  const tongueMat = new THREE.MeshStandardMaterial({ color: 0xa86a62, roughness: .5 });
  const innerEarMat = new THREE.MeshStandardMaterial({ color: 0x8d7466, roughness: .9 });
  const clawMat = new THREE.MeshStandardMaterial({ color: 0x2a2723, roughness: .4 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0c0d0c, roughness: .3 });
  const eyeMats = {
    socket, lid: fur,
    eyeball: new THREE.MeshPhysicalMaterial({ color: 0x3a2a12, roughness: .07, clearcoat: 1, clearcoatRoughness: .08 }),
    iris: new THREE.MeshPhysicalMaterial({ color: 0xb07f36, roughness: .15, clearcoat: 1 }),
    pupil: darkMat,
    glint: new THREE.MeshBasicMaterial({ color: 0xf2f0e2 }),
  };
  const coat = (a) => {
    const s = Math.sin(a);
    if (s > 0) {
      const spine = Math.exp(-Math.pow((a - Math.PI / 2) / .6, 2));
      return mix3(mix3([1, 1, 1], [.86, .86, .82], Math.pow(s, 1.4) * .6), [.5, .52, .48], spine * .85);
    }
    return mix3([1, 1, 1], [1.08, 1.05, .96], Math.pow(-s, 1.2) * .8);
  };

  const body = loftAlongCurve(
    [[0, 1.0, 1.02], [0, .96, .80], [0, .92, .40], [0, .90, -.10], [0, .91, -.55], [0, .94, -.85], [0, .92, -1.02]],
    [[.035, .05], [.28, .30], [.345, .33], [.365, .345], [.325, .325], [.24, .26], [.08, .10]],
    furVC, { segments: 80, radialSegs: 36, colorFn: coat });
  root.add(body);
  addFurShells(root, body, 3, .045, new THREE.Color(0x5c6058), new THREE.Color(0xb9bcb0));

  const neck = new THREE.Group();
  neck.position.set(0, .90, -.60);
  root.add(neck);
  const neckMesh = loftAlongCurve(
    [[0, -.08, .05], [0, .14, -.08], [0, .32, -.20], [0, .46, -.30]],
    [[.26, .27], [.235, .24], [.19, .20], [.155, .165]], furVC, { segments: 36, radialSegs: 26, colorFn: coat });
  neck.add(neckMesh);
  addFurShells(neck, neckMesh, 3, .05, new THREE.Color(0x5c6058), new THREE.Color(0xb9bcb0));

  const head = new THREE.Group();
  head.position.set(0, .34, -.38);
  neck.add(head);
  const skull = loftAlongCurve(
    [[0, .05, .25], [0, .04, .04], [0, .06, -.14], [0, -.03, -.32], [0, -.04, -.52]],
    [[.11, .12], [.20, .195], [.165, .155], [.12, .105], [.07, .062]], fur, { segments: 34, radialSegs: 20 });
  head.add(skull);
  addFurShells(head, skull, 2, .024, new THREE.Color(0x6a6e64), new THREE.Color(0xc4c7bc));
  head.add(loftAlongCurve([[0, -.02, -.49], [0, -.035, -.58], [0, -.04, -.64]], [[.075, .058], [.09, .065], [.052, .038]], noseMat, { segments: 12, radialSegs: 18, uvV: .6 }));
  mouthLine(head, mouthMat, .095, -.13, -.45, -.34);

  const teeth = [];
  for (const side of [-1, 1]) {
    ball(head, darkMat, [side * .045, -.035, -.62], [.026, .019, .015], [0, -side * .4, 0]);
    eyeAssembly(head, side, side * .18, .06, -.15, eyeMats);
    whiskers(head, side, side * .07, -.07, -.50, .4);
    teeth.push(tooth(head, teethMat, side * .082, -.17, -.44, .078, .017));
    teeth.push(tooth(head, teethMat, side * .10, -.155, -.30, .046, .013));
  }
  for (const tx of [-.045, -.015, .015, .045]) teeth.push(tooth(head, teethMat, tx, -.15, -.52, .03, .008));

  const jaw = new THREE.Group();
  jaw.position.set(0, -.10, .05);
  jaw.rotation.x = -.04;
  head.add(jaw);
  jaw.add(loftAlongCurve([[0, -.01, .08], [0, -.03, -.14], [0, -.045, -.34]], [[.07, .045], [.10, .052], [.065, .04]], cream, { segments: 20, radialSegs: 16, uvV: 1 }));
  jaw.add(loftAlongCurve([[0, .005, .0], [0, .01, -.18], [0, -.002, -.36]], [[.052, .015], [.064, .019], [.038, .011]], tongueMat, { segments: 16, radialSegs: 14, uvV: .8 }));
  for (const side of [-1, 1]) teeth.push(tooth(jaw, teethMat, side * .07, .005, -.40, .055, .013, false));
  for (const tx of [-.03, 0, .03]) teeth.push(tooth(jaw, teethMat, tx, .008, -.46, .024, .007, false));

  const ears = [];
  for (const side of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(side * .165, .19, .03);
    const baseZ = -side * .14;
    ear.rotation.set(-.08, 0, baseZ);
    ear.userData = { side, baseZ };
    head.add(ear);
    ear.add(loftAlongCurve([[0, 0, 0], [0, .12, 0], [0, .24, -.01], [0, .30, -.02]],
      [[.105, .035], [.09, .03], [.045, .016], [.008, .006]], fur, { segments: 20, radialSegs: 16, uvV: .8 }));
    ear.add(loftAlongCurve([[0, .02, -.028], [0, .11, -.034], [0, .19, -.028]],
      [[.055, .012], [.05, .011], [.016, .005]], innerEarMat, { segments: 12, radialSegs: 12, uvV: .6 }));
    ears.push(ear);
  }

  const tail = new THREE.Group();
  tail.position.set(0, .99, .90);
  tail.rotation.x = .15;
  root.add(tail);
  const tailMesh = loftAlongCurve([[0, .02, -.03], [0, -.12, .10], [0, -.28, .24], [0, -.40, .38]],
    [[.075, .085], [.125, .14], [.14, .155], [.06, .07]], furVC,
    { segments: 28, radialSegs: 20, colorFn: (a, t) => mix3([1, 1, 1], [.58, .58, .55], clamp01((t - .55) / .45)) });
  tail.add(tailMesh);
  addFurShells(tail, tailMesh, 3, .05, new THREE.Color(0x6a6e64), new THREE.Color(0xb9bcb0));

  const legs = buildLegs(root, fur, fur, clawMat, {
    width: .265, hipY: .72, frontZ: -.58, backZ: .56,
    frontRadius: .105, hindRadius: .13, kneeDrop: .34, lowerDrop: .33, type: 'paw',
  });
  return { root, legs, head, tail, neck, ears, jaw, teeth };
}


function createFox(texture) {
  const root = new THREE.Group(); root.name = 'fox';
  const tex = texture || makeFurTexture('#b86632', 'rgba(66,30,14,.32)', 'rgba(242,180,112,.28)');
  const orange = furMaterial(tex, 0xc87339, 0xa45a2e, .96);
  const orangeVC = furMaterial(tex, 0xc87339, 0xa45a2e, .96, true);
  const cream = furMaterial(tex, 0xe6d7bc, 0xd1bea0, 1);
  const darkFur = furMaterial(tex, 0x302b27, 0x28231e, 1);
  const nose = new THREE.MeshPhysicalMaterial({ color: 0x211c19, roughness: .22, clearcoat: .9 });
  const mouth = new THREE.MeshStandardMaterial({ color: 0x30251d, roughness: .82 });
  const innerEar = new THREE.MeshStandardMaterial({ color: 0x9b655b, roughness: .92 });
  const eyes = {
    socket: new THREE.MeshStandardMaterial({ color: 0x3d2b20, roughness: .9 }), lid: orange,
    eyeball: new THREE.MeshPhysicalMaterial({ color: 0x392316, roughness: .08, clearcoat: 1 }),
    iris: new THREE.MeshPhysicalMaterial({ color: 0xc18a37, roughness: .16, clearcoat: 1 }),
    pupil: new THREE.MeshStandardMaterial({ color: 0x100d0b, roughness: .25 }),
    glint: new THREE.MeshBasicMaterial({ color: 0xf7f0df }),
  };
  const coat = a => Math.sin(a) > 0
    ? mix3([1, 1, 1], [.84, .76, .68], Math.pow(Math.sin(a), 1.6) * .48)
    : mix3([1, 1, 1], [1.10, 1.04, .94], Math.pow(-Math.sin(a), 1.25) * .34);

  const body = loftAlongCurve(
    [[0,.70,.70],[0,.68,.48],[0,.67,.18],[0,.68,-.12],[0,.73,-.39],[0,.79,-.54]],
    [[.025,.03],[.15,.16],[.225,.22],[.22,.21],[.16,.17],[.065,.08]],
    orangeVC, { segments: 58, radialSegs: 28, colorFn: coat, uvV: 2.2 });
  root.add(body);
  addFurShells(root, body, 3, .027, new THREE.Color(0xa95c2d), new THREE.Color(0xe9a56b));
  root.add(loftAlongCurve(
    [[0,.53,.36],[0,.49,.10],[0,.50,-.16],[0,.62,-.40]],
    [[.045,.045],[.12,.075],[.14,.10],[.08,.06]], cream, { segments: 32, radialSegs: 20, uvV: 1.3 }));
  root.add(loftAlongCurve(
    [[0,.58,-.38],[0,.70,-.52],[0,.88,-.61],[0,1.00,-.64]],
    [[.16,.16],[.17,.17],[.13,.14],[.08,.09]], orange, { segments: 34, radialSegs: 22, uvV: 1.2 }));
  root.add(loftAlongCurve(
    [[0,.57,-.47],[0,.69,-.55],[0,.84,-.63]],
    [[.105,.07],[.105,.075],[.065,.05]], cream, { segments: 20, radialSegs: 18, uvV: .8 }));

  const neck = new THREE.Group(); neck.position.set(0,.83,-.46); root.add(neck);
  neck.add(loftAlongCurve(
    [[0,-.06,.02],[0,.10,-.08],[0,.26,-.18],[0,.38,-.24]],
    [[.15,.15],[.135,.14],[.105,.11],[.08,.08]], orange, { segments: 28, radialSegs: 20, uvV: 1.1 }));
  neck.add(loftAlongCurve(
    [[0,-.035,-.045],[0,.09,-.14],[0,.25,-.22]],
    [[.095,.055],[.085,.052],[.045,.035]], cream, { segments: 18, radialSegs: 16, uvV: .7 }));

  const head = new THREE.Group(); head.position.set(0,.37,-.22); neck.add(head);
  const skull = loftAlongCurve(
    [[0,.06,.20],[0,.055,.04],[0,.015,-.10],[0,-.025,-.24],[0,-.055,-.34]],
    [[.065,.075],[.145,.145],[.125,.115],[.085,.075],[.035,.035]],
    orange, { segments: 36, radialSegs: 22, uvV: 1.4 });
  head.add(skull);
  addFurShells(head, skull, 2, .018, new THREE.Color(0xa75b2e), new THREE.Color(0xe3a36d));
  head.add(loftAlongCurve(
    [[0,-.045,-.22],[0,-.075,-.34],[0,-.085,-.45]],
    [[.072,.055],[.052,.043],[.018,.02]], cream, { segments: 18, radialSegs: 18, uvV: .65 }));
  head.add(loftAlongCurve([[0,-.09,-.43],[0,-.082,-.48]], [[.026,.023],[.018,.018]], nose, { segments: 8, radialSegs: 14, uvV: .3 }));
  mouthLine(head, mouth, .052, -.13, -.36, -.29);
  const jaw = new THREE.Group(); jaw.position.set(0,-.11,-.02); head.add(jaw);
  jaw.add(loftAlongCurve([[0,-.005,.02],[0,-.022,-.14],[0,-.035,-.30]],
    [[.05,.035],[.06,.038],[.025,.025]], cream, { segments: 16, radialSegs: 14, uvV: .65 }));

  const ears = [];
  for (const side of [-1,1]) {
    eyeAssembly(head, side, side*.108, .055, -.105, eyes);
    whiskers(head, side, side*.055, -.11, -.34, .22);
    const ear = new THREE.Group(); ear.position.set(side*.115,.12,.09); ear.rotation.z=-side*.10; head.add(ear);
    ear.add(loftAlongCurve([[0,0,0],[side*.01,.09,.005],[side*.025,.19,.01],[side*.045,.29,.01]],
      [[.055,.035],[.05,.03],[.028,.018],[.002,.003]], orange, { segments: 22, radialSegs: 14, uvV: .9 }));
    ear.add(loftAlongCurve([[0,.025,-.025],[side*.012,.10,-.02],[side*.03,.22,-.006]],
      [[.027,.012],[.025,.01],[.004,.004]], innerEar, { segments: 14, radialSegs: 12, uvV: .6 }));
    ears.push(ear);
  }

  const tail = new THREE.Group(); tail.position.set(0,.72,.54); tail.rotation.x=.10; root.add(tail);
  const tailMesh = loftAlongCurve(
    [[0,0,0],[0,.025,.18],[0,.045,.38],[0,.055,.58],[0,.045,.70]],
    [[.09,.095],[.17,.18],[.205,.20],[.15,.15],[.045,.05]],
    orangeVC, { segments: 34, radialSegs: 22, colorFn: a => mix3([1,1,1],[.78,.70,.62],Math.pow(Math.max(0,Math.sin(a)),1.5)*.22), uvV: 2.2 });
  tail.add(tailMesh);
  addFurShells(tail, tailMesh, 3, .045, new THREE.Color(0xa95c2d), new THREE.Color(0xe9a56b));
  tail.add(loftAlongCurve([[0,.045,.57],[0,.045,.64],[0,.04,.72]],
    [[.12,.12],[.08,.09],[.012,.015]], cream, { segments: 14, radialSegs: 18, uvV: .6 }));

  const legs = buildLegs(root, orange, darkFur, darkFur, {
    width: .19, hipY: .55, frontZ: -.36, backZ: .40,
    frontRadius: .073, hindRadius: .09, kneeDrop: .23, lowerDrop: .24, type: 'paw',
  });
  // Keep the fox at believable wildlife scale beside the taller deer and wolf.
  root.scale.set(.92, .62, .92);
  root.userData = { head, tail, legs: legs.upper, phase: Math.random() * Math.PI * 2 };
  return { root, head, neck, tail, ears, jaw, legs, teeth: [] };
}

export function createForestAnimals(deerTexture, wolfTexture, foxTexture) {
  const deer = createDeer(deerTexture), wolf = createWolf(wolfTexture), fox = createFox(foxTexture);
  // Wildlife skips the costly dynamic shadow pass while retaining frustum culling.
  for (const creature of [deer, wolf, fox]) {
    creature.root.traverse((object) => {
      if (!object.isMesh) return;
      object.castShadow = false;
      object.receiveShadow = false;
      object.frustumCulled = true;
    });
    creature.root.visible = false;
  }
  return { deer, wolf, fox };
}
