import * as THREE from 'three';

function loftBody(profile, material) {
  const rings=56, radial=28, positions=[], uvs=[], indices=[];
  const cat=(a,b,c,d,t)=>0.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
  for(let i=0;i<rings;i++){
    const t=i/(rings-1)*(profile.length-1),j=Math.min(profile.length-2,Math.floor(t)),u=t-j;
    const p0=profile[Math.max(0,j-1)],p1=profile[j],p2=profile[j+1],p3=profile[Math.min(profile.length-1,j+2)];
    const v=p1.map((_,k)=>cat(p0[k],p1[k],p2[k],p3[k],u));
    for(let k=0;k<radial;k++){
      const a=k/radial*Math.PI*2;
      positions.push(v[0]+Math.cos(a)*Math.max(.008,v[3]),v[1]+Math.sin(a)*Math.max(.008,v[4]),v[2]);
      uvs.push(k/radial,i/(rings-1));
      if(i<rings-1){const n=i*radial+k,next=i*radial+(k+1)%radial;indices.push(n,next,n+radial,next,next+radial,n+radial)}
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  g.setIndex(indices);g.computeVertexNormals();
  const mesh=new THREE.Mesh(g,material);mesh.castShadow=true;mesh.receiveShadow=true;
  return mesh;
}
function ellipsoid(parent,geometry,material,pos,scale,rotation=[0,0,0]) {
  const m=new THREE.Mesh(geometry,material);
  m.position.set(...pos);m.scale.set(...scale);m.rotation.set(...rotation);
  m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
function taperedBranch(parent, points, radius, material) {
  const v=points.map(p=>new THREE.Vector3(...p));
  for(let i=0;i<v.length-1;i++){
    const dir=v[i+1].clone().sub(v[i]),len=dir.length();
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius*(1-(i+1)/v.length*.68),radius*(1-i/v.length*.68),len,8,1),material);
    mesh.position.copy(v[i]).add(v[i+1]).multiplyScalar(.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
    mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);
  }
  for(let i=1;i<v.length-1;i++)ellipsoid(parent,new THREE.SphereGeometry(radius*.7,8,7),material,v[i].toArray(),[radius*.72,radius*.72,radius*.72]);
}
function buildLegs(parent, geometry, fur, dark, hoof, opts={}) {
  const upper=[],lower=[];
  const width=opts.width||.3, hipY=opts.hipY||.98, frontZ=opts.frontZ??-.62, backZ=opts.backZ??.68;
  for(const x of [-width,width])for(const z of [frontZ,backZ]){
    const hind=z===backZ,leg=new THREE.Group();leg.position.set(x,hipY,z);parent.add(leg);
    const top=hind?(opts.hindRadius||.125):(opts.frontRadius||.095);
    const upperMesh=new THREE.Mesh(new THREE.CapsuleGeometry(top,.34,6,12),fur);
    upperMesh.position.y=-.235;upperMesh.castShadow=true;upperMesh.receiveShadow=true;leg.add(upperMesh);
    const knee=new THREE.Mesh(new THREE.SphereGeometry(top*.82,12,10),fur);knee.position.y=-.43;leg.add(knee);
    const lowerPivot=new THREE.Group();lowerPivot.position.y=-.43;leg.add(lowerPivot);
    const shin=new THREE.Mesh(new THREE.CapsuleGeometry(top*.53,.34,6,10),dark);
    shin.position.y=-.21;shin.castShadow=true;shin.receiveShadow=true;lowerPivot.add(shin);
    const fetlock=new THREE.Mesh(new THREE.SphereGeometry(top*.56,10,8),fur);fetlock.position.set(0,-.4,-.015);lowerPivot.add(fetlock);
    for(const toe of [-1,1]){
      const h=new THREE.Mesh(new THREE.CylinderGeometry(.045,.062,.15,7),hoof);
      h.position.set(toe*.035,-.53,-.07);h.rotation.x=-.12;h.castShadow=true;lowerPivot.add(h);
    }
    upper.push(leg);lower.push(lowerPivot);
  }
  return {upper,lower};
}
function eye(parent, x,y,z, socketMat, eyeMat, sphere) {
  ellipsoid(parent,sphere,socketMat,[x,y,z],[.065,.072,.054]);
  ellipsoid(parent,sphere,eyeMat,[x*1.06,y+.004,z-.034],[.039,.045,.034]);
  const glint=new THREE.MeshBasicMaterial({color:0xe6e6d8});
  ellipsoid(parent,sphere,glint,[x*1.08,y+.018,z-.06],[.010,.011,.008]);
}
function createDeer(texture) {
  const root=new THREE.Group(),sphere=new THREE.SphereGeometry(1,28,20);
  const fur=new THREE.MeshStandardMaterial({color:0xb5a17d,map:texture,bumpMap:texture,bumpScale:.035,roughness:.94});
  const dark=new THREE.MeshStandardMaterial({color:0x554332,roughness:1});
  const cream=new THREE.MeshStandardMaterial({color:0xc6b99e,roughness:1});
  const hoof=new THREE.MeshStandardMaterial({color:0x25231e,roughness:.83});
  const antler=new THREE.MeshStandardMaterial({color:0x9b8968,roughness:.92});
  const socket=new THREE.MeshStandardMaterial({color:0x45382a,roughness:.9});
  const eyeMat=new THREE.MeshPhysicalMaterial({color:0x100f0c,roughness:.12,clearcoat:1});
  root.add(loftBody([
    [-1.12,1.30,0,.012,.02],[-.92,1.31,0,.31,.35],[-.58,1.33,0,.43,.43],
    [-.12,1.34,.01,.53,.47],[.38,1.34,.01,.49,.46],[.76,1.29,0,.39,.39],[1.02,1.23,0,.08,.11]
  ],fur));
  const neck=new THREE.Mesh(new THREE.CapsuleGeometry(.205,.66,8,16),fur);
  neck.position.set(0,1.73,-.72);neck.rotation.x=-.48;neck.scale.set(.94,1,.9);neck.castShadow=true;root.add(neck);
  const throat=ellipsoid(root,sphere,cream,[0,1.48,-.87],[.19,.29,.25],[-.45,0,0]);
  const head=new THREE.Group();head.position.set(0,2.02,-1.02);root.add(head);
  ellipsoid(head,sphere,fur,[0,.04,0],[.245,.235,.315],[-.08,0,0]);
  ellipsoid(head,sphere,fur,[0,-.08,-.255],[.155,.135,.34],[-.1,0,0]);
  ellipsoid(head,sphere,cream,[0,-.18,-.22],[.12,.055,.25],[-.04,0,0]);
  const noseMat=new THREE.MeshStandardMaterial({color:0x211c17,roughness:.4});
  ellipsoid(head,sphere,noseMat,[0,-.065,-.55],[.105,.075,.105]);
  for(const side of [-1,1]){
    eye(head,side*.205,.085,-.095,socket,eyeMat,sphere);
    const ear=new THREE.Mesh(new THREE.ConeGeometry(.105,.43,7,2),fur);
    ear.position.set(side*.235,.23,.12);ear.rotation.z=-side*.78;ear.rotation.x=-.12;ear.scale.set(.82,1,.55);ear.castShadow=true;head.add(ear);
    taperedBranch(head,[[side*.105,.19,.06],[side*.17,.45,.045],[side*.29,.68,.025],[side*.34,.9,.0]],.046,antler);
    taperedBranch(head,[[side*.19,.42,.04],[side*.43,.52,.01],[side*.49,.73,-.015]],.032,antler);
    taperedBranch(head,[[side*.27,.61,.02],[side*.23,.82,.01]],.026,antler);
    taperedBranch(head,[[side*.29,.69,.015],[side*.48,.81,-.01]],.023,antler);
  }
  const tail=new THREE.Group();tail.position.set(0,1.38,.91);root.add(tail);
  ellipsoid(tail,sphere,cream,[0,.02,.13],[.12,.16,.22],[-.2,0,0]);
  ellipsoid(tail,sphere,dark,[0,.015,.28],[.09,.12,.12]);
  const legs=buildLegs(root,sphere,fur,dark,hoof,{width:.315,hipY:.98,frontZ:-.66,backZ:.66,frontRadius:.092,hindRadius:.128});
  return {root,legs,head,tail,neck,ears:[]};
}
function createWolf(texture) {
  const root=new THREE.Group(),sphere=new THREE.SphereGeometry(1,28,20);
  const fur=new THREE.MeshStandardMaterial({color:0x999f9a,map:texture,bumpMap:texture,bumpScale:.04,roughness:.96});
  const dark=new THREE.MeshStandardMaterial({color:0x343a36,roughness:.97});
  const cream=new THREE.MeshStandardMaterial({color:0xa6a494,roughness:1});
  const black=new THREE.MeshStandardMaterial({color:0x151916,roughness:.5});
  const eyeMat=new THREE.MeshPhysicalMaterial({color:0x98723d,roughness:.2,clearcoat:1});
  root.add(loftBody([
    [-1.04,1.02,0,.015,.02],[-.83,1.03,0,.33,.32],[-.48,1.04,0,.43,.39],
    [-.04,1.03,0,.49,.43],[.42,1.01,0,.45,.4],[.74,.99,0,.34,.34],[.96,.94,0,.08,.11]
  ],fur));
  const ruff=new THREE.Mesh(new THREE.CapsuleGeometry(.27,.52,8,16),fur);
  ruff.position.set(0,1.22,-.78);ruff.rotation.x=-.48;ruff.castShadow=true;root.add(ruff);
  ellipsoid(root,sphere,cream,[0,.78,-.05],[.32,.14,.64]);
  const head=new THREE.Group();head.position.set(0,1.42,-1.06);root.add(head);
  ellipsoid(head,sphere,fur,[0,.04,0],[.255,.235,.34],[-.04,0,0]);
  const muzzle=ellipsoid(head,sphere,cream,[0,-.105,-.32],[.16,.14,.39],[-.08,0,0]);
  ellipsoid(head,sphere,dark,[0,-.23,-.2],[.17,.064,.25]);
  ellipsoid(head,sphere,black,[0,-.08,-.66],[.105,.08,.11]);
  for(const side of [-1,1]){
    eye(head,side*.204,.085,-.1,dark,eyeMat,sphere);
    const ear=new THREE.Mesh(new THREE.ConeGeometry(.15,.49,7,2),dark);
    ear.position.set(side*.19,.34,.02);ear.rotation.z=-side*.24;ear.rotation.x=-.12;ear.castShadow=true;head.add(ear);
    const inner=ellipsoid(head,sphere,black,[side*.19,.26,.04],[.064,.17,.045],[0,0,-side*.2]);
  }
  // Separate layered guard hairs break the silhouette without turning the wolf into a cartoon.
  for(let i=0;i<11;i++){
    const z=-.62+i*.13,x=(i%2?1:-1)*(.27+Math.sin(i*1.7)*.035);
    const tuft=new THREE.Mesh(new THREE.ConeGeometry(.075,.28,6,1),i%3===0?dark:fur);
    tuft.position.set(x,1.34-Math.abs(i-5)*.025,z);tuft.rotation.z=(i%2?-.22:.22);tuft.rotation.x=.12;tuft.castShadow=true;root.add(tuft);
  }
  const tail=new THREE.Group();tail.position.set(0,1.03,.82);tail.rotation.x=-.55;root.add(tail);
  const tailMesh=new THREE.Mesh(new THREE.CapsuleGeometry(.13,.68,8,12),dark);
  tailMesh.position.set(0,-.28,.32);tailMesh.rotation.x=-.7;tailMesh.scale.set(1,1,.92);tailMesh.castShadow=true;tail.add(tailMesh);
  const legs=buildLegs(root,sphere,fur,dark,black,{width:.285,hipY:.8,frontZ:-.64,backZ:.62,frontRadius:.115,hindRadius:.14});
  return {root,legs,head,tail};
}
export function createForestAnimals(deerTexture,wolfTexture) {
  const deer=createDeer(deerTexture),wolf=createWolf(wolfTexture);
  return {deer,wolf};
}
