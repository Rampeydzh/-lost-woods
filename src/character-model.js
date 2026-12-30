import * as THREE from 'three';

// Full-body field operative used by the title-screen character stage.
// The playable first-person arms/body remain in player-body.js; this model
// gives the menu a complete, proportioned character with layered equipment.
function fabricTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#777d62';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8500; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    ctx.fillStyle = Math.random() > .5 ? 'rgba(224,220,190,.10)' : 'rgba(28,37,27,.13)';
    ctx.fillRect(x, y, 1 + Math.random() * 1.5, 1 + Math.random() * 2.5);
  }
  for (let y = 0; y < 256; y += 4) {
    ctx.fillStyle = 'rgba(25,31,23,.07)';
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = 4;
  return tex;
}

export function createOperativeModel() {
  const root = new THREE.Group();
  root.name = 'field-operative-full-body';

  const cloth = fabricTexture();
  const jacket = new THREE.MeshStandardMaterial({ color: 0x777b60, map: cloth, bumpMap: cloth, bumpScale: .012, roughness: .96 });
  const jacketDark = new THREE.MeshStandardMaterial({ color: 0x424a3c, map: cloth, roughness: 1 });
  const pants = new THREE.MeshStandardMaterial({ color: 0x62694f, map: cloth, bumpMap: cloth, bumpScale: .01, roughness: .98 });
  const pantsDark = new THREE.MeshStandardMaterial({ color: 0x3d4436, roughness: 1 });
  const webbing = new THREE.MeshStandardMaterial({ color: 0x252c27, roughness: .95 });
  const packMat = new THREE.MeshStandardMaterial({ color: 0x39483b, map: cloth, bumpMap: cloth, bumpScale: .012, roughness: 1 });
  const leather = new THREE.MeshStandardMaterial({ color: 0x45372a, roughness: .84 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x44382c, roughness: .78 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x171916, roughness: .96 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xb98568, roughness: .72 });
  const glove = new THREE.MeshStandardMaterial({ color: 0x343b32, roughness: .92 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x7e8980, metalness: .68, roughness: .38 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x161b18, roughness: .82 });
  const eye = new THREE.MeshStandardMaterial({ color: 0x211b16, roughness: .22 });
  const lens = new THREE.MeshStandardMaterial({ color: 0x7f9782, metalness: .55, roughness: .28 });

  const sphere = new THREE.SphereGeometry(1, 24, 18);
  function add(parent, geometry, material, pos, scale = [1, 1, 1], rot = [0, 0, 0]) {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(...pos);
    m.scale.set(...scale);
    m.rotation.set(...rot);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function ball(parent, material, pos, scale, rot) {
    return add(parent, sphere, material, pos, scale, rot);
  }
  function capsule(parent, material, radius, length, pos, rot = [0, 0, 0], scale = [1, 1, 1]) {
    return add(parent, new THREE.CapsuleGeometry(radius, length, 7, 18), material, pos, scale, rot);
  }
  function bar(parent, material, size, pos, rot = [0, 0, 0]) {
    return add(parent, new THREE.BoxGeometry(...size), material, pos, [1, 1, 1], rot);
  }

  // Legs: articulated cloth trousers, shaped knees, shin panels and grounded boots.
  const legs = [];
  for (const side of [-1, 1]) {
    const hip = new THREE.Group();
    hip.name = side < 0 ? 'operative-leg-left' : 'operative-leg-right';
    hip.position.set(side * .12, .99, 0);
    root.add(hip);
    capsule(hip, pants, .105, .34, [0, -.19, 0], [0, 0, side * -.035]);
    ball(hip, pants, [side * -.018, -.23, -.018], [.104, .16, .105]);
    bar(hip, pantsDark, [.17, .19, .035], [side * -.012, -.28, -.091], [-.08, 0, side * .08]);
    const cargoPocket = new THREE.Group();
    cargoPocket.position.set(side * .105, -.17, .005);
    cargoPocket.rotation.z = side * -.08;
    hip.add(cargoPocket);
    bar(cargoPocket, pantsDark, [.045, .20, .12], [0, 0, 0]);
    bar(cargoPocket, jacketDark, [.047, .055, .124], [0, .074, -.003]);
    bar(cargoPocket, webbing, [.012, .10, .13], [side * .024, -.025, -.003]);

    const knee = new THREE.Group();
    knee.name = 'operative-knee';
    knee.position.set(0, -.39, 0);
    hip.add(knee);
    capsule(knee, pants, .073, .31, [0, -.16, 0]);
    ball(knee, pantsDark, [0, -.035, -.069], [.084, .103, .035]);
    bar(knee, jacketDark, [.09, .014, .018], [0, -.035, -.102]);

    const boot = new THREE.Group();
    boot.name = 'operative-boot';
    boot.position.set(0, -.34, -.018);
    knee.add(boot);
    capsule(boot, bootMat, .071, .16, [0, -.055, .018]);
    ball(boot, bootMat, [0, -.14, -.087], [.092, .064, .145]);
    bar(boot, soleMat, [.19, .035, .29], [0, -.196, -.06]);
    for (let i = 0; i < 4; i++) {
      bar(boot, leather, [.052, .009, .012], [0, -.065 - i * .024, -.11 + i * .033], [0, 0, 0]);
    }
    ball(boot, metal, [0, -.02, -.067], [.012, .012, .012]);
    legs.push({ hip, knee, boot });
  }

  // Pelvis, belt and a single broad jacket silhouette.
  const torso = new THREE.Group();
  torso.name = 'operative-torso';
  torso.position.y = .98;
  root.add(torso);
  capsule(torso, pants, .16, .12, [0, .04, .01], [0, 0, 0], [1.05, 1, .8]);
  const belt = add(torso, new THREE.TorusGeometry(.157, .018, 8, 32), leather, [0, .15, 0], [1, .68, 1], [Math.PI / 2, 0, 0]);
  bar(torso, metal, [.065, .055, .018], [0, .15, -.12]);
  bar(torso, dark, [.028, .034, .012], [0, .15, -.133]);
  for (const side of [-1, 1]) {
    const pouch = new THREE.Group();
    pouch.position.set(side * .17, .10, -.005);
    torso.add(pouch);
    bar(pouch, webbing, [.095, .13, .085], [0, 0, -.015]);
    bar(pouch, leather, [.098, .025, .09], [0, .045, -.016]);
    ball(pouch, metal, [0, -.055, -.064], [.012, .012, .01]);
  }

  const chest = capsule(torso, jacket, .205, .39, [0, .43, 0], [0, 0, 0], [1.13, 1, .82]);
  ball(torso, jacket, [0, .59, -.012], [.22, .15, .115]);
  ball(torso, jacketDark, [0, .20, 0], [.18, .09, .14]);
  // Front zipper, reinforced seams, chest pockets and webbing harness.
  bar(torso, webbing, [.012, .46, .014], [0, .43, -.174]);
  for (const side of [-1, 1]) {
    const pocket = new THREE.Group();
    pocket.position.set(side * .112, .43, -.154);
    pocket.rotation.z = side * -.04;
    torso.add(pocket);
    bar(pocket, jacketDark, [.13, .13, .036], [0, 0, 0]);
    bar(pocket, jacket, [.132, .027, .039], [0, .052, -.002]);
    bar(pocket, webbing, [.018, .055, .012], [side * .047, -.025, -.025]);
    bar(torso, webbing, [.038, .46, .02], [side * .105, .43, -.13], [0, 0, side * -.16]);
    ball(torso, metal, [side * .17, .60, -.08], [.035, .035, .035]);
  }
  bar(torso, metal, [.035, .055, .012], [0, .61, -.19]);
  for (let i = 0; i < 5; i++) {
    ball(torso, dark, [0, .56 - i * .075, -.184], [.009, .009, .008]);
  }
  // High collar and hood folded behind the neck.
  capsule(torso, jacketDark, .075, .08, [0, .69, .012], [0, 0, 0], [1.15, 1, .9]);
  ball(torso, packMat, [0, .76, .055], [.15, .12, .105]);

  // Backpack sits behind the torso (+Z), with straps, pockets and buckles.
  const backpack = new THREE.Group();
  backpack.name = 'field-pack';
  backpack.position.set(0, 1.33, .19);
  root.add(backpack);
  bar(backpack, packMat, [.36, .43, .19], [0, 0, .015]);
  ball(backpack, packMat, [0, .20, .02], [.19, .08, .12]);
  bar(backpack, jacketDark, [.24, .12, .21], [0, -.25, -.005]);
  for (const side of [-1, 1]) {
    bar(backpack, jacketDark, [.105, .23, .15], [side * .23, -.02, .015]);
    ball(backpack, metal, [side * .23, -.13, -.07], [.018, .018, .012]);
    bar(torso, packMat, [.055, .38, .035], [side * .16, .48, -.11], [0, 0, side * .12]);
    ball(torso, metal, [side * .14, .29, -.132], [.025, .025, .012]);
  }
  bar(backpack, webbing, [.26, .025, .02], [0, .03, -.103]);
  ball(backpack, metal, [0, .03, -.12], [.022, .022, .01]);

  // Arms have independent shoulder / elbow groups so the preview can idle naturally.
  const arms = [];
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.name = side < 0 ? 'operative-arm-left' : 'operative-arm-right';
    shoulder.position.set(side * .255, 1.59, 0);
    root.add(shoulder);
    capsule(shoulder, jacket, .079, .25, [0, -.16, 0], [0, 0, side * .08]);
    ball(shoulder, jacket, [0, -.10, -.015], [.083, .105, .084]);
    ball(shoulder, jacketDark, [0, -.285, -.004], [.071, .075, .075]);
    const elbow = new THREE.Group();
    elbow.position.set(0, -.30, 0);
    shoulder.add(elbow);
    capsule(elbow, jacket, .061, .24, [0, -.14, 0], [0, 0, side * -.05]);
    ball(elbow, jacketDark, [0, -.03, -.035], [.065, .075, .065]);
    capsule(elbow, glove, .047, .07, [0, -.31, 0]);
    const hand = new THREE.Group();
    hand.position.set(0, -.35, -.008);
    elbow.add(hand);
    ball(hand, glove, [0, -.035, -.012], [.05, .062, .038]);
    const fingers = [];
    for (let i = 0; i < 4; i++) {
      fingers.push(capsule(hand, glove, .010, .043, [side * (-.028 + i * .018), -.092, -.023]));
    }
    fingers.push(capsule(hand, glove, .012, .045, [-side * .052, -.045, -.008], [.25, 0, side * .65]));
    // Wrist cuff and small stitched glove plates.
    bar(hand, jacketDark, [.095, .035, .07], [0, .015, .005]);
    arms.push({ shoulder, elbow, hand, fingers, side });
  }

  // Fully modelled head and face; forward is -Z.
  const neck = add(root, new THREE.CylinderGeometry(.066, .078, .12, 20), skin, [0, 1.70, 0]);
  const head = new THREE.Group();
  head.name = 'operative-head';
  head.position.set(0, 1.80, -.006);
  root.add(head);
  ball(head, skin, [0, 0, 0], [.105, .145, .105]);
  ball(head, skin, [0, -.071, -.025], [.078, .067, .081]);
  // Ears, nose, eyes, eyelids and mouth create a readable human face at preview distance.
  for (const side of [-1, 1]) {
    ball(head, skin, [side * .106, -.005, 0], [.027, .045, .034]);
    ball(head, skin, [side * .043, .024, -.088], [.018, .015, .012]);
    ball(head, eye, [side * .043, .025, -.099], [.009, .009, .006]);
    capsule(head, jacketDark, .006, .032, [side * .043, .047, -.096], [0, 0, side * -.18]);
  }
  ball(head, skin, [0, -.005, -.108], [.018, .03, .025]);
  bar(head, dark, [.046, .006, .008], [0, -.076, -.094]);
  // Hood fabric frames the face without covering the eyes or muzzle.
  ball(head, jacketDark, [0, .01, .035], [.145, .17, .13]);
  ball(head, jacket, [0, .075, .026], [.14, .115, .12]);
  // Field cap and short visor.
  ball(head, packMat, [0, .115, -.005], [.13, .075, .13]);
  bar(head, jacketDark, [.26, .023, .115], [0, .087, -.10], [-.04, 0, 0]);
  bar(head, webbing, [.11, .018, .012], [0, .103, -.03]);
  // Side radio and antenna on the left shoulder.
  const radio = new THREE.Group();
  radio.position.set(-.19, 1.47, -.055);
  root.add(radio);
  bar(radio, dark, [.075, .13, .045], [0, 0, 0]);
  ball(radio, lens, [0, .025, -.027], [.018, .024, .008]);
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(.003, .004, .12, 6), metal);
  antenna.position.set(-.02, .105, 0);
  radio.add(antenna);
  const radioTop = new THREE.Mesh(new THREE.SphereGeometry(.008, 8, 6), dark);
  radioTop.position.set(-.02, .165, 0);
  radio.add(radioTop);

  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      o.frustumCulled = true;
    }
  });
  let elapsed = 0;
  function update(time = 0) {
    elapsed = Number.isFinite(time) ? time : elapsed + .016;
    const breath = Math.sin(elapsed * 1.35) * .006;
    chest.scale.y = 1 + breath;
    torso.rotation.x = Math.sin(elapsed * .55) * .008;
    head.rotation.y = Math.sin(elapsed * .42) * .045;
    head.rotation.x = Math.sin(elapsed * .8) * .012;
    arms[0].shoulder.rotation.z = -.025 + Math.sin(elapsed * .9) * .012;
    arms[1].shoulder.rotation.z = .025 - Math.sin(elapsed * .9) * .012;
    arms[0].elbow.rotation.x = .035 + Math.sin(elapsed * .7) * .008;
    arms[1].elbow.rotation.x = .035 - Math.sin(elapsed * .7) * .008;
    return root;
  }
  update(0);
  return { group: root, update, parts: { torso, head, arms, legs, backpack, neck } };
}
