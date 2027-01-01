// Originale Laborarchitektur: geschlossene oktogonale Halle, gebatchte
// Fertigungsteile, keine Landschaft und keine Display-Kästen.
import * as T from '../vendor/three.module.min.js';
import {pbr,singlePassGlass} from '../core/visual-quality.js';
import {drawMathText} from '../core/fraction-typography.js';
import {schoolMaterial,panoramaBackdrop} from '../core/schoolroom-materials.js';
import {profile,trim,steelBench,aluminiumHandle} from '../core/classroom-details.js';
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const Y=V(0,1,0),TAU=Math.PI*2;
export const lock=o=>{o.updateMatrix();o.matrixAutoUpdate=false;return o;};
export const emit=(color,intensity=1.3)=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:intensity,metalness:.18,roughness:.3});
export function materialSet(){
 const titanium=pbr(0x445865,'metal',1024);titanium.metalness=.88;titanium.roughness=.24;
 // The map itself already stores .20–.32 roughness; keep the physical
 // multiplier at 1 so the effective roughness is not accidentally .06.
 titanium.roughness=1;
 const ceramic=pbr(0xb8bdb9,'wall',1024);ceramic.metalness=.05;ceramic.roughness=.98;
 const deck=pbr(0x637078,'deck',1024),chrome=pbr(0xb4c6d0,'metal',512),copper=pbr(0xb87848,'metal',512),rubber=pbr(0x26343d,'wall',512);
 chrome.metalness=.92;copper.metalness=.88;rubber.metalness=.05;rubber.roughness=1;
 for(const m of [titanium,ceramic,deck,rubber]){
  // World-space contact attenuation supplements the baked cavity AO maps.
  m.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 vExamContact;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   vec4 examP=vec4(transformed,1.);
   #ifdef USE_INSTANCING
   examP=instanceMatrix*examP;
   #endif
   vExamContact=(modelMatrix*examP).xyz;`);
   s.fragmentShader='varying vec3 vExamContact;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float baseAO=smoothstep(0.,.47,vExamContact.y);
    float cornerAO=smoothstep(0.,.48,6.8-abs(vExamContact.x));
    diffuseColor.rgb*=mix(.69,1.,baseAO)*mix(.76,1.,cornerAO);`);
  };m.customProgramCacheKey=()=> 'exam-contact-v1';
 }
 return {titanium,ceramic,deck,chrome,copper,rubber,cyan:emit(0x35e4ed,1.7),white:emit(0xfff0d9,.8),amber:emit(0xf5ad42,.9),glass:new T.MeshPhysicalMaterial({color:0xffffff,transmission:0,transparent:true,opacity:.22,roughness:.06,metalness:.1,clearcoat:.95,clearcoatRoughness:.05,depthWrite:false,forceSinglePass:true}),schoolFloor:schoolMaterial('floor',1024,[5,17]),schoolWall:schoolMaterial('wall',1024,[8,2]),schoolCeiling:schoolMaterial('ceiling',512,[10,42]),schoolTop:schoolMaterial('work'),schoolSteel:schoolMaterial('steel'),schoolWood:schoolMaterial('beech'),schoolEdge:schoolMaterial('dark')};
}
// Matching BufferGeometryUtils.mergeGeometries semantics for the installed
// offline vendor, normal/UV/position attributes only, one material per batch.
export function mergeGeometries(list){
 const clone=list.map(g=>g.index?g.toNonIndexed():g);const result=new T.BufferGeometry();
 for(const k of ['position','normal','uv']){
  const attrs=clone.map(g=>g.attributes[k]);if(attrs.some(a=>!a))continue;
  const data=new Float32Array(attrs.reduce((n,a)=>n+a.array.length,0));let at=0;
  for(const a of attrs){data.set(a.array,at);at+=a.array.length;}result.setAttribute(k,new T.BufferAttribute(data,attrs[0].itemSize));
 }
 for(let i=0;i<clone.length;i++)if(clone[i]!==list[i])clone[i].dispose();
 result.computeBoundingBox();result.computeBoundingSphere();return result;
}
export class Batch{
 constructor(parent,map=new Map(),base=null){this.parent=parent;this.map=map;this.base=base;this.dummy=new T.Object3D();}
 scope(matrix){return new Batch(this.parent,this.map,matrix);}
 add(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0,shadow=false){
  const o=this.dummy;o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.scale.set(1,1,1);o.updateMatrix();g.applyMatrix4(o.matrix);if(this.base)g.applyMatrix4(this.base);
  const k=m.uuid+':'+shadow;if(!this.map.has(k))this.map.set(k,{m,shadow,geos:[]});this.map.get(k).geos.push(g);return this;
 }
 cylinder(m,r,h,x,y,z,rBottom=r,rx=0,rz=0,segments=24,shadow=false){return this.add(new T.CylinderGeometry(r,rBottom,h,segments),m,x,y,z,rx,0,rz,shadow);}
 torus(m,r,t,x,y,z,rx=0,ry=0,rz=0){return this.add(new T.TorusGeometry(r,t,8,36),m,x,y,z,rx,ry,rz);}
 beam(m,a,b,r=.04,segments=12){const v=V(...b).sub(V(...a)),o=this.dummy;const g=new T.CylinderGeometry(r,r,v.length(),segments);o.position.copy(V(...a).addScaledVector(v,.5));o.quaternion.setFromUnitVectors(Y,v.normalize());o.scale.set(1,1,1);o.updateMatrix();g.applyMatrix4(o.matrix);return this.add(g,m);}
 pipe(m,pts,r=.075){const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),Math.max(16,pts.length*10),r,10,false);return this.add(g,m);}
 finish(){
  const meshes=[];for(const {m,shadow,geos} of this.map.values()){const g=mergeGeometries(geos);for(const x of geos)x.dispose();const o=new T.Mesh(g,m);o.castShadow=shadow;o.receiveShadow=true;lock(o);this.parent.add(o);meshes.push(o);}this.map.clear();return meshes;
 }
}
export function part(parent,g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0,dynamic=false,shadow=false){
 const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=shadow;o.receiveShadow=!m.transparent;if(!dynamic)lock(o);parent.add(o);return o;
}
export function instanced(parent,g,m,poses,shadow=false){
 const o=new T.InstancedMesh(g,m,poses.length),d=new T.Object3D();poses.forEach(([x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0],i)=>{d.position.set(x,y,z);d.scale.set(sx,sy,sz);d.rotation.set(rx,ry,rz);d.updateMatrix();o.setMatrixAt(i,d.matrix);});o.instanceMatrix.needsUpdate=true;o.castShadow=shadow;o.receiveShadow=true;lock(o);o.computeBoundingSphere();parent.add(o);return o;
}
function shapeOf(points){const s=new T.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();return s;}
export function roundedRect(w,h,r=.12){const s=new T.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;}
export function bezel(w,h,d=.085,r=.12){return new T.ExtrudeGeometry(roundedRect(w,h,r),{depth:d,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.035,bevelThickness:.025,curveSegments:4});}
function plane(w,h,repeatX=1,repeatY=1){const g=new T.PlaneGeometry(w,h);const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*repeatX,u.getY(i)*repeatY);return g;}
export function makeHall(scene,M,batch){
 // Preserve the examination's original 13.6 x 52 m playable envelope
 // and station positions. All architecture is outside gameplay colliders.
 const box=(m,w,h,d,x,y,z,ry=0)=>batch.add(new T.BoxGeometry(w,h,d),m,x,y,z,0,ry,0);
 batch.add(plane(13.6,52),M.schoolFloor,0,0,0,-Math.PI/2,0,0,true);
 batch.add(plane(13.6,52),M.schoolCeiling,0,6.12,0,Math.PI/2,0,0,true);
 for(const side of [-1,1]){
  if(side===1)batch.add(plane(52,6.12),M.schoolWall,side*6.86,3.06,0,0,-side*Math.PI/2,0,true);
  box(M.schoolEdge,.10,.18,52,side*6.78,.09,0);
  box(M.schoolWood,.06,.14,50,side*6.78,3.1,0);
 }
 for(const side of [-1,1])batch.add(plane(13.8,6.12),M.schoolWall,0,3.06,side*25.9,0,side===1?Math.PI:0,0,true);
 // One continuous genuine opening and unaltered photo at an 8 m offset.
 const x=-6.86,y=4.32,w=46,h=2.30,steel=M.schoolSteel,white=new T.MeshStandardMaterial({color:0xd9dbd8,roughness:.73}),fins=[];
 const low=y-h/2,high=y+h/2;
 for(const [hh,yy] of [[low,low/2],[6.12-high,(6.12+high)/2]])batch.add(plane(52,hh),M.schoolWall,x,yy,0,0,Math.PI/2,0,true);
 for(const sign of [-1,1])batch.add(plane((52-w)/2,h),M.schoolWall,x,y,sign*(w/2+(52-w)/4),0,Math.PI/2,0,true);
 scene.add(panoramaBackdrop(x,52));batch.add(new T.PlaneGeometry(w-.08,h-.08),M.glass,x+.033,y,0,0,Math.PI/2);
 for(const yy of [low,high]){trim(batch,M.schoolEdge,w+.12,.12,.14,x+.025,yy,0,0,Math.PI/2);trim(batch,steel,w+.10,.076,.12,x+.08,yy,0,0,Math.PI/2);}
 const bays=20,bay=w/bays;
 for(let i=0;i<=bays;i++){const z=-w/2+i*bay;trim(batch,M.schoolEdge,.115,h+.10,.13,x+.025,y,z,0,Math.PI/2);trim(batch,steel,.078,h+.08,.12,x+.079,y,z,0,Math.PI/2);}
 for(let i=0;i<bays;i++){
  const z=-w/2+(i+.5)*bay;
  for(const yy of [low+.072,high-.072])trim(batch,steel,bay-.10,.032,.035,x+.11,yy,z,0,Math.PI/2);
  for(const side of [-1,1])trim(batch,steel,.033,h-.16,.035,x+.11,y,z+side*(bay/2-.06),0,Math.PI/2);
  const mat=new T.Matrix4().makeRotationY(Math.PI/2);mat.setPosition(x+.13,y-.25,z+bay/2-.12);aluminiumHandle(batch.scope(mat),M,0,0,0,Math.PI/2);
  for(let k=0;k<12;k++)fins.push([x+.12,.65,z+(k-5.5)*.10,1,1,1,0,Math.PI/2,0]);
  for(const yy of [.30,.98])trim(batch,white,1.3,.08,.18,x+.12,yy,z,0,Math.PI/2);
 }
 trim(batch,M.schoolWood,w+.16,.35,.052,x+.10,low-.03,0,Math.PI/2,0,Math.PI/2);
 instanced(scene,profile(.068,.62,.18,.024),white,fins);
 for(let z=-22;z<=22;z+=5.8)for(const x of [-3.4,3.4]){
  trim(batch,M.schoolSteel,3.05,.51,.06,x,6.07,z,Math.PI/2);trim(batch,M.white,2.91,.43,.025,x,6.025,z,Math.PI/2);
 }
 // Projection wall in the entry area. The opposite main door remains the
 // fifth examination apparatus with its existing bolts and solution.
 const chalk=new T.MeshStandardMaterial({color:0x384f43,roughness:.91}),paper=new T.MeshBasicMaterial({color:0xf1eee1,toneMapped:false});
 for(const x of [-4.38,4.38]){box(M.schoolWood,3.0,2.3,.06,x,3.4,25.79);batch.add(new T.PlaneGeometry(2.88,2.18),chalk,x,3.4,25.74,0,Math.PI);}
 box(M.chrome,5.5,3.08,.07,0,3.4,25.79);batch.add(new T.PlaneGeometry(5.35,2.94),paper,0,3.4,25.74,0,Math.PI);
 box(M.schoolEdge,.06,1.24,.06,0,5.43,22.7);box(M.schoolWood,.57,.22,.42,0,4.75,22.7);batch.cylinder(M.chrome,.067,.039,0,4.75,22.93,.067,Math.PI/2);
}
export function bench(b,M,w=4.25){
 steelBench(b,{...M,edge:M.schoolEdge,work:M.schoolTop,steel:M.schoolSteel},w,2.73,1.14,-.775);
}
export function tags(parent,items){
 // One atlas and one draw call for all holographic labels at a station.
 const c=document.createElement('canvas');c.width=2048;c.height=512;const ctx=c.getContext('2d'),n=items.length,cell=c.width/n,geos=[];
 for(let i=0;i<n;i++){const it=items[i],x=i*cell;
  ctx.clearRect(x,0,cell,512);ctx.fillStyle='rgba(5,21,31,.67)';ctx.fillRect(x+12,25,cell-24,462);ctx.fillStyle='#7ef7f7';ctx.fillRect(x+12,25,cell-24,7);ctx.font='600 52px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(it.label,x+cell/2,110,cell-26);
  ctx.fillStyle='#edffff';ctx.font='600 112px system-ui';drawMathText(ctx,it.value,x+cell/2,315,{size:112,maxWidth:cell-44,maxHeight:262,align:'center'});
  const g=new T.PlaneGeometry(it.w??.79,it.h??.46);const uv=g.attributes.uv;for(let j=0;j<uv.count;j++)uv.setX(j,(i+uv.getX(j))/n);g.translate(it.x,it.y,it.z);geos.push(g);
 }
 const g=mergeGeometries(geos);geos.forEach(g=>g.dispose());const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const m=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false,side:T.FrontSide});const o=part(parent,g,m);o.raycast=()=>{};return o;
}
export function wheel(parent,M,x,y,z,action){
 const b=new Batch(parent),gs=[];
 gs.push(new T.TorusGeometry(.19,.03,8,32));
 for(let i=0;i<3;i++){const a=TAU*i/3;const p=new T.CylinderGeometry(.022,.022,.30,8).rotateZ(Math.PI/2+a).translate(Math.cos(a)*.06,Math.sin(a)*.06,0);gs.push(p);}
 gs.push(new T.CylinderGeometry(.063,.063,.10,16).rotateX(Math.PI/2));const g=mergeGeometries(gs);gs.forEach(g=>g.dispose());
 const o=part(parent,g,M,x,y,z,0,0,0,true);o.userData.action=action;
 const hit=part(parent,new T.CylinderGeometry(.23,.23,.13,16).rotateX(Math.PI/2),new T.MeshBasicMaterial({visible:false}),x,y,z);hit.userData.action=action;return {o,hit};
}
