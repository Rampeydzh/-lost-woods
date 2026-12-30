import * as THREE from 'three';

const randSeed = seed => { let t = seed >>> 0; return () => { t += 0x6D2B79F5; let x = t; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
const color = hex => new THREE.Color(hex);

function mesh(parent, geometry, material, position, scale = [1, 1, 1], rotation = [0, 0, 0]) {
  const object = new THREE.Mesh(geometry, material);
  object.position.set(...position);
  object.scale.set(...scale);
  object.rotation.set(...rotation);
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}
function canvasTexture(kind, size = 512) {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (kind === 'bark') {
    ctx.fillStyle = '#332b24'; ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 440; i++) {
      const x = Math.random() * size, w = 1 + Math.random() * 12;
      ctx.fillStyle = Math.random() > .5 ? 'rgba(8,12,28,.34)' : 'rgba(104,91,155,.20)';
      ctx.fillRect(x, 0, w, size);
    }
    for (let i = 0; i < 180; i++) {
      const x = Math.random() * size, y = Math.random() * size, r = 4 + Math.random() * 19;
      ctx.fillStyle = 'rgba(9,14,32,.24)'; ctx.beginPath(); ctx.ellipse(x, y, r, r * 2.1, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else if (kind === 'ground') {
    ctx.fillStyle = '#263629'; ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 30000; i++) {
      const shade = Math.random();
      ctx.fillStyle = shade > .55 ? 'rgba(145,174,91,.12)' : 'rgba(16,25,17,.24)';
      const x = Math.random() * size, y = Math.random() * size;
      ctx.fillRect(x, y, .7 + Math.random() * 3, .7 + Math.random() * 2);
    }
    for (let i = 0; i < 850; i++) {
      ctx.strokeStyle = 'rgba(117,139,78,.20)'; ctx.lineWidth = 1 + Math.random() * 2;
      const x = Math.random() * size, y = Math.random() * size;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.random() * 12, y + Math.random() * 20); ctx.stroke();
    }
  } else if (kind === 'water') {
    ctx.fillStyle = '#164052'; ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 1400; i++) {
      const x = Math.random() * size, y = Math.random() * size;
      ctx.strokeStyle = 'rgba(89,220,255,' + (.04 + Math.random() * .13) + ')';
      ctx.lineWidth = .5 + Math.random() * 1.6;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 4 + Math.random() * 45, y + (Math.random() - .5) * 3); ctx.stroke();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace; texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

export function terrainHeight(x, z) {
  // Layered rolling hills and a distant northern ridge create an unmistakable skyline.
  const hill = Math.sin(x * .018 + z * .009) * 3.0 + Math.cos(z * .022 - x * .011) * 2.25;
  const ridge = Math.pow(Math.max(0, Math.sin((x + z) * .009)), 2) * 7.1;
  const surface = Math.sin(x * .047 + z * .036) * .42 + Math.cos(z * .061 - x * .044) * .30;
  const northernRidge = Math.exp(-Math.pow((z + 139) / 27, 2)) * (10.5 + 2.2 * Math.cos(x * .026));
  const easternRise = Math.exp(-Math.pow((x - 164) / 31, 2)) * (4.2 + 1.2 * Math.sin(z * .031));
  const bank = Math.abs(z - riverCenterZ(x));
  const riverCut = Math.max(0, 1 - bank / 18);
  return hill + ridge + surface + northernRidge + easternRise - riverCut * 2.5 + Math.sin(x * .075) * .15 * (1 - riverCut);
}
export function riverCenterZ(x) { return 37 + Math.sin(x * .018) * 17 + Math.sin(x * .049 + 1.2) * 6.2; }

function createGround(scene) {
  const width = 460, segments = 220, vertices = [], uvs = [], colors = [], indices = [];
  const tint = new THREE.Color();
  for (let iz = 0; iz <= segments; iz++) {
    for (let ix = 0; ix <= segments; ix++) {
      const x = (ix / segments - .5) * width, z = (iz / segments - .5) * width;
      const y = terrainHeight(x, z);
      vertices.push(x, y, z); uvs.push(ix / segments * 34, iz / segments * 34);
      const variation = .24 + Math.sin(x * .03 + z * .04) * .045 + Math.cos(z * .06) * .035;
      tint.setHSL(.245 + variation * .045, .34 + Math.sin(x * .08) * .05, .18 + variation * .15);
      colors.push(tint.r, tint.g, tint.b);
      if (ix < segments && iz < segments) {
        const a = iz * (segments + 1) + ix, b = a + 1, c = a + segments + 1, d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices); geo.computeVertexNormals();
  const groundTexture = canvasTexture('ground');
  groundTexture.repeat.set(36, 36);
  const material = new THREE.MeshStandardMaterial({ map: groundTexture, vertexColors: true, roughness: .96, metalness: .015, emissive: 0x10200b, emissiveIntensity: .055 });
  const ground = new THREE.Mesh(geo, material); ground.receiveShadow = true; ground.frustumCulled = false; scene.add(ground);
  const pathMat = new THREE.MeshStandardMaterial({ color: 0x776345, map: groundTexture, roughness: 1 });
  for (let i = 0; i < 58; i++) {
    const z = 12 - i * 1.15, x = Math.sin(i * .14) * 2.5;
    const patch = new THREE.Mesh(new THREE.CircleGeometry(1.1 + (i % 4) * .18, 12), pathMat);
    patch.rotation.x = -Math.PI / 2; patch.rotation.z = i * .31;
    patch.scale.set(1.3, 1.7, 1); patch.position.set(x, terrainHeight(x, z) + .025, z);
    scene.add(patch);
  }
  return { ground, groundMaterial: material, groundTexture };
}

function createFoliageGeometry() {
  const geo = new THREE.IcosahedronGeometry(1, 2), pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const wave = Math.sin(x * 9.2 + y * 4.4) * Math.cos(z * 8.5 - y * 5.8);
    const factor = 1 + wave * .055;
    pos.setXYZ(i, x * factor, y * factor, z * factor);
  }
  geo.computeVertexNormals(); return geo;
}
function setWind(material) {
  material.onBeforeCompile = shader => {
    shader.uniforms.uForestTime = { value: 0 };
    shader.vertexShader = 'uniform float uForestTime;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
vec3 worldFoliage = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
float windA = sin(uForestTime * 1.4 + worldFoliage.x * .17 + worldFoliage.z * .13);
float windB = sin(uForestTime * 2.2 + worldFoliage.x * .31 - worldFoliage.z * .22);
transformed.x += windA * .055 * max(position.y + .4, 0.0);
transformed.z += windB * .025 * max(position.y + .4, 0.0);
`);
    material.userData.shader = shader;
  };
}

function buildSpatialBuckets(items, cellSize = 32) {
  const buckets = new Map();
  for (const item of items) {
    const x = Math.floor(item.x / cellSize), z = Math.floor(item.z / cellSize);
    const key = x + ':' + z;
    let bucket = buckets.get(key);
    if (!bucket) buckets.set(key, bucket = []);
    bucket.push(item);
  }
  return { cellSize, buckets };
}

function splitInstancedIntoChunks(scene, source, chunkSize = 72) {
  if (!source || !source.count) return [];
  const buckets = new Map();
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const tint = new THREE.Color();
  for (let i = 0; i < source.count; i++) {
    source.getMatrixAt(i, matrix);
    matrix.decompose(position, quaternion, scale);
    if (position.y < -50) continue;
    const cx = Math.floor(position.x / chunkSize);
    const cz = Math.floor(position.z / chunkSize);
    const key = cx + ':' + cz;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { cx, cz, matrices: [], colors: [] };
      buckets.set(key, bucket);
    }
    bucket.matrices.push(matrix.clone());
    if (source.instanceColor) {
      source.getColorAt(i, tint);
      bucket.colors.push(tint.clone());
    }
  }
  const chunks = [];
  for (const bucket of buckets.values()) {
    if (!bucket.matrices.length) continue;
    const chunk = new THREE.InstancedMesh(source.geometry, source.material, bucket.matrices.length);
    chunk.name = (source.name || 'forest') + '-sector-' + bucket.cx + '-' + bucket.cz;
    chunk.castShadow = source.castShadow;
    chunk.receiveShadow = source.receiveShadow;
    chunk.frustumCulled = true;
    for (let i = 0; i < bucket.matrices.length; i++) {
      chunk.setMatrixAt(i, bucket.matrices[i]);
      if (bucket.colors.length) chunk.setColorAt(i, bucket.colors[i]);
    }
    chunk.instanceMatrix.needsUpdate = true;
    if (chunk.instanceColor) chunk.instanceColor.needsUpdate = true;
    chunk.computeBoundingSphere();
    scene.add(chunk);
    chunks.push({
      mesh: chunk,
      x: (bucket.cx + .5) * chunkSize,
      z: (bucket.cz + .5) * chunkSize,
      radius: chunk.boundingSphere ? chunk.boundingSphere.radius : chunkSize * .72,
    });
  }
  scene.remove(source);
  return chunks;
}


function createOrganicTrunkGeometry() {
  const radial = 24, rings = 14, height = 6.1;
  const positions = [], uvs = [], indices = [];

  for (let row = 0; row <= rings; row++) {
    const t = row / rings;
    const y = (t - .5) * height;
    const flare = Math.pow(1 - t, 2.2) * .19;
    const taper = .075 + .285 * Math.pow(1 - t, .78) + flare;
    const bendX = Math.sin(t * 2.55) * .052 * t;
    const bendZ = (Math.cos(t * 2.1) - 1) * .038 * t;

    for (let side = 0; side <= radial; side++) {
      const angle = side / radial * Math.PI * 2;
      const rough = 1
        + Math.sin(angle * 5 + row * .71) * .026
        + Math.cos(angle * 9 - row * .43) * .012;
      const radius = taper * rough;
      positions.push(
        bendX + Math.cos(angle) * radius,
        y,
        bendZ + Math.sin(angle) * radius
      );
      uvs.push(side / radial * 3.2, t * 2.8);
    }
  }

  const rowSize = radial + 1;
  for (let row = 0; row < rings; row++) {
    for (let side = 0; side < radial; side++) {
      const a = row * rowSize + side;
      const b = a + 1;
      const c = a + rowSize;
      const d = c + 1;
      // Outward-facing winding for the X/Z ring parameterisation.
      indices.push(a, c, b, b, c, d);
    }
  }

  const bottom = positions.length / 3;
  positions.push(0, -height * .5, 0);
  uvs.push(.5, 0);
  const top = positions.length / 3;
  positions.push(Math.sin(2.55) * .052, height * .5, (Math.cos(2.1) - 1) * .038);
  uvs.push(.5, 1);

  for (let side = 0; side < radial; side++) {
    indices.push(bottom, side + 1, side);
    const last = rings * rowSize;
    indices.push(top, last + side, last + side + 1);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

function createConiferWhorlGeometry(variant = 0) {
  const positions = [], colors = [], indices = [];
  const random = randSeed(7411 + variant * 977);
  const up = new THREE.Vector3(0, 1, 0);

  function blade(base, direction, widthAxis, length, width, color) {
    const dir = direction.clone().normalize();
    const side = widthAxis.clone()
      .addScaledVector(dir, -widthAxis.dot(dir))
      .normalize()
      .multiplyScalar(width);
    const tip = base.clone().addScaledVector(dir, length);
    const first = positions.length / 3;
    const verts = [
      base.clone().add(side),
      base.clone().sub(side),
      tip
    ];
    for (const point of verts) {
      positions.push(point.x, point.y, point.z);
      colors.push(color.r, color.g, color.b);
    }
    indices.push(first, first + 1, first + 2);
  }

  const armCount = 8 + (variant % 3);
  const phase = variant * .173;
  const stemColor = new THREE.Color(0x293d2a);
  const greenA = new THREE.Color(0x426b3e);
  const greenB = new THREE.Color(0x6b8750);
  const greenC = new THREE.Color(0x304f34);

  for (let arm = 0; arm < armCount; arm++) {
    const angle = arm / armCount * Math.PI * 2 + phase;
    const radial = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const lateral = new THREE.Vector3(-radial.z, 0, radial.x);
    const length = .78 + random() * .13;
    const droop = .18 + variant * .018 + random() * .035;
    const base = radial.clone().multiplyScalar(.045);
    base.y = .055;

    const tip = radial.clone().multiplyScalar(length);
    tip.y = -droop;

    // A slim, gently drooping central bough, crossed in two planes for volume.
    blade(base, tip.clone().sub(base), up, length, .018, stemColor);
    blade(base, tip.clone().sub(base), lateral, length, .012, stemColor);

    for (let node = 1; node <= 3; node++) {
      const t = node / 3.35;
      const point = base.clone().lerp(tip, t);
      point.y += .035 * Math.sin(t * Math.PI);
      const needleLength = (.235 * (1 - t) + .075) * (.9 + random() * .2);
      const needleWidth = .026 * (1 - t * .43);

      for (const side of [-1, 0, 1]) {
        const direction = radial.clone()
          .multiplyScalar(.72)
          .addScaledVector(up, .44 + (side === 0 ? .12 : 0))
          .addScaledVector(lateral, side * .48)
          .normalize();
        const widthAxis = lateral.clone()
          .addScaledVector(up, -side * .24);
        const shade = (random() - .5) * .15;
        const color = (node + arm + variant) % 3 === 0 ? greenB
          : (node + side + variant) % 2 === 0 ? greenA : greenC;
        const tint = color.clone().multiplyScalar(1 + shade);

        blade(point, direction, widthAxis, needleLength, needleWidth, tint);
        const secondPlane = new THREE.Vector3()
          .crossVectors(direction, widthAxis)
          .normalize();
        blade(point, direction, secondPlane, needleLength * .88, needleWidth * .72, tint);
      }
    }

    // Small terminal needles break up the regular radial outline.
    const terminal = tip.clone();
    for (let spike = -1; spike <= 1; spike++) {
      const direction = radial.clone()
        .addScaledVector(up, .72 + spike * .08)
        .addScaledVector(lateral, spike * .38)
        .normalize();
      blade(terminal, direction, lateral, .16 + random() * .035, .018, greenB);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

function createTrees(scene) {
  const random = randSeed(98312), trees = [];
  const trunkGeo = createOrganicTrunkGeometry();
  const bark = canvasTexture('bark'); bark.repeat.set(1.4, 2.8);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x82705a, map: bark, roughness: .91, bumpMap: bark, bumpScale: .04 });
  const leafGeo = createFoliageGeometry();
  const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .88, vertexColors: true, emissive: 0x081309, emissiveIntensity: .035, side: THREE.DoubleSide });
  setWind(leafMat);
  const capacity = 1240;
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, capacity);
  const crownsA = new THREE.InstancedMesh(leafGeo, leafMat, capacity);
  const crownsB = new THREE.InstancedMesh(leafGeo, leafMat, capacity);
  const crownsC = new THREE.InstancedMesh(leafGeo, leafMat, capacity);
  const pineGeometries = Array.from({ length: 4 }, (_, variant) => createConiferWhorlGeometry(variant));
  const pineLayerMeshes = pineGeometries.map((geometry, variant) => {
    const mesh = new THREE.InstancedMesh(geometry, leafMat, capacity);
    mesh.name = 'layered-conifer-crowns-' + variant;
    return mesh;
  });
  const pineLayerCounts = [0, 0, 0, 0];
  const branchGeo = new THREE.CylinderGeometry(.035, .105, 1.75, 7);
  const branches = new THREE.InstancedMesh(branchGeo, trunkMat, capacity * 3);
  const rootGeo = new THREE.CylinderGeometry(.035, .18, 1.05, 7);
  const roots = new THREE.InstancedMesh(rootGeo, trunkMat, capacity * 4);
  const branchDirection = new THREE.Vector3(), worldUp = new THREE.Vector3(0, 1, 0);
  const ancientSites = [[-9, -84], [126, 52], [-132, 72]];
  let branchCount = 0, rootCount = 0, pineCount = 0;
  const dummy = new THREE.Object3D(), tint = new THREE.Color();
  let count = 0;
  for (let i = 0; i < 3900 && count < capacity; i++) {
    const x = (random() - .5) * 340, z = (random() - .5) * 340;
    const riverGap = Math.abs(z - riverCenterZ(x));
    if (Math.hypot(x, z - 1) < 17 || Math.hypot(x, z + 31) < 15 || riverGap < 13) continue;
    if (ancientSites.some(([ax, az]) => Math.hypot(x - ax, z - az) < 14)) continue;
    if (Math.hypot(x - 62, z + 58) < 8 || Math.hypot(x + 72, z - 65) < 8) continue;
    const scale = .86 + random() * .78, height = terrainHeight(x, z);
    dummy.position.set(x, height + 2.95 * scale, z);
    dummy.scale.set(scale, scale * (1.1 + random() * .42), scale);
    dummy.rotation.set((random() - .5) * .06, random() * Math.PI * 2, (random() - .5) * .06);
    dummy.updateMatrix(); trunks.setMatrixAt(count, dummy.matrix);
    const broadleaf = random() > .84;
    tint.setHSL(broadleaf ? .105 + random() * .045 : .235 + random() * .105, .38 + random() * .19, .19 + random() * .13);
    if (broadleaf) {
      const crownScale = 1.12;
      dummy.position.set(x, height + 4.45 * scale, z);
      dummy.scale.set(scale * crownScale, scale * 1.12, scale * crownScale);
      dummy.rotation.set(random() * .1, random() * Math.PI * 2, random() * .1);
      dummy.updateMatrix(); crownsA.setMatrixAt(count, dummy.matrix); crownsA.setColorAt(count, tint);
      dummy.position.set(x + (random() - .5) * .32, height + 5.25 * scale, z + (random() - .5) * .28);
      dummy.scale.set(scale * .78 * crownScale, scale * .94, scale * .76 * crownScale);
      dummy.rotation.y = random() * Math.PI * 2; dummy.updateMatrix(); crownsB.setMatrixAt(count, dummy.matrix); crownsB.setColorAt(count, tint.clone().multiplyScalar(1.05));
      dummy.position.set(x + (random() - .5) * .22, height + 3.62 * scale, z + (random() - .5) * .22);
      dummy.scale.set(scale * .85 * crownScale, scale * .74, scale * .85 * crownScale);
      dummy.rotation.y = random() * Math.PI * 2; dummy.updateMatrix(); crownsC.setMatrixAt(count, dummy.matrix); crownsC.setColorAt(count, tint.clone().multiplyScalar(.88));
    } else {
      // Pines use four distinct overlapping bough tiers instead of rounded blob crowns.
      for (const crown of [crownsA, crownsB, crownsC]) {
        dummy.position.set(x, height - 20, z);
        dummy.scale.setScalar(.001);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix(); crown.setMatrixAt(count, dummy.matrix); crown.setColorAt(count, tint);
      }
      const radii = [1.34, 1.16, .94, .70];
      for (let tier = 0; tier < 4; tier++) {
        const asymmetry = .94 + ((count * 13 + tier * 7) % 9) * .014;
        dummy.position.set(
          x + Math.sin(count * .71 + tier) * .025 * scale,
          height + (2.92 + tier * .82) * scale,
          z + Math.cos(count * .53 + tier) * .022 * scale
        );
        dummy.scale.set(
          scale * radii[tier] * asymmetry,
          scale * (.88 + tier * .035),
          scale * radii[tier] * (1.9 - asymmetry)
        );
        dummy.rotation.set(0, random() * Math.PI * 2, 0);
        dummy.updateMatrix();
        const variant = (pineCount + tier + count) % pineLayerMeshes.length;
        const instance = pineLayerCounts[variant]++;
        pineLayerMeshes[variant].setMatrixAt(instance, dummy.matrix);
        pineLayerMeshes[variant].setColorAt(instance, tint.clone().multiplyScalar(1 - tier * .055 + (random() - .5) * .05));
        pineCount++;
      }
    }
    for (let b = 0; b < 3; b++) {
      const angle = random() * Math.PI * 2, length = 1.1 + random() * .75;
      branchDirection.set(Math.cos(angle) * .85, .3 + random() * .25, Math.sin(angle) * .85).normalize();
      dummy.position.set(x + branchDirection.x * length * .34, height + (3.1 + b * .42) * scale, z + branchDirection.z * length * .34);
      dummy.quaternion.setFromUnitVectors(worldUp, branchDirection);
      dummy.scale.setScalar(scale * (.75 + random() * .25)); dummy.updateMatrix(); branches.setMatrixAt(branchCount++, dummy.matrix);
    }
    for (let root = 0; root < 4; root++) {
      const angle = root * Math.PI / 2 + random() * .28;
      branchDirection.set(Math.cos(angle) * .88, -.36, Math.sin(angle) * .88).normalize();
      dummy.position.set(x + branchDirection.x * .28 * scale, height + .30 * scale, z + branchDirection.z * .28 * scale);
      dummy.quaternion.setFromUnitVectors(worldUp, branchDirection);
      dummy.scale.setScalar(scale); dummy.updateMatrix(); roots.setMatrixAt(rootCount++, dummy.matrix);
    }
    trees.push({ x, z, height, scale, radius: .48 * scale }); count++;
  }
  for (const instanced of [trunks, crownsA, crownsB, crownsC, ...pineLayerMeshes]) {
    const layerVariant = pineLayerMeshes.indexOf(instanced);
    instanced.count = layerVariant >= 0 ? pineLayerCounts[layerVariant] : count;
    instanced.instanceMatrix.needsUpdate = true;
    if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
    instanced.castShadow = instanced === trunks;
    instanced.receiveShadow = true;
    instanced.computeBoundingSphere();
    scene.add(instanced);
  }
  branches.count = branchCount; branches.instanceMatrix.needsUpdate = true; branches.castShadow = false; branches.receiveShadow = true; branches.computeBoundingSphere(); scene.add(branches);
  roots.count = rootCount; roots.instanceMatrix.needsUpdate = true; roots.castShadow = false; roots.receiveShadow = true; roots.computeBoundingSphere(); scene.add(roots);
  const streamChunks = [];
  for (const instanced of [trunks, crownsA, crownsB, crownsC, ...pineLayerMeshes, branches, roots]) {
    streamChunks.push(...splitInstancedIntoChunks(scene, instanced));
  }
  return { trees, treeBuckets: buildSpatialBuckets(trees), leafMat, count, pineLayerCount: pineCount, trunkGeometry: trunkGeo, trunkGeometryVertexCount: trunkGeo.attributes.position.count, coniferGeometryVertexCount: pineGeometries[0].attributes.position.count, branches, roots, streamChunks };
}
function createGroundCover(scene) {
  const random = randSeed(4019);
  const grassGeo = new THREE.BufferGeometry();
  grassGeo.setAttribute('position', new THREE.Float32BufferAttribute([
    -.035, 0, 0, .035, 0, 0, -.012, .42, 0,
    -.035, 0, 0, .035, 0, 0, .012, .36, .012,
  ], 3));
  grassGeo.computeVertexNormals();
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x8caa62, roughness: .91, side: THREE.DoubleSide, emissive: 0x14250a, emissiveIntensity: .045 });
  setWind(grassMat);
  const grass = new THREE.InstancedMesh(grassGeo, grassMat, 15500);
  const dummy = new THREE.Object3D(), tint = new THREE.Color();
  for (let i = 0; i < 15500; i++) {
    const x = (random() - .5) * 240, z = (random() - .5) * 240;
    if (Math.hypot(x, z) < 11 || Math.hypot(x, z + 31) < 15 || Math.abs(z - riverCenterZ(x)) < 10) { dummy.position.set(x, -100, z); }
    else dummy.position.set(x, terrainHeight(x, z), z);
    const scale = .65 + random() * .85;
    dummy.scale.set(scale, scale * (.7 + random() * .6), scale);
    dummy.rotation.set(0, random() * Math.PI * 2, (random() - .5) * .15);
    dummy.updateMatrix(); grass.setMatrixAt(i, dummy.matrix);
    tint.setHSL(.22 + random() * .12, .36 + random() * .20, .17 + random() * .15); grass.setColorAt(i, tint);
  }
  grass.instanceMatrix.needsUpdate = true; grass.castShadow = false; grass.receiveShadow = true; scene.add(grass);
  const bushGeo = new THREE.IcosahedronGeometry(1, 1), bushMat = new THREE.MeshStandardMaterial({ color: 0x597b3e, roughness: .88, emissive: 0x14240b, emissiveIntensity: .06 });
  const bushes = new THREE.InstancedMesh(bushGeo, bushMat, 650); let bushCount = 0;
  for (let i = 0; i < 1050 && bushCount < 650; i++) {
    const x = (random() - .5) * 210, z = (random() - .5) * 210;
    if (Math.hypot(x, z) < 12 || Math.hypot(x, z + 31) < 14 || Math.abs(z - riverCenterZ(x)) < 11) continue;
    dummy.position.set(x, terrainHeight(x, z) + .35, z);
    dummy.scale.set(.55 + random() * .6, .35 + random() * .45, .55 + random() * .6);
    dummy.rotation.set(random() * .3, random() * Math.PI * 2, random() * .2);
    dummy.updateMatrix(); bushes.setMatrixAt(bushCount++, dummy.matrix);
  }
  bushes.count = bushCount; bushes.instanceMatrix.needsUpdate = true; bushes.castShadow = false; bushes.receiveShadow = true; scene.add(bushes);
  const streamChunks = [
    ...splitInstancedIntoChunks(scene, grass),
    ...splitInstancedIntoChunks(scene, bushes),
  ];
  return { grass, grassMat, bushes, streamChunks };
}

function createRocks(scene) {
  const random = randSeed(3201), geo = new THREE.DodecahedronGeometry(1, 1);
  const mat = new THREE.MeshStandardMaterial({ color: 0x77786d, roughness: .91, metalness: .035 });
  const rocks = new THREE.InstancedMesh(geo, mat, 290), dummy = new THREE.Object3D(), tint = new THREE.Color(), obstacles = [];
  let count = 0;
  for (let i = 0; i < 520 && count < 290; i++) {
    const x = (random() - .5) * 300, z = (random() - .5) * 300;
    if (Math.hypot(x, z) < 14 || Math.hypot(x, z + 31) < 12 || Math.abs(z - riverCenterZ(x)) < 8) continue;
    dummy.position.set(x, terrainHeight(x, z) + .22, z);
    dummy.scale.set(.2 + random() * 1.0, .16 + random() * .72, .25 + random() * .9);
    dummy.rotation.set(random() * .4, random() * Math.PI * 2, random() * .4);
    dummy.updateMatrix(); rocks.setMatrixAt(count, dummy.matrix);
    tint.setHSL(.64 + random() * .08, .12 + random() * .14, .22 + random() * .13); rocks.setColorAt(count, tint);
    obstacles.push({ x, z, radius: Math.max(dummy.scale.x, dummy.scale.z) * .72 }); count++;
  }
  rocks.count = count; rocks.instanceMatrix.needsUpdate = true; rocks.castShadow = false; rocks.receiveShadow = true; rocks.computeBoundingSphere(); scene.add(rocks);
  const streamChunks = splitInstancedIntoChunks(scene, rocks);
  return { rocks, rockPositions: obstacles, rockBuckets: buildSpatialBuckets(obstacles), streamChunks };
}


function createFernGeometry() {
  const positions = [], colors = [], indices = [];
  const stemColor = new THREE.Color(0x557f45);
  const leafColor = new THREE.Color();
  const addTriangle = (a, b, c, tint) => {
    const start = positions.length / 3;
    positions.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) colors.push(tint.r, tint.g, tint.b);
    indices.push(start, start + 1, start + 2);
  };
  for (let frond = 0; frond < 9; frond++) {
    const angle = frond / 9 * Math.PI * 2;
    const radial = [Math.cos(angle), 0, Math.sin(angle)];
    const lateral = [-radial[2], 0, radial[0]];
    const point = t => [radial[0] * Math.sin(t * 1.2) * .31, t * .82, radial[2] * Math.sin(t * 1.2) * .31];
    for (let segment = 0; segment < 8; segment++) {
      const a = point(segment / 8), b = point((segment + 1) / 8);
      const width = .012;
      addTriangle(
        [a[0] - lateral[0] * width, a[1], a[2] - lateral[2] * width],
        [a[0] + lateral[0] * width, a[1], a[2] + lateral[2] * width],
        [b[0], b[1], b[2]], stemColor
      );
    }
    for (let leaf = 1; leaf <= 7; leaf++) {
      const t = leaf / 8, center = point(t);
      const extent = .07 * (1 - t * .36);
      leafColor.setHSL(.245 + frond * .003 + (leaf % 3) * .006, .48, .28 + (leaf % 2) * .045);
      for (const side of [-1, 1]) {
        const outer = [
          center[0] + lateral[0] * extent * side + radial[0] * .035,
          center[1] + .025,
          center[2] + lateral[2] * extent * side + radial[2] * .035,
        ];
        const tip = [
          center[0] + lateral[0] * extent * .18 * side + radial[0] * .13,
          center[1] + .012,
          center[2] + lateral[2] * extent * .18 * side + radial[2] * .13,
        ];
        addTriangle(center, outer, tip, leafColor);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

function createForestFloorDetails(scene) {
  const random = randSeed(772041);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  const up = new THREE.Vector3(0, 1, 0);

  // Fern clusters create a readable second layer between grass and tree crowns.
  const fernGeometry = createFernGeometry();
  const fernMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff, vertexColors: true, roughness: .96,
    side: THREE.DoubleSide, emissive: 0x10240c, emissiveIntensity: .055,
  });
  setWind(fernMaterial);
  const fernCapacity = 620;
  const ferns = new THREE.InstancedMesh(fernGeometry, fernMaterial, fernCapacity);
  ferns.name = 'understory-ferns';
  let fernCount = 0;
  for (let attempt = 0; attempt < fernCapacity * 5 && fernCount < fernCapacity; attempt++) {
    const x = (random() - .5) * 252, z = (random() - .5) * 252;
    const riverGap = Math.abs(z - riverCenterZ(x));
    if (Math.hypot(x, z - 1) < 18 || Math.hypot(x, z + 31) < 17 || riverGap < 9) continue;
    const scale = .72 + random() * .86;
    dummy.position.set(x, terrainHeight(x, z) + .018, z);
    dummy.scale.set(scale, scale * (.82 + random() * .48), scale);
    dummy.rotation.set((random() - .5) * .16, random() * Math.PI * 2, (random() - .5) * .16);
    dummy.updateMatrix();
    ferns.setMatrixAt(fernCount, dummy.matrix);
    tint.setHSL(.245 + random() * .105, .38 + random() * .22, .18 + random() * .12);
    ferns.setColorAt(fernCount, tint);
    fernCount++;
  }
  ferns.count = fernCount;
  ferns.instanceMatrix.needsUpdate = true;
  if (ferns.instanceColor) ferns.instanceColor.needsUpdate = true;
  ferns.castShadow = false;
  ferns.receiveShadow = true;
  scene.add(ferns);

  // Fallen timber uses a bark texture and individual orientations, not flat props.
  const bark = canvasTexture('bark');
  bark.repeat.set(.65, 1.6);
  const logMaterial = new THREE.MeshStandardMaterial({
    color: 0x8b765d, map: bark, bumpMap: bark, bumpScale: .028,
    roughness: .96, vertexColors: true,
  });
  const logGeometry = new THREE.CylinderGeometry(.16, .205, 1, 12, 2);
  const logs = new THREE.InstancedMesh(logGeometry, logMaterial, 112);
  logs.name = 'understory-fallen-logs';
  let logCount = 0;
  for (let attempt = 0; attempt < 900 && logCount < 112; attempt++) {
    const x = (random() - .5) * 286, z = (random() - .5) * 286;
    const riverGap = Math.abs(z - riverCenterZ(x));
    if (Math.hypot(x, z - 1) < 20 || Math.hypot(x, z + 31) < 18 || riverGap < 10) continue;
    const angle = random() * Math.PI * 2;
    const length = 1.8 + random() * 3.2;
    const direction = new THREE.Vector3(Math.cos(angle), .018 + random() * .06, Math.sin(angle)).normalize();
    dummy.position.set(x, terrainHeight(x, z) + .16, z);
    dummy.quaternion.setFromUnitVectors(up, direction);
    dummy.scale.set(.82 + random() * .34, length, .82 + random() * .34);
    dummy.updateMatrix();
    logs.setMatrixAt(logCount, dummy.matrix);
    tint.setHSL(.075 + random() * .025, .22 + random() * .12, .23 + random() * .11);
    logs.setColorAt(logCount, tint);
    logCount++;
  }
  logs.count = logCount;
  logs.instanceMatrix.needsUpdate = true;
  if (logs.instanceColor) logs.instanceColor.needsUpdate = true;
  logs.castShadow = false;
  logs.receiveShadow = true;
  scene.add(logs);

  // Small mushroom groups, with occasional cyan and violet bioluminescent caps.
  const stemGeometry = new THREE.CylinderGeometry(.035, .052, .22, 8);
  const capGeometry = new THREE.SphereGeometry(.155, 16, 12);
  const stemMaterial = new THREE.MeshStandardMaterial({ color: 0xbbb39b, roughness: .92 });
  const capMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff, vertexColors: true, roughness: .42,
    emissive: 0x0b2634, emissiveIntensity: .38,
  });
  const stems = new THREE.InstancedMesh(stemGeometry, stemMaterial, 340);
  const caps = new THREE.InstancedMesh(capGeometry, capMaterial, 340);
  stems.name = 'understory-mushroom-stems';
  caps.name = 'understory-bioluminescent-mushrooms';
  let mushroomCount = 0;
  for (let attempt = 0; attempt < 2200 && mushroomCount < 340; attempt++) {
    const x = (random() - .5) * 242, z = (random() - .5) * 242;
    const riverGap = Math.abs(z - riverCenterZ(x));
    if (Math.hypot(x, z - 1) < 15 || Math.hypot(x, z + 31) < 15 || riverGap < 8) continue;
    const y = terrainHeight(x, z);
    const size = .68 + random() * .8;
    const yaw = random() * Math.PI * 2;
    dummy.position.set(x, y + .11 * size, z);
    dummy.scale.set(size, size, size);
    dummy.rotation.set(0, yaw, 0);
    dummy.updateMatrix();
    stems.setMatrixAt(mushroomCount, dummy.matrix);
    dummy.position.y = y + .265 * size;
    dummy.scale.set(size * (1.0 + random() * .22), size * (.48 + random() * .12), size * (1.0 + random() * .22));
    dummy.updateMatrix();
    caps.setMatrixAt(mushroomCount, dummy.matrix);
    const luminous = random() < .19;
    if (luminous) {
      tint.setHSL(random() < .7 ? .51 : .82, .78, .52);
    } else {
      tint.setHSL(.015 + random() * .055, .38 + random() * .22, .25 + random() * .15);
    }
    caps.setColorAt(mushroomCount, tint);
    mushroomCount++;
  }
  stems.count = mushroomCount;
  caps.count = mushroomCount;
  for (const object of [stems, caps]) {
    object.instanceMatrix.needsUpdate = true;
    if (object.instanceColor) object.instanceColor.needsUpdate = true;
    object.castShadow = false;
    object.receiveShadow = true;
    scene.add(object);
  }

  const streamChunks = [
    ...splitInstancedIntoChunks(scene, ferns),
    ...splitInstancedIntoChunks(scene, logs),
    ...splitInstancedIntoChunks(scene, stems),
    ...splitInstancedIntoChunks(scene, caps),
  ];
  return {
    floorDetails: { counts: { ferns: fernCount, fallenLogs: logCount, mushrooms: mushroomCount } },
    streamChunks,
  };
}


function createAncientTree(scene, x, z, size, id) {
  const group = new THREE.Group();
  group.name = 'ancient-tree-' + id;
  group.position.set(x, terrainHeight(x, z), z);
  group.scale.setScalar(size);
  const bark = canvasTexture('bark');
  bark.repeat.set(1.1, 2.8);
  const trunkMaterial = new THREE.MeshStandardMaterial({
    color: 0x8d7358, map: bark, bumpMap: bark, bumpScale: .065,
    roughness: .98,
  });
  const deepBark = new THREE.MeshStandardMaterial({ color: 0x453729, map: bark, roughness: 1 });
  const crownMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: .9,
    emissive: 0x0d210b, emissiveIntensity: .08,
  });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.72, 1.12, 12, 18, 6), trunkMaterial);
  trunk.position.y = 6;
  trunk.castShadow = true; trunk.receiveShadow = true; group.add(trunk);

  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 9; i++) {
    const angle = i / 9 * Math.PI * 2;
    const dx = Math.cos(angle), dz = Math.sin(angle);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dx * .58, .55, dz * .58),
      new THREE.Vector3(dx * 1.05, .30, dz * 1.05),
      new THREE.Vector3(dx * 1.95, .05, dz * 1.95),
      new THREE.Vector3(dx * 2.65, -.04, dz * 2.65),
    ]);
    const root = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, .19 + (i % 3) * .025, 9, false), deepBark);
    root.castShadow = true; root.receiveShadow = true; group.add(root);
  }
  for (let i = 0; i < 6; i++) {
    const angle = i / 6 * Math.PI * 2 + .3;
    const start = new THREE.Vector3(Math.cos(angle) * .25, 7.4 + (i % 2) * .5, Math.sin(angle) * .25);
    const end = new THREE.Vector3(Math.cos(angle) * (2.4 + (i % 3) * .55), 10.1 + (i % 2) * .65, Math.sin(angle) * (2.4 + (i % 3) * .55));
    const direction = end.clone().sub(start);
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(.10, .34, direction.length(), 10, 2), trunkMaterial);
    branch.position.copy(start).add(end).multiplyScalar(.5);
    branch.quaternion.setFromUnitVectors(up, direction.normalize());
    branch.castShadow = true; group.add(branch);
  }
  const pineGeometry = new THREE.ConeGeometry(1, 2.2, 12, 2);
  const pineTints = [0x315b3e, 0x3d7047, 0x274b39, 0x496e43];
  for (let tier = 0; tier < 5; tier++) {
    const crown = new THREE.Mesh(pineGeometry, crownMaterial.clone());
    crown.material.color.setHex(pineTints[tier % pineTints.length]);
    crown.position.y = 9.1 + tier * .82;
    crown.scale.set(2.65 - tier * .34, 1.22, 2.65 - tier * .34);
    crown.rotation.y = tier * .57;
    crown.castShadow = true; crown.receiveShadow = true; group.add(crown);
  }

  const glow = new THREE.MeshStandardMaterial({
    color: 0x9cfaff, emissive: 0x24dfff, emissiveIntensity: 2.1,
    roughness: .25, metalness: .08,
  });
  for (let i = 0; i < 13; i++) {
    const angle = i * 2.399;
    const y = .45 + (i % 5) * 1.05;
    const radius = .82 + (i % 4) * .11;
    const fungus = new THREE.Mesh(new THREE.SphereGeometry(.10 + (i % 3) * .025, 12, 10), glow);
    fungus.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    fungus.scale.set(1.0, .62, .85);
    group.add(fungus);
  }
  const light = new THREE.PointLight(0x32dcff, 3.2, 19, 2);
  light.position.set(0, 2.4, 0); group.add(light);
  scene.add(group);
  return group;
}

function createAncientTrees(scene) {
  const sites = [
    { x: -9, z: -84, scale: 1.22, id: 'north' },
    { x: 126, z: 52, scale: .98, id: 'east' },
    { x: -132, z: 72, scale: 1.04, id: 'west' },
  ];
  const landmarks = sites.map(site => createAncientTree(scene, site.x, site.z, site.scale, site.id));
  return landmarks;
}

function createRiver(scene) {
  const points = 180, vertices = [], uvs = [], indices = [];
  for (let i = 0; i <= points; i++) {
    const x = -205 + i / points * 410, center = riverCenterZ(x), width = 5.7 + Math.sin(x * .027) * 1.1;
    vertices.push(x, terrainHeight(x, center) + .18, center - width);
    vertices.push(x, terrainHeight(x, center) + .18, center + width);
    uvs.push(i / points * 18, 0, i / points * 18, 1);
    if (i < points) { const a = i * 2; indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); geo.setIndex(indices); geo.computeVertexNormals();
  const tex = canvasTexture('water');
  const material = new THREE.MeshPhysicalMaterial({ color: 0x6bc9df, map: tex, bumpMap: tex, bumpScale: .035, transparent: true, opacity: .94, roughness: .14, metalness: .18, emissive: 0x06263b, emissiveIntensity: .16, clearcoat: 1, clearcoatRoughness: .06, side: THREE.DoubleSide });
  const river = new THREE.Mesh(geo, material); river.receiveShadow = true; scene.add(river);
  const cyanEdge = [], pinkEdge = [];
  for (let i = 0; i <= points; i++) {
    cyanEdge.push(new THREE.Vector3(vertices[i * 6], vertices[i * 6 + 1] + .10, vertices[i * 6 + 2]));
    pinkEdge.push(new THREE.Vector3(vertices[i * 6 + 3], vertices[i * 6 + 4] + .10, vertices[i * 6 + 5]));
  }
  const cyanCurrent = new THREE.Line(new THREE.BufferGeometry().setFromPoints(cyanEdge), new THREE.LineBasicMaterial({ color: 0x36e5ff, transparent: true, opacity: .42, blending: THREE.AdditiveBlending }));
  const pinkCurrent = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pinkEdge), new THREE.LineBasicMaterial({ color: 0xff4fbf, transparent: true, opacity: .25, blending: THREE.AdditiveBlending }));
  cyanCurrent.frustumCulled = false; pinkCurrent.frustumCulled = false;
  scene.add(cyanCurrent, pinkCurrent);
  const bankMat = new THREE.MeshStandardMaterial({ color: 0x95856a, map: canvasTexture('ground'), roughness: 1 });
  for (let side of [-1, 1]) {
    for (let i = 0; i < 54; i++) {
      const x = -190 + i * 7.1, z = riverCenterZ(x) + side * (7.3 + Math.sin(i * .7) * .8);
      const reed = new THREE.Group();
      for (let j = 0; j < 3; j++) {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(.018, .03, .7 + j * .1, 5), new THREE.MeshStandardMaterial({ color: 0x667b4c, roughness: 1 }));
        stem.position.set((j - 1) * .08, .35 + j * .02, 0); stem.rotation.z = (j - 1) * -.16; reed.add(stem);
      }
      reed.position.set(x, terrainHeight(x, z), z); scene.add(reed);
    }
  }
  return { river, material };
}

function createCabin(scene, interactables) {
  const group = new THREE.Group(); group.name = 'ranger-cabin';
  const woodTex = canvasTexture('bark'); woodTex.repeat.set(1, 2);
  const wood = new THREE.MeshStandardMaterial({ color: 0x8c7659, map: woodTex, roughness: .92, bumpMap: woodTex, bumpScale: .025 });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x4c4233, roughness: .98 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x292e29, roughness: .9 });
  const stone = new THREE.MeshStandardMaterial({ color: 0x575950, roughness: 1 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x64dfff, roughness: .12, metalness: .24, transparent: true, opacity: .72, emissive: 0x20b9fa, emissiveIntensity: 1.1 });
  const add = (geo, mat, pos, rot = [0, 0, 0]) => mesh(group, geo, mat, pos, [1, 1, 1], rot);
  add(new THREE.BoxGeometry(8, .55, 6.2), stone, [0, .25, 0]);
  // A real doorway and two cut-out windows; no decorative panes pasted onto solid walls.
  const frontWallZ = 2.92, wallDepth = .3;
  // Door jambs and lintel.
  add(new THREE.BoxGeometry(.42, 3.1, wallDepth), wood, [-1.0, 2.05, frontWallZ]);
  add(new THREE.BoxGeometry(.42, 3.1, wallDepth), wood, [1.0, 2.05, frontWallZ]);
  add(new THREE.BoxGeometry(1.65, .55, wallDepth), wood, [0, 3.32, frontWallZ]);
  // Left window bay, with sill, lintel and side posts.
  add(new THREE.BoxGeometry(.92, 3.1, wallDepth), wood, [-3.4, 2.05, frontWallZ]);
  add(new THREE.BoxGeometry(.82, 3.1, wallDepth), wood, [-1.425, 2.05, frontWallZ]);
  add(new THREE.BoxGeometry(1.1, 1.32, wallDepth), wood, [-2.4, 1.16, frontWallZ]);
  add(new THREE.BoxGeometry(1.1, .78, wallDepth), wood, [-2.4, 3.21, frontWallZ]);
  // Right window bay.
  add(new THREE.BoxGeometry(.82, 3.1, wallDepth), wood, [1.425, 2.05, frontWallZ]);
  add(new THREE.BoxGeometry(.92, 3.1, wallDepth), wood, [3.4, 2.05, frontWallZ]);
  add(new THREE.BoxGeometry(1.1, 1.32, wallDepth), wood, [2.4, 1.16, frontWallZ]);
  add(new THREE.BoxGeometry(1.1, .78, wallDepth), wood, [2.4, 3.21, frontWallZ]);
  add(new THREE.BoxGeometry(7.7, 3.1, .3), wood, [0, 2.05, -2.92]);
  add(new THREE.BoxGeometry(.3, 3.1, 5.9), wood, [-3.85, 2.05, 0]);
  add(new THREE.BoxGeometry(.3, 3.1, 5.9), wood, [3.85, 2.05, 0]);
  add(new THREE.BoxGeometry(8.4, .28, 6.5), darkWood, [0, .72, 0]);
  add(new THREE.BoxGeometry(8.3, .22, 6.6), roofMat, [0, 3.75, 0]);
  const slopeA = add(new THREE.BoxGeometry(4.7, .28, 6.8), roofMat, [-2.0, 4.02, 0], [0, 0, -.45]);
  const slopeB = add(new THREE.BoxGeometry(4.7, .28, 6.8), roofMat, [2.0, 4.02, 0], [0, 0, .45]);
  // Deliberately leave the entrance open so the cabin is walkable.
  for (const side of [-1, 1]) {
    add(new THREE.BoxGeometry(.12, 1.1, .1), darkWood, [side * 2.4, 2.4, 3.03]);
    add(new THREE.BoxGeometry(1.25, .1, .1), darkWood, [side * 2.4, 2.98, 3.03]);
    add(new THREE.BoxGeometry(1.1, .95, .08), glass, [side * 2.4, 2.35, 3.05]);
    add(new THREE.BoxGeometry(.07, 1.05, .06), darkWood, [side * 2.4, 2.35, 3.1]);
    add(new THREE.BoxGeometry(1.15, .07, .06), darkWood, [side * 2.4, 2.35, 3.1]);
  }
  const lamp = new THREE.PointLight(0x43dfff, 5.2, 18); lamp.position.set(0, 2.3, 0); group.add(lamp);
  const base = new THREE.Vector3(0, terrainHeight(0, -31), -31); group.position.copy(base); scene.add(group);
  const beacon = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x495a76, metalness: .78, roughness: .28 });
  const panel = new THREE.MeshStandardMaterial({ color: 0x4f7c9e, emissive: 0x19a9ee, emissiveIntensity: 1.35, metalness: .58, roughness: .28 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.07, .095, 2.5, 10), poleMat); pole.position.y = 1.25; pole.castShadow = true; beacon.add(pole);
  const box = new THREE.Mesh(new THREE.BoxGeometry(.52, .42, .28), panel); box.position.set(0, 2.1, 0); box.castShadow = true; beacon.add(box);
  const lens = new THREE.Mesh(new THREE.SphereGeometry(.11, 14, 12), new THREE.MeshBasicMaterial({ color: 0x63f0ff })); lens.position.set(0, 2.13, .17); beacon.add(lens);
  const glow = new THREE.PointLight(0x32dfff, 2.8, 11); glow.position.set(0, 2.1, .2); beacon.add(glow);
  return { group, position: base, beaconBase: beacon, door: group };
}


export function createGroundMist(scene, terrainHeight, count = 112) {
  const random = (() => { let seed = 77123; return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; })();
  const offsets = [];
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const angle = random() * Math.PI * 2;
    const radius = 8 + Math.sqrt(random()) * 49;
    const offset = { x: Math.cos(angle) * radius, z: Math.sin(angle) * radius, lift: .20 + random() * .72 };
    offsets.push(offset);
    positions[i * 3] = offset.x;
    positions[i * 3 + 1] = offset.lift;
    positions[i * 3 + 2] = offset.z;
    sizes[i] = 2.2 + random() * 3.8;
    phases[i] = random() * Math.PI * 2;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  const vertexShader = [
    'attribute float aSize;',
    'attribute float aPhase;',
    'uniform float uTime;',
    'uniform float uDensity;',
    'uniform float uDaylight;',
    'varying float vAlpha;',
    'varying float vDepthFade;',
    'varying vec3 vColor;',
    'void main() {',
    '  vec3 p = position;',
    '  p.x += sin(uTime * .11 + aPhase) * .30;',
    '  p.z += cos(uTime * .09 + aPhase * 1.6) * .24;',
    '  p.y += sin(uTime * .18 + aPhase) * .08;',
    '  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);',
    '  gl_Position = projectionMatrix * mvPosition;',
    '  gl_PointSize = clamp(aSize * (235.0 / max(1.0, -mvPosition.z)), 2.0, 112.0);',
    '  vDepthFade = 1.0 - smoothstep(82.0, 150.0, -mvPosition.z);',
    '  vAlpha = uDensity * (.82 + .18 * sin(uTime * .32 + aPhase * 2.0));',
    '  vec3 night = vec3(.19, .29, .48);',
    '  vec3 day = vec3(.56, .61, .59);',
    '  vColor = mix(night, day, uDaylight);',
    '}'
  ].join('\n');
  const fragmentShader = [
    'varying float vAlpha;',
    'varying float vDepthFade;',
    'varying vec3 vColor;',
    'void main() {',
    '  float radius = length(gl_PointCoord - vec2(.5));',
    '  float softEdge = 1.0 - smoothstep(.08, .50, radius);',
    '  float wisps = .86 + .14 * sin(gl_PointCoord.x * 23.0 + gl_PointCoord.y * 17.0);',
    '  float alpha = softEdge * wisps * vAlpha * vDepthFade * .24;',
    '  if (alpha < .004) discard;',
    '  gl_FragColor = vec4(vColor, alpha);',
    '}'
  ].join('\n');
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uDensity: { value: .12 }, uDaylight: { value: 0 } },
    vertexShader, fragmentShader,
    transparent: true, depthWrite: false, depthTest: true,
  });
  const points = new THREE.Points(geometry, material);
  points.name = 'moving-ground-mist';
  points.frustumCulled = false;
  points.renderOrder = 2;
  scene.add(points);
  let refresh = 1;
  function update(dt, player, time, density, daylight = 0) {
    material.uniforms.uTime.value = time;
    material.uniforms.uDensity.value = Math.max(0, Math.min(1, density));
    material.uniforms.uDaylight.value = Math.max(0, Math.min(1, daylight));
    refresh += dt;
    if (refresh < .32) return;
    refresh = 0;
    const array = geometry.attributes.position.array;
    for (let i = 0; i < count; i++) {
      const offset = offsets[i];
      const x = player.x + offset.x;
      const z = player.z + offset.z;
      array[i * 3] = x;
      array[i * 3 + 1] = terrainHeight(x, z) + offset.lift;
      array[i * 3 + 2] = z;
    }
    geometry.attributes.position.needsUpdate = true;
  }
  return { points, material, update, count };
}

export function createRain(scene, count = 900) {
  const positions = new Float32Array(count * 6);
  for (let i = 0; i < count; i++) {
    const x = (Math.random() - .5) * 54, y = Math.random() * 23, z = (Math.random() - .5) * 54, k = i * 6;
    positions[k] = positions[k + 3] = x; positions[k + 1] = y; positions[k + 2] = positions[k + 5] = z; positions[k + 4] = y - .5;
  }
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.LineBasicMaterial({ color: 0x8fefff, transparent: true, opacity: 0, depthWrite: false });
  const lines = new THREE.LineSegments(geometry, material); lines.frustumCulled = false; lines.visible = false; scene.add(lines);
  return {
    update(dt, player, intensity) {
      material.opacity = intensity * .42; lines.visible = intensity > .03;
      const p = geometry.attributes.position.array;
      for (let i = 0; i < count; i++) {
        const k = i * 6;
        p[k] += dt * 1.3; p[k + 1] -= dt * (15 + intensity * 6); p[k + 2] += dt * .6;
        p[k + 3] = p[k]; p[k + 5] = p[k + 2]; p[k + 4] = p[k + 1] - .5;
        if (p[k + 1] < 0) {
          p[k] = p[k + 3] = player.x + (Math.random() - .5) * 54;
          p[k + 1] = 18 + Math.random() * 6;
          p[k + 2] = p[k + 5] = player.z + (Math.random() - .5) * 54;
          p[k + 4] = p[k + 1] - .5;
        }
      }
      geometry.attributes.position.needsUpdate = true;
      lines.position.set(player.x, 0, player.z);
    },
  };
}

function createCollectible(scene, type, x, z, index) {
  const group = new THREE.Group(); const y = terrainHeight(x, z);
  const gold = new THREE.MeshStandardMaterial({ color: 0xb3a06b, roughness: .8, emissive: 0x2a210a, emissiveIntensity: .16 });
  const green = new THREE.MeshStandardMaterial({ color: type === 'herbs' ? 0x86a86a : 0x7a9b62, roughness: 1 });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(.025, .035, .42, 6), green); stem.position.y = .22; group.add(stem);
  if (type === 'berries') {
    for (let i = 0; i < 5; i++) {
      const fruit = new THREE.Mesh(new THREE.SphereGeometry(.075, 10, 8), new THREE.MeshStandardMaterial({ color: 0x6f2d35, roughness: .3 }));
      fruit.position.set(Math.cos(i * 1.26) * .14, .32 + (i % 2) * .08, Math.sin(i * 1.26) * .14); group.add(fruit);
    }
  } else {
    for (let i = 0; i < 5; i++) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(.13, 8, 6), green);
      leaf.scale.set(1.6, .38, .6); leaf.position.set(Math.cos(i * 1.26) * .16, .22 + (i % 2) * .08, Math.sin(i * 1.26) * .16);
      leaf.rotation.y = i * 1.26; group.add(leaf);
    }
  }
  const glow = new THREE.PointLight(type === 'berries' ? 0xff45b9 : 0x35dfff, .82, 3.6); glow.position.y = .45; group.add(glow);
  group.position.set(x, y + .03, z); scene.add(group);
  return { id: type + '-' + index, type: 'resource', resource: type, position: new THREE.Vector3(x, y, z), mesh: group, used: false, label: type === 'berries' ? 'СОБРАТЬ ЯГОДЫ' : 'СОБРАТЬ ЛЕСНЫЕ ТРАВЫ' };
}

function createSignal(scene, id, x, z) {
  const group = new THREE.Group(), y = terrainHeight(x, z);
  const metal = new THREE.MeshStandardMaterial({ color: 0x68746a, metalness: .72, roughness: .34 });
  const caseMat = new THREE.MeshStandardMaterial({ color: 0x414d42, metalness: .4, roughness: .5 });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x72f0ff, emissive: 0x12bfe8, emissiveIntensity: 1.75, roughness: .22 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.24, .32, .15, 10), caseMat); base.position.y = .08; group.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.055, .085, 2.1, 10), metal); pole.position.y = 1.12; pole.castShadow = true; group.add(pole);
  const device = new THREE.Mesh(new THREE.BoxGeometry(.55, .45, .32), caseMat); device.position.set(0, 2.05, 0); device.castShadow = true; group.add(device);
  const lens = new THREE.Mesh(new THREE.SphereGeometry(.115, 14, 12), lampMat); lens.position.set(0, 2.06, .19); group.add(lens);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.19, .018, 8, 24), metal); ring.position.set(0, 2.06, .19); group.add(ring);
  const point = new THREE.PointLight(0x38dfff, .75, 8); point.position.set(0, 2.1, .2); group.add(point);
  group.position.set(x, y, z); scene.add(group);
  return { id: 'signal-' + id, type: 'beacon', position: new THREE.Vector3(x, y, z), mesh: group, lens, point, activated: false, label: 'ВОССТАНОВИТЬ СИГНАЛ' };
}

function createCrate(scene, id, x, z) {
  const group = new THREE.Group(), y = terrainHeight(x, z);
  const body = new THREE.MeshStandardMaterial({ color: 0x303a52, roughness: .82, metalness: .15 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x151e35, metalness: .48, roughness: .48, emissive: 0x09112c, emissiveIntensity: .24 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.05, .72, .78), body); box.position.y = .38; box.castShadow = true; box.receiveShadow = true; group.add(box);
  for (let side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(1.08, .08, .09), dark); rail.position.set(0, .12, side * .36); group.add(rail);
    const band = new THREE.Mesh(new THREE.BoxGeometry(.07, .75, .84), dark); band.position.set(side * .34, .38, 0); group.add(band);
  }
  const mark = new THREE.Mesh(new THREE.BoxGeometry(.24, .16, .025), dark); mark.position.set(0, .52, .405); group.add(mark);
  group.position.set(x, y, z); scene.add(group);
  return { id: 'crate-' + id, type: 'crate', position: new THREE.Vector3(x, y, z), mesh: group, searched: false, label: 'ОБЫСКАТЬ ЯЩИК' };
}

export function createCampfire(scene, x, z, fuel = 260) {
  const group = new THREE.Group(), y = terrainHeight(x, z);
  const logMat = new THREE.MeshStandardMaterial({ color: 0x483124, roughness: 1 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x66685d, roughness: 1 });
  for (let i = 0; i < 4; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(.075, .095, .9, 8), logMat);
    log.position.set(Math.cos(i * Math.PI / 2) * .16, .13, Math.sin(i * Math.PI / 2) * .16);
    log.rotation.z = Math.PI / 2; log.rotation.y = i * Math.PI / 2; group.add(log);
  }
  for (let i = 0; i < 9; i++) {
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(.13, 0), stoneMat);
    stone.position.set(Math.cos(i / 9 * Math.PI * 2) * .52, .11, Math.sin(i / 9 * Math.PI * 2) * .52); group.add(stone);
  }
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffa044, transparent: true, opacity: .86 });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(.24, .92, 8), flameMat); flame.position.y = .62; group.add(flame);
  const light = new THREE.PointLight(0xffa45a, 4.2, 14); light.position.y = 1.45; group.add(light);
  group.position.set(x, y, z); scene.add(group);
  if (fuel <= 0) { flame.visible = false; light.intensity = 0; }
  return { group, position: new THREE.Vector3(x, y, z), flame, light, fuel: Math.max(0, Math.min(360, fuel)), id: 'campfire-' + Math.round(x) + '-' + Math.round(z), type: 'campfire' };
}

export function createTent(scene, x, z) {
  const group = new THREE.Group(), y = terrainHeight(x, z);
  const canvas = new THREE.MeshStandardMaterial({ color: 0x65745a, roughness: 1, side: THREE.DoubleSide });
  const poles = new THREE.MeshStandardMaterial({ color: 0x4b3927, roughness: 1 });
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.05, 2.2, 4, 1), canvas); roof.position.y = 1.1; roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 1.24); roof.castShadow = true; group.add(roof);
  for (const side of [-1, 1]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.035, .05, 2.0, 8), poles);
    pole.position.set(side * .86, 1, .02); pole.rotation.z = side * .35; group.add(pole);
  }
  const floor = new THREE.Mesh(new THREE.BoxGeometry(2.6, .06, 2.8), new THREE.MeshStandardMaterial({ color: 0x423d30, roughness: 1 }));
  floor.position.y = .04; group.add(floor); group.position.set(x, y, z); scene.add(group);
  return { group, position: new THREE.Vector3(x, y, z), id: 'tent-' + Math.round(x) + '-' + Math.round(z), type: 'tent' };
}

export function createForestWorld(scene) {
  const ground = createGround(scene);
  const trees = createTrees(scene);
  const cover = createGroundCover(scene);
  const rockWorld = createRocks(scene);
  const floorDetails = createForestFloorDetails(scene);
  const ancientTrees = createAncientTrees(scene);
  const river = createRiver(scene);
  const cabin = createCabin(scene, []);
  const interactables = [];
  const signalPoints = [[-53, -72], [58, -96], [77, 65]];
  signalPoints.forEach((p, i) => interactables.push(createSignal(scene, i, p[0], p[1])));
  const cratePoints = [[23, -8], [-72, 18], [92, -31], [-12, 92]];
  cratePoints.forEach((p, i) => interactables.push(createCrate(scene, i, p[0], p[1])));
  const random = randSeed(8871); let resourceIndex = 0;
  for (let i = 0; i < 52; i++) {
    const x = (random() - .5) * 190, z = (random() - .5) * 190;
    if (Math.hypot(x, z) < 13 || Math.abs(z - riverCenterZ(x)) < 12) continue;
    interactables.push(createCollectible(scene, random() > .44 ? 'herbs' : 'berries', x, z, resourceIndex++));
  }
  const rain = createRain(scene);
  const mist = createGroundMist(scene, terrainHeight);
  return { ...ground, ...trees, ...cover, ...rockWorld, streamChunks: [...trees.streamChunks, ...cover.streamChunks, ...rockWorld.streamChunks, ...floorDetails.streamChunks], floorDetails: floorDetails.floorDetails, ancientTrees, river, cabin, interactables, rain, mist, signalPoints };
}
