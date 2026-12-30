import * as THREE from 'three';

// Poly Haven CC0 maps, redistributed locally; no runtime third-party request.
const urls = {
  bark: [new URL('../assets/forest/bark_diff.jpg', import.meta.url), new URL('../assets/forest/bark_normal.jpg', import.meta.url), new URL('../assets/forest/bark_rough.jpg', import.meta.url)],
  ground: [new URL('../assets/forest/ground_diff.jpg', import.meta.url), new URL('../assets/forest/ground_normal.jpg', import.meta.url), new URL('../assets/forest/ground_rough.jpg', import.meta.url)],
  moss: [new URL('../assets/forest/moss_diff.jpg', import.meta.url), new URL('../assets/forest/moss_normal.jpg', import.meta.url), new URL('../assets/forest/moss_rough.jpg', import.meta.url)],
  fir: [new URL('../assets/forest/fir_diff.jpg', import.meta.url), new URL('../assets/forest/fir_normal.jpg', import.meta.url), new URL('../assets/forest/fir_alpha.jpg', import.meta.url)],
};
const cache = new Map();
function loadSet(kind) {
  if (!cache.has(kind)) {
    const loader = new THREE.TextureLoader();
    cache.set(kind, Promise.all(urls[kind].map((url,i) => loader.loadAsync(url.href).then(t => {
      t.colorSpace = i === 0 ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
      return t;
    }))));
  }
  return cache.get(kind);
}
export function applyForestSurface(material, kind, repeatX, repeatY) {
  if (typeof Image === 'undefined') return;
  loadSet(kind).then(([diff,normal,rough]) => {
    const maps = [diff,normal,rough].map(t => { const c=t.clone();c.repeat.set(repeatX,repeatY);return c; });
    material.map=maps[0];material.normalMap=maps[1];material.roughnessMap=maps[2];
    material.normalScale.set(kind==='ground'?.7:.8,kind==='ground'?.7:.8);
    material.bumpMap=null;material.color.setHex(0xffffff);material.vertexColors=false;
    material.emissiveIntensity=0; material.needsUpdate=true;
    if(kind==='ground')applyMossOverlay(material);
  }).catch(error => console.warn('Local forest surface unavailable; procedural fallback remains', kind, error));
}
export function createFirMaterial() {
  const material = new THREE.MeshStandardMaterial({color:0x6d8358,roughness:.92,side:THREE.DoubleSide});
  const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});
  material.userData.depthMaterial=depth;
  if (typeof Image !== 'undefined') loadSet('fir').then(([diff,normal,alpha]) => {
    material.map=diff;material.normalMap=normal;material.normalScale.set(.5,.5);
    material.alphaMap=alpha;material.alphaTest=.45;material.color.setHex(0xffffff);
    depth.alphaMap=alpha;depth.alphaTest=.45;depth.needsUpdate=true;
    material.needsUpdate=true;
  }).catch(error => console.warn('Local fir atlas unavailable',error));
  return material;
}

// A crown tier made of drooping branch sprays in three crossing, bent planes.
// Each spray samples a real fir twig from the atlas. Cutout needles preserve
// depth and silhouette; these are not billboard trees or background scenery.
export function createFirBoughGeometry(detail = 1) {
  const positions=[],uvs=[],indices=[];
  const arms=detail===1?9:5;
  for(let tier=0;tier<4;tier++) {
    const y=-.76+tier*.46,reach=1.42-tier*.23;
    for(let arm=0;arm<arms;arm++) {
      const a=arm/arms*Math.PI*2+tier*2.399;
      const radial=new THREE.Vector3(Math.cos(a),0,Math.sin(a));
      const across=new THREE.Vector3(-Math.sin(a),0,Math.cos(a));
      for(let plane=0;plane<(detail===1?3:2);plane++) {
        const twist=(plane/3)*Math.PI;
        const side=across.clone().multiplyScalar(Math.cos(twist)).add(new THREE.Vector3(0,Math.sin(twist),0));
        const start=positions.length/3;
        for(let row=0;row<3;row++) {
          const t=row/2;
          const center=radial.clone().multiplyScalar(.15+t*reach);
          center.y=y+.12-Math.sin(t*Math.PI*.75)*.27;
          for(const sign of [-1,1]) {
            const p=center.clone().addScaledVector(side,sign*(.36-tier*.035));
            positions.push(p.x,p.y,p.z);
            uvs.push(sign<0?.646:.991,.585+t*.405);
          }
        }
        for(let row=0;row<2;row++) {
          const i=start+row*2;indices.push(i,i+2,i+1,i+1,i+2,i+3);
        }
      }
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();
  g.name='drooping-textured-fir-boughs';return g;
}

export function applyMossOverlay(material) {
  if (typeof Image==='undefined') return;
  loadSet('moss').then(([diff,normal,rough])=>{
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{uMossDiffuse:{value:diff},uMossNormal:{value:normal},uMossRough:{value:rough}});
      shader.vertexShader='varying vec3 vForestGround;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvForestGround=(modelMatrix*vec4(position,1.0)).xyz;');
      shader.fragmentShader='varying vec3 vForestGround;\nuniform sampler2D uMossDiffuse;\nuniform sampler2D uMossNormal;\nuniform sampler2D uMossRough;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
float mossField=sin(vForestGround.x*.17+cos(vForestGround.z*.11))*cos(vForestGround.z*.15)+.35*sin((vForestGround.x+vForestGround.z)*.47);
float forestMoss=smoothstep(-.75,.05,mossField);
#ifdef USE_MAP
vec2 mossUV=vMapUv*4.0;
diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(uMossDiffuse,mossUV).rgb,forestMoss);
#endif`);
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
#if defined(USE_NORMALMAP_TANGENTSPACE) && defined(USE_MAP)
vec3 mossNormal=texture2D(uMossNormal,mossUV).xyz*2.0-1.0;
mossNormal.xy*=.75;
normal=normalize(mix(normal,normalize(tbn*mossNormal),forestMoss));
#endif`);
      shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
#ifdef USE_MAP
roughnessFactor=mix(roughnessFactor,texture2D(uMossRough,mossUV).g,forestMoss);
#endif`);
    };
    material.customProgramCacheKey=()=> 'forest-ground-moss-v1';material.needsUpdate=true;
  }).catch(error=>console.warn('Local moss overlay unavailable',error));
}
