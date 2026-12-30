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
  'new THREE.LineSegments(rainGeo,rainMat)',
];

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

console.log('Project checks passed: module entry point, Three.js import, renderer, animation loop, and JavaScript syntax.');
