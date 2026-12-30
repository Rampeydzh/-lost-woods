import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SSAOPass } from 'three/addons/postprocessing/SSAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createForestWorld, terrainHeight, riverCenterZ, createCampfire, createTent } from './world.js';
import { createWildlife } from './wildlife.js';
import { loadPlayerCharacter } from './character.js';
import { FIELD_SECRETS, createFieldSecrets } from './field-extras.js';
import { createPlayerState, tickSurvival, movementVector, getDaylight, getClock, nextDawn, craftMedkit, useMedkit, addJournal, saveSnapshot, applyQuestBit, questProgress, distance2D, clamp } from './core.js';

const $ = id => document.getElementById(id);
const canvas = $('gameCanvas'), scene = new THREE.Scene();
scene.background = new THREE.Color(0x070b1d);
scene.fog = new THREE.Fog(0x10142b, 58, 138);
const camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, .08, 550);
camera.position.set(0, 3.3, 5.5);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.16;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.info.autoReset = true;

const hemi = new THREE.HemisphereLight(0x9fcfff, 0x17152d, .46); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xaecbff, .58);
sun.position.set(-38, 52, 22); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -72; sun.shadow.camera.right = 72; sun.shadow.camera.top = 72; sun.shadow.camera.bottom = -72;
sun.shadow.camera.near = .5; sun.shadow.camera.far = 180;
sun.shadow.bias = -.00016; sun.shadow.normalBias = .025; sun.shadow.radius = 3;
scene.add(sun); scene.add(sun.target);
const fill = new THREE.DirectionalLight(0x9b62d9, .28); fill.position.set(25, 12, -26); scene.add(fill);
const neonBlue = new THREE.PointLight(0x2bdcff, 5.2, 64, 2); scene.add(neonBlue);
const neonPink = new THREE.PointLight(0xff3fc8, 3.8, 54, 2); scene.add(neonPink);
const stormFlash = new THREE.DirectionalLight(0xcceaff, 0);
stormFlash.position.set(-30, 38, -35);
scene.add(stormFlash); scene.add(stormFlash.target);

const skyMaterial = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { uDaylight: { value: 0 }, uTime: { value: 0 } },
  vertexShader: 'varying vec3 vDirection; void main(){vDirection=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader: `varying vec3 vDirection;
    uniform float uDaylight;
    uniform float uTime;
    void main() {
      vec3 d = normalize(vDirection);
      float h = clamp(d.y * .5 + .5, 0.0, 1.0);
      vec3 nightZenith = vec3(.008, .014, .052);
      vec3 nightHorizon = vec3(.095, .075, .19);
      vec3 dayZenith = vec3(.12, .34, .62);
      vec3 dayHorizon = vec3(.92, .68, .43);
      vec3 night = mix(nightHorizon, nightZenith, smoothstep(.02, .88, h));
      vec3 day = mix(dayHorizon, dayZenith, smoothstep(.02, .92, h));
      vec3 sky = mix(night, day, uDaylight);

      vec3 sunDir = normalize(vec3(-.48, .36, -.80));
      float sunDot = max(dot(d, sunDir), 0.0);
      float sunDisc = smoothstep(.99935, .99978, sunDot);
      float sunGlow = pow(sunDot, 18.0) * .34 + pow(sunDot, 5.0) * .10;
      sky += vec3(1.0, .72, .42) * (sunDisc * 2.2 + sunGlow) * uDaylight;

      float horizonHaze = exp(-abs(d.y + .025) * 11.0);
      sky += mix(vec3(.25, .11, .31), vec3(.96, .67, .39), uDaylight) * horizonHaze * .22;

      float cloudA = sin(d.x * 18.0 + uTime * .004) * cos(d.z * 23.0 - uTime * .003);
      float cloudB = sin((d.x + d.z) * 31.0 + sin(d.y * 9.0 + uTime * .002) * 2.0);
      float cloudField = cloudA * .55 + cloudB * .22 + sin(d.x * 47.0 - d.z * 29.0) * .13;
      float cloudMask = smoothstep(.18, .72, cloudField) * smoothstep(.04, .24, d.y) * (1.0 - smoothstep(.42, .78, d.y));
      vec3 cloudColor = mix(vec3(.18, .17, .31), vec3(1.0, .83, .64), uDaylight);
      sky = mix(sky, cloudColor, cloudMask * (.20 + .46 * uDaylight));

      vec3 moonDir = normalize(vec3(.62, .42, .66));
      float moon = smoothstep(.99925, .99972, dot(d, moonDir));
      float moonHalo = pow(max(dot(d, moonDir), 0.0), 22.0) * .24;
      sky += vec3(.55, .76, 1.0) * (moon * 1.7 + moonHalo) * (1.0 - uDaylight);

      float auroraBand = sin(d.x * 17.0 + d.z * 12.0 + uTime * .08) * .5 + .5;
      float aurora = smoothstep(.66, .96, auroraBand) * smoothstep(-.04, .38, d.y) * (1.0 - uDaylight);
      sky += vec3(.035, .28, .48) * aurora * .34;

      vec3 cell = floor(d * 160.0);
      float hash = fract(sin(dot(cell, vec3(12.9898, 78.233, 45.164))) * 43758.5453);
      float star = step(.9977, hash) * smoothstep(.04, .40, d.y) * (1.0 - uDaylight);
      sky += vec3(.55, .82, 1.0) * star * (1.0 + .25 * sin(uTime * 1.7 + hash * 80.0));
      gl_FragColor = vec4(sky, 1.0);
    }`
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 20), skyMaterial);
sky.frustumCulled = false; scene.add(sky);

const world = createForestWorld(scene);
for (const sector of world.streamChunks) sector.mesh.visible = false;
const fieldSecrets = createFieldSecrets(scene, terrainHeight, riverCenterZ);
for (const chunk of fieldSecrets.chunks) for (const mesh of chunk.meshes) mesh.visible = false;
const foundFieldSecrets = new Set();
const wildlife = createWildlife(scene, terrainHeight);
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const ssaoPass = new SSAOPass(scene, camera, innerWidth, innerHeight);
ssaoPass.kernelRadius = 14; ssaoPass.minDistance = .001; ssaoPass.maxDistance = .12;
composer.addPass(ssaoPass);
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .48, .62, .78);
composer.addPass(bloom);
composer.addPass(new OutputPass());

const flashBeam = new THREE.Group(); flashBeam.name = 'flashlight-volume';
const beamGeo = new THREE.CylinderGeometry(.055, 2.45, 27, 32, 1, true);
const beamMat = new THREE.MeshBasicMaterial({ color: 0x70eaff, transparent: true, opacity: .075, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
const beamMesh = new THREE.Mesh(beamGeo, beamMat);
beamMesh.rotation.x = Math.PI / 2; beamMesh.position.z = -13.5; flashBeam.add(beamMesh);
scene.add(flashBeam);
const dustCount = 120, dustPositions = new Float32Array(dustCount * 3);
for (let i = 0; i < dustCount; i++) {
  const angle = Math.random() * Math.PI * 2, radius = Math.random() * 1.7, z = -Math.random() * 15;
  dustPositions[i * 3] = Math.cos(angle) * radius;
  dustPositions[i * 3 + 1] = Math.sin(angle) * radius;
  dustPositions[i * 3 + 2] = z;
}
const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
const dustMaterial = new THREE.PointsMaterial({ color: 0x8fefff, size: .034, transparent: true, opacity: .48, depthWrite: false, blending: THREE.AdditiveBlending });
const flashlightDust = new THREE.Points(dustGeo, dustMaterial); flashBeam.add(flashlightDust);
const flashlight = new THREE.SpotLight(0x9ceeff, 1120, 52, .31, .6, 2);
flashlight.castShadow = true; flashlight.shadow.mapSize.set(1024, 1024);
flashlight.shadow.camera.near = .15; flashlight.shadow.camera.far = 52;
flashlight.shadow.bias = -.00015; flashlight.shadow.normalBias = .025;
scene.add(flashlight); scene.add(flashlight.target);
const flashlightFill = new THREE.PointLight(0x49dfff, 11, 8, 2); scene.add(flashlightFill);

let state = createPlayerState();
let playerRig = null, gameStarted = false, paused = false, dragging = false, pointerLocked = false;
let firstPersonArms = null, firstPersonLeftArm = null, firstPersonRightArm = null;
let cameraYaw = 0, cameraPitch = .13, playerFacing = 0;
let playerY = 0, verticalVelocity = 0, grounded = true, sprintLocked = false, isSprinting = false;
let rainLevel = 0, mistLevel = .12, weatherMode = 'CLEAR', elapsed = 0, saveTimer = 0, uiTimer = 0, mapTimer = 0, landmarkTimer = 0, streamTimer = 0;
let qualityLevel = 'ultra', maxRenderRatio = 1.4, adaptivePixelRatio = 1.0, fpsFrames = 0, fpsSampleTimer = 0, measuredFPS = 60, adaptiveCooldown = 0;
const streamFrustum = new THREE.Frustum(), streamProjection = new THREE.Matrix4(), streamSphere = new THREE.Sphere();
let currentInteraction = null, inventoryOpen = false, journalOpen = false, mapOpen = false, settingsOpen = false, fieldBookOpen = false;
let audioContext = null, audioGain = null, windSource = null;
const keys = Object.create(null);
const campfires = [], tents = [], collectedIds = new Set(), searchedIds = new Set(), discoveredSet = new Set(state.discovered);
const playerPosition = new THREE.Vector3(0, terrainHeight(0, 0), 0);

// NIGHT AMBIENCE — a small field of drifting cyan and magenta fireflies.
const fireflyCount = 96;
const fireflyPositions = new Float32Array(fireflyCount * 3);
const fireflyPhases = new Float32Array(fireflyCount);
const fireflySizes = new Float32Array(fireflyCount);
const fireflyColors = new Float32Array(fireflyCount * 3);
const fireflyOffsets = [];
for (let i = 0; i < fireflyCount; i++) {
  const angle = Math.random() * Math.PI * 2;
  const radius = 5 + Math.random() * 24;
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;
  const lift = 1.15 + Math.random() * 4.6;
  fireflyOffsets.push({ x, z, lift });
  fireflyPositions[i * 3] = x;
  fireflyPositions[i * 3 + 1] = terrainHeight(x, z) + lift;
  fireflyPositions[i * 3 + 2] = z;
  fireflyPhases[i] = Math.random() * Math.PI * 2;
  fireflySizes[i] = 1.6 + Math.random() * 1.6;
  const pink = i % 11 === 0;
  fireflyColors[i * 3] = pink ? 1 : .22;
  fireflyColors[i * 3 + 1] = pink ? .22 : .78;
  fireflyColors[i * 3 + 2] = pink ? .70 : 1;
}
const fireflyGeometry = new THREE.BufferGeometry();
fireflyGeometry.setAttribute('position', new THREE.BufferAttribute(fireflyPositions, 3));
fireflyGeometry.setAttribute('aPhase', new THREE.BufferAttribute(fireflyPhases, 1));
fireflyGeometry.setAttribute('aSize', new THREE.BufferAttribute(fireflySizes, 1));
fireflyGeometry.setAttribute('aColor', new THREE.BufferAttribute(fireflyColors, 3));
const fireflyMaterial = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uNight: { value: 1 } },
  vertexShader: `attribute float aPhase; attribute float aSize; attribute vec3 aColor;
    uniform float uTime; uniform float uNight;
    varying vec3 vColor; varying float vAlpha;
    void main() {
      vec3 p = position;
      p.x += sin(uTime * .32 + aPhase) * .22;
      p.y += sin(uTime * .75 + aPhase * 1.7) * .28;
      p.z += cos(uTime * .27 + aPhase) * .20;
      vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mvPosition;
      gl_PointSize = aSize * (52.0 / max(1.0, -mvPosition.z));
      vColor = aColor;
      float blink = .35 + .65 * (.5 + .5 * sin(uTime * 1.8 + aPhase * 3.1));
      vAlpha = blink * uNight;
    }`,
  fragmentShader: `varying vec3 vColor; varying float vAlpha;
    void main() {
      float d = length(gl_PointCoord - vec2(.5));
      float halo = 1.0 - smoothstep(.06, .5, d);
      float core = 1.0 - smoothstep(0.0, .17, d);
      gl_FragColor = vec4(vColor * (.4 + core * 1.7), halo * vAlpha * .82);
    }`,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending
});
const fireflyField = new THREE.Points(fireflyGeometry, fireflyMaterial);
fireflyField.frustumCulled = false;
fireflyField.visible = false;
fireflyField.renderOrder = 3;
scene.add(fireflyField);
let fireflyRebuildTimer = 0;
const playerTarget = new THREE.Vector3();
const lightDirection = new THREE.Vector3();
const lightPosition = new THREE.Vector3();
const lightTarget = new THREE.Vector3();
const rightVector = new THREE.Vector3(1, 0, 0);
const cameraUpVector = new THREE.Vector3(0, 1, 0);
const movement = new THREE.Vector3();
const raycaster = new THREE.Raycaster();
const clock = new THREE.Clock();

function say(message) {
  const toast = $('toast'); toast.textContent = message; toast.style.opacity = '1';
  clearTimeout(say.timer); say.timer = setTimeout(() => { toast.style.opacity = '0'; }, 2300);
}
function journal(text, category = 'РАЗВЕДКА') {
  const stamp = getClock(state.worldMinutes).label;
  addJournal(state, text, category, stamp);
  renderJournal();
  $('journalToastText').textContent = text;
  $('journalToast').classList.remove('hidden');
  clearTimeout(journal.toastTimer);
  journal.toastTimer = setTimeout(() => $('journalToast').classList.add('hidden'), 2800);
}
function updateSaveLabel(text = 'СОХРАНЕНО') {
  $('saveStatus').textContent = text;
}
function saveGame() {
  try {
    const snapshot = saveSnapshot(state);
    snapshot.searched = [...searchedIds].slice(0, 200);
    snapshot.collected = [...collectedIds].slice(0, 200);
    snapshot.campfires = campfires.map(f => ({ x: f.position.x, z: f.position.z, fuel: f.fuel })).slice(0, 24);
    snapshot.tents = tents.map(t => ({ x: t.position.x, z: t.position.z })).slice(0, 24);
    snapshot.fieldSecrets = [...foundFieldSecrets];
    localStorage.setItem('lost-world-clean-v1', JSON.stringify(snapshot));
    updateSaveLabel('СОХРАНЕНО');
  } catch (error) { console.warn('Unable to save expedition', error); updateSaveLabel('ОШИБКА СОХРАНЕНИЯ'); }
}
function loadGame() {
  try {
    const raw = localStorage.getItem('lost-world-clean-v1');
    if (!raw) return false;
    const saved = JSON.parse(raw);
    if (!saved || saved.version !== 2) return false;
    state = createPlayerState(saved);
    foundFieldSecrets.clear();
    for (const id of saved.fieldSecrets || []) {
      if (typeof id !== 'string') continue;
      const shortId = id.startsWith('field-secret-') ? id.slice('field-secret-'.length) : '';
      const migratedId = shortId.length === 2 && Number.isInteger(Number(shortId))
        ? 'field-secret-' + shortId.padStart(3, '0')
        : id;
      foundFieldSecrets.add(migratedId);
    }
    fieldSecrets.restore([...foundFieldSecrets]);
    for (const id of saved.searched || []) if (typeof id === 'string') searchedIds.add(id);
    for (const id of saved.collected || []) if (typeof id === 'string') collectedIds.add(id);
    for (const id of state.discovered) discoveredSet.add(id);
    for (const fire of saved.campfires || []) if (Number.isFinite(fire.x) && Number.isFinite(fire.z)) campfires.push(createCampfire(scene, fire.x, fire.z, fire.fuel));
    for (const tent of saved.tents || []) if (Number.isFinite(tent.x) && Number.isFinite(tent.z)) tents.push(createTent(scene, tent.x, tent.z));
    applySavedWorldState();
    return true;
  } catch (error) { console.warn('Saved expedition could not be restored', error); return false; }
}
function applySavedWorldState() {
  for (const item of world.interactables) {
    if (item.type === 'beacon' && (state.questBits & (1 << Number(item.id.split('-').at(-1))))) activateBeacon(item, false);
    if (item.type === 'crate' && searchedIds.has(item.id)) { item.searched = true; item.mesh.visible = false; }
    if (item.type === 'resource' && collectedIds.has(item.id)) { item.used = true; item.mesh.visible = false; }
  }
  playerPosition.set(state.x, terrainHeight(state.x, state.z), state.z);
  playerFacing = Number.isFinite(state.yaw) ? state.yaw : Math.PI;
}
function activateBeacon(item, record = true) {
  if (item.activated) return;
  item.activated = true; item.lens.material.emissive.set(0x78c98a); item.lens.material.emissiveIntensity = 2.4;
  item.point.color.set(0x84d89c); item.point.intensity = 4.5; item.point.distance = 14;
  const bit = Number(item.id.split('-').at(-1));
  applyQuestBit(state, bit);
  if (record) journal('Восстановлен сигнальный маяк. Сигнал ' + questProgress(state) + ' из 3.', 'СВЯЗЬ');
  updateMission(); saveGame();
}
function updateMission() {
  const count = questProgress(state), done = count >= 3;
  $('missionName').textContent = done ? 'СВЯЗЬ ВОССТАНОВЛЕНА' : 'НОЧНОЙ СИГНАЛ';
  $('missionText').textContent = done ? 'Вернись к сторожке и передай координаты спасательной группе.' : 'Найди три сигнальных маяка и восстанови связь со сторожкой.';
  $('missionCount').textContent = count + ' / 3';
  $('missionProgress').style.width = (count / 3 * 100) + '%';
  if (done) $('missionDistance').textContent = 'ВОЗВРАЩАЙСЯ НА БАЗУ';
  else { let nearest = Infinity; for (const item of world.interactables) if (item.type === 'beacon' && !item.activated) nearest = Math.min(nearest, distance2D(playerPosition, item.position)); $('missionDistance').textContent = Number.isFinite(nearest) ? 'БЛИЖАЙШИЙ МАЯК · ' + Math.round(nearest) + ' М' : 'МАЯКИ · ПОИСК'; }
  const heading = ((cameraYaw * 180 / Math.PI) % 360 + 360) % 360;
  $('compassHeading').textContent = String(Math.round(heading)).padStart(3, '0') + '°';
  $('compassNeedle').style.transform = 'translateX(-50%) rotate(' + (-cameraYaw * 180 / Math.PI) + 'deg)';
}
function updateFlashlight(dt) {
  const active = state.flashlightOn && state.battery > 0;
  flashlight.visible = active; flashlightFill.visible = active; flashBeam.visible = active; flashlightDust.visible = active;
  if (!playerRig) return;
  camera.updateMatrixWorld(true);
  camera.getWorldDirection(lightDirection).normalize();
  rightVector.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
  cameraUpVector.setFromMatrixColumn(camera.matrixWorld, 1).normalize();
  // The beam begins just ahead of the visible right-hand flashlight.
  lightPosition.copy(camera.position)
    .addScaledVector(lightDirection, .76)
    .addScaledVector(rightVector, .27)
    .addScaledVector(cameraUpVector, -.22);
  lightTarget.copy(lightPosition).addScaledVector(lightDirection, 28);
  flashlight.position.copy(lightPosition);
  flashlight.target.position.copy(lightTarget);
  flashlightFill.position.copy(lightPosition);
  flashBeam.position.copy(lightPosition);
  flashBeam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), lightDirection);
  const power = clamp(state.battery / 100, .25, 1);
  flashlight.intensity = 1050 * power;
  flashlightFill.intensity = 9 * power;
  beamMat.opacity = .025 + power * .035;
  dustMaterial.opacity = .16 + power * .24;
  playerRig.flashlightModel?.traverse?.(object => {
    if (object.material?.emissive) object.material.emissiveIntensity = active ? 2.2 : 0;
  });
}
function mountFirstPersonArms() {
  if (firstPersonArms) camera.remove(firstPersonArms);
  firstPersonArms = new THREE.Group();
  firstPersonArms.name = 'first-person-visible-arms';
  firstPersonLeftArm = playerRig.modelParts.arms[0].shoulder.clone(true);
  firstPersonRightArm = playerRig.modelParts.arms[1].shoulder.clone(true);
  firstPersonLeftArm.name = 'first-person-left-arm';
  firstPersonRightArm.name = 'first-person-right-arm';
  firstPersonLeftArm.position.set(-.35, -.055, -.56);
  firstPersonRightArm.position.set(.35, -.045, -.58);
  firstPersonLeftArm.rotation.set(.72, 0, -.14);
  firstPersonRightArm.rotation.set(.82, 0, .14);
  firstPersonLeftArm.scale.setScalar(.88);
  firstPersonRightArm.scale.setScalar(.88);
  firstPersonArms.add(firstPersonLeftArm, firstPersonRightArm);
  camera.add(firstPersonArms);
  firstPersonArms.position.set(0, 0, 0);
}
function unmountFirstPersonArms() {
  if (firstPersonArms) camera.remove(firstPersonArms);
  firstPersonArms = null;
  firstPersonLeftArm = null;
  firstPersonRightArm = null;
}
function updateCamera(dt) {
  const crouching = keys.ControlLeft || keys.ControlRight;
  const eyeHeight = crouching ? 1.12 : 1.66;
  const bobAmplitude = isSprinting ? .034 : .018;
  const bobSpeed = isSprinting ? 15 : 10;
  const headBob = movement.lengthSq() > .001 ? Math.sin(elapsed * bobSpeed) * bobAmplitude : 0;
  const desired = new THREE.Vector3(playerPosition.x, playerPosition.y + eyeHeight + headBob, playerPosition.z);
  camera.position.lerp(desired, 1 - Math.exp(-dt * 18));
  const cp = Math.cos(cameraPitch), sp = Math.sin(cameraPitch);
  lightDirection.set(-Math.sin(cameraYaw) * cp, -sp, -Math.cos(cameraYaw) * cp).normalize();
  playerTarget.copy(camera.position).add(lightDirection);
  camera.lookAt(playerTarget);
  const armSway = movement.lengthSq() > .001
    ? Math.sin(elapsed * (isSprinting ? 15 : 10)) * (isSprinting ? .035 : .018)
    : 0;
  if (firstPersonLeftArm) firstPersonLeftArm.position.y = -.055 + armSway;
  if (firstPersonRightArm) firstPersonRightArm.position.y = -.045 - armSway * .75;
}
function resolveWorldCollision(position) {
  const playerRadius = .47;
  const resolveBuckets = spatial => {
    if (!spatial) return;
    const cell = spatial.cellSize;
    const cx = Math.floor(position.x / cell), cz = Math.floor(position.z / cell);
    for (let z = cz - 1; z <= cz + 1; z++) {
      for (let x = cx - 1; x <= cx + 1; x++) {
        const items = spatial.buckets.get(x + ':' + z);
        if (!items) continue;
        for (const item of items) {
          const dx = position.x - item.x, dz = position.z - item.z;
          const radius = playerRadius + (item.radius || .42);
          const distance = Math.hypot(dx, dz);
          if (distance < radius) {
            const push = (radius - distance) / Math.max(distance, .001);
            position.x += (dx || .01) * push; position.z += (dz || .01) * push;
          }
        }
      }
    }
  };
  resolveBuckets(world.treeBuckets);
  resolveBuckets(world.rockBuckets);
}
function resolveCabinCollision(position) {
  const x = position.x, z = position.z + 31;
  if (Math.abs(x) < 3.45 && Math.abs(z) < 2.62) return;
  if (z > 2.62 && z < 3.65 && Math.abs(x) < .78) return;
  if (Math.abs(x) > 4.38 || Math.abs(z) > 3.65) return;
  if (z > 2.62) position.z = -31 + 3.66;
  else if (z < -2.62) position.z = -31 - 3.66;
  else if (x > 3.45) position.x = 4.39;
  else if (x < -3.45) position.x = -4.39;
}
function addWorldDiscovery() {
  const locations = [
    { id: 'ranger-cabin', name: 'СТАРАЯ СТОРОЖКА', x: 0, z: -31, radius: 12 },
    { id: 'river-crossing', name: 'РЕЧНАЯ ПЕРЕПРАВА', x: 28, z: riverCenterZ(28), radius: 13 },
    { id: 'north-clear', name: 'СЕВЕРНАЯ ПРОСЕКА', x: -74, z: -86, radius: 18 },
    { id: 'east-shore', name: 'ВОСТОЧНЫЙ БЕРЕГ', x: 78, z: 62, radius: 16 },
  ];
  for (const loc of locations) {
    if (!discoveredSet.has(loc.id) && Math.hypot(playerPosition.x - loc.x, playerPosition.z - loc.z) < loc.radius) {
      discoveredSet.add(loc.id); state.discovered = [...discoveredSet];
      journal('Обнаружена локация: ' + loc.name + '.', 'ИССЛЕДОВАНИЕ'); saveGame();
    }
  }
}
function nearestInteractable() {
  let best = null, bestD = 3.25;
  for (const item of world.interactables) {
    if (!item.mesh.visible || item.used || item.activated || item.searched) continue;
    const d = distance2D(playerPosition, item.position);
    if (d < bestD) { best = item; bestD = d; }
  }
  const cabinDistance = Math.hypot(playerPosition.x, playerPosition.z + 31);
  if (cabinDistance < 6.5 && (!best || cabinDistance < bestD)) {
    return { type: 'cabin', position: new THREE.Vector3(0, terrainHeight(0, -31), -31), label: questProgress(state) >= 3 ? 'ЗАВЕРШИТЬ ЭКСПЕДИЦИЮ' : 'ОТДОХНУТЬ В СТОРОЖКЕ' };
  }
  for (const fire of campfires) {
    const d = distance2D(playerPosition, fire.position);
    if (d < 3.5 && d < bestD) { best = { ...fire, label: 'СОГРЕТЬСЯ У КОСТРА' }; bestD = d; }
  }
  for (const tent of tents) {
    const d = distance2D(playerPosition, tent.position);
    if (d < 3.5 && d < bestD) { best = { ...tent, label: 'ОТДОХНУТЬ В ПАЛАТКЕ' }; bestD = d; }
  }
  if (!best) {
    let closest = null, closestDistance = 8.5;
    for (const animal of wildlife.animals) {
      const d = distance2D(playerPosition, { x: animal.x, z: animal.z });
      if (!animal.observed && d > 3.2 && d < closestDistance) { closest = animal; closestDistance = d; }
    }
    if (closest) best = { type: 'wildlife', animal: closest, position: new THREE.Vector3(closest.x, terrainHeight(closest.x, closest.z), closest.z), label: 'НАБЛЮДАТЬ · ' + closest.label };
  }
  for (const secret of fieldSecrets.points) {
    if (secret.found || !secret.mesh.visible) continue;
    const d = Math.hypot(playerPosition.x - secret.x, playerPosition.z - secret.z);
    if (d < bestD) { best = { type: 'field-secret', secret, position: new THREE.Vector3(secret.x, secret.y, secret.z), label: 'НАЙТИ · ' + secret.title }; bestD = d; }
  }
  return best;
}
function restAtPlace(name) {
  state.worldMinutes = nextDawn(state.worldMinutes);
  state.stamina = 100; state.warmth = 100; state.hunger = Math.max(0, state.hunger - 4);
  state.health = clamp(state.health + 12, 0, 100); state.battery = clamp(state.battery + 55, 0, 100);
  state.flashlightOn = true;
  journal('Отдых в безопасном месте: ' + name + '. Проснулся на рассвете.', 'СОН');
  say('ТЫ ОТДОХНУЛ · СИЛЫ ВОССТАНОВЛЕНЫ'); saveGame(); updateHUD();
}
function interact() {
  if (!currentInteraction) return;
  const item = currentInteraction;
  if (item.type === 'beacon') { activateBeacon(item); say('СИГНАЛ ВОССТАНОВЛЕН'); }
  else if (item.type === 'crate') {
    item.searched = true; searchedIds.add(item.id); item.mesh.visible = false;
    const roll = Math.random();
    if (roll < .34) { state.wood += 2; say('НАЙДЕНЫ МАТЕРИАЛЫ · +2 ДЕРЕВА'); }
    else if (roll < .68) { state.herbs += 2; say('НАЙДЕНЫ ЛЕСНЫЕ ТРАВЫ · +2'); }
    else { state.berries += 3; say('НАЙДЕНЫ ЯГОДЫ · +3'); }
    journal('Обыскан ящик с припасами.', 'НАХОДКА'); updateHUD(); saveGame();
  } else if (item.type === 'resource') {
    item.used = true; collectedIds.add(item.id); item.mesh.visible = false;
    if (item.resource === 'herbs') state.herbs += 1;
    else state.berries += 2;
    journal(item.resource === 'herbs' ? 'Собраны лесные травы.' : 'Собраны лесные ягоды.', 'СБОР');
    say(item.resource === 'herbs' ? 'СОБРАНЫ ЛЕСНЫЕ ТРАВЫ' : 'СОБРАНЫ ЯГОДЫ');
    updateHUD(); saveGame();
  } else if (item.type === 'field-secret') {
    const secret = item.secret;
    if (secret && fieldSecrets.collect(secret)) {
      foundFieldSecrets.add(secret.id);
      const reward = secret.reward;
      if (reward.kind === 'wood') state.wood += reward.amount;
      else if (reward.kind === 'herbs') state.herbs += reward.amount;
      else if (reward.kind === 'berries') state.berries += reward.amount;
      else if (reward.kind === 'battery') state.battery = clamp(state.battery + reward.amount, 0, 100);
      else if (reward.kind === 'stamina') state.stamina = clamp(state.stamina + reward.amount, 0, 100);
      else if (reward.kind === 'warmth') state.warmth = clamp(state.warmth + reward.amount, 0, 100);
      else if (reward.kind === 'health') state.health = clamp(state.health + reward.amount, 0, 100);
      journal('Секрет найден: ' + secret.title + '. ' + secret.description, '67 СЕКРЕТОВ');
      say('НАХОДКА: ' + secret.mark + ' · ' + reward.label);
      renderFieldBook(); updateHUD(); saveGame();
    }
  } else if (item.type === 'cabin') {
    if (questProgress(state) >= 3) { journal('Экспедиция завершена. Связь со спасательной группой восстановлена.', 'ИТОГ'); say('ЭКСПЕДИЦИЯ ЗАВЕРШЕНА'); }
    else restAtPlace('СТОРОЖКА');
  } else if (item.type === 'campfire' || item.type === 'tent') restAtPlace(item.type === 'campfire' ? 'КОСТЁР' : 'ПАЛАТКА');
  else if (item.type === 'wildlife') { item.animal.observed = true; journal('Ты спокойно наблюдал за животным: ' + item.animal.label.toLowerCase() + '.', 'ЖИВАЯ ПРИРОДА'); say('ЖИВОЕ СУЩЕСТВО ЗАМЕЧЕНО · ' + item.animal.label); }
  currentInteraction = null; $('interaction').classList.add('hidden');
}
function updateInteraction() {
  currentInteraction = nearestInteractable();
  const panel = $('interaction');
  if (currentInteraction && !paused && gameStarted && !inventoryOpen && !journalOpen && !mapOpen && !fieldBookOpen) {
    $('interactionText').textContent = currentInteraction.label || 'ВЗАИМОДЕЙСТВОВАТЬ';
    panel.classList.remove('hidden');
  } else panel.classList.add('hidden');
}
function craftFire() {
  if (state.wood < 3) { say('НУЖНО 3 ДЕРЕВА'); return; }
  const forward = new THREE.Vector3(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw));
  const x = playerPosition.x + forward.x * 2.1, z = playerPosition.z + forward.z * 2.1;
  const fire = createCampfire(scene, x, z); fire.fuel = 260; campfires.push(fire);
  state.wood -= 3; journal('Построен полевой костёр. Он поддерживает тепло рядом.', 'СТРОИТЕЛЬСТВО');
  say('КОСТЁР РАЗОЖЖЁН'); updateHUD(); saveGame();
}
function craftShelter() {
  if (state.wood < 6 || state.herbs < 3) { say('НУЖНО 6 ДЕРЕВА И 3 ТРАВЫ'); return; }
  const forward = new THREE.Vector3(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw));
  const x = playerPosition.x + forward.x * 3.5, z = playerPosition.z + forward.z * 3.5;
  tents.push(createTent(scene, x, z)); state.wood -= 6; state.herbs -= 3;
  journal('Построена палатка. Здесь можно переждать ночь.', 'СТРОИТЕЛЬСТВО');
  say('ПАЛАТКА ПОСТРОЕНА'); updateHUD(); saveGame();
}
function renderInventory() {
  const items = [['ДЕРЕВО', state.wood], ['ЛЕСНЫЕ ТРАВЫ', state.herbs], ['ЯГОДЫ', state.berries], ['АПТЕЧКИ', state.medkits], ['ЗДОРОВЬЕ', Math.round(state.health) + '%'], ['ЗАРЯД ФОНАРЯ', Math.round(state.battery) + '%'], ['СИГНАЛЫ', questProgress(state) + ' / 3']];
  $('inventoryGrid').innerHTML = items.map(([name, value]) => '<div class="inventory-cell"><span>' + name + '</span><b>' + value + '</b></div>').join('');
}
function renderJournal() {
  $('journalEntries').innerHTML = state.journal.slice().reverse().map(entry => '<article class="journal-entry"><time>' + (entry.time || '') + ' · ' + entry.category + '</time><p>' + entry.text + '</p></article>').join('');
}
function renderFieldBook() {
  const count = foundFieldSecrets.size;
  $('fieldBookProgress').textContent = count + ' / ' + FIELD_SECRETS.length + ' НАЙДЕНО';
  $('fieldBookBar').style.width = (count / FIELD_SECRETS.length * 100) + '%';
  $('fieldBookList').innerHTML = FIELD_SECRETS.map((entry, index) => {
    const found = foundFieldSecrets.has(entry.id);
    const secret = fieldSecrets.points[index];
    return '<article class="field-entry ' + (found ? 'found' : 'locked') + '"><div class="field-entry-number">' + String(index + 1).padStart(2, '0') + '</div><div class="field-entry-copy"><b>' + (found ? entry.title : 'НЕИЗВЕСТНАЯ НАХОДКА') + '</b><p>' + (found ? entry.description : 'Подсказка: ' + secret.hint + '. Ищи детализированный предмет в этом секторе.') + '</p></div><span>' + (found ? '✓ ' + secret.reward.label : 'ЗАКРЫТО') + '</span></article>';
  }).join('');
}
function renderMap(canvasElement) {
  if (!canvasElement) return;
  const ctx = canvasElement.getContext('2d'), size = canvasElement.width, center = size / 2, range = canvasElement.width > 300 ? 185 : 96, scale = size * .44 / range;
  const point = (x, z) => ({ x: center + (x - playerPosition.x) * scale, y: center + (z - playerPosition.z) * scale });
  ctx.clearRect(0, 0, size, size); ctx.fillStyle = '#142019'; ctx.fillRect(0, 0, size, size);
  ctx.save(); ctx.beginPath(); ctx.arc(center, center, center - 3, 0, Math.PI * 2); ctx.clip();
  ctx.strokeStyle = 'rgba(134,168,159,.7)'; ctx.lineWidth = canvasElement.width > 300 ? 8 : 4; ctx.beginPath();
  let started = false;
  for (let i = 0; i <= 150; i++) {
    const x = playerPosition.x - range + i / 150 * range * 2, z = riverCenterZ(x), p = point(x, z);
    if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  for (const tree of world.trees) {
    const p = point(tree.x, tree.z);
    if (Math.abs(p.x - center) < center && Math.abs(p.y - center) < center) {
      ctx.fillStyle = '#4c6b47'; ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
    }
  }
  for (const item of world.interactables) {
    if (!item.mesh.visible || item.used || item.activated || item.searched) continue;
    const p = point(item.position.x, item.position.z);
    if (item.type === 'beacon') ctx.fillStyle = '#d6db98';
    else if (item.type === 'crate') ctx.fillStyle = '#d4af7b';
    else ctx.fillStyle = '#8db28b';
    ctx.beginPath(); ctx.arc(p.x, p.y, canvasElement.width > 300 ? 5 : 2.5, 0, Math.PI * 2); ctx.fill();
  }
  for (const animal of wildlife.animals) {
    const p = point(animal.x, animal.z);
    if (p.x < 0 || p.x > size || p.y < 0 || p.y > size) continue;
    ctx.fillStyle = animal.type === 'deer' ? '#d9c28f' : animal.type === 'fox' ? '#d18a58' : '#9fa9a1';
    ctx.beginPath(); ctx.arc(p.x, p.y, canvasElement.width > 300 ? 5 : 3, 0, Math.PI * 2); ctx.fill();
  }
  const cabin = point(0, -31); ctx.fillStyle = '#d5af7a'; ctx.fillRect(cabin.x - 4, cabin.y - 4, 8, 8);
  ctx.restore();
  ctx.save(); ctx.translate(center, center); ctx.rotate(-cameraYaw);
  ctx.fillStyle = '#e8f0db'; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(7, 7); ctx.lineTo(0, 4); ctx.lineTo(-7, 7); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function updateHUD() {
  const values = [['health', state.health], ['stamina', state.stamina], ['warmth', state.warmth], ['hunger', state.hunger]];
  for (const [name, value] of values) {
    $(name + 'Value').textContent = Math.round(value);
    $(name + 'Bar').style.width = clamp(value, 0, 100) + '%';
  }
  $('batteryText').textContent = (state.flashlightOn && state.battery > 0 ? 'АКТИВЕН' : 'ВЫКЛЮЧЕН') + ' · ' + Math.round(state.battery) + '%';
  $('woodValue').textContent = state.wood; $('herbValue').textContent = state.herbs;
  $('berryValue').textContent = state.berries; $('medkitValue').textContent = state.medkits;
  $('secretCount').textContent = foundFieldSecrets.size + '/' + FIELD_SECRETS.length;
  updateMission();
}
function setPanel(which, show) {
  const ids = { inventory: 'inventoryScreen', journal: 'journalScreen', map: 'mapScreen', settings: 'settingsScreen', fieldBook: 'fieldBookScreen' };
  const id = ids[which]; if (!id) return;
  $(id).classList.toggle('hidden', !show);
  if (which === 'inventory' && show) renderInventory();
  if (which === 'journal' && show) renderJournal();
  if (which === 'map' && show) renderMap($('largeMap'));
  if (which === 'settings' && show) $('qualitySelect').focus();
  if (which === 'fieldBook' && show) renderFieldBook();
  if (which === 'inventory') inventoryOpen = show;
  if (which === 'journal') journalOpen = show;
  if (which === 'map') mapOpen = show;
  if (which === 'settings') settingsOpen = show;
  if (which === 'fieldBook') fieldBookOpen = show;
}
function pauseGame() {
  if (!gameStarted) return;
  paused = true; saveGame(); document.exitPointerLock?.();
  $('pauseScreen').classList.remove('hidden');
  $('hud').classList.add('hidden');
  $('interaction').classList.add('hidden');
}
function resumeGame() {
  paused = false; $('pauseScreen').classList.add('hidden'); $('hud').classList.remove('hidden');
  canvas.requestPointerLock?.();
}
function startAudio() {
  if (audioContext) { audioContext.resume?.(); return; }
  try {
    audioContext = new AudioContext();
    const length = audioContext.sampleRate * 2, buffer = audioContext.createBuffer(1, length, audioContext.sampleRate), data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * .25;
    windSource = audioContext.createBufferSource(); windSource.buffer = buffer; windSource.loop = true;
    const filter = audioContext.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 240;
    audioGain = audioContext.createGain(); audioGain.gain.value = Number($('volume').value) * .12;
    windSource.connect(filter); filter.connect(audioGain); audioGain.connect(audioContext.destination); windSource.start();
  } catch (error) { console.warn('Ambient audio unavailable', error); }
}
function applyQuality(level) {
  const presets = { high: { ratio: 1, bloom: .32, ao: 7 }, epic: { ratio: 1.25, bloom: .43, ao: 10 }, ultra: { ratio: 1.5, bloom: .52, ao: 12 } };
  const choice = presets[level] || presets.ultra;
  const lowPower = innerWidth < 760 || (navigator.hardwareConcurrency || 8) <= 4;
  qualityLevel = level;
  maxRenderRatio = Math.min(devicePixelRatio || 1, choice.ratio, lowPower ? 1.05 : 1.5);
  adaptivePixelRatio = maxRenderRatio;
  renderer.setPixelRatio(adaptivePixelRatio);
  renderer.setSize(innerWidth, innerHeight, false);
  composer.setPixelRatio(adaptivePixelRatio); composer.setSize(innerWidth, innerHeight);
  bloom.strength = choice.bloom; ssaoPass.kernelRadius = choice.ao;
  ssaoPass.enabled = !lowPower && level !== 'high';
  renderer.shadowMap.enabled = !lowPower && level !== 'high';
  sun.castShadow = renderer.shadowMap.enabled;
  flashlight.castShadow = false;
  try { localStorage.setItem('lost-world-quality', level); } catch {}
}
function updateAdaptivePerformance(dt) {
  if (document.hidden) return;
  fpsFrames++;
  fpsSampleTimer += dt;
  adaptiveCooldown = Math.max(0, adaptiveCooldown - dt);
  if (fpsSampleTimer < 1.25) return;
  measuredFPS = fpsFrames / fpsSampleTimer;
  fpsFrames = 0;
  fpsSampleTimer = 0;
  $('fpsLabel').textContent = 'FPS ' + Math.round(measuredFPS);
  if (adaptiveCooldown > 0) return;
  let nextRatio = adaptivePixelRatio;
  if (measuredFPS < 43) {
    nextRatio = Math.max(.78, adaptivePixelRatio - .10);
    if (ssaoPass.enabled) ssaoPass.enabled = false;
  } else if (measuredFPS > 57 && adaptivePixelRatio < maxRenderRatio) {
    nextRatio = Math.min(maxRenderRatio, adaptivePixelRatio + .04);
    const lowPower = innerWidth < 760 || (navigator.hardwareConcurrency || 8) <= 4;
    if (!lowPower && qualityLevel !== 'high' && measuredFPS > 59) ssaoPass.enabled = true;
  }
  if (Math.abs(nextRatio - adaptivePixelRatio) > .005) {
    adaptivePixelRatio = nextRatio;
    renderer.setPixelRatio(adaptivePixelRatio);
    renderer.setSize(innerWidth, innerHeight, false);
    composer.setPixelRatio(adaptivePixelRatio);
    composer.setSize(innerWidth, innerHeight);
    adaptiveCooldown = 2.2;
  }
}
function setDayNight(dt) {
  // One complete in-game day/night cycle takes two real-time minutes.
  state.worldMinutes += dt * 12;
  const daylight = getDaylight(state.worldMinutes);
  skyMaterial.uniforms.uDaylight.value = daylight;
  skyMaterial.uniforms.uTime.value = elapsed;
  fireflyMaterial.uniforms.uNight.value = 1 - clamp(daylight * 2.2, 0, 1);
  // Bright natural daylight; cool moonlit ambience after sunset.
  hemi.intensity = .22 + daylight * 1.12;
  hemi.color.setRGB(.30 + daylight * .43, .38 + daylight * .48, .72 + daylight * .28);
  hemi.groundColor.setRGB(.018 + daylight * .13, .028 + daylight * .17, .075 + daylight * .06);
  sun.intensity = .035 + daylight * 2.05;
  sun.color.setRGB(1.0, .68 + daylight * .25, .48 + daylight * .46);
  fill.intensity = .14 + daylight * .24;
  fill.color.setRGB(.34 + daylight * .32, .22 + daylight * .32, .58 + daylight * .22);
  neonBlue.intensity = 5.2 * (.18 + (1 - daylight) * .82);
  neonPink.intensity = 3.8 * (.12 + (1 - daylight) * .88);
  sun.position.set(playerPosition.x - 38, playerPosition.y + 55, playerPosition.z + 24);
  sun.target.position.copy(playerPosition);
  neonBlue.position.set(playerPosition.x + 18, playerPosition.y + 9, playerPosition.z - 20);
  neonPink.position.set(playerPosition.x - 20, playerPosition.y + 5, playerPosition.z + 17);
  // Atmospheric distance fades: warm, airy daytime haze and deeper blue night mist.
  scene.fog.color.setRGB(.028 + daylight * .34 + mistLevel * .14, .036 + daylight * .39 + mistLevel * .16, .105 + daylight * .43 + mistLevel * .19);
  const mobileFog = innerWidth < 760;
  const fogFar = (mobileFog ? 106 : 154) + daylight * (mobileFog ? 34 : 52) - rainLevel * 13 - mistLevel * (mobileFog ? 18 : 28);
  scene.fog.near = fogFar * .38;
  scene.fog.far = fogFar;
  renderer.toneMappingExposure = 1.0 + daylight * .38;
  const clockTime = getClock(state.worldMinutes);
  $('dayLabel').textContent = 'DAY ' + String(clockTime.day).padStart(2, '0');
  $('clockLabel').textContent = clockTime.label;
  $('weatherLabel').textContent = weatherMode !== 'CLEAR' ? weatherMode : daylight < .08 ? 'NIGHT' : daylight < .36 ? 'DUSK' : 'CLEAR';
  const hour = Number(clockTime.hours);
  const phase = hour >= 5 && hour < 8 ? 'DAWN' : hour >= 8 && hour < 17 ? 'DAY' : hour >= 17 && hour < 20 ? 'DUSK' : 'NIGHT';
  $('phaseLabel').textContent = phase;
  $('cycleProgress').style.width = (((state.worldMinutes % 1440) / 1440) * 100).toFixed(1) + '%';
  sky.position.copy(playerPosition);
}
function updateSurvival(dt) {
  const insideCabin = Math.abs(playerPosition.x) < 3.4 && playerPosition.z > -34.3 && playerPosition.z < -28.2;
  const nearFire = campfires.some(f => distance2D(playerPosition, f.position) < 5);
  tickSurvival(state, dt, {
    moving: movement.lengthSq() > .001,
    sprinting: isSprinting && movement.lengthSq() > .001,
    flashlightOn: state.flashlightOn,
  }, { rain: rainLevel, sheltered: insideCabin || tents.some(t => distance2D(playerPosition, t.position) < 3.3), nearFire });
  if (state.stamina <= 0.5) sprintLocked = true;
  if (sprintLocked && state.stamina >= 23) sprintLocked = false;
  if (state.battery <= 0) state.flashlightOn = false;
  if (state.health <= 0) {
    state.health = 62; state.hunger = 48; state.warmth = 62; state.stamina = 80;
    playerPosition.set(0, terrainHeight(0, -20), -20);
    say('ТЫ ОЧНУЛСЯ У СТОРОЖКИ'); journal('После потери сил экспедиция продолжена от базы.', 'СОСТОЯНИЕ');
  }
}
function updatePlayer(dt) {
  const input = {
    forward: keys.KeyW || keys.ArrowUp, backward: keys.KeyS || keys.ArrowDown,
    left: keys.KeyA || keys.ArrowLeft, right: keys.KeyD || keys.ArrowRight,
  };
  const vec = movementVector(input, cameraYaw);
  movement.set(vec.x, 0, vec.z);
  const crouching = keys.ControlLeft || keys.ControlRight;
  const sprinting = (keys.ShiftLeft || keys.ShiftRight) && !crouching && !sprintLocked && state.stamina > 1;
  isSprinting = sprinting;
  const speed = crouching ? 1.65 : sprinting ? 7.0 : 4.0;
  const oldX = playerPosition.x, oldZ = playerPosition.z;
  if (movement.lengthSq() > 0) {
    playerPosition.x += movement.x * speed * dt;
    playerPosition.z += movement.z * speed * dt;
    const safe = new THREE.Vector3(playerPosition.x, 0, playerPosition.z);
    resolveWorldCollision(safe); resolveCabinCollision(safe); playerPosition.x = safe.x; playerPosition.z = safe.z;
  }
  // In first-person, the body and the hand-held flashlight follow the view,
  // while movement remains camera-relative (including strafing).
  playerFacing = cameraYaw;
  playerPosition.x = clamp(playerPosition.x, -210, 210);
  playerPosition.z = clamp(playerPosition.z, -210, 210);
  const floor = terrainHeight(playerPosition.x, playerPosition.z);
  if (keys.Space && grounded) { verticalVelocity = 6.2; grounded = false; keys.Space = false; }
  verticalVelocity -= 18 * dt;
  playerY += verticalVelocity * dt;
  if (playerY <= 0) { playerY = 0; verticalVelocity = 0; grounded = true; }
  playerPosition.y = floor + playerY;
  playerRig.root.position.copy(playerPosition);
  playerRig.root.rotation.y = playerFacing;
  playerRig.root.scale.y = crouching ? .92 : 1;
  playerRig.setMotion(movement.lengthSq() > .001, sprinting, crouching);
  if (playerPosition.x !== oldX || playerPosition.z !== oldZ) state.x = playerPosition.x, state.z = playerPosition.z;
  state.yaw = playerFacing;
  updateCamera(dt);
}
function updateFireflies(dt) {
  fireflyField.position.x = playerPosition.x;
  fireflyField.position.z = playerPosition.z;
  fireflyMaterial.uniforms.uTime.value = elapsed;
  fireflyRebuildTimer += dt;
  if (fireflyRebuildTimer >= .45) {
    fireflyRebuildTimer = 0;
    for (let i = 0; i < fireflyCount; i++) {
      const offset = fireflyOffsets[i];
      fireflyPositions[i * 3 + 1] = terrainHeight(playerPosition.x + offset.x, playerPosition.z + offset.z) + offset.lift;
    }
    fireflyGeometry.attributes.position.needsUpdate = true;
  }
}
function updateWorldStreaming(dt) {
  streamTimer += dt;
  if (streamTimer < .16) return;
  streamTimer = 0;
  camera.updateMatrixWorld();
  streamProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  streamFrustum.setFromProjectionMatrix(streamProjection);
  const mobile = innerWidth < 760;
  const viewDistance = Math.min(scene.fog.far + 12, mobile ? 142 : 204);
  let active = 0;
  for (const chunk of world.streamChunks) {
    const dx = chunk.x - playerPosition.x;
    const dz = chunk.z - playerPosition.z;
    const limit = viewDistance + chunk.radius;
    const inRange = dx * dx + dz * dz <= limit * limit;
    let inView = false;
    if (inRange && chunk.mesh.boundingSphere) {
      streamSphere.copy(chunk.mesh.boundingSphere).applyMatrix4(chunk.mesh.matrixWorld);
      inView = streamFrustum.intersectsSphere(streamSphere);
    }
    const visible = inRange && inView;
    if (chunk.mesh.visible !== visible) chunk.mesh.visible = visible;
    if (visible) active++;
  }
  for (const chunk of fieldSecrets.chunks) {
    const dx = chunk.x - playerPosition.x;
    const dz = chunk.z - playerPosition.z;
    const near = dx * dx + dz * dz < (viewDistance + chunk.radius) * (viewDistance + chunk.radius);
    for (const mesh of chunk.meshes) {
      mesh.updateMatrixWorld(true);
      let inView = false;
      if (near && mesh.geometry.boundingSphere) {
        streamSphere.copy(mesh.geometry.boundingSphere).applyMatrix4(mesh.matrixWorld);
        inView = streamFrustum.intersectsSphere(streamSphere);
      }
      mesh.visible = near && inView;
    }
  }
  $('streamLabel').textContent = 'SECTORS ' + active + '/' + world.streamChunks.length;
}
function updateWorld(dt) {
  elapsed += dt;
  updateWorldStreaming(dt);
  updateFireflies(dt);
  wildlife.update(dt, playerPosition, elapsed);
  const weatherClock = elapsed % 240;
  let rainTarget = 0, mistTarget = .12;
  weatherMode = 'CLEAR';
  if (weatherClock >= 54 && weatherClock < 112) {
    weatherMode = 'LOW FOG'; mistTarget = .94;
  } else if (weatherClock >= 112 && weatherClock < 174) {
    weatherMode = 'NEON RAIN'; rainTarget = .64; mistTarget = .48;
  } else if (weatherClock >= 174 && weatherClock < 215) {
    weatherMode = 'ION STORM'; rainTarget = .98; mistTarget = .88;
  } else if (weatherClock >= 215) {
    weatherMode = 'CLEARING';
    const recovery = (weatherClock - 215) / 25;
    rainTarget = .64 * (1 - recovery);
    mistTarget = .12 + .68 * (1 - recovery);
  }
  rainLevel = THREE.MathUtils.damp(rainLevel, rainTarget, 1.15, dt);
  mistLevel = THREE.MathUtils.damp(mistLevel, mistTarget, 1.05, dt);
  world.rain.update(dt, playerPosition, rainLevel > .035 ? rainLevel : 0);
  world.mist.update(dt, playerPosition, elapsed, mistLevel, getDaylight(state.worldMinutes));
  const lightningClock = elapsed % 11.4;
  const boltA = Math.max(0, 1 - Math.abs(lightningClock - 2.4) / .055);
  const boltB = Math.max(0, 1 - Math.abs(lightningClock - 2.68) / .09) * .46;
  const boltC = Math.max(0, 1 - Math.abs(lightningClock - 8.1) / .065) * .72;
  const lightning = weatherMode === 'ION STORM' ? Math.min(1, boltA + boltB + boltC) : 0;
  stormFlash.intensity = lightning * 3.8;
  stormFlash.position.set(playerPosition.x - 30, playerPosition.y + 38, playerPosition.z - 35);
  stormFlash.target.position.copy(playerPosition);
  if (world.leafMat.userData.shader) world.leafMat.userData.shader.uniforms.uForestTime.value = elapsed;
  if (world.grassMat.userData.shader) world.grassMat.userData.shader.uniforms.uForestTime.value = elapsed;
  for (const fire of campfires) {
    fire.fuel = Math.max(0, fire.fuel - dt);
    fire.flame.visible = fire.fuel > 0; fire.light.intensity = fire.fuel > 0 ? 3.2 + Math.sin(elapsed * 8) * .45 : 0;
    fire.flame.scale.y = .82 + Math.sin(elapsed * 7) * .13;
  }
  for (const item of world.interactables) {
    if (item.type === 'beacon' && item.activated) item.point.intensity = 3.7 + Math.sin(elapsed * 2.8) * .4;
  }
  setDayNight(dt);
}
function updateMinimap() {
  renderMap($('miniMap'));
}
function beginExpedition(continueSave) {
  if (continueSave) {
    const loaded = loadGame();
    if (!loaded) { state = createPlayerState(); foundFieldSecrets.clear(); fieldSecrets.restore([]); say('СОХРАНЕНИЕ НЕ НАЙДЕНО · НАЧАТА НОВАЯ ЭКСПЕДИЦИЯ'); }
  } else {
    state = createPlayerState();
    collectedIds.clear(); searchedIds.clear(); discoveredSet.clear();
    foundFieldSecrets.clear(); fieldSecrets.restore([]);
    for (const fire of campfires) scene.remove(fire.group);
    for (const tent of tents) scene.remove(tent.group);
    campfires.length = 0; tents.length = 0;
    journal('Начата новая экспедиция. Исследуй лес и восстанови связь.', 'СИСТЕМА');
  }
  if (playerRig.root.parent) playerRig.root.parent.remove(playerRig.root);
  scene.add(playerRig.root);
  playerPosition.set(state.x, terrainHeight(state.x, state.z), state.z);
  playerFacing = Number.isFinite(state.yaw) ? state.yaw : Math.PI;
  cameraYaw = 0; cameraPitch = .13; sprintLocked = false;
  for (const item of world.interactables) {
    if (item.type === 'beacon') { item.activated = false; item.lens.material.emissive.set(0x142715); item.point.intensity = .15; item.mesh.visible = true; }
    if (item.type === 'crate') { item.searched = searchedIds.has(item.id); item.mesh.visible = !item.searched; }
    if (item.type === 'resource') { item.used = collectedIds.has(item.id); item.mesh.visible = !item.used; }
  }
  applySavedWorldState();
  cameraYaw = playerFacing;
  playerRig.root.visible = false;
  mountFirstPersonArms();
  gameStarted = true; paused = false;
  fireflyField.visible = true;
  for (const chunk of fieldSecrets.chunks) for (const mesh of chunk.meshes) mesh.visible = true;
  $('titleScreen').classList.add('hidden'); $('pauseScreen').classList.add('hidden'); $('hud').classList.remove('hidden');
  startAudio(); canvas.requestPointerLock?.(); updateHUD(); saveGame();
  if (!continueSave) say('ЭКСПЕДИЦИЯ НАЧАЛАСЬ · НАЙДИ ПЕРВЫЙ МАЯК');
}
function closeOverlay() {
  if (inventoryOpen) setPanel('inventory', false);
  else if (journalOpen) setPanel('journal', false);
  else if (mapOpen) setPanel('map', false);
  else if (settingsOpen) setPanel('settings', false);
  else if (fieldBookOpen) setPanel('fieldBook', false);
  else if (gameStarted && !paused) pauseGame();
  else if (paused) resumeGame();
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.04, Math.max(.001, (now - (frame.last || now)) / 1000)); frame.last = now;
  if (!playerRig) return;
  updateAdaptivePerformance(dt);
  if (gameStarted && !paused && !inventoryOpen && !journalOpen && !mapOpen && !settingsOpen && !fieldBookOpen) {
    updatePlayer(dt); updateWorld(dt); updateSurvival(dt);
    updateInteraction(); updateFlashlight(dt); playerRig.update(dt);
    saveTimer += dt; uiTimer += dt; mapTimer += dt; landmarkTimer += dt;
    if (saveTimer > 9) { saveTimer = 0; saveGame(); }
    if (uiTimer > .12) { uiTimer = 0; updateHUD(); }
    if (mapTimer > .3) { mapTimer = 0; updateMinimap(); }
    if (landmarkTimer > 1.4) { landmarkTimer = 0; addWorldDiscovery(); }
  } else {
    playerRig.setMotion(false, false);
    playerRig.update(dt);
    updateCamera(dt);
    if (gameStarted) updateFlashlight(dt);
  }
  try { composer.render(dt); } catch (error) { renderer.render(scene, camera); }
  if (previewRenderer && !gameStarted) {
    previewCharacterRoot.rotation.y = Math.sin(now * .00018) * .13;
    previewRenderer.render(previewScene, previewCamera);
  }
}
function resize() {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight, false); composer.setSize(innerWidth, innerHeight);
  if (previewRenderer) {
    const element = $('characterPreview');
    previewCamera.aspect = Math.max(1, element.clientWidth) / Math.max(1, element.clientHeight);
    previewCamera.updateProjectionMatrix(); previewRenderer.setSize(Math.max(1, element.clientWidth), Math.max(1, element.clientHeight), false);
  }
}
function bindUI() {
  $('startButton').addEventListener('click', () => beginExpedition(false));
  $('continueButton').addEventListener('click', () => beginExpedition(true));
  $('pauseButton').addEventListener('click', pauseGame);
  $('resumeButton').addEventListener('click', resumeGame);
  $('inventoryButton').addEventListener('click', () => setPanel('inventory', true));
  $('journalButton').addEventListener('click', () => setPanel('journal', true));
  $('fieldBookButton').addEventListener('click', () => setPanel('fieldBook', true));
  $('closeFieldBook').addEventListener('click', () => setPanel('fieldBook', false));
  $('returnMenuButton').addEventListener('click', () => { gameStarted = false; paused = false; fireflyField.visible = false; for (const chunk of fieldSecrets.chunks) for (const mesh of chunk.meshes) mesh.visible = false; saveGame(); unmountFirstPersonArms(); playerRig.root.visible = true; scene.remove(playerRig.root); previewScene.add(playerRig.root); playerRig.root.position.set(0,0,0); $('pauseScreen').classList.add('hidden'); $('titleScreen').classList.remove('hidden'); $('hud').classList.add('hidden'); });
  $('closeInventory').addEventListener('click', () => setPanel('inventory', false));
  $('closeJournal').addEventListener('click', () => setPanel('journal', false));
  $('closeMap').addEventListener('click', () => setPanel('map', false));
  $('settingsButton').addEventListener('click', () => setPanel('settings', true));
  $('closeSettings').addEventListener('click', () => setPanel('settings', false));
  $('settingsDone').addEventListener('click', () => setPanel('settings', false));
  $('craftMedkit').addEventListener('click', () => {
    if (!craftMedkit(state)) say('НУЖНО 3 ЛЕСНЫЕ ТРАВЫ'); else { journal('Собрана полевая аптечка.', 'СНАРЯЖЕНИЕ'); say('АПТЕЧКА СОБРАНА'); }
    renderInventory(); updateHUD(); saveGame();
  });
  $('useMedkit').addEventListener('click', () => {
    if (!useMedkit(state)) say('НЕТ АПТЕЧКИ ИЛИ ЗДОРОВЬЕ ПОЛНОЕ'); else { say('АПТЕЧКА ИСПОЛЬЗОВАНА'); journal('Использована полевая аптечка.', 'МЕДИЦИНА'); }
    renderInventory(); updateHUD(); saveGame();
  });
  $('craftFire').addEventListener('click', craftFire);
  $('craftTent').addEventListener('click', craftShelter);
  $('qualitySelect').addEventListener('change', e => applyQuality(e.target.value));
  $('sensitivity').addEventListener('input', e => { mouseSensitivity = Number(e.target.value); try { localStorage.setItem('lost-world-sensitivity', String(mouseSensitivity)); } catch {} });
  $('volume').addEventListener('input', e => { if (audioGain) audioGain.gain.value = Number(e.target.value) * .12; });
  canvas.addEventListener('click', () => { if (gameStarted && !paused) canvas.requestPointerLock?.(); });
  document.addEventListener('pointerlockchange', () => { pointerLocked = document.pointerLockElement === canvas; });
  document.addEventListener('pointerlockerror', () => { pointerLocked = false; });
  canvas.addEventListener('mousedown', e => { if (!pointerLocked) { dragging = true; } });
  addEventListener('mouseup', () => { dragging = false; });
  document.addEventListener('mousemove', e => {
    if (!gameStarted || paused || inventoryOpen || journalOpen || mapOpen || settingsOpen || fieldBookOpen) return;
    if (!pointerLocked && !dragging) return;
    const dx = pointerLocked ? e.movementX : e.movementX || 0, dy = pointerLocked ? e.movementY : e.movementY || 0;
    cameraYaw -= dx * .0021 * mouseSensitivity;
    cameraPitch = clamp(cameraPitch + dy * .0017 * mouseSensitivity, -.62, .62);
  });
  document.addEventListener('keydown', e => {
    keys[e.code] = true;
    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && gameStarted) e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'Escape') { closeOverlay(); return; }
    if (!gameStarted || paused) return;
    if (e.code === 'KeyE') interact();
    if (e.code === 'KeyF') { state.flashlightOn = !state.flashlightOn && state.battery > 0; updateFlashlight(0); saveGame(); }
    if (e.code === 'Tab') { e.preventDefault(); setPanel('inventory', !inventoryOpen); }
    if (e.code === 'KeyJ') setPanel('journal', !journalOpen);
    if (e.code === 'KeyM') setPanel('map', !mapOpen);
    if (e.code === 'KeyK') setPanel('fieldBook', !fieldBookOpen);
  });
  document.addEventListener('keyup', e => { keys[e.code] = false; });
  addEventListener('blur', () => { for (const code of Object.keys(keys)) keys[code] = false; dragging = false; });
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveGame(); });
  addEventListener('pagehide', saveGame);
}
let previewRenderer = null, previewScene = null, previewCamera = null, previewCharacterRoot = null;
let previewCharacter = null, mouseSensitivity = 1;
try { mouseSensitivity = Number(localStorage.getItem('lost-world-sensitivity')) || 1; } catch {}
async function init() {
  $('bootLabel').textContent = 'СОЗДАНИЕ ЛЕСНОГО СЕКТОРА';
  const preview = $('characterPreview');
  try {
    previewRenderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
    previewRenderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.25));
    previewRenderer.setSize(Math.max(1, preview.clientWidth), Math.max(1, preview.clientHeight), false);
    previewRenderer.outputColorSpace = THREE.SRGBColorSpace;
    previewRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    previewRenderer.toneMappingExposure = 1.12;
    preview.appendChild(previewRenderer.domElement);
  } catch (previewError) {
    console.warn('Character preview disabled; keeping the main game renderer.', previewError);
    previewRenderer = null;
    preview.style.display = 'none';
  }
  previewScene = new THREE.Scene();
  previewScene.add(new THREE.HemisphereLight(0x8feaff, 0x16152f, 2.0));
  const key = new THREE.DirectionalLight(0x51dfff, 3.5); key.position.set(3, 6, 4); key.castShadow = true; previewScene.add(key);
  const rim = new THREE.DirectionalLight(0xff4fc8, 2.55); rim.position.set(-4, 2, -3); previewScene.add(rim);
  previewCamera = new THREE.PerspectiveCamera(31, 1, .1, 30); previewCamera.position.set(2.1, 2.25, -5.1); previewCamera.lookAt(0, 1.02, 0);
  $('bootLabel').textContent = 'ЗАГРУЗКА ПЕРСОНАЖА';
  playerRig = await loadPlayerCharacter();
  previewCharacterRoot = playerRig.root; previewCharacterRoot.rotation.y = 0;
  previewScene.add(previewCharacterRoot);
  previewCharacter = playerRig;
  playerPosition.set(state.x, terrainHeight(state.x, state.z), state.z);
  playerRig.root.position.set(0, 0, 0);
  const saved = (() => { try { return !!localStorage.getItem('lost-world-clean-v1'); } catch { return false; } })();
  if (saved) $('continueButton').classList.remove('hidden');
  try { $('qualitySelect').value = localStorage.getItem('lost-world-quality') || 'ultra'; } catch { $('qualitySelect').value = 'ultra'; }
  $('sensitivity').value = String(mouseSensitivity);
  applyQuality($('qualitySelect').value);
  bindUI(); resize(); updateHUD(); updateMission();
  $('bootLabel').textContent = 'ГОТОВО';
  setTimeout(() => $('boot').classList.add('ready'), 240);
  requestAnimationFrame(frame);
}
init().catch(error => {
  console.error('Clean foundation boot failed:', error);
  const label = $('bootLabel');
  label.textContent = 'ОШИБКА ЗАПУСКА: ' + String(error?.message || error || 'UNKNOWN').slice(0, 54);
  $('boot').classList.add('error');
});
