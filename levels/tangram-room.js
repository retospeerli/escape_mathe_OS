import {T,V,box,material,panel,text} from '../core/stations3d.js';
import {fresh,shuffle} from '../core/run-variation.js';
import {TANGRAM_PARTS,FIGURES,fits,outline,shapeBounds,magneticShifts} from '../core/tangram-model.js';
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
 const root=new T.Group();root.name='Bauplatte Tangram · '+def.name;root.userData.walkThrough=true;root.position.set(center[0],0,center[1]);e.add(root);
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
 // Die Vorschau ist ein separater, dicker grüner Linienring. Sie ist
 // weder ein Kollisionskörper noch ein anklickbares Objekt.
 const preview=new T.Group();preview.name='Tangram · Einrastvorschau';preview.userData.noCollider=true;preview.userData.ignoreRay=true;preview.visible=false;e.add(preview,{solid:false});
 const ghostMat=new T.MeshBasicMaterial({color:0x39ff80,depthTest:false,depthWrite:false,toneMapped:false});
 const ghostGeometry=new T.CylinderGeometry(.012,.012,1,8);
 const ghostLines=Array.from({length:4},()=>{const line=new T.Mesh(ghostGeometry,ghostMat);line.renderOrder=50;preview.add(line);return line;});
 const hidePreview=()=>{preview.visible=false;};
 function candidates(m,loc){
  if(!isFlat(m))return [];
  const p=worldPoly(m,loc),others=[...placed.values()];
  // Magnetischer Fang ist lokal: ausserhalb der Bauplatte keine teuren
  // geometrischen Kandidaten oder Wege berechnen.
  const bound=shapeBounds([p]);
  if(bound.maxX< -width/(2*scale)-.6||bound.minX>width/(2*scale)+.6||bound.maxZ< -depth/(2*scale)-.6||bound.minZ>depth/(2*scale)+.6)return [];
  // Auch frei abgelegte, flach auf dem Feld ruhende Teile bieten eine
  // Kante zum Andocken, selbst wenn sie nicht als eingesetzt zählen.
  for(const part of pieces)if(part.mesh!==m&&!placed.has(part.id)&&isFlat(part.mesh)&&Math.abs(part.mesh.position.y-(BOARD+HEIGHT/2))<.012){
   const q=worldPoly(part.mesh,part.loc);
   if(q.some(([x,z])=>Math.abs(x*scale)<=width/2+.01&&Math.abs(z*scale)<=depth/2+.01))others.push(q);
  }
  const edges=[...rim,...others.flatMap(q=>q.map((a,i)=>[a,q[(i+1)%q.length]]))];
  const result=[];
  for(const {shift:[dx,dz],distance,kind} of magneticShifts(p,edges,offset)){
   const candidate=p.map(([x,z])=>[x+dx,z+dz]);
   if(fits(candidate,polys,others))result.push({distance,kind,poly:candidate,pos:m.position.clone().add(V(dx*scale,BOARD+HEIGHT/2-m.position.y,dz*scale))});
  }
  return result;
 }
 // Vorschau und wirkliche Montage verwenden identische Platz-/Wegprüfung.
 // Der Kontrollweg von oben vermeidet, dass passende Teilkanten während
 // des Absenkens an einem bereits platzierten Teil hängenbleiben.
 function chooseCandidate(m,loc){
  const options=candidates(m,loc);if(!options.length)return null;
  const obstacles=e.obstacles(m);
  for(const cand of options){
   const delta=cand.pos.clone().sub(m.position);
   if(e.snapDelta(m,delta,false,obstacles))return {...cand,delta};
   const y=Math.max(m.position.y,BOARD+HEIGHT/2+.28),path=[V(m.position.x,y,m.position.z),V(cand.pos.x,y,cand.pos.z),cand.pos];
   if(e.snapPath(m,path,false,obstacles))return {...cand,path};
  }
  return null;
 }
 function showPreview(cand){
  if(!cand){hidePreview();return;}
  const points=cand.poly.map(([x,z])=>V(center[0]+x*scale,BOARD+.012,center[1]+z*scale));
  ghostLines.forEach((line,i)=>{
   line.visible=i<points.length;if(!line.visible)return;
   const a=points[i],b=points[(i+1)%points.length],d=b.clone().sub(a);
   line.position.copy(a).add(b).multiplyScalar(.5);line.scale.set(1,d.length(),1);line.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());
  });preview.visible=true;
 }
 // Nur in einer bereits fehlerhaften Überlappung: aus den beteiligten
 // Tangramteilen herauslösen, niemals durch einen SOMA- oder Möbelkörper.
 function recoverOverlap(m){
  const own=e.collisionBoxes(m),stuck=new Set(pieces.filter(p=>p.mesh!==m&&e.collisionBoxes(p.mesh).some(b=>own.some(a=>e.overlaps(a,b)))).map(p=>p.mesh));
  if(!stuck.size)return;
  const obstacles=e.obstacles(m,{ignore:stuck}),bounds=e.bounds(m);
  const top=Math.max(...[...stuck].map(p=>e.bounds(p).max.y));
  const options=[V(0,Math.max(.02,top-bounds.min.y+.015),0)];
  for(const r of [.15,.30,.55,.85,1.20,1.65])for(let i=0;i<8;i++)options.push(V(Math.cos(i*Math.PI/4)*r,0,Math.sin(i*Math.PI/4)*r));
  for(const delta of options){
   // Die schon überlappenden Teile werden nur für den Fluchtweg
   // ausgeblendet. Der Endpunkt wird gegen alle Festkörper geprüft.
   if(e.translationPlan(m,delta,obstacles).distanceToSquared(delta)>1e-10)continue;
   if(e.tryPose(m,m.position.clone().add(delta)))return;
  }
 }
 // Hebt das gegriffene Teil an. Liegt ein anderes loses Tangramteil
 // darauf, wird nur der tatsächlich blockierende Stapel von oben nach
 // unten mit angehoben; danach wirkt normal die Schwerkraft.
 function liftForGrab(m){
  recoverOverlap(m);
  const delta=V(0,.28,0);
  if(e.snapDelta(m,delta,true))return;
  const stack=new Set([m]);let changed=true;
  while(changed){changed=false;for(const a of [...stack])for(const p of pieces){
   const b=p.mesh;if(stack.has(b)||e.objects.get(b)?.isMounted?.())continue;
   if(e.bounds(b).getCenter(V()).y<=e.bounds(a).getCenter(V()).y+.002)continue;
   if(e.translationPlan(a,delta,e.collisionBoxes(b)).distanceToSquared(delta)>1e-10){stack.add(b);changed=true;}
  }}
  const order=[...stack].sort((a,b)=>e.bounds(b).min.y-e.bounds(a).min.y),before=order.map(p=>p.position.clone());
  for(const p of order)if(!e.snapDelta(p,delta,true)){
   order.forEach((obj,i)=>{obj.position.copy(before[i]);obj.updateWorldMatrix(true,true);});return;
  }
 }
 function checkSolved(){
  if(solved||placed.size!==7||ctx.tutorial&&ctx.current?.()!=='tangram')return;
  if(ctx.done('tangram')!==false)solved=true;
 }
 let previewWait=0,lastMesh=null,lastPos=new T.Vector3(),lastQ=new T.Quaternion();
 function updatePreview(dt){
  checkSolved();
  const p=pieces.find(p=>p.mesh===e.held);
  if(!p||e.isRotating(p.mesh)){hidePreview();previewWait=0;lastMesh=null;return;}
  // Maximal 20 aufwendige Geometrieprüfungen pro Sekunde statt pro
  // Renderframe; die tatsächliche Montage wird immer sofort neu geprüft.
  previewWait-=dt??.05;
  if(dt!==undefined&&lastMesh===p.mesh&&previewWait>0){
   if(lastPos.distanceToSquared(p.mesh.position)>.14*.14||lastQ.angleTo(p.mesh.quaternion)>.05)hidePreview();
   return;
  }
  previewWait=.05;lastMesh=p.mesh;lastPos.copy(p.mesh.position);lastQ.copy(p.mesh.quaternion);
  showPreview(chooseCandidate(p.mesh,p.loc));
 }
 TANGRAM_PARTS.forEach((part,i)=>{
  const c=centerOf(part.poly),loc=part.poly.map(([x,z])=>[(x-c[0])*scale,(z-c[1])*scale]);
  const m=new T.Mesh(flatGeometry(loc,HEIGHT),material(part.color));m.userData.convexPrism={polygon:loc,height:HEIGHT};m.name='Tangramteil';m.userData.tangramPart=part.id;m.userData.walkThrough=true;
  m.add(new T.LineSegments(new T.EdgesGeometry(m.geometry),new T.LineBasicMaterial({color:0x273037,transparent:true,opacity:.6})));m.castShadow=true;m.receiveShadow=true;
  const [x,z]=homeOrder[i];m.position.set(center[0]+x,HEIGHT/2,center[1]+z);e.add(m);let mounted=false;
  e.register(m,{draggable:true,rotatable:true,solid:true,carryAssist:true,rotateOnlyHeld:true,rotationStep:45,boundsMesh:m,hoverHint:'Tangramteil aufnehmen · Q/E drehen, R/F oder T/G wenden',
   isMounted:()=>mounted,
   onGrab:()=>{placed.delete(part.id);mounted=false;hidePreview();ctx.tangramProgress?.(placed.size);liftForGrab(m);return true;},
   carryTarget:(obj,engine)=>{
    const ray=engine.ray.ray,point=ray.intersectPlane(new T.Plane(V(0,1,0),-BOARD),V());
    if(point&&point.distanceTo(engine.camera.position)<=engine.interactionReach+.15&&Math.abs(point.x-center[0])<=width/2+.8&&Math.abs(point.z-center[1])<=depth/2+.8)return point.add(V(0,.32+engine.bounds(obj).getSize(V()).y/2,0));
    return ray.at(engine.carryDistance,V());
   },
   onDrop:hidePreview,
   onHeldPlace:()=>{
    const cand=chooseCandidate(m,loc);hidePreview();
    if(!cand)return undefined; // frei ablegen, auch auf einem anderen Teil
    if(!(cand.path?e.snapPath(m,cand.path):e.snapDelta(m,cand.delta,true)))return undefined;
    mounted=true;placed.set(part.id,cand.poly);ctx.tangramProgress?.(placed.size);checkSolved();return true;
   }}); 
  pieces.push({id:part.id,mesh:m,loc,c,part});
 });
 // Startdrehungen variieren ebenfalls, jedoch nur bei freier Position.
 if(ctx.fresh){const turns=fresh(ctx,'tangram-turns',()=>pieces.map(()=>Math.floor(Math.random()*8)));for(let i=0;i<pieces.length;i++){const m=pieces[i].mesh;const q=new T.Quaternion().setFromAxisAngle(V(0,1,0),turns[i]*Math.PI/4);e.tryPose(m,m.position.clone(),q);}}
 ctx.updates?.push(updatePreview);
 return {figure,def,center,scale,offset,root,polys,rim,pieces,placed,preview,updatePreview};
}
