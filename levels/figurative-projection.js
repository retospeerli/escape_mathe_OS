import * as T from '../vendor/three.module.min.js';
import {V,decor,glow,mesh,label} from './hologram-visuals.js';
import {FIB_TILES,FIB_DURATION,arcPoint,fibonacciFrame,oddFrame} from './figurative-maths.js';
import {naturalFrame,NATURAL_ASSETS} from './natural-spirals.js';
import {loadNaturalModel} from './local-glb.js';
const colorMat=(n,opacity=.68)=>new T.MeshBasicMaterial({color:n,transparent:true,opacity,depthWrite:false,toneMapped:false,side:T.DoubleSide});
const TILE=.94;
function dispose(root){const gs=new Set(),ms=new Set(),ts=new Set();root.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material]){ms.add(m);if(m.map)ts.add(m.map);}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose());root.removeFromParent();}
function wireSquare(size,color){return glow(decor(new T.LineLoop(new T.BufferGeometry().setFromPoints([V(0,0,.012),V(size,0,.012),V(size,size,.012),V(0,size,.012)]),new T.LineBasicMaterial({color,transparent:true,opacity:.95,toneMapped:false,depthWrite:false}))));}
// Die Figur hängt im Lichtkegel; die rein dekorativen 3D-Flächen sind
// weder greifbare Rätselobjekte noch Kollisionskörper.
export class FigurativeProjection {
 constructor(projector,kind){
  this.projector=projector;this.kind=kind;this.root=decor(new T.Group());this.root.name='Figurative Mathematik · '+kind;
  this.root.position.set(0,2.02,0);this.root.rotation.y=Math.PI;this.root.visible=false;projector.root.add(this.root);
  this.stage=decor(new T.Group());this.root.add(this.stage);
  this.fib=decor(new T.Group());this.odd=decor(new T.Group());this.nature=decor(new T.Group());this.stage.add(this.fib,this.odd,this.nature);
  this.fib.visible=this.odd.visible=this.nature.visible=false;
  if(kind==='fibonacci'){this.buildFib();this.buildNature();}else this.buildOdd();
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
 buildNature(){
  const status=typeof Image==='undefined'?'error':'loading';
  this.models={cone:{status,model:null},ammonite:{status,model:null}};
  this.controller=new AbortController();
  if(typeof Image==='undefined')return; // headless tests construct models from local bytes
  for(const kind of ['cone','ammonite']){
   const entry=this.models[kind];
   loadNaturalModel(NATURAL_ASSETS[kind],{signal:this.controller.signal,color:kind==='cone'?0x73e5ff:0xffd49a}).then(model=>{
    if(this.disposed){model.dispose();return;}
    entry.model=model;entry.status='ready';model.root.visible=false;this.nature.add(model.root);
   }).catch(err=>{if(!this.disposed){entry.status='error';console.warn('Hologramm '+kind+':',err.message);}});
  }
 }
 updateNature(frame){
  this.nature.visible=true;
  for(const [kind,entry] of Object.entries(this.models)){
   const model=entry.model;if(!model)continue;
   model.root.visible=kind===frame.kind;if(!model.root.visible)continue;
   model.update(frame.time);
   // Zapfen aus mehreren Blickrichtungen; die Ammonit-Schale in gut
   // erkennbarer Seitenansicht mit langsamem leichtem Drehen.
   if(kind==='cone')model.root.rotation.set(.50+.63*Math.sin(frame.time*.23),frame.time*.21,0);
   else model.root.rotation.set(.10*Math.sin(frame.time*.4),.42*Math.sin(frame.time*.58),.02);
  }
 }
 update(time,visible=true,review=null){
  this.root.visible=visible;
  if(!visible)return;
  if(this.kind==='fibonacci'){
   const isCone=time>=FIB_DURATION;this.fib.visible=!isCone;this.nature.visible=isCone;
   if(!isCone){
    const f=fibonacciFrame(time),b=f.bounds,w=b.maxX-b.minX,h=b.maxY-b.minY,scale=Math.min(2.95/w,2.12/h);
    this.fib.scale.setScalar(scale);this.fib.position.set(-(b.minX+b.maxX)*scale/2,-(b.minY+b.maxY)*scale/2,0);
    for(const item of this.squares){const i=item.t.i;item.root.visible=i<=f.idx;item.fill.material.opacity=i===f.idx?.48*Math.max(.035,f.fill):.48;item.arc.geometry.setDrawRange(0,i<f.idx?81:i===f.idx?Math.max(0,Math.floor(f.arc*80)+1):0);item.txt.mesh.visible=item.t.s*scale>.16;}
   }else{
    this.updateNature(review||naturalFrame(time-FIB_DURATION));
   }
  }else{
   this.odd.visible=true;const f=oddFrame(time),cells=[...f.completed,...f.active];this.blocks.count=cells.length;const d=this.dummy;
   cells.forEach((b,i)=>{d.position.set(b.x+.5,-b.y-.5,0);d.scale.setScalar(1);d.updateMatrix();this.blocks.setMatrixAt(i,d.matrix);this.blocks.setColorAt(i,new T.Color(b.color));});this.blocks.instanceMatrix.needsUpdate=true;if(this.blocks.instanceColor)this.blocks.instanceColor.needsUpdate=true;
  }
 }
 dispose(){this.disposed=true;this.controller?.abort();if(this.models)for(const entry of Object.values(this.models))entry.model?.dispose();dispose(this.root);}
}
