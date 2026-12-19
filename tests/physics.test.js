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
test('SOMA: reale Teile kollidieren, alle fünf können physisch eingefügt werden und bleiben fest',()=>{
 const e=engine();let won=false;const state=buildSoma({engine:e,updates:[],done:()=>{won=true;}});e.camera.position.set(7,1.7,7);
 const movable=[...e.objects.keys()].filter(o=>o.userData.part&&e.objects.get(o).draggable);
 assert.equal(movable.length,5);for(const obj of [...e.objects.keys()].filter(o=>o.userData.part))assert.ok(e.validObject(obj),obj.name+' kollidiert beim Start');
 // Alle freien Teile in separate freie Bereiche stellen; in der Spielwelt hebt
 // der Spieler sie beim Bauen oberhalb des Würfels an.
 const staged=new Set(movable);
 for(let i=0;i<movable.length;i++){const m=movable[i],o=e.objects.get(m),mounted=o.isMounted;o.isMounted=()=>staged.has(m)||mounted();assert.ok(e.tryPose(m,V(-5+i*2.2,2.65,3),new T.Quaternion()));}
 const dirs=[['Q',V(0,1,0)],['R',V(1,0,0)],['T',V(0,0,1)]],scale=.5,origin=V(-scale,scale/2,-scale);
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
  e.camera.position.set(7,1.7,7);assert.ok(e.tryPose(m,final.clone().add(V(...dir).multiplyScalar(3*scale)),m.quaternion),'Anfahrt '+id);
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
test('Tutorial: 8 Schritte, Recherche, SOMA zuletzt, sämtliche beweglichen Objekte starten kollisionsfrei',()=>{
 const e=engine(),completed=new Set(),ctx={engine:e,updates:[],completed,feedback(){},require:()=>true,done:id=>completed.add(id),askText(){}};
 const room=buildTutorial(ctx);e.camera.position.set(0,1.7,4.35);
 assert.deepEqual(tutorialSteps.map(s=>s.id),['video','pc','numbers','bodies','shapes','mental','mc','soma']);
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
