import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const moduleScripts = [...html.matchAll(/<script\s+type=["']module["']\s*>([\s\S]*?)<\/script>/gi)];

if (moduleScripts.length !== 1) {
  console.error(`Expected exactly one module script in index.html, found ${moduleScripts.length}.`);
  process.exit(1);
}

const source = moduleScripts[0][1];
const requiredMarkers = [
  "from 'three'",
  'new THREE.WebGLRenderer',
  'requestAnimationFrame(animate)',
  'function saveGame()',
  'function loadGame()',
  'activeOperationId=\'night-shift\';operationComplete=false;',
  'const doorTexture=new THREE.CanvasTexture(doorCanvas);',
  'wallTexture=plan.style===1?stoneWallTexture:(plan.style===2?metalWallTexture:plankTexture)',
  'const doorLeaf=new THREE.Mesh(new THREE.BoxGeometry(1.82,2.88,.12),doorMaterial);',
  "function updateDossier(dt,t){if(activeOperationId!=='potato-dossier'||missionStage!==2||!dossierFox.visible)return;",
  'potatoBag.visible=active;missionTracks.forEach(q=>{q.found=false;q.mesh.visible=active&&missionStage===1});',
  'new THREE.LineSegments(rainGeo,rainMat)',
  'function addChunkedInstances(geometry,material,instances,cellSize,maxDrawDistance)',
  'addChunkedInstances(grassGeo,grassMat,grassInstances,30,78)',
  'addChunkedInstances(stoneGeo,stoneMat,stoneInstances,30,82)',
  'mesh.computeBoundingSphere()',
  'mesh.frustumCulled=true',
  'const visibilityCells=new Map(),visibilityFrustum=new THREE.Frustum()',
  'function registerVisibilityObject(object,x,z)',
  'function updateVisibilityCulling(dt)',
  'visibilityFrustum.intersectsSphere(cell.sphere)',
  'registerVisibilityObject(tree,x,z)',
  'registerVisibilityObject(cluster,x,z)',
  'updateVisibilityCulling(dt)',
  "from './src/world-collision.js'",
  'const worldColliders=[{minX:-1,maxX:1.05,minZ:-43.9,maxZ:-43.5},{minX:2.95,maxX:5,minZ:-43.9,maxZ:-43.5}',
  'function showMenu(paused=false)',
  'const inCabin=Math.abs(player.x-2)<2.15',
  'const nearCabinDoor=Math.abs(player.x-2)<2.2',
  'function applyQuality(level)',
  'let mouseSensitivity=1;',
  'requestFullscreen?.()',
  'const qualitySelect=document.getElementById(\'qualitySelect\')',
  'const insideCabin=Math.abs(player.x-2)<2.15',
  'const interiorLamp=new THREE.PointLight',
  'const openDoor=new THREE.Group()',
  'const cabinDoorCollider={minX:1.05,maxX:2.95,minZ:-43.82,maxZ:-43.48}',
  'function setCabinDoor(open)',
  'function startForestAudio()',
  "deerState='graze'",
  "deerState='flee'",
  'const animal=forestCreatures.deer.root,deerLegs=forestCreatures.deer.legs.upper',
  'function pauseForestAudio()',
  'forestAudio.wind.gain.setTargetAtTime(.022+weather*.018',
  'Math.abs(player.x-2)<1.45&&player.z>-44.35&&player.z<-43.0',
  "document.addEventListener('visibilitychange',()=>{if(document.hidden){saveGame();pauseForestAudio()}else if(gameStarted)startForestAudio()})",
  'startForestAudio();flashlight.visible=lightOn&&charge>0',
  'cabinDoorOpen,health:survival.health,hunger:survival.hunger,stamina:survival.stamina,warmth:survival.warmth,medkits,worldMinutes,customWaypoints,discoveredLandmarks:[...discoveredLandmarks],campfires:campfires.map(fire=>({x:fire.g.position.x,z:fire.g.position.z,fuel:fire.fuel})),shelters:shelters.map(tent=>({x:tent.x,z:tent.z})),missionStage,missionTracksFound,savedAt:Date.now()',
  "from './src/survival.js'",
  'stepJump(',
  'tickSurvival(survival,dt,bodySprint,weatherNow,insideWarmCabin||nearWarmFire||nearWarmShelter)',
  'function updateMissionHud()',
  'function createMissionFox()',
  'function updateDossier(dt,t)',
  'bridgePlatforms',
  'setCabinDoor(data.cabinDoorOpen===true)',
  'setCabinDoor(false);openDoor.rotation.y=0',
  'doorPrompt.textContent=inCabin?',
  'openDoor.rotation.y+=(openDoor.userData.targetY-openDoor.rotation.y)',
  'const signCanvas=document.createElement(\'canvas\')',
  'const hearthGlow=new THREE.PointLight',
  'addCabinPart(new THREE.BoxGeometry(2.05,3.1,.35),wood,-1.975,1.55,2.325)',
  'function movePlayerWithCollisions(delta)',
  'moveCircleAgainstAabbs(player.x,player.z,delta.x,delta.z,PLAYER_RADIUS,worldColliders)',
  "from './src/creatures.js'",
  "from './src/player-body.js'",
  'const playerBody=createPlayerBody()',
  'playerBody.update({',
  'const beamGroup=new THREE.Group()',
  'waterNormalTexture',
  'new THREE.PMREMGenerator(renderer)',
  'scene.environmentIntensity=.55',
  'const trotPhase=[0,Math.PI,Math.PI,0]',
  'moonHalo.position.copy(moonDisc.position)',
  'gradePass.uniforms.uTime.value=t',
  'composer.addPass(gradePass);composer.addPass(new OutputPass());',
  'texture.userData={normalMap,roughnessMap}',
  'normalMap:groundTexture.userData.normalMap',
  'new EffectComposer(renderer)',
  'const treeBranchGeo=new THREE.CylinderGeometry(.035,.095,1,6),branchDummy=new THREE.Object3D()',
  'branches.instanceMatrix.needsUpdate=true;branches.castShadow=false;branches.receiveShadow=false',
  'wildlifeFaulted=false',
  'catch(wildlifeError)',
  'moon.shadow.autoUpdate=false',
  'shadowRefreshCounter%6===0',
  'const settings={ultra:{scale:1.2,bloom:.3},epic:{scale:1.05,bloom:.22},high:{scale:1,bloom:.16}}',
  "from './src/runtime-helpers.js'",
  "from './src/field-systems.js'",
  "from './src/world-features.js'",
  "function updateWorldClock()",
  "function applyDayNightLighting()",
  "function sleepAtSafePlace(place)",
  "function craftMedkit()",
  "function useMedkit()",
  "function refuelNearestCampfire()",
  "function updateLandmarkDiscovery()",
  "if(e.code==='KeyP'&&gameStarted)",
  "if(e.code==='KeyR'&&gameStarted)",
  "worldMinutes=advanceWorldMinutes(worldMinutes,dt,1)",
  "normalizeWaypoints(data.customWaypoints)",
  "normalizeLandmarkIds(data.discoveredLandmarks)",
  "uDaylight:{value:0}",
  "function recordJournal(text,category='ПОЛЕВАЯ ЗАПИСЬ')",
  "function getNavigationTarget()",
  "function updateCompass()",
  "calculateCompassDirection(player.x,player.z,yaw,target)",
  "journal:journalEntries",
  "normalizeJournalEntries(data.journal)",
  "if(e.code==='KeyJ'&&gameStarted)",
  "if(compassTimer>=.12)",
  "function renderMinimap()",
  "function toggleMap(force)",
  "if(e.code==='KeyM'&&gameStarted)",
  "sprintRequested&&bodySpeed>4.5",
  "tickSurvival(survival,dt,bodySprint,weatherNow,insideWarmCabin||nearWarmFire||nearWarmShelter)",
  "stamina:survival.stamina,warmth:survival.warmth",
  "gameStarted&&!inventoryOpen&&!journalOpen&&!mapExpanded",
  'function resizeViewport()',
  "document.addEventListener('fullscreenchange',scheduleViewportResize)",
  'window.addEventListener(\'blur\',clearInputState)',
  'isGameControlKey(e.code)',
  'renderer.domElement.focus({preventScroll:true})',
  'function riverHalfWidth',
  'const LAKES=',
  'function lakeCarve',
  'transparent:true,opacity:.84',
  'const forestType=',
  'birchBark',
  'addChunkedInstances(mossGeo,mossMat,mossInstances,30,58)',
  'uPlayerVel',
  'tileRandom(tx,tz,304)*7',
  'function creekCenterZ',
  'function creekCarve',
  'tx===-1&&tz===-1',
  'tx===0&&tz===-1',
  'try{updateWorldStreaming()}',
  'renderer.render(scene,camera)',
];

if(source.includes('composer.addPass(new OutputPass());const gradePass=')){
  console.error('OutputPass must be the final post-processing stage.');
  process.exit(1);
}

for (const marker of requiredMarkers) {
  if (!source.includes(marker)) {
    console.error(`Game entry point is missing required marker: ${marker}`);
    process.exit(1);
  }
}

const check = spawnSync(process.execPath, ['--check', '--input-type=module'], {
  input: source,
  encoding: 'utf8',
});

if (check.status !== 0) {
  process.stderr.write(check.stderr || 'JavaScript syntax check failed.\n');
  process.exit(check.status ?? 1);
}


const collisionTests = readFileSync(new URL('./world-collision.test.mjs', import.meta.url), 'utf8');
for (const marker of ["player can enter the cabin through the open doorway", "player cannot enter through the solid front wall beside the doorway", "closed cabin door blocks the doorway", "opened cabin door leaves a walkable doorway"]) {
  if (!collisionTests.includes(marker)) {
    console.error(`Missing cabin collision regression test: ${marker}`);
    process.exit(1);
  }
}
const collisionModule = readFileSync(new URL('../src/world-collision.js', import.meta.url), 'utf8');
for (const marker of ['export function circleOverlapsAabb', 'export function resolveCircleOverlaps', 'export function moveCircleAgainstAabbs']) {
  if (!collisionModule.includes(marker)) {
    console.error(`Collision module is missing required API: ${marker}`);
    process.exit(1);
  }
}
const collisionSyntax = spawnSync(process.execPath, ['--check', '--input-type=module'], {
  input: collisionModule,
  encoding: 'utf8',
});
if (collisionSyntax.status !== 0) {
  process.stderr.write(collisionSyntax.stderr || 'Collision module syntax check failed.\\n');
  process.exit(collisionSyntax.status ?? 1);
}

const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map((match) => match[1]);
const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
if (duplicates.length) {
  console.error(`Duplicate HTML id(s): ${[...new Set(duplicates)].join(', ')}`);
  process.exit(1);
}

const requiredControls = ['intro', 'panel', 'start', 'charge', 'objective', 'message', 'doorPrompt', 'survivalPanel', 'healthFill', 'hungerFill', 'staminaValue', 'staminaFill', 'warmthValue', 'warmthFill', 'missionPanel', 'missionObjective', 'inventoryOverlay', 'inventoryItems', 'eatBerriesBtn', 'craftMedkitBtn', 'useMedkitBtn', 'closeInventoryBtn', 'compassHud', 'compassNeedle', 'compassTarget', 'compassDistance', 'journalOverlay', 'journalList', 'journalCount', 'closeJournalBtn', 'minimap', 'minimapCanvas', 'worldClock'];
for (const id of requiredControls) {
  if (!ids.includes(id)) {
    console.error(`Required game control or HUD element is missing: #${id}`);
    process.exit(1);
  }
}


const requiredMenuIds = ['menuTitle', 'menuDescription', 'settingsBtn', 'settingsPanel', 'qualitySelect', 'mouseSensitivity', 'fullscreenBtn', 'settingsBack', 'mainMenuBtn'];
for (const id of requiredMenuIds) {
  if (!ids.includes(id)) {
    console.error(`Missing menu element: #${id}`);
    process.exit(1);
  }
}

const controlBindings = [
  ["document.getElementById('start').onclick", 'start button click handler'],
  ["document.addEventListener('keydown'", 'keyboard controls'],
  ["document.addEventListener('keyup'", 'keyboard release handler'],
  ["document.addEventListener('pointerlockchange'", 'PC pointer-lock camera handler'],
];
for (const [marker, label] of controlBindings) {
  if (!source.includes(marker)) {
    console.error(`Missing ${label}.`);
    process.exit(1);
  }
}

const forbiddenMobileControls = ['mobileControls', 'movePad', 'moveThumb', 'runTouch', 'useTouch', 'lightTouch', 'pauseTouch'];
for (const id of forbiddenMobileControls) {
  if (ids.includes(id)) {
    console.error(`PC-only build must not include mobile control: #${id}`);
    process.exit(1);
  }
}
for (const marker of ["document.addEventListener('mousemove'", "document.addEventListener('pointerlockchange'", "if(gameStarted&&!locked)setPointer()"]) {
  if (!source.includes(marker)) {
    console.error(`Missing PC interaction: ${marker}`);
    process.exit(1);
  }
}

const loadCalls = [...source.matchAll(/\bloadGame\(\);/g)].length;
if (loadCalls !== 1) {
  console.error(`Expected one save restoration call after scene setup, found ${loadCalls}.`);
  process.exit(1);
}

if (source.includes('grass.frustumCulled=false') || source.includes('const grass=new THREE.InstancedMesh(grassGeo,grassMat,10500)')) {
  console.error('Legacy world-sized grass mesh bypasses spatial culling.');
  process.exit(1);
}

const creatureSource = readFileSync(new URL('../src/creatures.js', import.meta.url), 'utf8');
for (const marker of ['const shellCount = 1;', 'object.castShadow = false;', 'object.receiveShadow = false;', 'new THREE.MeshStandardMaterial({']) {
  if (!creatureSource.includes(marker)) {
    console.error(`Wildlife performance regression marker missing: ${marker}`);
    process.exit(1);
  }
}
for (const [relative, markers] of [
  ['../src/creatures.js', ['export function createForestAnimals', 'function loftAlongCurve', 'function addFurShells', 'function buildLegs', 'eyeAssembly', 'function createDeer', 'function createWolf']],
  ['../src/player-body.js', ['export function createPlayerBody', 'first-person-body', 'hand-flashlight', 'function update(s = {})', 'boot.position.set(0, -.28, 0);', 'const kneeJoint = ball(knee, pantsMat, [0, -.025, 0], [.079, .105, .079]);']],
  ['../src/survival.js', ['export function createSurvivalState', 'export function tickSurvival', 'export function feedSurvival', 'export function stepJump', 'export function clampMissionProgress']],
  ['../src/field-systems.js', ['export function normalizeJournalEntries', 'export function addJournalEntry', 'export function calculateCompassDirection']],
  ['../src/world-features.js', ['export function advanceWorldMinutes', 'export function getDaylightFactor', 'export function nextMorningMinutes', 'export function craftMedicalKit', 'export function useMedicalKit', 'export function tickCampfireFuel', 'export function refuelCampfireFuel', 'export function addWaypoint', 'export function normalizeLandmarkIds']],
  ['../src/runtime-helpers.js', ['isGameControlKey', 'getViewportMetrics', "'KeyM'", "'KeyP'", "'KeyR'"]],
]) {
  const src = readFileSync(new URL(relative, import.meta.url), 'utf8');
  for (const marker of markers) {
    if (!src.includes(marker)) {
      console.error(`Module ${relative} is missing required marker: ${marker}`);
      process.exit(1);
    }
  }
  const syntax = spawnSync(process.execPath, ['--check', '--input-type=module'], { input: src, encoding: 'utf8' });
  if (syntax.status !== 0) {
    process.stderr.write(syntax.stderr || `Syntax check failed for ${relative}.`);
    process.exit(syntax.status ?? 1);
  }
}

// Regression guard: forest model binding must be hoisted and initialized before any mission can use it.
const forestModelDeclaration = source.indexOf('var forestCreatures = null;');
const forestModelFactory = source.indexOf('function createMissionFox()');
const forestModelInitialization = source.indexOf('forestCreatures=createForestAnimals(');
if (forestModelDeclaration < 0 || forestModelFactory < 0 || forestModelInitialization < 0 ||
    forestModelDeclaration > forestModelFactory || forestModelFactory > forestModelInitialization) {
  console.error('Forest model binding must be var-hoisted before mission helpers and assigned before mission use.');
  process.exit(1);
}
if (source.includes('let creatures') || source.includes('const creatures') || source.includes('var creatures') || source.includes('creatures.deer') || source.includes('creatures.wolf') || source.includes('creatures.fox')) {
  console.error('Legacy creature binding can reintroduce the startup temporal-dead-zone error.');
  process.exit(1);
}

// Shader regression guard: injected GLSL must contain real newline escapes, not literal backslash-n text.
const waterShaderInjection = source.split('\n').find(line => line.includes('riverMaterial.onBeforeCompile'));
if (!waterShaderInjection || waterShaderInjection.includes(String.raw`\\n`) || !waterShaderInjection.includes(String.raw`\n`)) {
  console.error('River shader injection contains an invalid escaped newline sequence.');
  process.exit(1);
}

const visualRegressionMarkers = [
  'vWaterWorldPos',
  'waterWorld=(modelMatrix*vec4(position,1.0)).xyz',
  'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.84,.82)',
  'function attachCanvasPbrMaps(',
  'attachCanvasPbrMaps(roofTexture,roofCanvas',
  'normalMap:wallTexture.userData.normalMap',
  'side:THREE.DoubleSide',
  'rightRoof=add(new THREE.BoxGeometry(slopeLen+.9,.22,d+1.05),roofMatHouse,w/4,wallH+.5+roofRise*.5,0);rightRoof.rotation.z=-slope;',

  'roughnessMap:wallTexture.userData.roughnessMap',
  'const addWallWithOpenings=(axis,plane,openings)=>',
  "addWallWithOpenings('x',d/2,[{center:0,width:doorW,bottom:.5,top:3.0}]);",
  "addWallWithOpenings('x',-d/2,[{center:-2.3,width:1.15,bottom:1.58,top:2.62},{center:2.3,width:1.15,bottom:1.58,top:2.62}]);"
];
for (const marker of visualRegressionMarkers) {
  if (!source.includes(marker)) {
    console.error(`Water/house graphics regression marker missing: ${marker}`);
    process.exit(1);
  }
}
if (source.includes('const fallenRoof=add(new THREE.BoxGeometry(slopeLen*.86,.18,d*.62)')) {
  console.error('Abandoned house roof must not omit its second slope.');
  process.exit(1);
}
if (source.includes("add(new THREE.BoxGeometry(w,wallH,.34),walls,0,.5+wallH/2,-d/2)")) {
  console.error('House back wall reverted to a solid panel without window openings.');
  process.exit(1);
}

console.log('Project checks passed: missions, save restoration, collision, world streaming, wildlife, shaders, PBR, journal, compass, minimap, stamina, cold, day/night, sleep, medkits, waypoints, discoveries and campfire fuel.');

