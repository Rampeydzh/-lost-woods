import * as THREE from 'three';

// ---------------------------------------------------------------------------
// First-person player body.
//
// A world-anchored body (not a camera-attached viewmodel) so looking down
// shows your own torso, arms, hands, legs and boots, and the moonlight
// casts your shadow on the ground. Hips sit at ~0.98 m, the eye at 1.7 m.
// The rig follows the player's yaw; the torso pitches at 42% of the camera
// pitch, so looking down bends you over your legs naturally. Legs/arms use
// a stride phase driven by horizontal speed, with idle breathing, crouch
// posing and a right hand that holds the flashlight (or lowers for the axe).
// ---------------------------------------------------------------------------

function canvasTexture(draw, size = 256, repeat = [3, 3]) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d'), size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 4;
  return tex;
}

function fabricTexture() {
  return canvasTexture((ctx, s) => {
    ctx.fillStyle = '#b1a987'; ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 3) { ctx.fillStyle = `rgba(0,0,0,${.04 + ((y / 3) % 2) * .05})`; ctx.fillRect(0, y, s, 1); }
    for (let x = 0; x < s; x += 3) { ctx.fillStyle = `rgba(255,255,255,${.03 + ((x / 3) % 2) * .04})`; ctx.fillRect(x, 0, 1, s); }
    for (let i = 0; i < 5000; i++) { ctx.fillStyle = Math.random() > .5 ? 'rgba(235,222,179,.10)' : 'rgba(43,57,31,.13)'; ctx.fillRect(Math.random() * s, Math.random() * s, 1.5, 1.5); }
  });
}

function leatherTexture() {
  return canvasTexture((ctx, s) => {
    ctx.fillStyle = '#8d8881'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 220; i++) {
      const x = Math.random() * s, y = Math.random() * s, r = 6 + Math.random() * 30;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, Math.random() > .5 ? 'rgba(40,32,24,.20)' : 'rgba(230,220,200,.13)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
    for (let i = 0; i < 900; i++) {
      ctx.strokeStyle = 'rgba(30,24,18,.16)'; ctx.lineWidth = .7;
      const x = Math.random() * s, y = Math.random() * s;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (Math.random() - .5) * 14, y + (Math.random() - .5) * 14); ctx.stroke();
    }
  });
}

export function createPlayerBody() {
  const group = new THREE.Group();
  group.name = 'first-person-body';
  const sphere = new THREE.SphereGeometry(1, 20, 16);
  const weave = fabricTexture();
  const leather = leatherTexture();

  const jacketMat = new THREE.MeshStandardMaterial({ color: 0x707953, map: weave, bumpMap: weave, bumpScale: .009, roughness: .95 });
  const jacketDarkMat = new THREE.MeshStandardMaterial({ color: 0x50583d, map: weave, roughness: 1 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x6c7650, map: weave, bumpMap: weave, bumpScale: .009, roughness: .97 });
  const pantsDarkMat = new THREE.MeshStandardMaterial({ color: 0x454c35, map: weave, roughness: 1 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x705039, map: leather, bumpMap: leather, bumpScale: .012, roughness: .68 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x1e1b17, roughness: .92 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc79b78, roughness: .58 });
  const webbingMat = new THREE.MeshStandardMaterial({ color: 0x2c2f28, roughness: 1 });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x3a2c1e, map: leather, roughness: .8 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x8a9296, metalness: .85, roughness: .35 });
  const torchMat = new THREE.MeshStandardMaterial({ color: 0x24262a, metalness: .55, roughness: .5 });
  const lensMat = new THREE.MeshStandardMaterial({ color: 0xfff2cc, emissive: 0xffedb8, emissiveIntensity: 0, roughness: .3 });

  function ball(parent, mat, pos, scale, rot = [0, 0, 0]) {
    const m = new THREE.Mesh(sphere, mat);
    m.position.set(...pos); m.scale.set(...scale); m.rotation.set(...rot);
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m); return m;
  }
  function capsule(parent, mat, r, len, pos, rot = [0, 0, 0], scale = [1, 1, 1]) {
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 14), mat);
    m.position.set(...pos); m.rotation.set(...rot); m.scale.set(...scale);
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m); return m;
  }
  function box(parent, mat, size, pos, rot = [0, 0, 0]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(...size), mat);
    m.position.set(...pos); m.rotation.set(...rot);
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m); return m;
  }
  function cyl(parent, mat, rTop, rBot, h, pos, rot = [0, 0, 0], scale = [1, 1, 1]) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 18), mat);
    m.position.set(...pos); m.rotation.set(...rot); m.scale.set(...scale);
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m); return m;
  }

  // --- Legs ---------------------------------------------------------------
  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.name = side < 0 ? 'leg-left' : 'leg-right';
    hip.position.set(side * .115, .98, 0);
    hip.rotation.z = side * .05;
    group.add(hip);
    cyl(hip, pantsMat, .098, .068, .44, [0, -.22, 0]);
    ball(hip, pantsMat, [0, -.13, .015], [.092, .15, .098]);
    ball(hip, pantsMat, [0, -.06, 0], [.095, .13, .095]);
    box(hip, pantsDarkMat, [.11, .14, .03], [side * .02, -.18, -.082], [-.08, 0, side * .06]);
    ball(hip, pantsMat, [0, -.44, 0], [.082, .086, .082]);

    const knee = new THREE.Group();
    knee.name = 'knee';
    knee.position.set(0, -.44, 0);
    hip.add(knee);
    const kneeJoint = ball(knee, pantsMat, [0, -.025, 0], [.079, .105, .079]);
    cyl(knee, pantsMat, .075, .055, .40, [0, -.19, 0]);
    ball(knee, pantsMat, [0, -.10, .038], [.069, .10, .072]);
    cyl(knee, pantsDarkMat, .068, .072, .07, [0, -.36, 0]);

    const boot = new THREE.Group();
    boot.name = 'boot';
    boot.position.set(0, -.28, 0);
    boot.rotation.y = -side * .12;
    knee.add(boot);
    cyl(boot, bootMat, .075, .084, .24, [0, -.06, 0]);
    box(boot, bootMat, [.115, .095, .28], [0, -.185, -.055]);
    ball(boot, bootMat, [0, -.19, -.185], [.058, .047, .075]);
    box(boot, bootMat, [.11, .07, .07], [0, -.20, .055]);
    box(boot, soleMat, [.125, .035, .30], [0, -.245, -.055]);
    return { hip, knee, boot, side, kneeJoint };
  }
  const legL = makeLeg(-1), legR = makeLeg(1);

  // --- Torso --------------------------------------------------------------
  const torsoPivot = new THREE.Group();
  torsoPivot.name = 'torso';
  torsoPivot.position.set(0, .95, 0);
  group.add(torsoPivot);
  ball(torsoPivot, pantsMat, [0, .01, 0], [.165, .115, .115]);
  cyl(torsoPivot, beltMat, .17, .178, .075, [0, .13, 0], [0, 0, 0], [1, 1, .74]);
  box(torsoPivot, metalMat, [.07, .05, .02], [0, .13, -.132]);
  const torsoMesh = capsule(torsoPivot, jacketMat, .165, .34, [0, .38, 0], [0, 0, 0], [1.12, 1, .8]);
  const chestMesh = ball(torsoPivot, jacketMat, [0, .52, 0], [.185, .20, .135]);
  cyl(torsoPivot, jacketDarkMat, .175, .185, .10, [0, .16, 0], [0, 0, 0], [1, 1, .78]);
  box(torsoPivot, webbingMat, [.025, .42, .012], [0, .40, -.148]);
  box(torsoPivot, metalMat, [.02, .045, .014], [0, .58, -.15]);
  cyl(torsoPivot, jacketDarkMat, .105, .125, .11, [0, .60, 0], [0, 0, 0], [1, 1, .85]);
  cyl(torsoPivot, skinMat, .052, .058, .10, [0, .64, 0]);
  for (const side of [-1, 1]) {
    ball(torsoPivot, jacketMat, [side * .225, .52, 0], [.095, .085, .095]).userData.fpKeep = true;
    box(torsoPivot, webbingMat, [.055, .30, .02], [side * .115, .42, -.145], [-.08, 0, side * .04]);
    box(torsoPivot, jacketDarkMat, [.09, .11, .03], [side * .13, .22, -.135], [-.1, 0, side * .1]);
  }
  box(torsoPivot, webbingMat, [.20, .045, .015], [0, .38, -.155]);

  // --- Arms & hands ---------------------------------------------------------
  function makeArm(side, grip) {
    const shoulder = new THREE.Group();
    shoulder.name = side < 0 ? 'arm-left' : 'arm-right';
    shoulder.position.set(side * .265, .52, 0);
    torsoPivot.add(shoulder);
    cyl(shoulder, jacketMat, .07, .05, .28, [0, -.14, 0]);
    ball(shoulder, jacketMat, [0, -.11, -.012], [.06, .095, .058]);
    ball(shoulder, jacketMat, [0, -.30, 0], [.055, .055, .055]);

    const elbow = new THREE.Group();
    elbow.name = 'elbow';
    elbow.position.set(0, -.30, 0);
    shoulder.add(elbow);
    cyl(elbow, jacketMat, .05, .04, .16, [0, -.08, 0]);
    cyl(elbow, skinMat, .04, .032, .16, [0, -.225, 0]);
    if (side < 0) {
      // Wristwatch on the left wrist — a small, rewarding detail when you glance down.
      cyl(elbow, webbingMat, .047, .047, .028, [0, -.255, 0]);
      box(elbow, metalMat, [.038, .014, .042], [0, -.255, -.045]);
      box(elbow, new THREE.MeshStandardMaterial({ color: 0x9fb4a6, roughness: .25, metalness: .3 }), [.028, .008, .032], [0, -.255, -.058]);
    }

    const hand = new THREE.Group();
    hand.name = 'hand';
    hand.position.set(0, -.30, 0);
    elbow.add(hand);
    ball(hand, skinMat, [0, -.035, 0], [.042, .055, .020]);
    const fingers = [];
    for (let i = 0; i < 4; i++) {
      const f = capsule(hand, skinMat, .0105, .038, [-.027 + i * .018, -.098, -.004]);
      f.rotation.x = grip ? 1.15 : .3;
      fingers.push(f);
    }
    const thumb = capsule(hand, skinMat, .011, .04, [-side * .045, -.045, -.018], [.4, 0, side * .7]);
    fingers.push(thumb);
    return { shoulder, elbow, hand, fingers, side };
  }
  const armL = makeArm(-1, false), armR = makeArm(1, true);

  // First person: the torso itself never enters the frame (only arms/hands
  // swing from the shoulders, legs/boots show when looking down) — but the
  // torso pivot still drives arm swing/breathing and the lean with pitch.
  torsoPivot.children.forEach(c => { if (c.isMesh && !c.userData.fpKeep) c.visible = false; });

  // Flashlight gripped in the right hand, extending the forearm line (-Y in hand space).
  const torchGroup = new THREE.Group();
  torchGroup.name = 'hand-flashlight';
  torchGroup.position.set(0, -.05, -.01);
  armR.hand.add(torchGroup);
  cyl(torchGroup, torchMat, .017, .019, .15, [0, -.07, 0]);
  cyl(torchGroup, torchMat, .032, .038, .07, [0, -.175, 0]);
  const lens = cyl(torchGroup, lensMat, .028, .028, .012, [0, -.214, 0]);
  lens.castShadow = false;
  cyl(torchGroup, torchMat, .02, .02, .025, [0, .005, 0]);
  const torchLight = new THREE.PointLight(0xffe2b0, 0, 4, 1.8);
  torchLight.position.set(0, -.26, 0);
  torchGroup.add(torchLight);

  group.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
  lens.castShadow = false;

  let crouchSm = 0, axeSm = 0, ampSm = 0;

  function update(s = {}) {
    const dt = Math.min(.05, Math.max(.001, s.dt ?? .016));
    const k = 1 - Math.exp(-dt * 7);
    const time = s.time ?? 0;
    const ph = s.phase ?? 0;
    const yaw = s.yaw ?? 0;
    const pitch = THREE.MathUtils.clamp(s.pitch ?? 0, -1.45, 1.45);
    const speed = s.speed ?? 0;
    const moving = speed > .3;
    crouchSm += (((s.crouch ? 1 : 0)) - crouchSm) * k;
    axeSm += (((s.axeMode ? 1 : 0)) - axeSm) * k;
    ampSm += (((s.amp ?? 1) * (moving ? 1 : 0)) - ampSm) * k;
    const swing = Math.sin(ph), swingOpp = Math.sin(ph + Math.PI);
    const bobY = moving ? Math.abs(Math.sin(ph)) * .028 * ampSm : Math.sin(time * 1.4) * .0035;
    const hipY = .98 - .30 * crouchSm + bobY * .6;

    // Body sits slightly ahead of the eye axis (as a real stance does) so
    // torso, hands and boots actually enter the frame when you glance down.
    const fwdX = -Math.sin(yaw) * .05, fwdZ = -Math.cos(yaw) * .05;
    group.position.set((s.x ?? 0) + fwdX, (s.groundY ?? 0) + (moving ? bobY * .4 : 0), (s.z ?? 0) + fwdZ);
    group.rotation.y = yaw;

    const stride = s.sprint ? .78 : .58;
    for (const [leg, sw, phL] of [[legL, swing, ph], [legR, swingOpp, ph + Math.PI]]) {
      leg.hip.position.y = hipY;
      leg.hip.rotation.x = sw * stride * ampSm + crouchSm * .55;
      leg.hip.rotation.z = leg.side * (.05 + crouchSm * .1);
      leg.knee.rotation.x = -(Math.max(0, Math.sin(phL - 1.15)) * .95 + .06) * ampSm - crouchSm * .9 - (moving ? 0 : .02);
      leg.boot.rotation.x = -(leg.hip.rotation.x + leg.knee.rotation.x) * .72 + (moving ? Math.max(0, Math.sin(phL + 2.2)) * .16 * ampSm : 0);
    }

    torsoPivot.position.y = hipY - .03;
    torsoPivot.rotation.x = THREE.MathUtils.clamp(pitch, -1.35, .7) * .6 - (s.sprint ? .1 : 0) * ampSm - crouchSm * .28 + swing * .015 * ampSm;
    torsoPivot.rotation.z = Math.sin(ph) * .03 * ampSm - (s.strafe ?? 0) * .05 + Math.sin(time * 1.5) * .006;
    torsoPivot.rotation.y = Math.sin(ph) * .04 * ampSm;
    const breath = 1 + Math.sin(time * 1.5) * .012;
    chestMesh.scale.set(.185 * breath, .20, .135 * breath);
    torsoMesh.scale.set(1.12 * breath, 1, .8 * breath);

    // Left arm swings against the left leg.
    armL.shoulder.rotation.x = swingOpp * .5 * ampSm * (s.sprint ? 1.2 : 1) + Math.sin(time * 1.5) * .015 - crouchSm * .15;
    armL.shoulder.rotation.z = -.07 - crouchSm * .05;
    armL.shoulder.rotation.y = .1;
    armL.elbow.rotation.x = .32 + Math.max(0, swing) * .25 * ampSm + crouchSm * .25;

    // Right arm: flashlight aim follows the gaze pitch; blends down for the axe.
    const torchShoulderX = .5 + pitch * .3 + swing * .04 * ampSm;
    const torchElbowX = 1.02 + pitch * .12;
    armR.shoulder.rotation.x = (1 - axeSm) * torchShoulderX + axeSm * .12;
    armR.shoulder.rotation.z = .12 - axeSm * .02;
    armR.shoulder.rotation.y = -.18;
    armR.elbow.rotation.x = (1 - axeSm) * torchElbowX + (axeSm * .35);
    torchGroup.visible = axeSm < .5;
    const torchOn = !!s.torchOn && axeSm < .5;
    lensMat.emissiveIntensity += ((torchOn ? 2.6 : 0) - lensMat.emissiveIntensity) * k;
    torchLight.intensity += ((torchOn ? 1.1 : 0) - torchLight.intensity) * k;
  }

  update({ x: 0, z: 0, groundY: 0 });

  return {
    group, update,
    parts: { legL, legR, armL, armR, torsoPivot, torchGroup, torchLight, lensMat, chestMesh, torsoMesh },
  };
}
