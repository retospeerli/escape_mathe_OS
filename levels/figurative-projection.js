import * as T from '../vendor/three.module.min.js';
import {V,ghost,decor,glow,mesh,lightMat,label,hologramMaterial} from './hologram-visuals.js';
import {FIB_TILES,FIB_DURATION,arcPoint,fibonacciFrame,oddFrame,conePoints,spiralFamilies,coneFrame} from './figurative-maths.js';
const colorMat=(n,opacity=.68)=>new T.MeshBasicMaterial({color:n,transparent:true,opacity,depthWrite:false,toneMapped:false,side:T.DoubleSide});
const TILE=.94;
function dispose(root){const gs=new Set(),ms=new Set(),ts=new Set();root.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material]){ms.add(m);if(m.map)ts.add(m.map);}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose());root.removeFromParent();}
function tube(points,color,r=.015){return glow(decor(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),Math.max(8,points.length*3),r,6,false),lightMat(color,.96))));}
function wireSquare(size,color){return glow(decor(new T.LineLoop(new T.BufferGeometry().setFromPoints([V(0,0,.012),V(size,0,.012),V(size,size,.012),V(0,size,.012)]),new T.LineBasicMaterial({color,transparent:true,opacity:.95,toneMapped:false,depthWrite:false}))));}
// Die Figur hängt im Lichtkegel; die rein dekorativen 3D-Flächen sind
// weder greifbare Rätselobjekte noch Kollisionskörper.
export class FigurativeProjection {
 constructor(projector,kind){
  this.projector=projector;this.kind=kind;this.root=decor(new T.Group());this.root.name='Figurative Mathematik · '+kind;
  this.root.position.set(0,2.02,0);this.root.rotation.y=Math.PI;this.root.visible=false;projector.root.add(this.root);
  this.stage=decor(new T.Group());this.root.add(this.stage);
  this.fib=decor(new T.Group());this.odd=decor(new T.Group());this.cone=decor(new T.Group());this.stage.add(this.fib,this.odd,this.cone);
  this.fib.visible=this.odd.visible=this.cone.visible=false;
  if(kind==='fibonacci'){this.buildFib();this.buildCone();}else this.buildOdd();
 }
 buildFib(){
  this.squares=FIB_TILES.map(t=>{
   const root=decor(new T.Group());root.position.set(t.x,t.y,0);this.fib.add(root);
   const fill=glow(decor(mesh(new T.PlaneGeometry(t.s,t.s),colorMat(t.color,.48),t.s/2,t.s/2,0)));
   const edge=wireSquare(t.s,0xc7eef5);root.add(fill,edge);
   const txt=label(root,t.s*.62,t.s*.26,t.s/2,t.s*.53,.16,[String(t.s)],{dark:false});txt.mesh.material.depthWrite=false;
   // Exakter Viertelkreis: jede Bogenprobe aus dem berechneten Kreismittelpunkt.
   const pts=Array.from({length:81},(_,i)=>{const [x,y]=arcPoint(t,i/80);return V(x-t.x,y-t.y,.035);});
   const arc=glow(decor(new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0xfff8c7,transparent:true,opacity:1,depthWrite:false,toneMapped:false}))));root.add(arc);
   return {root,fill,arc,txt,t};
  });
 }
 buildOdd(){
  const geo=new T.BoxGeometry(TILE,TILE,.11),m=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.86,depthWrite:false,toneMapped:false});
  this.blocks=glow(decor(new T.InstancedMesh(geo,m,81)));this.blocks.frustumCulled=false;this.blocks.count=0;this.blocks.instanceMatrix.setUsage(T.DynamicDrawUsage);this.odd.add(this.blocks);
  this.dummy=new T.Object3D();this.odd.scale.setScalar(.144);this.odd.position.set(-1.45,.70,0);
 }
 buildCone(){
  const points=conePoints(),p3=points.map(p=>V(p.r3*Math.cos(p.a),p.y3,p.r3*Math.sin(p.a)));
  // Mehrschichtige schuppenartige Formen auf einem eiförmigen Zapfen.
  // Kein Foto: ein bewusst exakt indiziertes geometrisches Lehrmodell.
  const scaleGeo=new T.SphereGeometry(1,12,8),scaleMat=new T.MeshStandardMaterial({color:0x956b43,roughness:.57,metalness:.20,emissive:0x392b1b,emissiveIntensity:.28});
  const scales=decor(new T.InstancedMesh(scaleGeo,scaleMat,points.length)),d=new T.Object3D();
  points.forEach((p,i)=>{
   d.position.copy(p3[i]);d.quaternion.setFromUnitVectors(V(0,0,1),V(Math.cos(p.a),.15,Math.sin(p.a)).normalize());
   const s=.105+.055*Math.sin(Math.PI*p.t);d.scale.set(s,.18+s*.26,.065);d.updateMatrix();scales.setMatrixAt(i,d.matrix);scales.setColorAt(i,new T.Color().setHSL(.075+.025*Math.sin(i*.9),.46,.36+.10*Math.sin(i*2.3)));
  });scales.instanceMatrix.needsUpdate=true;scales.instanceColor.needsUpdate=true;this.cone.add(scales);
  const core=glow(decor(mesh(new T.SphereGeometry(1,32,20),hologramMaterial(0xa5784f))));core.scale.set(.62,1.18,.62);this.cone.add(core);this.core=core;
  this.family8=[];this.family13=[];
  for(const [step,list,color] of [[8,this.family8,0x57f6ff],[13,this.family13,0xffbb55]]){
   for(const family of spiralFamilies(step)){
    const coords=family.map(i=>{const p=points[i];return V((p.r3+.075)*Math.cos(p.a),p.y3,(p.r3+.075)*Math.sin(p.a));});
    const curve=tube(coords,color,.013);curve.visible=false;this.cone.add(curve);list.push(curve);
   }
  }
  this.cone.scale.setScalar(.93);
 }
 update(time,visible=true){
  this.root.visible=visible;
  if(!visible)return;
  if(this.kind==='fibonacci'){
   const isCone=time>=FIB_DURATION;this.fib.visible=!isCone;this.cone.visible=isCone;
   if(!isCone){
    const f=fibonacciFrame(time),b=f.bounds,w=b.maxX-b.minX,h=b.maxY-b.minY,scale=Math.min(2.95/w,2.12/h);
    this.fib.scale.setScalar(scale);this.fib.position.set(-(b.minX+b.maxX)*scale/2,-(b.minY+b.maxY)*scale/2,0);
    for(const item of this.squares){const i=item.t.i;item.root.visible=i<=f.idx;item.fill.material.opacity=i===f.idx?.48*Math.max(.035,f.fill):.48;item.arc.geometry.setDrawRange(0,i<f.idx?81:i===f.idx?Math.max(0,Math.floor(f.arc*80)+1):0);item.txt.mesh.visible=item.t.s*scale>.16;}
   }else{
    const f=coneFrame(time-FIB_DURATION);this.cone.rotation.y=.18+f.t*.31;this.core.material.uniforms.uTime.value=f.t;
    this.family8.forEach((m,i)=>m.visible=i<f.a);this.family13.forEach((m,i)=>m.visible=i<f.b);
   }
  }else{
   this.odd.visible=true;const f=oddFrame(time),cells=[...f.completed,...f.active];this.blocks.count=cells.length;const d=this.dummy;
   cells.forEach((b,i)=>{d.position.set(b.x+.5,-b.y-.5,0);d.scale.setScalar(1);d.updateMatrix();this.blocks.setMatrixAt(i,d.matrix);this.blocks.setColorAt(i,new T.Color(b.color));});this.blocks.instanceMatrix.needsUpdate=true;if(this.blocks.instanceColor)this.blocks.instanceColor.needsUpdate=true;
  }
 }
 dispose(){dispose(this.root);}
}
