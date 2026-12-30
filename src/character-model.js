import * as THREE from 'three';

// Field operative: continuous, smoothly lofted anatomical meshes with
// layered cloth, stitched seams and fitted equipment. Forward is -Z.
function makeFabricTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#777d62';
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 3) {
    ctx.fillStyle = 'rgba(23,31,22,.08)';
    ctx.fillRect(0, y, 512, 1);
  }
  for (let x = 0; x < 512; x += 4) {
    ctx.fillStyle = 'rgba(225,220,190,.045)';
    ctx.fillRect(x, 0, 1, 512);
  }
  for (let i = 0; i < 12000; i++) {
    const x = Math.random() * 512, y = Math.random() * 512;
    ctx.fillStyle = Math.random() > .5 ? 'rgba(235,226,194,.055)' : 'rgba(18,25,18,.09)';
    ctx.fillRect(x, y, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.anisotropy = 8;
  return texture;
}

function catmull(a, b, c, d, t) {
  const t2 = t * t, t3 = t2 * t;
  return .5 * ((2 * b) + (-a + c) * t + (2*a - 5*b + 4*c - d) * t2 + (-a + 3*b - 3*c + d) * t3);
}

export function createOperativeModel() {
  const root = new THREE.Group();
  root.name = 'field-operative-full-body';

  const fabric = makeFabricTexture();
  const jacket = new THREE.MeshStandardMaterial({ color: 0x303747, map: fabric, emissive: 0x071b2b, emissiveIntensity: .24, roughness: .82, metalness: .12 });
  const jacketShade = new THREE.MeshStandardMaterial({ color: 0x151e2e, map: fabric, emissive: 0x080d22, emissiveIntensity: .12, roughness: .9 });
  const jacketEdge = new THREE.MeshStandardMaterial({ color: 0x0b1422, roughness: .9 });
  const trousers = new THREE.MeshStandardMaterial({ color: 0x252d3b, map: fabric, roughness: .92 });
  const trouserShade = new THREE.MeshStandardMaterial({ color: 0x121c2c, map: fabric, roughness: .94 });
  const webbing = new THREE.MeshStandardMaterial({ color: 0x101827, roughness: .9 });
  const packMaterial = new THREE.MeshStandardMaterial({ color: 0x202b3c, map: fabric, emissive: 0x071523, emissiveIntensity: .2, roughness: .9 });
  const leather = new THREE.MeshStandardMaterial({ color: 0x232b38, roughness: .86 });
  const bootMaterial = new THREE.MeshStandardMaterial({ color: 0x1a2432, roughness: .78 });
  const soleMaterial = new THREE.MeshStandardMaterial({ color: 0x080e18, roughness: .98 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xb98267, roughness: .68 });
  const skinShade = new THREE.MeshStandardMaterial({ color: 0x98684f, roughness: .75 });
  const hair = new THREE.MeshStandardMaterial({ color: 0x29251f, roughness: .88 });
  const hairLight = new THREE.MeshStandardMaterial({ color: 0x41372d, roughness: .9 });
  const glove = new THREE.MeshStandardMaterial({ color: 0x111b2a, roughness: .9 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x89958a, metalness: .55, roughness: .38 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x242b27, metalness: .35, roughness: .58 });
  const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xe1d8c8, roughness: .36 });
  const iris = new THREE.MeshStandardMaterial({ color: 0x534537, roughness: .24 });
  const pupil = new THREE.MeshStandardMaterial({ color: 0x171715, roughness: .18 });
  const lip = new THREE.MeshStandardMaterial({ color: 0x855848, roughness: .75 });
  const techCyan = new THREE.MeshStandardMaterial({ color: 0x72efff, emissive: 0x15dfff, emissiveIntensity: 2.1, metalness: .35, roughness: .28 });
  const techPink = new THREE.MeshStandardMaterial({ color: 0xff83d2, emissive: 0xd51b94, emissiveIntensity: 1.55, metalness: .3, roughness: .34 });


  function addMesh(parent, geometry, material, position = [0,0,0], rotation = [0,0,0], scale = [1,1,1]) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.rotation.set(...rotation);
    mesh.scale.set(...scale);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Smooth elliptical cross-section loft. The rings are interpolated so that
  // torso, face and limbs are continuous volumes rather than stacks of balls.
  function loft(parent, sections, material, radial = 32, steps = 6) {
    const rings = [];
    for (let i = 0; i < sections.length - 1; i++) {
      const p0 = sections[Math.max(0, i - 1)];
      const p1 = sections[i];
      const p2 = sections[i + 1];
      const p3 = sections[Math.min(sections.length - 1, i + 2)];
      for (let j = 0; j < steps; j++) {
        const t = j / steps;
        rings.push(p1.map((value, k) => catmull(p0[k], value, p2[k], p3[k], t)));
      }
    }
    rings.push([...sections[sections.length - 1]]);
    const positions = [], uvs = [], indices = [];
    for (let r = 0; r < rings.length; r++) {
      const [y, cx, cz, rx, rz] = rings[r];
      for (let k = 0; k <= radial; k++) {
        const angle = k / radial * Math.PI * 2;
        positions.push(cx + Math.cos(angle) * Math.max(.001, rx), y, cz + Math.sin(angle) * Math.max(.001, rz));
        uvs.push(k / radial, r / (rings.length - 1));
      }
    }
    const row = radial + 1;
    for (let r = 0; r < rings.length - 1; r++) {
      for (let k = 0; k < radial; k++) {
        const a = r * row + k, b = a + 1, c = a + row, d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
    const bottom = positions.length / 3;
    positions.push(rings[0][1], rings[0][0], rings[0][2]);
    uvs.push(.5, 0);
    const top = positions.length / 3;
    positions.push(rings[rings.length - 1][1], rings[rings.length - 1][0], rings[rings.length - 1][2]);
    uvs.push(.5, 1);
    for (let k = 0; k < radial; k++) {
      indices.push(bottom, k + 1, k);
      const last = (rings.length - 1) * row;
      indices.push(top, last + k, last + k + 1);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return addMesh(parent, geometry, material);
  }

  function curve(parent, points, material, radius = .006, tubular = 36) {
    const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    return addMesh(parent, new THREE.TubeGeometry(path, tubular, radius, 8, false), material);
  }

  function roundedPanel(parent, material, x, y, z, width, height, depth = .012, radius = .025) {
    const w = width / 2, h = height / 2, r = Math.min(radius, w * .8, h * .8);
    const shape = new THREE.Shape();
    shape.moveTo(-w + r, -h);
    shape.lineTo(w - r, -h); shape.quadraticCurveTo(w, -h, w, -h + r);
    shape.lineTo(w, h - r); shape.quadraticCurveTo(w, h, w - r, h);
    shape.lineTo(-w + r, h); shape.quadraticCurveTo(-w, h, -w, h - r);
    shape.lineTo(-w, -h + r); shape.quadraticCurveTo(-w, -h, -w + r, -h);
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth, bevelEnabled: true, bevelSegments: 3, steps: 1,
      bevelSize: .003, bevelThickness: .003, curveSegments: 8
    });
    geometry.translate(0, 0, -depth / 2);
    return addMesh(parent, geometry, material, [x,y,z]);
  }

  function oval(parent, material, pos, scale, rotation = [0,0,0], segments = 24) {
    return addMesh(parent, new THREE.SphereGeometry(1, segments, Math.max(12, Math.floor(segments * .7))), material, pos, rotation, scale);
  }

  // Legs and boots: shaped thigh/calf volumes, articulated knees, ankle and toe.
  const legs = [];
  for (const side of [-1, 1]) {
    const hip = new THREE.Group();
    hip.name = side < 0 ? 'operative-leg-left' : 'operative-leg-right';
    hip.position.set(side * .115, .99, 0);
    root.add(hip);
    loft(hip, [
      [-.43, side * -.012, .002, .073, .085],
      [-.36, side * -.012, 0, .083, .098],
      [-.25, side * -.006, .002, .105, .116],
      [-.12, 0, .004, .112, .119],
      [.02, 0, 0, .105, .108]
    ], trousers, 32, 7);

    const cargo = new THREE.Group();
    cargo.position.set(side * .075, -.18, -.004);
    cargo.rotation.z = side * -.025;
    hip.add(cargo);
    loft(cargo, [
      [-.105, 0, 0, .055, .066],
      [-.075, 0, -.004, .066, .075],
      [.045, 0, -.004, .067, .078],
      [.085, 0, 0, .055, .066]
    ], trouserShade, 24, 5);
    roundedPanel(cargo, trousers, 0, .015, -.069, .105, .12, .012, .018);
    curve(cargo, [[-.043,.065,-.078],[0,.068,-.079],[.043,.065,-.078]], jacketShade, .0025, 16);

    const knee = new THREE.Group();
    knee.name = 'operative-knee';
    knee.position.set(0, -.41, 0);
    hip.add(knee);
    loft(knee, [
      [-.39, 0, .008, .058, .065],
      [-.31, 0, 0, .069, .072],
      [-.19, 0, -.002, .078, .083],
      [-.07, 0, 0, .078, .086],
      [.02, 0, 0, .082, .088]
    ], trousers, 30, 6);
    loft(knee, [
      [-.105, 0, -.068, .061, .012],
      [-.065, 0, -.079, .072, .017],
      [.015, 0, -.079, .071, .017],
      [.07, 0, -.066, .061, .011]
    ], trouserShade, 28, 5);
    curve(knee, [[-.047,.04,-.091],[0,.046,-.098],[.047,.04,-.091]], jacket, .003, 16);

    const boot = new THREE.Group();
    boot.name = 'operative-boot';
    boot.position.set(0, -.36, -.018);
    knee.add(boot);
    loft(boot, [
      [-.205, 0, -.07, .08, .15],
      [-.182, 0, -.07, .088, .16],
      [-.145, 0, -.055, .09, .16],
      [-.085, 0, -.025, .082, .13],
      [-.018, 0, 0, .069, .085]
    ], bootMaterial, 32, 7);
    loft(boot, [
      [-.215, 0, -.07, .084, .153],
      [-.207, 0, -.07, .09, .16],
      [-.193, 0, -.07, .091, .16]
    ], soleMaterial, 32, 4);
    for (let i = 0; i < 4; i++) {
      curve(boot, [[-.055,-.115 + i*.022,-.111 + i*.009],[0,-.112 + i*.022,-.133 + i*.009],[.055,-.115 + i*.022,-.111 + i*.009]], leather, .003, 12);
    }
    curve(boot, [[-.072,-.018,-.035],[0,-.012,-.086],[.072,-.018,-.035]], darkMetal, .003, 18);
    legs.push({ hip, knee, boot });
  }

  // Main jacket and abdomen are a single continuous custom mesh.
  const torso = new THREE.Group();
  torso.name = 'operative-torso';
  torso.position.y = .98;
  root.add(torso);
  loft(torso, [
    [-.02, 0, .008, .16, .12],
    [.06, 0, .006, .19, .13],
    [.17, 0, .002, .155, .112],
    [.29, 0, 0, .15, .112],
    [.42, 0, .002, .18, .13],
    [.55, 0, .002, .215, .145],
    [.68, 0, .008, .222, .14],
    [.68, 0, .01, .17, .118],
    [.72, 0, .01, .105, .085]
  ], jacket, 40, 7);
  const chest = torso.children[0];
  // Lower jacket seam and a fitted waist panel.
  curve(torso, [[-.15,.12,-.04],[-.11,.08,-.105],[0,.065,-.132],[.11,.08,-.105],[.15,.12,-.04]], jacketShade, .005, 32);
  const belt = addMesh(torso, new THREE.TorusGeometry(.158, .019, 10, 48), leather, [0,.17,0], [Math.PI/2,0,0], [1,.72,1]);
  const beltEdge = addMesh(torso, new THREE.TorusGeometry(.158, .004, 6, 48), darkMetal, [0,.17,0], [Math.PI/2,0,0], [1,.72,1]);
  roundedPanel(torso, darkMetal, 0, .17, -.133, .067, .058, .018, .012);
  roundedPanel(torso, metal, 0, .17, -.146, .035, .026, .008, .006);

  // Front zipper, storm flap, chest pockets and reinforced seams.
  curve(torso, [[0,.24,-.116],[0,.36,-.145],[0,.51,-.154],[0,.68,-.126],[0,.76,-.084]], darkMetal, .0045, 36);
  curve(torso, [[.009,.24,-.118],[.009,.36,-.147],[.009,.51,-.156],[.009,.68,-.128],[.009,.76,-.086]], metal, .0018, 32);
  for (const side of [-1, 1]) {
    const px = side * .105;
    roundedPanel(torso, jacketShade, px, .49, -.135, .12, .15, .018, .018);
    roundedPanel(torso, jacket, px, .495, -.148, .108, .13, .012, .016);
    roundedPanel(torso, jacketShade, px, .575, -.151, .116, .045, .014, .012);
    curve(torso, [[px-.043,.43,-.158],[px-.043,.49,-.16],[px-.043,.55,-.159]], webbing, .002, 12);
    curve(torso, [[px+.043,.43,-.158],[px+.043,.49,-.16],[px+.043,.55,-.159]], webbing, .002, 12);
    oval(torso, metal, [px,.575,-.165], [.008,.008,.004], [0,0,0], 12);
    curve(torso, [[side*.14,.74,-.08],[side*.20,.69,-.105],[side*.218,.57,-.12],[side*.19,.43,-.13]], jacketShade, .006, 24);
    // Shoulder epaulet and a curved seam following the sleeve join.
    roundedPanel(torso, jacketShade, side*.16, .72, -.075, .11, .055, .012, .018).rotation.z = side * -.18;
  }
  // Collar wraps close to the neck instead of leaving a long exposed tube.
  const collar = addMesh(torso, new THREE.TorusGeometry(.083, .019, 12, 40), jacketShade, [0,.69,.002], [Math.PI/2,0,0], [1,.84,1]);
  curve(torso, [[-.075,.68,-.04],[-.05,.65,-.082],[0,.64,-.09],[.05,.65,-.082],[.075,.68,-.04]], jacket, .008, 24);

  // Small illuminated techwear trims keep the silhouette readable in the neon rain.
  curve(torso,[[-.18,.69,-.075],[-.19,.55,-.12],[-.175,.42,-.126]],techCyan,.0055,22);
  curve(torso,[[.18,.69,-.075],[.19,.55,-.12],[.175,.42,-.126]],techPink,.0055,22);
  curve(torso,[[-.115,.72,-.085],[-.07,.745,-.095],[0,.75,-.098],[.07,.745,-.095],[.115,.72,-.085]],techCyan,.004,28);
  roundedPanel(torso,techCyan,-.164,.72,-.116,.024,.062,.008,.008);
  roundedPanel(torso,techPink,.164,.72,-.116,.024,.062,.008,.008);
    // Belt pouches and utility loops are soft, rounded forms, not square boxes.
  for (const side of [-1, 1]) {
    const pouch = new THREE.Group();
    pouch.position.set(side*.17,.105,-.004);
    torso.add(pouch);
    loft(pouch, [
      [-.075,0,0,.043,.055],
      [-.052,0,-.005,.055,.068],
      [.035,0,-.005,.057,.07],
      [.065,0,0,.045,.056]
    ], packMaterial, 24, 5);
    roundedPanel(pouch, jacketShade, 0,.015,-.062,.082,.067,.012,.016);
    curve(pouch,[[-.03,.039,-.07],[0,.041,-.074],[.03,.039,-.07]], leather,.0025,12);
  }

  // Backpack: rounded shell, padded side pockets and curved shoulder straps.
  const backpack = new THREE.Group();
  backpack.name = 'field-pack';
  backpack.position.set(0,1.34,.145);
  root.add(backpack);
  loft(backpack, [
    [-.28,0,.018,.145,.085],
    [-.24,0,.012,.177,.105],
    [-.12,0,0,.188,.112],
    [.08,0,0,.181,.108],
    [.23,0,.012,.15,.09],
    [.28,0,.02,.10,.065]
  ], packMaterial, 36, 6);
  for (const side of [-1,1]) {
    const sidePocket = new THREE.Group();
    sidePocket.position.set(side*.155,-.02,.015);
    backpack.add(sidePocket);
    loft(sidePocket, [
      [-.14,0,0,.04,.05],[-.10,0,-.005,.055,.064],
      [.03,0,-.005,.055,.065],[.11,0,0,.04,.05]
    ], jacketShade, 24, 5);
    curve(backpack,[[side*.1,.23,-.075],[side*.15,.13,-.09],[side*.16,-.10,-.088],[side*.1,-.25,-.07]],webbing,.018,28);
    curve(backpack,[[side*.10,.23,-.076],[side*.13,.10,-.103],[side*.14,-.09,-.10]],leather,.003,18);
  }
  curve(backpack,[[-.13,.17,-.075],[0,.19,-.092],[.13,.17,-.075]],webbing,.012,24);
  roundedPanel(backpack, jacketShade, 0,-.13,-.094,.16,.13,.018,.028);
  curve(backpack,[[-.068,-.19,-.108],[0,-.205,-.113],[.068,-.19,-.108]],leather,.004,18);

  // Shoulder and forearm meshes retain pivots for animation and first-person use.
  const arms = [];
  for (const side of [-1,1]) {
    const shoulder = new THREE.Group();
    shoulder.name = side < 0 ? 'operative-arm-left' : 'operative-arm-right';
    shoulder.position.set(side*.225,1.56,0);
    root.add(shoulder);
    loft(shoulder, [
      [-.355,0,.004,.049,.052],
      [-.30,0,0,.057,.059],
      [-.20,0,-.003,.072,.071],
      [-.10,0,0,.082,.079],
      [.015,0,0,.09,.083]
    ], jacket, 32, 7);
    curve(shoulder,[[-.04,-.12,-.055],[-.062,-.20,-.048],[-.05,-.28,-.045]],jacketShade,.004,18);
    const elbow = new THREE.Group();
    elbow.position.set(0,-.32,0);
    shoulder.add(elbow);
    loft(elbow, [
      [-.315,0,-.018,.043,.047],
      [-.25,0,-.015,.052,.055],
      [-.16,0,-.009,.061,.064],
      [-.07,0,-.004,.061,.061],
      [.035,0,0,.056,.055]
    ], jacket, 32, 7);
    curve(elbow,[[-.047,-.08,-.055],[-.054,-.18,-.061],[-.035,-.27,-.052]],jacketShade,.0035,16);

    const wrist = addMesh(elbow,new THREE.TorusGeometry(.047,.009,8,24),glove,[0,-.275,-.014],[Math.PI/2,0,0],[1,.88,1]);
    const hand = new THREE.Group();
    hand.position.set(0,-.315,-.018);
    elbow.add(hand);
    loft(hand, [
      [-.105,0,-.008,.038,.029],
      [-.08,0,-.005,.047,.034],
      [-.025,0,0,.049,.038],
      [.028,0,.002,.038,.031]
    ], glove, 28, 5);
    // Individually shaped fingers with curved joints and a thumb.
    const fingers = [];
    for (let i=0;i<4;i++) {
      const fx = (i-1.5)*.019;
      const length = .064 + (1-Math.abs(i-1.5))*.012;
      const path = [[fx,-.025,-.025],[fx*1.05,-.052,-.035],[fx*1.12,-.081,-.04],[fx*1.08,-.025-length,-.035]];
      fingers.push(curve(hand,path,glove,.009,12));
      curve(hand,[[fx,-.052,-.037],[fx*1.08,-.057,-.043]],jacketShade,.0018,8);
    }
    curve(hand,[[-side*.038,-.008,-.006],[-side*.062,-.035,-.025],[-side*.058,-.065,-.036]],glove,.012,14);
    addMesh(hand,new THREE.TorusGeometry(.043,.005,6,24),jacketShade,[0,.012,-.001],[Math.PI/2,0,0],[1,.72,1]);
    arms.push({ shoulder, elbow, hand, fingers, side });
  }

  // No separate neck mesh: the head is seated directly into the jacket collar.

  // Head has a jaw, cheekbones and skull profile rather than a round sphere.
  const head = new THREE.Group();
  head.name = 'operative-head';
  head.position.set(0,1.82,-.004);
  root.add(head);
  loft(head, [
    [-.15,0,-.012,.046,.059],
    [-.125,0,-.018,.069,.076],
    [-.075,0,-.008,.092,.091],
    [-.015,0,0,.104,.102],
    [.06,0,.006,.104,.103],
    [.12,0,.012,.088,.09],
    [.155,0,.014,.055,.06],
    [.165,0,.014,.02,.025]
  ], skin, 40, 8);

  // Ears follow the skull profile and have a small recessed inner contour.
  for (const side of [-1,1]) {
    loft(head, [
      [-.055,side*.101,.002,.009,.019],
      [-.025,side*.112,0,.018,.028],
      [.018,side*.111,0,.019,.03],
      [.055,side*.099,.004,.009,.018]
    ], skin, 20, 5);
    curve(head,[[side*.112,-.032,-.01],[side*.126,.005,-.017],[side*.114,.036,-.013]],skinShade,.003,12);
    // Socket, eyelid, iris and pupil sit on the front (-Z) face.
    oval(head,skinShade,[side*.041,.014,-.084],[.026,.018,.012],[0,0,side*.06]);
    oval(head,eyeWhite,[side*.041,.014,-.094],[.018,.011,.006]);
    oval(head,iris,[side*.041,.014,-.099],[.008,.009,.003]);
    oval(head,pupil,[side*.041,.014,-.101],[.004,.006,.002], [0,0,0], 16);
    curve(head,[[side*.067,.04,-.09],[side*.041,.048,-.101],[side*.016,.04,-.094]],hair,.006,14);
    curve(head,[[side*.067,-.006,-.09],[side*.041,-.012,-.099],[side*.016,-.006,-.094]],skinShade,.002,12);
    // Hair temples, sideburns and a sculpted brow.
    loft(head,[
      [-.07,side*.088,.025,.018,.028],
      [-.015,side*.101,.019,.022,.033],
      [.055,side*.09,.018,.014,.023]
    ],hair,20,4);
    curve(head,[[side*.015,.058,-.09],[side*.042,.068,-.089],[side*.071,.056,-.079]],hairLight,.007,16);
  }

  // Nose bridge and tip are one tapered loft projecting from the face.
  loft(head,[
    [-.047,0,-.092,.009,.012],
    [-.018,0,-.103,.011,.02],
    [.014,0,-.112,.012,.025],
    [.044,0,-.098,.009,.016]
  ],skin,24,6);
  for (const side of [-1,1]) oval(head,skinShade,[side*.012,-.038,-.111],[.004,.003,.003],[0,0,0],12);
  curve(head,[[-.025,-.075,-.09],[0,-.081,-.103],[.025,-.075,-.09]],lip,.0035,16);
  curve(head,[[0,-.052,-.101],[0,-.068,-.105]],skinShade,.002,8);

  // Short layered hair cap with a natural hairline and swept crown.
  const scalp = new THREE.SphereGeometry(1,40,24,0,Math.PI*2,0,Math.PI*.58);
  addMesh(head,scalp,hair,[0,.055,.014],[0,0,0],[.105,.112,.103]);
  curve(head,[[-.09,.045,-.035],[-.064,.075,-.065],[0,.088,-.083],[.064,.075,-.065],[.09,.045,-.035]],hairLight,.007,28);
  for(let i=0;i<5;i++){
    const x=-.05+i*.025;
    curve(head,[[x,.105,.005],[x+.012,.138,-.005],[x+.025,.145,.012]],hairLight,.003,12);
  }

  // Shoulder radio, rounded canister, knobs and antenna.
  const radio = new THREE.Group();
  radio.position.set(-.19,1.48,-.045);
  root.add(radio);
  loft(radio,[
    [-.065,0,0,.033,.026],
    [-.045,0,-.006,.043,.034],
    [.045,0,-.006,.043,.034],
    [.065,0,0,.033,.026]
  ],darkMetal,24,4);
  roundedPanel(radio, darkMetal, 0,.008,-.035,.048,.052,.01,.012);
  oval(radio,metal,[.012,.026,-.044],[.006,.008,.004]);
  curve(radio,[[-.018,.05,0],[-.025,.105,.01],[-.03,.14,.015]],metal,.003,14);
  oval(radio,darkMetal,[-.03,.145,.015],[.007,.007,.007], [0,0,0],12);

  // Every object remains a real shaded mesh with smooth normals.
  root.traverse(object => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
    object.frustumCulled = true;
    if (object.geometry?.isBufferGeometry && !object.geometry.attributes.normal) object.geometry.computeVertexNormals();
  });

  function update(time = 0) {
    const t = Number.isFinite(time) ? time : 0;
    const breath = Math.sin(t * 1.35) * .004;
    chest.scale.y = 1 + breath;
    torso.rotation.x = Math.sin(t * .55) * .006;
    head.rotation.y = Math.sin(t * .42) * .025;
    head.rotation.x = Math.sin(t * .8) * .008;
    arms[0].shoulder.rotation.z = -.018 + Math.sin(t * .9) * .008;
    arms[1].shoulder.rotation.z = .018 - Math.sin(t * .9) * .008;
    arms[0].elbow.rotation.x = .02 + Math.sin(t * .7) * .006;
    arms[1].elbow.rotation.x = .02 - Math.sin(t * .7) * .006;
    return root;
  }

  update(0);
  return { group: root, update, parts: { torso, head, arms, legs, backpack } };
}
