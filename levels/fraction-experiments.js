import {T,V,box,material,panel,screen,button,text,fraction,later,stationFinish} from '../core/stations3d.js';
import {fresh,reduce,answerIs,fmt} from '../core/run-variation.js';
import {cakeTasks,liquidTasks} from '../core/task-variation.js';

const TAU=2*Math.PI;
function dispose(e,objects){for(const obj of objects){e.objects.delete(obj);e.solids.delete(obj);e.falling.delete(obj);e.rotations.delete(obj);obj.removeFromParent();obj.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();});}}
const decorative=o=>(o.userData.noCollider=true,o.userData.ignoreRay=true,o);
const roundAnswer=(ctx,id,board,last,next)=>{if(last){stationFinish(ctx,id,board);return;}ctx.engine.audio.play('confirm');board.render((c,w,h)=>text(c,'✓ Richtig!',w/2,h/2,h*.30,'#a7f2c2'));later(ctx,next,850);};
function cylinder(r,h,mat,segments=48){return new T.Mesh(new T.CylinderGeometry(r,r,h,segments),mat);}
function wedge(poly,h){const s=new T.Shape();poly.forEach(([x,z],i)=>i?s.lineTo(x,-z):s.moveTo(x,-z));s.closePath();const geo=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false});geo.rotateX(-Math.PI/2);geo.translate(0,-h/2,0);return geo;}
const diskColor=0x637e84;
export function buildCake(ctx,g){
 const e=ctx.engine,rounds=fresh(ctx,'f4',cakeTasks),board=screen(g,3.65,1.06,0,2.0,-.55),r=.60,h=.072,top=.845,center=V(0,top+h/2,-.025),world=()=>g.localToWorld(center.clone()),yaw=()=>g.getWorldQuaternion(new T.Quaternion());
 const tray=cylinder(r+.055,.045,material(diskColor),64);tray.position.set(0,top-.0225,center.z);g.add(tray);
 const frame=decorative(new T.Mesh(new T.TorusGeometry(r+.018,.013,8,64),material(0xcddbd9)));frame.rotation.x=-Math.PI/2;frame.position.set(0,top+.014,center.z);g.add(frame);
 let index=0,pieces=[],grid=null,placed=new Map(),busy=false;
 const task=()=>rounds[index],occupied=()=>new Set([...placed.values()].flat());
 const f=n=>fmt(reduce(n,task().D));
 function draw(){const t=task();board.render((c,w,H)=>{text(c,'Brüche zusammenlegen und kürzen',w/2,H*.13,H*.12,'#cfece8');text(c,f(t.a)+'  +  '+f(t.b)+'  =  ?',w/2,H*.42,H*.25);text(c,'Kreisteile aufnehmen · Q/E drehen · auf das Blech legen',w/2,H*.70,H*.085,'#b9d9de','center',w*.96);text(c,'Wenn beide liegen, auf die Tafel klicken · '+(index+1)+' / '+rounds.length,w/2,H*.90,H*.073,'#b9d9de','center',w*.96);});}
 function make(){
  dispose(e,pieces.map(p=>p.mesh));pieces=[];placed.clear();busy=false;if(grid){grid.removeFromParent();grid.geometry.dispose();grid.material.dispose();}
  const t=task(),lines=[];for(let k=0;k<t.D;k++){let a=k*TAU/t.D;lines.push(0,top+.001,center.z,Math.cos(a)*r,top+.001,center.z+Math.sin(a)*r);}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(lines,3));grid=decorative(new T.LineSegments(geo,new T.LineBasicMaterial({color:0xf0ead2,transparent:true,opacity:.65})));g.add(grid);
  [t.a,t.b].forEach((n,i)=>{
   const angle=n/t.D*TAU,segments=n*6,poly=[[0,0],...Array.from({length:segments+1},(_,j)=>[r*Math.cos(j*angle/segments),r*Math.sin(j*angle/segments)])];
   const mesh=new T.Mesh(wedge(poly,h),material(i?0x38b7c8:0xeeb465));mesh.name='Kreissegment '+f(n);mesh.userData.convexPrism={polygon:poly,height:h};mesh.castShadow=true;
   const mid=angle/2,dist=r*.64,lab=panel(mesh,Math.min(.22,.9*dist*angle),.15,Math.cos(mid)*dist,h/2+.003,Math.sin(mid)*dist,(c,w,H)=>{const [a,b]=reduce(n,t.D);fraction(c,a,b,w/2,H/2,H*.23,'#173e49')},i?'#a9e4eb':'#ffe3aa');lab.mesh.rotation.x=-Math.PI/2;lab.mesh.userData.ignoreRay=true;
   mesh.position.set(i?1.26:-1.26,.8+h/2,.13);g.add(mesh);g.updateMatrixWorld(true);e.levelRoot.attach(mesh);
   let mounted=false;const piece={mesh,n};pieces.push(piece);
   function atTray(engine){const p=engine.ray.ray.intersectPlane(new T.Plane(V(0,1,0),-top),V());return p&&p.distanceTo(engine.camera.position)<=engine.interactionReach+.2&&p.distanceTo(world().setY(top))<r+.20?p:null;}
   e.register(mesh,{solid:true,draggable:true,rotatable:true,rotateOnlyHeld:true,rotationStep:360/t.D,rotationKeys:['Q','E'],boundsMesh:mesh,isMounted:()=>mounted,
    hoverHint:'Kreissegment aufnehmen · Q/E drehen',
    onGrab:()=>{if(busy)return false;mounted=false;placed.delete(i);return true;},
    carryTarget:(obj,engine)=>{const p=atTray(engine);if(!p)return engine.ray.ray.at(engine.carryDistance,V());const offset=engine.bounds(mesh).getCenter(V()).sub(mesh.getWorldPosition(V()));return world().add(offset).add(V(0,.33,0));},
    onHeldPlace:()=>{
     if(busy)return false;const dest=world(),root=mesh.getWorldPosition(V());if(Math.hypot(root.x-dest.x,root.z-dest.z)>.63)return undefined;
     const axis=V(1,0,0).applyQuaternion(mesh.quaternion).applyQuaternion(yaw().invert());const k=((Math.round(Math.atan2(axis.z,axis.x)/TAU*t.D)%t.D)+t.D)%t.D;
     const cells=Array.from({length:n},(_,j)=>(k+j)%t.D);if(cells.some(x=>occupied().has(x)))return undefined;
     const raised=Math.max(root.y,dest.y+.29);
     if(!e.snapDelta(mesh,dest.clone().sub(root),true)&&!e.snapPath(mesh,[V(root.x,raised,root.z),V(dest.x,raised,dest.z),dest]))return false;
     placed.set(i,cells);mounted=true;return true;
    }});
  });draw();
 }
 e.register(board.mesh,{interactive:true,solid:false,hoverHint:'Summe als vollständig gekürzten Bruch eingeben',onClick:()=>{
  if(busy)return;if(placed.size!==2){ctx.feedback?.('Lege zuerst beide Kreissegmente ohne Überlappung in das Kuchenblech.');return;}
  const t=task(),[n,d]=reduce(t.a+t.b,t.D);
  ctx.askText('Kreismodell','Bruch '+f(t.a)+' + '+f(t.b)+' vollständig kürzen (Zähler/Nenner)',value=>{if(!answerIs(value,n,d))return false;busy=true;roundAnswer(ctx,'f4',board,index===rounds.length-1,()=>{index++;make()});return true;});
 }});
 make();return {rounds,get pieces(){return pieces},placed,board,center:world};
}

// Schichtmodell: Volumen wird in ganzzahligen Einheiten D verwaltet.
// Die Höhe jeder sichtbaren Farbschicht folgt der echten Gefässkapazität.
// Die Gläser werden physisch aufgenommen und über das Zielgefäss gekippt.
export function buildLiquid(ctx,g){
 const e=ctx.engine,rounds=fresh(ctx,'f7',liquidTasks),board=screen(g,3.23,.77,0,2.58,-.60);
 const title=g.children.find(n=>n.isMesh&&n.userData.noCollider&&Math.abs(n.position.y-2.55)<.01&&n!==board.mesh);if(title)title.position.y=3.20;
 const color=[0xf5b43f,0x299fdb,0x68cfa1],rTall=.15,rCup=.23,H=1.23,wall=.038;
 const glass=()=>new T.MeshPhysicalMaterial({color:0xc5e7ee,transparent:true,opacity:.21,roughness:.1,side:T.DoubleSide,depthWrite:false});
 const water=c=>new T.MeshStandardMaterial({color:c,transparent:true,opacity:.90,roughness:.20,depthWrite:false});
 const stream=decorative(new T.Mesh(new T.CylinderGeometry(.018,.027,1,12),water(color[0])));stream.visible=false;e.add(stream,{solid:false});
 const drops=Array.from({length:7},()=>{const m=decorative(new T.Mesh(new T.SphereGeometry(.022,10,8),water(color[0])));m.visible=false;e.add(m,{solid:false});return m;});
 let index=0,vessels=[],flow=null,busy=false,fillDwell=0;
 const task=()=>rounds[index],f=n=>fmt(reduce(n,task().D)),sum=a=>a.reduce((s,l)=>s+l.n,0);
 function vessel({x,z,r,capacity,tall=false,initial=0,ink=0,move=false,label,scale=false}){
  const t=task(),root=new T.Group(),useHeight=H*(rTall/r)**2*capacity/t.D,height=wall+useHeight,fluidR=r-.013;
  root.name=label;root.userData.liquidVessel=true;
  // Transparent, oben offene Glaswand, Boden und gut erkennbarer Rand.
  const sh=new T.Mesh(new T.CylinderGeometry(r,r,height,48,1,true),glass());sh.position.y=height/2;root.add(sh);
  const bottom=cylinder(r,wall,material(0xaac4cb));bottom.position.y=wall/2;root.add(bottom);
  const rim=new T.Mesh(new T.TorusGeometry(r,.010,8,48),material(0x9fbfc7));rim.rotation.x=Math.PI/2;rim.position.y=height;root.add(rim);
  const layers=initial?[{n:initial,c:ink}]:[],meshes=color.map(c=>{const m=decorative(cylinder(fluidR,1,water(c)));m.visible=false;m.scale.y=.0001;m.position.y=wall;root.add(m);return m;});
  if(!scale){const lab=panel(root,.43,.15,0,Math.max(.08,Math.min(height*.47,.24)),r+.013,(c,w,h)=>text(c,label,w/2,h/2,h*.56,'#e9f7f4','center',w*.93),'#254a55');lab.mesh.userData.ignoreRay=true;}
  if(scale){const ticks=[];
   for(let k=0;k<=t.D;k++){const y=wall+useHeight*k/t.D;const line=decorative(box(k%2===0?.10:.06,.008,.005,material(0xe6f0ed),r+.025,y,r*.36));root.add(line);
    if(k===0||k===t.D||t.D<=8||k%2===0){const p=panel(root,.27,.105,r+.19,y,r*.36,(c,w,h)=>text(c,k===0?'0':k===t.D?'1':f(k),w/2,h/2,h*.60,'#e5f9f4'),'#2c4b56');p.mesh.userData.ignoreRay=true;}
   }
  }
  root.position.set(x,.801,z);g.add(root);g.updateMatrixWorld(true);e.levelRoot.attach(root);
  const v={root,r,height,useHeight,capacity,layers,meshes,move};
  e.register(root,{draggable:move,solid:true,boundsMesh:sh,rotatable:move,rotateOnlyHeld:true,rotationStep:90,hoverHint:move?'Glas aufnehmen · R/F oder T/G kippen':'Zielglas',
   canRotate:()=>!flow,canDrop:()=>!flow,onGrab:()=>!busy&&!flow,carryTarget:(obj,eng)=>flow?eng.bounds(obj).getCenter(V()):eng.ray.ray.at(eng.carryDistance,V()),
   onHeldPlace:()=>flow?false:undefined});
  vessels.push(v);return v;
 }
 function draw(){const t=task();board.render((c,w,h)=>{
  text(c,t.sub?'Umgiessen · Subtrahieren':'Zusammengiessen · Addieren',w/2,h*.16,h*.155,'#beeae4');
  text(c,f(t.a)+(t.sub?' − ':' + ')+f(t.b)+' = ?',w/2,h*.43,h*.25);
  text(c,t.sub?'Fülle das kleine Glas bis zum Rand. Was bleibt übrig?':'Giesse beide Farben in das skalierte Reagenzglas.',w/2,h*.69,h*.103,'#d6e9e9','center',w*.95);
  text(c,'R/F oder T/G kippen · anschliessend Tafel anklicken · '+(index+1)+' / '+rounds.length,w/2,h*.91,h*.086,'#bed9d9','center',w*.95);
 });}
 function make(){
  dispose(e,vessels.map(v=>v.root));vessels=[];flow=null;busy=false;fillDwell=0;stream.visible=false;drops.forEach(m=>m.visible=false);
  const t=task();
  if(t.sub){vessel({x:-1.02,z:.40,r:rTall,capacity:t.D,initial:t.a,ink:2,move:true,label:f(t.a)+' Inhalt',scale:true});vessel({x:.60,z:.05,r:rCup,capacity:t.b,label:f(t.b)+' voll'});}
  else{vessel({x:-1.07,z:.44,r:rCup,capacity:t.a,initial:t.a,ink:0,move:true,label:f(t.a)});vessel({x:1.07,z:.44,r:rCup,capacity:t.b,initial:t.b,ink:1,move:true,label:f(t.b)});vessel({x:0,z:-.20,r:rTall,capacity:t.D,label:'Messglas',scale:true});}
  draw();update(0);
 }
 const opening=v=>v.root.localToWorld(V(0,v.height,0)),up=v=>V(0,1,0).applyQuaternion(v.root.getWorldQuaternion(new T.Quaternion())),lip=v=>{const u=up(v),low=V(0,-1,0).addScaledVector(u,u.y);return opening(v).add(low.lengthSq()>.001?low.normalize().multiplyScalar(v.r):V());};
 function visual(v,layers){
  let y=wall;v.meshes.forEach(m=>{m.visible=false;m.scale.y=.0001;m.position.y=wall;});for(const l of layers){if(l.n<=1e-5)continue;const m=v.meshes[l.c],h=v.useHeight*l.n/v.capacity;m.visible=true;m.scale.y=h;m.position.y=y+h/2;y+=h;m.renderOrder=l.c+1;}
 }
 function start(src,dst){const l=src.layers.at(-1),n=l?Math.min(l.n,dst.capacity-sum(dst.layers)):0;if(n<=0)return false;
  flow={src,dst,ink:l.c,n,time:0,duration:.55+1.1*n/task().D};e.audio.tone?.(220,110,.55,.035,'triangle');return true;
 }
 function update(dt){
  if(!busy&&!flow){const src=vessels.find(v=>v.move&&e.held===v.root),dst=vessels.at(-1);
   if(src&&dst&&src!==dst&&sum(src.layers)>0&&!e.isRotating(src.root)&&up(src).y<.45){const p=lip(src),o=opening(dst);if(Math.hypot(p.x-o.x,p.z-o.z)<dst.r+.12&&p.y>o.y-.015&&p.y<o.y+.7){fillDwell+=dt;if(fillDwell>.12)start(src,dst);}else fillDwell=0;}else fillDwell=0;
  }
  if(flow){
   const f=flow;f.time+=dt;const t=Math.min(1,f.time/f.duration),a=lip(f.src),b=opening(f.dst),delta=b.clone().sub(a);
   stream.visible=true;stream.material.color.setHex(color[f.ink]);stream.position.copy(a.clone().add(b).multiplyScalar(.5));stream.scale.y=Math.max(.001,delta.length());stream.quaternion.setFromUnitVectors(V(0,1,0),delta.normalize());
   drops.forEach((m,i)=>{const k=(f.time*2.8+i/7)%1;m.visible=true;m.material.color.setHex(color[f.ink]);m.position.copy(a).lerp(b,k*k);});
   const from=f.src.layers.map(l=>({...l}));from.at(-1).n-=f.n*t;const to=[...f.dst.layers.map(l=>({...l})),{c:f.ink,n:f.n*t}];visual(f.src,from);visual(f.dst,to);
   for(const v of vessels)if(v!==f.src&&v!==f.dst)visual(v,v.layers);
   if(t===1){f.src.layers.at(-1).n-=f.n;if(!f.src.layers.at(-1).n)f.src.layers.pop();f.dst.layers.push({c:f.ink,n:f.n});flow=null;stream.visible=false;drops.forEach(m=>m.visible=false);}
  }else for(const v of vessels)visual(v,v.layers);
 }
 e.register(board.mesh,{interactive:true,solid:false,hoverHint:'Vollständig gekürzten Ergebnisbruch eingeben',onClick:()=>{
  if(busy||flow)return;const t=task(),dst=vessels.at(-1),complete=t.sub?sum(dst.layers)===t.b:vessels.slice(0,-1).every(v=>sum(v.layers)===0);
  if(!complete){ctx.feedback?.('Führe zuerst das Umgiessen vollständig durch.');return;}
  const [n,d]=reduce(t.sub?t.a-t.b:t.a+t.b,t.D);
  ctx.askText('Reagenzglas','Bruch '+f(t.a)+(t.sub?' − ':' + ')+f(t.b)+' vollständig kürzen (Zähler/Nenner)',value=>{if(!answerIs(value,n,d)&&!(d===1&&String(value).trim()===String(n)))return false;busy=true;roundAnswer(ctx,'f7',board,index===rounds.length-1,()=>{index++;make()});return true;});
 }});
 ctx.updates.push(update);make();return {rounds,board,opening,lip,update,get vessels(){return vessels},get flow(){return flow}};
}
