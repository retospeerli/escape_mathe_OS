import * as T from '../vendor/three.module.min.js';
import {V,decor,glow,mesh,label} from './hologram-visuals.js';
import {FIB_TILES,FIB_DURATION,arcPoint,fibonacciFrame,fallFrame,ODD_SUM,ODD_TERMS,NUMBER_COLORS} from './figurative-maths.js';
import {naturalFrame,NATURAL_ASSETS} from './natural-spirals.js';
import {loadNaturalModel,makeConeSpirals} from './local-glb.js';
import {AMMONITE_DEFAULTS,createAmmoniteOverlay} from './ammonite-projection.js';
const colorMat=(n,opacity=.68)=>new T.MeshBasicMaterial({color:n,transparent:true,opacity,depthWrite:false,toneMapped:false,side:T.DoubleSide});
// Modellstrecke im Projektor: proportional zu s(t), bewusst räumlich
// verkleinert. Die Zeit wird synchron zur Glastafel stark gedehnt.
const FALL_TOP=1.23,FALL_HEIGHT=2.46,FALL_SCALE=FALL_HEIGHT/ODD_SUM;
const FALL_X=-.57,BALL_X=-.94;
const fallY=u=>FALL_TOP-u*FALL_SCALE;
const fmt=(n,d)=>n.toFixed(d).replace('.',',');
function fallLine(points,color,opacity=.85){
 return glow(decor(new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false,toneMapped:false}))));
}
function dispose(root){const gs=new Set(),ms=new Set(),ts=new Set();root.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material]){ms.add(m);if(m.map)ts.add(m.map);}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose());root.removeFromParent();}
function wireSquare(size,color){return glow(decor(new T.LineLoop(new T.BufferGeometry().setFromPoints([V(0,0,.012),V(size,0,.012),V(size,size,.012),V(0,size,.012)]),new T.LineBasicMaterial({color,transparent:true,opacity:.95,toneMapped:false,depthWrite:false}))));}
// Die Figur hängt im Lichtkegel; die rein dekorativen 3D-Flächen sind
// weder greifbare Rätselobjekte noch Kollisionskörper.
export class FigurativeProjection {
 constructor(projector,kind){
  this.projector=projector;this.kind=kind;this.root=decor(new T.Group());this.root.name='Figurative Mathematik · '+kind;
  this.root.position.set(0,projector.projectionY,0);this.root.scale.setScalar(Math.min(1.72,projector.fitHeight/2.65));this.root.rotation.y=Math.PI;this.root.visible=false;projector.root.add(this.root);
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
  const group=this.odd;group.name='Freier Fall · vertikale Fallstrecken';
  // Lichtachse für den Fallkörper und griffige Start-/Endmarken der
  // Strecken. Rein optisch, kein Hindernis und keine neue Interaktion.
  const rail=fallLine([V(BALL_X,FALL_TOP,0),V(BALL_X,fallY(ODD_SUM),0)],0x65b8d2,.33);
  group.add(rail);
  const track=fallLine([V(FALL_X,FALL_TOP,0),V(FALL_X,fallY(ODD_SUM),0)],0x73c8dd,.22);
  group.add(track);
  const start=fallLine([V(FALL_X-.12,FALL_TOP,.025),V(FALL_X+.12,FALL_TOP,.025)],0xe1faff);
  group.add(start);
  // Kugel und zarter Leuchtring. Die Kugel befindet sich exakt auf
  // derselben Höhe wie die Spitze der bisher hinzugefügten Strecke.
  const ball=this.fallBall=decor(new T.Group());ball.name='Fallkörper';ball.position.set(BALL_X,FALL_TOP,0);
  const shell=decor(mesh(new T.SphereGeometry(.075,24,16),new T.MeshPhysicalMaterial({color:0xb4dfeb,metalness:.68,roughness:.20,envMap:this.projector.env,envMapIntensity:1.1,emissive:0x0b4254,emissiveIntensity:.8})));
  const halo=glow(decor(mesh(new T.SphereGeometry(.092,18,12),colorMat(0x72dfff,.18))));
  ball.add(shell,halo);group.add(ball);
  // Jeder farbige Abschnitt ist eine Strecke mit der Länge 2n−1.
  // Die Endmarken und Führungsstriche sind fest in absoluten
  // Koordinaten. Die Beschriftungen stehen mit Mindestabstand, damit
  // auch die sehr kurzen ersten Fallstrecken lesbar bleiben.
  let previousLabel=FALL_TOP+.30;
  this.fallSegments=ODD_TERMS.map((term,i)=>{
   const from=i*i,to=(i+1)**2,mid=(from+to)/2,color=NUMBER_COLORS[i];
   const bar=glow(decor(mesh(new T.CylinderGeometry(.047,.047,1,16),colorMat(color,.93))));
   bar.position.set(FALL_X,fallY(from),0);bar.visible=false;group.add(bar);
   const tick=fallLine([V(FALL_X-.13,fallY(to),.02),V(FALL_X+.13,fallY(to),.02)],color);tick.visible=false;group.add(tick);
   const y=Math.min(fallY(mid),previousLabel-.20);previousLabel=y;
   const leader=fallLine([V(FALL_X+.052,fallY(mid),.045),V(-.31,fallY(mid),.045),V(-.095,y,.045)],color,.66);
   leader.visible=false;group.add(leader);
   const tag=label(group,.28,.18,.065,y,.055,['+'+term],{dark:false});
   tag.mesh.material.color.setHex(color);tag.mesh.visible=false;
   return {bar,tick,leader,tag,from,to,term};
  });
  // Zwei kompakte Projektionsfelder statt einer zusätzlichen Tafel.
  this.fallStatic=label(group,1.33,.65,.92,.94,.06,['Δt = 0,10 s','s = ½ · g · t²','1 Einheit = 4,905 cm'],{dark:true});
  this.fallReadout=label(group,1.33,.67,.92,.18,.06,['t = 0,00 s','s = 0,00 m','Vollständig: 0² = 0'],{dark:true});
  this.fallScaleLabel=label(group,1.33,.35,.92,-.55,.06,['ZEITLUPE','Fallstrecke verkleinert'],{dark:false});
  this.fallResult=label(group,1.33,.36,.92,-1.04,.06,['1 + 3 + … + 17','9² = 81'],{dark:true});
  this.fallResult.mesh.visible=false;
  this.fallReadoutKey='';
 }
 updateFall(time){
  const f=fallFrame(time);this.lastFallFrame=f;this.odd.visible=true;
  this.fallBall.position.y=fallY(f.units);
  f.intervals.forEach((data,i)=>{
   const s=this.fallSegments[i],length=data.filled*FALL_SCALE;
   s.bar.visible=length>1e-6;s.bar.scale.y=Math.max(1e-6,length);
   s.bar.position.y=fallY(data.from)-length/2;
   s.tick.visible=data.complete;s.tag.mesh.visible=data.filled>0;
   s.leader.visible=data.filled>=data.term*.5;
  });
  const complete=f.intervals.filter(i=>i.complete).length;
  const lines=['t = '+fmt(f.seconds,2)+' s','s = '+fmt(f.distance,2)+' m','Vollständig: '+complete+'² = '+complete**2];
  const key=lines.join('|');if(key!==this.fallReadoutKey){this.fallReadoutKey=key;this.fallReadout.set(lines);}
  this.fallResult.mesh.visible=f.finished;
 }
 buildNature(){
  const status=typeof Image==='undefined'?'error':'loading';
  this.models={cone:{status,model:null},ammonite:{status,model:null}};
  this.ammoniteSettings={...AMMONITE_DEFAULTS};
  this.controller=new AbortController();
  if(typeof Image==='undefined')return; // headless tests construct models from local bytes
  for(const kind of ['cone','ammonite']){
   const entry=this.models[kind];
   loadNaturalModel(NATURAL_ASSETS[kind],{signal:this.controller.signal,color:kind==='cone'?0x73e5ff:0xffd49a}).then(model=>{
    if(this.disposed){model.dispose();return;}
    entry.model=model;if(kind==='cone')entry.spirals=makeConeSpirals(model);else {entry.overlay=createAmmoniteOverlay(model);entry.overlay.set(this.ammoniteSettings);}entry.status='ready';model.root.visible=false;this.nature.add(model.root);
   }).catch(err=>{if(!this.disposed){entry.status='error';console.warn('Hologramm '+kind+':',err.message);}});
  }
 }
 setAmmonite(next){Object.assign(this.ammoniteSettings,next);this.models.ammonite.overlay?.set(this.ammoniteSettings);}
 updateNature(frame){
  this.nature.visible=true;
  for(const [kind,entry] of Object.entries(this.models)){
   const model=entry.model;if(!model)continue;
   model.root.visible=kind===frame.kind;if(!model.root.visible)continue;
   model.update(frame.time);
   // Zapfen aus mehreren Blickrichtungen; die Ammonit-Schale in gut
   // erkennbarer Seitenansicht mit langsamem leichtem Drehen.
   if(kind==='cone'){model.root.rotation.set(.50+.63*Math.sin(frame.time*.23),frame.time*.21,0);entry.spirals?.setMode(frame.family,frame.count);}
   else {model.root.rotation.set(.06*Math.sin(frame.time*.4),.20*Math.sin(frame.time*.58),0);entry.overlay?.reveal(frame.review?1:Math.max(0,Math.min(1,(frame.time-23.5)/3.8)));}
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
   this.updateFall(time);
  }
 }
 dispose(){this.disposed=true;this.controller?.abort();if(this.models)for(const entry of Object.values(this.models)){entry.spirals?.dispose();entry.overlay?.dispose();entry.model?.dispose();}dispose(this.root);}
}
