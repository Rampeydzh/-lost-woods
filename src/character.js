import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const CHARACTER_URL = 'https://tevy.dev/models/casual-walker/v1/lod0.glb';
const UP = new THREE.Vector3(0, 1, 0);

function mesh(parent, geometry, material, position, scale = [1, 1, 1], rotation = [0, 0, 0]) {
  const value = new THREE.Mesh(geometry, material);
  value.position.set(...position); value.scale.set(...scale); value.rotation.set(...rotation);
  value.castShadow = true; value.receiveShadow = true; parent.add(value); return value;
}
function makeFlashlight(parent) {
  const group = new THREE.Group(); group.name = 'hand-flashlight';
  const black = new THREE.MeshStandardMaterial({ color: 0x202923, metalness: .58, roughness: .34 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x101613, roughness: .9 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x84918a, metalness: .78, roughness: .3 });
  const lens = new THREE.MeshStandardMaterial({ color: 0xffefc6, emissive: 0xffd88a, emissiveIntensity: 1.6, roughness: .18 });
  mesh(group, new THREE.CylinderGeometry(.028, .035, .25, 16), black, [0, 0, 0]);
  mesh(group, new THREE.CylinderGeometry(.06, .055, .075, 20), rubber, [0, -.14, 0]);
  mesh(group, new THREE.CylinderGeometry(.064, .064, .026, 24), metal, [0, -.185, 0]);
  mesh(group, new THREE.CircleGeometry(.051, 24), lens, [0, -.202, 0], [1, 1, 1], [0, 0, 0]);
  mesh(group, new THREE.CylinderGeometry(.023, .023, .035, 12), rubber, [0, .14, 0]);
  group.rotation.x = Math.PI / 2;
  group.position.set(.015, -.015, .035);
  parent.add(group);
  return group;
}
function addBackpack(parent, position = [0, 0, 0]) {
  const Backpack = new THREE.Group(); Backpack.name = 'Backpack';
  Backpack.position.set(...position);
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d'); ctx.fillStyle = '#485440'; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) { ctx.fillStyle = i % 2 ? 'rgba(10,18,12,.13)' : 'rgba(205,198,159,.10)'; ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
  const fabric = new THREE.MeshStandardMaterial({ color: 0x9bac7e, map: tex, roughness: .98 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x252d26, roughness: .95 });
  mesh(Backpack, new THREE.BoxGeometry(.38, .46, .19), fabric, [0, 0, 0]);
  mesh(Backpack, new THREE.BoxGeometry(.29, .15, .055), dark, [0, -.25, -.015]);
  mesh(Backpack, new THREE.BoxGeometry(.30, .09, .20), fabric, [0, .25, 0]);
  for (const side of [-1, 1]) {
    mesh(Backpack, new THREE.BoxGeometry(.075, .27, .11), dark, [side * .225, -.02, .025]);
    mesh(Backpack, new THREE.BoxGeometry(.045, .43, .03), dark, [side * .15, .01, -.1]);
    mesh(Backpack, new THREE.BoxGeometry(.03, .075, .02), dark, [side * .15, -.11, -.12]);
  }
  parent.add(Backpack); return Backpack;
}

export function createFallbackCharacter() {
  const root = new THREE.Group(); root.name = 'field-operative-fallback';
  const skin = new THREE.MeshStandardMaterial({ color: 0xb98669, roughness: .78 });
  const jacket = new THREE.MeshStandardMaterial({ color: 0x4e6047, roughness: .94 });
  const jacketDark = new THREE.MeshStandardMaterial({ color: 0x2f4033, roughness: 1 });
  const pants = new THREE.MeshStandardMaterial({ color: 0x343d36, roughness: .98 });
  const boot = new THREE.MeshStandardMaterial({ color: 0x302a23, roughness: .86 });
  const hair = new THREE.MeshStandardMaterial({ color: 0x28241f, roughness: .96 });
  const glove = new THREE.MeshStandardMaterial({ color: 0x252c27, roughness: .92 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x87918a, metalness: .66, roughness: .35 });
  const torso = new THREE.Group(); torso.position.y = .98; root.add(torso);
  mesh(torso, new THREE.CapsuleGeometry(.235, .39, 8, 20), jacket, [0, .37, 0], [1, 1, .82]);
  mesh(torso, new THREE.BoxGeometry(.40, .26, .27), jacket, [0, .29, 0]);
  mesh(torso, new THREE.CylinderGeometry(.18, .19, .12, 20), pants, [0, .04, 0]);
  mesh(torso, new THREE.BoxGeometry(.018, .46, .012), metal, [0, .39, -.195]);
  for (const side of [-1, 1]) {
    mesh(torso, new THREE.BoxGeometry(.13, .15, .05), jacketDark, [side * .125, .42, -.17]);
    mesh(torso, new THREE.BoxGeometry(.12, .07, .06), jacket, [side * .125, .49, -.17]);
    mesh(torso, new THREE.BoxGeometry(.075, .16, .09), jacketDark, [side * .195, .18, -.02]);
  }
  const head = new THREE.Group(); head.position.set(0, 1.81, 0); root.add(head);
  mesh(head, new THREE.SphereGeometry(.125, 24, 18), skin, [0, 0, 0], [1, 1.18, .92]);
  mesh(head, new THREE.SphereGeometry(.127, 20, 14, 0, Math.PI * 2, 0, Math.PI * .56), hair, [0, .055, .01], [1.03, 1.08, .98]);
  mesh(head, new THREE.BoxGeometry(.18, .045, .045), jacketDark, [0, -.1, -.09]);
  for (const side of [-1, 1]) mesh(head, new THREE.SphereGeometry(.012, 8, 6), hair, [side * .043, .015, -.108]);
  const legs = [];
  for (const side of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(side * .12, .98, 0); root.add(hip);
    mesh(hip, new THREE.CapsuleGeometry(.105, .39, 7, 14), pants, [0, -.22, 0]);
    const knee = new THREE.Group(); knee.position.set(0, -.43, 0); hip.add(knee);
    mesh(knee, new THREE.CapsuleGeometry(.074, .33, 6, 12), pants, [0, -.17, 0]);
    mesh(knee, new THREE.BoxGeometry(.18, .10, .10), jacketDark, [0, -.05, -.03]);
    const foot = new THREE.Group(); foot.position.set(0, -.38, -.03); knee.add(foot);
    mesh(foot, new THREE.BoxGeometry(.15, .16, .29), boot, [0, -.06, -.07]);
    mesh(foot, new THREE.BoxGeometry(.16, .035, .30), hair, [0, -.15, -.07]);
    legs.push({ hip, knee });
  }
  const arms = [];
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Group(); shoulder.position.set(side * .27, 1.5, 0); root.add(shoulder);
    mesh(shoulder, new THREE.CapsuleGeometry(.075, .26, 7, 14), jacket, [0, -.15, 0]);
    const elbow = new THREE.Group(); elbow.position.set(0, -.30, 0); shoulder.add(elbow);
    mesh(elbow, new THREE.CapsuleGeometry(.06, .25, 6, 12), jacketDark, [0, -.14, 0]);
    const hand = new THREE.Group(); hand.position.set(0, -.29, -.01); elbow.add(hand);
    mesh(hand, new THREE.SphereGeometry(.055, 12, 10), glove, [0, -.035, 0], [1, 1.15, .8]);
    arms.push({ shoulder, elbow, hand, side });
  }
  const pack = addBackpack(root, [0, 1.3, -.20]);
  const lampAnchor = arms[1].hand;
  const flashlightModel = makeFlashlight(lampAnchor);
  let moving = false, running = false, crouched = false, time = 0;
  function setMotion(nextMoving, nextRunning, nextCrouched = false) { moving = nextMoving; running = nextRunning; crouched = nextCrouched; }
  function update(dt) {
    time += dt; const rate = running ? 10 : 7, stride = Math.sin(time * rate);
    torso.position.y = .98 - (crouched ? .2 : 0) + (moving ? Math.abs(stride) * .018 : Math.sin(time * 1.3) * .004);
    for (const [i, leg] of legs.entries()) {
      const wave = moving ? Math.sin(time * rate + i * Math.PI) : 0;
      leg.hip.rotation.x = wave * (running ? .48 : .28) - (crouched ? .45 : 0);
      leg.knee.rotation.x = Math.max(0, -wave) * .62;
    }
    arms[0].shoulder.rotation.x = moving ? -stride * .22 : Math.sin(time) * .02;
    arms[1].shoulder.rotation.x = moving ? stride * .13 - .12 : -.15;
    arms[1].elbow.rotation.x = -.28;
    head.rotation.y = Math.sin(time * .55) * .035;
    return flashlightModel;
  }
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { root, mixer: null, update, setMotion, lampAnchor, preview: true, pack, flashlightModel };
}

export async function loadPlayerCharacter() {
  const loader = new GLTFLoader();
  let gltf = null, isFallback = false;
  try {
    const request = loader.loadAsync(CHARACTER_URL);
    const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('Character asset timeout')), 12000));
    gltf = await Promise.race([request, timeout]);
  } catch (error) {
    console.warn('Animated character asset unavailable; using full-body fallback.', error);
    isFallback = true;
  }
  if (isFallback || !gltf) return createFallbackCharacter();
  const root = new THREE.Group(); root.name = 'field-operative';
  const model = gltf.scene; root.add(model);
  model.rotation.y = Math.PI; // Casual Walker faces +Z; this game moves forward along -Z.
  const bounds = new THREE.Box3().setFromObject(model), size = new THREE.Vector3();
  bounds.getSize(size);
  if (size.y > 0) model.scale.setScalar(1.78 / size.y);
  model.updateMatrixWorld(true);
  const groundBounds = new THREE.Box3().setFromObject(model);
  model.position.y -= groundBounds.min.y;
  const rig = new Map();
  model.traverse(object => {
    if (object.isBone) rig.set(object.name.toLowerCase().replace(/[^a-z0-9]/g, ''), object);
    if (object.isMesh) {
      object.castShadow = true; object.receiveShadow = true;
      const mats = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of mats) {
        const name = (material.name || '').toLowerCase();
        if (material.color && (name.includes('shirt') || name.includes('hoodie') || name.includes('top'))) material.color.multiply(new THREE.Color(0x82937a));
        if (material.color && (name.includes('jean') || name.includes('pant'))) material.color.multiply(new THREE.Color(0x6f786d));
        material.roughness = Math.max(material.roughness ?? .7, .68);
      }
    }
  });
  const getBone = names => {
    for (const [key, bone] of rig) if (names.some(name => key.includes(name))) return bone;
    return null;
  };
  const handBone = getBone(['righthand', 'handr', 'handright', 'hand_r', 'mixamorigrighthand']);
  const spineBone = getBone(['mixamorigspine2', 'mixamorigspine1', 'spine2', 'spine1', 'spine']);
  let Backpack = null;
  model.traverse(object => { if (/backpack|rucksack|day.?pack/i.test(object.name || '')) Backpack = object; });
  if (!Backpack) Backpack = addBackpack(spineBone || root, spineBone ? [0, .04, -.15] : [0, 1.15, .20]);
  const lampAnchor = new THREE.Group(); lampAnchor.name = 'RightHand';
  lampAnchor.position.set(.015, -.01, .015); lampAnchor.rotation.y = Math.PI;
  if (handBone) handBone.add(lampAnchor); else { lampAnchor.position.set(.28, 1.0, .06); root.add(lampAnchor); }
  const flashlightModel = makeFlashlight(lampAnchor);
  const mixer = new THREE.AnimationMixer(model);
  const clips = gltf.animations || [], findClip = names => clips.find(clip => names.some(name => clip.name.toLowerCase().includes(name)));
  const idle = findClip(['idle', 'stand']) || clips[0], walk = findClip(['walk', 'walking']) || idle, run = findClip(['run', 'jog']) || walk, look = findClip(['look_around', 'lookaround']);
  const actions = new Map();
  for (const clip of [idle, walk, run, look]) if (clip && !actions.has(clip.name)) actions.set(clip.name, mixer.clipAction(clip));
  let active = null, idleSince = performance.now(), lookStarted = 0, playingLook = false;
  function setMotion(moving, running) {
    const now = performance.now();
    let targetClip;
    if (moving) { idleSince = now; playingLook = false; targetClip = running ? run : walk; }
    else {
      if (look && !playingLook && now - idleSince > 14000) { playingLook = true; lookStarted = now; }
      if (playingLook && now - lookStarted < 4700) targetClip = look;
      else { if (playingLook) idleSince = now; playingLook = false; targetClip = idle; }
    }
    if (!targetClip) return;
    const target = actions.get(targetClip.name);
    if (!target || target === active) { if (target) target.timeScale = running ? 1.42 : 1; return; }
    target.reset().fadeIn(.22).play();
    if (active) active.fadeOut(.22);
    active = target; active.timeScale = running ? 1.42 : 1;
  }
  if (idle) { active = actions.get(idle.name); active?.play(); }
  function update(dt) { mixer.update(Math.min(.05, dt)); }
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { root, mixer, update, setMotion, lampAnchor, preview: true, pack: Backpack, flashlightModel };
}
