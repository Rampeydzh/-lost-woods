import re

s = open('index.html').read()

def rep(old, new):
    global s
    c = s.count(old)
    assert c == 1, f'anchor count {c} for: {old[:80]!r}'
    s = s.replace(old, new)

# 1) Leaf-cluster texture (one detailed leaf, painted on canvas) BEFORE the pine material
leaf_tex = (
    "const leafTexCanvas=document.createElement('canvas');leafTexCanvas.width=leafTexCanvas.height=256;"
    "const ltx=leafTexCanvas.getContext('2d');ltx.clearRect(0,0,256,256);"
    "const leafGrad=ltx.createLinearGradient(0,256,0,0);leafGrad.addColorStop(0,'#2f5227');leafGrad.addColorStop(.55,'#4d7a38');leafGrad.addColorStop(1,'#71a24c');"
    "ltx.fillStyle=leafGrad;ltx.beginPath();ltx.moveTo(128,252);ltx.bezierCurveTo(38,190,42,70,128,6);ltx.bezierCurveTo(214,70,218,190,128,252);ltx.fill();"
    "ltx.strokeStyle='rgba(16,34,12,.35)';ltx.lineWidth=3;ltx.beginPath();ltx.moveTo(128,252);ltx.lineTo(128,10);ltx.stroke();"
    "ltx.lineWidth=2;for(let v=0;v<7;v++){const vy=215-v*28,spread=62-v*6;"
    "ltx.beginPath();ltx.moveTo(128,vy);ltx.quadraticCurveTo(128-spread*.5,vy-12,128-spread,vy-26);ltx.stroke();"
    "ltx.beginPath();ltx.moveTo(128,vy);ltx.quadraticCurveTo(128+spread*.5,vy-12,128+spread,vy-26);ltx.stroke()}"
    "for(let sp=0;sp<900;sp++){const sx=30+Math.random()*196,sy=20+Math.random()*220;"
    "ltx.fillStyle=Math.random()>.5?'rgba(190,220,150,.16)':'rgba(10,26,8,.18)';ltx.fillRect(sx,sy,2.5,2.5)}"
    "const leafClusterTexture=new THREE.CanvasTexture(leafTexCanvas);leafClusterTexture.colorSpace=THREE.SRGBColorSpace;leafClusterTexture.anisotropy=8;"
)
rep("pine=new THREE.MeshPhysicalMaterial({color:0x2c4f35,roughness:.88,",
    leaf_tex + "pine=new THREE.MeshPhysicalMaterial({color:0xcfe0c2,map:leafClusterTexture,alphaTest:.45,roughness:.9,")

# 2) Birch foliage gets the same leaf texture, pale tint
rep("birchLeaf=new THREE.MeshPhysicalMaterial({color:0x5d7d3a,roughness:.85,",
    "birchLeaf=new THREE.MeshPhysicalMaterial({color:0xf0eed9,map:leafClusterTexture,alphaTest:.45,roughness:.9,")

# 3) UVs for the leaf card so the texture actually lands on it
rep("leafGeo.setIndex([0,1,4,1,2,4,2,3,4,3,0,4]);",
    "leafGeo.setAttribute('uv',new THREE.Float32BufferAttribute([.5,.03,.9,.5,.5,.97,.1,.5,.5,.03],2));"
    "leafGeo.setIndex([0,1,4,1,2,4,2,3,4,3,0,4]);")

# 4) Cluster geometry: 9 fanned leaf cards merged into one instancing unit
cluster = (
    "const leafClusterGeo=(()=>{const pos=[],idx=[];let vo=0;const m4=new THREE.Matrix4(),e=new THREE.Euler(),q=new THREE.Quaternion(),vv=new THREE.Vector3();"
    "const base=leafGeo.attributes.position;"
    "for(let k=0;k<9;k++){e.set((k*2.39996)%6.283,(k*1.7)%6.283,(k*2.9)%6.283);q.setFromEuler(e);const sc=.75+((k*37)%10)/22;"
    "m4.compose(vv.set(((k*53)%10)/10-.5,.28*((k*29)%10)/10-.14,((k*71)%10)/10-.5),q,new THREE.Vector3(sc,sc,sc));"
    "for(let vi=0;vi<base.count;vi++){vv.fromBufferAttribute(base,vi).applyMatrix4(m4);pos.push(vv.x,vv.y,vv.z)}"
    "const bi=leafGeo.index.array;for(let ti=0;ti<bi.length;ti++)idx.push(bi[ti]+vo);vo+=base.count}"
    "const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g})();"
)
rep("leafGeo.computeVertexNormals();", "leafGeo.computeVertexNormals();" + cluster)

# 5) Streamed trees: cluster instances, unflattened, brighter instance greens
rep("new THREE.InstancedMesh(leafGeo,forestType===1?birchLeaf:pine,150)",
    "new THREE.InstancedMesh(leafClusterGeo,forestType===1?birchLeaf:pine,110)")
rep("for(let j=0;j<150;j++)", "for(let j=0;j<110;j++)")
rep("dummy.scale.set(sc,sc*.82,sc*.2)", "dummy.scale.set(sc,sc*.85,sc*.85)")
rep("color.setHSL(.25+tileRandom(tx,tz,j)*.075,.35,.14+tileRandom(tx,tz,j+4)*.12)",
    "color.setHSL(.25+tileRandom(tx,tz,j)*.075,.35,.34+tileRandom(tx,tz,j+4)*.26)")

# 6) Static (near-spawn) trees: same treatment
rep("new THREE.InstancedMesh(leafGeo,Math.random()<.22?birchLeaf:pine,260)",
    "new THREE.InstancedMesh(leafClusterGeo,Math.random()<.22?birchLeaf:pine,200)")
rep("for(let leaf=0;leaf<260;leaf++)", "for(let leaf=0;leaf<200;leaf++)")
rep("leafColor.setHSL(.255+Math.random()*.075,.34+Math.random()*.28,.13+Math.random()*.13)",
    "leafColor.setHSL(.255+Math.random()*.075,.34+Math.random()*.28,.36+Math.random()*.28)")

open('index.html', 'w').write(s)
m = re.search(r'<script type="module">(.*?)</script>', s, re.S)
open('/tmp/game_check.mjs', 'w').write(m.group(1))
print('index.html foliage patch OK')
