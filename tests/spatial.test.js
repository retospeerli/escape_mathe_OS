import test from 'node:test';
import assert from 'node:assert/strict';
import {LabEngine,THREE as T,box} from '../core/lab-engine.js';
import {V} from '../core/stations3d.js';
import {buildSpatial,stationInfo} from '../levels/spatial-room.js';
import {buildTutorial,tutorialSteps} from '../levels/tutorial-room.js';
import {createTaskProgress} from '../core/level-progress.js';
import {CAMPAIGNS} from '../config.js';
import {freshFactory} from '../core/run-variation.js';
import {heightForML,volumeForHeight,liquidStation,makeFractionSpec,WHOLE_ML,INNER_RADIUS} from '../levels/liquid-lab.js';
import {apparatus} from '../core/spatial-station.js';
import {buildSoma} from '../levels/soma-room.js';
import {buildTangram} from '../levels/tangram-room.js';
import {GEOMETRY_LAYOUT,TUTORIAL_LAYOUT,HologramProjector} from '../levels/geometry-holograms.js';
const canvasMock=()=>{const canvas={},gradient={addColorStop(){}};const context=new Proxy({canvas,createLinearGradient(){return gradient;},createRadialGradient(){return gradient;}},{get:(o,k)=>k in o?o[k]:()=>{}});canvas.getContext=()=>context;return canvas;};
globalThis.document={createElement:canvasMock};
function engine(h=8.5){
 const e=Object.create(LabEngine.prototype);e.scene=new T.Scene();e.levelRoot=new T.Group();e.scene.add(e.levelRoot);e.objects=new Map();e.solids=new Set();e.falling=new Map();e.rotations=new Map();e.furniture=[];e.furnitureParts=[];e.rideTargets=new Map();
 e.roomHalf=h;e.interactionReach=2.4;e.ray=new T.Raycaster();e.pointer=new T.Vector2();e.camera=new T.PerspectiveCamera(62,1,.06,70);e.camera.rotation.order='YXZ';e.camera.position.set(0,1.7,4.35);e.mainTable=new T.Group();e.mainTable.visible=false;e.mainTableHalf={x:1.9,z:.85};e.audio={play(){}};e.selectionBox={visible:false,box:new T.Box3()};e.state='playing';e.keys=new Set();e.yaw=0;e.pitch=0;return e;
}
function context(h,d=0){const e=engine(h),completed=new Set();return {engine:e,difficulty:d,updates:[],active:true,feedback(){},completed,fresh:freshFactory('test'+Math.random()),done(id){completed.add(id);return true;}};}
test('Alle 33 Räume bauen ihre physischen Maschinen und die originalen Bauplatten',()=>{
 for(const c of CAMPAIGNS)for(const l of c.levels){const ctx=context(l.roomHalf,c.difficulty);const built=buildSpatial(ctx,l.module);assert.equal(built.length,stationInfo(l.module).length);
  buildSoma(ctx,{center:GEOMETRY_LAYOUT.soma,compact:true,figure:'cube'});buildTangram(ctx,{figure:'square',center:GEOMETRY_LAYOUT.tangram});
  const bad=[...ctx.engine.objects].filter(([o,v])=>v.draggable&&!ctx.engine.validObject(o)).map(([o])=>o.name);
  assert.deepEqual(bad,[],c.difficulty+' '+l.module+' Greifobjekte');
  assert.ok(built.every(x=>x.machine!=null&&x.a.instruction.length>5));
 }
});
test('Alle Pflichtfiguren haben nahe der Tür gültige Startpositionen und einen freien Ausgang',()=>{
 for(const [soma,tangram] of [['stairs','wing'],['chair','step'],['bathtub','cat'],['diamond','bird']]){
  for(const c of CAMPAIGNS)for(const l of c.levels){
   const ctx=context(14,c.difficulty),e=ctx.engine;buildSpatial(ctx,l.module);
   buildSoma(ctx,{center:GEOMETRY_LAYOUT.soma,compact:true,figure:soma});buildTangram(ctx,{figure:tangram,center:GEOMETRY_LAYOUT.tangram});
   const bad=[...e.objects].filter(([o,v])=>v.draggable&&!e.validObject(o)).map(([o])=>o.name);
   assert.deepEqual(bad,[],l.module+' '+soma+' '+tangram);
   e.camera.position.set(0,1.7,0);e.yaw=0;e.keys.add('KeyW');e.doorOpen=true;e.motion={forward:0,back:0,right:0,left:0};e.doorShiftZ=-5.5;
   for(let i=0;i<180;i++){e.movePlayer(.025);if(e.camera.position.z<-13)break;}
   assert.ok(e.camera.position.z<-13,l.module+' freier Mittelgang zur Tür');
  }
 }
});
test('Tutorial baut dieselben originalen Puzzleformen',()=>{for(let i=0;i<3;i++){const ctx=context(8.5,i);const built=buildTutorial(ctx);assert.ok(built.tangram&&built.soma);}});
test('Tutorial: fünf Werkbänke, echte 3-l- und 5-l-Eimer, tarierte Waage',()=>{
 for(let i=0;i<3;i++){
  const ctx=Object.assign(context(14,i),{tutorialLayout:TUTORIAL_LAYOUT}),built=buildTutorial(ctx),m=built.liquid;
  assert.deepEqual(m.vessels.map(v=>v.capacity),[3000,5000]);
  assert.equal(m.reading,0);assert.equal(m.tank.volume,0);assert.ok(m.tank.capacity>4000);
  assert.equal(ctx.engine.furniture.length,5);
  const bad=[...ctx.engine.objects].filter(([o,v])=>v.draggable&&!ctx.engine.validObject(o)).map(([o])=>o.name);assert.deepEqual(bad,[]);
  assert.ok(m.vessels.every(v=>ctx.engine.objects.get(v.group).draggable));
 }
});
test('Tutorial-Wasserwerk: aufheben, blau anvisieren, abstellen, rechts umgiessen und genau 4 kg messen',()=>{
 const ctx=Object.assign(context(14),{tutorialLayout:TUTORIAL_LAYOUT,tutorial:false,isTutorial:true},createTaskProgress(tutorialSteps.map(x=>x.id)));
 assert.ok(ctx.require('water')&&ctx.require('soma')&&ctx.require('tangram'));
 const m=buildTutorial(ctx).liquid,e=ctx.engine,[small,big]=m.vessels;
 // Execute the real canvas mousedown handler rather than calling placeHeld directly.
 const listeners={},priorDocument=globalThis.document,priorWindow=globalThis.window;
 e.canvas={addEventListener(type,fn){listeners[type]=fn;}};e.audio.unlock=()=>{};
 globalThis.document={...priorDocument,pointerLockElement:e.canvas,addEventListener(){}};
 globalThis.window={addEventListener(){}};e.bindInput();
 const click=button=>listeners.mousedown({button,preventDefault(){}});
 try{
 const g=m.g; const local=p=>g.worldToLocal(p.clone()),world=p=>g.localToWorld(p.clone());
 const position=v=>local(v.group.getWorldPosition(V()));
 const frame=(dt)=>{e.moveHeld();e.updateGravity(dt);m.update(dt);};
 function moveToward(v,target){
  if(e.held!==v.group){
   if(e.held){
    const previous=m.vessels.find(w=>w.group===e.held),p=position(previous),parkX=Math.abs(position(v).x-.76)>.7?.76:.05;
    const from=local(e.camera.position),steps=Math.max(1,Math.ceil(Math.abs(parkX-from.x)/.1));
    for(let j=1;j<=steps;j++){const x=from.x+(parkX-from.x)*j/steps;look(e,world(V(x,1.75,.85)),world(V(x,1.7,1.65)));frame(.016);}
    look(e,world(V(parkX,1.20,.52)),world(V(parkX,1.7,1.65)));
    for(let k=0;k<20;k++){frame(.016);}
    assert.ok(e.held===previous.group,'Eimer zum freien Stellplatz getragen');
    click(0);for(let k=0;k<40;k++){frame(.025);}
   }
   const s=position(v),eye=world(V(s.x,1.7,1.58)),at=e.bounds(v.group).getCenter(V());
   look(e,at,eye);assert.ok(e.pick()===v.group,'Linksklick trifft den Eimer '+v.group.name);
   click(0);assert.ok(e.held===v.group,'Eimer gegriffen');
   for(let i=0;i<5;i++){frame(.016);}
   assert.ok(position(v).y>.84,'Eimer wurde sichtbar angehoben');
  }
  const p=target.p||position(target).add(V(0,target.h,0));
  const from=local(e.camera.position);
  const n=Math.max(1,Math.ceil(Math.abs(p.x-from.x)/.10));
  for(let i=1;i<=n;i++){
   const x=from.x+(p.x-from.x)*i/n;
   look(e,world(V(x,1.82,.75)),world(V(x,1.7,1.65)));frame(.016);
   assert.ok(e.held===v.group,'Eimer bleibt beim Tragen gehalten');
  }
  // The ordinary player's crosshair points at the FRONT of the target body;
  // for a receiving vessel, click immediately after moving the view.
  if(target.group){
   const q=position(target);
   look(e,world(q.add(V(0,target.h*.4,target.r*.8))),world(V(p.x+.20,1.7,1.48)));
   frame(.016);
  }else{
   look(e,world(p),world(V(p.x,1.7,1.55)));
   for(let i=0;i<40;i++){frame(.016);}
  }
  assert.ok(e.held===v.group,'Eimer bleibt am Ziel gehalten');
  assert.ok(v.footHalo.visible,'Quellgefäss markiert');
  assert.ok(target.halo.visible,'blauer Kreis am Ziel '+(target.kind||target.group.name)+' (Position '+position(v).toArray().join(',')+')');
 }
 function run(v,target,mode){
  moveToward(v,target);click(mode==='left'?0:2);
  assert.ok(m.flow,'echte Maustasten-Interaktion startet Wasserfluss');
  let seen=false,tilted=false;
  const total=()=>small.volume+big.volume+m.tank.volume,prior=total();
  for(let i=0;i<500&&m.flow;i++){frame(.025);seen=true;tilted||=Math.abs(v.group.rotation.x)>.4;assert.ok(e.validObject(v.group),'Eimer kollisionsfrei während der Animation');if(mode==='right'&&target!==m.drain)assert.ok(Math.abs(total()-prior)<1e-8,'Wassermenge bleibt beim Umgiessen exakt erhalten');if(m.flow)assert.ok(!ctx.completed.has('water'),'Keine vorzeitige Lösung');}
  assert.ok(seen&&!m.flow,'Wasserfluss beendet');
  if(mode==='right')assert.ok(tilted,'Eimer kippt sichtbar beim Ausgiessen');
 }
 // 5 füllen, in 3 umgiessen: 2 bleiben übrig.
 run(big,m.tap,'left');assert.equal(big.volume,5000);
 run(big,small,'right');assert.equal(big.volume,2000);assert.equal(small.volume,3000);
 // Leeren und die zwei Liter in den kleinen Eimer übertragen.
 run(small,m.drain,'right');assert.equal(small.volume,0);
 run(big,small,'right');assert.equal(small.volume,2000);assert.equal(big.volume,0);
 // Erneut 5 füllen, nur 1 l passt noch in den kleinen Eimer.
 run(big,m.tap,'left');assert.equal(big.volume,5000);
 run(big,small,'right');assert.equal(small.volume,3000);assert.equal(big.volume,4000);
 run(big,m.tank,'right');assert.equal(m.reading,4);assert.equal(big.volume,0);assert.ok(ctx.completed.has('water'));assert.equal(ctx.completed.size,1);assert.ok(ctx.require('video')&&ctx.require('pc'));
 }finally{globalThis.document=priorDocument;globalThis.window=priorWindow;}
});
test('Wasserwerk: Rechtsklick auf Vorderseite eines Zielgefässes ohne exakte Über-Kopf-Position',()=>{
 for(const offset of [-.35,0,.35]){
  const ctx=context(8.5),m=buildTutorial(ctx).liquid,e=ctx.engine,[small,big]=m.vessels;
  const g=m.g,world=p=>g.localToWorld(p.clone()),pos=v=>g.worldToLocal(v.group.getWorldPosition(V()));
  const frame=()=>{e.moveHeld();e.updateGravity(.025);m.update(.025);};
  function aim(p,eye){look(e,world(p),world(eye));}
  function wait(){for(let i=0;i<500&&m.flow;i++){frame();assert.ok(e.validObject(big.group),'solider Eimer ohne Durchdringung');}assert.equal(m.flow,null);}
  aim(pos(big).add(V(0,big.h*.5,0)),V(.76,1.7,1.50));assert.equal(e.pick(),big.group);e.grab(big.group);
  const from=pos(big);
  for(let x=.76;x>=-1.66;x-=.1){aim(V(x,1.8,.8),V(x,1.7,1.65));frame();}
  aim(m.tap.p,V(-1.66,1.7,1.55));for(let j=0;j<40;j++)frame();e.placeHeld('left');assert.equal(m.flow?.kind,'fill');wait();assert.equal(big.volume,5000);
  aim(pos(big).add(V(0,big.h*.5,0)),V(-1.66,1.7,1.55));assert.equal(e.pick(),big.group);e.grab(big.group);
  for(let x=-1.66;x<=.05+offset;x+=.10){aim(V(x,1.8,.75),V(x,1.7,1.55));frame();}
  const p=pos(small);
  // Aim at its visible front, not the opening; click without waiting for
  // the held bucket to be aligned right above the target.
  aim(p.add(V(0,small.h*.36,small.r)),V(p.x+offset,1.7,1.42));
  assert.equal(m.rayIntent(big),small);
  m.update(.016);assert.ok(small.halo.visible);
  e.placeHeld('right');assert.equal(m.flow?.dst,small);wait();
  assert.equal(big.volume,2000);assert.equal(small.volume,3000);
 }
});
test('Messzylinder gleiche Füllhöhe bei gleichem Volumen; kontinuierliche Mengenerhaltung',()=>{
 const ctx=context(8.5),a=apparatus(ctx,'test','Wasserwerk',[0,0,0,0]),m=liquidStation(a,{spec:{capacities:[500,750,1000],initial:[500,250,0],goals:[0,750,null]}});
 assert.ok(Math.abs(volumeForHeight(heightForML(500))-500)<1e-8);
 assert.ok(m.begin(m.vessels[0],m.vessels[1],'pour'));let seenStream=false,seenPartial=false;
 for(let i=0;i<1000&&m.flow;i++){m.update(.025);seenStream||=m.stream.mesh.visible;let [x,y]=m.vessels.map(v=>v.volume);assert.ok(Math.abs(x+y-750)<.00001);seenPartial||=x>0&&x<500;}
 m.update(.025);assert.equal(m.vessels[0].volume,0);assert.ok(Math.abs(m.vessels[1].volume-750)<1e-6);assert.ok(seenStream&&seenPartial);assert.ok(ctx.completed.has('test'));
});
function look(e,point,where){e.camera.position.copy(where);const dir=point.clone().sub(where).normalize();e.yaw=Math.atan2(-dir.x,-dir.z);e.pitch=Math.asin(dir.y);e.applyView();}
test('Zahlen-Rangierbahn: vollständige Fehlbelegung bleibt korrigierbar; korrektes Einrasten löst automatisch aus',()=>{
 const ctx=context(8.5),a=apparatus(ctx,'sort','Rangierbahn',[0,0,-6,0]);
 // Import real machine lazily is unnecessary: use the actual registered room.
 const r=buildSpatial(ctx,'fractions')[1],m=r.machine,e=ctx.engine,g=r.a.g;
 const order=[...m.pieces].sort((a,b)=>a.value[0]/a.value[1]-b.value[0]/b.value[1]);
 const camera=g.localToWorld(V(0,1.7,1.7));function put(piece,i){
  const from=piece.obj.getWorldPosition(V()),near=g.worldToLocal(from.clone());
  look(e,from,g.localToWorld(V(near.x,1.7,1.55)));e.grab(piece.obj);assert.equal(e.held,piece.obj,'Objekt gegriffen');
  const target=g.localToWorld(V(...m.slots[i].p));look(e,target,g.localToWorld(V(m.slots[i].p[0],1.7,1.60)));
  e.moveHeld();e.placeHeld('left');assert.equal(e.held,null,'Snap an der echten Halterung');assert.equal(m.placed[i],piece);assert.ok(e.validObject(piece.obj));
 }
 order.forEach((p,i)=>put(p,i));ctx.updates.forEach(fn=>fn(.016));assert.ok(ctx.completed.has(r.id));
});
test('Wasserhahn, Ausguss, Umgiessen: echte Glaspositionen und volle/entleerte Gefässe',()=>{
 for(const caps of [[375,625],[750,1250],[600,800,1200]]){
  const ctx=context(8.5),a=apparatus(ctx,'wasser','Wasserwerk',[0,0,-5,0]),m=liquidStation(a,{spec:{capacities:caps,initial:caps.map(()=>0),goals:caps.map(()=>null)}});
  const run=(src,dst,kind)=>{assert.ok(m.begin(src,dst,kind));for(let i=0;i<1200&&m.flow;i++){m.update(.02);assert.ok(ctx.engine.validObject(src.group),kind+' kollisionsfrei');}assert.equal(m.flow,null);};
  run(m.vessels[0],m.tap,'fill');assert.equal(Math.round(m.vessels[0].volume),caps[0]);run(m.vessels[0],m.vessels[1],'pour');assert.equal(Math.round(m.vessels[1].volume),caps[0]);run(m.vessels[1],m.drain,'empty');assert.ok(m.vessels[1].volume<1e-6);
 }
});
import {gearTrain,fractionCake,cubeNet} from '../levels/spatial-machines.js';
test('Getriebe: Zahnräder tatsächlich aufstecken, mit Q/E einen gemeinsamen Umlauf drehen',()=>{
 const ctx=context(8.5),a=apparatus(ctx,'gear','Getriebe',[0,0,-5,0]),e=ctx.engine,m=gearTrain(a);
 const axles=a.g.children.filter(o=>o.isGroup&&o.children.length===0).filter(o=>Math.abs(o.position.y-1.76)<.001);
 assert.equal(axles.length,3);
 for(let i=0;i<3;i++){
  const o=m.gears[i],from=o.getWorldPosition(V()),to=axles[i].getWorldPosition(V());
  look(e,from,V(from.x,1.7,from.z+1.3));e.grab(o);assert.equal(e.held,o);
  look(e,to,V(to.x,1.7,to.z+1.42));e.moveHeld();e.placeHeld();assert.equal(m.mounted[i],true,'Zahnrad '+i);assert.equal(e.held,null);
 }
 const p=axles[0].getWorldPosition(V());const pt=phi=>p.clone().add(V(Math.cos(phi)*.18,Math.sin(phi)*.18,.11));const eye=p.clone().add(V(0,-.06,1.43));
 look(e,pt(0),eye);e.grab(m.gears[0]);assert.equal(e.held,m.gears[0]);
 const old=m.steps;look(e,pt(Math.PI/2),eye);e.moveHeld();assert.equal(m.steps,old,'Maus ändert die Verzahnung nicht');
 assert.equal(e.rotate(m.gears[0],'R'),false);
 assert.ok(e.rotate(m.gears[0],'E'));for(let i=0;i<12;i++)ctx.updates.forEach(fn=>fn(.02));assert.equal(Math.round(m.steps),1);
 assert.ok(e.rotate(m.gears[0],'Q'));for(let i=0;i<12;i++)ctx.updates.forEach(fn=>fn(.02));assert.equal(Math.round(m.steps),0);
 for(let i=0;i<m.target;i++){assert.ok(e.rotate(m.gears[0],'E'));for(let j=0;j<6;j++)ctx.updates.forEach(fn=>fn(.02));}
 assert.equal(Math.round(m.steps),m.target);assert.ok(ctx.completed.has('gear'),'automatisch ohne Bestätigung');e.placeHeld();

});
test('Variierte Bruchzylinder: identischer Durchmesser, exakte Volumen, volle oder leere Startgefässe und Distraktoren',()=>{
 for(let d=0;d<3;d++)for(let i=0;i<25;i++)for(const mode of ['mix','subtract','ratio','tank','jug']){
  const s=makeFractionSpec(mode,d);assert.equal(s.whole,WHOLE_ML);
  assert.ok(s.capacities.every((c,j)=>Number.isInteger(c)&&c===s.whole*s.fractions[j][0]/s.fractions[j][1]&&(s.initial[j]===0||s.initial[j]===c)));
  if(mode!=='jug'){assert.ok(s.capacities.length>=9);assert.ok(new Set(s.capacities).size<s.capacities.length);}
  if(mode==='mix'){assert.equal(s.initial[0],0);assert.ok(s.initial.slice(1).every((v,j)=>v===s.capacities[j+1]));assert.equal(s.required.amounts.reduce((a,b)=>a+b,0),s.goals[0]);}
 }
 const ctx=context(8.5),a=apparatus(ctx,'cam','Bruchzylinder',[0,0,-5,0]),m=liquidStation(a,{spec:makeFractionSpec('mix',1)});
 for(const v of m.vessels){
  assert.ok(ctx.engine.validObject(v.group),'Gefäss steht kollisionsfrei');
  assert.ok(Math.abs(v.h-heightForML(v.capacity))<1e-9);
  const shell=v.group.children.find(x=>x.geometry?.type==='CylinderGeometry'&&Math.abs(x.geometry.parameters.radiusTop-INNER_RADIUS-.007)<1e-6);
  assert.ok(shell);assert.equal(shell.geometry.parameters.radiusBottom,shell.geometry.parameters.radiusTop);
  const prints=[],plates=[];v.group.traverse(n=>{if(n.userData.caption)prints.push(n);if(n.geometry?.type==='PlaneGeometry')plates.push(n);});assert.equal(prints.length,1);assert.equal(plates.length,0);
  for(const p of [V(3,1.7,-3.5),V(-3,2.1,-4.3),V(0,2.7,-3.8)]){
   ctx.engine.camera.position.copy(p);v.faceViewer();const pos=v.badge.mesh.getWorldPosition(V()),normal=V(0,0,1).applyQuaternion(v.badge.mesh.getWorldQuaternion(new T.Quaternion())),dir=p.clone().sub(pos);dir.y=0;assert.ok(normal.dot(dir.normalize())>.999,'Bruchaufdruck ist auf der Glasrundung zum Spieler gedreht');assert.equal(v.badge.mesh.geometry.type,'CylinderGeometry');assert.equal(v.badge.mesh.material.transparent,true);assert.equal(v.badge.mesh.userData.fraction,v.caption);
  }
 }
});
function runTransfer(m,e,src,dst,kind){
 assert.ok(m.begin(src,dst,kind),kind+' beginnt');for(let i=0;i<900&&m.flow;i++){m.update(.025);assert.ok(e.validObject(src.group),kind+' freier Weg');}
 assert.equal(m.flow,null,kind+' Ende trotz zweireihigem Gefässregal');
}
test('Bruchlabor: gefüllte Auswahlgefässe in zwei Reihen mit Distraktoren tatsächlich umgiessen und lösen',()=>{
 for(let d=0;d<3;d++){
  const ctx=context(8.5,d),a=apparatus(ctx,'mix','Mischen',[0,0,-5,0]),spec=makeFractionSpec('mix',d),m=liquidStation(a,{spec}),e=ctx.engine;
  const receiver=m.vessels[0],sources=m.vessels.slice(1),chosen=[];
  for(const amount of spec.required.amounts){const v=sources.find(x=>x.capacity===amount&&!chosen.includes(x));assert.ok(v);chosen.push(v);}
  const before=sources.reduce((n,v)=>n+v.volume,0);
  chosen.forEach(v=>runTransfer(m,e,v,receiver,'pour'));
  m.update(.02);assert.ok(m.isSolved());assert.ok(ctx.completed.has('mix'));assert.equal(Math.round(receiver.volume),spec.goals[0]);
  assert.ok(Math.abs(m.vessels.reduce((s,v)=>s+v.volume,0)-before)<.001);
  assert.ok(sources.filter(v=>!chosen.includes(v)).every(v=>Math.abs(v.volume-v.capacity)<.001));
 }
});
test('Restmengenlabor: richtiger leerer Messzylinder nimmt den Subtrahenden auf',()=>{
 for(let d=0;d<3;d++){
  const ctx=context(8.5,d),a=apparatus(ctx,'subtract','Rest',[0,0,-5,0]),spec=makeFractionSpec('subtract',d),m=liquidStation(a,{spec});
  const src=m.vessels[0],dst=m.vessels.find((v,i)=>i>0&&v.capacity===spec.subtraction.amount);
  assert.ok(dst);runTransfer(m,ctx.engine,src,dst,'pour');m.update(.02);
  assert.ok(m.isSolved());assert.ok(ctx.completed.has('subtract'));assert.equal(Math.round(src.volume),spec.subtraction.rest);
 }
});
test('Die vordere und hintere Zylinderreihe sind über die zum Spieler gerichteten Bruchaufdrucke anwählbar',()=>{
 const ctx=context(8.5),a=apparatus(ctx,'select','Auswahl',[0,0,-5,0]),m=liquidStation(a,{spec:makeFractionSpec('mix')}),e=ctx.engine;
 for(const v of m.vessels){
  const base=v.group.getWorldPosition(V());e.camera.position.set(base.x,1.7,-3.42);v.faceViewer();
  const p=v.badge.mesh.localToWorld(V(0,0,INNER_RADIUS+.010));look(e,p,e.camera.position.clone());
  const hit=e.aimTarget();assert.equal(hit?.object,v.group,'der sichtbare Glasaufdruck wählt den Zylinder '+v.caption);
  assert.ok(hit.distance<=e.interactionReach);
 }
});

// Real mousedown handlers with mocked DOM; no direct begin() calls.
function waterMouse(e,fn){
 const listeners={},doc=globalThis.document,win=globalThis.window;
 e.canvas={addEventListener(type,f){listeners[type]=f;}};e.audio.unlock=()=>{};
 globalThis.document={...doc,pointerLockElement:e.canvas,addEventListener(){}};
 globalThis.window={addEventListener(){}};e.bindInput();
 try{fn(button=>listeners.mousedown({button,preventDefault(){}}));}
 finally{globalThis.document=doc;globalThis.window=win;}
}
test('Level 1: Bruch-Eimerrätsel durch wirkliche Linksklicks, Mausbewegung und Rechtsklicks gelöst',()=>{
 for(const yaw of [0,Math.PI/2]){
  const ctx=context(8.5),a=apparatus(ctx,'jug','Bruchwerk',[0,0,-4.4,yaw]),m=liquidStation(a,{spec:{mode:'jug',whole:1200,capacities:[450,750],initial:[0,0],goals:[null,600],fractions:[[3,8],[5,8]],colors:[0,1]}}),e=ctx.engine,[small,big]=m.vessels;
  let audioStarts=0,audioStops=0;
  const node=()=>({connect(){},disconnect(){},frequency:{value:0},Q:{value:0},gain:{value:0}});
  e.audio.ctx={state:'running',sampleRate:8000,destination:{},
   createBuffer(_,n){const data=new Float32Array(n);return {getChannelData:()=>data};},
   createBufferSource(){return {...node(),start(){assert.ok(this.buffer.getChannelData(0).some(x=>Math.abs(x)>.01));audioStarts++;},stop(){audioStops++;this.onended?.();}};},
   createGain:node,createBiquadFilter:node};
  const g=m.g,world=p=>g.localToWorld(p.clone()),pos=v=>g.worldToLocal(v.group.getWorldPosition(V()));
  const frame=(n=1)=>{for(let i=0;i<n;i++){e.moveHeld();e.updateGravity(.025);m.update(.025);for(const v of m.vessels)assert.ok(e.validObject(v.group),'Festkörper kollisionsfrei');}};
  const aim=(p,eye)=>look(e,world(p),world(eye));
  waterMouse(e,click=>{
   function park(v){
    const other=m.vessels.find(w=>w.group===e.held);
    if(!other||other===v)return;
    const x=other===small?-.42:.42,from=g.worldToLocal(e.camera.position.clone()).x;
    for(let i=1;i<=25;i++){const p=from+(x-from)*i/25;aim(V(p,1.7,.65),V(p,1.7,1.43));frame();}
    aim(V(x,1.15,.45),V(x,1.7,1.43));frame(10);click(0);frame(25);
    assert.ok(!e.held,'Linksklick legt frei ab');
   }
   function grab(v){
    if(e.held===v.group)return;park(v);const p=pos(v);v.faceViewer();aim(p.clone().add(V(0,v.h*.55,v.h>.1?.11:.07)),V(p.x,1.7,p.z+1.05));
    assert.ok(e.pick()===v.group,'reales Glas anvisiert');click(0);assert.ok(e.held===v.group,'Linksklick greift');frame(3);
   }
   function action(v,target){
    grab(v);const q=target.p||pos(target),from=g.worldToLocal(e.camera.position.clone()).x,start=pos(v);
    for(let i=1;i<=25;i++){const x=from+(q.x-from)*i/25;aim(V(x,1.82,.65),V(x,1.7,1.43));frame();}
    assert.ok(e.held===v.group,'tragen statt Autopositionierung');assert.ok(pos(v).distanceTo(start)>.05,'Mausbewegung bewegt echtes Glas');
    const targetPos=target.p?target.p.clone():pos(target).add(V(0,target.h*.5,INNER_RADIUS*.8));
    aim(targetPos,V(q.x,1.7,Math.max(1.43,q.z+1.09)));frame(2);
    assert.ok(target.halo.visible,'Blauer Zielring vor Rechtsklick');assert.equal(target.halo.material.color.getHex(),0x46bfff);
    click(2);assert.ok(m.flow,'Mousedown-Rechtsklick startet den Wassertransfer');let seen=false;
    for(let i=0;i<500&&m.flow;i++){frame();seen||=m.stream.mesh.visible;}assert.ok(seen&&!m.flow,'Wasser fliesst und Vorgang endet');
   }
   action(big,m.tap);assert.equal(Math.round(big.volume),750);
   action(big,small);assert.equal(Math.round(big.volume),300);assert.equal(Math.round(small.volume),450);
   action(small,m.drain);assert.equal(small.volume,0);
   action(big,small);assert.equal(Math.round(small.volume),300);
   action(big,m.tap);assert.equal(Math.round(big.volume),750);
   action(big,small);assert.equal(Math.round(big.volume),600);assert.ok(m.isSolved());
   assert.ok(ctx.completed.has('jug'));assert.equal(audioStarts,6,'Wasserklang bei Füllen, Umgiessen und Entleeren');assert.equal(audioStops,6);
  });
 }
});
test('Bruchlabor: hinteres Gefäss tatsächlich greifen und zu vorderem Ziel tragen',()=>{
 const ctx=context(8.5),a=apparatus(ctx,'mix','Mix',[0,0,-5,0]),
 m=liquidStation(a,{spec:{mode:'mix',whole:1200,capacities:[1200,300,200,450,150,300,400,250,600],initial:[0,300,200,450,150,300,400,250,600],goals:[500,null,null,null,null,null,null,null,null],fractions:[[1,1],[1,4],[1,6],[3,8],[1,8],[1,4],[1,3],[5,24],[1,2]]}}),e=ctx.engine;
 const src=m.vessels[5],dst=m.vessels[0],g=m.g,world=p=>g.localToWorld(p.clone()),pos=v=>g.worldToLocal(v.group.getWorldPosition(V()));
 const frame=()=>{e.moveHeld();e.updateGravity(.025);m.update(.025);assert.ok(e.validObject(src.group));};
 waterMouse(e,click=>{
  const p=pos(src);look(e,world(p.clone().add(V(0,src.h*.5,.11))),world(V(p.x,1.7,1.54)));assert.ok(e.pick()===src.group);
  click(0);assert.ok(e.held===src.group);for(let i=0;i<12;i++)frame();
  const q=pos(dst);for(let i=1;i<=30;i++){const x=p.x+(q.x-p.x)*i/30;look(e,world(V(x,2.0,.90)),world(V(x,1.7,1.54)));frame();}
  look(e,world(q.clone().add(V(0,dst.h*.55,.11))),world(V(q.x,1.7,1.54)));frame();
  assert.ok(dst.halo.visible);click(2);assert.ok(m.flow);for(let i=0;i<500&&m.flow;i++)frame();
  assert.equal(m.flow,null);assert.equal(Math.round(dst.volume),300);assert.equal(src.volume,0);
 });
});
test('Tutorial: Tafeln, Körper und Flächen an den Originaltischen tatsächlich greifen und einsetzen',()=>{
 for(let run=0;run<3;run++){
  const ctx=Object.assign(context(14,run),{tutorialLayout:TUTORIAL_LAYOUT,tutorial:false,isTutorial:true},createTaskProgress(tutorialSteps.map(x=>x.id))),r=buildTutorial(ctx),e=ctx.engine;
  const put=(g,obj,x,y,z)=>{
   const p=g.worldToLocal(e.bounds(obj).getCenter(V()));
   look(e,e.bounds(obj).getCenter(V()),g.localToWorld(V(p.x,1.7,1.65)));
   e.grab(obj);assert.ok(e.held===obj,'Griff: '+obj.name);
   const N=Math.max(1,Math.ceil(Math.abs(x-p.x)/.25));
   for(let j=1;j<=N;j++){const xx=p.x+(x-p.x)*j/N;look(e,g.localToWorld(V(xx,1.72,.54)),g.localToWorld(V(xx,1.7,1.65)));e.moveHeld();assert.ok(e.held===obj,'Tragen: '+obj.name);}
   look(e,g.localToWorld(V(x,y,z)),g.localToWorld(V(x,1.7,1.55)));
   e.moveHeld();e.placeHeld('left');assert.ok(e.held===null,'Einrasten: '+obj.name);assert.ok(e.validObject(obj),'Kollision: '+obj.name);
  };
  const m=r.mental,solution=[];let rest=m.target;
  for(const p of [...m.pieces].sort((a,b)=>b.value-a.value))if(p.value<=rest){solution.push(p);rest-=p.value;if(!rest)break;}
  assert.equal(rest,0);
  solution.forEach((p,i)=>{const s=m.slots[i];put(m.g,p.obj,...s.p);for(let k=0;k<35;k++)ctx.updates.forEach(fn=>fn(.016));});
  for(let k=0;k<500;k++)ctx.updates.forEach(fn=>fn(.016));
  assert.ok(ctx.completed.has('balance'));assert.equal(m.angle,0);
  assert.equal(ctx.completed.size,1);assert.ok(ctx.require('video'));
  const n=r.numbers,nums=[...n.cards].sort((a,b)=>a.id-b.id);
  nums.forEach((p,i)=>{put(n.g,p.root,(i-2)*.94,1.63,-.47);assert.ok(i===4||!ctx.completed.has('numbers'));});
  assert.ok(ctx.completed.has('numbers'));
  const b=r.bodies;
  b.names.forEach((s,i)=>{const o=b.bodies.find(q=>q.userData.tutorialBody===s.id);put(b.g,o,(i-2.5)*.92,1.35,-.54);assert.ok(i===5||!ctx.completed.has('bodies'));});
  assert.ok(ctx.completed.has('bodies'));
  const f=r.shapes;
  const projector=new HologramProjector(e,{position:V(...GEOMETRY_LAYOUT.projector),yaw:GEOMETRY_LAYOUT.projectorYaw,table:false,scale:GEOMETRY_LAYOUT.projectorScale});
  for(const card of f.cards){assert.equal(card.root.children.length,1,'Kein rechteckiger Träger');assert.equal(card.root.children[0].geometry.type,'ShapeGeometry');assert.equal(card.root.children[0].geometry.boundingBox.getSize(V()).z,0,'Exakt null Dicke');assert.ok(e.bounds(card.root).getSize(V()).x<1e-10);projector.addExistingBody(card.root,card.id,()=>ctx.completed.has('shapes'));}
  f.shapes.forEach((s,i)=>{const p=f.cards.find(q=>q.id===s.id);put(f.g,p.root,(i-3)*.84,1.42,-.47);assert.ok(i===6||!ctx.completed.has('shapes'));});
  assert.ok(ctx.completed.has('shapes'));
  // Erst nach vollständiger Zuordnung werden die Flächen ausleihbar.
  projector.update(.016);
  const item=projector.bodyItems.find(x=>x.kind==='circle'),home=item.home.clone();
  const start=f.g.localToWorld(V(f.g.worldToLocal(home.clone()).x,1.7,1.55));
  look(e,home,start);assert.equal(e.pick(),item.body);e.grab(item.body);assert.equal(e.held,item.body);
  const end=projector.pos.clone().add(V(0,1.7,-1.1)),N=Math.ceil(start.distanceTo(end)/.18);
  for(let j=1;j<=N;j++){const pos=start.clone().lerp(end,j/N),dir=end.clone().sub(start).normalize();look(e,pos.clone().add(dir),pos);e.moveHeld();assert.equal(e.held,item.body);}
  look(e,projector.pos.clone().add(V(0,1.4,0)),end);e.moveHeld();projector.update(.016);assert.ok(projector.target.visible);e.placeHeld('left');assert.equal(projector.body,item);assert.ok(projector.model.planar);assert.equal(e.held,null);
  // Greifen von realistischer Augenhöhe, nicht aus dem Projektionszentrum.
  const view=projector.display.localToWorld(V(0,-1.38,0));look(e,view,end);assert.equal(e.pick(),projector.display);projector.retrieve();assert.equal(e.held,item.body);assert.equal(projector.model,null);e.placeHeld('right');assert.equal(e.held,null);assert.ok(item.body.position.distanceTo(home)<1e-7);assert.ok(ctx.completed.has('shapes'));assert.equal(f.assigned.filter(Boolean).length,7);
 }
});

import {SEQUENCE_TYPES,makeSequence,validateSequence,sequenceStation} from '../levels/number-sequences.js';
test('Zahlenreihen: 1’080 zufällige Sätze mit eindeutigen Karten und korrekten Regeln',()=>{
 for(let d=0;d<3;d++)for(const [kind] of SEQUENCE_TYPES)for(let i=0;i<40;i++){
  const s=makeSequence(kind,d),v=s.values,delta=v.slice(1).map((n,j)=>n-v[j]);
  assert.equal(v.length,7);assert.equal(s.options.length,6);assert.equal(new Set(s.options).size,6);
  assert.deepEqual(s.shown,v.slice(0,5));assert.deepEqual(s.answers,v.slice(5));
  assert.ok(s.answers.every(n=>s.options.includes(n)));
  assert.ok(validateSequence(s,s.answers.map(value=>({value}))));
  assert.equal(validateSequence(s,[{value:s.answers[1]},{value:s.answers[0]}]),false);
  if(kind==='plus'||kind==='minus'){assert.equal(new Set(delta).size,1);assert.ok(kind==='plus'?delta[0]>0:delta[0]<0);}
  if(kind==='growing'||kind==='growingDown')assert.ok(delta.slice(1).every((n,j)=>Math.abs(n)>Math.abs(delta[j])));
  if(kind==='fibonacci'){assert.ok(v[0]>5&&v[1]>5);assert.ok(v.slice(2).every((n,j)=>n===v[j]+v[j+1]));}
  if(kind==='squares')assert.ok(v.every(n=>Number.isInteger(Math.sqrt(n))));
  if(kind==='alternating'){assert.equal(v[1]/v[0],v[3]/v[2]);assert.equal(v[2]-v[1],v[4]-v[3]);}
 }
});
test('Alle neun Zahlenreihenstationen: Fehlkarte korrigieren, tatsächlich greifen und einrasten',()=>{
 for(const [kind] of SEQUENCE_TYPES){
  const ctx=context(14),a=apparatus(ctx,'folge-'+kind,'Reihe',[0,0,-5,0]),m=sequenceStation(a,kind),e=ctx.engine,g=a.g;
  function put(piece,i){
   const from=piece.obj.getWorldPosition(V()),near=g.worldToLocal(from.clone());
   look(e,from,g.localToWorld(V(near.x,1.7,1.55)));e.grab(piece.obj);assert.equal(e.held,piece.obj);
   const p=m.slots[i].p,target=g.localToWorld(V(...p));look(e,target,g.localToWorld(V(p[0],1.7,1.60)));
   e.moveHeld();e.placeHeld('left');assert.equal(e.held,null);assert.equal(m.placed[i],piece);
  }
  put(m.pieces.find(p=>p.value===m.spec.answers[1]),0);
  ctx.updates.forEach(fn=>fn(.016));assert.ok(!ctx.completed.has(a.id));
  put(m.pieces.find(p=>p.value===m.spec.answers[1]),1);
  put(m.pieces.find(p=>p.value===m.spec.answers[0]),0);
  ctx.updates.forEach(fn=>fn(.016));assert.ok(ctx.completed.has(a.id),kind);
 }
});
