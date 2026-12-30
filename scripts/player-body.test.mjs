import test from 'node:test';
import * as THREE from 'three';
import assert from 'node:assert/strict';
import { createPlayerBody } from '../src/player-body.js';

function settle(body, state, frames = 40) {
  for (let i = 0; i < frames; i++) body.update({ dt: .05, ...state });
}

test('first-person body exposes legs, arms, torso, hands and torch', () => {
  const body = createPlayerBody();
  const { legL, legR, armL, armR, torsoPivot, torchGroup } = body.parts;
  assert.ok(legL?.hip && legR?.hip, 'both leg pivots exist');
  assert.ok(legL.knee && legR.knee && legL.boot && legR.boot, 'knees and boots exist');
  assert.ok(armL?.shoulder && armR?.shoulder && armL.elbow && armR.elbow, 'both arm chains exist');
  assert.ok(armL.fingers.length >= 5 && armR.fingers.length >= 5, 'hands have fingers and thumbs');
  assert.ok(torsoPivot, 'torso pivot exists');
  assert.ok(torchGroup, 'flashlight in hand exists');
  const names = [];
  body.group.traverse(o => { if (o.name) names.push(o.name); });
  for (const expected of ['first-person-body', 'leg-left', 'leg-right', 'arm-left', 'arm-right', 'torso', 'hand-flashlight']) {
    assert.ok(names.includes(expected), `missing named part ${expected}`);
  }
});

test('looking down bends the torso over the legs and walking swings limbs', () => {
  const body = createPlayerBody();
  const { legL, legR, torsoPivot } = body.parts;
  // Idle, looking straight ahead: upright torso, feet planted at full hip height.
  settle(body, { x: 5, z: -3, groundY: 1.2, yaw: .7, pitch: 0, speed: 0, phase: 0, amp: 0, time: 2 });
  // Body sits 0.05 m ahead of the eye axis so legs enter the frame looking down.
  assert.ok(Math.abs(body.group.position.x - (5 - Math.sin(.7) * .05)) < .01, `body shifted ahead, got x=${body.group.position.x}`);
  assert.equal(body.group.position.y, 1.2);
  assert.ok(Math.abs(torsoPivot.rotation.x) < .05, `upright torso, got ${torsoPivot.rotation.x}`);
  assert.ok(Math.abs(legL.hip.position.y - .98) < .02, `full hip height, got ${legL.hip.position.y}`);

  // Looking down while walking: torso leans forward, legs swing opposite.
  settle(body, { x: 5, z: -3, groundY: 1.2, yaw: .7, pitch: -1.1, speed: 4, phase: 1.2, amp: 1, time: 3 });
  assert.ok(torsoPivot.rotation.x < -.25, `torso should lean forward when looking down, got ${torsoPivot.rotation.x}`);
  assert.ok(Math.abs(legL.hip.rotation.x) > .1 || Math.abs(legR.hip.rotation.x) > .1, 'legs swing while walking');
  assert.ok((legL.hip.rotation.x > 0) !== (legR.hip.rotation.x > 0), 'left and right legs move in opposition');
  for (const part of [legL.hip, legR.hip, legL.knee, legR.knee, legL.boot, legR.boot]) {
    assert.ok(Number.isFinite(part.rotation.x), 'all joint rotations stay finite');
  }
});

test('crouching lowers the hips and bends knees; axe mode hides the hand flashlight', () => {
  const body = createPlayerBody();
  const { legL, torsoPivot, torchGroup } = body.parts;
  settle(body, { x: 0, z: 0, groundY: 0, yaw: 0, pitch: -.4, speed: 1.5, phase: .5, amp: 1, crouch: 1, time: 1 });
  assert.ok(legL.hip.position.y < .78, `crouch should lower hips, got ${legL.hip.position.y}`);
  assert.ok(legL.knee.rotation.x < -.3, `crouch should bend knees, got ${legL.knee.rotation.x}`);
  assert.ok(torsoPivot.rotation.x < -.1, 'crouch leans the torso forward');

  settle(body, { x: 0, z: 0, groundY: 0, yaw: 0, pitch: 0, speed: 0, phase: 0, amp: 0, axeMode: false, torchOn: true, time: 1 });
  assert.equal(torchGroup.visible, true);
  settle(body, { x: 0, z: 0, groundY: 0, yaw: 0, pitch: 0, speed: 0, phase: 0, amp: 0, axeMode: true, torchOn: true, time: 1 });
  assert.equal(torchGroup.visible, false, 'hand flashlight hides when the axe is equipped');
});

test('legs have grounded boots, continuous knee joints and an olive fabric palette', () => {
  const body = createPlayerBody();
  body.group.updateMatrixWorld(true);
  for (const leg of [body.parts.legL, body.parts.legR]) {
    assert.ok(leg.kneeJoint?.isMesh, 'a rounded knee joint bridges the upper and lower leg');
    const bounds = new THREE.Box3().setFromObject(leg.hip);
    assert.ok(bounds.min.y >= -0.025, `boot sole should rest on the ground, got y=${bounds.min.y}`);
    const pants = leg.hip.children.find(child => child.isMesh)?.material;
    assert.equal(pants.color.getHex(), 0x6c7650, 'trousers keep their olive color instead of flat gray');
  }
});
