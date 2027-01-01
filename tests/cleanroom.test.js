import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {LabEngine,THREE as T} from '../core/lab-engine.js';
import {V} from '../core/stations3d.js';
import {applyCleanroom,cleanMaps} from '../core/cleanroom-visuals.js';
import {etchedCapacity,borosilicateMaterial} from '../core/water-visuals.js';
import {buildTutorial,tutorialSteps} from '../levels/tutorial-room.js';
import {TUTORIAL_LAYOUT,installGeometryHolograms} from '../levels/geometry-holograms.js';
import {createTaskProgress} from '../core/level-progress.js';
import {setupDom} from './helpers/launcher-dom.js';
const root=new URL('../',import.meta.url);
test('Reinraum: Wasser- und Waagenablauf, Zuordnen, Tutorial-Aufbau entsprechen exakt dem Stand 0.10.4',()=>{
 const cases=JSON.parse(readFileSync(new URL('tests/cleanroom-logic-baseline.json',root)));
 for(const [file,a,b,hash] of cases){
  let s=readFileSync(new URL(file,root),'utf8');
  if(file==='levels/tutorial-workbenches.js')s=s.replace(" const appearance=skinBalance({g,a,base,beam,gauge,needle,panes,suspensions,fixed,pieces:m.pieces,target,cy,yPan,span});\n","").replace("return {...m,g,a,target,appearance,get angle()","return {...m,g,a,target,get angle()");
  const begin=s.indexOf(a),end=b==='\n}'?s.lastIndexOf(b)+b.length:s.indexOf(b,begin);
  assert.ok(begin>=0&&end>begin);assert.equal(createHash('sha256').update(s.slice(begin,end)).digest('hex'),hash,file+' '+a);
 }
});
test('Grifflose Gefässe: nur Fassungsgravur, vorgegebene Single-Pass-Glaseigenschaften',()=>{
 setupDom(readFileSync(new URL('index.html',root),'utf8'));
 for(const cap of [3,5]){
  const H=.014+cap*1000*1e-6*27/(Math.PI*.29*.29),m=etchedCapacity(cap+' l',.29,H);
  assert.equal(m.userData.caption,cap+' l');assert.ok(m.material.map&&m.material.normalMap&&m.material.roughnessMap);
  assert.equal(m.userData.noCollider,true);assert.equal(m.castShadow,false);
 }
 const g=borosilicateMaterial();assert.equal(g.transmission,0);assert.equal(g.opacity,.22);assert.equal(g.roughness,.06);assert.equal(g.clearcoat,.95);assert.equal(g.metalness,.1);assert.equal(g.clearcoatRoughness,.05);
});
function engine(){
 setupDom(readFileSync(new URL('index.html',root),'utf8'));
 const e=Object.create(LabEngine.prototype);
 Object.assign(e,{scene:new T.Scene(),camera:new T.PerspectiveCamera(62,1.78,.06,70),levelRoot:new T.Group(),objects:new Map(),solids:new Set(),furniture:[],furnitureParts:[],falling:new Map(),rotations:new Map(),rideTargets:new Map(),audio:{play(){}},renderer:{setPixelRatio(n){this.ratio=n;},shadowMap:{autoUpdate:true},render(){},getRenderTarget(){return null;}},ray:new T.Raycaster(),pointer:new T.Vector2(),interactionReach:2.4,state:'playing'});
 e.scene.add(e.levelRoot);e.buildRoom();e.setRoomHalf(14);e.setMainTableVisible(false);return e;
}
const boxes=bs=>bs.map(b=>[...b.min.toArray(),...b.max.toArray()]);
test('Schulzimmer: sieben Holo-Pads, tatsächliche flache Figuren, gleiche Kollisionskörper, nur zwei Lichter, alte Raumhaut wird wiederhergestellt',()=>{
 const e=engine(),ctx={engine:e,updates:[],feedback(){},tutorialLayout:TUTORIAL_LAYOUT,isTutorial:true,active:true,...createTaskProgress(tutorialSteps.map(t=>t.id))};
 const b=buildTutorial(ctx),h=installGeometryHolograms(ctx,{module:'tutorial',tutorialBodies:b.bodies,tutorialShapes:b.shapes});
 const prior=e.roomShell.map(m=>[m,m.material,m.castShadow]),objects=[...e.objects],solids=[...e.solids],furniture=boxes(e.furniture),parts=boxes(e.furnitureParts);
 const physical=objects.map(([o])=>boxes(e.collisionBoxes(o)));
 const arch=applyCleanroom(e);
 assert.deepEqual([...e.objects],objects);assert.deepEqual([...e.solids],solids);assert.deepEqual(boxes(e.furniture),furniture);assert.deepEqual(boxes(e.furnitureParts),parts);
 assert.deepEqual(objects.map(([o])=>boxes(e.collisionBoxes(o))),physical);
 // Actual rendered rear edge meets the wall (x = ±13.89 m); no
 // freestanding title poles; the collision lock above still applies.
 for(const station of [b.numbers,b.bodies,b.shapes,b.mental,b.liquid]){
  const g=station.g,skin=g.children.find(o=>o.userData.cleanroomTrim);
  assert.ok(skin&&g.children.some(o=>o.userData.wallMounted));
  e.scene.updateMatrixWorld(true);const q=new T.Box3().setFromObject(skin,true);
  assert.ok(Math.abs((g.position.x<0?-q.min.x:q.max.x)-13.89)<.02,g.name+' direkt an der Wand');
  assert.ok(q.max.y<.83,'Keine alten hochragenden Stützen');
  const mount=g.children.find(o=>o.userData.wallMounted);
  mount.traverse(o=>{if(o.name.startsWith('Wandmontage'))assert.ok(Math.abs(Math.abs(o.getWorldPosition(V()).x)-13.864)<.015);});
 }
 const photo=arch.getObjectByName('Ägerisee · Originalfoto 8 m hinter Fensterfront');
 assert.ok(photo&&photo.material.map);assert.equal(photo.material.toneMapped,false);assert.equal(photo.material.fog,false);
 photo.geometry.computeBoundingBox();const bounds=photo.geometry.boundingBox;assert.ok(bounds.max.x<-21.99&&bounds.min.x>-23);
 assert.equal(e.sign.mesh.material.visible,false);assert.equal(e.roomStatus.mesh.material.visible,false);
 const leaf=e.door.getObjectByName('Furniertür mit echten Beschlägen');assert.ok(leaf&&leaf.children.some(m=>m.material===e.lockMaterial));
 assert.equal(e.meshBounds(arch).length,0);assert.equal(e.renderer.ratio,1);assert.equal(e.renderer.shadowMap.autoUpdate,false);
 let lights=0;e.scene.traverseVisible(o=>{if(o.isLight&&o.intensity>0)lights++;});assert.equal(lights,2);
 for(const [m] of prior)assert.ok(m.material);
 assert.ok(e.museumFloor.material.normalMap&&e.museumFloor.material.roughnessMap&&e.museumFloor.material.aoMap);
 assert.equal(b.shapes.slots.length,7);for(const p of b.shapes.slots){assert.equal(p.mesh.material.uniforms.uCorrect.value,0);assert.equal(p.mesh.material.isShaderMaterial,true);}
 assert.ok(b.shapes.cards.every(c=>c.root.children.length===1&&c.root.children[0].geometry.type==='ShapeGeometry'));
 for(const v of b.liquid.vessels){assert.ok(v.group.children.some(o=>o.geometry?.type==='LatheGeometry'||o.geometry?.type==='BufferGeometry'));assert.ok(v.group.children.some(o=>o.material?.visible===false&&o.geometry?.type==='CylinderGeometry'));}
 b.liquid.g.traverse(o=>{if(o.material?.isMeshPhysicalMaterial)assert.equal(o.material.transmission,0);});
 // This is the primary camera render only; the existing bloom/shadow passes
 // are independent. Frustum counts are not GPU timings.
 const frustum=new T.Frustum(),matrix=new T.Matrix4();
 for(const s of [b.numbers,b.bodies,b.shapes,b.mental,b.liquid]){
  e.camera.position.copy(s.g.localToWorld(V(0,1.7,2.1)));e.camera.lookAt(s.g.localToWorld(V(0,1.35,-.05)));e.camera.updateMatrixWorld(true);e.scene.updateMatrixWorld(true);
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(e.camera.projectionMatrix,e.camera.matrixWorldInverse));
  let calls=0;e.scene.traverseVisible(o=>{if((o.isMesh||o.isLine||o.isPoints)&&o.material?.visible!==false&&e.camera.layers.test(o.layers)&&(!o.frustumCulled||frustum.intersectsObject(o)))calls++;});
  assert.ok(calls<70,s.g.name+': primary view '+calls);
 }
 e.levelCleanup();for(const [o,m,cast] of prior){assert.equal(o.material,m);assert.equal(o.castShadow,cast);}
 assert.equal(e.mainLight.visible,true);assert.equal(e.fillLight.visible,true);
});
