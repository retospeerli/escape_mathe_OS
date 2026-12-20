import test from 'node:test';
import assert from 'node:assert/strict';
import {LabEngine,THREE as T,box} from '../core/lab-engine.js';
import {buildSoma} from '../levels/soma-room.js';
import {PIECES,assemblyPath,normalize,shapeKey} from '../core/soma-model.js';
import {table,card,V} from '../core/stations3d.js';

function engine(){
 const e=Object.create(LabEngine.prototype);
 e.scene=new T.Scene();e.levelRoot=new T.Group();e.scene.add(e.levelRoot);
 e.objects=new Map();e.solids=new Set();e.falling=new Map();e.rotations=new Map();e.furniture=[];e.furnitureParts=[];
 e.roomHalf=8.5;e.interactionReach=2.4;e.ray=new T.Raycaster();e.pointer=new T.Vector2();
 e.camera=new T.PerspectiveCamera(62,1,.06,70);e.camera.rotation.order='YXZ';e.camera.position.set(7,1.7,7);e.mainTable=new T.Group();e.scene.add(e.mainTable);e.mainTable.add(box(3.8,.14,1.7,new T.MeshBasicMaterial(),0,.73,0));
 e.mainTableHalf={x:1.9,z:.85};e.mainTable.visible=false;
 e.audio={play(){}};e.state='playing';e.keys=new Set();e.yaw=0;e.pitch=0;
 return e;
}
const body=(e,x,y,z,w=1,h=1,d=1,options={})=>{const m=box(w,h,d,new T.MeshBasicMaterial(),x,y,z);e.register(m,{solid:true,...options});return m;};
const canvasMock=()=>{const canvas={};const context=new Proxy({canvas},{get:(o,k)=>k in o?o[k]:()=>{}});canvas.getContext=()=>context;return canvas;};
globalThis.document={createElement:canvasMock};
const near=(a,b)=>assert.ok(a.distanceTo(b)<1e-5,`expected ${b.toArray()}, got ${a.toArray()}`);

test('Schwerkraft: zwei fallende Körper bleiben aufeinander stehen, auch bei grossen Zeitschritten',()=>{
 const e=engine(),base=body(e,0,.5,0),a=body(e,0,3,0,1,1,1,{draggable:true}),b=body(e,0,5,0,1,1,1,{draggable:true});
 for(let i=0;i<60;i++){e.updateGravity(.25);assert.ok(e.validObject(a));assert.ok(e.validObject(b));}
 assert.ok(Math.abs(a.position.y-1.5)<1e-6);assert.ok(Math.abs(b.position.y-2.5)<1e-6);
});
test('Kontinuierliche Bewegung: ein grosses Delta kann kein dünnes Hindernis überspringen',()=>{
 const e=engine(),a=body(e,-3,1,0),wall=body(e,0,1,0,.08,2,2);
 const moved=e.moveSolid(a,V(7,0,0));assert.ok(moved.x<3);assert.ok(e.validObject(a));near(a.position,V(-.54,1,0));
 assert.equal(e.snapDelta(a,V(2,0,0),true),false);
 assert.equal(e.tryPose(a,V(0,1,0)),false);
});
test('Auch nicht registrierte Gegenstände auf Tischen sind solide; Hilfsdarstellungen nicht',()=>{
 const e=engine(),a=body(e,-2,1,0),obstacle=box(.5,.5,.5,new T.MeshBasicMaterial(),0,1,0);e.levelRoot.add(obstacle);
 const ghost=box(1,1,1,new T.MeshBasicMaterial(),-1,1,0);ghost.userData.noCollider=true;e.levelRoot.add(ghost);
 e.moveSolid(a,V(4,0,0));near(a.position,V(-.75,1,0));assert.ok(e.validObject(a));
 obstacle.visible=false;e.moveSolid(a,V(2,0,0));near(a.position,V(1.25,1,0));
});
test('Rotation: Zwischenlagen werden auf Festkörper geprüft',()=>{
 const e=engine(),a=body(e,0,2,0,2,.3,.3,{draggable:true,rotatable:true,rotationStep:90});
 // Hindernis bei 45 Grad, nicht in der Ausgangs- bzw. Endorientierung.
 const b=body(e,.65,2,-.65,.20,.5,.20);e.camera.position.set(0,1.7,2);e.held=a;
 assert.ok(e.validObject(a));assert.equal(e.rotate(a,'Q'),false);assert.equal(e.rotations.size,0);
 b.position.set(4,2,0);assert.equal(e.rotate(a,'Q'),true);for(let i=0;i<30;i++){e.updateRotations(.01);assert.ok(e.validObject(a));}
});
test('SOMA-Einzelvoxel statt massiver Hüllbox: Aussparungen bleiben frei',()=>{
 const e=engine(),g=new T.Group();g.add(box(.98,.98,.98,new T.MeshBasicMaterial(),0,1,0),box(.98,.98,.98,new T.MeshBasicMaterial(),1,1,0),box(.98,.98,.98,new T.MeshBasicMaterial(),0,2,0));e.register(g,{draggable:true});
 body(e,1,2,0,.98,.98,.98);assert.ok(e.validObject(g));
});
test('Bruchkarte ist solide, korrekt montiert und bleibt ohne Durchfallen in der Halterung',()=>{
 const e=engine(),g=table(e,0,0,0,'Test'),c=card(e,g,0,1.13,.28,1,2);
 assert.ok(e.validObject(c.group));const o=e.objects.get(c.group);assert.ok(o.solid);o.onGrab();e.held=c.group;
 assert.ok(c.mount(g.localToWorld(V(0,1.83,-.44))));e.held=null;
 const p=c.group.position.clone();for(let i=0;i<50;i++)e.updateGravity(.1);near(c.group.position,p);
});
// Einfügefolge in einem echten Spielraum, mit den tatsächlichen Voxel-Meshes,
// geprüften Drehungen sowie Snap- und Gravitationstest (ohne WebGL-Renderer).
for(const figure of ['cube','stairs','chair','bathtub','diamond'])test('SOMA '+figure+': reale Teile kollidieren, alle fünf können physisch eingefügt werden und bleiben fest',()=>{
 const e=engine();let won=false;const state=buildSoma({engine:e,updates:[],done:()=>{won=true;}},{figure});e.camera.position.set(7,1.7,7);
 const movable=[...e.objects.keys()].filter(o=>o.userData.part&&e.objects.get(o).draggable);
 assert.equal(movable.length,5);for(const obj of [...e.objects.keys()].filter(o=>o.userData.part))assert.ok(e.validObject(obj),obj.name+' kollidiert beim Start');
 // Alle freien Teile in separate freie Bereiche stellen; in der Spielwelt hebt
 // der Spieler sie beim Bauen oberhalb des Würfels an.
 const staged=new Set(movable);
 for(let i=0;i<movable.length;i++){const m=movable[i],o=e.objects.get(m),mounted=o.isMounted;o.isMounted=()=>staged.has(m)||mounted();assert.ok(e.tryPose(m,V(-5+i*2.2,2.65,3),new T.Quaternion()));}
 const dirs=[['Q',V(0,1,0)],['R',V(1,0,0)],['T',V(0,0,1)]],scale=Math.max(...state.target.dims)>4?.42:.50,origin=V(-(state.target.dims[0]-1)*scale/2,scale/2+.045,-(state.target.dims[2]-1)*scale/2);
 for(const {id,dir} of assemblyPath(state.assemblySolution,state.fixed)){
  const m=movable.find(m=>m.userData.part===id),p=PIECES.find(p=>p.id===id),cells=normalize(p.cells),goal=state.assemblySolution[id],o=e.objects.get(m);
  staged.delete(m);o.onGrab();e.held=m;
  // Orientiere in einem freien Bereich in Reichweite.
  e.camera.position.set(m.position.x,1.7,m.position.z+1.55);
  const queue=[[new T.Quaternion(),[]]],seen=new Set();let path;
  while(queue.length){const [q,seq]=queue.shift(),coords=cells.map(c=>V(...c).applyQuaternion(q).toArray().map(Math.round)),key=shapeKey(coords);if(key===shapeKey(goal.cells)){path=seq;break;}if(seen.has(key))continue;seen.add(key);for(const [k,axis] of dirs)queue.push([new T.Quaternion().setFromAxisAngle(axis,Math.PI/2).multiply(q),[...seq,k]]);}
  assert.ok(path);for(const k of path){assert.ok(e.rotate(m,k),'Drehung '+id);e.updateRotations(.3);}
  const coords=cells.map(c=>V(...c).applyQuaternion(m.quaternion).toArray().map(Math.round)),mins=[0,1,2].map(k=>Math.min(...coords.map(c=>c[k])));
  const final=origin.clone().add(V(...goal.anchor).multiplyScalar(scale)).sub(V(...mins).multiplyScalar(scale));
  // Einführweg von ausserhalb des 3×3-Rasters (kein Körper im Weg).
  e.camera.position.set(7,1.7,7);assert.ok(e.tryPose(m,final.clone().add(V(...dir).multiplyScalar(Math.max(...state.target.dims)*scale)),m.quaternion),'Anfahrt '+id);
  const moved=e.moveSolid(m,final.clone().sub(m.position));near(m.position,final);assert.ok(e.validObject(m));assert.ok(o.onHeldPlace(m,e),'Einrasten '+id);e.held=null;
  const before=m.position.clone();for(let j=0;j<30;j++)e.updateGravity(.04);near(m.position,before);assert.ok(e.validObject(m));
 }
 assert.ok(won);assert.equal(Object.keys(state.placements).length,7);
});
test('Puzzle-Greifziel nutzt dieselbe Festkörperphysik wie normales Tragen',()=>{
 const e=engine(),a=body(e,-2,1,0,1,1,1,{draggable:true,carryTarget:()=>V(2,1,0)});
 body(e,0,1,0,.1,2,2);e.held=a;e.camera.position.set(-2,1.7,1.6);
 e.moveHeld();assert.ok(a.position.x<=-.55+1e-6);assert.ok(e.validObject(a));
});
test('Auch Spielerbewegung stoppt vor einem freistehenden Körper',()=>{
 const e=engine();body(e,0,1,-1,1,2,1);
 e.camera.position.set(0,1.7,1);e.doorOpen=false;e.doorShiftZ=0;e.motion={forward:0,back:0,left:0,right:0,look:0};e.keys.add('KeyW');
 for(let i=0;i<20;i++)e.movePlayer(.05);
 assert.ok(e.camera.position.z>=-.5+.22-1e-6);
});

test('SOMA-Teil wird frei abgelegt, ohne Rücksprung oder Orientierungsreset',()=>{
 const e=engine();const state=buildSoma({engine:e,updates:[],done:()=>{}});
 const m=[...e.objects.keys()].find(o=>o.userData.part&&e.objects.get(o).draggable),o=e.objects.get(m);
 const start=m.position.clone();assert.equal(o.onCancelCarry,undefined);
 assert.ok(e.tryPose(m,V(4,1.2,2),new T.Quaternion().setFromAxisAngle(V(0,1,0),Math.PI/2)));
 e.camera.position.set(4,1.7,3.6);o.onGrab();e.held=m;
 const q=m.quaternion.clone(),p=m.position.clone();assert.equal(o.onHeldPlace(),undefined);
 assert.equal(e.drop(m,o),true);e.held=null;
 for(let i=0;i<100;i++)e.updateGravity(.05);
 assert.ok(m.position.distanceTo(start)>1);assert.ok(Math.abs(m.position.x-p.x)<1e-6);assert.ok(Math.abs(m.position.z-p.z)<1e-6);
 assert.ok(m.quaternion.angleTo(q)<1e-6);assert.ok(e.validObject(m));assert.ok(!state.placements[m.userData.part]);
});

import {buildTutorial,tutorialSteps,searchResearch,TUTORIAL_NUMBERS,MENTAL,MULTIPLE_CHOICE} from '../levels/tutorial-room.js';
test('Tutorial: 9 Schritte, Recherche, SOMA zuletzt, sämtliche beweglichen Objekte starten kollisionsfrei',()=>{
 const e=engine(),completed=new Set(),ctx={engine:e,updates:[],completed,feedback(){},require:()=>true,done:id=>completed.add(id),askText(){}};
 const room=buildTutorial(ctx);e.camera.position.set(0,1.7,4.35);
 assert.deepEqual(tutorialSteps.map(s=>s.id),['video','pc','numbers','bodies','shapes','mental','mc','tangram','soma']);
 assert.equal(searchResearch('Würfel')[0].id,'cube');assert.equal(searchResearch('etwas Unbekanntes').length,0);
 assert.equal(room.numbers.cards.length,5);assert.equal(room.bodies.bodies.length,6);assert.equal(room.shapes.cards.length,7);
 assert.equal(e.mainTable.visible,false);
 for(const [o,opt] of e.objects)if(opt.draggable)assert.ok(e.validObject(o),o.name+' kollidiert beim Start');
});
test('Tutorial: Zahlen, Körper und Flächen werden über die physische Halterung gelöst',()=>{
 const e=engine(),completed=new Set();let question;
 const ctx={engine:e,updates:[],completed,feedback(){},require:()=>true,done:id=>completed.add(id),askText:(title,q,check)=>{question={q,check};}};
 const room=buildTutorial(ctx);
 const look=(v,side)=>{e.camera.position.set(side,1.7,v.z);const d=v.clone().sub(e.camera.position).normalize();e.yaw=Math.atan2(-d.x,-d.z);e.pitch=Math.asin(d.y);e.applyView();};
 function insert(obj,g,x,y,side,z=-.47){
  look(e.bounds(obj).getCenter(V()),side);e.grab(obj);assert.equal(e.held,obj,'greifen '+obj.name);
  look(g.localToWorld(V(x,y,z)),side);const options=e.objects.get(obj);
  if(options.onHeldPlace(obj,e)!==true){e.moveHeld();assert.equal(options.onHeldPlace(obj,e),true,'einsetzen '+obj.name);}
  e.held=null;assert.ok(e.validObject(obj),obj.name+' nach Einrasten');
 }
 room.numbers.cards.slice().sort((a,b)=>a.id-b.id).forEach((c,i)=>insert(c.root,room.numbers.g,(i-2)*.94,1.63,-4.8));
 assert.ok(completed.has('numbers'));
 room.bodies.bodies.forEach(m=>{const i=room.bodies.names.findIndex(s=>s.id===m.userData.tutorialBody);insert(m,room.bodies.g,(i-2.5)*.92,1.63,-4.8,-.54);});
 assert.ok(completed.has('bodies'));
 room.shapes.cards.forEach(c=>{const i=room.shapes.shapes.findIndex(s=>s.id===c.id);insert(c.root,room.shapes.g,(i-3)*.84,1.42,4.8);});
 assert.ok(completed.has('shapes'));
 e.objects.get(room.mental.p.mesh).onClick();assert.equal(question.q,MENTAL.question+' = ?');assert.equal(question.check('4'),false);assert.equal(question.check(String(MENTAL.answer)),true);assert.ok(completed.has('mental'));
 e.objects.get(room.multiple.buttons[0].group).onClick();assert.ok(!completed.has('mc'));e.objects.get(room.multiple.buttons[MULTIPLE_CHOICE.answer].group).onClick();assert.ok(completed.has('mc'));
});

import {buildTangram} from '../levels/tangram-room.js';
import {FIGURES,area,overlap,fits,TANGRAM_PARTS} from '../core/tangram-model.js';
import {buildJugs,jugRounds,jugStep,jugTransfer} from '../levels/jugs-room.js';
test('Tangram: echte 7-Teil-Umrisse, freie geometrische Belegung statt Teil-ID',()=>{
 for(const f of Object.values(FIGURES)){
  assert.equal(f.polys.reduce((sum,p)=>sum+area(p),0),16);
  for(let i=0;i<7;i++){assert.equal(area(f.polys[i]),area(TANGRAM_PARTS[i].poly));assert.ok(fits(f.polys[i],f.polys,f.polys.filter((_,j)=>i!==j)));}
 }
 // Zwei gleich grosse Dreiecke können ihre Plätze tauschen.
 assert.equal(area(TANGRAM_PARTS[3].poly),area(TANGRAM_PARTS[5].poly));
 assert.ok(fits(FIGURES.square.polys[5],FIGURES.square.polys,[]));
 assert.ok(!fits(FIGURES.square.polys[5],FIGURES.square.polys,[FIGURES.square.polys[5]]));
});
test('Tangram: jeder Umriss lässt sich mit allen sieben realen Festkörpern belegen; keine Einzelteil-Bestätigung',()=>{
 for(const figure of Object.keys(FIGURES)){
  const e=engine(),completed=[],sounds=[];e.audio.play=x=>sounds.push(x);
  const r=buildTangram({engine:e,updates:[],done:x=>completed.push(x),require:()=>true},{figure});
  for(const p of r.pieces)assert.ok(e.validObject(p.mesh),figure+' Start '+p.id);
  const nearSet=(a,b)=>a.every(p=>b.some(q=>p.distanceTo(q)<1e-7));
  const centroid=poly=>poly.reduce((a,p)=>[a[0]+p[0]/poly.length,a[1]+p[1]/poly.length],[0,0]);
  for(const [i,p] of r.pieces.entries()){
   const target=r.polys[figure==='square'?({0:1,1:0,3:5,5:3}[i]??i):i],c=centroid(target),dest=V(c[0]*r.scale,.045+.095/2,c[1]*r.scale),points=target.map(([x,z])=>V(x*r.scale,0,z*r.scale));
   let q;
   for(const flip of [0,Math.PI])for(let angle=0;angle<8;angle++){
    const qq=new T.Quaternion().setFromAxisAngle(V(0,1,0),angle*Math.PI/4).multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),flip));
    const actual=p.loc.map(([x,z])=>V(x,0,z).applyQuaternion(qq).add(V(dest.x,0,dest.z)));
    if(nearSet(actual,points))q=qq;
   }
   assert.ok(q,figure+' Ausrichtung '+p.id);
   const o=e.objects.get(p.mesh);assert.ok(o.onGrab());e.held=p.mesh;
   assert.ok(e.tryPose(p.mesh,dest.clone().add(V(0,.65,0)),q),figure+' Anfahrt '+p.id);
   assert.equal(o.onHeldPlace(),true,figure+' Rasterplatz '+p.id);
   e.held=null;assert.ok(e.validObject(p.mesh),figure+' gültig '+p.id);
   if(i<6)assert.deepEqual(completed,[]);
  }
  assert.deepEqual(completed,['tangram']);assert.ok(!sounds.includes('confirm'));
  // Nach dem einmaligen Abschluss bleiben alle Teile beweglich.
  const p=r.pieces.at(-1),o=e.objects.get(p.mesh),pos=p.mesh.position.clone(),q=p.mesh.quaternion.clone();
  assert.ok(o.onGrab());assert.equal(r.placed.size,6);e.held=p.mesh;
  assert.ok(e.tryPose(p.mesh,pos.clone().add(V(0,.4,0)),q));assert.equal(o.onHeldPlace(),true);e.held=null;
  assert.deepEqual(completed,['tangram']);
 }
});
test('Tangram: schräg aneinanderliegende Körper berühren sich; echte Überschneidung blockiert',()=>{
 const e=engine(),r=buildTangram({engine:e,updates:[],done(){}},{figure:'square'}),a=r.pieces[0],b=r.pieces[1];
 const point=(poly)=>poly.reduce((p,q)=>[p[0]+q[0]/poly.length,p[1]+q[1]/poly.length],[0,0]);
 const x=point(r.polys[0]),z=point(r.polys[1]),q=new T.Quaternion(),y=.045+.095/2;
 assert.ok(e.tryPose(a.mesh,V(x[0]*r.scale,y,x[1]*r.scale),q));
 assert.ok(e.tryPose(b.mesh,V(z[0]*r.scale,y,z[1]*r.scale),q));
 assert.ok(!e.tryPose(b.mesh,V((z[0]+.2)*r.scale,y,(z[1]-.2)*r.scale),q));
});
test('Körper/Flächen: auch falsche Belegung möglich; Fehler erst nach vollständigem Satz',()=>{
 const e=engine(),messages=[],sounds=[],completed=new Set();e.audio.play=x=>sounds.push(x);
 const r=buildTutorial({engine:e,updates:[],completed,require:()=>true,feedback:m=>messages.push(m),done:id=>completed.add(id),askText(){}});
 const look=(v,side)=>{e.camera.position.set(side,1.7,v.z);const d=v.clone().sub(e.camera.position).normalize();e.yaw=Math.atan2(-d.x,-d.z);e.pitch=Math.asin(d.y);e.applyView();};
 function put(obj,g,x,y,side,z){
  look(e.bounds(obj).getCenter(V()),side);e.grab(obj);assert.equal(e.held,obj);
  look(g.localToWorld(V(x,y,z)),side);const o=e.objects.get(obj);if(o.onHeldPlace()!==true){e.moveHeld();assert.equal(o.onHeldPlace(),true);}
  e.held=null;assert.ok(e.validObject(obj));
 }
 const B=r.bodies;for(let i=0;i<6;i++){const m=B.bodies[i],correct=B.names.findIndex(n=>n.id===m.userData.tutorialBody),k=(correct+1)%6;put(m,B.g,(k-2.5)*.92,1.63,-4.8,-.54);if(i<5){assert.ok(!sounds.includes('error'));assert.ok(!sounds.includes('confirm'));}}
 assert.ok(sounds.includes('error'));assert.ok(!completed.has('bodies'));
 sounds.length=0;const S=r.shapes;
 for(let i=0;i<7;i++){const c=S.cards[i],correct=S.shapes.findIndex(n=>n.id===c.id),k=(correct+1)%7;put(c.root,S.g,(k-3)*.84,1.42,4.8,-.47);if(i<6){assert.ok(!sounds.includes('error'));assert.ok(!sounds.includes('confirm'));}}
 assert.ok(sounds.includes('error'));assert.ok(!completed.has('shapes'));
});
test('Eimer: tatsächliche Position am Hahn, Kippen in den Ausguss und ins Prüfgefäss, keine Mengenanzeige',()=>{
 const e=engine(),g=table(e,0,0,0,'Wasser'),sounds=[];e.audio.play=x=>sounds.push(x);e.camera.position.set(0,1.7,3.5);
 const room=buildJugs({engine:e,updates:[],done(){},timers:new Set(),active:false},g),A=room.vessels[0],B=room.vessels[1],C=room.vessels[2];
 for(const v of room.vessels)assert.ok(e.validObject(v.root),v.root.name);
 const q=new T.Quaternion();assert.ok(e.tryPose(A.root,V(room.tap.x,.8,room.tap.z),q));
 for(let i=0;i<30;i++)room.update(.05);assert.deepEqual(room.values,[4,0,0]);
 // Hahn verlassen, B darunter tatsächlich abstellen.
 assert.ok(e.tryPose(A.root,V(-1.1,.803,.49),q));assert.ok(e.tryPose(B.root,V(room.tap.x,.8,room.tap.z),q));
 for(let i=0;i<30;i++)room.update(.05);assert.deepEqual(room.values,[4,7,0]);
 // A über den sichtbaren Ausguss halten und kippen; das Wasser fliesst ab.
 const tilt=new T.Quaternion().setFromAxisAngle(V(1,0,0),Math.PI/2);
 assert.ok(e.tryPose(A.root,V(0,1.65,room.drain.z-A.height),tilt));e.held=A.root;
 for(let i=0;i<30;i++)room.update(.05);assert.deepEqual(room.values,[0,7,0]);e.held=null;
 assert.ok(e.tryPose(A.root,V(-1.1,.803,.49),q));
 // Gefäss B gezielt über A kippen; A wird randvoll, B enthält Rest.
 assert.ok(e.tryPose(B.root,V(-1.1,1.68,.49-B.height),tilt));e.held=B.root;
 for(let i=0;i<30;i++)room.update(.05);assert.deepEqual(room.values,[4,3,0]);
 // Exakt der Rest wird ins Prüfgefäss gegossen.
 assert.ok(e.tryPose(B.root,V(1.13,2.03,.49-B.height),tilt));
 for(let i=0;i<30;i++)room.update(.05);assert.deepEqual(room.values,[4,0,3]);assert.ok(!sounds.includes('confirm'));e.held=null;
 room.check();assert.ok(sounds.includes('confirm'));
});
import {buildFractions} from '../levels/fractions-room.js';
import {buildPrimes} from '../levels/primes-room.js';
test('Bruch- und Primzahlenlabor: zentrale Bauplatten und Tische ohne Kollision der beweglichen Objekte beim Start',()=>{
 for(const [n,build] of [[1,buildFractions],[2,buildPrimes]]){
  const e=engine(),ctx={engine:e,updates:[],done(){},require:()=>true,timers:new Set(),active:true,feedback(){}};
  build(ctx);
  if(n===1)buildTangram(ctx,{figure:'wing'});
  else{buildTangram(ctx,{figure:'step',center:[-2.4,0]});buildSoma(ctx,{figure:'stairs',center:[2.15,0],compact:true});}
  for(const [obj,o] of e.objects)if(o.draggable)assert.ok(e.validObject(obj),'Level '+n+' '+obj.name);
 }
});
import {buildCake,buildLiquid} from '../levels/fraction-experiments.js';
import {freshFactory} from '../core/run-variation.js';
import {SOMA_TARGETS} from '../core/soma-model.js';
test('Kuchenblech: zwei reale Kreissegmente ohne Überlappung einrasten, erst danach die Summe prüfen',()=>{
 const e=engine(),g=table(e,0,0,0,'Kuchen'),sounds=[],completed=[];e.audio.play=x=>sounds.push(x);let query;
 const ctx={engine:e,updates:[],done:x=>completed.push(x),timers:new Set(),active:false,feedback(){},askText:(title,q,check)=>query=check,fresh:(k,make)=>k==='f4'?[{D:8,a:2,b:2}]:make()};
 e.camera.position.set(0,1.7,2.2);
 const lab=buildCake(ctx,g),r=lab.rounds[0],a=lab.pieces[0],b=lab.pieces[1],dest=lab.center(),q=new T.Quaternion();
 for(const p of lab.pieces)assert.ok(e.validObject(p.mesh));
 const place=(p,rot)=>{const o=e.objects.get(p.mesh);o.onGrab();e.held=p.mesh;assert.ok(e.tryPose(p.mesh,dest.clone().add(V(0,.35,0)),rot));const found=o.onHeldPlace();e.held=null;return found;};
 assert.equal(place(a,q),true);assert.equal(lab.placed.size,1);assert.equal(place(b,q),undefined);assert.equal(lab.placed.size,1);assert.ok(!sounds.includes('confirm'));
 assert.equal(place(b,new T.Quaternion().setFromAxisAngle(V(0,1,0),-Math.PI/2)),true);assert.equal(lab.placed.size,2);
 assert.ok(e.validObject(a.mesh));assert.ok(e.validObject(b.mesh));
 e.objects.get(lab.board.mesh).onClick();assert.equal(query('4/8'),false);assert.equal(query('1/2'),true);assert.deepEqual(completed,['f4']);
});
for(const sub of [false,true])test('Flüssigkeit: '+(sub?'Subtraktion mit Rest':'Addition mit zwei Farbschichten')+' per physischem Kippen',()=>{
 const e=engine(),g=table(e,0,0,0,'Glas'),completed=[];let query;
 const ctx={engine:e,updates:[],done:x=>completed.push(x),timers:new Set(),active:false,feedback(){},askText:(title,q,check)=>query=check,fresh:(k,make)=>k==='f7'?[{D:4,a:sub?3:1,b:1,sub}]:make()};
 const lab=buildLiquid(ctx,g),dst=lab.vessels.at(-1),tilt=new T.Quaternion().setFromAxisAngle(V(1,0,0),Math.PI/2);
 e.camera.position.set(0,1.7,3);for(const v of lab.vessels)assert.ok(e.validObject(v.root),v.root.name);
 for(const v of lab.vessels.slice(0,-1)){
  const initial=v.root.position.clone(),q=v.root.quaternion.clone(),open=lab.opening(dst);
  // physisch oberhalb der Öffnung: tiefster Rand des gekippten Quellgefässes
  const pos=V(open.x,open.y+v.r+.13,open.z-v.height);
  assert.ok(e.tryPose(v.root,pos,tilt),'kippen '+v.root.name);e.held=v.root;
  for(let i=0;i<60;i++)lab.update(.04);
  e.held=null;assert.ok(e.tryPose(v.root,initial,q));assert.equal(lab.flow,null);
 }
 assert.equal(dst.layers.reduce((s,v)=>s+v.n,0),sub?1:2);
 if(sub)assert.equal(lab.vessels[0].layers[0].n,2);
 else assert.equal(new Set(dst.layers.map(l=>l.c)).size,2);
 e.objects.get(lab.board.mesh).onClick();assert.equal(query('2/4'),false);assert.equal(query('1/2'),true);assert.deepEqual(completed,['f7']);
});
test('Wechselnde Spielstarts: alle bewegten Objekte in Tutorial und Laboren kollisionsfrei',()=>{
 const fresh=freshFactory('test',null);
 for(let i=0;i<12;i++){
  for(const mode of ['tutorial','fractions','primes']){
   const e=engine(),ctx={engine:e,updates:[],done(){},require:()=>true,timers:new Set(),active:false,feedback(){},fresh,askText(){}};
   if(mode==='tutorial')buildTutorial(ctx);
   else if(mode==='fractions'){buildFractions(ctx);buildTangram(ctx,{figure:['cat','bird','square','wing','step'][i%5]});}
   else{buildPrimes(ctx);buildTangram(ctx,{figure:['cat','bird','square','wing','step'][i%5],center:[-2.4,0]});buildSoma(ctx,{figure:Object.keys(SOMA_TARGETS)[i%5],center:[2.15,0],compact:true});}
   e.camera.position.set(0,1.7,4.4);
   for(const [obj,opt] of e.objects)if(opt.draggable)assert.ok(e.validObject(obj),mode+' '+i+' '+obj.name);
  }
 }
});
test('Gleichwertige Brüche: drei physische Tafeln, drei Distraktoren, Auswertung erst vollständig',()=>{
 const e=engine(),sounds=[],completed=[];e.audio.play=x=>sounds.push(x);
 const task={target:[1,2],cards:[[1,3],[2,4],[1,2],[3,8],[4,8],[3,5]]};
 const ctx={engine:e,updates:[],done:x=>completed.push(x),timers:new Set(),active:false,feedback(){},fresh:(key,make)=>key==='f6'?[task]:make()};
 const eq=buildFractions(ctx).equal,g=eq.board.mesh.parent;
 function put(c,k){
  const obj=c.group,opt=e.objects.get(obj);opt.onGrab();e.held=obj;
  const pt=g.localToWorld(V((k-1)*.75,1.68,-.45));e.camera.position.copy(g.localToWorld(V((k-1)*.75,1.70,1.75)));
  const direction=pt.clone().sub(e.camera.position).normalize();e.yaw=Math.atan2(-direction.x,-direction.z);e.pitch=Math.asin(direction.y);e.applyView();
  if(opt.onHeldPlace()!==true){e.moveHeld();assert.equal(opt.onHeldPlace(),true);}
  e.held=null;
 }
 put(eq.cards[0],0);put(eq.cards[1],1);assert.ok(!sounds.includes('error'));assert.equal(completed.length,0);
 put(eq.cards[2],2);assert.ok(sounds.includes('error'));assert.equal(completed.length,0);
 const wrong=eq.cards[0];e.objects.get(wrong.group).onGrab();assert.ok(wrong.reset());
 put(eq.cards[4],0);assert.deepEqual(completed,['f6']);
});

test('Tangram-Bauplatte und Tangramteile sind für den Spieler durchlaufbar, für Gegenstände solide',()=>{
 const e=engine(),r=buildTangram({engine:e,updates:[],done(){}},{figure:'square'}),p=r.pieces.find(p=>p.id==='small1').mesh;
 // Ein Teil direkt auf den Laufweg legen; der Spieler geht über Brett und Teil hinweg.
 assert.ok(e.tryPose(p,V(0,.045+.095/2,0),new T.Quaternion()));
 e.camera.position.set(0,1.7,3.9);e.doorOpen=false;e.doorShiftZ=0;e.motion={forward:0,back:0,left:0,right:0,look:0};e.keys.add('KeyW');
 for(let i=0;i<40;i++)e.movePlayer(.05);
 assert.ok(e.camera.position.z< -3.5,'Laufweg blockiert: '+e.camera.position.z);
 // Beim Darüberstehen bleiben Greifen, Anheben und Drehen möglich.
 e.camera.position.set(0,1.7,0);const o=e.objects.get(p);
 assert.ok(o.onGrab());e.held=p;assert.ok(e.validObject(p));assert.ok(e.rotate(p,'Q'));e.updateRotations(.3);
 assert.ok(e.validObject(p));
 // Tangram ist trotzdem ein Festkörper für ein anderes Teil.
 const q=r.pieces.find(p=>p.id==='small2').mesh;assert.ok(!e.tryPose(q,p.position.clone(),p.quaternion.clone()));
});
test('SOMA-Spielerkollision bleibt unverändert, auch ohne Tangram-Spielerkollision',()=>{
 const e=engine();buildSoma({engine:e,updates:[],done(){}});
 const m=[...e.objects.keys()].find(o=>o.userData.part&&e.objects.get(o).draggable),b=e.bounds(m);
 const walking=e.obstacles(null,{player:false,walking:true});
 assert.ok(walking.some(o=>o.min.x>=b.min.x-1e-6&&o.max.x<=b.max.x+1e-6&&o.min.y>=b.min.y-1e-6&&o.max.y<=b.max.y+1e-6&&o.min.z>=b.min.z-1e-6&&o.max.z<=b.max.z+1e-6));
 assert.equal(e.walkThrough(m),false);
});
test('Tangram-Stapel: unteres Teil aufnehmen, verschieben und ablegen, ohne verklemmte Kollision',()=>{
 const e=engine(),r=buildTangram({engine:e,updates:[],done(){}},{figure:'square'});
 const a=r.pieces.find(p=>p.id==='small1').mesh,b=r.pieces.find(p=>p.id==='small2').mesh,q=new T.Quaternion();
 e.camera.position.set(3.8,1.7,5.05);
 assert.ok(e.tryPose(a,V(3.8,.095/2,4),q));assert.ok(e.tryPose(b,V(3.8,.095*1.5,4),q));
 const o=e.objects.get(a);assert.ok(o.onGrab());e.held=a;
 assert.ok(a.position.y>.25,'Unteres Teil konnte nicht anheben');assert.ok(e.validObject(a));assert.ok(e.validObject(b));
 const moved=e.moveSolid(a,V(1.05,0,0));assert.ok(moved.x>1,'Teil konnte nicht unter dem Stapel hervorgleiten');assert.ok(e.validObject(a));
 assert.equal(o.onHeldPlace(),undefined);assert.ok(e.drop(a,o));e.held=null;
 for(let i=0;i<40;i++)e.updateGravity(.05);
 assert.ok(e.validObject(a));assert.ok(e.validObject(b));assert.ok(Math.abs(e.bounds(a).min.y)<1e-5);assert.ok(Math.abs(e.bounds(b).min.y)<1e-5);
});
test('Tangram: eine bereits überlappende Fehlposition lässt sich wieder greifen und trennen',()=>{
 const e=engine(),r=buildTangram({engine:e,updates:[],done(){}},{figure:'square'});
 const a=r.pieces[0].mesh,b=r.pieces[1].mesh;
 e.camera.position.set(3.6,1.7,5.2);a.position.set(3.6,.095/2,4);b.position.copy(a.position);
 a.updateWorldMatrix(true,true);b.updateWorldMatrix(true,true);assert.ok(!e.validObject(a));
 const o=e.objects.get(a);assert.ok(o.onGrab());e.held=a;
 assert.ok(e.validObject(a));assert.ok(e.validObject(b));assert.ok(e.moveSolid(a,V(.5,0,0)).x>.49);
});
test('Grüner Tangram-Umriss: freie Randposition mit Kantenkontakt, ohne Bezug zur hinterlegten Lösung',()=>{
 const e=engine(),done=[],ctx={engine:e,updates:[],done:id=>done.push(id)},r=buildTangram(ctx,{figure:'square'}),p=r.pieces.find(p=>p.id==='small1');
 const o=e.objects.get(p.mesh),q=new T.Quaternion();
 assert.ok(o.onGrab());e.held=p.mesh;
 const x=2-.3333333333333333-.12,z=.23;
 assert.ok(e.tryPose(p.mesh,V(x*r.scale,.66,z*r.scale),q));const before=p.mesh.position.clone();
 r.updatePreview();assert.equal(r.preview.visible,true);near(p.mesh.position,before);
 assert.equal(r.preview.userData.noCollider,true);assert.equal(r.preview.userData.ignoreRay,true);
 const previewMidpoints=r.preview.children.filter(m=>m.visible).map(m=>m.position.clone());
 assert.equal(o.onHeldPlace(),true);assert.equal(r.preview.visible,false);e.held=null;
 const poly=r.placed.get(p.id);assert.ok(Math.abs(Math.max(...poly.map(p=>p[0]))-2)<1e-6);assert.ok(Math.abs(p.mesh.position.z/r.scale-z)<1e-6);
 const mids=poly.map((a,i)=>{const b=poly[(i+1)%poly.length];return V((a[0]+b[0])*r.scale/2,.045+.012,(a[1]+b[1])*r.scale/2);});
 assert.ok(mids.every(a=>previewMidpoints.some(b=>a.distanceTo(b)<1e-6)));assert.deepEqual(done,[]);
 // Dieselbe magnetische Position darf wieder aufgenommen werden.
 assert.ok(o.onGrab());assert.equal(r.placed.size,0);e.held=p.mesh;
 assert.ok(e.tryPose(p.mesh,V(4,.8,4),q));r.updatePreview();assert.equal(r.preview.visible,false);
});
test('Kantenfang an frei oder eingerastet liegenden Tangramteilen funktioniert ohne übereinstimmende Eckpunkte',()=>{
 for(const loose of [true,false]){
  const e=engine(),r=buildTangram({engine:e,updates:[],done(){}},{figure:'square'});
  const a=r.pieces.find(p=>p.id==='small1'),b=r.pieces.find(p=>p.id==='small2');
  const oa=e.objects.get(a.mesh),ob=e.objects.get(b.mesh),q=new T.Quaternion();
  assert.ok(oa.onGrab());e.held=a.mesh;
  const p=V(-r.scale/3,.045+.095/2,0);
  assert.ok(e.tryPose(a.mesh,p,q));
  if(!loose)assert.equal(oa.onHeldPlace(),true);
  e.held=null;
  const right=Math.max(...a.loc.map(([x])=>x+a.mesh.position.x))/r.scale;
  assert.ok(ob.onGrab());e.held=b.mesh;
  const rotation=new T.Quaternion().setFromAxisAngle(V(0,1,0),-Math.PI/2),z=.27;
  assert.ok(e.tryPose(b.mesh,V((right+1/3+.15)*r.scale,.66,z*r.scale),rotation));
  r.updatePreview();assert.equal(r.preview.visible,true);
  assert.equal(ob.onHeldPlace(),true);e.held=null;
  const poly=r.placed.get(b.id);
  assert.ok(Math.abs(Math.min(...poly.map(p=>p[0]))-right)<1e-6,'Teil hat nicht an Nachbarkante eingerastet');
  assert.ok(Math.abs(b.mesh.position.z/r.scale-z)<1e-6,'Teil wurde nicht entlang der Kante belassen');
 }
});

test('Alle drei Tutorials: Quadrat und Würfel bleiben bei wechselnden Aufgabensätzen fix',()=>{
 for(let c=0;c<3;c++)for(let i=0;i<4;i++){
  const e=engine(),ctx={engine:e,updates:[],done(){},require:()=>true,feedback(){},fresh:freshFactory('tutorial-fixed-'+c,null),askText(){}};
  const room=buildTutorial(ctx);
  assert.equal(room.tangram.figure,'square');assert.equal(room.soma.target,SOMA_TARGETS.cube);
  assert.equal(room.soma.fixed.length,2);
 }
});
test('Spieler kann eine bereits vorhandene Überlappung verlassen, aber nicht durch ein neues SOMA-Hindernis laufen',()=>{
 const e=engine();body(e,0,1,0,1,2,1);body(e,0,1,2,1,2,1);
 e.camera.position.set(0,1.7,.10);e.doorOpen=false;e.doorShiftZ=0;e.motion={forward:0,back:0,left:0,right:0,look:0};e.keys.add('KeyS');
 for(let i=0;i<35;i++)e.movePlayer(.05);
 assert.ok(e.camera.position.z>=.5+.22-1e-6);
 assert.ok(e.camera.position.z<=1.5-.22+1e-6);
});
test('Die volle Hüllbox einer Drehung blockiert den Spieler nicht, der echte Körper dagegen schon',()=>{
 const e=engine(),m=body(e,3,1,0,1,2,1);
 e.rotations.set(m,{owner:m,reserve:new T.Box3(V(-1,0,-1),V(4,2,1)),startParts:e.collisionBoxes(m)});
 e.camera.position.set(0,1.7,1.8);e.doorOpen=false;e.doorShiftZ=0;e.motion={forward:0,back:0,left:0,right:0,look:0};e.keys.add('KeyW');
 for(let i=0;i<30;i++)e.movePlayer(.05);
 assert.ok(e.camera.position.z< -1.5);
});
test('Gehaltenes Teil aus vorhandener Kollision trennen, ohne anderes Hindernis zu durchqueren',()=>{
 const e=engine(),m=body(e,0,.5,0,1,1,1,{draggable:true,carryAssist:true});
 const block=body(e,0,.5,0,1,1,1),wall=body(e,.95,2,0,.2,4,3);
 assert.ok(!e.validObject(m));assert.ok(e.recoverCarryOverlap(m));assert.ok(e.validObject(m));
 assert.ok(e.validObject(block));assert.ok(e.validObject(wall));
 e.carryMove(m,V(2,0,0));assert.ok(e.validObject(m));assert.ok(e.bounds(m).max.x<=.85+1e-6);
});
test('Rechtsklick während Drehung wird nach der Drehung ausgeführt; danach erneut greifen und loslassen',()=>{
 const e=engine();e.selectionBox={visible:false,box:new T.Box3()};
 const m=body(e,0,1,0,.6,.3,.3,{draggable:true,rotatable:true,rotationStep:90,carryAssist:true,carryTarget:()=>V(0,1,0)});
 e.camera.position.set(0,1.7,1.6);e.held=m;
 assert.ok(e.rotate(m,'Q'));e.placeHeld('right');assert.equal(e.held,m);assert.equal(e.pendingPlace.obj,m);
 e.updateRotations(.4);assert.equal(e.held,null);assert.equal(e.pendingPlace,null);assert.ok(e.falling.has(m));
 const q=m.quaternion.clone();e.grab(m);assert.equal(e.held,m);const pos=m.position.clone();
 assert.ok(e.releaseCarry());assert.equal(e.held,null);assert.equal(e.rotations.size,0);near(m.position,pos);assert.ok(m.quaternion.angleTo(q)<1e-6);
 for(let i=0;i<40;i++)e.updateGravity(.05);assert.ok(e.validObject(m));
});

// Die neuen Werkstätten werden durch die tatsächlichen Spiel-Callbacks
// gelöst (keine direkten Aufrufe von ctx.done zum Bestehen einer Station).
import {buildPrototype,stationInfo,correctNumber} from '../levels/prototype-room.js';
import {STATIONS,LEVEL_STATIONS} from '../core/prototype-tasks.js';
import {CAMPAIGNS} from '../config.js';
import {lcm as testLCM,prime as testPrime} from '../core/math.js';

function activate(e,b){assert.ok(b?.group,'3D-Bedienelement fehlt');e.objects.get(b.group).onClick(b.group,e);}
function tick(ctx,count=35){for(let i=0;i<count;i++)for(const fn of ctx.updates)fn(.05);}
function setDial(e,s,j,target){
 activate(e,s.buttons['Regler '+(j+1)]);
 const step=s.task.controls[j].step;
 for(let loops=0;!Number.isNaN(s.view[j])&&Math.abs(s.view[j]-target)>1e-8&&loops<2000;loops++){
  const diff=(target-s.view[j])/step,abs=Math.abs(diff),key=(diff>0?'+':'−')+(abs>=50?'50':abs>=10?'10':abs>=5?'5':'1');
  activate(e,s.buttons[key]);
 }
 assert.equal(s.view[j],target,'Regler muss den Sollwert erreichen');
}
function temperaturePath(start,goal){
 const seen=new Set([start]),q=[[start,[]]];
 while(q.length){const [n,steps]=q.shift();if(n===goal)return steps;for(const [v,k] of [[n+5,'+5 °C'],[n-8,'−8 °C']])if(v>=-80&&v<=60&&!seen.has(v)){seen.add(v);q.push([v,[...steps,k]]);}}
 throw Error('Temperatur nicht erreichbar');
}
function solveMachine(e,ctx,s,spec){
 if(spec.kind==='tiles'){
  assert.equal(s.pieces.length,4);
  for(const [j,p] of s.pieces.entries()){
   assert.ok(e.validObject(p.group),'Platte startet kollisionsfrei');
   const o=e.objects.get(p.group);o.onGrab();e.held=p.group;assert.ok(p.put(j),'Platte '+j+' kann kollisionsfrei montiert werden');e.held=null;
   assert.ok(e.validObject(p.group),'Platte nach Montage');
  }
 }else if(spec.kind==='grid'){
  for(const point of s.tasks[0].points){const cell=s.pads.get(point.join(','));e.camera.position.copy(cell.pad.getWorldPosition(V())).setY(1.7);cell.choose();}
  s.check();e.camera.position.set(0,1.7,-3);
 }else if(spec.kind==='net'){
  const t=s.tasks[0];activate(e,s.opt[(t.valid+1)%3]);activate(e,s.letters[t.letters.indexOf(t.opposite)]);s.check();tick(ctx);assert.equal(s.finished,false);
  activate(e,s.opt[t.valid]);s.check();tick(ctx);
 }else{
  for(let i=0;i<s.tasks.length;i++){
   assert.equal(s.round,i);
   const t=s.task;
   if(spec.kind==='balance'){
    activate(e,s.buttons['Prüfen']);assert.equal(s.success,false);
    for(let j=0;j<t.b;j++)activate(e,s.buttons['−1 beidseits']);
    for(let j=0;j<t.c;j++)activate(e,s.buttons['−x beidseits']);
    for(let j=0;j<t.x;j++)activate(e,s.buttons['x +']);
    activate(e,s.buttons['Prüfen']);
   }else if(spec.kind==='temperature'){
    activate(e,s.buttons['Prüfen']);assert.equal(s.success,false);
    for(const move of temperaturePath(t.start,t.target))activate(e,s.buttons[move]);
    activate(e,s.buttons['Prüfen']);
   }else if(t.controls){
    t.targets.forEach((target,j)=>setDial(e,s,j,target));activate(e,s.buttons['Prüfen']);
   }else{
    activate(e,s.buttons['✓']);assert.equal(s.success,false);
    for(const c of String(t.answer).replace('.',','))activate(e,s.buttons[c==='-'?'−':c]);
    activate(e,s.buttons['✓']);
   }
   assert.ok(s.success,s.id+' '+t.question);tick(ctx);
  }
 }
 assert.equal(s.finished,true,'Station vollständig gelöst '+s.id);
}
for(const campaign of CAMPAIGNS)for(const room of campaign.levels.filter(r=>LEVEL_STATIONS[r.module])){
 test('Prototyp '+campaign.name+' · '+room.name+': sämtliche physischen Stationen komplett lösbar',()=>{
  const e=engine(),completed=new Set();e.roomHalf=room.roomHalf;e.camera.position.set(0,1.7,-3);
  const ctx={engine:e,updates:[],done:id=>completed.add(id),feedback(){},active:false,timers:new Set(),difficulty:campaign.difficulty,fresh:freshFactory('test-'+room.word,null)};
  const stations=buildPrototype(ctx,room.module,campaign.difficulty),info=stationInfo(room.module);
  assert.equal(stations.length,info.length);
  for(let i=0;i<stations.length;i++){solveMachine(e,ctx,stations[i],STATIONS[info[i].key]);assert.ok(completed.has(info[i].id));}
  assert.deepEqual([...completed].sort(),info.map(x=>x.id).sort());
  // Prüfung auf nicht endliche Transformationen nach allen Animationen.
  e.levelRoot.updateMatrixWorld(true);e.levelRoot.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite),o.name));
 });
}
test('Neue Sieb- und Zugfahrplanstation reagieren auf richtige und falsche Lösungen',()=>{
 const e=engine(),solved=new Set();e.roomHalf=10.5;const ctx={engine:e,updates:[],done:x=>solved.add(x),feedback(){},active:false,timers:new Set(),difficulty:2,fresh:freshFactory('prime-machines',null)};
 const lab=buildPrimes(ctx);
 lab.sieve.check();assert.equal(solved.has('p6'),false);lab.sieve.toggle(1);for(const p of [2,3,5,7])lab.sieve.stamp(p);
 for(let n=1;n<=lab.sieve.limit;n++)assert.equal(lab.sieve.marked.has(n),!testPrime(n));
 lab.sieve.check();assert.ok(solved.has('p6'));
 for(const row of lab.train.ts){lab.train.check();assert.equal(lab.train.finished,false);lab.train.change(row.reduce(testLCM));lab.train.check();tick(ctx,35);}
 assert.ok(solved.has('p7'));
});
test('Alle Prototypen erzeugen formal gültige Zahlen-, Regler- und Spezialaufgaben',()=>{
 for(let d=0;d<3;d++)for(let i=0;i<300;i++)for(const [name,spec] of Object.entries(STATIONS)){
  const t=spec.make(d);if(t.answer!==undefined)assert.ok(correctNumber(t.answer,t.answer),name+' '+t.answer);
  if(t.controls){assert.equal(t.controls.length,t.targets.length);t.controls.forEach((c,j)=>{const n=t.targets[j];assert.ok(Number.isFinite(n)&&n>=c.min&&n<=c.max,name+' '+n+' ausserhalb '+c.min+'..'+c.max);assert.ok(Math.abs((n-c.min)/c.step-Math.round((n-c.min)/c.step))<1e-7,name+' Raster');});}
  if(spec.kind==='temperature')assert.ok(temperaturePath(t.start,t.target).length>0);
  if(spec.kind==='balance')assert.equal(t.a*t.x+t.b,t.c*t.x+t.k);
 }
});

test('Jeder der 30 Mathelevel startet mit seinem vollständigen Raum und zentralem Puzzle ohne überlappende Greifobjekte',()=>{
 for(const campaign of CAMPAIGNS)for(const [i,room] of campaign.levels.entries()){
  const e=engine();e.roomHalf=room.roomHalf;e.camera.position.set(0,1.7,4.35);
  const ctx={engine:e,updates:[],done(){},feedback(){},require:()=>true,active:false,timers:new Set(),difficulty:campaign.difficulty,fresh:freshFactory('full-start-'+room.word,null),askText(){}};
  if(room.module==='fractions')buildFractions(ctx);else if(room.module==='primes')buildPrimes(ctx);else buildPrototype(ctx,room.module,campaign.difficulty);
  for(const p of room.puzzles){
   const center=room.puzzles.length===2?[p.id==='soma'?2.15:-2.4,0]:[0,0];
   if(p.id==='soma')buildSoma(ctx,{center,compact:room.puzzles.length===2,figure:'chair'});
   else buildTangram(ctx,{center,figure:'bird'});
  }
  // All physical carry bodies must start with valid colliders against
  // one another, the enlarged room and the new machine housings.
  for(const [object,o] of e.objects)if(o.draggable)assert.ok(e.validObject(object),campaign.name+' '+room.name+' '+object.name+' kollidiert');
  for(let a=0;a<e.furniture.length;a++)for(let b=a+1;b<e.furniture.length;b++){
   assert.equal(e.overlaps(e.furniture[a],e.furniture[b]),false,campaign.name+' '+room.name+' überlappende Tische');
  }
 }
});
test('Grössere und normale Räume: Wandöffnungs-/Türposition bleibt exakt, Ausgang passt',()=>{
 const e=engine();e.roomShellBase=[];const door=new T.Group();door.position.z=-8.26;e.portalParts=[{object:door,z:-8.26}];e.roomShell=[];
 for(const h of [10.5,11,9.5,8.5]){
  e.setRoomHalf(h);assert.equal(e.roomHalf,h);assert.ok(Math.abs(door.position.z-(-h+.24))<1e-6);
  assert.equal(e.roomLimits().max.x,h-.15);
 }
});

test('Neue 3D-Bedienelemente sind von der Spielerseite aus tatsächlich per Strahl anklickbar',()=>{
 for(const module of Object.keys(LEVEL_STATIONS)){
  const e=engine();e.roomHalf=11;e.rideTargets=new Map();
  const ctx={engine:e,updates:[],done(){},feedback(){},timers:new Set(),active:false,difficulty:2};buildPrototype(ctx,module,2);
  // Actual raycasting, not just direct callback invocation.
  for(const [obj,o] of e.objects){
   if(!o.interactive||obj.userData.walkThrough||obj.parent?.name==='Vier Quadranten')continue;
   const p=obj.parent;if(!p||!p.name)continue;
   if(!p.name.includes('Vier Quadranten')&&o.hoverHint?.startsWith('Koordinate ('))continue;
   const center=obj.getWorldPosition(V()),loc=p.worldToLocal(center.clone());
   let found=false;
   for(const offset of [0,-.20,.20,-.4,.4]){
    e.camera.position.copy(p.localToWorld(V(loc.x+offset,1.7,1.57)));
    const aim=center.clone().sub(e.camera.position).normalize();e.yaw=Math.atan2(-aim.x,-aim.z);e.pitch=Math.asin(aim.y);e.applyView();
    if(e.pick()===obj){found=true;break;}
   }
   assert.ok(found,module+' / '+p.name+' / '+obj.name+' nicht erreichbar');
  }
 }
});
