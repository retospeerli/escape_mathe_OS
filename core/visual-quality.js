import * as T from '../vendor/three.module.min.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function hash(x,y){let h=Math.imul(x,374761393)+Math.imul(y,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;}
function noise(x,y,period){const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,s=u*u*(3-2*u),t=v*v*(3-2*v),h=(i,j)=>hash((i+period)%period,(j+period)%period);return (h(a,b)*(1-s)+h(a+1,b)*s)*(1-t)+(h(a,b+1)*(1-s)+h(a+1,b+1)*s)*t;}
const caches=new Map();
function texture(size,data,color=false){const c=document.createElement('canvas');c.width=c.height=size;const ctx=c.getContext('2d'),img=ctx.createImageData(size,size);img.data.set(data);ctx.putImageData(img,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=4;return t;}
export function surfaceMaps(kind='metal',size=512){
 const key=kind+size;if(caches.has(key))return caches.get(key);
 const h=new Float32Array(size*size),normal=new Uint8ClampedArray(size*size*4),rough=new Uint8ClampedArray(normal.length),ao=new Uint8ClampedArray(normal.length),color=new Uint8ClampedArray(normal.length);
 const isMetal=kind==='metal',isDeck=kind==='deck',isRock=kind==='rock';
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size,n=noise(u*8,v*8,8)*.42+noise(u*32,v*32,32)*.30+noise(u*128,v*128,128)*.18+hash(x,y)*.10;
  const brushed=isMetal?Math.sin(v*Math.PI*2*155)*.045+noise(u*4,v*64,64)*.10:0;
  const seam=isDeck?Math.min(x%128,128-x%128,y%128,128-y%128)<3:isRock?false:Math.min(x,size-x,y,size-y)<3;
  h[y*size+x]=n*.60+brushed-(seam?.37:0);
  const p=(y*size+x)*4,f=clamp(n+brushed,0,1),r=isMetal?(.20+f*.12):(.84+f*.12),a=seam?.48:.80+f*.2;
  const b=isRock?125+f*92:isDeck?140+f*50:isMetal?165+f*65:175+f*65;
  for(let i=0;i<3;i++){rough[p+i]=r*255;ao[p+i]=a*255;color[p+i]=seam?b*.52:b*(i===0?1:i===1?.97:.94);}rough[p+3]=ao[p+3]=color[p+3]=255;
 }
 const at=(x,y)=>h[((y+size)%size)*size+(x+size)%size];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const dx=at(x+1,y-1)+2*at(x+1,y)+at(x+1,y+1)-at(x-1,y-1)-2*at(x-1,y)-at(x-1,y+1);
  const dy=at(x-1,y+1)+2*at(x,y+1)+at(x+1,y+1)-at(x-1,y-1)-2*at(x,y-1)-at(x+1,y-1);
  const s=isRock?3:isMetal?.42:1.25,l=Math.hypot(dx*s,dy*s,1),p=(y*size+x)*4;
  normal[p]=127.5*(1-dx*s/l);normal[p+1]=127.5*(1-dy*s/l);normal[p+2]=127.5*(1+1/l);normal[p+3]=255;
 }
 const result={normalMap:texture(size,normal),roughnessMap:texture(size,rough),aoMap:texture(size,ao),map:texture(size,color,true)};
 caches.set(key,result);return result;
}
export function pbr(color,kind='metal',size=512){return new T.MeshStandardMaterial({color,...surfaceMaps(kind,size),metalness:kind==='metal'?.85:kind==='deck'?.45:0,roughness:1,aoMapIntensity:.75,normalScale:new T.Vector2(kind==='metal'?.45:.85,kind==='metal'?.45:.85)});}
export function singlePassGlass(color=0xb9ecf6){return new T.MeshPhysicalMaterial({color,transmission:0,transparent:true,opacity:.22,clearcoat:.9,roughness:.10,metalness:0,depthWrite:false,side:T.FrontSide,forceSinglePass:true});}
export function makeEnvironment(renderer,outdoor=false){
 if(!renderer.isWebGLRenderer)return null;
 const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d');const grad=g.createLinearGradient(0,0,0,512);
 grad.addColorStop(0,outdoor?'#151c2d':'#a3bac7');grad.addColorStop(.48,outdoor?'#758cba':'#344858');grad.addColorStop(.52,outdoor?'#887669':'#18242e');grad.addColorStop(1,outdoor?'#231b1a':'#3b4143');g.fillStyle=grad;g.fillRect(0,0,1024,512);
 g.fillStyle=outdoor?'#fff9e0':'#e9faff';
 if(outdoor){g.beginPath();g.arc(210,100,23,0,Math.PI*2);g.fill();}else for(let i=0;i<4;i++)g.fillRect(90+i*240,56,110,44);
 const src=new T.CanvasTexture(c);src.colorSpace=T.SRGBColorSpace;src.mapping=T.EquirectangularReflectionMapping;
 const gen=new T.PMREMGenerator(renderer);gen.compileEquirectangularShader();const target=gen.fromEquirectangular(src);gen.dispose();src.dispose();return target;
}
export function configureRenderer(renderer,outdoor=false){renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,1.25));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=outdoor?1.18:1.18;renderer.outputColorSpace=T.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=outdoor?T.PCFShadowMap:T.PCFSoftShadowMap;}
const upgraded=new WeakSet(),environments=new WeakMap();
// Existing terminal housings and rack colours, explicit to preserve colour-coded pieces.
const equipmentColors=new Set([0x253641,0x415866,0x263c49,0x34434c,0x607781,0x647e8b,0x657e84,0x7c949a,0x8499a1,0x748c98,0x667f88,0x283c45,0x38464d,0x87999a,0xa4babe,0x53626b]);
export function upgradeInterior(engine){
 configureRenderer(engine.renderer);engine.renderer.shadowMap.autoUpdate=false;engine.renderer.shadowMap.needsUpdate=true;let env=environments.get(engine.renderer);
 if(!env){env=makeEnvironment(engine.renderer);if(env)environments.set(engine.renderer,env);}
 if(env)engine.scene.environment=env.texture;
 engine.scene.traverse(o=>{
  if(!o.isMesh)return;
  // No geometry, transforms, registered interactions or colliders are touched.
  for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(!m||upgraded.has(m))continue;upgraded.add(m);
   if(m.isMeshPhysicalMaterial&&(m.transmission>0||(m.transparent&&m.opacity<.4&&m.opacity>0))){
    m.transmission=0;m.transparent=true;m.opacity=.22;m.clearcoat=.9;m.depthWrite=false;m.forceSinglePass=true;m.side=T.FrontSide;m.needsUpdate=true;continue;
   }
   // Preserve colour-coded puzzle pieces and emissive status materials.
   if(m.isMeshStandardMaterial&&m.transparent&&m.opacity>=.5&&m.opacity<.9&&!m.map&&m.roughness<.3){
    m.emissive.copy(m.color);m.emissiveIntensity=.12;m.needsUpdate=true;continue;
   }
   if(!m.isMeshStandardMaterial||m.transparent||m.emissiveIntensity>0&&m.emissive.getHex()!==0||m.vertexColors)continue;
   const housing=equipmentColors.has(m.color.getHex());
   if(housing||m.metalness>=.25||m.map&&m.bumpMap){
    if(housing){m.metalness=.85;m.envMapIntensity=1.2;}
    const maps=surfaceMaps(m.metalness>=.25?'metal':'wall');
    if(!m.normalMap){m.normalMap=maps.normalMap;m.normalScale.set(.32,.32);}
    if(!m.roughnessMap){m.roughnessMap=maps.roughnessMap;if(m.metalness>=.25)m.roughness=1;}
    if(!m.aoMap){m.aoMap=maps.aoMap;m.aoMapIntensity=.42;}
    m.needsUpdate=true;
   }
  }
  const g=o.geometry;if(g&&!g.boundingBox)g.computeBoundingBox();
  if(g?.boundingBox){const b=g.boundingBox,dimensions=[b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z].sort((a,b)=>a-b);if(dimensions[1]<.13||/niete|kabel|leitung|haltegriff|schilder/i.test(o.name))o.castShadow=false;}
 });
}
// Use true object-space 3D noise instead of distorted UVs on steep rock faces.
export function triplanarRock(material){
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 vRockPos; varying vec3 vRockN;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRockPos = position; vRockN = normal;');
  shader.fragmentShader='varying vec3 vRockPos; varying vec3 vRockN;\nfloat rockHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nfloat rockNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(rockHash(i),rockHash(i+vec2(1.,0.)),f.x),mix(rockHash(i+vec2(0.,1.)),rockHash(i+1.),f.x),f.y);}\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  vec3 weights=pow(abs(normalize(vRockN)),vec3(4.0));weights/=max(dot(weights,vec3(1.)),.001);
  vec3 p=vRockPos*.44;float large=dot(weights,vec3(rockNoise(p.yz),rockNoise(p.xz),rockNoise(p.xy)));
  p*=8.;float small=dot(weights,vec3(rockNoise(p.yz),rockNoise(p.xz),rockNoise(p.xy)));
  float strata=.83+.17*sin(vRockPos.y*1.4+large*5.);
  diffuseColor.rgb*=mix(.38,1.38,large*.72+small*.28)*strata*(.76+.24*abs(normalize(vRockN).y));`);
 };material.customProgramCacheKey=()=> 'object-triplanar-v1';return material;
}
