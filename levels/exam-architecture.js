// Originale Laborarchitektur: geschlossene oktogonale Halle, gebatchte
// Fertigungsteile, keine Landschaft und keine Display-Kästen.
import * as T from '../vendor/three.module.min.js';
import {pbr,singlePassGlass} from '../core/visual-quality.js';
import {drawMathText} from '../core/fraction-typography.js';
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
 return {titanium,ceramic,deck,chrome,copper,rubber,cyan:emit(0x35e4ed,1.7),white:emit(0xe5f7ff,1.6),amber:emit(0xf5ad42,.9),glass:singlePassGlass(0xaadfff)};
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
 const outer=[[-6.96,0],[-6.96,4.73],[-5.45,6.30],[5.45,6.30],[6.96,4.73],[6.96,0],[5.93,-.2],[-5.93,-.2]];
 const inner=[[-6.65,.18],[-6.65,4.55],[-5.28,5.98],[5.28,5.98],[6.65,4.55],[6.65,.18],[5.76,0],[-5.76,0]];
 const rib=(z)=>{
  const sh=shapeOf(outer);const hole=new T.Path();[...inner].reverse().forEach(([x,y],i)=>i?hole.lineTo(x,y):hole.moveTo(x,y));hole.closePath();sh.holes.push(hole);
  batch.add(new T.ExtrudeGeometry(sh,{depth:.24,steps:1,bevelEnabled:true,bevelThickness:.04,bevelSize:.04,bevelSegments:1}),M.titanium,0,0,z,0,0,0,true);
 };
 batch.add(plane(13.6,52,7,26),M.deck,0,0,0,-Math.PI/2,0,0,true);
 batch.add(plane(10.65,52,5,26),M.ceramic,0,6.12,0,Math.PI/2,0,0,true);
 // Closed side envelope. The upper bevels continue uninterrupted to ceiling.
 for(const side of [-1,1]){
  batch.add(plane(52,4.62,26,3),M.ceramic,side*6.86,2.32,0,0,-side*Math.PI/2,0,true);
  const a=V(side*6.86,4.62,0),b=V(side*5.33,6.12,0),d=b.clone().sub(a);
  // plane spanned by depth and chamfer
  const gx=new T.BufferGeometry();const ps=[a.x,a.y,-26,a.x,a.y,26,b.x,b.y,26,a.x,a.y,-26,b.x,b.y,26,b.x,b.y,-26];
  if(side<0){for(let i=0;i<ps.length;i+=9){for(let j=0;j<3;j++){const t=ps[i+3+j];ps[i+3+j]=ps[i+6+j];ps[i+6+j]=t;}}}
  gx.setAttribute('position',new T.Float32BufferAttribute(ps,3));gx.setAttribute('uv',new T.Float32BufferAttribute([0,0,26,0,26,2,0,0,26,2,0,2],2));gx.computeVertexNormals();batch.add(gx,M.titanium,0,0,0,0,0,0,true);
  // Recessed individual warm ceramic cassettes, gasket, floor plinth and service conduits.
  for(let z=-24;z<=24;z+=4){
   batch.add(bezel(3.63,3.46,.06,.18),M.titanium,side*6.72,2.25,z,0,-side*Math.PI/2,0);
   batch.add(bezel(3.38,3.22,.055,.16),M.ceramic,side*6.61,2.25,z,0,-side*Math.PI/2,0);
   batch.add(bezel(3.35,.18,.03,.045),M.rubber,side*6.47,.48,z,0,-side*Math.PI/2,0);
   // Slim illuminated seam, not a display.
   batch.add(plane(2.92,.042),M.cyan,side*6.49,3.82,z,0,-side*Math.PI/2,0);
  }
  batch.pipe(M.copper,[[side*6.38,4.36,-25],[side*6.38,4.36,0],[side*6.38,4.36,25]],.075);
  batch.pipe(M.chrome,[[side*6.38,4.11,-25],[side*6.38,4.11,0],[side*6.38,4.11,25]],.044);
  batch.add(plane(.68,51),M.rubber,side*2.5,.013,0,-Math.PI/2);
  for(const dx of [-.34,.34])batch.beam(M.chrome,[side*2.5+dx,.038,-25.5],[side*2.5+dx,.038,25.5],.019,8);
  batch.add(plane(.12,51),M.cyan,side*2.94,.023,0,-Math.PI/2);
  batch.add(plane(.055,51),M.amber,side*3.19,.025,0,-Math.PI/2);
 }
 for(let z=-24;z<=24;z+=4)rib(z);
 // Terminated service tunnel, no opening to exterior. Back entry wall is closed.
 batch.add(plane(13.8,6.25,7,3),M.titanium,0,3.1,25.9,0,Math.PI,0,true);
 batch.add(plane(13.8,6.25,7,3),M.titanium,0,3.1,-25.9,0,0,0,true);
 // Glowing recessed ceiling rails and dark grating roof strips.
 for(const x of [-3.55,3.55]){
  batch.add(plane(.48,49),M.rubber,x,5.92,0,Math.PI/2);
  batch.add(plane(.16,49),M.white,x,5.89,0,Math.PI/2);
 }
 const bolts=[],grating=[],clamps=[],louvers=[],elbows=[],markers=[];
 for(let z=-24;z<=24;z+=4){
  for(const side of [-1,1]){
   for(const dx of [-1.49,1.49])for(const y of [.78,3.7])bolts.push([side*6.46,y,z+dx,1,1,1,0,0,Math.PI/2]);
   clamps.push([side*6.38,4.36,z,1,1,1,0,0,0],[side*6.38,4.11,z,1,1,1,0,0,0]);
   elbows.push([side*6.20,4.12,z+.23,1,1,1,0,Math.PI/2,side*Math.PI/2]);
   for(let j=0;j<12;j++)louvers.push([side*4.9,5.92,z-1.58+j*.28,1,1,1,0,0,0]);
   for(let j=0;j<8;j++)markers.push([side*(3.22+j*.22),.028,z+1.52,1,1,1,-Math.PI/2,0,side*.55]);
  }
 }
 for(let z=-25;z<25;z+=.24)for(const x of [-2.5,2.5])grating.push([x,.031,z,1,1,1,0,0,0]);
 instanced(scene,new T.CylinderGeometry(.053,.057,.028,6),M.chrome,bolts);
 instanced(scene,new T.TorusGeometry(.083,.018,6,14),M.chrome,clamps.map(a=>[...a.slice(0,6),0,0,0]));
 instanced(scene,new T.TorusGeometry(.17,.035,6,10,Math.PI/2),M.copper,elbows);
 instanced(scene,new T.CylinderGeometry(.025,.025,.64,6).rotateZ(Math.PI/2),M.chrome,grating);
 instanced(scene,new T.CylinderGeometry(.041,.041,.65,8).rotateZ(Math.PI/2),M.titanium,louvers);
 instanced(scene,new T.PlaneGeometry(.15,.38),M.amber,markers);
}
export function bench(b,M,w=4.25){
 // Bevelled ceramic work surface with cylindrical pedestal legs and curved frame.
 b.add(bezel(w,1.18,.085,.23).rotateX(-Math.PI/2),M.titanium,0,1.0,0);
 b.add(bezel(w-.12,1.06,.055,.19).rotateX(-Math.PI/2),M.ceramic,0,1.10,0);
 for(const x of [-w*.36,w*.36]){b.cylinder(M.titanium,.17,.87,x,.55,-.17,.27,0,0,24,true);b.cylinder(M.chrome,.33,.07,x,.055,-.17);b.torus(M.chrome,.18,.023,x,.87,-.17,Math.PI/2);}
 b.pipe(M.chrome,[[-w*.41,.31,-.45],[-w*.37,.27,-.5],[0,.27,-.5],[w*.37,.27,-.5],[w*.41,.31,-.45]],.042);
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
