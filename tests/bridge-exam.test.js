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
 assert.equal(s.act(2,'submit').status,'incomplete');s.act(2,'digit',9);s.act(2,'digit',0);assert.equal(s.act(2,'submit').status,'error');assert.equal(s.solar,'');s.act(2,'digit',0);s.act(2,'digit',9);assert.equal(s.act(2,'submit').status,'solved');assert.equal(s.stage,3);
 s.act(3,'digit',7);s.act(3,'field',1);s.act(3,'digit',5);s.act(3,'backspace');s.act(3,'digit',4);assert.deepEqual(s.balance,['7','4']);assert.equal(s.act(3,'submit').status,'solved');assert.equal(s.stage,4);
 s.act(4,'digit',8);s.act(4,'field',1);s.act(4,'digit',0);assert.equal(s.act(4,'submit').status,'error');s.act(4,'digit',4);s.act(4,'field',1);s.act(4,'digit',5);assert.equal(s.act(4,'submit').status,'solved');assert.ok(s.complete);assert.equal(s.solved.size,5);
 const single=new BridgeExamState();single.stage=2;single.act(2,'digit',9);assert.equal(single.act(2,'submit').status,'solved');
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
test('Real Three.js geometry + renderer testdouble: indoor hall, five apparatus, rays, keypad and radial door',async()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),$=setupDom(html);
 const mock=new URL('./helpers/mock-three-renderer.js',import.meta.url).href;
 const hook=registerHooks({resolve(specifier,context,next){const r=next(specifier,context);return r.url.endsWith('/vendor/three.module.min.js')?{url:mock,shortCircuit:true}:r;}});
 try{
  const {BridgeMission}=await import('../levels/bridge-exam.js');
  const {Vector3,Quaternion}=await import('../vendor/three.module.min.js');
  const done=[];let complete=0,won=0;const listeners={};document.addEventListener=(type,fn)=>{listeners[type]=fn;};const key=k=>listeners.keydown({key:k,repeat:false,preventDefault(){}});
  const mission=new BridgeMission($('world'),{onDone:i=>done.push(i),onComplete:()=>complete++,onWin:()=>won++});
  assert.equal(mission.stations.length,5);assert.ok(mission.door.leaves.length===2);assert.ok(mission.stations.every(s=>s.targets.length>0));assert.equal(mission.scene.children.filter(o=>o.isLight).length,2);
  assert.equal(mission.energyCells.count,24);mission.scene.traverse(o=>{if(o.material?.isMeshPhysicalMaterial)assert.equal(o.material.transmission,0);if(o.isMesh&&!o.matrixAutoUpdate)assert.ok(o.matrix);});let precompiled=0;mission.renderer.compileAsync=async(scene,camera)=>{assert.equal(scene,mission.scene);assert.equal(camera,mission.camera);precompiled++;};await mission.preload();assert.equal(precompiled,1);mission.start();
  // Static geometry stays visible; moving details are culled by distance.
  // Conservative upper bound on draw calls, includes every visible mesh and
  // line even if frustum-culled, and shadow casters on a refresh frame.
  let max=0;for(let z=25;z>=-25;z-=.25){mission.camera.position.z=z;mission.updateVisibility();let n=0;mission.scene.traverseVisible(o=>{if((o.isMesh||o.isPoints||o.isLine)&&o.material?.visible!==false){n++;if(o.castShadow)n++;}});max=Math.max(max,n);}
  console.log('Indoor draw-call upper bound (including shadow refresh):',max);assert.ok(max<70,'draw-call budget '+max);
  function clickTarget(index,target){
   const s=mission.stations[index];mission.scene.updateMatrixWorld(true);const at=target.getWorldPosition(new Vector3()),front=new Vector3(0,0,1).applyQuaternion(s.root.quaternion);
   mission.camera.position.copy(at).addScaledVector(front,1.35);mission.camera.lookAt(at);mission.updateVisibility();mission.scene.updateMatrixWorld(true);
   const hit=mission.pick();assert.ok(hit,'physical control must be reachable '+index);hit.object.userData.action(hit);
  }
  clickTarget(0,mission.stations[0].targets[2]);assert.deepEqual(mission.state.tanks,[1]);clickTarget(0,mission.stations[0].targets[4]);assert.equal(mission.state.stage,1);
  for(const i of [4,1,2,0,3])clickTarget(1,mission.stations[1].targets[2*i]);assert.equal(mission.state.stage,2);
  clickTarget(2,mission.stations[2].targets[1]);assert.ok(mission.inputOpen);assert.equal(mission.hud.index,2);key('0');key('8');key('Backspace');key('9');key('Enter');assert.equal(mission.energyCells.material.uniforms.uSolved.value,1);
  clickTarget(3,mission.stations[3].targets[1]);assert.ok(mission.inputOpen);key('7');key('Tab');key('4');key('Enter');
  // The door is solid until the final exact solution, including the radial bolts.
  assert.ok(mission.collides(0,-21.5));clickTarget(4,mission.stations[4].targets[0]);assert.ok(mission.inputOpen);
  const keypad=mission.hud.content.children.find(o=>o.className==='exam-keypad');assert.ok(keypad);keypad.children.find(o=>o.textContent==='4').onclick();mission.hud.fieldButtons[1].onclick();keypad.children.find(o=>o.textContent==='5').onclick();keypad.children.find(o=>o.textContent==='OK').onclick();assert.deepEqual(done,[0,1,2,3,4]);assert.equal(complete,1);
  mission.camera.position.set(0,1.72,-20);mission.start();const begin=mission.lastTime;for(let i=1;i<=180;i++)mission.frame(begin+i*20);
  assert.equal(mission.door.progress,1);assert.ok(mission.door.leaves[0].leaf.position.x<-2);assert.ok(mission.door.leaves[1].leaf.position.x>2);assert.ok(!mission.collides(0,-21.5));assert.ok(mission.collides(3,-21.5));
  mission.camera.position.set(0,1.72,-23.2);document.pointerLockElement=mission.canvas;mission.frame(mission.lastTime+20);assert.equal(won,1);
  mission.dispose();assert.ok(mission.disposed);
 }finally{hook.deregister();}
});
