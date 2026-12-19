import {T,V,material,box,screen,text,table} from '../core/stations3d.js';
import {pieceMesh,cage} from '../components/soma-geometry.js';
import {PIECES,createSoma,normalize,dimensions,canPlace,place,remove,isSolved} from '../core/soma-model.js';
export function buildSoma(ctx){
 const e=ctx.engine,state=createSoma(),s=.40,origin=V(-s,.818+s*.5,-s),root=e.levelRoot;
 e.setMainTableSize(4.5,2.2);e.setMainTableVisible(true);
 const rack=table(e,0,-3,0,'SOMA · Zwei Teile sind fest vorgegeben',4.5);
 const guide=screen(rack,4.22,.92,0,3.25,-.55,(c,w,h)=>{text(c,'Baue einen vollständigen 3 × 3 × 3-Würfel.',w/2,h*.19,h*.16);text(c,'Linksklick: Teil greifen / einsetzen · Rechtsklick: zurücklegen',w/2,h*.47,h*.105,'#b7d9db','center',w*.94);text(c,'Zum Drehen frei anheben · Q/E · R/F · T/G · Mausrad',w/2,h*.74,h*.12,'#9ce5bd','center',w*.93);});
 const grid=cage(s,0x0b8589);grid.position.set(0,.818,0);root.add(grid);
 let ghost=null;const floor=box(3*s,.018,3*s,material(0x536b70),0,.809,0);e.add(floor);
 const fixedText=screen(rack,4.22,.42,0,2.80,-.55,(c,w,h)=>text(c,'Fest: '+state.fixed.map(id=>PIECES.find(p=>p.id===id).name).join(' und '),w/2,h/2,h*.39,'#b1e5d5'));
 const homes=[[-1.65,.62],[-1.65,-.63],[1.65,.62],[1.65,-.63],[0,-2.45]];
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
  const cells=normalize(p.cells),m=pieceMesh(p.id,cells,s),d=dimensions(cells),[x,z]=homes[freeIndex++];m.position.set(x-(d[0]-1)*s/2,.8+s*.973/2,z-(d[2]-1)*s/2);root.add(m);m.name=p.name;const home=m.position.clone();let placed=false;
  function count(){fixedText.render((c,w,h)=>text(c,Object.keys(state.placements).length+' / 7 Teile eingesetzt',w/2,h/2,h*.49,'#a1efbd'));}
  function restore(){
   if(done||!e.tryPose(m,home,new T.Quaternion()))return false;
   remove(state,p.id);placed=false;hideGhost();count();return true;
  }
  e.register(m,{draggable:true,rotatable:true,solid:true,compoundCollider:true,rotateOnlyHeld:true,rotationStep:90,
   hoverHint:p.name+' · aufnehmen / drehen',isMounted:()=>placed,
   onGrab:()=>{if(done)return false;remove(state,p.id);placed=false;count();return true;},
   carryTarget:(obj,engine)=>engine.ray.ray.at(engine.carryDistance,V()),
   onMove:obj=>preview(obj,p.id,cells),
   onCancelCarry:restore,onHeldPlace:()=>{
    const a=placement(m,p.id,cells);
    if(!a.good||!a.check.ok||!e.snapDelta(m,a.delta,true)){e.audio.play('error');return false;}
    place(state,p.id,a.norm,a.a);placed=true;hideGhost();e.audio.play('confirm');count();
    if(isSolved(state)){done=true;ctx.done('soma');guide.render((c,w,h)=>text(c,'✓ SOMA-Würfel vollständig!',w/2,h/2,h*.24,'#9ce5bd'));}
    return true;
   }});

 }
 e.camera.position.set(0,1.7,4.2);e.pitch=-.05;e.applyView();ctx.updates.push(()=>{if(!e.held)hideGhost()});return state;
}
