import * as THREE from 'three';

function furTexture(base, light, dark) {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d'); ctx.fillStyle = base; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8500; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    ctx.strokeStyle = Math.random() > .48 ? light : dark; ctx.globalAlpha = .12 + Math.random() * .22;
    ctx.lineWidth = .4 + Math.random() * 1.2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (Math.random() - .5) * 4, y + 3 + Math.random() * 8); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.repeat.set(2, 2); texture.anisotropy = 4;
  return texture;
}
function material(color, roughness = .9, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, ...extra });
}
function sphere(parent, mat, position, scale, rotation = [0,0,0], detail = 20) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, detail, Math.max(12, detail - 4)), mat);
  m.position.set(...position); m.scale.set(...scale); m.rotation.set(...rotation);
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
function capsule(parent, mat, radius, length, position, rotation = [0,0,0]) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 6, 12), mat);
  m.position.set(...position); m.rotation.set(...rotation); m.castShadow = true; m.receiveShadow = true;
  parent.add(m); return m;
}
function tube(parent, mat, points, radius = .025) {
  const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, radius, 7, false), mat);
  mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
function eyePair(parent, skin, eye, headWidth, headY = 0) {
  for (const side of [-1, 1]) {
    sphere(parent, skin, [side * headWidth * .83, headY + .015, -.18], [.055, .07, .04], [0, side * .2, side * -.15], 14);
    sphere(parent, eye, [side * headWidth * .78, headY + .018, -.214], [.029, .031, .018], [0, 0, 0], 14);
    sphere(parent, material(0xf1eadc, .16, { emissive: 0x302a20, emissiveIntensity: .13 }), [side * headWidth * .78 - .008, headY + .03, -.229], [.008, .009, .005], [0,0,0], 8);
  }
}
function makeLeg(root, coat, jointMat, footMat, side, z, hipY, length, radius, kind) {
  const hip = new THREE.Group(); hip.position.set(side * (kind === 'deer' ? .25 : .22), hipY, z); root.add(hip);
  capsule(hip, coat, radius, length * .55, [0, -length * .34, 0]);
  sphere(hip, coat, [0, -length * .56, 0], [radius * 1.02, radius * 1.18, radius * 1.02], [0,0,0], 12);
  const knee = new THREE.Group(); knee.position.set(0, -length * .64, 0); hip.add(knee);
  capsule(knee, jointMat, radius * .63, length * .47, [0, -length * .28, 0]);
  const foot = new THREE.Group(); foot.position.set(0, -length * .51, -.02); knee.add(foot);
  if (kind === 'deer') {
    capsule(foot, footMat, .065, .10, [0, -.055, -.035], [Math.PI / 2, 0, 0]);
    sphere(foot, footMat, [0, -.1, -.075], [.07, .055, .10], [0,0,0], 10);
  } else {
    sphere(foot, footMat, [0, -.06, -.06], [.09, .075, .14], [0,0,0], 14);
    for (let toe = -1; toe <= 1; toe++) sphere(foot, footMat, [toe * .045, -.07, -.155], [.031, .028, .045], [0,0,0], 8);
  }
  return { hip, knee, foot, side, phase: side < 0 ? 0 : Math.PI };
}

function createDeer() {
  const root = new THREE.Group(); root.name = 'wild-deer';
  const tex = furTexture('#8a6847', 'rgba(229,202,163,.42)', 'rgba(48,35,22,.34)');
  const coat = material(0xb18d66, .98, { map: tex, bumpMap: tex, bumpScale: .018 });
  const cream = material(0xe4d7bb, .98);
  const dark = material(0x4b3929, .88);
  const hoof = material(0x292722, .54);
  const antler = material(0x9a8668, .82);
  const eye = material(0x241c15, .22, { metalness: .02 });
  sphere(root, coat, [0, 1.12, .04], [.43, .43, .78], [0,0,0], 28);
  sphere(root, coat, [0, 1.16, -.48], [.37, .47, .48], [0,0,0], 24);
  sphere(root, cream, [0, .88, -.02], [.32, .20, .62], [0,0,0], 18);
  sphere(root, cream, [0, 1.16, .77], [.22, .22, .24], [0,0,0], 18);
  const neck = new THREE.Group(); neck.position.set(0, 1.32, -.61); neck.rotation.x = -.34; root.add(neck);
  capsule(neck, coat, .205, .55, [0, .28, -.18], [-.18,0,0]);
  capsule(neck, cream, .112, .37, [0, .24, -.30], [-.2,0,0]);
  const head = new THREE.Group(); head.position.set(0, .82, -.43); neck.add(head);
  sphere(head, coat, [0, .04, -.02], [.205, .19, .26], [0,0,0], 24);
  sphere(head, cream, [0, -.065, -.22], [.105, .085, .17], [.18,0,0], 18);
  sphere(head, dark, [0, -.03, -.345], [.062, .05, .055], [0,0,0], 12);
  eyePair(head, coat, eye, .205, .065);
  for (const side of [-1, 1]) {
    const ear = new THREE.Group(); ear.position.set(side * .15, .15, .06); ear.rotation.z = side * -.48; head.add(ear);
    capsule(ear, coat, .055, .21, [side * .055, .12, .015], [0,0,side * .16]);
    sphere(ear, cream, [side * .055, .13, -.035], [.032,.11,.018], [0,0,side * .16], 10);
    const base = [side * .11, .18, .02];
    tube(head, antler, [base, [side * .17,.38,.04], [side * .22,.57,.08], [side * .21,.78,.1]], .028);
    tube(head, antler, [[side * .18,.43,.05],[side * .32,.54,.02],[side * .38,.69,-.02]], .019);
    tube(head, antler, [[side * .21,.59,.08],[side * .12,.72,.1],[side * .10,.91,.14]], .018);
    tube(head, antler, [[side * .21,.59,.08],[side * .34,.75,.13],[side * .39,.88,.16]], .016);
  }
  const tail = new THREE.Group(); tail.position.set(0, 1.2, .78); tail.rotation.x = -.3; root.add(tail);
  capsule(tail, cream, .07, .17, [0, -.08, .12], [.4,0,0]);
  const legs = [];
  for (const side of [-1,1]) {
    legs.push(makeLeg(root, coat, dark, hoof, side, -.52, .91, .72, .09, 'deer'));
    legs.push(makeLeg(root, coat, dark, hoof, side, .55, .88, .70, .105, 'deer'));
  }
  return { root, legs, head, neck, tail, type: 'deer', label: 'ОЛЕНЬ', speed: 3.8, fleeRadius: 17, phase: Math.random() * 10 };
}
function createFox() {
  const root = new THREE.Group(); root.name = 'wild-fox';
  const tex = furTexture('#a65a2e', 'rgba(245,177,105,.4)', 'rgba(52,25,14,.32)');
  const orange = material(0xc8793c, .97, { map: tex, bumpMap: tex, bumpScale: .014 });
  const cream = material(0xe5d7bd, .96);
  const dark = material(0x34271f, .84);
  const black = material(0x201a17, .7);
  const eye = material(0x24170f, .16);
  sphere(root, orange, [0, .67, .04], [.29,.30,.60], [0,0,0], 24);
  sphere(root, cream, [0, .48, -.04], [.19,.16,.42], [0,0,0], 18);
  const neck = new THREE.Group(); neck.position.set(0,.72,-.4); neck.rotation.x=-.18; root.add(neck);
  capsule(neck, orange, .16, .22, [0,.17,-.12], [-.18,0,0]);
  const head = new THREE.Group(); head.position.set(0,.40,-.28); neck.add(head);
  sphere(head, orange, [0,.04,-.02], [.16,.16,.21], [0,0,0], 20);
  capsule(head, cream, .075, .16, [0,-.065,-.21], [Math.PI/2,0,0]);
  sphere(head, black, [0,-.03,-.34], [.04,.035,.045], [0,0,0], 12);
  eyePair(head, orange, eye, .158, .065);
  for (const side of [-1,1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(.095,.34,12), orange);
    ear.position.set(side*.12,.28,.02); ear.rotation.z=side*-.12; ear.castShadow=true; head.add(ear);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(.043,.22,10), cream);
    inner.position.set(side*.12,.29,-.015); inner.rotation.z=side*-.12; head.add(inner);
  }
  const tail = new THREE.Group(); tail.position.set(0,.72,.48); tail.rotation.x=.1; root.add(tail);
  capsule(tail, orange, .17, .48, [0,.02,.25], [Math.PI/2,0,0]);
  sphere(tail, cream, [0,.045,.61], [.145,.13,.18], [0,0,0], 16);
  const legs=[];
  for(const side of [-1,1]){
    legs.push(makeLeg(root,orange,dark,dark,side,-.34,.54,.42,.075,'fox'));
    legs.push(makeLeg(root,orange,dark,dark,side,.34,.52,.4,.078,'fox'));
  }
  return {root,legs,head,tail,type:'fox',label:'ЛИСА',speed:3.0,fleeRadius:13,phase:Math.random()*10};
}
function createWolf() {
  const root = new THREE.Group(); root.name = 'wild-wolf';
  const tex = furTexture('#555b55', 'rgba(207,205,186,.32)', 'rgba(22,27,24,.38)');
  const coat = material(0x85877d,.98,{map:tex,bumpMap:tex,bumpScale:.017});
  const cream = material(0xc2bba7,.98);
  const dark = material(0x343934,.9);
  const black = material(0x242520,.58);
  const eye = material(0xc0924d,.2);
  sphere(root,coat,[0,.91,.04],[.36,.36,.72],[0,0,0],26);
  sphere(root,coat,[0,1.00,-.48],[.35,.40,.42],[0,0,0],22);
  sphere(root,cream,[0,.68,-.02],[.25,.13,.55],[0,0,0],18);
  const neck=new THREE.Group();neck.position.set(0,1.05,-.57);neck.rotation.x=-.3;root.add(neck);
  capsule(neck,coat,.22,.42,[0,.23,-.16],[-.25,0,0]);
  const head=new THREE.Group();head.position.set(0,.57,-.34);neck.add(head);
  sphere(head,coat,[0,.03,-.015],[.21,.19,.25],[0,0,0],22);
  capsule(head,dark,.09,.24,[0,-.045,-.26],[Math.PI/2,0,0]);
  sphere(head,black,[0,-.015,-.42],[.06,.05,.07],[0,0,0],12);
  sphere(head,cream,[0,-.10,-.24],[.10,.075,.18],[0,0,0],14);
  eyePair(head,coat,eye,.21,.065);
  for(const side of [-1,1]){
    const ear=new THREE.Mesh(new THREE.ConeGeometry(.105,.32,12),coat);
    ear.position.set(side*.14,.25,.02);ear.rotation.z=side*-.12;ear.castShadow=true;head.add(ear);
    const inner=new THREE.Mesh(new THREE.ConeGeometry(.048,.21,10),material(0x88736a,.9));
    inner.position.set(side*.14,.26,-.012);head.add(inner);
  }
  const tail=new THREE.Group();tail.position.set(0,1,.61);tail.rotation.x=.35;root.add(tail);
  capsule(tail,coat,.11,.35,[0,-.02,.23],[Math.PI/2,0,0]);
  const legs=[];
  for(const side of [-1,1]){
    legs.push(makeLeg(root,coat,dark,black,side,-.48,.72,.58,.10,'wolf'));
    legs.push(makeLeg(root,coat,dark,black,side,.48,.70,.56,.105,'wolf'));
  }
  return {root,legs,head,tail,type:'wolf',label:'ВОЛК',speed:2.4,fleeRadius:8,phase:Math.random()*10};
}

function smoothAngle(current, target, amount) {
  const difference = Math.atan2(Math.sin(target-current), Math.cos(target-current));
  return current + difference * amount;
}
export function createWildlife(scene, terrainHeight) {
  const animals = [createDeer(), createFox(), createWolf()];
  animals[0].x = -30; animals[0].z = -22;
  animals[1].x = 43; animals[1].z = 12;
  animals[2].x = 67; animals[2].z = -40;
  for (const animal of animals) {
    animal.root.position.set(animal.x, terrainHeight(animal.x, animal.z), animal.z);
    scene.add(animal.root);
    animal.target = new THREE.Vector3(animal.x + 8, 0, animal.z - 8);
    animal.timer = 2 + Math.random() * 3;
    animal.yaw = 0;
    animal.observed = false;
  }
  function update(dt, player, elapsed) {
    for (const animal of animals) {
      const dx = animal.x - player.x, dz = animal.z - player.z;
      const distance = Math.hypot(dx, dz);
      let vx = 0, vz = 0, moving = false;
      if (distance < animal.fleeRadius) {
        const inv = 1 / Math.max(distance, .001);
        vx = dx * inv; vz = dz * inv; moving = true;
      } else {
        animal.timer -= dt;
        const targetDistance = Math.hypot(animal.target.x - animal.x, animal.target.z - animal.z);
        if (animal.timer <= 0 || targetDistance < 1.5) {
          const angle = Math.random() * Math.PI * 2, radius = 7 + Math.random() * 16;
          animal.target.set(animal.x + Math.cos(angle) * radius, 0, animal.z + Math.sin(angle) * radius);
          animal.timer = 4 + Math.random() * 7;
        }
        if (targetDistance > 1.5) {
          const inv = 1 / Math.max(targetDistance, .001);
          vx = (animal.target.x - animal.x) * inv; vz = (animal.target.z - animal.z) * inv;
          moving = Math.random() > .0008;
        }
      }
      const speed = distance < animal.fleeRadius ? animal.speed : animal.speed * .34;
      if (moving) {
        animal.x += vx * speed * dt; animal.z += vz * speed * dt;
        animal.yaw = smoothAngle(animal.yaw, Math.atan2(-vx,-vz), Math.min(1,dt*5));
      }
      animal.root.position.set(animal.x, terrainHeight(animal.x, animal.z), animal.z);
      animal.root.rotation.y = animal.yaw;
      const stride = moving ? Math.sin(elapsed * (distance < animal.fleeRadius ? 10 : 5) + animal.phase) : 0;
      for (let i=0;i<animal.legs.length;i++) {
        const leg=animal.legs[i], wave=Math.sin(elapsed*(distance < animal.fleeRadius ? 10 : 5)+leg.phase+animal.phase);
        leg.hip.rotation.x = wave * (distance < animal.fleeRadius ? .55 : .20) * (moving ? 1 : .08);
        leg.knee.rotation.x = Math.max(0,-wave) * .28 * (moving ? 1 : .08);
      }
      animal.tail.rotation.x = Math.sin(elapsed*2+animal.phase)*.18 + (animal.type==='fox'?.18:.25);
      animal.head.rotation.x = Math.sin(elapsed*1.1+animal.phase)*.025 + (distance < animal.fleeRadius ? -.08 : .015);
      animal.root.position.y += Math.abs(stride) * .018;
    }
  }
  return { animals, update };
}
