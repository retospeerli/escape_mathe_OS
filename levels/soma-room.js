import {T,V} from '../core/stations3d.js';
import {pieceMesh,cage} from '../components/soma-geometry.js';
import {PIECES,createSoma,normalize,dimensions,canPlace,place,remove,isSolved} from '../core/soma-model.js';
export function buildSoma(ctx){
 const e=ctx.engine,state=createSoma(),s=.50,origin=V(-s,s*.5,-s),root=e.levelRoot;
 e.setMainTableVisible(false);
 // Der ganze SOMA-Würfel steht direkt auf dem Boden in der Raummitte.
 const grid=cage(s,0x25b5bc);grid.position.set(0,.002,0);grid.userData.noCollider=true;root.add(grid);
 const footprint=new T.Mesh(new T.PlaneGeometry(3*s,3*s),new T.MeshBasicMaterial({color:0x347783,transparent:true,opacity:.18,depthWrite:false}));footprint.rotation.x=-Math.PI/2;footprint.position.y=.004;footprint.userData.noCollider=true;footprint.userData.ignoreRay=true;root.add(footprint);
 let ghost=null;
 const homes=[[-2.25,-1.65],[2.25,-1.65],[-2.25,1.65],[2.25,1.65],[0,2.35]];
 const pos=(a)=>origin.clone().add(V(...a).multiplyScalar(s));
 let freeIndex=0,done=false;
 function hideGhost(){if(ghost)ghost.visible=false;}
 function localCells(mesh,cells){const q=mesh.quaternion;return cells.map(c=>V(...c).applyQuaternion(q).toArray().map(Math.round));}
 function placement(mesh,id,cells){
  const raw=localCells(mesh,cells),mins=[0,1,2].map(k=>Math.min(...raw.map(c=>c[k]))),norm=normalize(raw),d=dimensions(norm);
  const base=mesh.position.clone().add(V(...mins).multiplyScalar(s));const a=base.clone().sub(origin).multiplyScalar(1/s).toArray().map(Math.round);
  const dist=base.distanceTo(pos(a));const good=dist<=s*.88&&a.every((v,k)=>v>=0&&v<=3-d[k]);const delta=pos(a).sub(V(...mins).multiplyScalar(s)).sub(mesh.position);const check=good?canPlace(state,id,norm,a):{ok:false};check.physical=check.ok&&e.snapDelta(mesh,delta);return {raw,mins,norm,a,delta,good,check};
 }
 function preview(mesh,id,cells){
  if(e.isRotating(mesh)){hideGhost();return;}
  const candidate=placement(mesh,id,cells);
  if(!candidate.good){hideGhost();return;}
  if(!ghost){ghost=new T.Group();ghost.userData.ignoreRay=true;ghost.userData.noCollider=true;for(let k=0;k<4;k++){const m=new T.Mesh(new T.BoxGeometry(s*.95,s*.95,s*.95),new T.MeshBasicMaterial({color:0x67ffb5,transparent:true,opacity:.46,depthWrite:false}));ghost.add(m);}root.add(ghost);}
  ghost.visible=true;const color=candidate.check.physical?0x67ffb5:0xff613d;
  ghost.children.forEach((m,k)=>{m.visible=k<candidate.norm.length;if(m.visible){m.position.copy(pos(candidate.norm[k].map((x,j)=>x+candidate.a[j])));m.material.color.setHex(color);}});
 }
 for(const p of PIECES){
  if(state.fixed.includes(p.id)){const fixed=state.placements[p.id];const m=pieceMesh(p.id,fixed.cells,s);m.name='Fest '+p.name;m.position.copy(pos(fixed.anchor));e.register(m,{solid:true,compoundCollider:true});continue;}
  const cells=normalize(p.cells),m=pieceMesh(p.id,cells,s),d=dimensions(cells),[x,z]=homes[freeIndex++];m.position.set(x-(d[0]-1)*s/2,s*.973/2,z-(d[2]-1)*s/2);root.add(m);m.name=p.name;let placed=false;
  function count(){ctx.somaProgress?.(Object.keys(state.placements).length);}
  e.register(m,{draggable:true,rotatable:true,solid:true,compoundCollider:true,rotateOnlyHeld:true,rotationStep:90,
   hoverHint:p.name+' · aufnehmen / drehen',isMounted:()=>placed,
   onGrab:()=>{if(done||ctx.require?.('soma')===false)return false;remove(state,p.id);placed=false;count();return true;},
   carryTarget:(obj,engine)=>engine.ray.ray.at(engine.carryDistance,V()),
   onMove:obj=>preview(obj,p.id,cells),
   onDrop:hideGhost,
   onHeldPlace:()=>{
    const a=placement(m,p.id,cells);
    // Ein Klick ausserhalb einer freien Rasterposition legt das Teil in
    // seiner tatsächlichen Lage ab. Niemals Home-Pose oder Drehung zurücksetzen.
    if(!a.good||!a.check.ok||!e.snapDelta(m,a.delta,true)){hideGhost();return undefined;}
    place(state,p.id,a.norm,a.a);placed=true;hideGhost();count();
    if(isSolved(state)){done=true;ctx.done('soma');}else e.audio.play('confirm');
    return true;
   }});

 }
 ctx.updates.push(()=>{if(!e.held)hideGhost()});return state;
}
