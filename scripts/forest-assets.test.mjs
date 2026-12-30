import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createFirBoughGeometry,createFirMaterial} from '../src/forest-assets.js';
test('local CC0 texture files match the recorded download checksums',()=>{
 const manifest=JSON.parse(readFileSync(new URL('./forest-assets.json',import.meta.url),'utf8'));
 assert.equal(Object.keys(manifest).length,12);
 for(const [name,item] of Object.entries(manifest)){
  const data=readFileSync(new URL('../assets/forest/'+name,import.meta.url));
  assert.equal(createHash('md5').update(data).digest('hex'),item.md5,name);
  assert.equal(item.license,'CC0-1.0');
 }
});
test('fir tiers have finite 3D depth, cutout atlas UVs and lower far geometry budget',()=>{
 const a=createFirBoughGeometry(),b=createFirBoughGeometry(.4);
 assert.ok(a.boundingBox.max.z-a.boundingBox.min.z>2);
 assert.ok(b.index.count<a.index.count*.5);
 for(const v of a.attributes.position.array)assert.ok(Number.isFinite(v));
 const uv=a.attributes.uv;
 for(let i=0;i<uv.count;i++){
  assert.ok(uv.getX(i)>=.645&&uv.getX(i)<=.992);
  assert.ok(uv.getY(i)>=.584&&uv.getY(i)<=.991);
 }
 const material=createFirMaterial();assert.ok(material.userData.depthMaterial.isMeshDepthMaterial);
});
