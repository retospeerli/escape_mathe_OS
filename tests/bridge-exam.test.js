import test from 'node:test';
import assert from 'node:assert/strict';
import {BridgeExamState,TANKS} from '../levels/bridge-exam-state.js';
import {mathParts,frac,row,drawMathText} from '../core/fraction-typography.js';
import {CAMPAIGNS} from '../config.js';
import {entryCode,nextUnlock,accessGranted,roomForLevel} from '../core/crypto.js';
import {setupDom} from './helpers/launcher-dom.js';
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';

test('Level 1a is independent; old codes and next level are preserved',()=>{
 const c=CAMPAIGNS[0],name='Mathetest';assert.equal(roomForLevel(c,'1a').exam,true);assert.equal(entryCode(c,2,name),'BRBTDTLDXZ');
 assert.equal(nextUnlock(c,1,name).levelNumber,2);assert.ok(accessGranted(c,'1a',name,entryCode(c,'1a',name)));
 assert.equal(accessGranted(c,'1a',name,entryCode(c,2,name)),false);assert.equal(nextUnlock(c,'1a',name).code,entryCode(c,2,name));assert.equal(roomForLevel(CAMPAIGNS[1],'1a'),undefined);
});
test('All exam tasks: exact answer, invalid inputs, reset, sequential release',()=>{
 const s=new BridgeExamState();assert.equal(TANKS.length,4);
 assert.equal(s.act(1,'coolant',4).status,'locked');assert.equal(s.act(0,'tank',0).status,'changed');assert.equal(s.act(0,'tank',1).status,'error');assert.deepEqual(s.tanks,[]);
 assert.equal(s.act(0,'tank',2).status,'changed');assert.equal(s.act(0,'tank',1).status,'solved');
 assert.equal(s.act(0,'tank',0).status,'locked');assert.equal(s.act(1,'coolant',4).status,'changed');assert.equal(s.act(1,'coolant',0).status,'error');assert.deepEqual(s.coolant,[]);
 for(const i of [4,1,2,0,3])s.act(1,'coolant',i);assert.equal(s.stage,2);
 s.act(2,'digit',9);assert.equal(s.act(2,'digit',0).status,'error');assert.equal(s.solar,'');s.act(2,'digit',0);assert.equal(s.act(2,'digit',9).status,'solved');assert.equal(s.stage,3);
 for(let i=0;i<6;i++)s.act(3,'wheel',[0,1]);for(let i=0;i<3;i++)s.act(3,'wheel',[1,1]);assert.deepEqual(s.balance,[7,4]);assert.equal(s.stage,4);
 s.act(4,'digit',8);assert.equal(s.act(4,'digit',0).status,'error');s.act(4,'digit',4);assert.equal(s.act(4,'digit',5).status,'solved');assert.ok(s.complete);assert.equal(s.solved.size,5);
});
test('Fraction typesetting: signed numerator, true horizontal bars, nested fraction, no input mutation',()=>{
 assert.deepEqual(mathParts('−3/4 kg'),['−',frac('3','4'),' kg']);
 assert.deepEqual(mathParts('https://example.org/3/8'),['https://example.org/3/8']);
 assert.deepEqual(mathParts('12/12/2026'),['12/12/2026']);
 const drawn=[],bars=[],context={font:'600 60px sans-serif',textAlign:'center',fillStyle:'#fff',save(){},restore(){},measureText(v){return {width:v.length*20};},fillText(text,x,y){drawn.push({text,x,y});},beginPath(){},moveTo(x,y){bars.push([x,y]);},lineTo(x,y){bars.push([x,y]);},stroke(){}};
 const layout=drawMathText(context,frac(row(frac(3,4),' − ',frac(1,2)),frac(5,12)),100,100,{size:60,maxWidth:190,maxHeight:170});
 assert.ok(layout.w<=190.1&&layout.h<=170.1);assert.equal(bars.length,8);
 assert.ok(drawn.every(d=>!d.text.includes('/')));assert.ok(drawn.find(d=>d.text==='3').y<drawn.find(d=>d.text==='4').y);
});
test('Real Three.js geometry + renderer testdouble: all five stations, click targets, gate and solar animation',async()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),$=setupDom(html);
 const mock=new URL('./helpers/mock-three-renderer.js',import.meta.url).href;
 const hook=registerHooks({resolve(specifier,context,next){const r=next(specifier,context);return r.url.endsWith('/vendor/three.module.min.js')?{url:mock,shortCircuit:true}:r;}});
 try{
  const {BridgeMission}=await import('../levels/bridge-exam.js');
  const {Vector3,Matrix4}=await import('../vendor/three.module.min.js');
  const done=[];let complete=0;
  const mission=new BridgeMission($('world'),{onDone:i=>done.push(i),onComplete:()=>complete++});
  assert.equal(mission.stations.length,5);assert.equal(mission.gates.length,5);
  assert.ok(mission.stations.every(s=>s.targets.length>0));assert.equal(mission.scene.children.filter(o=>o.isLight).length,2);
  const solar=[];mission.scene.traverse(o=>{if(o.isInstancedMesh&&o.count===24)solar.push(o);if(o.material?.isMeshPhysicalMaterial)assert.equal(o.material.transmission,0);});
  assert.ok(solar.length>=1);await mission.preload();
  // Raycast through the actual model of tank 2, from a reachable pose.
  const s=mission.stations[0];mission.camera.position.set(-2.37,1.36,24);mission.camera.lookAt(-2.37,1.36,22.7);mission.scene.updateMatrixWorld(true);
  const target=mission.pick();assert.ok(target,'raycast must hit a valve');target.object.userData.action(target);assert.deepEqual(mission.state.tanks,[1]);
  // Closed bridge prevents walking through to the next section.
  mission.start();document.pointerLockElement=mission.canvas;mission.camera.position.set(2,1.72,17.56);mission.keys.add('w');mission.frame(mission.lastTime+50);assert.ok(mission.camera.position.z>=17.48-1e-7);mission.keys.clear();document.pointerLockElement=null;
  mission.act(0,'tank',2);
  // Real raycast on each coolant valve and the two-digit keypad.
  function clickAt(x,y,z){mission.camera.position.set(x,y,z+2);mission.camera.lookAt(x,y,z);const current=mission.stations[mission.state.stage];current.root.visible=true;mission.scene.updateMatrixWorld(true);const hit=mission.pick();assert.ok(hit,'physical control must be reachable');hit.object.userData.action(hit);}
  for(const i of [4,1,2,0,3])clickAt(-1.8-1.46+i*.73,1.39,12+.67);
  const m=mission.stations[2].targets.find(o=>o.isInstancedMesh&&o.count===12);
  assert.ok(m,'solar keypad has 12 real positions');
  for(const id of [10,8]){const matrix=new Matrix4();m.getMatrixAt(id,matrix);const v=new Vector3().setFromMatrixPosition(matrix);m.localToWorld(v);clickAt(v.x,v.y,v.z);}
  assert.equal(mission.state.stage,3);
  for(let i=0;i<6;i++)mission.act(3,'wheel',[0,1]);for(let i=0;i<3;i++)mission.act(3,'wheel',[1,1]);mission.act(4,'digit',4);mission.act(4,'digit',5);
  assert.deepEqual(done,[0,1,2,3,4]);assert.equal(complete,1);
  mission.start();const begin=mission.lastTime;for(let i=1;i<=150;i++)mission.frame(begin+i*20);
  assert.ok(mission.gates.every(g=>g.progress===1));assert.ok(mission.gates[4].doors[0].position.x<-5);assert.ok(mission.gates[4].doors[1].position.x>5);
  mission.dispose();assert.ok(mission.disposed);
 }finally{hook.deregister();}
});
