import test from 'node:test';
import assert from 'node:assert/strict';
import {LabEngine,THREE as T} from '../core/lab-engine.js';
import {getNetModels,foldNet,BODY_NAMES} from '../levels/hologram-nets.js';
import {clipLine,V} from '../levels/hologram-visuals.js';
import {HolographicGlassBoard,HologramProjector,GEOMETRY_LAYOUT,installGeometryHolograms} from '../levels/geometry-holograms.js';
import {buildSpatial} from '../levels/spatial-room.js';
import {buildTangram} from '../levels/tangram-room.js';
import {buildSoma} from '../levels/soma-room.js';
import {freshFactory} from '../core/run-variation.js';
const canvasMock=()=>{const canvas={},gradient={addColorStop(){}};const context=new Proxy({canvas,createLinearGradient(){return gradient;},createRadialGradient(){return gradient;}},{get:(o,k)=>k in o?o[k]:()=>{}});canvas.getContext=()=>context;return canvas;};
globalThis.document={createElement:canvasMock};
function makeEngine(){
 const e=Object.create(LabEngine.prototype);e.scene=new T.Scene();e.levelRoot=new T.Group();e.scene.add(e.levelRoot);e.objects=new Map();e.solids=new Set();e.falling=new Map();e.rotations=new Map();e.furniture=[];e.furnitureParts=[];e.rideTargets=new Map();
 e.roomHalf=11;e.interactionReach=2.4;e.ray=new T.Raycaster();e.pointer=new T.Vector2();e.camera=new T.PerspectiveCamera(62,1,.06,70);e.camera.rotation.order='YXZ';e.camera.position.set(0,1.7,4.35);e.mainTable=new T.Group();e.mainTable.visible=false;e.mainTableHalf={x:1.9,z:.85};e.audio={play(){},unlock(){}};e.selectionBox={visible:false,box:new T.Box3()};e.state='playing';e.keys=new Set();e.yaw=0;e.pitch=0;return e;
}
function look(e,eye,target){e.camera.position.copy(eye);e.camera.lookAt(target);e.camera.updateMatrixWorld(true);}
function withInput(e,run){
 const priorDocument=globalThis.document,priorWindow=globalThis.window,events={};
 e.canvas={addEventListener(type,fn){events[type]=fn;}};
 globalThis.document={...priorDocument,pointerLockElement:e.canvas,addEventListener(){}};
 globalThis.window={addEventListener(){}};e.bindInput();
 try{return run(button=>events.mousedown({button,preventDefault(){}}));}finally{globalThis.document=priorDocument;globalThis.window=priorWindow;}
}
test('Netze vollständig: 11 Würfel, 54 Quader, 25 Dreiecksprismen, 11 quadratische Pyramiden, 2 Tetraeder',()=>{
 for(const [kind,count] of Object.entries({cube:11,cuboid:54,prism:25,pyramid:11,tetra:2})){
  const models=getNetModels(kind);assert.equal(models.length,count);
  for(const def of models){
   const model=foldNet(def,()=>new T.Group());
   // Jede Fläche liegt offen exakt in einer Ebene, und geschlossen stimmen
   // ALLE Raumpositionen mit dem ursprünglichen Körper überein.
   model.setProgress(0);model.root.updateMatrixWorld(true);
   def.faces.forEach((f,i)=>f.polygon.forEach((p,j)=>{
    const pt=p.clone().applyMatrix4(model.nodes[i].matrixWorld);
    assert.ok(Math.abs(pt.z)<1e-7);assert.ok(pt.distanceTo(V(...def.polys[i][j],0))<1e-7);
   }));
   model.setProgress(1);model.root.updateMatrixWorld(true);
   def.faces.forEach((f,i)=>f.polygon.forEach(p=>{
    const expected=p.clone().applyMatrix4(f.world).applyMatrix4(def.faces[0].inverse);
    assert.ok(p.clone().applyMatrix4(model.nodes[i].matrixWorld).distanceTo(expected)<1e-7);
   }));
  }
 }
});
test('Gerade und Strahl: 3D-Clipping bis zu den Raumwänden, Strahl beginnt exakt in A',()=>{
 const b=new T.Box3(V(-10,0,-10),V(10,7,10)),a=V(2,2,0);
 const [l,r]=clipLine(a,V(1,0,0),b);assert.deepEqual(l.toArray(),[-10,2,0]);assert.deepEqual(r.toArray(),[10,2,0]);
 const [s,t]=clipLine(a,V(-1,0,0),b,true);assert.deepEqual(s.toArray(),a.toArray());assert.deepEqual(t.toArray(),[-10,2,0]);
});
test('Glastafel: echte Raycasts/Linksklick greifen alle sieben Figuren, Q dreht, Rechtsklick und X geben sie frei',()=>{
 const e=makeEngine(),b=new HolographicGlassBoard(e);
 for(const item of b.items){
  b.setPage(item.id);assert.equal(b.items.filter(i=>i.hit.visible).length,1);
  withInput(e,click=>{
   const at=b.root.localToWorld(item.home.clone()),eye=at.clone().add(V(0,0,-1.6));look(e,eye,at);
   assert.ok(e.pick(),'Karte greifbar '+item.name);click(0);assert.equal(e.held,item.root,item.name);
   assert.equal(e.solids.has(item.root),false);assert.equal(e.collisionBoxes(item.root).length,0);
   const q=item.root.quaternion.clone();assert.ok(e.rotate(item.root,'Q'));b.update(.2);assert.ok(q.angleTo(item.root.quaternion)>.3);
   if(item.id==='curve')e.releaseCarry();else click(2);
   b.update(.4);assert.ok(!item.root.visible);assert.ok(!e.held);assert.ok(!e.falling.has(item.root));
  });
 }
 b.drawFunction(x=>x*x,{label:'y=x²'});b.drawPoint(1,1,'P');b.drawAngle([0,0],[1,0],[1,1]);b.update(1);assert.equal(b.progress,1);
});
test('Körper: echtes Aufnehmen, in Lichtkegel tragen, Netz greifen, auf Werkbank zurücklegen, alle Körper',()=>{
 const e=makeEngine(),p=new HologramProjector(e);
 for(const item of p.bodyItems)withInput(e,click=>{
  const at=item.body.position.clone(),eye=at.clone().add(V(0,.75,item.home.z>p.pos.z+2.75?1.25:-1.25));look(e,eye,at);
  assert.ok(e.pick()===item.body,'Körper greifbar: '+item.kind+' / '+e.pick()?.name);click(0);assert.ok(e.held===item.body,'gehalten: '+item.kind+' / '+e.held?.name);
  // Der Spieler läuft zur Projektion und trägt den Körper mit dem originalen moveHeld.
  const target=p.pos.clone().add(V(0,1.25,0));look(e,target.clone().add(V(0,.45,-1.1)),target);e.moveHeld();p.update(.016);assert.ok(p.target.visible,item.kind);
  click(0);assert.ok(p.body===item,'Projektor geladen: '+item.kind);assert.ok(p.model);assert.ok(!item.body.visible);assert.equal(e.held,null);
  p.setFoldingProgress(.5);p.setFoldingProgress(1);p.setFoldingProgress(0);
  assert.ok(!p.model.root.children.some(o=>Number.isNaN(o.position.x)));
  // Klick auf sichtbare Netzfläche (nicht auf ein Menü).
  let surface; p.model.root.traverse(o=>{if(!surface&&o.isMesh&&o.geometry?.attributes?.position?.count>2)surface=o;});
  surface.updateWorldMatrix(true,false);
  const arr=surface.geometry.attributes.position,idx=surface.geometry.index;
  const tri=[0,1,2].map(i=>V().fromBufferAttribute(arr,idx?idx.getX(i):i).applyMatrix4(surface.matrixWorld));
  const center=tri.reduce((a,v)=>a.add(v),V()).multiplyScalar(1/3),normal=tri[1].clone().sub(tri[0]).cross(tri[2].clone().sub(tri[0])).normalize();
  if(normal.lengthSq()>.001){look(e,center.clone().addScaledVector(normal,1.2),center);assert.ok(e.pick()===p.display,'Netz per Raycast greifbar: '+item.kind+' / '+e.pick()?.name);click(0);}else p.retrieve();
  assert.ok(e.held===item.body,'gehalten: '+item.kind+' / '+e.held?.name);assert.equal(p.model,null);assert.equal(p.body,null);
  look(e,item.home.clone().add(V(0,.6,-1.1)),item.home);e.moveHeld();click(2);
  assert.ok(item.body.visible);assert.ok(item.body.position.distanceTo(item.home)<1e-8);assert.equal(e.collisionBoxes(item.body).length,0);
 });
});
test('Raumaufbau: ursprüngliche Geometrieaufgaben + Tangram und zusätzliches SOMA bleiben kollisionsfrei; Projektionen sind Geister',()=>{
 for(const t of ['cat','bird','wing','step'])for(const s of ['stairs','chair','bathtub','diamond']){
 const e=makeEngine(),ctx={engine:e,completed:new Set(),difficulty:0,updates:[],fresh:freshFactory('holograms'),active:true,done(){return true;},feedback(){}};e.roomHalf=14;
 buildSpatial(ctx,'geometry');buildTangram(ctx,{figure:t,center:GEOMETRY_LAYOUT.tangram});buildSoma(ctx,{center:GEOMETRY_LAYOUT.soma,compact:true,figure:s});
 const before=[...e.objects].filter(([o,v])=>v.draggable&&!e.validObject(o)).map(([o])=>o.name);
 const b=new HolographicGlassBoard(e,{position:V(...GEOMETRY_LAYOUT.board),yaw:GEOMETRY_LAYOUT.boardYaw,scale:GEOMETRY_LAYOUT.boardScale}),p=new HologramProjector(e,{position:V(...GEOMETRY_LAYOUT.projector),yaw:GEOMETRY_LAYOUT.projectorYaw,scale:GEOMETRY_LAYOUT.projectorScale,tableZ:GEOMETRY_LAYOUT.tableZ,tableX:GEOMETRY_LAYOUT.tableX});
 const after=[...e.objects].filter(([o,v])=>v.draggable&&!e.validObject(o)).map(([o])=>o.name);
 assert.deepEqual(before,[],t+' / '+s);assert.deepEqual(after,before);
 for(const o of [b.root,p.root,...b.items.map(i=>i.root),...p.bodyItems.map(i=>i.body)]){assert.equal(e.collisionBoxes(o).length,0);assert.equal(e.solids.has(o),false);}
 }
});
test('Selektiver Bloom: Rendering ausserhalb des Geometrielevels und Engine-Zustand bleiben unverändert',()=>{
 const e=makeEngine(),ctx={engine:e,updates:[]},calls=[];
 const r=e.renderer={target:null,autoClear:true,shadowMap:{autoUpdate:true},color:new T.Color(0x445566),alpha:1,
  render(s,c){calls.push({s,c,mask:c.layers.mask,target:this.target});},
  getRenderTarget(){return this.target;},setRenderTarget(t){this.target=t;},
  getDrawingBufferSize(v){return v.set(800,600);},getClearColor(v){return v.copy(this.color);},
  getClearAlpha(){return this.alpha;},setClearColor(c,a){this.color.set(c);this.alpha=a;}};
 e.scene.background=new T.Color(0x123456);const bg=e.scene.background,orig=r.render;
 const tool=installGeometryHolograms(ctx);r.render(e.scene,e.camera);
 assert.equal(calls.length,5);assert.equal(calls[0].mask,1);assert.equal(calls[1].mask,1<<7);assert.equal(e.camera.layers.mask,1);assert.equal(e.scene.background,bg);assert.equal(r.target,null);assert.equal(r.autoClear,true);assert.equal(r.shadowMap.autoUpdate,true);assert.equal(r.color.getHex(),0x445566);
 e.levelCleanup();assert.equal(r.render,orig);assert.ok(!tool.bloom.active);
});

test('Projektor: beginnt geschlossen, öffnet vollständig, schliesst vor jedem nächsten Netz; Körpergrösse bleibt konstant',()=>{
 const e=makeEngine(),p=new HologramProjector(e,{table:false,standalone:true});
 for(const kind of ['cube','cuboid','prism','pyramid','tetra','cylinder','cone','sphere']){
  p.stopPreview();assert.ok(p.previewNet(kind));assert.equal(p.progress,1);const scale=p.model.root.scale.x;
  p.update(1.6);assert.equal(p.progress,1);
  p.update(2.4);assert.ok(p.progress<1e-9);assert.equal(p.index,0);
  p.update(2);assert.ok(p.progress<1e-9);
  p.update(2.4);assert.ok(p.progress>1-1e-9);
  p.update(1.61);assert.equal(p.index,p.total>1?1:0);assert.ok(p.progress>1-1e-9);assert.equal(p.model.root.scale.x,scale);
  p.update(4);assert.ok(p.progress<1e-9);
 }
});
test('Glastafel: nur ein Inhalt und nur dessen Greiffläche; Weiter/Zurück per Raycast',()=>{
 const e=makeEngine(),b=new HolographicGlassBoard(e);
 withInput(e,click=>{
  const aim=o=>{const at=o.getWorldPosition(V());look(e,at.clone().add(V(0,0,-1.5)),at);assert.ok(e.pick()===o);};
  const ids=['curve','line','ray','segment','point','angle','coordinates','perpendicular','parallel'];
  for(const id of ids){assert.equal(b.page.id,id);assert.equal(b.items.filter(x=>x.hit.visible).length,ids.indexOf(id)<5||id==='perpendicular'||id==='parallel'?1:0);aim(b.navNext);click(0);b.update(.1);}
  assert.equal(b.page.id,'curve');aim(b.navPrevious);click(0);assert.equal(b.page.id,'parallel');
 });
});

test('Glastafel und Projektor: neue Effekte bleiben reine Lichtobjekte, Höhe und Punktposition stimmen',()=>{
 const e=makeEngine(), b=new HolographicGlassBoard(e),p=new HologramProjector(e,{table:false,scale:1.12});
 assert.equal(p.sparks.points.geometry.attributes.position.count,96);assert.equal(p.sparks.points.isPoints,true);
 assert.ok(p.cone.position.y*p.scale+p.coneHeight*p.scale/2>e.roomLimits().max.y*.85);
 assert.ok(p.cone.position.y*p.scale+p.coneHeight*p.scale/2<e.roomLimits().max.y);
 for(const o of [p.sparks.points,p.cone,b.hud,b.magic.trail,b.magic.burst]){assert.equal(o.userData.noCollider,true);assert.equal(o.castShadow,false);assert.ok(!e.solids.has(o));}
 const before=p.sparks.mat.uniforms.uTime.value;p.update(.2);assert.ok(p.sparks.mat.uniforms.uTime.value>before);
 const item=b.items.find(x=>x.id==='point');assert.ok(item.root.children.some(x=>x.isLineSegments&&x.geometry.attributes.position.count===6));
 assert.ok(item.home.distanceTo(b.pos(1234,440,.08))<1e-8);assert.ok(item.hit.position.distanceTo(b.pos(1234,440,.055))<1e-8);
 assert.equal(b.setPage('linear'),false);assert.equal(b.setPage('parallel'),true);assert.equal(b.setPage('perpendicular'),true);
 assert.ok(p.previewNet('cube'));const cubeBox=new T.Box3().setFromObject(p.model.root);assert.ok(cubeBox.getSize(V()).y>1.9);
});

test('Elektrisches Greifgeräusch: startet erst mit Benutzeraktion, Hum und Ausblendung über gemeinsamen Audiokontext',async()=>{
 const {HologramAudio}=await import('../levels/hologram-visuals.js');
 const events=[],nodes=[];
 const param=()=>({value:0,setValueAtTime(v){this.value=v;},exponentialRampToValueAtTime(v){this.value=v;},cancelAndHoldAtTime(){},setTargetAtTime(v,t,k){events.push(['fade',v,t,k]);}});
 const node=kind=>{const n={kind,frequency:param(),gain:param(),Q:param(),connect(to){return to;},disconnect(){events.push(['disconnect',kind]);},start(t){events.push(['start',kind,t]);},stop(t){events.push(['stop',kind,t]);}};nodes.push(n);return n;};
 const c={state:'running',currentTime:5,sampleRate:1000,destination:node('out'),createGain:()=>node('gain'),createOscillator:()=>node('osc'),createBiquadFilter:()=>node('filter'),createBufferSource:()=>node('noise'),createBuffer:(ch,n,rate)=>({sampleRate:rate,getChannelData:()=>new Float32Array(n)})};
 let unlocks=0;const a=new HologramAudio({ctx:c,unlock(){unlocks++;}});
 assert.equal(unlocks,0);assert.equal(a.voice,null);a.start();assert.equal(unlocks,1);assert.ok(a.voice);assert.equal(a.voice.sine.frequency.value,64);assert.equal(a.voice.tri.frequency.value,96);
 a.stop();assert.equal(a.voice,null);assert.equal(a.wanted,false);assert.ok(events.some(x=>x[0]==='fade'&&x[3]===.047));assert.ok(events.some(x=>x[0]==='stop'&&x[1]==='osc'));
 a.dispose();
});

test('Greifbare Relationen: nach Drehung bleiben Geraden parallel bzw. orthogonal, Markierung ist räumlich',()=>{
 const e=makeEngine(),b=new HolographicGlassBoard(e);
 for(const id of ['parallel','perpendicular']){
  b.setPage(id);const item=b.items.find(i=>i.id===id);const at=b.root.localToWorld(item.home.clone());
  withInput(e,click=>{look(e,at.clone().add(V(0,0,-1.55)),at);click(0);assert.equal(e.held,item.root);e.rotate(item.root,'R');b.update(.2);e.rotate(item.root,'Q');b.update(.2);
   const [u,v]=item.relationBeams.map(x=>V(0,1,0).applyQuaternion(x[0].quaternion));
   assert.ok(Math.abs(Math.abs(u.dot(v))-(id==='parallel'?1:0))<1e-6);
   assert.ok(item.relationBeams.every(x=>x[0].scale.y>2));assert.equal(e.solids.has(item.root),false);
   if(id==='perpendicular')assert.ok(item.root.children.some(o=>o.geometry?.type==='TubeGeometry'));
   click(2);b.update(.4);assert.equal(item.root.visible,false);
  });
 }
});

test('Planimetrie: alle zehn ebenen Figuren über Raycast aufnehmen, projizieren, zurückholen, erneut ablegen',()=>{
 const e=makeEngine(),p=new HologramProjector(e,{table:false,standalone:false});
 p.makeTheoremCards(1,0);
 assert.equal(p.bodyItems.length,10);
 for(const item of p.bodyItems)withInput(e,click=>{
  assert.equal(item.body.children.length,1);assert.equal(item.body.children[0].geometry.type,'ShapeGeometry');assert.equal(item.body.children[0].geometry.boundingBox.min.z,0);assert.equal(item.body.children[0].geometry.boundingBox.max.z,0);
  const at=item.home.clone();look(e,at.clone().add(V(0,.8,-.85)),at);
  assert.equal(e.pick(),item.body,item.kind+' greifbar');click(0);assert.equal(e.held,item.body);
  const goal=p.pos.clone().add(V(0,1.3,0));look(e,goal.clone().add(V(0,.35,-1.05)),goal);e.moveHeld();p.update(.016);
  assert.ok(p.target.visible,item.kind);click(0);assert.equal(e.held,null);assert.equal(p.body,item);assert.ok(p.model.planar);
  // Ein ganzer Animationszyklus pro Figur, keine neue 3D-Modellerzeugung.
  const old=p.model;for(let t=0;t<22;t+=.5)p.update(.5);assert.equal(p.model,old);assert.equal(e.collisionBoxes(p.model.root).length,0);
  const center=p.display.getWorldPosition(V());look(e,center.clone().add(V(0,0,-1.3)),center);
  assert.equal(e.pick(),p.display);click(0);assert.equal(e.held,item.body);assert.equal(p.model,null);
  look(e,at.clone().add(V(0,.7,-1)),at);e.moveHeld();click(2);assert.equal(e.held,null);assert.ok(item.body.position.distanceTo(at)<1e-8);
 });
});
