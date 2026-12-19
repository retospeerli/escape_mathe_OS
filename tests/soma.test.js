import test from 'node:test';
import assert from 'node:assert/strict';
import {PIECES,ORIENTATIONS,normalize,shapeKey,turn,createSoma,assemblyPath,solve,canPlace,place,remove,reset,isSolved} from '../core/soma-model.js';
import {CAMPAIGNS} from '../config.js';
import {token} from '../core/crypto.js';

test('Drei Kampagnen: gemeinsames Tutorial ausserhalb von jeweils zehn Mathematiklevels',()=>{
 assert.equal(CAMPAIGNS.length,3);
 for(const c of CAMPAIGNS){assert.equal(c.levels.length,10);assert.equal(c.tutorial.module,'soma');assert.ok(c.tutorial.available);assert.equal(c.tutorial.video,'assets/videos/00-soma.mp4')}
 assert.equal(token(CAMPAIGNS[0].levels[1],'Mathetest'),'BRBTDTLDXZ');
 assert.equal(new Set(CAMPAIGNS.map(c=>token(c.levels[0],'Mathetest'))).size,3)
});
test('Sieben verschiedene, zusammenhängende SOMA-Teile: 27 Würfel, alle Farben fest',()=>{
 assert.equal(PIECES.length,7);assert.equal(PIECES.reduce((n,p)=>n+p.cells.length,0),27);
 assert.equal(PIECES.filter(p=>p.cells.length===3).length,1);
 assert.equal(new Set(PIECES.map(p=>p.color)).size,7);
 assert.equal(PIECES.find(p=>p.id==='white').cells.length,3);assert.equal(PIECES.find(p=>p.id==='white').color,0xf1f1e9);assert.equal(PIECES.find(p=>p.id==='red').cells.length,4);assert.equal(PIECES.find(p=>p.id==='red').color,0xdf151a);
 const rotations=new Set();
 for(const p of PIECES){
  const cells=normalize(p.cells);
  const reached=new Set([cells[0].join(',')]);let last=0;
  while(last!==reached.size){last=reached.size;for(const c of cells)if(cells.some(d=>reached.has(d.join(','))&&d.reduce((n,v,i)=>n+Math.abs(v-c[i]),0)===1))reached.add(c.join(','))}
  assert.equal(reached.size,cells.length);
  for(const r of ORIENTATIONS[p.id]){assert.ok(!rotations.has(shapeKey(r)));rotations.add(shapeKey(r))}
 }
 assert.ok(!ORIENTATIONS.blue.some(o=>shapeKey(o)===shapeKey(PIECES.find(p=>p.id==='red').cells)));
});
test('90°-Drehungen: vier Schritte ergeben exakt die Originalform; keine Spiegelung',()=>{
 for(const p of PIECES)for(const axis of ['x','y','z']){
  let c=normalize(p.cells);for(let i=0;i<4;i++)c=turn(c,axis);
  assert.equal(shapeKey(c),shapeKey(p.cells));
  assert.equal(shapeKey(turn(turn(p.cells,axis),axis,-1)),shapeKey(p.cells))
 }
});
test('200 zufällige Startstellungen: zwei feste Teile, garantiert lösbar; alle exakten Lösungen akzeptiert',()=>{
 const pairSet=new Set();
 for(let i=0;i<200;i++){
  const state=createSoma();assert.equal(state.fixed.length,2);assert.equal(assemblyPath(state.assemblySolution,state.fixed).length,5);assert.equal(Object.keys(state.placements).length,2);
  pairSet.add([...state.fixed].sort().join(','));
  const locked=state.fixed[0],p=state.placements[locked];
  assert.equal(remove(state,locked),false);assert.equal(place(state,locked,p.cells,p.anchor).ok,false);
  const answer=solve(state.placements);assert.ok(answer);
  for(const [id,part] of Object.entries(answer))if(!state.fixed.includes(id))assert.ok(place(state,id,part.cells,part.anchor).ok);
  assert.ok(isSolved(state));reset(state);assert.equal(Object.keys(state.placements).length,2);assert.ok(!isSolved(state))
 }
 assert.ok(pairSet.size>10)
});
test('Ausserhalb des Rasters und Kollisionsbelegung werden nicht akzeptiert',()=>{
 const state=createSoma(()=>.5);const free=PIECES.find(p=>!state.fixed.includes(p.id));
 assert.ok(!canPlace(state,free.id,free.cells,[-1,0,0]).ok);
 const fixed=state.placements[state.fixed[0]];
 // Finde mindestens einen Platzierungsversuch mit einer Überschneidung.
 let collision=false;
 for(const cells of ORIENTATIONS[free.id])for(let x=0;x<3;x++)for(let y=0;y<3;y++)for(let z=0;z<3;z++){
  const check=canPlace(state,free.id,cells,[x,y,z]);
  if(!check.ok&&check.reason.includes('Weg'))collision=true
 }
 assert.ok(collision);assert.equal(Object.keys(state.placements).length,2)
});
