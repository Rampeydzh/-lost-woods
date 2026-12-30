import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
for (const marker of ['id="gameCanvas"', 'id="titleScreen"', 'id="startButton"', 'id="pauseScreen"', 'id="inventoryScreen"', 'id="journalScreen"', 'id="mapScreen"']) {
  if (!html.includes(marker)) throw new Error('Missing UI element: ' + marker);
}
const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
for (const marker of [
  "import { createForestWorld, terrainHeight",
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
  'playerRig.lampAnchor.getWorldPosition(lightPosition)',
  'bindUI(); resize(); updateHUD(); updateMission();',
]) {
  if (!main.includes(marker)) throw new Error('Missing runtime system: ' + marker);
}
const character = readFileSync(new URL('../src/character.js', import.meta.url), 'utf8');
for (const marker of ['GLTFLoader', 'AnimationMixer', 'createFallbackCharacter', 'RightHand', 'Backpack', 'makeFlashlight']) {
  if (!character.includes(marker)) throw new Error('Character pipeline missing: ' + marker);
}
const world = readFileSync(new URL('../src/world.js', import.meta.url), 'utf8');
for (const marker of ['InstancedMesh', 'function createGround(scene)', 'function createRiver(scene)', 'function createCabin(scene', 'function createSignal', 'export function createRain', 'export function createCampfire', 'export function createTent']) {
  if (!world.includes(marker)) throw new Error('World pipeline missing: ' + marker);
}
if (!main.includes('const ssaoPass')) throw new Error('Ambient occlusion render pass is missing');
const wildlife = readFileSync(new URL('../src/wildlife.js', import.meta.url), 'utf8');
for (const marker of ['createDeer()', 'createFox()', 'createWolf()', 'export function createWildlife', 'fleeRadius', 'smoothAngle', 'makeLeg']) {
  if (!wildlife.includes(marker)) throw new Error('Wildlife system missing: ' + marker);
}
for (const marker of ['resolveWorldCollision', 'resolveCabinCollision', 'nearestInteractable', 'updateSurvival', 'updateFlashlight']) {
  if (!main.includes(marker)) throw new Error('Gameplay loop missing: ' + marker);
}
if (!character.includes('raw.githubusercontent.com/mrdoob/three.js/r172/examples/models/gltf/Soldier.glb')) throw new Error('Pinned human model URL missing');
for (const path of ['../src/main.js', '../src/world.js', '../src/character.js', '../src/core.js', '../src/wildlife.js']) {
  const source = readFileSync(new URL(path, import.meta.url), 'utf8');
  const check = spawnSync(process.execPath, ['--check', '--input-type=module'], { input: source, encoding: 'utf8' });
  if (check.status !== 0) {
    process.stderr.write(check.stderr || 'Syntax error in ' + path);
    process.exit(check.status ?? 1);
  }
}
console.log('Clean foundation checks passed: animated full-body character, physical flashlight, instanced forest, survival, save, map and journal.');
