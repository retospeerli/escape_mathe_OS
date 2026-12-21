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

import {buildTangram} from '../levels/tangram-room.js';
import {FIGURES,area,overlap,fits,TANGRAM_PARTS} from '../core/tangram-model.js';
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
import {buildTutorial} from '../levels/tutorial-room.js';
import {freshFactory} from '../core/run-variation.js';
import {SOMA_TARGETS} from '../core/soma-model.js';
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
test('Grössere und normale Räume: Wandöffnungs-/Türposition bleibt exakt, Ausgang passt',()=>{
 const e=engine();e.roomShellBase=[];const door=new T.Group();door.position.z=-8.26;e.portalParts=[{object:door,z:-8.26}];e.roomShell=[];
 for(const h of [10.5,11,9.5,8.5]){
  e.setRoomHalf(h);assert.equal(e.roomHalf,h);assert.ok(Math.abs(door.position.z-(-h+.24))<1e-6);
  assert.equal(e.roomLimits().max.x,h-.15);
 }
});

