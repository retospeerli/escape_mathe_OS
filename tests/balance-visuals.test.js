import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {setupDom} from './helpers/launcher-dom.js';
import {LabEngine,THREE as T} from '../core/lab-engine.js';
import {workbench,tableScale} from '../levels/tutorial-workbenches.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
function build(){
 setupDom(readFileSync(new URL('../index.html',import.meta.url),'utf8'));
 const e=Object.create(LabEngine.prototype);
 Object.assign(e,{scene:new T.Scene(),levelRoot:new T.Group(),objects:new Map(),solids:new Set(),furniture:[],furnitureParts:[],falling:new Map(),rotations:new Map(),rideTargets:new Map(),camera:new T.PerspectiveCamera(62,1.78,.06,70),roomHalf:14,ray:new T.Raycaster(),pointer:new T.Vector2(),mainTable:new T.Group(),interactionReach:2.4,audio:{play(){}},state:'playing'});
 e.scene.add(e.levelRoot);e.mainTable.visible=false;e.camera.position.set(0,1.7,4.35);
 const ctx={engine:e,updates:[],require:()=>true,done:()=>true,active:true};
 const random=Math.random;Math.random=()=>.46;
 try{const g=workbench(e,6.25,3.65,-Math.PI/2,'BALKENWAAGE',5.20),m=tableScale(ctx,g);return {e,ctx,g,m};}finally{Math.random=random;}
}
test('Waage: Originalwerte, Schalen-/Gewichtskollisionen, Greif-AABBs und Auflagepositionen sind exakt die aus v0.10.7',()=>{
 const {e,m}=build(),rounded=n=>Math.round(n*1e7)/1e7,box=b=>[...b.min.toArray(),...b.max.toArray()].map(rounded);
 const snapshot={target:m.target,values:m.pieces.map(p=>p.value),slots:m.slots.map(p=>p.p),furniture:e.furniture.map(box),registered:[...e.objects].map(([o,v])=>[o.name,v.draggable||false,e.collisionBoxes(o).map(box),v.draggable?box(e.bounds(o)):null])};
 // Independently generated from the original, unmodified 0.10.7 station.
 assert.equal(createHash('sha256').update(JSON.stringify(snapshot,null,1)).digest('hex'),'82efdfca3f25400cf31aa6a03b7dabe90824cefa0cbc6fa175fa9a32bed04262');
 for(const p of m.pieces){
  const newWeight=p.obj.getObjectByName('Erhabene Gussziffern vorn und auf der Schulter');
  assert.ok(newWeight&&newWeight.userData.weightValue===p.value);
  assert.equal(newWeight.material.map.image.width,512);assert.ok(newWeight.material.normalMap&&newWeight.material.roughnessMap);
  assert.equal(newWeight.material.metalness,.45);assert.equal(newWeight.material.roughness,.36);
  assert.ok(newWeight.userData.noCollider&&newWeight.userData.ignoreRay);
  e.camera.position.copy(m.g.localToWorld(V(m.g.worldToLocal(p.obj.getWorldPosition(V())).x,1.7,1.65)));
  e.camera.lookAt(e.bounds(p.obj).getCenter(V()));e.camera.updateMatrixWorld(true);
  assert.equal(e.pick(),p.obj,'Griff weiterhin auf originaler Raycast-Geometrie');
 }
});
test('Je Schale ein statisch gemergtes Kettenmesh, 3 Stränge mit alternierenden 90°-Gliedern, eingehängte Ringösen',()=>{
 const {e,ctx,g,m}=build(),{chains,brass,glass,boards}=m.appearance;
 assert.equal(chains.length,2);assert.equal(brass.metalness,.88);assert.equal(brass.roughness,.24);assert.ok(brass.map&&brass.aoMap&&brass.normalMap&&brass.roughnessMap);assert.equal(glass.transmission,0);assert.equal(glass.opacity,.22);
 for(const c of chains){
  const {chainLinks,eyelets,collector}=c.userData;
  assert.ok(c.geometry.isBufferGeometry&&!c.isInstancedMesh);assert.equal(c.parent.children.length,1);
  assert.ok(!c.castShadow&&c.matrixAutoUpdate===false&&c.userData.noCollider&&c.userData.ignoreRay);
  assert.equal(chainLinks.length,3);assert.equal(eyelets.length,3);
  for(let j=0;j<3;j++){
   const row=chainLinks[j],eye=V(...eyelets[j]),center=V(...collector);
   assert.ok(row.length>10);
   assert.ok(V(...row[0].center).distanceTo(center)<.034);
   assert.ok(V(...row.at(-1).center).distanceTo(eye)<.034);
   for(let i=1;i<row.length;i++){
    const p=row[i-1],q=row[i],delta=V(...q.center).sub(V(...p.center)),axis=delta.clone().normalize();
    assert.ok(delta.length()<p.halfLong+q.halfLong,'ineinandergreifend, keine Lücke');
    const px=V(1,0,0).applyQuaternion(new T.Quaternion(...p.q)),qx=V(1,0,0).applyQuaternion(new T.Quaternion(...q.q));
    assert.ok(Math.abs(px.dot(qx))<1e-6);assert.ok(Math.abs(px.dot(axis))<1e-6);
   }
  }
  // Chain is a physical child of the corresponding moving pan, not floating.
  assert.ok(e.solids.has(c.parent.parent));assert.equal(e.meshBounds(c).length,0);
 }
 const before=chains.map(c=>c.getWorldPosition(V()).y);
 for(let i=0;i<180;i++)ctx.updates.forEach(fn=>fn(.016));
 assert.notEqual(m.angle,0);
 assert.ok(chains[0].getWorldPosition(V()).y<before[0]);assert.ok(chains[1].getWorldPosition(V()).y>before[1]);
 const box=o=>{o.geometry.computeBoundingBox();o.updateMatrix();return o.geometry.boundingBox.clone().applyMatrix4(o.matrix);};
 const banner=box(boards.top),task=box(boards.task);assert.ok(banner.min.y-task.max.y>.02);assert.ok(banner.max.y<2.73);assert.equal(boards.task.material.map.image.width,2048);
 // Both entire text planes fit inside the real camera's rendered viewport
 // when standing in front of the station (eye height 1.7 m).
 e.camera.position.copy(g.localToWorld(V(0,1.7,2.1)));e.camera.lookAt(g.localToWorld(V(0,1.55,0)));e.camera.updateMatrixWorld(true);g.updateWorldMatrix(true,true);
 for(const o of [boards.top,boards.task])for(const x of [-1,1])for(const y of [-1,1]){
  const p=o.localToWorld(V(x*o.geometry.parameters.width/2,y*o.geometry.parameters.height/2,0)).project(e.camera);
  assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1,'Beschriftung innerhalb des Sichtfeldes');
 }
});
