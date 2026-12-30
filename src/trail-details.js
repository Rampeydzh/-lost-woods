import * as THREE from 'three';
import { createGrassGeometry } from './vegetation-geometry.js';
import { createFirBoughGeometry, createFirMaterial, applyForestSurface } from './forest-assets.js';

// A small, deliberately dressed approach to the cabin. Decoration stays clear
// of the route; original tree colliders, quest positions and saves are untouched.
export function createTrailDetails(scene, height, split, fernGeometry) {
  let seed=73189;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const dummy=new THREE.Object3D(), tint=new THREE.Color(), streamChunks=[];
  function batch(name,geometry,material,count,place) {
    const object=new THREE.InstancedMesh(geometry,material,count);object.name=name;
    for(let i=0;i<count;i++) {
      dummy.position.set(0,0,0);dummy.rotation.set(0,0,0);dummy.scale.setScalar(1);
      place(i,dummy);dummy.updateMatrix();object.setMatrixAt(i,dummy.matrix);
      object.setColorAt(i,tint);
    }
    object.instanceMatrix.needsUpdate=true;object.receiveShadow=true;
    object.computeBoundingSphere();scene.add(object);
    streamChunks.push(...split(scene,object,24));return object;
  }
  const verge=(i,spread=8)=>{
    const z=9-random()*83, center=Math.sin((12-z)/1.15*.14)*2.5;
    const side=i%2?1:-1;return {x:center+side*(2+random()*spread),z};
  };
  const placeFloor=(i,d,min,max)=>{
    const {x,z}=verge(i);d.position.set(x,height(x,z)+.025,z);
    d.rotation.y=random()*Math.PI*2;d.scale.setScalar(min+random()*(max-min));
  };
  const plant=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,side:THREE.DoubleSide,roughness:.96});
  batch('trail-fern-clusters',fernGeometry,plant,180,(i,d)=>{
    placeFloor(i,d,.65,1.4);tint.setHSL(.23+random()*.035,.38,.44+random()*.12);
  });
  batch('trail-grass-verges',createGrassGeometry(),plant,1100,(i,d)=>{
    placeFloor(i,d,.4,.95);d.scale.y*=.7;tint.setHSL(.22+random()*.04,.28,.44+random()*.14);
  });
  const stoneGeo=new THREE.DodecahedronGeometry(1,1);
  const stone=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.98});
  // Gravel gathers near path margins, with broad, partly buried mossy stones.
  batch('trail-gravel',stoneGeo,stone,700,(i,d)=>{
    const z=10-random()*80, center=Math.sin((12-z)/1.15*.14)*2.5;
    const x=center+(random()-.5)*3.6;d.position.set(x,height(x,z)+.012,z);
    const s=.025+random()*.08;d.scale.set(s*(1+random()),s*.45,s);d.rotation.set(random(),random()*6.28,random());
    tint.setHSL(.10,.08,.25+random()*.18);
  });
  batch('trail-mossy-stones',stoneGeo,stone,65,(i,d)=>{
    placeFloor(i,d,.18,.65);d.scale.y*=.42;tint.setHSL(.20,.16,.23+random()*.12);
  });
  const bark=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1});applyForestSurface(bark,'bark',1,2);
  batch('trail-broken-twigs',new THREE.CylinderGeometry(.012,.025,1,5),bark,200,(i,d)=>{
    placeFloor(i,d,.3,1.1);d.position.y+=.035;d.rotation.z=Math.PI/2;d.rotation.y=random()*6.28;
    tint.setRGB(.6,.53,.4);
  });
  const saplingMat=createFirMaterial();
  batch('trail-fir-saplings',createFirBoughGeometry(.4),saplingMat,42,(i,d)=>{
    const {x,z}=verge(i,13);d.position.set(x,height(x,z)+.55,z);d.scale.setScalar(.38+random()*.5);
    d.scale.y*=1.15;d.rotation.y=random()*6.28;tint.setRGB(.72+random()*.18,.76+random()*.14,.58+random()*.13);
  });
  // A windfall with exposed end grain, broken branches and moss along the top.
  const logGeo=new THREE.CylinderGeometry(.24,.32,1,13,4);
  batch('trail-windfall',logGeo,bark,4,(i,d)=>{
    const sites=[[-7,-9,4.7,.48],[8,-22,3.4,-.28],[-8,-46,5.2,.62],[9,-61,2.6,-.6]];
    const [x,z,length,angle]=sites[i];d.position.set(x,height(x,z)+.25,z);d.rotation.set(0,angle,Math.PI/2);d.scale.set(1,length,1);tint.setRGB(.7,.66,.52);
  });
  const endMat=new THREE.MeshStandardMaterial({color:0x9b7c51,roughness:1});
  batch('trail-windfall-endgrain',new THREE.CircleGeometry(.235,18),endMat,8,(i,d)=>{
    const sites=[[-7,-9,4.7,.48],[8,-22,3.4,-.28],[-8,-46,5.2,.62],[9,-61,2.6,-.6]];
    const [x,z,length,angle]=sites[Math.floor(i/2)],sign=i%2?1:-1;
    d.position.set(x+Math.cos(angle)*length*.501*sign,height(x,z)+.25,z-Math.sin(angle)*length*.501*sign);
    d.rotation.y=angle+sign*Math.PI/2;tint.setRGB(.8,.76,.66);
  });
  return {streamChunks};
}
