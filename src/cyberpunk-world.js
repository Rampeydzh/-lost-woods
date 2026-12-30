import * as THREE from 'three';
import { CAMPAIGN_STEPS } from './cyberpunk-campaign.js';

const seeded = (seed) => {
  let t = seed >>> 0;
  return () => { t += 0x6D2B79F5; let x = t; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
};
export const cityHeight = () => 0;

function mesh(parent, geometry, material, position, scale = [1,1,1], rotation = [0,0,0]) {
  const item = new THREE.Mesh(geometry, material);
  item.position.set(...position); item.scale.set(...scale); item.rotation.set(...rotation);
  item.castShadow = true; item.receiveShadow = true; parent.add(item); return item;
}
function makeSignTexture(text, color = '#45e8ff') {
  const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 160;
  const ctx = canvas.getContext('2d');
  const bg = ctx.createLinearGradient(0,0,512,160); bg.addColorStop(0,'#07111d'); bg.addColorStop(1,'#14091d');
  ctx.fillStyle = bg; ctx.fillRect(0,0,512,160);
  ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.strokeRect(8,8,496,144);
  ctx.shadowColor = color; ctx.shadowBlur = 18; ctx.fillStyle = color;
  ctx.font = '900 54px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text.toUpperCase(),256,80,470);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; return texture;
}
function createRain(scene, count = 1550) {
  const positions = new Float32Array(count * 6);
  for (let i=0;i<count;i++) {
    const k=i*6, x=(Math.random()-.5)*62, y=Math.random()*30, z=(Math.random()-.5)*62;
    positions[k]=positions[k+3]=x; positions[k+1]=y; positions[k+2]=positions[k+5]=z; positions[k+4]=y-.7;
  }
  const geometry=new THREE.BufferGeometry(); geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
  const material=new THREE.LineBasicMaterial({color:0x83eaff,transparent:true,opacity:.22,depthWrite:false});
  const lines=new THREE.LineSegments(geometry,material); lines.frustumCulled=false; scene.add(lines);
  return { update(dt,player,intensity=1) {
    material.opacity=.10+Math.max(0,Math.min(1,intensity))*.25;
    const p=geometry.attributes.position.array;
    for(let i=0;i<count;i++){
      const k=i*6; p[k]+=.7*dt; p[k+1]-=(18+intensity*6)*dt; p[k+2]+=.25*dt;
      p[k+3]=p[k]; p[k+5]=p[k+2]; p[k+4]=p[k+1]-.7;
      if(p[k+1]<0){p[k]=p[k+3]=player.x+(Math.random()-.5)*62;p[k+1]=22+Math.random()*10;p[k+2]=p[k+5]=player.z+(Math.random()-.5)*62;p[k+4]=p[k+1]-.7;}
    }
    geometry.attributes.position.needsUpdate=true; lines.position.set(player.x,0,player.z);
  }};
}
function createCyberpunkCity(scene) {
  const random=seeded(2096), colliders=[], neonMaterials=[], interactables=[];
  const asphalt=new THREE.MeshStandardMaterial({color:0x101721,roughness:.82,metalness:.2});
  const pavement=new THREE.MeshStandardMaterial({color:0x29323d,roughness:.9,metalness:.12});
  const laneMat=new THREE.MeshBasicMaterial({color:0x183847});
  const cyan=new THREE.MeshStandardMaterial({color:0x38dfff,emissive:0x10bddd,emissiveIntensity:2.2,metalness:.25,roughness:.32});
  const pink=new THREE.MeshStandardMaterial({color:0xff48bc,emissive:0xd41486,emissiveIntensity:2.0,metalness:.2,roughness:.35});
  const amber=new THREE.MeshStandardMaterial({color:0xffc36b,emissive:0xb85d1d,emissiveIntensity:1.25,roughness:.5});
  const darkMetal=new THREE.MeshStandardMaterial({color:0x202b38,metalness:.72,roughness:.35});
  const concrete=new THREE.MeshStandardMaterial({color:0x394450,roughness:.92,metalness:.12});
  const ground=mesh(scene,new THREE.PlaneGeometry(520,520),new THREE.MeshStandardMaterial({color:0x151c26,roughness:.97}),[0,-.13,0],[1,1,1],[-Math.PI/2,0,0]);
  ground.receiveShadow=true;

  // Broad asphalt avenues, cross streets and pale rain-dark sidewalks.
  const streetPositions=[];
  for(let i=-240;i<=240;i+=48){streetPositions.push(i);}
  for(const x of streetPositions){
    mesh(scene,new THREE.PlaneGeometry(14,520),asphalt,[x,0,0],[1,1,1],[-Math.PI/2,0,0]);
    mesh(scene,new THREE.PlaneGeometry(1.15,520),pavement,[x-7.55,.005,0],[1,1,1],[-Math.PI/2,0,0]);
    mesh(scene,new THREE.PlaneGeometry(1.15,520),pavement,[x+7.55,.005,0],[1,1,1],[-Math.PI/2,0,0]);
    mesh(scene,new THREE.PlaneGeometry(.12,520),laneMat,[x-2.8,.018,0],[1,1,1],[-Math.PI/2,0,0]);
    mesh(scene,new THREE.PlaneGeometry(.12,520),laneMat,[x+2.8,.018,0],[1,1,1],[-Math.PI/2,0,0]);
  }
  for(const z of streetPositions){
    mesh(scene,new THREE.PlaneGeometry(520,14),asphalt,[0,.002,z],[1,1,1],[-Math.PI/2,0,0]);
    mesh(scene,new THREE.PlaneGeometry(520,1.15),pavement,[0,.006,z-7.55],[1,1,1],[-Math.PI/2,0,0]);
    mesh(scene,new THREE.PlaneGeometry(520,1.15),pavement,[0,.006,z+7.55],[1,1,1],[-Math.PI/2,0,0]);
    mesh(scene,new THREE.PlaneGeometry(520,.12),laneMat,[0,.02,z-2.8],[1,1,1],[-Math.PI/2,0,0]);
    mesh(scene,new THREE.PlaneGeometry(520,.12),laneMat,[0,.02,z+2.8],[1,1,1],[-Math.PI/2,0,0]);
  }
  // Small crosswalk strips around intersections, repeated with shared geometry.
  const crosswalkGeo=new THREE.PlaneGeometry(.75,5.5);
  const crosswalkMat=new THREE.MeshBasicMaterial({color:0x64717e,transparent:true,opacity:.4});
  for(let x=-192;x<=192;x+=48) for(let z=-192;z<=192;z+=48) {
    if(random()>.3) for(let k=-3;k<=3;k++) mesh(scene,crosswalkGeo,crosswalkMat,[x+k*1.05,.025,z+8.5],[1,1,1],[-Math.PI/2,0,0]);
  }

  // Dense high-rise blocks with lit windows. The mission route stays on open streets.
  const windowData=[], buildingMaterials=[
    new THREE.MeshStandardMaterial({color:0x222d3b,roughness:.82,metalness:.28}),
    new THREE.MeshStandardMaterial({color:0x2a2638,roughness:.8,metalness:.3}),
    new THREE.MeshStandardMaterial({color:0x1e3440,roughness:.82,metalness:.32}),
    new THREE.MeshStandardMaterial({color:0x30313d,roughness:.84,metalness:.22})
  ];
  let buildingIndex=0;
  const campaignPoints=CAMPAIGN_STEPS.map(s=>new THREE.Vector2(s.x,s.z));
  for(let bx=-216;bx<=216;bx+=48) for(let bz=-216;bz<=216;bz+=48) {
    const x=bx+24,z=bz+24;
    if(campaignPoints.some(p=>p.distanceTo(new THREE.Vector2(x,z))<30)) continue;
    if(Math.hypot(x,z)<29) continue;
    const w=24+random()*9,d=24+random()*9,h=15+random()*62;
    const group=new THREE.Group(); group.name='nova9-building-'+buildingIndex++;
    const mat=buildingMaterials[Math.floor(random()*buildingMaterials.length)];
    mesh(group,new THREE.BoxGeometry(w,h,d),mat,[0,h/2,0]);
    const roofMat= random()>.5?cyan:pink;
    mesh(group,new THREE.BoxGeometry(w+.2,.22,d+.2),darkMetal,[0,h+.11,0]);
    mesh(group,new THREE.BoxGeometry(w*.84,.06,.08),roofMat,[0,h+.25,-d*.5-.035]);
    for(let side of [-1,1]){
      mesh(group,new THREE.BoxGeometry(.07,.08,d*.88),side===1?cyan:pink,[side*(w*.5+.045),h*.72,0]);
      mesh(group,new THREE.BoxGeometry(w*.88,.06,.07),side===1?pink:cyan,[0,h*.38,side*(d*.5+.045)]);
    }
    group.position.set(x,0,z); scene.add(group);
    colliders.push({x,z,halfX:w*.5+1.1,halfZ:d*.5+1.1});
    const floors=Math.max(3,Math.floor(h/3.8)), cols=Math.floor(w/2.4), rows=Math.floor(d/2.4);
    for(let floor=1;floor<floors;floor++) {
      const y=floor*3.7;
      for(let col=0;col<cols;col++){
        const wx=x-w*.42+col*(w*.84/Math.max(1,cols-1));
        if(random()>.2) windowData.push([wx,y,z-d*.5-.06,0,random()]);
        if(random()>.2) windowData.push([wx,y,z+d*.5+.06,Math.PI,random()]);
      }
      for(let col=0;col<rows;col++){
        const wz=z-d*.42+col*(d*.84/Math.max(1,rows-1));
        if(random()>.22) windowData.push([x-w*.5-.06,y,wz,-Math.PI/2,random()]);
        if(random()>.22) windowData.push([x+w*.5+.06,y,wz,Math.PI/2,random()]);
      }
    }
    if(random()>.36){
      const signColor=random()>.5?'#40eaff':'#ff54c1';
      const label=['NOVA','NO SIGNAL','K-DISTRICT','AFTER//HOURS','SYNTH','LUX','NIGHT MARKET'][Math.floor(random()*7)];
      const signMat=new THREE.MeshBasicMaterial({map:makeSignTexture(label,signColor),transparent:true,side:THREE.DoubleSide});
      const sign=mesh(group,new THREE.PlaneGeometry(Math.min(10,w*.74),2.6),signMat,[0,Math.min(h-4,8+random()*Math.max(0,h-12)),-d*.5-.12]);
      sign.castShadow=false;
    }
    if(random()>.62){
      const antenna=mesh(group,new THREE.CylinderGeometry(.045,.09,2+random()*4,7),darkMetal,[w*.25,h+1.4,0]);
      mesh(group,new THREE.SphereGeometry(.14,10,8),random()>.5?cyan:pink,[w*.25,h+3.5,0]);
    }
  }
  // Shared instanced window mesh keeps the large skyline inexpensive to render.
  const windowGeo=new THREE.BoxGeometry(.86,1.22,.07);
  const windowMat=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0x8feaff,emissiveIntensity:1.05,roughness:.35,metalness:.12});
  const windows=new THREE.InstancedMesh(windowGeo,windowMat,windowData.length);
  const dummy=new THREE.Object3D(), tint=new THREE.Color();
  windowData.forEach((item,i)=>{
    const [x,y,z,rot,roll]=item; dummy.position.set(x,y,z); dummy.rotation.set(0,rot,0);
    dummy.scale.set(roll>.2?1:.72,roll>.12?1:.65,1); dummy.updateMatrix(); windows.setMatrixAt(i,dummy.matrix);
    tint.set(roll>.82?0xff8bdc:roll>.52?0x55dff7:0xffc77c); windows.setColorAt(i,tint);
  });
  windows.instanceMatrix.needsUpdate=true; windows.castShadow=false; windows.receiveShadow=false; scene.add(windows);

  // Neon street lamps, cable runs and the elevated maglev spine.
  for(let x=-216;x<=216;x+=48) for(let z=-216;z<=216;z+=48) {
    const poleX=x+8,poleZ=z+8;
    mesh(scene,new THREE.CylinderGeometry(.09,.14,7.2,8),darkMetal,[poleX,3.6,poleZ]);
    const arm=mesh(scene,new THREE.BoxGeometry(2.2,.11,.12),darkMetal,[poleX+1,6.9,poleZ]);
    mesh(scene,new THREE.BoxGeometry(.58,.12,.3),amber,[poleX+1.9,6.82,poleZ]);
    // Keep a sparse set of real lights; the rest of the lamps use emissive meshes.
    if ((((x+216)/48)+((z+216)/48))%2===0) {
      const glow=new THREE.PointLight(0x38dfff,1.8,18,2); glow.position.set(poleX+1.9,6.55,poleZ); scene.add(glow);
    }
  }
  const railGroup=new THREE.Group(); railGroup.name='elevated-maglev';
  mesh(railGroup,new THREE.BoxGeometry(520,.5,5.5),darkMetal,[0,14,54]);
  mesh(railGroup,new THREE.BoxGeometry(520,.1,.22),cyan,[0,13.72,51.2]);
  mesh(railGroup,new THREE.BoxGeometry(520,.1,.22),pink,[0,13.72,56.8]);
  for(let x=-240;x<=240;x+=38){
    mesh(railGroup,new THREE.CylinderGeometry(.42,.58,14,8),concrete,[x,7,54]);
    mesh(railGroup,new THREE.BoxGeometry(2,.25,7),darkMetal,[x,13.9,54]);
  }
  scene.add(railGroup);

  // Distant corporate spires make a readable skyline beyond the playable blocks.
  for(let i=0;i<28;i++){
    const angle=i/28*Math.PI*2,r=238+random()*16,h=46+random()*88,w=5+random()*10;
    const x=Math.cos(angle)*r,z=Math.sin(angle)*r;
    mesh(scene,new THREE.BoxGeometry(w,h,w),buildingMaterials[i%buildingMaterials.length],[x,h/2,z]);
    mesh(scene,new THREE.BoxGeometry(w+.3,.13,w+.3),i%2?cyan:pink,[x,h+.1,z]);
  }
  // Plaza holograms: luminous rings add depth at street intersections.
  for(const [x,z,c] of [[0,0,0x35dcff],[-96,48,0xff4dbd],[96,-96,0x35dcff],[144,144,0xff4dbd]]) {
    const torus=mesh(scene,new THREE.TorusGeometry(4.2,.055,8,64),new THREE.MeshBasicMaterial({color:c}),[x,4,z],[1,1,1],[Math.PI/2,0,0]);
    const beam=mesh(scene,new THREE.CylinderGeometry(.06,.7,7,16,1,true),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.07,side:THREE.DoubleSide,depthWrite:false}),[x,3.5,z]);
    neonMaterials.push(torus.material,beam.material);
  }

  const deviceBaseMat=new THREE.MeshStandardMaterial({color:0x253344,metalness:.75,roughness:.3});
  for(let i=0;i<CAMPAIGN_STEPS.length;i++){
    const step=CAMPAIGN_STEPS[i], group=new THREE.Group(); group.name='mission-node-'+step.id;
    mesh(group,new THREE.CylinderGeometry(.72,.9,.2,24),darkMetal,[0,.1,0]);
    mesh(group,new THREE.CylinderGeometry(.52,.52,.09,24),i%2?pink:cyan,[0,.23,0]);
    mesh(group,new THREE.BoxGeometry(.82,1.72,.28),deviceBaseMat,[0,1.08,0]);
    const panelMat=new THREE.MeshStandardMaterial({color:0x143546,emissive:i%2?0x9a1e70:0x087b99,emissiveIntensity:1.65,metalness:.28,roughness:.25});
    const panel=mesh(group,new THREE.PlaneGeometry(.62,1.13),panelMat,[0,1.15,-.151]);
    const ring=mesh(group,new THREE.TorusGeometry(.28,.022,8,24),i%2?pink:cyan,[0,2.02,0],[1,1,1],[Math.PI/2,0,0]);
    const beacon=new THREE.PointLight(i%2?0xff4fbc:0x37dcff,.65,7,2); beacon.position.set(0,1.35,0); group.add(beacon);
    const marker=mesh(group,new THREE.TorusGeometry(.8,.045,6,32),i%2?pink:cyan,[0,.28,0],[1,1,1],[Math.PI/2,0,0]);
    group.position.set(step.x,0,step.z); scene.add(group);
    interactables.push({id:step.id,type:'story',stepIndex:i,step,position:new THREE.Vector3(step.x,0,step.z),mesh:group,panel,ring,beacon,marker,used:false,label:step.label});
    group.visible=i===0;
  }

  const districts=[
    {id:'lower',name:'НИЖНИЙ ЯРУС',x:0,z:0,radius:44},
    {id:'echo',name:'СТАНЦИЯ «ЭХО»',x:-85,z:-52,radius:34},
    {id:'market',name:'НЕОНОВЫЙ РЫНОК',x:-170,z:45,radius:46},
    {id:'transit',name:'ТРАНЗИТНЫЙ УЗЕЛ',x:-25,z:185,radius:44},
    {id:'archive',name:'СТАРЫЙ АРХИВ',x:122,z:110,radius:54},
    {id:'lower-channel',name:'НИЖНИЙ КАНАЛ',x:72,z:-160,radius:48},
    {id:'tower',name:'БАШНЯ ЛЮМЕН',x:24,z:198,radius:56}
  ];
  const rain=createRain(scene);
  return {
    trees:[], rockPositions:[], colliders, interactables, districts,
    rain, windows, neonMaterials, ground,
    update(dt,time){
      for(let i=0;i<neonMaterials.length;i++){
        const m=neonMaterials[i];
        if(m.emissiveIntensity!==undefined) m.emissiveIntensity=1.45+Math.sin(time*2.1+i)*.38;
      }
      for(const item of interactables){
        if(!item.used){item.ring.rotation.z+=dt*.35; item.marker.rotation.z-=dt*.18; item.beacon.intensity=.55+Math.sin(time*2.8+item.stepIndex)*.2;}
      }
    }
  };
}
export { createCyberpunkCity };
