import {T,V,box,material,panel,text} from '../core/stations3d.js';
import {fresh,shuffle} from '../core/run-variation.js';
import {TANGRAM_PARTS,FIGURES,area,fits,outline,shapeBounds} from '../core/tangram-model.js';
const HEIGHT=.095,BOARD=.045,SCALE=.52;
const centerOf=p=>p.reduce((a,b)=>[a[0]+b[0]/p.length,a[1]+b[1]/p.length],[0,0]);
function flatGeometry(poly,height){
 const s=new T.Shape();poly.forEach(([x,z],i)=>i?s.lineTo(x,-z):s.moveTo(x,-z));s.closePath();
 const g=new T.ExtrudeGeometry(s,{depth:height,bevelEnabled:false});g.rotateX(-Math.PI/2);g.translate(0,-height/2,0);return g;
}
export function buildTangram(ctx,{figure='square',center=[0,0],scale=SCALE}={}){
 const e=ctx.engine,def=FIGURES[figure],b=shapeBounds(def.polys),offset=[(b.minX+b.maxX)/2,(b.minZ+b.maxZ)/2];
 if(['cat','bird'].includes(figure))scale=Math.min(scale,2.75/Math.max(b.maxX-b.minX,b.maxZ-b.minZ));
 const polys=def.polys.map(p=>p.map(([x,z])=>[x-offset[0],z-offset[1]])),rim=outline(polys),placed=new Map(),pieces=[];let solved=false;
 const root=new T.Group();root.name='Bauplatte Tangram · '+def.name;root.position.set(center[0],0,center[1]);e.add(root);
 const width=(b.maxX-b.minX)*scale+.20,depth=(b.maxZ-b.minZ)*scale+.20;
 root.add(box(width,BOARD,depth,material(0x364c4d),0,BOARD/2,0));
 // Eine einheitliche Ziel-Fläche und ausschliesslich die Aussenkante,
 // niemals die sieben inneren Lösungskonturen.
 for(const p of polys){
  const geom=flatGeometry(p.map(([x,z])=>[x*scale,z*scale]),.002),m=new T.Mesh(geom,new T.MeshBasicMaterial({color:0x77989a}));m.position.y=BOARD+.002;m.userData.noCollider=true;root.add(m);
 }
 // Dezentes, einheitliches Einheitsraster, auf den Zielumriss begrenzt.
 const grid=[];for(let axis=0;axis<2;axis++){
  const other=1-axis,min=axis?b.minZ:b.minX,max=axis?b.maxZ:b.maxX;
  for(let i=Math.ceil(min);i<=Math.floor(max);i++){
   const k=i-offset[axis];
   for(const p of polys){
    const hits=[];for(let j=0;j<p.length;j++){
     const a=p[j],q=p[(j+1)%p.length],d=q[axis]-a[axis];if(Math.abs(d)<1e-9){if(Math.abs(a[axis]-k)<1e-9)hits.push(a[other],q[other]);continue;}
     const t=(k-a[axis])/d;if(t>=-1e-9&&t<=1+1e-9)hits.push(a[other]+t*(q[other]-a[other]));
    }
    if(hits.length>1){const lo=Math.min(...hits),hi=Math.max(...hits);if(hi-lo>1e-7)for(const h of [lo,hi])grid.push((axis?h:k)*scale,BOARD+.004,(axis?k:h)*scale);}
   }
  }
 }
 const gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(grid,3));root.add(new T.LineSegments(gg,new T.LineBasicMaterial({color:0x314f51,transparent:true,opacity:.27})));
 const lines=[];for(const [a,b] of rim)lines.push(a[0]*scale,BOARD+.006,a[1]*scale,b[0]*scale,BOARD+.006,b[1]*scale);
 const lineGeo=new T.BufferGeometry();lineGeo.setAttribute('position',new T.Float32BufferAttribute(lines,3));root.add(new T.LineSegments(lineGeo,new T.LineBasicMaterial({color:0xeaf2cd,depthTest:true})));
 const marker=panel(root,Math.min(width,2.3),.20,0,BOARD+.009,depth/2+.13,(c,w,h)=>text(c,'TANGRAM · '+def.name,w/2,h/2,h*.60),'#233e45');marker.mesh.rotation.x=-Math.PI/2;marker.mesh.userData.ignoreRay=true;
 const row=depth/2+1.42,homes=[[-1.65,-row],[0,-row],[1.65,-row],[-1.6,row],[-.1,row],[1.4,row],[-1.55,row+1.05]];
 const homeOrder=ctx.fresh&&scale<.40?fresh(ctx,'tangram-homes',()=>shuffle(homes)):homes;
 const toLocal=p=>[(p.x-center[0])/scale,(p.z-center[1])/scale];
 const isFlat=m=>Math.abs(V(0,1,0).applyQuaternion(m.quaternion).y)>1-1e-6;
 const worldPoly=(m,loc,pos=m.position)=>loc.map(([x,z])=>toLocal(V(x,0,z).applyQuaternion(m.quaternion).add(pos)));
 function candidates(m,loc){
  if(!isFlat(m))return [];
  const p=worldPoly(m,loc),coords=rim.flat(),other=[...placed.values()].flat(),vertices=[...coords,...other];
  const shifts=[[0,0]];
  // Neutraler Raster-/Kantenfang für jede Orientierung und jeden Teil.
  // Er verwendet nur die Umrisspunkte / bereits liegenden Teile sowie das
  // gleichmässige Halbraster, keinen vordefinierten Teil-Slot.
  for(const a of p){for(const v of vertices)shifts.push([v[0]-a[0],v[1]-a[1]]);
   shifts.push([Math.round(a[0]+offset[0])-offset[0]-a[0],Math.round(a[1]+offset[1])-offset[1]-a[1]]);
   shifts.push([Math.round((a[0]+offset[0])*2)/2-offset[0]-a[0],Math.round((a[1]+offset[1])*2)/2-offset[1]-a[1]]);
  }
  const unique=new Map();
  for(const [dx,dz] of shifts){const d=Math.hypot(dx,dz);if(d>.63)continue;const key=[dx,dz].map(n=>Math.round(n*1e6)).join(',');if(unique.has(key))continue;const candidate=p.map(([x,z])=>[x+dx,z+dz]);if(fits(candidate,polys,[...placed.values()]))unique.set(key,{distance:d,poly:candidate,pos:m.position.clone().add(V(dx*scale,BOARD+HEIGHT/2-m.position.y,dz*scale))});}
  return [...unique.values()].sort((a,b)=>a.distance-b.distance);
 }
 TANGRAM_PARTS.forEach((part,i)=>{
  const c=centerOf(part.poly),loc=part.poly.map(([x,z])=>[(x-c[0])*scale,(z-c[1])*scale]);
  const m=new T.Mesh(flatGeometry(loc,HEIGHT),material(part.color));m.userData.convexPrism={polygon:loc,height:HEIGHT};m.name='Tangramteil';m.userData.tangramPart=part.id;
  m.add(new T.LineSegments(new T.EdgesGeometry(m.geometry),new T.LineBasicMaterial({color:0x273037,transparent:true,opacity:.6})));m.castShadow=true;m.receiveShadow=true;
  const [x,z]=homeOrder[i];m.position.set(center[0]+x,HEIGHT/2,center[1]+z);e.add(m);let mounted=false;
  e.register(m,{draggable:true,rotatable:true,solid:true,rotateOnlyHeld:true,rotationStep:45,boundsMesh:m,hoverHint:'Tangramteil aufnehmen · Q/E drehen, R/F oder T/G wenden',
   isMounted:()=>mounted,
   onGrab:()=>{if(solved||ctx.require?.('tangram')===false)return false;placed.delete(part.id);mounted=false;ctx.tangramProgress?.(placed.size);return true;},
   carryTarget:(obj,engine)=>{
    const ray=engine.ray.ray,point=ray.intersectPlane(new T.Plane(V(0,1,0),-BOARD),V());
    if(point&&point.distanceTo(engine.camera.position)<=engine.interactionReach+.15&&Math.abs(point.x-center[0])<=width/2+.8&&Math.abs(point.z-center[1])<=depth/2+.8)return point.add(V(0,.32+engine.bounds(obj).getSize(V()).y/2,0));
    return ray.at(engine.carryDistance,V());
   },
   onHeldPlace:()=>{
    if(solved)return false;
    for(const cand of candidates(m,loc)){
     // Kontrollierter Einführweg von oben; konvexe Prismen erlauben an
     // schrägen Kanten echte Berührung, aber keine Überlappung.
     const y=Math.max(m.position.y,BOARD+HEIGHT/2+.27);
     if(!e.snapDelta(m,cand.pos.clone().sub(m.position),true)&&!e.snapPath(m,[V(m.position.x,y,m.position.z),V(cand.pos.x,y,cand.pos.z),cand.pos]))continue;
     mounted=true;placed.set(part.id,cand.poly);ctx.tangramProgress?.(placed.size);
     if(placed.size===7){solved=true;ctx.done('tangram');}
     return true;
    }
    return undefined; // ausserhalb des Umrisses frei ablegen; kein Reset
   }});
  pieces.push({id:part.id,mesh:m,loc,c,part});
 });
 // Startdrehungen variieren ebenfalls, jedoch nur bei freier Position.
 if(ctx.fresh){const turns=fresh(ctx,'tangram-turns',()=>pieces.map(()=>Math.floor(Math.random()*8)));for(let i=0;i<pieces.length;i++){const m=pieces[i].mesh;const q=new T.Quaternion().setFromAxisAngle(V(0,1,0),turns[i]*Math.PI/4);e.tryPose(m,m.position.clone(),q);}}
 return {figure,def,center,scale,offset,root,polys,rim,pieces,placed};
}
