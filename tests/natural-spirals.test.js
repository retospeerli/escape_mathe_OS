import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from '../vendor/three.module.min.js';
import {parseLocalGLB,createNaturalModel,makeConeSpirals} from '../levels/local-glb.js';
import {createAmmoniteOverlay,AMMONITE_DEFAULTS,AMMONITE_TILES} from '../levels/ammonite-projection.js';
import {NATURAL_ASSETS,NATURAL_DURATION,PHOTO_FAMILIES,PHOTO_RECT,PHOTO_SIZE,PHOTO_CROP,photoPoint,sampledPhotoPath,naturalFrame} from '../levels/natural-spirals.js';
import {FIB_DURATION,SPIRAL_TOTAL} from '../levels/figurative-maths.js';
import {createTaskProgress} from '../core/level-progress.js';
import {tutorialSteps} from '../levels/tutorial-room.js';

test('Alle Aufgaben, auch SOMA und Tangram, müssen in jeder beliebigen Reihenfolge erledigt werden',()=>{
 for(const ids of [tutorialSteps.map(x=>x.id),['f0','f1','holo-fibonacci','tangram','soma']]){
  for(const order of [ids,[...ids].reverse(),['soma',...ids.filter(i=>i!=='soma')],ids.filter(i=>i!=='soma').concat('soma'),ids.filter(i=>i!=='tangram').concat('tangram')]){
   let unlocked=0;const jingles=[],p=createTaskProgress(ids,{onDone:id=>jingles.push(id),onComplete:()=>unlocked++});
   assert.ok(ids.every(id=>p.require(id)));assert.equal(p.done('unbekannt'),false);
   order.forEach((id,i)=>{assert.equal(p.done(id),true);assert.equal(p.done(id),false);assert.equal(p.require(id),false);assert.equal(unlocked,i===ids.length-1?1:0);});
   assert.equal(p.completed.size,ids.length);assert.deepEqual(jingles,order);
  }
 }
});
test('Foto: 8/13 getrennte, händisch nachgezeichnete Schuppenreihen in entgegengesetzter Richtung',()=>{
 assert.deepEqual(PHOTO_SIZE,[1024,572]);assert.ok(readFileSync(new URL(NATURAL_ASSETS.photo)).length>50000);
 const [sx,sy,sw,sh]=PHOTO_CROP,r=PHOTO_RECT;
 for(const n of [8,13]){
  const paths=PHOTO_FAMILIES[n];assert.equal(paths.length,n);
  for(const path of paths){
   assert.ok(path.length>=4);for(const [x,y] of path)assert.ok(x>=sx&&x<=sx+sw&&y>=sy&&y<=sy+sh);
   const pts=sampledPhotoPath(path);assert.ok(pts.length>50);
   assert.ok(pts.every(([x,y])=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h));
   for(let i=0;i<path.length;i++){const target=photoPoint(path[i]),actual=pts[i*20];assert.ok(Math.hypot(actual[0]-target[0],actual[1]-target[1])<1e-6);}
   const q=path.at(-1),p=path[0],delta=Math.atan2(q[1]-289,q[0]-510)-Math.atan2(p[1]-289,p[0]-510);
   assert.ok(Math.sin(delta)*(n===8?1:-1)>0);
  }
 }
 assert.equal(SPIRAL_TOTAL,FIB_DURATION+NATURAL_DURATION);
 assert.equal(naturalFrame(0).count,0);assert.deepEqual([naturalFrame(9).family,naturalFrame(9).count],[8,8]);assert.deepEqual([naturalFrame(22).family,naturalFrame(22).count],[13,13]);assert.equal(naturalFrame(NATURAL_DURATION).kind,'ammonite');
});
test('Beide hochgeladenen GLB: echte Meshes, UVs, Originaltransformationen, exakt zentrierte Hologramme',()=>{
 for(const [kind,meshCount] of [['cone',1],['ammonite',4]]){
  const parsed=parseLocalGLB(readFileSync(new URL(NATURAL_ASSETS[kind])));
  assert.ok(parsed.images.length>=2&&parsed.json.materials[0].pbrMetallicRoughness.baseColorTexture);
  const model=createNaturalModel(parsed),meshes=[];model.root.traverse(o=>{if(o.isMesh)meshes.push(o);assert.ok(o.userData.noCollider);});
  assert.equal(meshes.length,meshCount);assert.ok(meshes.every(m=>m.geometry.index.count>50000&&m.geometry.getAttribute('uv').count===m.geometry.getAttribute('position').count));
  const bounds=new T.Box3().setFromObject(model.root,true),s=bounds.getSize(new T.Vector3());assert.ok(Math.abs(Math.max(s.x,s.y,s.z)-2.26)<1e-5);assert.ok(bounds.getCenter(new T.Vector3()).length()<1e-5);
  assert.ok(model.materials.every(m=>m.isShaderMaterial));model.update(2.1);assert.equal(model.materials[0].uniforms.uTime.value,2.1);model.dispose();
 }
});

test('Originale annotierte Fotos und Schema bytegenau; beide 3D-Spiralfamilien auf dem Original-GLB',()=>{
 const hashes={8:'6cb44fb90da970b068eef687d44d65d65ca119d20234355f9b5bddfd60723174',13:'f3be7851741b2c24285d54c32f9ae01d89efd148f222cfcc3b1376da0c7a7f55',schema:'3b92a63a88a3a51faa1e1c81c075851e600c8f09d28e5911d32cdf58e97a4b1c'};
 for(const [k,hash] of Object.entries(hashes))assert.equal(createHash('sha256').update(readFileSync(new URL(NATURAL_ASSETS[k]))).digest('hex'),hash);
 const model=createNaturalModel(parseLocalGLB(readFileSync(new URL(NATURAL_ASSETS.cone)))),s=makeConeSpirals(model);
 for(const n of [8,13]){
  const g=s.groups[n];assert.equal(g.children.length,1,'ein Draw-Call je Familie');assert.equal(g.userData.spiralCount,n);
  const mesh=g.children[0];assert.ok(!mesh.castShadow&&mesh.userData.noCollider);assert.equal(mesh.geometry.attributes.position.count,n*64*6*6);
 }
 assert.ok(s.groups[8].userData.direction<0&&s.groups[13].userData.direction>0);
 s.setMode(8,8);assert.ok(s.groups[8].visible&&!s.groups[13].visible);
 s.setMode(13,13);assert.ok(!s.groups[8].visible&&s.groups[13].visible);
 s.setMode('both',13);assert.ok(s.groups[8].visible&&s.groups[13].visible);
 for(const n of [8,13])assert.equal(s.groups[n].children[0].geometry.drawRange.count,n*64*6*6);
 s.dispose();model.dispose();
});

test('Ammonit: acht Fibonacci-Quadrate und blauer Viertelkreiszug liegen auf echten GLB-Dreiecken; ausserhalb keine schwebenden Linien',()=>{
 const model=createNaturalModel(parseLocalGLB(readFileSync(new URL(NATURAL_ASSETS.ammonite))));
 const overlay=createAmmoniteOverlay(model);assert.deepEqual(AMMONITE_TILES.map(t=>t.s),[1,1,2,3,5,8,13,21]);
 assert.ok(Number.isNaN(overlay.surface.depth(5,5)));
 const verify=()=>{
  const p=overlay.spiral.geometry.attributes.position;
  assert.ok(p.count>0&&p.count%8===0);
  for(let i=0;i<p.count;i+=8){let x=0,y=0,z=0;for(let j=0;j<8;j++){x+=p.getX(i+j)/8;y+=p.getY(i+j)/8;z+=p.getZ(i+j)/8;}
   assert.ok(Math.abs(z-overlay.surface.depth(x,y)-.013)<.0001);
  }
  const wire=overlay.squares.geometry.attributes.position;
  for(let i=0;i<wire.count;i++)assert.ok(Math.abs(wire.getZ(i)-overlay.surface.depth(wire.getX(i),wire.getY(i))-.013)<.0001);
 };
 verify();const original=overlay.spiral.geometry;
 overlay.set({boxes:false});assert.equal(overlay.spiral.geometry,original);assert.equal(overlay.squares.visible,false);
 overlay.set({scale:1.15,rotation:150,x:-.1,y:.1});verify();assert.notEqual(overlay.spiral.geometry,original);
 overlay.set(AMMONITE_DEFAULTS);verify();overlay.reveal(.5);assert.ok(overlay.spiral.geometry.drawRange.count<overlay.spiral.geometry.index.count);assert.ok(!overlay.squares.visible);overlay.reveal(1);assert.ok(overlay.squares.visible);
 assert.equal(overlay.root.children.length,2);assert.ok(overlay.root.children.every(m=>!m.castShadow&&m.userData.noCollider&&m.userData.ignoreRay));
 overlay.dispose();model.dispose();assert.equal(overlay.root.parent,null);
});
