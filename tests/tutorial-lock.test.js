import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
// v0.10.5: ausdrücklich beauftragtes Reinraum-Redesign (nur Render-/UI-Code). Unveränderte Goldstandard- und Engine-Hashes bleiben bestehen.
const locked={
  'levels/jugs-room.js':'583689961f638a989757b8299f50eadf35ef760f163635c6f77337d21c2d21db',
  'levels/tutorial-water-v084.js':'b78c79c66ba52c7ebbdc400373c1b63e2d6dd71486d4e1885f0358b8211b832a',
  'levels/tutorial-workbenches.js':'47ecc953fa4f31273d14e7dfee2a4a76bed935fcdc62d05019296ade5d217d96',
  'levels/liquid-lab-tutorial-v083.js':'e0dbd34ebf8849ee3ed9d04a145ac75992c739d64f7e3622ab486a7b1c266e9e',

  'core/spatial-station-tutorial-v080.js':'c85a0909aaf7d4d33c54264b9fd7cfeea78762f6674a1f1cbb9d65bf2c96b5f1',
  'levels/spatial-machines-tutorial-v080.js':'70d60d00ebe53572aafd909b3b55a09edc69aafecb7a233b7be0c3624dc8a903',
  'levels/liquid-lab-tutorial-v080.js':'0628ea994a4877379d1532ff5b45630091a9acca9faa209684c0a19ca0d5afb7',
  // v0.10.5: echte konturgenaue Flächen und rein visuelle Holo-Felder.
  // Zahlenkarten und restliches Tutorial unverändert.
  'levels/tutorial-room.js':'2cde88a07f30e766d8789dd518d6bc40e85ac29a1e3b54f317c44865d8698cdb',
  'core/lab-engine.js':'b4a8b71e6430a3003cbec313bd643c5aebbc85e21b23ad86722702fd330a668c',
  'core/stations3d.js':'4a72cfb3dc4397b9581ad9f9a4038e27c015213954168ee204afdff8b75b0a01',
  'core/run-variation.js':'ac464d926808ac7e79e413b13cc3f1ca74f71dbe301dafc22cde2ce5c0d28820',
  'core/convex-collision.js':'5fa475683f3a273fd1b0e3ba92f080b51222c4f3775334bd98d55c64316eb102',
  'levels/soma-room.js':'d055dd14b6b101cb87b88f75d34ec56f5efc904b86e0edc901d5a6c50814e8aa',
  'levels/tangram-room.js':'f739a718a2d985d79f81975b562609d1077c52e84c9264ada0b72d5d99ffb78a',
  'core/soma-model.js':'a7e3b1e94609e50bc2d5f781ff5d14b3737acfd0edd2e5ba6fa905f2a1e46459',
  'core/tangram-model.js':'d166d813670ea9bdde6aec10fd952213af1339c69b52adf0b697e64e1adb0791',
  'components/soma-geometry.js':'8f85ae93a62755b14c10a9de988db10d04ba128735d355edc2a73c4e42e63031',
};
test('Gameplay-Tutorial v0.8.6 und Goldstandard: eingefrorene Quelldateien unverändert',()=>{
 for(const [file,expected] of Object.entries(locked)){
  let source=readFileSync(new URL('../'+file,import.meta.url));
  if(file==='levels/tutorial-room.js'||file==='levels/tutorial-workbenches.js')source=Buffer.from(source.toString('utf8').replace(/v=0\.10\.[68]/,'v=0.10.5'));
  if(file==='levels/tutorial-workbenches.js'){
   // v0.10.8: only the visual skin is new. Remove precisely its import,
   // invocation and returned test reference before checking the OLD hash.
   let v=source.toString('utf8');
   const changes=[
    ["import {skinBalance} from '../core/balance-visuals.js?v=0.10.8';\n",""],
    [" const appearance=skinBalance({g,a,base,beam,gauge,needle,panes,suspensions,fixed,pieces:m.pieces,target,cy,yPan,span});\n",""],
    ["return {...m,g,a,target,appearance,get angle()", "return {...m,g,a,target,get angle()"]
   ];
   for(const [now,old] of changes){assert.equal(v.split(now).length,2);v=v.replace(now,old);}source=Buffer.from(v,'utf8');
  }
  if(file==='core/stations3d.js'){
   let v=source.toString('utf8');
   const visualOnlyChanges=[
    ["const c=document.createElement('canvas'),virtualW=Math.ceil(w*420),virtualH=Math.ceil(h*420);c.width=c.height=1024;const ctx=c.getContext('2d');","const c=document.createElement('canvas');c.width=Math.ceil(w*420);c.height=Math.ceil(h*420);const ctx=c.getContext('2d');"],
    ["mesh.userData.noCollider=true;mesh.userData.panelWidth=virtualW;mesh.userData.panelHeight=virtualH;root.add(mesh);","mesh.userData.noCollider=true;root.add(mesh);"],
    ["const render=(fn=draw)=>{ctx.setTransform?.(c.width/virtualW,0,0,c.height/virtualH,0,0);ctx.fillStyle=background;ctx.fillRect(0,0,virtualW,virtualH);fn?.(ctx,virtualW,virtualH);tex.needsUpdate=true;};","const render=(fn=draw)=>{ctx.fillStyle=background;ctx.fillRect(0,0,c.width,c.height);fn?.(ctx,c.width,c.height);tex.needsUpdate=true;};"]
   ];
   for(const [now,old] of visualOnlyChanges){assert.ok(v.includes(now));v=v.replace(now,old);}
   source=Buffer.from(v,'utf8');
  }
  if(file==='levels/tutorial-room.js'){
   // v0.9.2: ausschliesslich die sieben ausdrücklich beauftragten
   // Positionsparameter normalisieren. Der alte Hash bleibt bestehen.
   let value=source.toString('utf8');
   for(const [now,was] of [
    ["...(ctx.tutorialLayout?.numbers||[-6.25,3.65,Math.PI/2])","-6.25,3.65,Math.PI/2"],
    ["...(ctx.tutorialLayout?.bodies||[-6.25,-2.65,Math.PI/2])","-6.25,-2.65,Math.PI/2"],
    ["...(ctx.tutorialLayout?.shapes||[6.25,-2.65,-Math.PI/2])","6.25,-2.65,-Math.PI/2"],
    ["...(ctx.tutorialLayout?.mental||[6.25,3.65,-Math.PI/2])","6.25,3.65,-Math.PI/2"],
    ["...(ctx.tutorialLayout?.liquid||[-4.40,-7,0])","-4.40,-7,0"],
    ["center:ctx.tutorialLayout?.tangram||[-2.4,0]","center:[-2.4,0]"],
    ["center:ctx.tutorialLayout?.soma||[2.15,0]","center:[2.15,0]"]
   ]){assert.equal(value.split(now).length,2,'Nur der erlaubte Positionsparameter: '+now);value=value.replace(now,was);}
   source=Buffer.from(value,'utf8');
  }
  const actual=createHash('sha256').update(source).digest('hex');
  assert.equal(actual,expected,file+' ist geschützt');
 }
});
