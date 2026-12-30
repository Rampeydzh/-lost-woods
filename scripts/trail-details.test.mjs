import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createForestWorld} from '../src/world.js';
const noop=()=>{};
const context=new Proxy({}, {get:(_,k)=>k.startsWith('create')?()=>({addColorStop:noop}):noop,set:()=>true});
globalThis.document={createElement:()=>({getContext:()=>context})};
test('trail dressing is real bounded instanced geometry with no decorative resource lights',()=>{
 const scene=new THREE.Scene(),world=createForestWorld(scene);
 for(const name of ['trail-fern-clusters','trail-gravel','trail-windfall','trail-fir-saplings']){
  const sectors=world.streamChunks.filter(c=>c.mesh.name.startsWith(name));
  assert.ok(sectors.length>0,name);
  for(const {mesh} of sectors){assert.ok(mesh.isInstancedMesh);assert.ok(mesh.geometry.attributes.position.count>10);assert.ok(Number.isFinite(mesh.boundingSphere.radius));}
 }
 const path=scene.getObjectByName('continuous-forest-trail');assert.ok(path?.isMesh);assert.equal(path.geometry.index.count,960);
 assert.equal(world.trees.length,1240);
 for(const item of world.interactables.filter(i=>i.type==='resource'))item.mesh.traverse(o=>assert.ok(!o.isLight));
 assert.ok(world.interactables.some(i=>i.type==='beacon'));
 assert.ok(world.interactables.some(i=>i.type==='crate'));
 assert.equal(world.ancientTrees.length,3);
});
