import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SSAOPass } from 'three/addons/postprocessing/SSAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createCyberpunkCity, cityHeight as terrainHeight } from './cyberpunk-world.js';
import { CAMPAIGN_STEPS, isCampaignCodeCorrect } from './cyberpunk-campaign.js';
import { createCampfire, createTent } from './world.js';
import { loadPlayerCharacter } from './character.js';
import { createPlayerState, tickSurvival, movementVector, getDaylight, getClock, nextDawn, craftMedkit, useMedkit, addJournal, saveSnapshot, applyQuestBit, questProgress, distance2D, clamp } from './core.js';

const $ = id => document.getElementById(id);
const canvas = $('gameCanvas'), scene = new THREE.Scene();
scene.background = new THREE.Color(0x030711);
scene.fog = new THREE.FogExp2(0x071321, .0048);
const camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, .08, 550);
camera.position.set(0, 3.3, 5.5);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.info.autoReset = true;

const hemi = new THREE.HemisphereLight(0x82cde0, 0x11162b, .34); scene.add(hemi);
const sun = new THREE.DirectionalLight(0x8dc8eb, .045);
sun.position.set(-38, 52, 22); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -72; sun.shadow.camera.right = 72; sun.shadow.camera.top = 72; sun.shadow.camera.bottom = -72;
sun.shadow.camera.near = .5; sun.shadow.camera.far = 180;
sun.shadow.bias = -.00016; sun.shadow.normalBias = .025; sun.shadow.radius = 3;
scene.add(sun); scene.add(sun.target);
const fill = new THREE.DirectionalLight(0x9d61d6, .22); fill.position.set(25, 12, -26); scene.add(fill);

const skyMaterial = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { uDaylight: { value: 0 }, uTime: { value: 0 } },
  vertexShader: 'varying vec3 vDirection; void main(){vDirection=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader: 'varying vec3 vDirection;uniform float uDaylight;uniform float uTime;void main(){vec3 d=normalize(vDirection);float h=max(d.y,0.0);vec3 night=mix(vec3(.055,.10,.085),vec3(.008,.018,.025),pow(h,.72));vec3 day=mix(vec3(.47,.59,.61),vec3(.20,.38,.51),pow(h,.72));vec3 sky=mix(night,day,uDaylight);float haze=exp(-abs(d.y-.035)*20.0);sky+=mix(vec3(.12,.14,.105),vec3(.26,.31,.26),uDaylight)*haze*.24;vec3 cell=floor(d*160.0);float hash=fract(sin(dot(cell,vec3(12.9898,78.233,45.164)))*43758.5453);float star=step(.998,hash)*smoothstep(.06,.42,d.y)*(1.0-uDaylight);sky+=vec3(.8,.9,.83)*star;gl_FragColor=vec4(sky,1.0);}'
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 20), skyMaterial);
sky.frustumCulled = false; scene.add(sky);

const world = createCyberpunkCity(scene);
const wildlife = { animals: [], update() {} };
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const ssaoPass = new SSAOPass(scene, camera, innerWidth, innerHeight);
ssaoPass.kernelRadius = 14; ssaoPass.minDistance = .001; ssaoPass.maxDistance = .12;
composer.addPass(ssaoPass);
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .14, .55, .88);
composer.addPass(bloom);
composer.addPass(new OutputPass());

const flashBeam = new THREE.Group(); flashBeam.name = 'flashlight-volume';
const beamGeo = new THREE.CylinderGeometry(.055, 2.45, 27, 32, 1, true);
const beamMat = new THREE.MeshBasicMaterial({ color: 0xffe8bd, transparent: true, opacity: .055, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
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
const dustMaterial = new THREE.PointsMaterial({ color: 0xffe9c7, size: .028, transparent: true, opacity: .36, depthWrite: false, blending: THREE.AdditiveBlending });
const flashlightDust = new THREE.Points(dustGeo, dustMaterial); flashBeam.add(flashlightDust);
const flashlight = new THREE.SpotLight(0x8befff, 1050, 48, .31, .6, 2);
flashlight.castShadow = true; flashlight.shadow.mapSize.set(1024, 1024);
flashlight.shadow.camera.near = .15; flashlight.shadow.camera.far = 52;
flashlight.shadow.bias = -.00015; flashlight.shadow.normalBias = .025;
scene.add(flashlight); scene.add(flashlight.target);
const flashlightFill = new THREE.PointLight(0x39dfff, 9, 7, 2); scene.add(flashlightFill);

let state = createPlayerState();
let campaignStage = 0, campaignFragments = 0, campaignEnding = '', pendingCampaignStep = null, campaignComplete = false;
let dialogueOpen = false, cipherOpen = false;
let playerRig = null, gameStarted = false, paused = false, dragging = false, pointerLocked = false;
let firstPersonArms = null, firstPersonLeftArm = null, firstPersonRightArm = null;
let cameraYaw = 0, cameraPitch = .13, playerFacing = 0;
let playerY = 0, verticalVelocity = 0, grounded = true, sprintLocked = false, isSprinting = false;
let rainLevel = 0, elapsed = 0, saveTimer = 0, uiTimer = 0, mapTimer = 0, landmarkTimer = 0;
let currentInteraction = null, inventoryOpen = false, journalOpen = false, mapOpen = false, settingsOpen = false;
let audioContext = null, audioGain = null, windSource = null;
const keys = Object.create(null);
const campfires = [], tents = [], collectedIds = new Set(), searchedIds = new Set(), discoveredSet = new Set(state.discovered);
const playerPosition = new THREE.Vector3(0, terrainHeight(0, 0), 0);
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
    snapshot.campaignStage = campaignStage;
    snapshot.campaignFragments = campaignFragments;
    snapshot.campaignEnding = campaignEnding;
    snapshot.campaignComplete = campaignComplete;
    localStorage.setItem('lost-world-neon-v1', JSON.stringify(snapshot));
    updateSaveLabel('СИНХРОНИЗИРОВАНО');
  } catch (error) { console.warn('Unable to save city progress', error); updateSaveLabel('ОШИБКА СОХРАНЕНИЯ'); }
}
function loadGame() {
  try {
    const raw = localStorage.getItem('lost-world-neon-v1');
    if (!raw) return false;
    const saved = JSON.parse(raw);
    if (!saved || saved.version !== 2) return false;
    state = createPlayerState(saved);
    campaignStage = Math.max(0, Math.min(CAMPAIGN_STEPS.length, Math.floor(saved.campaignStage || 0)));
    campaignFragments = Math.max(0, Math.floor(saved.campaignFragments || 0));
    campaignEnding = typeof saved.campaignEnding === 'string' ? saved.campaignEnding : '';
    campaignComplete = saved.campaignComplete === true;
    for (const id of state.discovered) discoveredSet.add(id);
    applySavedWorldState();
    return true;
  } catch (error) { console.warn('Saved city campaign could not be restored', error); return false; }
}
function syncCampaignWorld() {
  for (const item of world.interactables) {
    const completed = item.stepIndex < campaignStage || campaignComplete;
    item.used = completed;
    item.mesh.visible = item.stepIndex === campaignStage && !campaignComplete;
    item.panel.material.emissiveIntensity = item.mesh.visible ? 2.5 : .15;
    item.beacon.intensity = item.mesh.visible ? 1.2 : .05;
  }
}
function applySavedWorldState() {
  playerPosition.set(state.x, terrainHeight(state.x, state.z), state.z);
  playerFacing = Number.isFinite(state.yaw) ? state.yaw : Math.PI;
  syncCampaignWorld();
}
function updateMission() {
  const step = CAMPAIGN_STEPS[campaignStage];
  const done = campaignComplete || campaignStage >= CAMPAIGN_STEPS.length;
  $('missionName').textContent = done ? 'ПРОТОКОЛ ЗАВЕРШЁН' : step.chapter;
  $('missionText').textContent = done ? (campaignEnding === 'publish' ? 'Архив открыт всему городу. История Нова-9 больше не принадлежит корпорации.' : 'Сеть восстановлена без корпоративного контроля. Город снова может помнить.') : step.title + ' — ' + step.district + '. ' + step.label + '.';
  $('missionCount').textContent = Math.min(campaignStage, CAMPAIGN_STEPS.length) + ' / ' + CAMPAIGN_STEPS.length;
  $('missionProgress').style.width = (Math.min(campaignStage, CAMPAIGN_STEPS.length) / CAMPAIGN_STEPS.length * 100) + '%';
  if (done) $('missionDistance').textContent = 'КАМПАНИЯ ЗАВЕРШЕНА';
  else $('missionDistance').textContent = 'ЦЕЛЬ · ' + Math.round(distance2D(playerPosition, step)) + ' М';
  $('sectorLabel').textContent = done ? 'NOVA-9' : 'N-' + String(Math.floor(Math.abs(step.x + step.z) / 24) % 99).padStart(2,'0');
  const heading = ((cameraYaw * 180 / Math.PI) % 360 + 360) % 360;
  $('compassHeading').textContent = String(Math.round(heading)).padStart(3, '0') + '°';
  $('compassNeedle').style.transform = 'translateX(-50%) rotate(' + (-cameraYaw * 180 / Math.PI) + 'deg)';
}
function openCampaignDialog(step) {
  pendingCampaignStep = step; dialogueOpen = true;
  $('dialogKicker').textContent = step.chapter + ' / ' + step.district;
  $('dialogTitle').textContent = step.title;
  $('dialogText').textContent = step.story;
  $('dialogChoices').innerHTML = '';
  $('dialogContinue').classList.toggle('hidden', step.kind === 'choice');
  $('dialogContinue').querySelector('span').textContent = 'ПРОДОЛЖИТЬ';
  $('dialogScreen').classList.remove('hidden');
  document.exitPointerLock?.();
  if (step.kind === 'choice') {
    const options = [
      { id:'publish', title:'ОПУБЛИКОВАТЬ АРХИВ', description:'Открыть правду всему городу.' },
      { id:'restore', title:'ВОССТАНОВИТЬ СЕТЬ', description:'Сохранить копии и вернуть сеть людям.' }
    ];
    for(const option of options){
      const button=document.createElement('button'); button.className='dialog-choice'; button.type='button';
      button.textContent=option.title+' — '+option.description;
      button.addEventListener('click',()=>finishCampaign(option.id)); $('dialogChoices').appendChild(button);
    }
  }
}
function closeCampaignDialog() {
  dialogueOpen=false; $('dialogScreen').classList.add('hidden'); pendingCampaignStep=null;
  if(gameStarted&&!paused) canvas.requestPointerLock?.();
}
function completeCampaignStep(step) {
  const active=world.interactables[campaignStage];
  if(active){active.used=true;active.mesh.visible=false;}
  if(step.kind==='scan') campaignFragments++;
  campaignStage=Math.min(CAMPAIGN_STEPS.length,campaignStage+1);
  syncCampaignWorld();
  journal(step.journal||step.title,'СЮЖЕТ');
  say(step.kind==='hack'?'ДОСТУП ОТКРЫТ · ДАННЫЕ СИНХРОНИЗИРОВАНЫ':'НОВАЯ ЗАПИСЬ В АРХИВЕ');
  updateHUD(); saveGame();
}
function openCipher(step) {
  pendingCampaignStep=step; cipherOpen=true;
  $('cipherTitle').textContent=step.title;
  $('cipherHint').textContent=step.story+'\n\nПОДСКАЗКА: '+step.hint;
  $('cipherInput').value='';
  $('cipherScreen').classList.remove('hidden');
  document.exitPointerLock?.();
  setTimeout(()=>$('cipherInput').focus(),80);
}
function closeCipher() {
  cipherOpen=false; $('cipherScreen').classList.add('hidden'); pendingCampaignStep=null;
  if(gameStarted&&!paused) canvas.requestPointerLock?.();
}
function verifyCipher() {
  const step=pendingCampaignStep;
  if(!step||!isCampaignCodeCorrect(step,$('cipherInput').value)){say('КОД НЕ ПРИНЯТ · ПРОВЕРЬ ПОДСКАЗКУ');$('cipherInput').value='';return;}
  closeCipher(); completeCampaignStep(step);
}
function finishCampaign(ending) {
  campaignEnding=ending; campaignComplete=true; campaignStage=CAMPAIGN_STEPS.length;
  syncCampaignWorld(); saveGame(); updateMission();
  dialogueOpen=true; pendingCampaignStep=null;
  $('dialogKicker').textContent='NOVA-9 · ЭПИЛОГ';
  $('dialogTitle').textContent=ending==='publish'?'ПРАВДА ВЫШЛА В СЕТЬ':'ГОРОД ВСПОМНИЛ СЕБЯ';
  $('dialogText').textContent=ending==='publish'
    ?'Архив разошёлся по каждому экрану Нова-9. Корпоративные вывески погасли одна за другой. Впервые за долгие годы дождь стал просто дождём. Мира исчезает из канала, оставив последнее сообщение: «Теперь это ваша история». Ты выходишь на улицу, где люди начинают рассказывать друг другу то, что помнили всегда.'
    :'Ты отключаешь корпоративный контроль и передаёшь управление городским узлам. Архив возвращает людям их собственные воспоминания, а цифровые копии получают право уйти. Мира остаётся последним голосом системы: «Спасибо, что не выбрал за них». На горизонте включается утренний свет — не рекламный, настоящий.';
  $('dialogChoices').innerHTML=''; $('dialogContinue').classList.remove('hidden');
  $('dialogContinue').querySelector('span').textContent='ВЕРНУТЬСЯ В ГОРОД';
  $('dialogScreen').classList.remove('hidden');
  journal('Финал кампании: '+(ending==='publish'?'архив опубликован':'городская сеть восстановлена без контроля корпорации')+'.','ЭПИЛОГ');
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
  for (const tree of world.trees) {
    const dx = position.x - tree.x, dz = position.z - tree.z;
    const radius = playerRadius + (tree.radius || .42);
    const distance = Math.hypot(dx, dz);
    if (distance < radius) {
      const push = (radius - distance) / Math.max(distance, .001);
      position.x += (dx || .01) * push; position.z += (dz || .01) * push;
    }
  }
  for (const rock of world.rockPositions) {
    const dx = position.x - rock.x, dz = position.z - rock.z;
    const radius = playerRadius + rock.radius;
    const distance = Math.hypot(dx, dz);
    if (distance < radius) {
      const push = (radius - distance) / Math.max(distance, .001);
      position.x += (dx || .01) * push; position.z += (dz || .01) * push;
    }
  }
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
  if (currentInteraction && !paused && gameStarted && !inventoryOpen && !journalOpen && !mapOpen) {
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
  updateMission();
}
function setPanel(which, show) {
  const ids = { inventory: 'inventoryScreen', journal: 'journalScreen', map: 'mapScreen', settings: 'settingsScreen' };
  const id = ids[which]; if (!id) return;
  $(id).classList.toggle('hidden', !show);
  if (which === 'inventory' && show) renderInventory();
  if (which === 'journal' && show) renderJournal();
  if (which === 'map' && show) renderMap($('largeMap'));
  if (which === 'settings' && show) $('qualitySelect').focus();
  if (which === 'inventory') inventoryOpen = show;
  if (which === 'journal') journalOpen = show;
  if (which === 'map') mapOpen = show;
  if (which === 'settings') settingsOpen = show;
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
  const presets = { high: { ratio: 1, bloom: .10, ao: 9 }, epic: { ratio: 1.35, bloom: .13, ao: 12 }, ultra: { ratio: 1.65, bloom: .16, ao: 15 } };
  const choice = presets[level] || presets.ultra;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, choice.ratio));
  renderer.setSize(innerWidth, innerHeight, false); composer.setPixelRatio(Math.min(devicePixelRatio || 1, choice.ratio)); composer.setSize(innerWidth, innerHeight);
  bloom.strength = choice.bloom; ssaoPass.kernelRadius = choice.ao;
  try { localStorage.setItem('lost-world-quality', level); } catch {}
}
function setDayNight(dt) {
  state.worldMinutes += dt * 2.2;
  const daylight = getDaylight(state.worldMinutes), night = 1 - daylight;
  skyMaterial.uniforms.uDaylight.value = daylight; skyMaterial.uniforms.uTime.value = elapsed;
  hemi.intensity = .18 + daylight * .58; sun.intensity = .12 + daylight * 1.42;
  fill.intensity = .06 + daylight * .20; sun.position.set(playerPosition.x - 38, playerPosition.y + 55, playerPosition.z + 24);
  sun.target.position.copy(playerPosition);
  scene.fog.color.setRGB(.025 + daylight * .30, .05 + daylight * .35, .04 + daylight * .29);
  scene.fog.density = .0074 - daylight * .0018 + rainLevel * .0012;
  renderer.toneMappingExposure = .82 + daylight * .28;
  $('dayLabel').textContent = 'DAY ' + String(getClock(state.worldMinutes).day).padStart(2, '0');
  $('clockLabel').textContent = getClock(state.worldMinutes).label;
  $('weatherLabel').textContent = rainLevel > .55 ? 'RAIN' : daylight < .08 ? 'NIGHT' : daylight < .36 ? 'DUSK' : 'CLEAR';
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
function updateWorld(dt) {
  elapsed += dt;
  wildlife.update(dt, playerPosition, elapsed);
  rainLevel = Math.max(0, Math.min(1, .5 + .5 * Math.sin(elapsed * .018 - 1.7)));
  world.rain.update(dt, playerPosition, rainLevel > .61 ? rainLevel : 0);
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
    if (!loaded) { state = createPlayerState(); say('СОХРАНЕНИЕ НЕ НАЙДЕНО · НАЧАТА НОВАЯ ЭКСПЕДИЦИЯ'); }
  } else {
    state = createPlayerState();
    collectedIds.clear(); searchedIds.clear(); discoveredSet.clear();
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
  $('titleScreen').classList.add('hidden'); $('pauseScreen').classList.add('hidden'); $('hud').classList.remove('hidden');
  startAudio(); canvas.requestPointerLock?.(); updateHUD(); saveGame();
  if (!continueSave) say('ЭКСПЕДИЦИЯ НАЧАЛАСЬ · НАЙДИ ПЕРВЫЙ МАЯК');
}
function closeOverlay() {
  if (inventoryOpen) setPanel('inventory', false);
  else if (journalOpen) setPanel('journal', false);
  else if (mapOpen) setPanel('map', false);
  else if (settingsOpen) setPanel('settings', false);
  else if (gameStarted && !paused) pauseGame();
  else if (paused) resumeGame();
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.04, Math.max(.001, (now - (frame.last || now)) / 1000)); frame.last = now;
  if (!playerRig) return;
  if (gameStarted && !paused && !inventoryOpen && !journalOpen && !mapOpen && !settingsOpen) {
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
  $('returnMenuButton').addEventListener('click', () => { gameStarted = false; paused = false; saveGame(); unmountFirstPersonArms(); playerRig.root.visible = true; scene.remove(playerRig.root); previewScene.add(playerRig.root); playerRig.root.position.set(0,0,0); $('pauseScreen').classList.add('hidden'); $('titleScreen').classList.remove('hidden'); $('hud').classList.add('hidden'); });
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
    if (!gameStarted || paused || inventoryOpen || journalOpen || mapOpen || settingsOpen) return;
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
  $('bootLabel').textContent = 'ПОСТРОЕНИЕ ГОРОДА НОВА-9';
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
  previewScene.add(new THREE.HemisphereLight(0xd5e1d3, 0x263529, 2.0));
  const key = new THREE.DirectionalLight(0xf0ead3, 3.1); key.position.set(3, 6, 4); key.castShadow = true; previewScene.add(key);
  const rim = new THREE.DirectionalLight(0x7b9c7a, 2.1); rim.position.set(-4, 2, -3); previewScene.add(rim);
  previewCamera = new THREE.PerspectiveCamera(31, 1, .1, 30); previewCamera.position.set(2.1, 2.25, -5.1); previewCamera.lookAt(0, 1.02, 0);
  $('bootLabel').textContent = 'ЗАГРУЗКА ПЕРСОНАЖА';
  playerRig = await loadPlayerCharacter();
  previewCharacterRoot = playerRig.root; previewCharacterRoot.rotation.y = 0;
  previewScene.add(previewCharacterRoot);
  previewCharacter = playerRig;
  playerPosition.set(state.x, terrainHeight(state.x, state.z), state.z);
  playerRig.root.position.set(0, 0, 0);
  const saved = (() => { try { return !!localStorage.getItem('lost-world-neon-v1'); } catch { return false; } })();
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
