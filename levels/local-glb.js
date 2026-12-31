import * as T from '../vendor/three.module.min.js';
import {V,decor,mesh} from './hologram-visuals.js';

// Small offline GLB 2.0 triangle reader for the two supplied, uncompressed,
// self-contained models. No CDN, lights/cameras from the files, external URI,
// decoder or third-party dependency. Standard node transforms are retained.
const TYPES={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
const COUNTS={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
export function parseLocalGLB(input){
 const bytes=input instanceof Uint8Array?input:new Uint8Array(input),view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(bytes.length<20||view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==bytes.length)throw new Error('Ungültige GLB-Datei');
 let json,bin;
 for(let offset=12;offset+8<=bytes.length;){const len=view.getUint32(offset,true),type=view.getUint32(offset+4,true);offset+=8;if(offset+len>bytes.length)throw new Error('GLB-Chunk unvollständig');
  if(type===0x4e4f534a)json=JSON.parse(new TextDecoder().decode(bytes.subarray(offset,offset+len)));
  if(type===0x004e4942)bin=bytes.subarray(offset,offset+len);offset+=len;
 }
 if(!json||!bin||json.buffers?.length!==1||json.buffers[0].uri||json.extensionsRequired?.length)throw new Error('Nicht unterstütztes GLB-Format');
 const bufferSlice=i=>{const b=json.bufferViews[i],offset=b.byteOffset||0;if(b.buffer!==0||offset+b.byteLength>bin.length)throw new Error('Ungültiger GLB-Puffer');return bin.subarray(offset,offset+b.byteLength);};
 function accessor(i){
  const a=json.accessors[i],Ctor=TYPES[a.componentType],size=COUNTS[a.type],bv=json.bufferViews[a.bufferView];
  if(!Ctor||!size||!bv||a.sparse)throw new Error('Nicht unterstützter GLB-Accessor');
  const source=bufferSlice(a.bufferView),off=a.byteOffset||0,step=bv.byteStride||size*Ctor.BYTES_PER_ELEMENT,width=size*Ctor.BYTES_PER_ELEMENT;
  if(off+(a.count-1)*step+width>source.byteLength)throw new Error('GLB-Accessor ausserhalb des Puffers');
  const out=new Ctor(a.count*size),dest=new Uint8Array(out.buffer);
  if(step===width)dest.set(source.subarray(off,off+dest.length));
  else for(let n=0;n<a.count;n++)dest.set(source.subarray(off+n*step,off+n*step+width),n*width);
  return new T.BufferAttribute(out,size,!!a.normalized);
 }
 const images=(json.images||[]).map(i=>{if(i.uri||!Number.isInteger(i.bufferView))throw new Error('Nur eingebettete GLB-Bilder');return {bytes:bufferSlice(i.bufferView),type:i.mimeType};});
 return {json,accessor,images};
}
export function createNaturalModel(parsed,{color=0x6ce8ff,textures=[]}={}){
 const {json,accessor}=parsed,root=decor(new T.Group()),materials=new Map();
 const getMaterial=i=>{
  if(materials.has(i))return materials.get(i);
  const p=json.materials?.[i]?.pbrMetallicRoughness||{},idx=p.baseColorTexture?.index,source=json.textures?.[idx]?.source,map=textures[source]||null;
  const material=new T.ShaderMaterial({uniforms:{uMap:{value:map},uHasMap:{value:map?1:0},uTime:{value:0},uColor:{value:new T.Color(color)}},transparent:true,depthWrite:true,side:T.FrontSide,toneMapped:false,
   vertexShader:`varying vec2 vUv;varying vec3 vN;varying vec3 vEye;varying vec3 vWorld;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vEye=normalize(-mv.xyz);vWorld=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*mv;}`,
   fragmentShader:`uniform sampler2D uMap;uniform int uHasMap;uniform float uTime;uniform vec3 uColor;varying vec2 vUv;varying vec3 vN;varying vec3 vEye;varying vec3 vWorld;void main(){vec3 n=normalize(vN);float lambert=.57+.43*max(0.,dot(n,normalize(vec3(.4,.8,1.))));vec3 tex=uHasMap==1?texture2D(uMap,vUv).rgb:vec3(.68,.53,.35);float rim=pow(1.-clamp(dot(n,normalize(vEye)),0.,1.),2.4);float scan=pow(.5+.5*sin(vWorld.y*110.-uTime*5.),10.);vec3 rgb=mix(tex*lambert,uColor,.20)+uColor*(.34*rim+.10*scan);gl_FragColor=vec4(rgb,.91+.07*rim);
#include <colorspace_fragment>
}`});
  materials.set(i,material);return material;
 };
 function build(i){
  const n=json.nodes[i],g=decor(new T.Group());g.name=n.name||'GLB node';
  if(n.matrix){g.matrix.fromArray(n.matrix);g.matrixAutoUpdate=false;}else{if(n.translation)g.position.fromArray(n.translation);if(n.rotation)g.quaternion.fromArray(n.rotation);if(n.scale)g.scale.fromArray(n.scale);}
  if(n.mesh!==undefined)for(const p of json.meshes[n.mesh].primitives){
   if(p.mode!==undefined&&p.mode!==4)throw new Error('Nur Dreiecksflächen unterstützt');
   const geo=new T.BufferGeometry();
   for(const [semantic,name] of [['POSITION','position'],['NORMAL','normal'],['TEXCOORD_0','uv']])if(p.attributes[semantic]!==undefined)geo.setAttribute(name,accessor(p.attributes[semantic]));
   if(!geo.hasAttribute('position'))throw new Error('GLB ohne Positionen');if(p.indices!==undefined)geo.setIndex(accessor(p.indices));if(!geo.hasAttribute('normal'))geo.computeVertexNormals();
   geo.computeBoundingBox();g.add(decor(mesh(geo,getMaterial(p.material))));
  }
  for(const j of n.children||[])g.add(build(j));return g;
 }
 const content=decor(new T.Group());for(const i of json.scenes[json.scene||0].nodes)content.add(build(i));root.add(content);
 content.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(content,true),extent=bounds.getSize(V()),center=bounds.getCenter(V());
 if(bounds.isEmpty()||!Number.isFinite(extent.length())||extent.length()<=0)throw new Error('GLB ohne sichtbares Modell');
 const scale=2.26/Math.max(extent.x,extent.y,extent.z);
 content.scale.setScalar(scale);content.position.copy(center).multiplyScalar(-scale);
 root.name='Original-GLB · Naturspiralen';root.userData.noCollider=true;
 return {root,extent,materials:[...materials.values()],textures,
  update(t){for(const m of materials.values())m.uniforms.uTime.value=t;},
  dispose(){root.traverse(o=>o.geometry?.dispose());for(const m of materials.values())m.dispose();for(const tex of textures)tex?.dispose();root.removeFromParent();}
 };
}
async function decodeTexture(image){
 const url=URL.createObjectURL(new Blob([image.bytes],{type:image.type}));
 try{
  const tex=await new T.TextureLoader().loadAsync(url);tex.flipY=false;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;tex.needsUpdate=true;return tex;
 }finally{URL.revokeObjectURL(url);}
}
export async function loadNaturalModel(url,{signal,color}={}){
 const response=await fetch(url,{signal});if(!response.ok)throw new Error('GLB HTTP '+response.status);
 const parsed=parseLocalGLB(await response.arrayBuffer()),textures=[];
 // The projection uses the original base-colour maps, not normal/metal maps.
 const sources=new Set((parsed.json.materials||[]).map(m=>parsed.json.textures?.[m.pbrMetallicRoughness?.baseColorTexture?.index]?.source).filter(Number.isInteger));
 try{
  for(const i of sources){if(signal?.aborted)throw new Error('Abgebrochen');textures[i]=await decodeTexture(parsed.images[i]);}
  if(signal?.aborted)throw new Error('Abgebrochen');
  return createNaturalModel(parsed,{color,textures});
 }catch(e){textures.forEach(t=>t?.dispose());throw e;}
}
