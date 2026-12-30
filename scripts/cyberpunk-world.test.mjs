import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createCyberpunkCity } from '../src/cyberpunk-world.js';
import { CAMPAIGN_STEPS } from '../src/cyberpunk-campaign.js';

function makeCanvasContext() {
  const noop=()=>{};
  const gradient={addColorStop:noop};
  return {
    fillStyle:'',strokeStyle:'',lineWidth:1,font:'',textAlign:'',textBaseline:'',shadowColor:'',shadowBlur:0,
    fillRect:noop,strokeRect:noop,fillText:noop,clearRect:noop,beginPath:noop,ellipse:noop,arc:noop,fill:noop,stroke:noop,moveTo:noop,lineTo:noop,
    createRadialGradient:()=>gradient,createLinearGradient:()=>gradient
  };
}

test('NOVA-9 city builds a neon skyline, walkable blocks, rain and all campaign terminals', () => {
  const context=makeCanvasContext();
  globalThis.document={createElement(tag){assert.equal(tag,'canvas');return {width:0,height:0,getContext:()=>context};}};
  const scene=new THREE.Scene();
  const city=createCyberpunkCity(scene);
  assert.equal(city.interactables.length,CAMPAIGN_STEPS.length,'each story objective has a physical city terminal');
  assert.ok(city.colliders.length>=15,'building footprints provide player collision');
  assert.ok(city.districts.length>=6,'city has named districts');
  assert.ok(city.windows.isInstancedMesh,'building windows are instanced for performance');
  assert.ok(city.rain&&typeof city.rain.update==='function','rain system is available');
  assert.ok(typeof city.update==='function','neon signs and mission terminals animate');
  for(const item of city.interactables){
    assert.ok(item.mesh.isGroup,'each terminal has a 3D group');
    assert.ok(item.panel.isMesh,'each terminal has a readable panel');
    assert.ok(item.position instanceof THREE.Vector3,'each terminal has a world position');
  }
  city.update(.016,1.2);
  city.rain.update(.016,{x:0,z:0},.8);
});
