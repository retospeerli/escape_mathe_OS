import {T,V,box,material,panel,text} from '../core/stations3d.js';
import {fresh} from '../core/run-variation.js';
import {pieceMesh} from '../components/soma-geometry.js';
import {PIECES,createSoma,normalize,dimensions,canPlace,place,remove,isSolved,SOMA_TARGETS} from '../core/soma-model.js';
export function buildSoma(ctx,{center=[0,0],compact=false,figure='cube'}={}){
 const target=SOMA_TARGETS[figure],e=ctx.engine,state=fresh(ctx,'soma-start-'+figure,()=>createSoma(Math.random,target),undefined,v=>JSON.stringify(Object.entries(v.initial).sort(([a],[b])=>a.localeCompare(b)))),s=Math.max(...target.dims)>4?.42:.50,base=.045,dims=target.dims,origin=V(center[0]-(dims[0]-1)*s/2,s*.5+base,center[1]-(dims[2]-1)*s/2),root=e.levelRoot;
 e.setMainTableVisible(false);
 // Flache, solide Bauplatte, mit neutralem Umriss des Würfels.
 const plate=box(dims[0]*s+.08,base,dims[2]*s+.08,material(0x385355),center[0],base/2,center[1]);plate.name='SOMA-Bauplatte';e.add(plate);
 const pts=[],seen=new Set(),axes=[0,1,2];
 for(const c of target.cells)for(const axis of axes)for(const sign of [-1,1]){
  const n=[...c];n[axis]+=sign;if(target.index.has(n.join(',')))continue;
  const [a,b]=axes.filter(i=>i!==axis),side=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([u,v])=>{const q=[...c];q[axis]+=sign*.5;q[a]+=u;q[b]+=v;return q;});
  for(let j=0;j<4;j++){const p=side[j],q=side[(j+1)%4],key=[p.join(','),q.join(',')].sort().join('|');if(seen.has(key))continue;seen.add(key);for(const v of [p,q])pts.push(...origin.clone().add(V(...v).multiplyScalar(s)).toArray());}
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 const grid=new T.LineSegments(geo,new T.LineBasicMaterial({color:0x35c6cc,transparent:true,opacity:.65,depthWrite:false}));grid.userData.noCollider=true;grid.userData.ignoreRay=true;root.add(grid);
 const marker=panel(root,1.65,.21,center[0],base+.007,center[1]+dims[2]*s/2+.14,(c,w,h)=>text(c,'SOMA · '+target.name,w/2,h/2,h*.59),'#233e45');marker.mesh.rotation.x=-Math.PI/2;marker.mesh.userData.ignoreRay=true;
 let ghost=null;
 const homes=(compact?[[0,-2.25],[1.55,-1.7],[0,2.25],[1.55,1.7],[.2,3.55]]:[[-2.25,-1.65],[2.25,-1.65],[-2.25,1.65],[2.25,1.65],[0,2.35]]).map(([x,z])=>[x+center[0],z+center[1]]);
 const pos=(a)=>origin.clone().add(V(...a).multiplyScalar(s));
 let freeIndex=0,done=false;
 function hideGhost(){if(ghost)ghost.visible=false;}
 function localCells(mesh,cells){const q=mesh.quaternion;return cells.map(c=>V(...c).applyQuaternion(q).toArray().map(Math.round));}
 function placement(mesh,id,cells){
  const raw=localCells(mesh,cells),mins=[0,1,2].map(k=>Math.min(...raw.map(c=>c[k]))),norm=normalize(raw),d=dimensions(norm);
  const base=mesh.position.clone().add(V(...mins).multiplyScalar(s));const a=base.clone().sub(origin).multiplyScalar(1/s).toArray().map(Math.round);
  const dist=base.distanceTo(pos(a));const good=dist<=s*.88&&a.every((v,k)=>v>=0&&v<=dims[k]-d[k]);const delta=pos(a).sub(V(...mins).multiplyScalar(s)).sub(mesh.position);const check=good?canPlace(state,id,norm,a):{ok:false};check.physical=check.ok&&e.snapDelta(mesh,delta);return {raw,mins,norm,a,delta,good,check};
 }
 function preview(mesh,id,cells){
  if(e.isRotating(mesh)){hideGhost();return;}
  const candidate=placement(mesh,id,cells);
  if(!candidate.good){hideGhost();return;}
  if(!ghost){ghost=new T.Group();ghost.userData.ignoreRay=true;ghost.userData.noCollider=true;for(let k=0;k<4;k++){const m=new T.Mesh(new T.BoxGeometry(s*.95,s*.95,s*.95),new T.MeshBasicMaterial({color:0x67ffb5,transparent:true,opacity:.46,depthWrite:false}));ghost.add(m);}root.add(ghost);}
  ghost.visible=true;if(!candidate.check.physical){hideGhost();return;}
  const color=0x9ddbe1;
  ghost.children.forEach((m,k)=>{m.visible=k<candidate.norm.length;if(m.visible){m.position.copy(pos(candidate.norm[k].map((x,j)=>x+candidate.a[j])));m.material.color.setHex(color);}});
 }
 for(const p of PIECES){
  if(state.fixed.includes(p.id)){const fixed=state.placements[p.id];const m=pieceMesh(p.id,fixed.cells,s);m.name='Fest '+p.name;m.position.copy(pos(fixed.anchor));e.register(m,{solid:true,compoundCollider:true});continue;}
  const cells=normalize(p.cells),m=pieceMesh(p.id,cells,s),d=dimensions(cells),[x,z]=homes[freeIndex++];m.position.set(x-(d[0]-1)*s/2,s*.973/2,z-(d[2]-1)*s/2);root.add(m);m.name=p.name;let placed=false;
  function count(){ctx.somaProgress?.(Object.keys(state.placements).length);}
  e.register(m,{draggable:true,rotatable:true,solid:true,compoundCollider:true,carryAssist:true,rotateOnlyHeld:true,rotationStep:90,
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
    if(isSolved(state)){done=true;ctx.done('soma');}
    return true;
   }});

 }
 ctx.updates.push(()=>{if(!e.held)hideGhost()});return state;
}
