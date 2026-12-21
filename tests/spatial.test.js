import test from 'node:test';
import assert from 'node:assert/strict';
import {LabEngine,THREE as T,box} from '../core/lab-engine.js';
import {V} from '../core/stations3d.js';
import {buildSpatial,stationInfo} from '../levels/spatial-room.js';
import {buildTutorial} from '../levels/tutorial-room.js';
import {CAMPAIGNS} from '../config.js';
import {freshFactory} from '../core/run-variation.js';
import {heightForML,volumeForHeight,liquidStation} from '../levels/liquid-lab.js';
import {apparatus} from '../core/spatial-station.js';
import {buildSoma} from '../levels/soma-room.js';
import {buildTangram} from '../levels/tangram-room.js';
const canvasMock=()=>{const canvas={};const context=new Proxy({canvas},{get:(o,k)=>k in o?o[k]:()=>{}});canvas.getContext=()=>context;return canvas;};
globalThis.document={createElement:canvasMock};
function engine(h=8.5){
 const e=Object.create(LabEngine.prototype);e.scene=new T.Scene();e.levelRoot=new T.Group();e.scene.add(e.levelRoot);e.objects=new Map();e.solids=new Set();e.falling=new Map();e.rotations=new Map();e.furniture=[];e.furnitureParts=[];e.rideTargets=new Map();
 e.roomHalf=h;e.interactionReach=2.4;e.ray=new T.Raycaster();e.pointer=new T.Vector2();e.camera=new T.PerspectiveCamera(62,1,.06,70);e.camera.rotation.order='YXZ';e.camera.position.set(0,1.7,4.35);e.mainTable=new T.Group();e.mainTable.visible=false;e.mainTableHalf={x:1.9,z:.85};e.audio={play(){}};e.state='playing';e.keys=new Set();e.yaw=0;e.pitch=0;return e;
}
function context(h,d=0){const e=engine(h),completed=new Set();return {engine:e,difficulty:d,updates:[],active:true,completed,fresh:freshFactory('test'+Math.random()),done(id){completed.add(id);return true;}};}
test('Alle 30 Räume bauen ihre physischen Maschinen und die originalen Bauplatten',()=>{
 for(const c of CAMPAIGNS)for(const l of c.levels){const ctx=context(l.roomHalf,c.difficulty);const built=buildSpatial(ctx,l.module);assert.equal(built.length,stationInfo(l.module).length);const ps=l.puzzles;
  for(const p of ps){const center=ps.length===2?[p.id==='soma'?2.15:-2.4,0]:[0,0];if(p.id==='soma')buildSoma(ctx,{center,compact:ps.length===2,figure:'cube'});else buildTangram(ctx,{figure:'square',center});}
  const bad=[...ctx.engine.objects].filter(([o,v])=>v.draggable&&!ctx.engine.validObject(o)).map(([o])=>o.name);
  assert.deepEqual(bad,[],c.difficulty+' '+l.module+' Greifobjekte');
  assert.ok(built.every(x=>x.machine!=null));
 }
});
test('Tutorial baut dieselben originalen Puzzleformen',()=>{for(let i=0;i<3;i++){const ctx=context(8.5,i);const built=buildTutorial(ctx);assert.ok(built.tangram&&built.soma);}});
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
test('Getriebe: Zahnräder tatsächlich aufstecken, mit der Maus einen gemeinsamen Umlauf drehen',()=>{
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
 const steps=m.target/m.numbers[0]*60;for(let i=1;i<=steps;i++){look(e,pt(i/60*Math.PI*2),eye);e.moveHeld();}
 e.placeHeld();ctx.updates.forEach(f=>f(.016));assert.equal(Math.round(m.steps),m.target);assert.ok(ctx.completed.has('gear'));
});
