import test from 'node:test';
import assert from 'node:assert/strict';
import {gearSpec,rotationsAt,isFirstReset,toothOutline,precisionGearTrain} from '../levels/gear-station.js';
import {T,apparatus,V} from '../core/spatial-station.js';
import {LabEngine} from '../core/lab-engine.js';
const sets=[[12,18,24],[12,16,24],[12,18,30],[14,20,28],[16,24,36],[16,20,28],[18,24,30]];
const eps=1e-9;
test('common gear module, exact centre distances, alternation and first whole-turn repeat',()=>{
 for(const n of sets){const s=gearSpec(n);
  for(let i=0;i<2;i++)assert.ok(Math.abs((s.x[i+1]-s.x[i])-(s.radii[i]+s.radii[i+1]))<eps);
  const r=rotationsAt(s,1);assert.ok(Math.abs(r[0]-2*Math.PI)<eps);assert.ok(r[1]<s.phase[1]);assert.ok(r[2]>0);
  for(let i=1;i<s.target;i++)assert.ok(n.some(z=>(i*n[0])%z!==0));
  assert.ok(n.every(z=>(s.target*n[0])%z===0));assert.ok(isFirstReset(s,s.target));assert.ok(!isFirstReset(s,s.target*2));assert.ok(!isFirstReset(s,0));
  assert.ok(n.every(z=>toothOutline(z,s.module).every(p=>p.every(Number.isFinite))));
 }
 assert.equal(gearSpec([12,18,30]).target,15);
});
test('Level 2 machine tests first alignment, rejects wrong and nonminimal whole-turn answers, resets then releases',()=>{
 globalThis.document={createElement(){const canvas={};canvas.getContext=()=>new Proxy({canvas},{get:(o,k)=>k in o?o[k]:()=>{}});return canvas;}};
 const e=Object.create(LabEngine.prototype);e.scene=new T.Scene();e.levelRoot=new T.Group();e.scene.add(e.levelRoot);e.objects=new Map();e.solids=new Set();e.furniture=[];e.furnitureParts=[];e.falling=new Map();e.rotations=new Map();e.rideTargets=new Map();e.camera=new T.PerspectiveCamera();e.ray=new T.Raycaster();e.pointer=new T.Vector2();e.interactionReach=2.4;e.audio={play(){}};e.roomHalf=10.5;
 const completed=new Set(),ctx={engine:e,difficulty:1,updates:[],completed,fresh:()=>[12,18,30],done(id){completed.add(id);return true;}};
 const a=apparatus(ctx,'p3','Getriebe',[0,0,-5,0]),m=precisionGearTrain(a);
 // At the start the middle wheel is half a tooth phase-offset; its moving
 // witness mark still points exactly up, just like the other two.
 for(const w of m.wheels)assert.ok(Math.abs(w.rotation.z+w.getObjectByName('Drehmarkierung').rotation.z)<eps);

 function click(key){const o=m.buttons[key];const target=o.getWorldPosition(V());e.camera.position.copy(target.clone().add(V(0,0,1.5)));e.camera.lookAt(target);assert.equal(e.pick(),o,'Taste durch Fadenkreuz erreichbar: '+key);e.objects.get(o).onClick();}
 function runUntil(mode){for(let i=0;i<1600&&m.mode!==mode;i++)ctx.updates.forEach(fn=>fn(.02));assert.equal(m.mode,mode);}
 click('START');assert.equal(m.mode,'idle');
 click(1);click(4);click('START');runUntil('pause');assert.equal(m.turns,14);assert.ok(!completed.has('p3'));
 runUntil('idle');assert.ok(Math.abs(m.turns)<eps);
 click('C');click(3);click(0);click('START');runUntil('pause');assert.ok(!completed.has('p3'));runUntil('idle');
 click('C');click(1);click(5);click('START');runUntil('solved');assert.equal(m.turns,15);assert.ok(completed.has('p3'));
 for(let i=0;i<3;i++)assert.ok(Math.abs((m.wheels[i].rotation.z-m.spec.phase[i])/(2*Math.PI)-Math.round((m.wheels[i].rotation.z-m.spec.phase[i])/(2*Math.PI)))<eps);
 const before=m.output.rotation.z;ctx.updates.forEach(fn=>fn(.1));assert.notEqual(m.output.rotation.z,before,'Output runs only after successful synchronization');

});
