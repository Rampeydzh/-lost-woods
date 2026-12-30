import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {createForestWorld} from '../src/world.js';
const noop=()=>{};
const context=new Proxy({}, {get:(_,k)=>k.startsWith('create')?()=>({addColorStop:noop}):noop,set:()=>true});
globalThis.document={createElement:()=>({getContext:()=>context})};

test('forest geometry keeps gameplay data and sectors while selecting real geometry LOD',()=>{
  const scene=new THREE.Scene();let previousCalled=false;
  scene.onBeforeRender=()=>{previousCalled=true};
  const world=createForestWorld(scene);
  assert.equal(world.trees.length,1240);
  assert.equal(world.count,1240);
  assert.equal(world.ancientTrees.length,3);
  assert.ok(world.vegetationLOD.length>100);
  const sector=world.vegetationLOD[0];
  const {mesh}=sector;
  const near=mesh.geometry;
  const far=mesh.userData.farGeometry;
  assert.ok(far.index.count<near.index.count*.65);
  const camera=new THREE.PerspectiveCamera();
  camera.position.set(1000,10,1000);camera.updateMatrixWorld();
  scene.onBeforeRender(null,scene,camera);
  assert.ok(previousCalled);
  assert.equal(mesh.geometry,far);
  camera.position.set(sector.x,10,sector.z);camera.updateMatrixWorld();
  scene.onBeforeRender(null,scene,camera);
  assert.equal(mesh.geometry,near);
  // Shared uniforms animate shrubs/ferns and all program variants together.
  const a={uniforms:{},vertexShader:'#include <begin_vertex>'};
  const b={uniforms:{},vertexShader:'#include <begin_vertex>'};
  world.leafMat.onBeforeCompile(a);
  world.grassMat.onBeforeCompile(b);
  a.uniforms.uForestTime.value=18;
  assert.equal(b.uniforms.uForestTime.value,18);
  assert.ok(a.vertexShader.includes('#ifdef USE_INSTANCING'));
  for(const {mesh} of world.streamChunks){
    assert.ok(Number.isFinite(mesh.boundingSphere.radius));
    assert.ok(mesh.boundingSphere.radius>0);
  }
  for(const tree of world.trees) assert.equal(tree.radius,.48*tree.scale);
});

test('first person camera is attached to render scene before arms are mounted',()=>{
  const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
  assert.ok(main.indexOf('scene.add(camera);')>0);
  assert.ok(main.indexOf('scene.add(camera);')<main.indexOf('function mountFirstPersonArms()'));
});
