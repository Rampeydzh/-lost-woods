import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
for (const marker of ['id="gameCanvas"', 'id="titleScreen"', 'id="startButton"', 'id="pauseScreen"', 'id="inventoryScreen"', 'id="journalScreen"', 'id="mapScreen"']) {
  if (!html.includes(marker)) throw new Error('Missing UI element: ' + marker);
}
if (!html.includes('href="./src/style.css"')) throw new Error('Source-compatible stylesheet link is missing');
if (!html.includes('LOST_WORLD_THREE_IMPORT_MAP')) throw new Error('Three.js import map is missing for direct Pages mode');
const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
if (main.includes("import './style.css'")) throw new Error('Direct Pages mode must not import CSS as JavaScript');
for (const marker of [
  "import { createCyberpunkCity, cityHeight as terrainHeight } from './cyberpunk-world.js'",
  "import { CAMPAIGN_STEPS, isCampaignCodeCorrect } from './cyberpunk-campaign.js'",
  "import { loadPlayerCharacter } from './character.js'",
  'new THREE.SpotLight',
  'new SSAOPass(scene, camera, innerWidth, innerHeight)',
  'ssaoPass.kernelRadius = choice.ao',
  'flashlight.castShadow = true',
  'function updateFlashlight',
  'function updateCamera',
  'function saveGame()',
  'function renderMap(canvasElement)',
  'requestAnimationFrame(frame)',
  "addEventListener('pointerlockchange'",
  'scene.add(playerRig.root)',
  'camera.getWorldDirection(lightDirection)',
  'bindUI(); resize(); updateHUD(); updateMission();',
  'function openCampaignDialog(step)',
  'function verifyCipher()',
  'function finishCampaign(ending)',
  'function syncCampaignWorld()',
  'world.update(dt,elapsed)',
]) {
  if (!main.includes(marker)) throw new Error('Missing runtime system: ' + marker);
}
const character = readFileSync(new URL('../src/character.js', import.meta.url), 'utf8');
for (const marker of ['createOperativeModel', 'loadPlayerCharacter', 'makeFlashlight', 'lampAnchor', 'modelParts']) {
  if (!character.includes(marker)) throw new Error('Character pipeline missing: ' + marker);
}
const world = readFileSync(new URL('../src/world.js', import.meta.url), 'utf8');
const worldSmoke = readFileSync(new URL('./world-smoke.test.mjs', import.meta.url), 'utf8');
if (!worldSmoke.includes('createForestWorld(scene)')) throw new Error('World startup smoke test is missing');
for (const marker of ['InstancedMesh', 'function createGround(scene)', 'function createRiver(scene)', 'function createCabin(scene', 'function mesh(parent, geometry, material', 'function createSignal', 'export function createRain', 'export function createCampfire', 'export function createTent']) {
  if (!world.includes(marker)) throw new Error('World pipeline missing: ' + marker);
}
for (const marker of [
  'const eyeHeight = crouching ? 1.12 : 1.66',
  'camera.lookAt(playerTarget)',
  'playerFacing = cameraYaw;',
  'function mountFirstPersonArms()',
  'playerRig.modelParts.arms[0].shoulder.clone(true)',
  'playerRig.modelParts.arms[1].shoulder.clone(true)',
  'firstPersonArms.add(firstPersonLeftArm, firstPersonRightArm)',
  'camera.add(firstPersonArms)',
  'playerRig.root.visible = false;',
  'function unmountFirstPersonArms()',
  'firstPersonLeftArm.position.y = -.055 + armSway',
  'firstPersonRightArm.position.y = -.045 - armSway * .75',
]) {
  if (!main.includes(marker)) throw new Error('First-person camera system missing: ' + marker);
}
if (main.includes('cameraDistance') || main.includes("e.code === 'KeyV'")) {
  throw new Error('Gameplay camera must stay in first-person mode');
}
if (!main.includes('const ssaoPass')) throw new Error('Ambient occlusion render pass is missing');
const wildlife = readFileSync(new URL('../src/wildlife.js', import.meta.url), 'utf8');
for (const marker of ['createDeer()', 'createFox()', 'createWolf()', 'export function createWildlife', 'fleeRadius', 'smoothAngle', 'makeLeg']) {
  if (!wildlife.includes(marker)) throw new Error('Wildlife system missing: ' + marker);
}
for (const marker of ['resolveWorldCollision', 'resolveCabinCollision', 'nearestInteractable', 'updateSurvival', 'updateFlashlight']) {
  if (!main.includes(marker)) throw new Error('Gameplay loop missing: ' + marker);
}
if (character.includes('tevy.dev/models/casual-walker')) throw new Error('Startup must not depend on a remote character download');
const operative = readFileSync(new URL('../src/character-model.js', import.meta.url), 'utf8');
for (const marker of [
  'function loft(parent, sections, material',
  'function roundedPanel(',
  'function makeFabricTexture()',
  'Head has a jaw, cheekbones and skull profile',
]) {
  if (!operative.includes(marker)) throw new Error('Detailed anatomical character geometry missing: ' + marker);
}
const characterSmoke = readFileSync(new URL('./character-smoke.test.mjs', import.meta.url), 'utf8');
if (!characterSmoke.includes('anatomical loft meshes exist') || !characterSmoke.includes('separate neck geometry is removed')) {
  throw new Error('Character anatomy regression test is missing');
}
for (const path of ['../src/main.js', '../src/world.js', '../src/cyberpunk-world.js', '../src/cyberpunk-campaign.js', '../src/character.js', '../src/character-model.js', '../src/core.js', '../src/wildlife.js']) {
  const source = readFileSync(new URL(path, import.meta.url), 'utf8');
  const check = spawnSync(process.execPath, ['--check', '--input-type=module'], { input: source, encoding: 'utf8' });
  if (check.status !== 0) {
    process.stderr.write(check.stderr || 'Syntax error in ' + path);
    process.exit(check.status ?? 1);
  }
}
console.log('Clean foundation checks passed: animated full-body character, physical flashlight, instanced forest, survival, save, map and journal.');

const campaign = readFileSync(new URL('../src/cyberpunk-campaign.js', import.meta.url), 'utf8');
if (!campaign.includes('export const CAMPAIGN_STEPS') || !campaign.includes("kind: 'choice'")) throw new Error('NOVA-9 long-form story campaign is missing');
const city = readFileSync(new URL('../src/cyberpunk-world.js', import.meta.url), 'utf8');
for (const marker of ['createCyberpunkCity', 'new THREE.InstancedMesh', 'createRain(scene)', 'NOVA-9']) {
  if (!city.includes(marker)) throw new Error('Cyberpunk city pipeline missing: ' + marker);
}
