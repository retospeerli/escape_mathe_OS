import test from 'node:test';
import assert from 'node:assert/strict';
import {LabEngine,THREE as T} from '../core/lab-engine.js';
import {V} from '../levels/hologram-visuals.js';
import {HolographicGlassBoard,HologramProjector,TUTORIAL_LAYOUT,hologramLayout,installGeometryHolograms} from '../levels/geometry-holograms.js';
import {freshFactory} from '../core/run-variation.js';
const canvasMock=()=>{const canvas={},gradient={addColorStop(){}};const context=new Proxy({canvas,createLinearGradient(){return gradient;},createRadialGradient(){return gradient;}},{get:(o,k)=>k in o?o[k]:()=>{}});canvas.getContext=()=>context;return canvas;};
globalThis.document={createElement:canvasMock};
function makeEngine(){
 const e=Object.create(LabEngine.prototype);e.scene=new T.Scene();e.levelRoot=new T.Group();e.scene.add(e.levelRoot);e.objects=new Map();e.solids=new Set();e.falling=new Map();e.rotations=new Map();e.furniture=[];e.furnitureParts=[];e.rideTargets=new Map();
 e.roomHalf=14;e.interactionReach=2.4;e.ray=new T.Raycaster();e.pointer=new T.Vector2();e.camera=new T.PerspectiveCamera(62,1,.06,70);e.camera.rotation.order='YXZ';e.camera.position.set(0,1.7,4.35);e.mainTable=new T.Group();e.mainTable.visible=false;e.mainTableHalf={x:1.9,z:.85};e.audio={play(){},unlock(){}};e.selectionBox={visible:false,box:new T.Box3()};e.state='playing';e.keys=new Set();e.yaw=0;e.pitch=0;return e;
}
function look(e,eye,target){e.camera.position.copy(eye);e.camera.lookAt(target);e.camera.updateMatrixWorld(true);}
function withInput(e,run){
 const priorDocument=globalThis.document,priorWindow=globalThis.window,events={};
 e.canvas={addEventListener(type,fn){events[type]=fn;}};
 globalThis.document={...priorDocument,pointerLockElement:e.canvas,addEventListener(){}};
 globalThis.window={addEventListener(){}};e.bindInput();
 try{return run(button=>events.mousedown({button,preventDefault(){}}));}finally{globalThis.document=priorDocument;globalThis.window=priorWindow;}
}
import {buildTutorial} from '../levels/tutorial-room.js';
import {CAMPAIGNS} from '../config.js';
import {FigurativeBoardLesson} from '../levels/figurative-board.js';
import {readFileSync} from 'node:fs';
import {NATURAL_ASSETS} from '../levels/natural-spirals.js';
import {parseLocalGLB,createNaturalModel} from '../levels/local-glb.js';
import {createAmmoniteOverlay,AMMONITE_DEFAULTS} from '../levels/ammonite-projection.js';
import {FIBONACCI,FIB_TILES,FIB_DURATION,SPIRAL_TOTAL,arcPoint,fibonacciFrame,oddCells,oddFrame,ODD_STEP,FALL_GRAVITY,FALL_DT,FALL_UNIT,FALL_TOTAL,fallFrame,ODD_DURATION,ODD_TERMS,ODD_SUM,spiralFamilies,CONE_COUNT,GOLDEN_ANGLE,coneFrame,lessonFor} from '../levels/figurative-maths.js';

test('Fibonacci: elf Quadrate füllen ein Rechteck exakt und alle Viertelkreise schliessen tangential aneinander an',()=>{
 assert.deepEqual(FIBONACCI,[1,1,2,3,5,8,13,21,34,55,89]);
 for(const [i,t] of FIB_TILES.entries()){
  assert.equal(t.s,FIBONACCI[i]);assert.ok(Math.abs(t.a-t.b-Math.PI/2)<1e-12);
  const b=t.bounds;
  assert.equal((b.maxX-b.minX)*(b.maxY-b.minY),FIBONACCI.slice(0,i+1).reduce((s,n)=>s+n*n,0));
  for(const p of FIB_TILES.slice(0,i))assert.ok(Math.min(t.x+t.s,p.x+p.s)<=Math.max(t.x,p.x)||Math.min(t.y+t.s,p.y+p.s)<=Math.max(t.y,p.y));
  for(const j of [0,.25,.5,.75,1]){
   const [x,y]=arcPoint(t,j);assert.ok(Math.abs(Math.hypot(x-t.cx,y-t.cy)-t.s)<1e-9);
   assert.ok(x>=t.x-1e-9&&x<=t.x+t.s+1e-9&&y>=t.y-1e-9&&y<=t.y+t.s+1e-9);
  }
  if(i){const p=FIB_TILES[i-1];assert.ok(V(...arcPoint(p,1),0).distanceTo(V(...arcPoint(t,0),0))<1e-8);assert.ok(Math.abs(Math.sin(p.b-t.a))<1e-8);assert.ok(Math.cos(p.b-t.a)>.999);}
 }
 assert.equal(fibonacciFrame(FIB_DURATION).idx,10);assert.equal(fibonacciFrame(FIB_DURATION).arc,1);
});
test('Ungerade Zahlen: Rechteck plus exakt ein Eckquadrat, lückenloser Winkel, gesamte Summe 81',()=>{
 const all=new Set();
 assert.deepEqual(ODD_TERMS,[1,3,5,7,9,11,13,15,17]);assert.equal(ODD_SUM,81);
 for(let k=1;k<=9;k++){
  const layer=oddCells(k),src=new Set(layer.map(c=>c.source.join(','))),targets=new Set(layer.map(c=>c.target.join(',')));
  assert.equal(src.size,2*k-1);assert.equal(targets.size,2*k-1);assert.equal(layer.filter(c=>c.corner).length,1);
  for(let j=0;j<k-1;j++)for(let row=0;row<2;row++)assert.ok(src.has([j,row].join(',')));
  for(const c of layer){const [x,y]=c.target;assert.ok(x===k-1||y===k-1);assert.ok(!all.has(c.target.join(',')));all.add(c.target.join(','));}
  assert.equal(all.size,k*k);
 }
 const f=oddFrame(ODD_DURATION);assert.equal(f.k,9);assert.equal(f.stage,'square');
 assert.equal(new Set([...f.completed,...f.active].map(c=>[c.x,c.y].join(','))).size,81);
});
test('Freier Fall: gleiche Zeitintervalle, quadratische Gesamtstrecke und ungerade Teilstrecken',()=>{
 assert.equal(FALL_GRAVITY,9.81);assert.equal(FALL_DT,.1);assert.ok(Math.abs(FALL_TOTAL-3.97305)<1e-9);
 let previous=0;
 for(let n=1;n<=9;n++){
  const f=fallFrame(n*ODD_STEP);
  assert.ok(Math.abs(f.seconds-n*FALL_DT)<1e-9);
  assert.ok(Math.abs(f.distance-FALL_GRAVITY*f.seconds**2/2)<1e-9);
  assert.ok(Math.abs((f.distance-previous)/FALL_UNIT-(2*n-1))<1e-9);
  assert.equal(f.intervals.filter(s=>s.complete).length,n);assert.equal(f.units,n*n);previous=f.distance;
 }
 const half=fallFrame(.5*ODD_STEP);assert.equal(half.units,.25);assert.equal(half.intervals[0].filled,.25);
 assert.equal(fallFrame(ODD_DURATION).units,81);assert.ok(fallFrame(ODD_DURATION).finished);
});
test('Hologramm: Strecken wachsen lückenlos von oben nach unten, der Fallkörper folgt dem Fallgesetz',()=>{
 const e=makeEngine(),ctx=ctxFor(e);renderer(e);
 const {lesson,projector}=installGeometryHolograms(ctx,{module:'primes',lessonKind:'odd'});
 lesson.setValue(0,'81');assert.ok(lesson.submit());
 const p=lesson.projection,initial=fallFrame(0);p.update(0);const top=p.fallBall.position.y;
 assert.equal(initial.units,0);assert.ok(p.fallSegments.every(s=>!s.bar.visible));
 let previous=top;
 for(let n=1;n<=9;n++){
  p.update((n-.5)*ODD_STEP);const y=p.fallBall.position.y;assert.ok(y<previous);
  const active=p.fallSegments[n-1];assert.ok(active.bar.visible&&!active.tick.visible);
  assert.ok(Math.abs(active.bar.position.y-active.bar.scale.y/2-y)<1e-8);
  p.update(n*ODD_STEP);const end=p.fallBall.position.y;assert.ok(end<y);
  assert.ok(active.tick.visible);assert.ok(Math.abs(active.bar.position.y-active.bar.scale.y/2-end)<1e-8);
  if(n>1){const prior=p.fallSegments[n-2];assert.ok(Math.abs(prior.bar.position.y-prior.bar.scale.y/2-(active.bar.position.y+active.bar.scale.y/2))<1e-8);}
  assert.ok(Math.abs(active.bar.scale.y/p.fallSegments[0].bar.scale.y-(2*n-1))<1e-8);
  previous=end;
 }
 assert.ok(p.fallResult.mesh.visible);
 for(const s of p.fallSegments)assert.equal(e.collisionBoxes(s.bar).length,0);
 assert.equal(e.collisionBoxes(p.fallBall).length,0);
 p.update(0);assert.equal(p.fallBall.position.y,top);assert.ok(p.fallSegments.every(s=>!s.bar.visible&&!s.tick.visible));assert.equal(p.fallResult.mesh.visible,false);
 e.levelCleanup();
});
test('Zapfenmodell: beide Spiralzüge umfassen jede Schuppe genau einmal, mit entgegengesetzten Drehsinnen',()=>{
 for(const step of [8,13]){
  const families=spiralFamilies(step);assert.equal(families.length,step);
  assert.deepEqual(families.flat().sort((a,b)=>a-b),Array.from({length:CONE_COUNT},(_,i)=>i));
  for(const f of families)for(let j=1;j<f.length;j++)assert.equal(f[j]-f[j-1],step);
 }
 const wrapped=s=>Math.atan2(Math.sin(s*GOLDEN_ANGLE),Math.cos(s*GOLDEN_ANGLE));assert.ok(wrapped(8)*wrapped(13)<0);
 assert.deepEqual([coneFrame(12).a,coneFrame(12).b],[8,13]);
});
function renderer(e){return e.renderer={target:null,autoClear:true,shadowMap:{autoUpdate:true},color:new T.Color(0x333333),alpha:1,render(){},getRenderTarget(){return this.target;},setRenderTarget(t){this.target=t;},getDrawingBufferSize(v){return v.set(800,600);},getClearColor(v){return v.copy(this.color);},getClearAlpha(){return this.alpha;},setClearColor(c,a){this.color.set(c);this.alpha=a;}};}
function ctxFor(e){const done=[];return {engine:e,updates:[],difficulty:0,completed:new Set(),active:true,fresh:freshFactory('new-holograms'),feedback(){},done(id){this.completed.add(id);done.push(id);return true;},doneCalls:done};}
test('Beide Lernaufgaben: physische Raycasts der Glasfelder, Eingabe mit Tastatur, Freigabe erst nach vollständiger Animation',()=>{
 for(const [kind,answers,duration] of [['fibonacci',['21','34','55','89'],SPIRAL_TOTAL],['odd',['81'],ODD_DURATION]]){
  const e=makeEngine(),ctx=ctxFor(e);renderer(e);
  const {board,projector,lesson}=installGeometryHolograms(ctx,{module:kind==='fibonacci'?'fractions':'primes',lessonKind:kind});
  function aim(o){const at=o.getWorldPosition(V());look(e,at.clone().add(V(0,0,1.45).applyQuaternion(board.root.quaternion)),at);assert.ok(e.pick()===o,'Tafel-Ray: '+e.pick()?.name);}
  assert.ok(lesson instanceof FigurativeBoardLesson);
  withInput(e,click=>{
   const type=s=>{for(const key of s)lesson.key({key,preventDefault(){}});};
   answers.forEach((s,i)=>{aim(lesson.fields[i]);click(0);assert.equal(lesson.focus,i);type(i===0?'0':s);});
   aim(lesson.submitHit);click(0);assert.equal(lesson.started,false);assert.equal(ctx.completed.size,0);
   aim(lesson.fields[0]);click(0);lesson.key({key:'Delete',preventDefault(){}});type(answers[0]);aim(lesson.submitHit);click(0);
   assert.equal(lesson.started,true);assert.equal(ctx.completed.size,0);
   assert.ok(!lesson.fields[0].visible);
   for(let t=.25;t<duration;t+=.25)ctx.updates.forEach(fn=>fn(.25));
   assert.equal(ctx.completed.size,0);ctx.updates.forEach(fn=>fn(1));
   assert.deepEqual(ctx.doneCalls,[lesson.spec.id]);assert.ok(lesson.projection.root.visible);
   if(kind==='fibonacci'){assert.ok(lesson.projection.nature.visible);assert.equal(lesson.currentNature().kind,'ammonite');assert.equal(lesson.reviewHits.length,5);assert.ok(lesson.reviewHits.every(r=>r.hit.visible));}
   else{assert.equal(lesson.projection.lastFallFrame.units,81);assert.ok(lesson.projection.fallSegments.every(s=>s.bar.visible&&s.tick.visible));assert.ok(lesson.projection.fallResult.mesh.visible);assert.match(projector.infoKey,/9,81 m\/s²/);}
   lesson.replay();ctx.updates.forEach(fn=>fn(duration+1));assert.equal(ctx.doneCalls.length,1);
   assert.equal(e.solids.has(lesson.projection.root),false);assert.equal(e.collisionBoxes(lesson.projection.root).length,0);
  });
  e.levelCleanup();
 }
});
test('Fibonacci: Originalmodelle wechseln synchron zum Foto, Ansichten lassen sich wiederholen und bleiben Geister',()=>{
 const e=makeEngine(),ctx=ctxFor(e);renderer(e);
 const {board,projector,lesson}=installGeometryHolograms(ctx,{module:'fractions',lessonKind:'fibonacci'});
 for(const kind of ['cone','ammonite']){
  const model=createNaturalModel(parseLocalGLB(readFileSync(new URL(NATURAL_ASSETS[kind]))));lesson.projection.models[kind]={model,status:'ready',...(kind==='ammonite'?{overlay:createAmmoniteOverlay(model)}:{})};model.root.visible=false;lesson.projection.nature.add(model.root);
 }
 lesson.photo.status='ready';['21','34','55','89'].forEach((v,i)=>lesson.setValue(i,v));assert.ok(lesson.submit());
 ctx.updates.forEach(fn=>fn(FIB_DURATION+7));ctx.updates.forEach(fn=>fn(.01));
 assert.ok(lesson.photo.plane.visible);assert.equal(lesson.currentNature().family,8);assert.ok(lesson.projection.models.cone.model.root.visible);assert.ok(!lesson.projection.models.ammonite.model.root.visible);
 ctx.updates.forEach(fn=>fn(7));assert.equal(lesson.currentNature().family,13);assert.ok(lesson.projection.models.cone.model.root.visible);
 ctx.updates.forEach(fn=>fn(12));assert.ok(lesson.projection.models.ammonite.model.root.visible);assert.ok(!lesson.projection.models.cone.model.root.visible);
 ctx.updates.forEach(fn=>fn(30));assert.ok(lesson.complete);
 assert.equal(lesson.photo.plane,lesson.photo.entries.fibonacci.plane);
 assert.ok(lesson.ammoniteHits.every(h=>h.visible));
 const overlay=lesson.projection.models.ammonite.overlay;
 assert.ok(overlay.spiral.geometry.index.count>10000);assert.ok(overlay.squares.visible);
 withInput(e,click=>{
  const hit=lesson.ammoniteHits[8],at=hit.getWorldPosition(V());look(e,at.clone().add(V(0,0,1.45).applyQuaternion(board.root.quaternion)),at);assert.equal(e.pick(),hit);click(0);assert.equal(overlay.squares.visible,false);
  const reset=lesson.ammoniteHits[9],pos=reset.getWorldPosition(V());look(e,pos.clone().add(V(0,0,1.45).applyQuaternion(board.root.quaternion)),pos);assert.equal(e.pick(),reset);click(0);assert.equal(overlay.squares.visible,true);assert.deepEqual(overlay.settings,AMMONITE_DEFAULTS);
 });
 withInput(e,click=>{
  const hit=lesson.reviewHits[0].hit,at=hit.getWorldPosition(V());look(e,at.clone().add(V(0,0,1.45).applyQuaternion(board.root.quaternion)),at);assert.equal(e.pick(),hit);click(0);ctx.updates.forEach(fn=>fn(.016));assert.equal(lesson.currentNature().family,8);assert.ok(lesson.projection.models.cone.model.root.visible);
 });
 assert.equal(e.collisionBoxes(lesson.photo.plane).length,0);assert.equal(e.collisionBoxes(lesson.projection.models.cone.model.root).length,0);
 board.setMode('geometry');assert.equal(lesson.photo.plane.visible,false);assert.ok(lesson.reviewHits.every(r=>!r.hit.visible));assert.ok(lesson.ammoniteHits.every(r=>!r.visible));
 board.setMode('lesson');assert.ok(lesson.photo.plane.visible);lesson.replay();assert.equal(lesson.photo.plane.visible,false);assert.equal(lesson.review,null);
 e.levelCleanup();assert.ok(lesson.photo.disposed&&lesson.projection.disposed);
});
test('Tutorial: sechs Originalkörper, ursprüngliche Zuordnung tatsächlich gelöst, danach Körper entleihen und zurückstellen',()=>{
 const e=makeEngine();e.roomHalf=14;const ctx=Object.assign(ctxFor(e),{tutorialLayout:TUTORIAL_LAYOUT}),r=buildTutorial(ctx),b=r.bodies;renderer(e);
 const handlers=b.bodies.map(o=>e.objects.get(o).onHeldPlace);
 const count=e.solids.size,{projector,board}=installGeometryHolograms(ctx,{module:'soma',tutorialBodies:b});
 assert.equal(e.solids.size,count);assert.equal(projector.bodyItems.length,6);assert.equal(projector.hasTable,false);
 b.bodies.forEach((o,i)=>{assert.ok(e.objects.get(o).onHeldPlace===handlers[i]);assert.ok(projector.bodyItems[i].body===o);});
 const put=(g,obj,x,y,z)=>{
  const p=g.worldToLocal(e.bounds(obj).getCenter(V()));
  look(e,g.localToWorld(V(p.x,1.7,1.65)),e.bounds(obj).getCenter(V()));
  e.grab(obj);assert.ok(e.held===obj);
  const N=Math.max(1,Math.ceil(Math.abs(x-p.x)/.25));
  for(let j=1;j<=N;j++){const xx=p.x+(x-p.x)*j/N;look(e,g.localToWorld(V(xx,1.7,1.65)),g.localToWorld(V(xx,1.72,.54)));e.moveHeld();assert.ok(e.held===obj);}
  look(e,g.localToWorld(V(x,1.7,1.55)),g.localToWorld(V(x,y,z)));e.moveHeld();e.placeHeld('left');assert.ok(e.held===null);assert.ok(e.validObject(obj));
 };
 b.names.forEach((s,i)=>{const o=b.bodies.find(q=>q.userData.tutorialBody===s.id);put(b.g,o,(i-2.5)*.92,1.35,-.54);assert.ok(i===5||!ctx.completed.has('bodies'));});
 assert.ok(ctx.completed.has('bodies'));
 projector.update(.016);
 const assigned=b.assigned.slice();
 for(const item of projector.bodyItems)withInput(e,click=>{
  const at=e.bounds(item.body).getCenter(V());let got=false;
  for(const off of [V(1.45,.65,0),V(1.0,.45,0),V(.7,.9,0),V(1.5,.9,.3),V(1.5,.9,-.3),V(.55,1.1,0)]){look(e,at.clone().add(off),at);if(e.pick()===item.body){got=true;break;}}
  assert.ok(got,'Originalkörper: '+item.kind+' / '+e.pick()?.name);click(0);assert.ok(e.held===item.body);
  // Den tatsächlichen Weg in den freien Mittelgang und zum Projektor tragen.
  const target=projector.pos.clone().add(V(0,1.25,0)),start=e.camera.position.clone(),end=target.clone().add(V(0,.45,-1.15));
  const N=Math.ceil(start.distanceTo(end)/.18);
  for(let j=1;j<=N;j++){const eye=start.clone().lerp(end,j/N);look(e,eye,eye.clone().add(V(.8,-.32,0)));e.moveHeld();}
  look(e,end,target);e.moveHeld();projector.update(.016);
  assert.ok(projector.target.visible,'Zielring: '+item.kind);
  click(0);assert.ok(projector.body===item,'Projektion: '+item.kind);assert.ok(projector.model);assert.ok(!item.body.visible);
  // Originale Engine-Raycast-Interaktion: Netz wird angeklickt.
  let surface;projector.model.root.traverse(o=>{if(!surface&&o.isMesh&&o.geometry?.attributes?.position?.count>2)surface=o;});
  surface.updateWorldMatrix(true,false);
  const arr=surface.geometry.attributes.position,idx=surface.geometry.index;
  const tri=[0,1,2].map(i=>V().fromBufferAttribute(arr,idx?idx.getX(i):i).applyMatrix4(surface.matrixWorld));
  const center=tri.reduce((a,v)=>a.add(v),V()).multiplyScalar(1/3),normal=tri[1].clone().sub(tri[0]).cross(tri[2].clone().sub(tri[0])).normalize();
  if(normal.lengthSq()>.001){look(e,center.clone().addScaledVector(normal,1.2),center);assert.ok(e.pick()===projector.display,'Netz: '+item.kind);click(0);}else projector.retrieve();
  assert.ok(e.held===item.body,'entliehen: '+item.kind);assert.equal(projector.model,null);
  click(2);assert.ok(e.held===null);assert.ok(item.body.visible);assert.ok(item.body.position.distanceTo(item.home)<1e-8);
  assert.deepEqual(b.assigned,assigned);assert.ok(ctx.completed.has('bodies'));
 });
 assert.ok(e.collisionBoxes(board.root).length===0);assert.ok(e.collisionBoxes(projector.root).length===0);e.levelCleanup();
});
test('Alle Kampagnen haben dieselben Projektionszonen bei der Beamerleinwand und Bauplatten bei der Tür',()=>{
 const base=hologramLayout(14,{tutorial:true,module:'soma'});
 for(const c of CAMPAIGNS){
  assert.equal(c.tutorial.roomHalf,14);assert.ok(!base.table);
  assert.ok(base.board[0]<0&&base.projector[0]>0&&base.board[2]===9&&base.projector[2]===9);
  const direction=(pos)=>V(-pos[0],0,-pos[2]).normalize();
  const normal=(yaw)=>V(Math.sin(yaw),0,Math.cos(yaw));
  assert.ok(normal(base.boardYaw).dot(direction(base.board))>.99999);
  // Projektor-Anzeige und Modell sind im Root um π gedreht.
  assert.ok(normal(base.projectorYaw+Math.PI).dot(direction(base.projector))>.99999);
  // Die vollen sichtbaren Breiten lassen die Leinwand im Blickfeld
  // aus dem Raumzentrum frei (Leinwand: 4,8 m breit, Z=13,31).
  const edge=Math.atan2(2.4,13.31);
  for(const sign of [-1,1]){
   const offset=V(sign*2.5*base.boardScale,0,0).applyAxisAngle(V(0,1,0),base.boardYaw);
   assert.ok(Math.abs(Math.atan2(base.board[0]+offset.x,base.board[2]+offset.z))>edge);
  }
  assert.ok(Math.atan2(base.projector[0]-1.58*base.projectorScale,base.projector[2]+1.58*base.projectorScale)>edge);
  assert.ok(base.tangram[0]<0&&base.soma[0]>0&&base.tangram[1]<-8&&base.soma[1]<-8);
  c.levels.forEach((level,i)=>{
   assert.equal(level.roomHalf,14);
   const l=hologramLayout(level.roomHalf,{module:level.module});
   for(const key of ['board','projector','tangram','soma','boardScale','projectorScale','boardYaw','projectorYaw'])assert.deepEqual(l[key],base[key]);
   assert.equal(lessonFor(c.difficulty,i+1),c.difficulty===0&&i<2?i===0?'fibonacci':'odd':null);
   assert.equal(l.table,['geometry','volume'].includes(level.module));
  });
 }
});
