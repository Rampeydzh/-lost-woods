import * as THREE from 'three';

// ---------------------------------------------------------------------------
// Forest animals — detailed procedural deer & wolf.
//
// Bodies are lofted along the Z axis (head toward -Z) from a Catmull-Rom
// profile: [z, centerY, xOffset, widthRadius, heightRadius]. Muscles, a
// separate jaw, ears, eyes with iris/pupil/highlights, cloven hooves or
// clawed paws, teeth (wolf) and layered fur tufts are modelled separately
// so the silhouettes read at close range instead of looking like blobs.
// ---------------------------------------------------------------------------

function loftBody(profile, material, rings = 72, radial = 36) {
  const positions = [], uvs = [], indices = [];
  const cat = (a, b, c, d, t) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
  for (let i = 0; i < rings; i++) {
    const t = i / (rings - 1) * (profile.length - 1), j = Math.min(profile.length - 2, Math.floor(t)), u = t - j;
    const p0 = profile[Math.max(0, j - 1)], p1 = profile[j], p2 = profile[j + 1], p3 = profile[Math.min(profile.length - 1, j + 2)];
    const v = p1.map((_, k) => cat(p0[k], p1[k], p2[k], p3[k], u));
    for (let k = 0; k < radial; k++) {
      const a = k / radial * Math.PI * 2;
      // Ring plane is X/Y, the body extends along Z (v[0]).
      positions.push(v[2] + Math.cos(a) * Math.max(.008, v[3]), v[1] + Math.sin(a) * Math.max(.008, v[4]), v[0]);
      uvs.push(k / radial, i / (rings - 1) * 3);
      if (i < rings - 1) { const n = i * radial + k, next = i * radial + (k + 1) % radial; indices.push(n, next, n + radial, next, next + radial, n + radial); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, material);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}

function ellipsoid(parent, geometry, material, pos, scale, rotation = [0, 0, 0]) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(...pos);
  m.scale.set(...scale);
  m.rotation.set(...rotation);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}

function capsule(parent, material, radius, length, pos, rotation = [0, 0, 0], scale = [1, 1, 1]) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 6, 14), material);
  m.position.set(...pos);
  m.rotation.set(...rotation);
  m.scale.set(...scale);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}

function cone(parent, material, radius, height, pos, rotation = [0, 0, 0], scale = [1, 1, 1]) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 10), material);
  m.position.set(...pos);
  m.rotation.set(...rotation);
  m.scale.set(...scale);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}

function taperedBranch(parent, points, radius, material) {
  const v = points.map(p => new THREE.Vector3(...p));
  for (let i = 0; i < v.length - 1; i++) {
    const dir = v[i + 1].clone().sub(v[i]), len = dir.length();
    const r0 = radius * (1 - i / v.length * .62), r1 = radius * (1 - (i + 1) / v.length * .62);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 9, 1), material);
    mesh.position.copy(v[i]).add(v[i + 1]).multiplyScalar(.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    mesh.castShadow = true; mesh.receiveShadow = true;
    parent.add(mesh);
    if (i > 0) ellipsoid(parent, new THREE.SphereGeometry(r0 * .92, 9, 7), material, v[i].toArray(), [r0 * .92, r0 * .92, r0 * .92]);
  }
  const tip = v[v.length - 1];
  ellipsoid(parent, new THREE.SphereGeometry(radius * .3, 8, 6), material, tip.toArray(), [radius * .3, radius * .3, radius * .3]);
}

// Legs are built in the order [leftFront, leftBack, rightFront, rightBack].
// `upper` pivots sit at the hip/shoulder, `lower` pivots at the knee (front)
// or hock (hind). Hind lower pivots are offset backwards so the hock angle
// reads correctly even though the game animates rotation.x around zero.
function buildLegs(parent, sphere, fur, dark, endMat, opts) {
  const upper = [], lower = [];
  const width = opts.width, hipY = opts.hipY, kneeDrop = opts.kneeDrop, lowerDrop = opts.lowerDrop;
  for (const x of [-width, width]) for (const z of [opts.frontZ, opts.backZ]) {
    const hind = z === opts.backZ;
    const top = hind ? opts.hindRadius : opts.frontRadius;
    const leg = new THREE.Group();
    leg.position.set(x, hipY, z);
    parent.add(leg);
    if (hind) {
      // Heavy thigh / hindquarter muscle sweeping down to the hock.
      ellipsoid(leg, sphere, fur, [Math.sign(x) * .015, -kneeDrop * .44, .085], [top * 1.12, kneeDrop * .62, top * 2.05], [.3, 0, 0]);
    } else {
      ellipsoid(leg, sphere, fur, [0, -kneeDrop * .34, .015], [top * 1.05, kneeDrop * .5, top * 1.75], [.12, 0, 0]);
    }
    capsule(leg, fur, top, Math.max(.08, kneeDrop - .18), [0, -kneeDrop * .48, hind ? .03 : 0], [hind ? .16 : 0, 0, 0]);
    ellipsoid(leg, sphere, fur, [0, -kneeDrop, 0], [top * .82, top * .82, top * .82]);

    const lowerPivot = new THREE.Group();
    lowerPivot.position.set(0, -kneeDrop, hind ? .065 : -.01);
    leg.add(lowerPivot);
    capsule(lowerPivot, dark, top * .52, Math.max(.06, lowerDrop * .5), [0, -lowerDrop * .46, hind ? -.035 : 0], [hind ? -.14 : 0, 0, 0]);
    ellipsoid(lowerPivot, sphere, dark, [0, -lowerDrop + .075, -.015], [top * .58, top * .58, top * .58]);

    if (opts.type === 'hoof') {
      // Pastern slopes forward into two separate hoof toes, plus dewclaws.
      capsule(lowerPivot, fur, top * .44, .05, [0, -lowerDrop + .045, -.035], [.5, 0, 0]);
      for (const toe of [-1, 1]) {
        const h = new THREE.Mesh(new THREE.CylinderGeometry(.034, .052, .135, 8), endMat);
        h.position.set(toe * .034, -lowerDrop, -.052);
        h.rotation.x = -.14;
        h.scale.set(1, 1, 1.45);
        h.castShadow = true; h.receiveShadow = true;
        lowerPivot.add(h);
      }
      cone(lowerPivot, endMat, .016, .055, [0, -lowerDrop + .1, .05], [2.5, 0, 0]);
    } else {
      // Paw: flattened foot, three toe bumps and small dark claws.
      ellipsoid(lowerPivot, sphere, fur, [0, -lowerDrop, -.035], [.078, .05, .115]);
      for (let ti = -1; ti <= 1; ti++) {
        ellipsoid(lowerPivot, sphere, fur, [ti * .046, -lowerDrop + .012, -.125], [.029, .026, .04]);
        cone(lowerPivot, endMat, .009, .038, [ti * .046, -lowerDrop - .008, -.165], [1.95, 0, 0]);
      }
    }
    upper.push(leg);
    lower.push(lowerPivot);
  }
  return { upper, lower };
}

function eyeAssembly(parent, sphere, side, x, y, z, mats) {
  ellipsoid(parent, sphere, mats.socket, [x, y, z], [.064, .07, .05]);
  ellipsoid(parent, sphere, mats.eyeball, [x + side * .004, y, z - .02], [.043, .048, .039]);
  ellipsoid(parent, sphere, mats.iris, [x + side * .01, y, z - .047], [.031, .035, .019]);
  ellipsoid(parent, sphere, mats.pupil, [x + side * .012, y, z - .06], [.015, .02, .01]);
  const glint = new THREE.MeshBasicMaterial({ color: 0xf2f0e2 });
  ellipsoid(parent, sphere, glint, [x + side * .016, y + .019, z - .068], [.009, .010, .007]);
  // Upper eyelid: a flattened fur crescent over the top of the eye.
  ellipsoid(parent, sphere, mats.lid, [x, y + .04, z - .028], [.052, .019, .042], [-.5, 0, side * .12]);
}

function whiskers(parent, side, ox, oy, oz, opacity = .38) {
  const pts = [];
  for (let i = 0; i < 4; i++) {
    pts.push(ox, oy, oz, side * (.24 + (i % 2) * .06), oy + (i - 1.5) * .024 - .012, oz - .12 - (i % 2) * .05);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xd8d2c0, transparent: true, opacity }));
  parent.add(lines);
  return lines;
}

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

function furMaterial(texture, color, sheenColor, roughness = .95) {
  return new THREE.MeshPhysicalMaterial({
    color, map: texture || null,
    normalMap: texture?.userData?.normalMap || null,
    normalScale: new THREE.Vector2(.5, .5),
    bumpMap: texture || null, bumpScale: .012,
    roughness, sheen: .65, sheenRoughness: .85, sheenColor: new THREE.Color(sheenColor),
  });
}

function createDeer(texture) {
  const root = new THREE.Group(); root.name = 'deer';
  const sphere = new THREE.SphereGeometry(1, 28, 20);
  const furTex = texture || makeFurTexture('#7d6240', 'rgba(46,34,20,.35)', 'rgba(214,192,150,.30)');
  const fur = furMaterial(furTex, 0xd8c6a4, 0x9a825e);
  const furDark = furMaterial(furTex, 0x8a7154, 0x6e583e);
  const cream = furMaterial(furTex, 0xeee3c8, 0xd9c9a4, 1);
  const legDark = furMaterial(furTex, 0x77644c, 0x5f4c36, 1);
  const socket = new THREE.MeshStandardMaterial({ color: 0x46331f, roughness: .95 });
  const antler = new THREE.MeshStandardMaterial({ color: 0xa8906c, map: furTex, bumpMap: furTex, bumpScale: .02, roughness: .9 });
  const hoof = new THREE.MeshPhysicalMaterial({ color: 0x2e2a24, roughness: .42, clearcoat: .5, clearcoatRoughness: .5 });
  const noseMat = new THREE.MeshPhysicalMaterial({ color: 0x201913, roughness: .25, clearcoat: .9, clearcoatRoughness: .32 });
  const mouthMat = new THREE.MeshStandardMaterial({ color: 0x33261a, roughness: .8 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0a0908, roughness: .3 });
  const innerEarMat = new THREE.MeshStandardMaterial({ color: 0xb59a80, roughness: .9 });
  const eyeMats = {
    socket, lid: furDark,
    eyeball: new THREE.MeshPhysicalMaterial({ color: 0x2a1a0c, roughness: .07, clearcoat: 1, clearcoatRoughness: .08 }),
    iris: new THREE.MeshPhysicalMaterial({ color: 0x7a5226, roughness: .16, clearcoat: 1 }),
    pupil: pupilMat,
  };

  root.add(loftBody([
    [-1.16, 1.16, 0, .015, .025], [-1.04, 1.15, 0, .23, .29], [-.80, 1.13, 0, .35, .38],
    [-.44, 1.11, 0, .43, .42], [-.04, 1.10, 0, .46, .43], [.36, 1.11, 0, .45, .42],
    [.66, 1.14, 0, .41, .40], [.88, 1.18, 0, .29, .31], [1.03, 1.22, 0, .09, .12],
  ], fur));
  // Muscle masses break up the lofted barrel: chest, shoulders, belly, thighs.
  ellipsoid(root, sphere, fur, [0, 1.02, -.82], [.30, .31, .30]);
  ellipsoid(root, sphere, cream, [0, .84, .02], [.29, .17, .60]);
  for (const side of [-1, 1]) {
    ellipsoid(root, sphere, fur, [side * .29, 1.04, -.60], [.15, .29, .33]);
    ellipsoid(root, sphere, fur, [side * .31, .96, .56], [.19, .35, .40], [.28, 0, 0]);
    ellipsoid(root, sphere, fur, [side * .22, 1.18, .62], [.20, .20, .34]);
  }
  const neck = capsule(root, fur, .185, .52, [0, 1.42, -.86], [-.52, 0, 0], [.92, 1, .92]);
  ellipsoid(root, sphere, cream, [0, 1.22, -.98], [.145, .27, .21], [-.5, 0, 0]);
  for (let i = 0; i < 5; i++) cone(root, furDark, .045, .2, [0, 1.24 + i * .1, -.68 - i * .065], [.6, 0, 0]);

  const head = new THREE.Group();
  head.position.set(0, 1.78, -1.04);
  root.add(head);
  ellipsoid(head, sphere, fur, [0, .03, .03], [.205, .215, .27]);
  ellipsoid(head, sphere, fur, [0, .10, -.10], [.165, .155, .17]);
  ellipsoid(head, sphere, cream, [0, -.115, -.25], [.10, .065, .21]);
  ellipsoid(head, sphere, fur, [0, -.02, -.28], [.12, .11, .25], [.05, 0, 0]);
  ellipsoid(head, sphere, noseMat, [0, -.04, -.50], [.092, .068, .075]);
  for (const side of [-1, 1]) {
    ellipsoid(head, sphere, fur, [side * .125, -.045, -.08], [.095, .125, .155]);
    ellipsoid(head, sphere, pupilMat, [side * .042, -.045, -.555], [.026, .019, .018], [0, -side * .4, 0]);
    eyeAssembly(head, sphere, side, side * .178, .065, -.135, eyeMats);
    whiskers(head, side, side * .07, -.09, -.46, .25);
  }
  const mouth = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .12, 6), mouthMat);
  mouth.position.set(0, -.145, -.40); mouth.rotation.z = Math.PI / 2; mouth.rotation.x = .15;
  head.add(mouth);
  ellipsoid(head, sphere, cream, [0, -.155, -.28], [.065, .045, .11]);

  const jaw = new THREE.Group();
  jaw.position.set(0, -.09, .07);
  jaw.rotation.x = -.02;
  head.add(jaw);
  ellipsoid(jaw, sphere, cream, [0, -.035, -.20], [.085, .05, .23]);

  const ears = [];
  for (const side of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(side * .19, .17, .04);
    const baseZ = -side * .5;
    ear.rotation.set(-.12, 0, baseZ);
    ear.userData = { side, baseZ };
    head.add(ear);
    ellipsoid(ear, sphere, fur, [side * .045, .125, 0], [.052, .155, .10], [0, 0, -side * .15]);
    ellipsoid(ear, sphere, innerEarMat, [side * .04, .115, -.045], [.036, .115, .07], [0, 0, -side * .15]);
    cone(ear, furDark, .02, .07, [side * .075, .26, -.01], [0, 0, -side * .4]);
    ears.push(ear);

    // Stag antlers: main beam sweeping up/back with brow, bez, trez and crown tines.
    taperedBranch(head, [[side * .10, .16, .04], [side * .15, .38, .07], [side * .22, .58, .10], [side * .24, .80, .16], [side * .20, 1.0, .24]], .042, antler);
    taperedBranch(head, [[side * .16, .42, .05], [side * .20, .52, -.10], [side * .22, .66, -.14]], .026, antler);
    taperedBranch(head, [[side * .22, .58, .10], [side * .30, .74, .08], [side * .34, .92, .06]], .024, antler);
    taperedBranch(head, [[side * .24, .80, .16], [side * .38, .92, .20], [side * .46, 1.08, .24]], .022, antler);
    taperedBranch(head, [[side * .20, 1.0, .24], [side * .14, 1.18, .30]], .02, antler);
    taperedBranch(head, [[side * .20, 1.0, .24], [side * .29, 1.16, .34]], .02, antler);
  }

  const tail = new THREE.Group();
  tail.position.set(0, 1.30, .94);
  tail.rotation.x = .3;
  root.add(tail);
  ellipsoid(tail, sphere, furDark, [0, -.04, .10], [.095, .15, .16], [-.3, 0, 0]);
  ellipsoid(tail, sphere, cream, [0, -.13, .12], [.088, .14, .15]);
  ellipsoid(tail, sphere, furDark, [0, -.16, .22], [.06, .09, .10]);

  const legs = buildLegs(root, sphere, fur, legDark, hoof, {
    width: .30, hipY: .88, frontZ: -.62, backZ: .62,
    frontRadius: .085, hindRadius: .12, kneeDrop: .40, lowerDrop: .40, type: 'hoof',
  });
  return { root, legs, head, tail, neck, ears, jaw, teeth: [] };
}

function createWolf(texture) {
  const root = new THREE.Group(); root.name = 'wolf';
  const sphere = new THREE.SphereGeometry(1, 28, 20);
  const furTex = texture || makeFurTexture('#4a4f4a', 'rgba(18,20,18,.4)', 'rgba(196,198,182,.3)');
  const fur = furMaterial(furTex, 0xc4c7bc, 0x8b8d80);
  const furDark = furMaterial(furTex, 0x555850, 0x3c3f3a);
  const cream = furMaterial(furTex, 0xe0dbc6, 0xcabfa2, 1);
  const socket = new THREE.MeshStandardMaterial({ color: 0x2e322e, roughness: .95 });
  const noseMat = new THREE.MeshPhysicalMaterial({ color: 0x14161a, roughness: .22, clearcoat: .9, clearcoatRoughness: .3 });
  const mouthMat = new THREE.MeshStandardMaterial({ color: 0x1e201e, roughness: .75 });
  const teethMat = new THREE.MeshStandardMaterial({ color: 0xe9e2cb, roughness: .32 });
  const tongueMat = new THREE.MeshStandardMaterial({ color: 0xa86a62, roughness: .5 });
  const innerEarMat = new THREE.MeshStandardMaterial({ color: 0x8d7466, roughness: .9 });
  const clawMat = new THREE.MeshStandardMaterial({ color: 0x2a2723, roughness: .4 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0a0908, roughness: .3 });
  const eyeMats = {
    socket, lid: furDark,
    eyeball: new THREE.MeshPhysicalMaterial({ color: 0x3a2a12, roughness: .07, clearcoat: 1, clearcoatRoughness: .08 }),
    iris: new THREE.MeshPhysicalMaterial({ color: 0xb07f36, roughness: .15, clearcoat: 1 }),
    pupil: pupilMat,
  };

  root.add(loftBody([
    [-1.04, .95, 0, .015, .025], [-.90, .94, 0, .24, .26], [-.56, .92, 0, .33, .32],
    [-.12, .90, 0, .365, .34], [.34, .91, 0, .35, .325], [.66, .95, 0, .305, .30],
    [.88, .98, 0, .19, .21], [1.00, 1.0, 0, .055, .075],
  ], fur));
  ellipsoid(root, sphere, fur, [0, .83, -.60], [.30, .31, .33]);
  // Dark saddle of guard hairs along the back.
  ellipsoid(root, sphere, furDark, [0, 1.13, .06], [.285, .13, .70], [.03, 0, 0]);
  ellipsoid(root, sphere, cream, [0, .68, -.02], [.26, .14, .56]);
  for (const side of [-1, 1]) {
    ellipsoid(root, sphere, fur, [side * .27, .87, -.52], [.145, .25, .31]);
    ellipsoid(root, sphere, fur, [side * .28, .83, .50], [.175, .29, .37], [.3, 0, 0]);
  }
  capsule(root, fur, .235, .42, [0, 1.04, -.72], [-.5, 0, 0]);
  ellipsoid(root, sphere, cream, [0, .88, -.86], [.18, .22, .20], [-.5, 0, 0]);
  // Ruff: a ring of guard-hair cones around the neck pointing out and back.
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * Math.PI * 2;
    const dir = new THREE.Vector3(Math.cos(a) * .75, Math.sin(a) * .75 - .3, .55).normalize();
    const tuft = cone(root, i % 3 ? fur : furDark, .055, .21, [dir.x * .25, 1.06 + dir.y * .25, -.80 + dir.z * .1]);
    tuft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  }
  // Spine guard hairs breaking the back silhouette.
  for (let i = 0; i < 13; i++) {
    const z = -.62 + i * .115;
    cone(root, i % 2 ? furDark : fur, .048, .19, [Math.sin(i * 2.3) * .035, 1.21 - Math.abs(z) * .03 - (z > .5 ? .05 : 0), z], [.55, 0, Math.sin(i * 1.7) * .15]);
  }

  const head = new THREE.Group();
  head.position.set(0, 1.24, -.98);
  root.add(head);
  ellipsoid(head, sphere, fur, [0, .03, .01], [.225, .21, .29]);
  ellipsoid(head, sphere, fur, [0, .09, -.12], [.18, .15, .16]);
  ellipsoid(head, sphere, furDark, [0, -.125, -.37], [.125, .045, .19]);
  ellipsoid(head, sphere, cream, [0, -.12, -.28], [.115, .06, .22]);
  ellipsoid(head, sphere, fur, [0, -.035, -.28], [.13, .11, .26], [.04, 0, 0]);
  ellipsoid(head, sphere, noseMat, [0, -.025, -.53], [.098, .072, .085]);
  const teeth = [];
  for (const side of [-1, 1]) {
    ellipsoid(head, sphere, fur, [side * .135, -.04, -.08], [.105, .135, .175]);
    ellipsoid(head, sphere, pupilMat, [side * .047, -.03, -.59], [.027, .02, .02], [0, -side * .4, 0]);
    eyeAssembly(head, sphere, side, side * .183, .06, -.15, eyeMats);
    whiskers(head, side, side * .07, -.07, -.50, .4);
    cone(head, fur, .05, .18, [side * .21, -.10, -.06], [.3, 0, -side * .7]);
    cone(head, furDark, .04, .15, [side * .20, -.16, .02], [.15, 0, -side * .85]);
    // Upper dentition: long canines, incisors at the front, cheek teeth behind.
    teeth.push(cone(head, teethMat, .017, .078, [side * .082, -.185, -.44], [Math.PI, 0, -side * .08]));
    teeth.push(cone(head, teethMat, .013, .046, [side * .10, -.16, -.30], [Math.PI, 0, 0]));
  }
  for (const tx of [-.045, -.015, .015, .045]) teeth.push(cone(head, teethMat, .008, .03, [tx, -.158, -.52], [Math.PI, 0, 0]));
  const mouth = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, .17, 6), mouthMat);
  mouth.position.set(0, -.135, -.42); mouth.rotation.z = Math.PI / 2;
  head.add(mouth);

  const jaw = new THREE.Group();
  jaw.position.set(0, -.10, .05);
  jaw.rotation.x = -.04;
  head.add(jaw);
  ellipsoid(jaw, sphere, cream, [0, -.045, -.22], [.11, .055, .25]);
  ellipsoid(jaw, sphere, tongueMat, [0, -.01, -.26], [.07, .022, .19], [.08, 0, 0]);
  for (const side of [-1, 1]) teeth.push(cone(jaw, teethMat, .013, .055, [side * .07, .005, -.40]));
  for (const tx of [-.03, 0, .03]) teeth.push(cone(jaw, teethMat, .007, .024, [tx, .008, -.46]));

  const ears = [];
  for (const side of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(side * .165, .19, .03);
    const baseZ = -side * .16;
    ear.rotation.set(-.08, 0, baseZ);
    ear.userData = { side, baseZ };
    head.add(ear);
    cone(ear, fur, .105, .30, [0, .14, 0], [0, 0, 0], [1, 1, .55]);
    cone(ear, innerEarMat, .06, .20, [0, .11, -.045], [0, 0, 0], [1, 1, .4]);
    ellipsoid(ear, sphere, furDark, [0, .29, 0], [.035, .04, .03]);
    ears.push(ear);
  }

  const tail = new THREE.Group();
  tail.position.set(0, .99, .90);
  tail.rotation.x = .15;
  root.add(tail);
  capsule(tail, fur, .105, .34, [0, -.10, .14], [1.05, 0, 0]);
  capsule(tail, fur, .13, .38, [0, -.24, .30], [1.25, 0, 0]);
  cone(tail, furDark, .11, .30, [0, -.34, .46], [2.05, 0, 0]);
  ellipsoid(tail, sphere, furDark, [0, -.38, .50], [.08, .10, .12]);

  const legs = buildLegs(root, sphere, fur, furDark, clawMat, {
    width: .265, hipY: .72, frontZ: -.58, backZ: .56,
    frontRadius: .105, hindRadius: .13, kneeDrop: .34, lowerDrop: .30, type: 'paw',
  });
  return { root, legs, head, tail, ears, jaw, teeth };
}

export function createForestAnimals(deerTexture, wolfTexture) {
  const deer = createDeer(deerTexture), wolf = createWolf(wolfTexture);
  return { deer, wolf };
}
