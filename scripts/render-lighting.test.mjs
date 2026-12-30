import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
const qualityFunctions = source.slice(source.indexOf('function applyQuality(level) {'), source.indexOf('function setDayNight(dt) {'));
function qualityHarness({ software = false, lowPower = software } = {}) {
  const controls = new Map();
  const context = {
    softwareRenderer: software, lowPowerDevice: lowPower, qualityLevel: 'high',
    maxRenderRatio: 1, adaptivePixelRatio: 1, postProcessingEnabled: false,
    composer: null, ssaoPass: null, bloom: null, allocations: 0,
    devicePixelRatio: 2, innerWidth: 1440, innerHeight: 900,
    fpsFrames: 0, fpsSampleTimer: 0, adaptiveCooldown: 0, measuredFPS: 60,
    gameStarted: true, document: { hidden: false },
    renderer: { shadowMap: {}, setPixelRatio() {}, setSize() {} },
    sun: {}, flashlight: {}, localStorage: { setItem() {} },
    $: id => { if (!controls.has(id)) controls.set(id, {}); return controls.get(id); },
  };
  context.ensurePostProcessing = () => {
    context.allocations++;
    context.composer = { setPixelRatio() {}, setSize() {} };
    context.ssaoPass = {};
    context.bloom = {};
  };
  vm.createContext(context);
  vm.runInContext(qualityFunctions, context);
  return context;
}

test('high renders without composer allocation or shadow passes', () => {
  const c = qualityHarness();
  c.applyQuality('high');
  assert.equal(c.postProcessingEnabled, false);
  assert.equal(c.allocations, 0);
  assert.equal(c.renderer.shadowMap.enabled, false);
  assert.equal(c.adaptivePixelRatio, 1);
  assert.match(source, /else \{\s*renderer\.render\(scene, camera\);\s*\}\s*renderedFrames\+\+/);
});

test('unknown stored quality defaults to high', () => {
  const c = qualityHarness();
  c.applyQuality('invalid');
  assert.equal(c.qualityLevel, 'high');
  assert.equal(c.allocations, 0);
  assert.match(source, /catch \{ \$\('qualitySelect'\)\.value = 'high'; \}/);
});

test('software GPU remains direct even with saved ultra and bounds its pixel budget', () => {
  const c = qualityHarness({ software: true });
  c.applyQuality('ultra');
  assert.equal(c.postProcessingEnabled, false);
  assert.equal(c.allocations, 0);
  assert.equal(c.renderer.shadowMap.enabled, false);
  assert.ok(c.innerWidth * c.innerHeight * c.adaptivePixelRatio ** 2 <= 750001);
});

test('hardware epic retains modest bloom and can fall back to direct when slow', () => {
  const c = qualityHarness();
  c.applyQuality('epic');
  assert.equal(c.postProcessingEnabled, true);
  assert.equal(c.allocations, 1);
  assert.ok(c.bloom.strength <= .18);
  c.updateAdaptivePerformance(4);
  assert.equal(c.postProcessingEnabled, false);
  assert.equal(c.ssaoPass.enabled, false);
  assert.ok(c.adaptivePixelRatio < 1.25);
});

test('mobile/low-power hardware bypasses all postprocessing', () => {
  const c = qualityHarness({ lowPower: true });
  c.applyQuality('ultra');
  assert.equal(c.allocations, 0);
  assert.equal(c.postProcessingEnabled, false);
  assert.equal(c.renderer.shadowMap.enabled, false);
});

test('floating neon lights are removed; flashlight and opt-in diagnostics remain', () => {
  assert.doesNotMatch(source, /firefly|neonPink|neonBlue|0xff4fc8|0x9b62d9/i);
  assert.match(source, /new THREE\.SpotLight\(0xffead1/);
  assert.match(source, /Object\.defineProperty\(window, 'lostWorldInspect'/);
  assert.match(source, /new URLSearchParams\(location\.search\)\.get\('inspect'\) === '1'/);
});
