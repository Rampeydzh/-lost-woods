import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createOperativeModel } from '../src/character-model.js';

function named(root, name) {
  const result=[];
  root.traverse(object=>{ if(object.name===name) result.push(object); });
  return result;
}
function localBounds(mesh) {
  mesh.geometry.computeBoundingBox();
  return mesh.geometry.boundingBox;
}

test('face has shaped exposed eyes, independent lids and inset pupils', () => {
  const {head}=createOperativeModel().parts;
  const eyes=named(head,'eye-almond-sclera');
  assert.equal(eyes.length,2);
  assert.equal(named(head,'upper-eyelid').length,2);
  assert.equal(named(head,'lower-eyelid').length,2);
  assert.equal(named(head,'upper-lid-fold').length,2);
  const centers=[];
  for (const eye of eyes) {
    const bounds=localBounds(eye), size=bounds.getSize(new THREE.Vector3());
    assert.ok(size.x>.040 && size.x<.043);
    assert.ok(size.y>.015 && size.y<.019, 'narrow human eye aperture');
    assert.ok(size.z>.015, 'eye surface follows curved orbital profile');
    const positions=eye.geometry.attributes.position;
    // The two canthi close to points, unlike an exposed spherical eyeball.
    for(const start of [0,20*9]) {
      const ys=Array.from({length:9},(_,i)=>positions.getY(start+i));
      assert.ok(Math.max(...ys)-Math.min(...ys)<1e-6);
    }
    // Face-facing normal is -Z, matching the character's forward direction.
    const n=eye.geometry.attributes.normal;
    assert.ok(n.getZ(10*9+4)<-.5);
    const center=bounds.getCenter(new THREE.Vector3());
    centers.push(center.y);
    const iris=named(head,'eye-iris').find(i=>Math.sign(i.position.x)===Math.sign(center.x));
    const pupil=named(head,'eye-pupil').find(i=>Math.sign(i.position.x)===Math.sign(center.x));
    const surfaceZ=positions.getZ(10*9+4);
    assert.ok(iris.position.z<surfaceZ && pupil.position.z<iris.position.z);
    assert.ok(pupil.scale.x<iris.scale.x, 'dark pupil does not cover iris');
  }
  assert.ok(Math.abs(centers[0]-centers[1])>.001,'subtle asymmetry is actual geometry');
  assert.ok(Math.abs(centers[0]-centers[1])<.003);
});

test('nose lips and ears provide separate anatomical geometry within the head envelope',()=>{
  const {head}=createOperativeModel().parts;
  for(const name of ['anatomical-face','nose-bridge-tip','upper-lip','lower-lip','mouth-closure']) assert.equal(named(head,name).length,1,name);
  for(const name of ['nose-alar-wing','nose-nostril','philtrum-ridge','ear-pinna','ear-concha','ear-helix','ear-antihelix','ear-tragus']) assert.equal(named(head,name).length,2,name);
  const face=named(head,'anatomical-face')[0].geometry.attributes.position;
  // Original skull's y=-.015 section: cheek vertex now projects beyond its
  // elliptical loft, proving the facial structure is sculpted, not renamed.
  const cheekIndex=24*41+34;
  const originalCheekZ=Math.sin(34/40*Math.PI*2)*.102;
  assert.ok(face.getZ(cheekIndex)<originalCheekZ-.001,'continuous cheek geometry has real relief');
  const nose=localBounds(named(head,'nose-bridge-tip')[0]);
  assert.ok(nose.min.z<-.137 && nose.min.z>-.15, 'tip projects ahead of face');
  assert.ok(nose.max.y-nose.min.y>.08);
  assert.ok(named(head,'lower-lip')[0].geometry.attributes.position.count>100);
  const bounds=new THREE.Box3().setFromObject(head), size=bounds.getSize(new THREE.Vector3());
  assert.ok(size.x>.25 && size.x<.28,'ears remain close to skull');
  assert.ok(size.y>.30 && size.y<.34,'head retains original scale');
});

test('hands have four staggered tapered fingers, opposed thumbs and a separate palm',()=>{
  const {arms}=createOperativeModel().parts;
  for(const arm of arms) {
    const {hand,elbow,shoulder,fingers,side}=arm;
    assert.equal(hand.parent,elbow);
    assert.equal(elbow.parent,shoulder);
    assert.equal(fingers.length,4);
    assert.deepEqual(hand.position.toArray(),[0,-.315,-.018]);
    const palm=localBounds(named(hand,'glove-palm')[0]);
    const tips=[];
    for(let i=0;i<4;i++) {
      const finger=fingers[i];
      assert.equal(finger.parent,hand);
      assert.equal(finger.name,`glove-finger-${i}`);
      assert.ok(finger.isMesh,'existing finger references remain meshes');
      const box=localBounds(finger); tips.push(box.min.y);
      assert.ok(box.min.y<palm.min.y-.025,'fingers visibly extend beyond palm');
      const p=finger.geometry.attributes.position;
      // First ring is the rounded terminal section, last is wider proximal ring.
      const tipWidth=Math.abs(p.getX(0)-p.getX(8));
      const baseRow=(5*3)*17;
      const baseWidth=Math.abs(p.getX(baseRow)-p.getX(baseRow+8));
      assert.ok(baseWidth>tipWidth*2,'phalanges taper toward closed tips');
    }
    assert.ok(tips[1]<tips[0] && tips[1]<tips[2] && tips[2]<tips[3], 'middle finger longest, little finger shortest');
    const thumb=localBounds(named(hand,'glove-thumb')[0]);
    assert.ok((side<0?thumb.max.x:-thumb.min.x)>.07,'thumb opposes fingers away from palm');
    assert.ok(thumb.min.z<-.04,'thumb also projects in depth');
    assert.equal(named(hand,'glove-knuckle-pad').length,4);
    assert.equal(named(hand,'glove-finger-crease').length,4);
    assert.equal(named(hand,'glove-palm-seam').length,1);
    const box=new THREE.Box3().setFromObject(hand.clone(true));
    const size=box.getSize(new THREE.Vector3());
    assert.ok(size.y>.17 && size.y<.20,'hand stays near adult 18 cm scale');
    assert.ok(size.x>.11 && size.x<.14,'hand is not a mitten or oversized claw');
  }
});

test('sleeve detail survives first-person cloning and adds no joints or API changes',()=>{
  const model=createOperativeModel();
  assert.deepEqual(Object.keys(model).sort(),['group','parts','update']);
  assert.deepEqual(Object.keys(model.parts).sort(),['arms','backpack','head','legs','torso']);
  for(const arm of model.parts.arms) {
    assert.deepEqual(Object.keys(arm).sort(),['elbow','fingers','hand','shoulder','side']);
    const clone=arm.shoulder.clone(true);
    assert.equal(named(clone,'glove-thumb').length,1);
    assert.equal(named(clone,'sleeve-double-seam').length,2);
    assert.equal(named(clone,'sleeve-flex-fold').length,2);
    assert.equal(named(clone,'glove-finger-3').length,1);
  }
  for(const time of [0,1,32,NaN,Infinity]) model.update(time);
  model.group.updateMatrixWorld(true);
  model.group.traverse(o=>{
    if(!o.isMesh) return;
    for(const attribute of ['position','normal']) {
      const a=o.geometry.getAttribute(attribute);
      assert.ok(a,`${o.name} has ${attribute}`);
      for(const value of a.array) assert.ok(Number.isFinite(value));
    }
    assert.ok(o.matrixWorld.elements.every(Number.isFinite));
  });
  const size=new THREE.Box3().setFromObject(model.group).getSize(new THREE.Vector3());
  assert.ok(size.y>1.8 && size.y<2.15);
  assert.ok(size.x<.85);
});
