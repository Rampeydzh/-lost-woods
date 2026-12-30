import * as THREE from 'three';
import { createOperativeModel } from './character-model.js';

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
  const black = new THREE.MeshStandardMaterial({ color: 0x111b2b, metalness: .68, roughness: .3 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x090f1c, roughness: .9 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x65cbdc, metalness: .82, roughness: .25 });
  const lens = new THREE.MeshStandardMaterial({ color: 0xb9f6ff, emissive: 0x38ddff, emissiveIntensity: 2.4, roughness: .14 });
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

// The playable character is generated locally. No remote GLB download is
// allowed to hold the loading screen open or prevent offline startup.
export async function loadPlayerCharacter() {
  const model = createOperativeModel();
  const root = model.group;
  root.name = 'field-operative';
  const lampAnchor = model.parts.arms[1].hand;
  const flashlightModel = makeFlashlight(lampAnchor);
  let elapsed = 0;
  let moving = false;
  let running = false;
  let crouched = false;

  function setMotion(nextMoving, nextRunning, nextCrouched = false) {
    moving = Boolean(nextMoving);
    running = Boolean(nextRunning);
    crouched = Boolean(nextCrouched);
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
  }

  root.traverse(object => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });
  update(0);
  return {
    root,
    mixer: null,
    update,
    setMotion,
    lampAnchor,
    preview: true,
    pack: model.parts.backpack,
    flashlightModel,
    modelParts: model.parts,
  };
}
