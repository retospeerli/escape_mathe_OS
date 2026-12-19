// Kanonische SOMA-Geometrien. Farb/Form-Zuordnung: Kallmeyer/Friedrich,
// Produkt 12062 (EAN 4250344920625), Foto aller sieben Einzelteile.
// https://www.friedrich-verlag.de/shop/media/catalog/product/1/2/12062-4.jpg
// Farbkorrektur nach der Vorlage des Nutzers: Dreiling weiss, chiraler Vierling rot.
export const PIECES=Object.freeze([
 {id:'white',name:'Weiss',color:0xf1f1e9,cells:[[0,0,0],[1,0,0],[0,1,0]]},
 {id:'green',name:'Grün',color:0x14ad42,cells:[[0,0,0],[1,0,0],[2,0,0],[1,0,1]]},
 {id:'blue',name:'Blau',color:0x0963cf,cells:[[0,0,0],[0,1,0],[1,0,0],[0,1,-1]]},
 {id:'red',name:'Rot',color:0xdf151a,cells:[[0,0,0],[0,1,0],[1,0,0],[0,1,1]]},
 {id:'yellow',name:'Gelb',color:0xf4d200,cells:[[0,0,0],[1,0,0],[2,0,0],[2,1,0]]},
 {id:'black',name:'Schwarz',color:0x16191c,cells:[[0,0,0],[1,0,0],[0,1,0],[0,0,1]]},
 {id:'orange',name:'Orange',color:0xff8618,cells:[[0,0,0],[1,0,0],[1,1,0],[2,1,0]]}
]);
const FULL=(1<<27)-1;
const key=c=>c.join(',');
const sorted=a=>[...a].sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]);
export function normalize(cells){const mins=[0,1,2].map(i=>Math.min(...cells.map(p=>p[i])));return sorted(cells.map(p=>p.map((v,i)=>v-mins[i])))}
export const shapeKey=cells=>normalize(cells).map(key).join(';');
export function turn(cells,axis,direction=1){const n=direction<0?3:1;let result=cells;for(let i=0;i<n;i++)result=result.map(([x,y,z])=>axis==='x'?[x,-z,y]:axis==='y'?[z,y,-x]:[-y,x,z]);return normalize(result)}
export function orientations(cells){const first=normalize(cells),q=[first],seen=new Set([shapeKey(first)]);for(let i=0;i<q.length;i++)for(const axis of ['x','y','z']){const next=turn(q[i],axis),k=shapeKey(next);if(!seen.has(k)){seen.add(k);q.push(next)}}return q}
export const ORIENTATIONS=Object.fromEntries(PIECES.map(p=>[p.id,orientations(p.cells)]));
export const dimensions=cells=>[0,1,2].map(i=>1+Math.max(...cells.map(p=>p[i])));
export function translated(cells,anchor){return cells.map(p=>p.map((v,i)=>v+anchor[i]))}
export function voxelTarget(id,name,cells){
 const ordered=normalize(cells);
 if(ordered.length!==27||new Set(ordered.map(key)).size!==27)throw Error('SOMA-Ziel braucht genau 27 verschiedene Zellen');
 return {id,name,cells:ordered,dims:dimensions(ordered),index:new Map(ordered.map((c,i)=>[key(c),i]))};
}
const range=n=>Array.from({length:n},(_,i)=>i);
export const SOMA_TARGETS={
 cube:voxelTarget('cube','Würfel',range(3).flatMap(y=>range(3).flatMap(x=>range(3).map(z=>[x,y,z])))),
 stairs:voxelTarget('stairs','Treppe',range(3).flatMap(y=>range(4-y).flatMap(x=>range(3).map(z=>[x,y,z])))),
 chair:voxelTarget('chair','Stuhl',range(3).flatMap(x=>range(3).flatMap(z=>range(z===0?5:2).map(y=>[x,y,z])))),
 bathtub:voxelTarget('bathtub','Badewanne',range(5).flatMap(x=>range(3).flatMap(z=>range(z===1&&x>0&&x<4?1:2).map(y=>[x,y,z])))),
 diamond:voxelTarget('diamond','Diamant',range(3).flatMap(x=>range(3).flatMap(z=>range(5-x-z).map(y=>[x,y,z]))))
};
const DEFAULT=SOMA_TARGETS.cube;
export function maskOf(cells,target=DEFAULT){let mask=0;for(const c of cells){if(!c.every(Number.isInteger))return null;const index=target.index.get(key(c));if(index===undefined)return null;const bit=1<<index;if(mask&bit)return null;mask|=bit}return mask}
export function makePlacement(id,cells,anchor,target=DEFAULT){
 if(!ORIENTATIONS[id]?.some(c=>shapeKey(c)===shapeKey(cells)))return null;
 const oriented=normalize(cells),position=translated(oriented,anchor),mask=maskOf(position,target);if(mask===null)return null;return {id,cells:oriented,anchor:[...anchor],mask}
}
const targetCache=new WeakMap();
function targetPlacements(target){
 if(targetCache.has(target))return targetCache.get(target);
 const placements=PIECES.flatMap(p=>ORIENTATIONS[p.id].flatMap(c=>{
  const d=dimensions(c),result=[];for(let x=0;x<=target.dims[0]-d[0];x++)for(let y=0;y<=target.dims[1]-d[1];y++)for(let z=0;z<=target.dims[2]-d[2];z++){const p0=makePlacement(p.id,c,[x,y,z],target);if(p0)result.push(p0);}return result;
 }));
 const byCell=range(27).map(i=>placements.filter(p=>p.mask&(1<<i)));targetCache.set(target,byCell);return byCell;
}
function shuffled(array,random){const a=[...array];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
// Exakte Überdeckung aller 27 Rasterzellen; ausschliesslich echte Drehungen.
export function solve(fixed={},random=Math.random,target=DEFAULT){
 let mask=0,used=new Set(),result={},byCell=targetPlacements(target);
 for(const [id,p] of Object.entries(fixed)){
  const valid=makePlacement(id,p.cells,p.anchor,target);if(!valid||mask&valid.mask)return null;mask|=valid.mask;used.add(id);result[id]=valid
 }
 function visit(occupied){
  if(occupied===FULL)return used.size===7;
  let candidates=null;
  for(let i=0;i<27;i++){
   if(occupied&(1<<i))continue;
   const options=byCell[i].filter(p=>!used.has(p.id)&&!(p.mask&occupied));
   if(!options.length)return false;
   if(!candidates||options.length<candidates.length)candidates=options;if(candidates.length===1)break;
  }
  for(const p of shuffled(candidates,random)){result[p.id]=p;used.add(p.id);if(visit(occupied|p.mask))return true;used.delete(p.id);delete result[p.id]}
  return false
 }
 return visit(mask)?result:null
}
// Physische Aufbaufolge: in umgekehrter Reihenfolge kann jedes freie
// Teil parallel zu einer Raumachse aus dem Würfel herausgezogen werden.
// Nach unten ist der Tisch im Weg. So wird kein "verschachtelter", nur
// mathematisch lösbarer Start mit zwei fixierten Teilen erzeugt.
export function assemblyPath(solution,fixed){
 const maxStep=1+Math.max(...Object.values(solution).flatMap(p=>translated(p.cells,p.anchor)).flat()),remaining=new Set(Object.keys(solution)),dirs=[[0,1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]];
 function visit(){
  if(remaining.size===fixed.length)return [];
  for(const id of [...remaining]){
   if(fixed.includes(id))continue;
   const p=solution[id],cells=translated(p.cells,p.anchor),others=new Set();
   for(const other of remaining)if(other!==id)for(const c of translated(solution[other].cells,solution[other].anchor))others.add(key(c));
   for(const dir of dirs){
    let free=true;
    for(let step=1;step<=maxStep;step++)if(cells.some(c=>others.has(key(c.map((v,j)=>v+step*dir[j]))))){free=false;break;}
    if(!free)continue;
    remaining.delete(id);const rest=visit();remaining.add(id);
    if(rest)return [...rest,{id,dir}];
   }
  }
  return null;
 }
 return visit();
}
export function createSoma(random=Math.random,target=DEFAULT){
 const ids=PIECES.map(p=>p.id);
 for(let attempt=0;attempt<40;attempt++){
  const answer=solve({},attempt===0?random:Math.random,target);if(!answer)continue;
  const pairs=shuffled(ids.flatMap((id,i)=>ids.slice(i+1).map(other=>[id,other])),random);
  for(const fixed of pairs){
   // Die zwei Startteile dürfen nicht frei in der Luft schweben.
   const supports=new Set();let grew=true;while(grew){grew=false;for(const id of fixed){if(supports.has(id))continue;const p=answer[id],cells=translated(p.cells,p.anchor);if(cells.some(c=>c[1]===0)||cells.some(c=>[...supports].some(other=>translated(answer[other].cells,answer[other].anchor).some(q=>q[0]===c[0]&&q[1]===c[1]-1&&q[2]===c[2])))){supports.add(id);grew=true;}}}
   if(supports.size!==fixed.length||!assemblyPath(answer,fixed))continue;
   const initial=Object.fromEntries(fixed.map(id=>[id,answer[id]]));
   return {target,fixed,placements:{...initial},initial,selected:null,draft:null,assemblySolution:answer};
  }
 }
 throw Error('SOMA: keine physisch montierbare Startstellung gefunden');
}
export function canPlace(state,id,cells,anchor){
 if(state.fixed.includes(id))return {ok:false,reason:'Dieses Teil ist fest vorgegeben.'};
 const p=makePlacement(id,cells,anchor,state.target||DEFAULT);if(!p)return {ok:false,reason:'Das Teil liegt ausserhalb des Würfelrasters.'};
 for(const [other,pos] of Object.entries(state.placements))if(id!==other&&(pos.mask&p.mask))return {ok:false,reason:'Hier ist bereits ein anderes Teil im Weg.'};
 return {ok:true,placement:p}
}
export function place(state,id,cells,anchor){
 const check=canPlace(state,id,cells,anchor);if(check.ok)state.placements[id]=check.placement;return check
}
export function remove(state,id){if(state.fixed.includes(id))return false;delete state.placements[id];return true}
export function reset(state){state.placements={...state.initial};state.selected=null;state.draft=null}
export function isSolved(state){let mask=0;for(const p of PIECES){const v=state.placements[p.id];if(!v)return false;const a=makePlacement(p.id,v.cells,v.anchor,state.target||DEFAULT);if(!a||a.mask&mask)return false;mask|=a.mask}return mask===FULL}
