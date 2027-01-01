// Opt-in physical apparatus. Gold-standard SOMA and Tangram use their original engine paths.
import {T,V,box,material,panel,text} from './stations3d.js';
import {shuffle} from './run-variation.js';
export {T,V,box,material,panel,text,shuffle};
export const metal=()=>material(0x415866), dark=()=>material(0x263c49);
export const palette=[0xf2b44b,0x57b8d9,0xec7968,0x6fbf89,0xb994e2,0xf0efe4];
export function visual(mesh){mesh.userData.noCollider=true;mesh.userData.ignoreRay=true;return mesh;}
export function label(g,caption,x,y,z,w=.65,h=.15,bg='#294351',ink='#f4f8f5'){
 const p=panel(g,w,h,x,y,z,(c,W,H)=>text(c,caption,W/2,H/2,H*.67,ink,'center',W*.95),bg);p.mesh.userData.ignoreRay=true;return p;
}
// A single sentence, visually wrapped rather than turned into an input UI.
export function instructionPanel(g,sentence,x=0,y=3.16,z=.10,w=3.55,h=.40){
 const p=panel(g,w,h,x,y,z,null,'#203e4c');p.mesh.userData.ignoreRay=true;
 function write(value){
  p.mesh.userData.instruction=value; p.mesh.name='Auftrag: '+value;
  p.render((c,W,H)=>{const words=value.trim().split(/\s+/),lines=[];let line='';const size=Math.min(H*.38,W/36);
   c.font='600 '+size+'px system-ui, sans-serif';
   for(const word of words){const trial=line?line+' '+word:word;const measured=c.measureText?.(trial)?.width??trial.length*size*.53;if(line&&measured>W*.91){lines.push(line);line=word;}else line=trial;}
   if(line)lines.push(line);const fs=Math.min(size,H*.77/Math.max(1,lines.length));
   lines.forEach((l,i)=>text(c,l,W/2,H/2+(i-(lines.length-1)/2)*fs*1.15,fs,'#f3faf7','center',W*.93));
  });
 }
 write(sentence);return {mesh:p.mesh,write};
}
export function apparatus(ctx,id,title,pose){
 const e=ctx.engine,g=new T.Group();g.name=title;g.userData.wallApparatus=true;g.position.set(...pose.slice(0,3));g.rotation.y=pose[3]||0;e.add(g,{solid:false});
 const led=new T.Mesh(new T.SphereGeometry(.055,16,12),new T.MeshStandardMaterial({color:0xe1ab55,emissive:0x8a4b13,emissiveIntensity:.85}));led.position.set(1.43,2.58,.08);g.add(visual(led));led.userData.wallStatus=true;
 label(g,title,0,2.58,.03,2.72,.20).mesh.userData.wallSign=true;
 let solved=false,task=null;
 return {g,e,id,ctx,get instruction(){return task?.mesh.userData.instruction||'';},
  instruct(sentence){if(!sentence)return;if(task)task.write(sentence);else {task=instructionPanel(g,sentence);task.mesh.userData.wallSign=true;}},allowed:()=>!solved&&(ctx.require?.(id)!==false),get solved(){return solved;},
  finish(){if(solved||ctx.completed?.has(id))return false;if(ctx.tutorial&&ctx.current?.()!==id)return false;const ok=ctx.done(id);if(ok===false)return false;solved=true;led.material.color.setHex(0x78ffc4);led.material.emissive.setHex(0x36ef9e);return true;},
  watch(fn){ctx.updates.push(dt=>{if(!solved&&(!ctx.tutorial||ctx.current?.()===id))fn(dt);});}};
}
export function staticBody(a,...meshes){const g=new T.Group();g.add(...meshes);a.g.add(g);a.e.register(g,{solid:true});return g;}
export function backing(a,w=3.25,h=1.6,y=1.65){
 return staticBody(a,box(w,h,.12,metal(),0,y,-.08));
}
export function pedestal(a,w=3.25,h=.83,d=.85){return staticBody(a,box(w,h,d,metal(),0,h/2,.12));}
export function meshCylinder(r,h,mat,segments=48){return new T.Mesh(new T.CylinderGeometry(r,r,h,segments),mat);}
export function disk(r,d,mat){const m=meshCylinder(r,d,mat);m.rotation.x=Math.PI/2;return m;}
export function polyMesh(points,depth,mat){const s=new T.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();const geo=new T.ExtrudeGeometry(s,{depth,bevelEnabled:false});geo.translate(0,0,-depth/2);return new T.Mesh(geo,mat);}
export function ring(r,color=0x66ffb0){const m=new T.Mesh(new T.RingGeometry(r,r+.027,52),new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,opacity:.85,depthWrite:false,toneMapped:false}));return visual(m);}
export function planeAim(e,g,z=0){e.setRay();const normal=V(0,0,1).applyQuaternion(g.getWorldQuaternion(new T.Quaternion()));const p=e.ray.ray.intersectPlane(new T.Plane().setFromNormalAndCoplanarPoint(normal,g.localToWorld(V(0,0,z))),V());return p&&p.distanceTo(e.camera.position)<=e.interactionReach+.03?g.worldToLocal(p):null;}
export function localPose(a,p){return a.g.localToWorld(V(...p));}
// Matching slots recognise geometry, never correctness. The complete arrangement
// is evaluated separately every frame. Filled slots can always be emptied.
export function docks(a,{slots,pieces,validate,slotWidth=.46,slotHeight=.35,slotDepth=.10,showSlot=true,onSnap=null}){
 const {g,e}=a,placed=Array(slots.length).fill(null),models=[],ghosts=[];
 slots.forEach((s,i)=>{
  const w=s.w||slotWidth,h=s.h||slotHeight,p=s.p;
  if(showSlot){const frame=new T.Group();frame.position.set(...p);g.add(frame);
   const c=0x93acb5,m=material(c);
   // Four real guide rails, outside the centre where the physical piece sits.
   frame.add(visual(box(w+.025,.025,.04,m,0,h/2+.018,-slotDepth/2)),visual(box(w+.025,.025,.04,m,0,-h/2-.018,-slotDepth/2)),visual(box(.025,h,.04,m,-w/2-.018,0,-slotDepth/2)),visual(box(.025,h,.04,m,w/2+.018,0,-slotDepth/2)));
   if(s.caption)label(frame,s.caption,0,h/2+.14,.018,Math.max(w,.4),.12);
  }
  const ghost=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(w,h,slotDepth+.018)),new T.LineBasicMaterial({color:0x65ffb1,transparent:true,opacity:1,toneMapped:false}));ghost.position.set(...p);ghost.visible=false;g.add(visual(ghost));ghosts.push(ghost);
 });
 const target=(piece)=>{
  e.setRay();const ray=e.ray.ray;let best=-1,dist=Infinity;
  slots.forEach((s,i)=>{if(placed[i]&&placed[i]!==piece||s.accept&&!s.accept(piece))return;const p=localPose(a,s.p);const along=p.clone().sub(ray.origin).dot(ray.direction);if(along<0||along>e.interactionReach+.05)return;const d=ray.distanceToPoint(p);if(d<Math.max(s.w||slotWidth,s.h||slotHeight)*.56&&d<dist){best=i;dist=d;}});return best;
 };
 function clearGhost(){ghosts.forEach(m=>m.visible=false);}
 function mount(piece,i){
  if(i<0||placed[i]&&placed[i]!==piece||slots[i].accept&&!slots[i].accept(piece))return false;
  const goal=localPose(a,slots[i].p),obj=piece.obj;
  if(!e.snapDelta(obj,goal.clone().sub(obj.getWorldPosition(V())),true)){
   const p=g.worldToLocal(obj.getWorldPosition(V())),q=slots[i].p;let ok=false;
   for(const z of [.58,.96,1.24]){const way=[localPose(a,[p.x,p.y,z]),localPose(a,[q[0],q[1],z]),goal];if(e.snapPath(obj,way)){ok=true;break;}}
   if(!ok)return false;
  }
  const prev=placed.indexOf(piece);if(prev>=0)placed[prev]=null;placed[i]=piece;piece.slot=i;piece.mounted=true;clearGhost();onSnap?.(piece,i);return true;
 }
 pieces.forEach((p,i)=>{
  const obj=new T.Group();obj.name=p.name||String(p.value??i);obj.position.set(...p.home);g.add(obj);obj.add(p.mesh);
  if(p.caption)label(obj,p.caption,0,0,(p.depth||slotDepth)/2+.006,p.labelWidth||Math.max(.22,p.w||slotWidth-.04),p.labelHeight||.13,p.bg||'#e8efec','#183541');
  obj.updateMatrixWorld(true);const shape=new T.Box3().setFromObject(p.mesh),localSize=shape.getSize(V());const footY=p.home[1]-localSize.y/2-.004;
  if(footY>.035){const foot=box(Math.min(.19,p.w||slotWidth),.006,.12,metal(),p.home[0],footY,p.home[2]);staticBody(a,foot);}
  g.updateWorldMatrix(true,true);e.levelRoot.attach(obj);
  const piece={...p,obj,mounted:true,slot:-1};models.push(piece);
  e.register(obj,{draggable:true,solid:true,carryAssist:true,surface:'both',hoverHint:p.hint||'Aufnehmen',
   isMounted:()=>piece.mounted,
   carryTarget(){const p=g.worldToLocal(e.ray.ray.at(e.carryDistance,V()));p.z=Math.max(.28,p.z);return g.localToWorld(p);},
   onGrab(){if(!a.allowed())return false;if(piece.slot>=0)placed[piece.slot]=null;piece.slot=-1;piece.mounted=false;return true;},
   onMove(){clearGhost();const i=target(piece);if(i>=0)ghosts[i].visible=true;},
   onHeldPlace(){const i=target(piece);return i>=0?mount(piece,i):undefined;},
   onDrop(){clearGhost();},
  });
 });
 a.watch(()=>{if(!e.held&&validate(placed,models))a.finish();});
 return {placed,pieces:models,slots,mount,target,ghosts};
}
// Rotary shafts remain mounted. The player grabs the physical shaft and moves
// the view around its axle (or along the rail); no action increments a value.
export function rotor(a,obj,{angle=0,step=0,turn=null,limit=null,hint='Greifen und drehen',onRelease=null}={}){
 const {g,e}=a;let value=angle,prev=null,held=false;
 const apply=()=>{obj.rotation.z=value;turn?.(value);};apply();
 function aim(){
  const world=obj.getWorldPosition(V()),p=planeAim(e,g,g.worldToLocal(world.clone()).z+.08);if(!p)return null;const q=g.worldToLocal(world);
  if(Math.hypot(p.x-q.x,p.y-q.y)<.055)return null;return Math.atan2(p.y-q.y,p.x-q.x);
 }
 function rotateTo(v){value=limit?Math.max(limit[0],Math.min(limit[1],v)):v;apply();}
 function release(){held=false;prev=null;if(step)rotateTo(Math.round(value/step)*step);onRelease?.(value);return true;}
 e.register(obj,{draggable:true,solid:true,isMounted:()=>true,hoverHint:hint,
  onGrab(){if(!a.allowed())return false;held=true;prev=aim();return true;},
  carryTarget:()=>e.bounds(obj).getCenter(V()),
  onMove(){const p=aim();if(p==null)return;if(prev!=null){let d=p-prev;d=Math.atan2(Math.sin(d),Math.cos(d));if(Math.abs(d)<1.35)rotateTo(value+d);}prev=p;},
  onHeldPlace:release,onCancelCarry:release,onCarryLost:release});
 return {get value(){return value;},get held(){return held;},rotateTo,release};
}
export function slider(a,obj,{x,y0,y1,z,min=0,max=10,step=1,initial=min,change}){
 const {g,e}=a;let value=initial;
 function set(n){value=Math.max(min,Math.min(max,n));obj.position.set(x,y0+(y1-y0)*(value-min)/(max-min),z);change?.(value);}
 set(initial);
 function release(){set(Math.round(value/step)*step);return true;}
 e.register(obj,{draggable:true,solid:true,isMounted:()=>true,hoverHint:'Schieber greifen und bewegen',
  onGrab:()=>a.allowed(),carryTarget:()=>e.bounds(obj).getCenter(V()),onMove(){const p=planeAim(e,g,z+.05);if(p)set(min+(p.y-y0)/(y1-y0)*(max-min));},onHeldPlace:release,onCancelCarry:release,onCarryLost:release});
 return {get value(){return value;},set,release};
}
