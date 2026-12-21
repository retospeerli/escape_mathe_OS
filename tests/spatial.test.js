import test from 'node:test';
import assert from 'node:assert/strict';
import {LabEngine,THREE as T,box} from '../core/lab-engine.js';
import {V} from '../core/stations3d.js';
import {buildSpatial,stationInfo} from '../levels/spatial-room.js';
import {buildTutorial} from '../levels/tutorial-room.js';
import {CAMPAIGNS} from '../config.js';
import {freshFactory} from '../core/run-variation.js';
import {heightForML,volumeForHeight,liquidStation,makeFractionSpec,WHOLE_ML,INNER_RADIUS} from '../levels/liquid-lab.js';
import {apparatus} from '../core/spatial-station.js';
import {buildSoma} from '../levels/soma-room.js';
import {buildTangram} from '../levels/tangram-room.js';
const canvasMock=()=>{const canvas={};const context=new Proxy({canvas},{get:(o,k)=>k in o?o[k]:()=>{}});canvas.getContext=()=>context;return canvas;};
globalThis.document={createElement:canvasMock};
function engine(h=8.5){
 const e=Object.create(LabEngine.prototype);e.scene=new T.Scene();e.levelRoot=new T.Group();e.scene.add(e.levelRoot);e.objects=new Map();e.solids=new Set();e.falling=new Map();e.rotations=new Map();e.furniture=[];e.furnitureParts=[];e.rideTargets=new Map();
 e.roomHalf=h;e.interactionReach=2.4;e.ray=new T.Raycaster();e.pointer=new T.Vector2();e.camera=new T.PerspectiveCamera(62,1,.06,70);e.camera.rotation.order='YXZ';e.camera.position.set(0,1.7,4.35);e.mainTable=new T.Group();e.mainTable.visible=false;e.mainTableHalf={x:1.9,z:.85};e.audio={play(){}};e.selectionBox={visible:false,box:new T.Box3()};e.state='playing';e.keys=new Set();e.yaw=0;e.pitch=0;return e;
}
function context(h,d=0){const e=engine(h),completed=new Set();return {engine:e,difficulty:d,updates:[],active:true,feedback(){},completed,fresh:freshFactory('test'+Math.random()),done(id){completed.add(id);return true;}};}
test('Alle 30 Räume bauen ihre physischen Maschinen und die originalen Bauplatten',()=>{
 for(const c of CAMPAIGNS)for(const l of c.levels){const ctx=context(l.roomHalf,c.difficulty);const built=buildSpatial(ctx,l.module);assert.equal(built.length,stationInfo(l.module).length);const ps=l.puzzles;
  for(const p of ps){const center=ps.length===2?[p.id==='soma'?2.15:-2.4,0]:[0,0];if(p.id==='soma')buildSoma(ctx,{center,compact:ps.length===2,figure:'cube'});else buildTangram(ctx,{figure:'square',center});}
  const bad=[...ctx.engine.objects].filter(([o,v])=>v.draggable&&!ctx.engine.validObject(o)).map(([o])=>o.name);
  assert.deepEqual(bad,[],c.difficulty+' '+l.module+' Greifobjekte');
  assert.ok(built.every(x=>x.machine!=null&&x.a.instruction.length>5));
 }
});
test('Tutorial baut dieselben originalen Puzzleformen',()=>{for(let i=0;i<3;i++){const ctx=context(8.5,i);const built=buildTutorial(ctx);assert.ok(built.tangram&&built.soma);}});
test('Tutorial: fünf Werkbänke, keine Quizobjekte, ursprüngliches Wasserwerk mit zwei Bruchzylindern',()=>{
 for(let i=0;i<3;i++){
  const ctx=context(8.5,i),built=buildTutorial(ctx),m=built.liquid;
  assert.equal(m.vessels.length,2);
  const [small,big]=m.vessels;
  assert.ok([200,300,400].includes(small.capacity));
  assert.equal(big.capacity,2*small.capacity);
  assert.equal(small.goal,small.capacity);
  assert.equal(big.goal,null);
  assert.equal(small.volume,0);assert.equal(big.volume,0);
  assert.equal(ctx.engine.furniture.length,5);
  const bad=[...ctx.engine.objects].filter(([o,v])=>v.draggable&&!ctx.engine.validObject(o)).map(([o])=>o.name);assert.deepEqual(bad,[]);
  assert.ok(m.begin(small,m.tap,'fill'));
  for(let k=0;k<1200&&m.flow;k++)m.update(.025);
  m.update(.025);assert.equal(m.flow,null);assert.equal(Math.round(small.volume),small.capacity);
  assert.ok(ctx.completed.has('water'));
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
  for(const p of [V(3,1.7,-3.5),V(-3,2.1,-4.3),V(0,2.7,-3.8)]){
   ctx.engine.camera.position.copy(p);v.faceViewer();const pos=v.badge.mesh.getWorldPosition(V()),normal=V(0,0,1).applyQuaternion(v.badge.mesh.getWorldQuaternion(new T.Quaternion()));assert.ok(normal.dot(p.clone().sub(pos).normalize())>.999,'Bruchbeschriftung schaut zum Spieler');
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
test('Die vordere und hintere Zylinderreihe sind über die zum Spieler gerichteten Bruchschilder anwählbar',()=>{
 const ctx=context(8.5),a=apparatus(ctx,'select','Auswahl',[0,0,-5,0]),m=liquidStation(a,{spec:makeFractionSpec('mix')}),e=ctx.engine;
 for(const v of m.vessels){
  const base=v.group.getWorldPosition(V());e.camera.position.set(base.x,1.7,-3.42);v.faceViewer();
  const p=v.badge.mesh.getWorldPosition(V());look(e,p,e.camera.position.clone());
  const hit=e.aimTarget();assert.equal(hit?.object,v.group,'das sichtbare Bruchschild wählt den Zylinder '+v.caption);
  assert.ok(hit.distance<=e.interactionReach);
 }
});

test('Tutorial: Tafeln, Körper und Flächen an den Originaltischen tatsächlich greifen und einsetzen',()=>{
 for(let run=0;run<3;run++){
  const ctx=context(8.5,run),r=buildTutorial(ctx),e=ctx.engine;
  const put=(g,obj,x,y,z)=>{
   const p=g.worldToLocal(e.bounds(obj).getCenter(V()));
   look(e,e.bounds(obj).getCenter(V()),g.localToWorld(V(p.x,1.7,1.65)));
   e.grab(obj);assert.ok(e.held===obj,'Griff: '+obj.name);
   const N=Math.max(1,Math.ceil(Math.abs(x-p.x)/.25));
   for(let j=1;j<=N;j++){const xx=p.x+(x-p.x)*j/N;look(e,g.localToWorld(V(xx,1.72,.54)),g.localToWorld(V(xx,1.7,1.65)));e.moveHeld();assert.ok(e.held===obj,'Tragen: '+obj.name);}
   look(e,g.localToWorld(V(x,y,z)),g.localToWorld(V(x,1.7,1.55)));
   e.moveHeld();e.placeHeld('left');assert.ok(e.held===null,'Einrasten: '+obj.name);assert.ok(e.validObject(obj),'Kollision: '+obj.name);
  };
  const n=r.numbers,nums=[...n.cards].sort((a,b)=>a.id-b.id);
  nums.forEach((p,i)=>{put(n.g,p.root,(i-2)*.94,1.63,-.47);assert.ok(i===4||!ctx.completed.has('numbers'));});
  assert.ok(ctx.completed.has('numbers'));
  const b=r.bodies;
  b.names.forEach((s,i)=>{const o=b.bodies.find(q=>q.userData.tutorialBody===s.id);put(b.g,o,(i-2.5)*.92,1.35,-.54);assert.ok(i===5||!ctx.completed.has('bodies'));});
  assert.ok(ctx.completed.has('bodies'));
  const f=r.shapes;
  f.shapes.forEach((s,i)=>{const p=f.cards.find(q=>q.id===s.id);put(f.g,p.root,(i-3)*.84,1.42,-.47);assert.ok(i===6||!ctx.completed.has('shapes'));});
  assert.ok(ctx.completed.has('shapes'));
  const m=r.mental,solution=[];let rest=m.target;
  for(const p of [...m.pieces].sort((a,b)=>b.value-a.value))if(p.value<=rest){solution.push(p);rest-=p.value;if(!rest)break;}
  assert.equal(rest,0);
  solution.forEach((p,i)=>{const s=m.slots[i];put(m.g,p.obj,...s.p);for(let k=0;k<35;k++)ctx.updates.forEach(fn=>fn(.016));});
  for(let k=0;k<500;k++)ctx.updates.forEach(fn=>fn(.016));
  assert.ok(ctx.completed.has('balance'));assert.equal(m.angle,0);
 }
});
