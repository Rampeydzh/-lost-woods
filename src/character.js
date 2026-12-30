import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createOperativeModel } from './character-model.js';

// CC0 high-detail human with embedded PBR textures and walk/run clips.
// The game starts with the local fallback, then swaps this model in only
// after the optional external download has fully succeeded.
const HUMAN_MODEL_URL = 'https://grab3d.com/dl/man-in-t-shirt-rigged/man-in-t-shirt-rigged.glb';

function mesh(parent, geometry, material, position, scale = [1, 1, 1], rotation = [0, 0, 0]) {
  const value = new THREE.Mesh(geometry, material);
  value.position.set(...position);
  value.scale.set(...scale);
  value.rotation.set(...rotation);
  value.castShadow = true;
  value.receiveShadow = true;
  parent.add(value);
  return value;
}

function makeFlashlight(parent) {
  const group = new THREE.Group();
  group.name = 'hand-flashlight';
  const black = new THREE.MeshStandardMaterial({ color: 0x202923, metalness: .58, roughness: .34 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x101613, roughness: .9 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x84918a, metalness: .78, roughness: .3 });
  const lens = new THREE.MeshStandardMaterial({ color: 0xffefc6, emissive: 0xffd88a, emissiveIntensity: 1.6, roughness: .18 });
  mesh(group, new THREE.CylinderGeometry(.028, .035, .25, 16), black, [0, 0, 0]);
  mesh(group, new THREE.CylinderGeometry(.06, .055, .075, 20), rubber, [0, -.14, 0]);
  mesh(group, new THREE.CylinderGeometry(.064, .064, .026, 24), metal, [0, -.185, 0]);
  mesh(group, new THREE.CircleGeometry(.051, 24), lens, [0, -.202, 0]);
  mesh(group, new THREE.CylinderGeometry(.023, .023, .035, 12), rubber, [0, .14, 0]);
  group.rotation.x = Math.PI / 2;
  group.position.set(.015, -.015, .035);
  parent.add(group);
  return group;
}

function prepareImportedHuman(gltf, fallbackParts) {
  const human = gltf.scene;
  human.name = 'high-detail-human-mesh';
  human.updateMatrixWorld(true);

  const bounds = new THREE.Box3().setFromObject(human);
  const height = Math.max(.1, bounds.max.y - bounds.min.y);
  const scale = 1.78 / height;
  human.scale.setScalar(scale);
  human.position.y = -bounds.min.y * scale;

  const pivot = new THREE.Group();
  pivot.name = 'imported-human-character';
  // The source model faces +Z; the game character faces -Z.
  pivot.rotation.y = Math.PI;
  pivot.add(human);

  // Keep the field pack from the local equipment model, but attach it behind
  // the imported human after the facing correction.
  const pack = fallbackParts.backpack.clone(true);
  pack.name = 'field-pack-on-imported-human';
  pack.position.z = -.145;
  pivot.add(pack);

  pivot.traverse(object => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
    if (object.material) {
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        if ('envMapIntensity' in material) material.envMapIntensity = 1;
      }
    }
  });

  return pivot;
}

// The playable character starts locally. The imported model upgrades the
// visible full body in the background; failure never blocks startup.
export async function loadPlayerCharacter() {
  const model = createOperativeModel();
  const root = new THREE.Group();
  root.name = 'field-operative';
  root.add(model.group);

  const lampAnchor = model.parts.arms[1].hand;
  const flashlightModel = makeFlashlight(lampAnchor);
  let elapsed = 0;
  let moving = false;
  let running = false;
  let crouched = false;
  let importedMixer = null;
  let walkAction = null;
  let runAction = null;
  let activeAction = null;

  function refreshImportedAnimation() {
    if (!importedMixer) return;
    const nextAction = moving ? (running ? (runAction || walkAction) : (walkAction || runAction)) : null;
    if (nextAction === activeAction) return;
    if (nextAction) {
      nextAction.reset();
      nextAction.enabled = true;
      nextAction.setLoop(THREE.LoopRepeat, Infinity);
      nextAction.fadeIn(.22);
      if (activeAction) activeAction.crossFadeTo(nextAction, .22, false);
      nextAction.play();
      activeAction = nextAction;
    } else if (activeAction) {
      activeAction.fadeOut(.22);
      activeAction = null;
    }
  }

  function setMotion(nextMoving, nextRunning, nextCrouched = false) {
    moving = Boolean(nextMoving);
    running = Boolean(nextRunning);
    crouched = Boolean(nextCrouched);
    refreshImportedAnimation();
  }

  function update(dt = .016) {
    const delta = Math.max(0, Math.min(.05, Number(dt) || .016));
    elapsed += delta;
    model.update(elapsed);
    const rate = running ? 10 : 7;
    const phase = elapsed * rate;
    const stride = moving ? Math.sin(phase) : 0;
    for (let i = 0; i < model.parts.legs.length; i++) {
      const leg = model.parts.legs[i];
      const wave = moving ? Math.sin(phase + i * Math.PI) : 0;
      leg.hip.rotation.x = wave * (running ? .48 : .29) - (crouched ? .38 : 0);
      leg.knee.rotation.x = Math.max(0, -wave) * .58;
    }
    model.parts.arms[0].shoulder.rotation.x = moving ? -stride * .20 : 0;
    model.parts.arms[1].shoulder.rotation.x = moving ? stride * .11 - .12 : -.12;
    model.parts.arms[1].elbow.rotation.x = -.22;
    importedMixer?.update(delta);
  }

  root.traverse(object => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });
  update(0);

  const rig = {
    root,
    mixer: null,
    update,
    setMotion,
    lampAnchor,
    preview: true,
    pack: model.parts.backpack,
    flashlightModel,
    modelParts: model.parts,
    externalModelLoaded: false,
  };

  // Do not await the download: the local scene remains playable if the
  // asset host is slow, offline, or blocks cross-origin requests.
  void (async () => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);
    try {
      const response = await fetch(HUMAN_MODEL_URL, {
        mode: 'cors',
        credentials: 'omit',
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`Character asset request failed: HTTP ${response.status}`);
      const data = await response.arrayBuffer();
      const gltf = await new GLTFLoader().parseAsync(data, '');
      const importedRoot = prepareImportedHuman(gltf, model.parts);

      const mixer = new THREE.AnimationMixer(importedRoot);
      const clips = gltf.animations || [];
      const walkClip = clips.find(clip => /walk/i.test(clip.name));
      const runClip = clips.find(clip => /run/i.test(clip.name));
      importedMixer = mixer;
      rig.mixer = mixer;
      walkAction = walkClip ? mixer.clipAction(walkClip) : null;
      runAction = runClip ? mixer.clipAction(runClip) : null;

      root.remove(model.group);
      root.add(importedRoot);
      rig.externalModelLoaded = true;
      refreshImportedAnimation();
    } catch (error) {
      console.warn('High-detail character could not be loaded; using the local fallback.', error);
    } finally {
      clearTimeout(timeoutId);
    }
  })();

  return rig;
}
