import {T,V,box,material,visual,label,staticBody,pedestal,meshCylinder,ring,palette} from '../core/spatial-station.js';
import {curvedFaucet,startWaterSound,glassPrint} from '../core/water-fixtures.js';
import {borosilicateMaterial,glassShell,markSurface,waterAppearance,streamMaterial,splashPoints,caustic} from '../core/water-visuals.js';
import {rand,pick,gcd,shuffle} from '../core/run-variation.js';
// Einheitliches, massstäbliches Modell: alle Längen 3:1, 1 Weltmeter
// entspricht 1/3 m am realen Gefäss. Innen-Ø real exakt 80 mm.
export const MODEL_SCALE=3,INNER_RADIUS=.12;
export const ML_PER_HEIGHT=Math.PI*(INNER_RADIUS/MODEL_SCALE)**2*1e6/MODEL_SCALE;
export const heightForML=ml=>ml/ML_PER_HEIGHT;
export const volumeForHeight=h=>h*ML_PER_HEIGHT;
export const transferAmount=(source,capacity,target)=>Math.max(0,Math.min(source,capacity-target));
const glass=borosilicateMaterial();
const waterColors=[0x20a4df,0xeaaa38,0x42c88e,0xcc72ec,0xe86d70,0x49c8c4];

export const WHOLE_ML=1200;
const fractionOf=(ml,whole=WHOLE_ML)=>{const k=gcd(ml,whole);return (ml/k)+'/'+(whole/k);};
const fractionText=f=>f.join('/');
const volumeOf=f=>WHOLE_ML*f[0]/f[1];
// Fractions are relative to one common whole (1.2 litres), not to each
// individual container. Every initial vessel is either full to its rim or empty.
export function makeFractionSpec(kind,d=0){
 const pool=[[1,8],[1,6],[1,4],[1,3],[1,2],[2,3],[3,4],[1,4],[1,6],[1,5],[2,5],[1,12]];
 const pairs=d?[[[1,3],[1,4]],[[1,6],[2,5]],[[1,4],[1,8]],[[1,5],[1,3]],[[1,4],[1,4]],[[1,12],[2,3]]]:[[[1,4],[1,4]],[[1,3],[1,6]],[[1,4],[1,6]],[[1,2],[1,4]],[[1,8],[1,4]]];
 const [f1,f2]=pick(pairs),v1=volumeOf(f1),v2=volumeOf(f2);
 const entries=(list,filled)=>list.map((f,i)=>({f,initial:filled?volumeOf(f):0,color:i%6,goal:null}));
 let list,instruction,required=null,subtraction=null;
 if(kind==='mix'){
  const operands=[f1,f2],others=shuffle(pool).filter(f=>!operands.some(x=>volumeOf(x)===volumeOf(f))).slice(0,6);
  const sources=shuffle([...operands,...others,f1]);
  list=[{f:[1,1],initial:0,goal:v1+v2,color:0},...entries(sources,true)];
  required={target:0,amounts:[v1,v2].sort((a,b)=>a-b)};
  instruction='Giesse '+fractionText(f1)+' und '+fractionText(f2)+' aus den vollen Zylindern in den leeren Ganzzylinder.';
 }else if(kind==='subtract'){
  const opts=[[[3,4],[1,4]],[[2,3],[1,6]],[[5,6],[1,3]],[[1,1],[1,4]],[[1,2],[1,8]]], [min,sub]=pick(opts),M=volumeOf(min),S=volumeOf(sub);
  const others=shuffle(pool).filter(f=>volumeOf(f)!==S).slice(0,7);
  list=[{f:min,initial:M,goal:M-S,color:0},...entries(shuffle([sub,sub,...others]),false)];
  subtraction={source:0,amount:S,rest:M-S};
  instruction='Giesse von '+fractionText(min)+' genau '+fractionText(sub)+' in einen passenden leeren Zylinder und lass den Rest im Ausgangszylinder.';
 }else if(kind==='ratio'){
  list=[{f:[1,1],initial:0,goal:v1,color:0},{f:[1,1],initial:0,goal:v2,color:1},...entries(shuffle([f1,f2,f1,...shuffle(pool).slice(0,5)]),true)];
  instruction='Fülle die beiden leeren Ganzzylinder links mit '+fractionText(f1)+' und rechts mit '+fractionText(f2)+' des Ganzen.';
 }else if(kind==='tutorial'){
  list=[{f:[1,4],initial:0,goal:300,color:0},...entries([[1,2],[1,4],[1,8]],false)];
  instruction='Fülle den markierten Viertelzylinder am Wasserhahn bis zum Rand.';
 }else if(kind==='tank'){
  list=[{f:[1,1],initial:0,goal:v1+v2,color:0},...entries(shuffle([f1,f2,f1,...shuffle(pool).slice(0,6)]),true)];
  instruction='Fülle den Ganzzylinder mit '+fractionOf(v1+v2)+' des Ganzen aus den verfügbaren Bruchzylindern.';
 }else{
  // The original classic jug problem retains its two usable rim volumes.
  const [A,B,target]=pick([[3,5,4],[5,7,6],[3,7,5]]);
  list=[{f:[A,8],initial:0,goal:null,color:0},{f:[B,8],initial:0,goal:target*WHOLE_ML/8,color:1}];
  instruction='Miss mit den beiden leeren Zylindern genau '+fractionText([target,8])+' des Ganzen im grösseren Zylinder ab.';
 }
 return {mode:kind,whole:WHOLE_ML,capacities:list.map(v=>volumeOf(v.f)),initial:list.map(v=>v.initial),goals:list.map(v=>v.goal??null),fractions:list.map(v=>v.f),colors:list.map(v=>v.color),instruction,required,subtraction};
}
// Transparent print follows the glass curvature. The capacity is shown ONCE.
function fractionPrint(caption,h){const m=glassPrint(caption,INNER_RADIUS+.010,h);m.userData.fraction=caption;return m;}
// Compute the horizontal free surface of a tilted cylindrical vessel. The
// local plane is n·p = k; bisection integrates the circular cross-section.
// Each coloured layer is bounded by its own volume plane, never blended.
function levelPlane(ml,h,angle){
 if(Math.abs(angle)<1e-8)return Math.max(0,Math.min(h,heightForML(ml)));
 const sn=Math.sin(angle),cs=Math.max(.08,Math.cos(angle)),R=INNER_RADIUS-.001;
 if(ml<=0)return -R*Math.abs(sn)-.001;
 if(ml>=volumeForHeight(h)-1e-7)return h*cs+R*Math.abs(sn)+.001;
 const wanted=heightForML(ml);let lo=-R*Math.abs(sn),hi=h*cs+R*Math.abs(sn);
 for(let k=0;k<19;k++){const mid=(lo+hi)/2;let sum=0,weight=0;for(let i=0;i<80;i++){const x=-R+(i+.5)*2*R/80,w=Math.sqrt(Math.max(0,R*R-x*x));sum+=w*Math.max(0,Math.min(h,(mid-sn*x)/cs));weight+=w;}if(sum/weight<wanted)lo=mid;else hi=mid;}
 return (lo+hi)/2;
}
function fluidGeometry(){
 const N=48,RINGS=6,verts=new Float32Array((2*(RINGS+1)*N)*3),indices=[];
 const at=(face,j,k)=>face*(RINGS+1)*N+j*N+k%N;
 for(let f=0;f<2;f++)for(let j=0;j<RINGS;j++)for(let k=0;k<N;k++){const a=at(f,j,k),b=at(f,j+1,k),c=at(f,j+1,k+1),d=at(f,j,k+1);if(f)indices.push(a,b,c,a,c,d);else indices.push(a,c,b,a,d,c);}
 for(let k=0;k<N;k++){const a=at(0,RINGS,k),b=at(1,RINGS,k),c=at(1,RINGS,k+1),d=at(0,RINGS,k+1);indices.push(a,b,c,a,c,d);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(verts,3));geo.setIndex(indices);
 markSurface(geo,N,RINGS);geo.userData={N,RINGS};return geo;
}
function deformFluid(geo,h,angle,lower,upper,t,agitation,top){
 const {N,RINGS}=geo.userData,verts=geo.attributes.position.array,R=INNER_RADIUS-.001,cs=Math.max(.08,Math.cos(angle)),sn=Math.sin(angle);
 for(let f=0;f<2;f++)for(let j=0;j<=RINGS;j++)for(let k=0;k<N;k++){const th=k/N*2*Math.PI,r=j/RINGS*R,x=r*Math.cos(th),z=r*Math.sin(th),p=(f?upper:lower),wave=f&&top?agitation*.0022*Math.sin(r*75-t*13)*Math.sin(Math.PI*j/RINGS):0,y=Math.max(0,Math.min(h,(p-sn*x)/cs+wave));const i=(f*(RINGS+1)*N+j*N+k)*3;verts[i]=x;verts[i+1]=y;verts[i+2]=z;}
 geo.attributes.position.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();
}
function vessel(g,{capacity,initial=0,x,y=.85,z=.18,goal=null,caption='',color=0},e){
 const h=heightForML(capacity),group=new T.Group();group.position.set(x,y,z);g.add(group);
 const shell=new T.Mesh(new T.CylinderGeometry(INNER_RADIUS+.007,INNER_RADIUS+.007,h,64,1,true),new T.MeshBasicMaterial({visible:false,side:T.DoubleSide}));shell.position.y=h/2;group.add(shell,glassShell(INNER_RADIUS,h,glass,.009));
 const foot=meshCylinder(INNER_RADIUS+.035,.032,glass);foot.position.y=-.016;foot.renderOrder=4;group.add(foot);
 const rim=new T.Mesh(new T.TorusGeometry(INNER_RADIUS+.005,.007,12,64),glass);rim.renderOrder=4;rim.rotation.x=-Math.PI/2;rim.position.y=h;group.add(rim);
 const facing=new T.Group();group.add(facing);
 const badge={mesh:fractionPrint(caption,h)};facing.add(badge.mesh);
 const viewer=V(),faceViewer=()=>{const eye=e.camera.getWorldPosition(viewer),local=group.worldToLocal(eye);facing.rotation.y=Math.atan2(local.x,local.z);facing.updateWorldMatrix(true,true);};
 const layers=[],reflection=caustic(g,INNER_RADIUS,y-.032),rippleGroup=new T.Group();group.add(visual(rippleGroup));
 for(let i=0;i<3;i++){const m=new T.Mesh(new T.RingGeometry(.03,.035,48),new T.MeshBasicMaterial({color:0xe1f8ff,side:T.DoubleSide,transparent:true,opacity:0,depthWrite:false}));m.rotation.x=-Math.PI/2;rippleGroup.add(m);}
 const halo=ring(INNER_RADIUS+.025,0x46bfff);halo.rotation.x=-Math.PI/2;halo.position.y=h+.018;halo.visible=false;halo.renderOrder=8;group.add(halo);
 const footHalo=ring(INNER_RADIUS+.045,0x46bfff);footHalo.rotation.x=-Math.PI/2;footHalo.position.y=-.025;footHalo.visible=false;group.add(footHalo);
 const state={group,h,capacity,goal,halo,footHalo,home:group.position.clone(),tilt:0,layers,volume:initial,color,initial,caption,facing,badge,faceViewer,receipts:[]};
 state.liquid=initial?[{ml:initial,color}]:[];
 function meshFor(i,color){if(!layers[i]){const fx=waterAppearance(waterColors[color%waterColors.length],INNER_RADIUS,h),m=new T.Mesh(fluidGeometry(),fx.material);m.waterFx=fx;m.userData.noCollider=true;m.userData.ignoreRay=true;m.renderOrder=1;group.add(m);layers[i]=m;}else{layers[i].material.color.setHex(waterColors[color%waterColors.length]);layers[i].material.emissive.copy(layers[i].material.color);}return layers[i];}
 state.sync=(t=0,agitation=0)=>{
  let bottom=0,angle=state.tilt;state.liquid=state.liquid.filter(p=>p.ml>1e-7);state.volume=state.liquid.reduce((n,l)=>n+l.ml,0);
  state.liquid.forEach((l,i)=>{const m=meshFor(i,l.color),lower=levelPlane(bottom,h,angle);bottom+=l.ml;const upper=levelPlane(bottom,h,angle);m.visible=true;m.waterFx.update(t,agitation,i===state.liquid.length-1);const key=[angle,lower,upper,agitation?t:0].join(',');if(m.userData.fluidKey!==key){deformFluid(m.geometry,h,angle,lower,upper,t,agitation,i===state.liquid.length-1);m.userData.fluidKey=key;}});
  reflection.update(group,state.volume/state.capacity,t);bottom=heightForML(bottom);
  layers.slice(state.liquid.length).forEach(m=>m.visible=false);
  rippleGroup.position.y=bottom+.001;
  rippleGroup.children.forEach((m,i)=>{let phase=(t*2.8+i/3)%1,sc=.5+phase*2.6;m.scale.setScalar(sc);m.material.opacity=state.volume>0?agitation*.6*(1-phase):0;});
 };
 state.take=amount=>{let need=amount,out=[];while(need>1e-8&&state.liquid.length){const l=state.liquid.at(-1),n=Math.min(need,l.ml);l.ml-=n;need-=n;out.push({ml:n,color:l.color});if(l.ml<1e-7)state.liquid.pop();}return out;};
 state.put=parts=>{for(const l of parts){if(state.liquid.at(-1)?.color===l.color)state.liquid.at(-1).ml+=l.ml;else state.liquid.push({...l});}};
 state.sync();state.faceViewer();g.updateWorldMatrix(true,true);e.levelRoot.attach(group);state.upright=group.quaternion.clone();return state;
}
// Dynamic tube with animated cross-section, curved centre line, and droplets.
// No CylinderGeometry for the stream; the mesh is deformed on every frame.
function makeStream(g){
 const N=26,K=9,verts=new Float32Array((N+1)*K*3),idx=[];
 for(let i=0;i<N;i++)for(let k=0;k<K;k++){let a=i*K+k,b=i*K+(k+1)%K,c=a+K,d=b+K;idx.push(a,b,c,b,d,c);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(verts,3));geo.setIndex(idx);
 const fx=streamMaterial(waterColors[0]),m=visual(new T.Mesh(geo,fx.material));m.frustumCulled=false;m.visible=false;g.add(m);
 const drops=splashPoints(g),delta=V(),p=V(),axis=V(),other=V(),tangent=V(),tmp=V(),from=V(),to=V();let now=0;
 function curve(u,out){return out.copy(from).lerp(to,u).set(out.x+Math.sin(Math.PI*u)*.06*Math.sign(delta.x||1)+Math.sin(13*u-17*now)*.009*Math.sin(Math.PI*u),out.y+.15*u*(1-u),out.z+Math.sin(8*u+10*now)*.012*Math.sin(Math.PI*u));}
 function show(start,end,t,strength,color){
  now=t;from.copy(start);to.copy(end);delta.copy(end).sub(start);fx.uniforms.uTime.value=t;m.visible=true;m.material.color.setHex(waterColors[color%waterColors.length]);
  for(let i=0;i<=N;i++){const u=i/N;curve(u,p);curve(Math.min(1,u+.002),tangent).sub(curve(Math.max(0,u-.002),tmp)).normalize();axis.set(0,0,1).cross(tangent).normalize();other.copy(tangent).cross(axis).normalize();const r=(.013+.008*strength)*(1-.40*u)*(1+.19*Math.sin(22*u-15*t));for(let k=0;k<K;k++){const th=k*2*Math.PI/K,co=r*Math.cos(th),si=r*Math.sin(th),j=(i*K+k)*3;verts[j]=p.x+axis.x*co+other.x*si;verts[j+1]=p.y+axis.y*co+other.y*si;verts[j+2]=p.z+axis.z*co+other.z*si;}}
  geo.attributes.position.needsUpdate=true;geo.computeVertexNormals();
  drops.show(curve,to,t,waterColors[color%waterColors.length]);
 }
 return {show,hide(){m.visible=false;drops.hide();},mesh:m,drops:[drops.node]};
}
function plumbing(a,x,kind,y=.85,z=.25,height=.59){
 const {g,e}=a,grp=new T.Group();grp.position.set(x,y,z);g.add(grp);
 const metal=material(0x91aab6),black=material(0x263e48);
 if(kind==='tap'){
  const base=V(0,0,.038),outlet=V(0,height,.038);
  curvedFaucet(grp,base,outlet,{reach:.29,radius:.024});
 }else{
  const basin=meshCylinder(.21,.035,metal);basin.position.y=.017;grp.add(basin);
  const inner=meshCylinder(.157,.02,black);inner.position.y=.038;grp.add(inner);
  for(let i=0;i<6;i++)grp.add(box(.26,.009,.009,metal,0,.052,(i-2.5)*.042));
 }
 const halo=ring(.184,0x46bfff);halo.rotation.x=-Math.PI/2;halo.position.y=kind==='tap'?.025:.055;halo.position.z=kind==='tap'?.038:0;halo.visible=false;halo.renderOrder=8;grp.add(halo);
 return {group:grp,kind,halo,r:.20,p:V(x,kind==='tap'?y+.025:y+.06,z+(kind==='tap'?.038:0)),point:V(x,kind==='tap'?y+height:y+.06,z+(kind==='tap'?.038:0))};
}
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export function liquidStation(a,options={}){
 const {g,e,ctx}=a,d=ctx.difficulty||0;
 const spec=options.spec||ctx.fresh?.(a.id,()=>makeFractionSpec('jug',d))||makeFractionSpec('jug',d);
 const cap=spec.capacities,whole=spec.whole||1000,many=cap.length>4;
 if(spec.instruction)a.instruct(spec.instruction);
 pedestal(a,3.55,.82,many?1.46:1.05);

 // Two accessible rows; raised rear row is visible over the front row.
 const places=[];
 if(many){
  const front=Math.ceil(cap.length/2),rear=cap.length-front;
  for(let i=0;i<front;i++)places.push([(i-(front-1)/2)*.404,.852,.60]);
  for(let i=0;i<rear;i++)places.push([(i-(rear-1)/2)*.404,1.72,-.04]);
  staticBody(a,box(2.65,.868,.44,material(0x536e7b),0,1.254,-.04));
 }else{
  const spacing=cap.length===3?.59:cap.length===4?.59:.72;
  for(let i=0;i<cap.length;i++)places.push([(i-(cap.length-1)/2)*spacing,.852,.20]);
 }
 const vessels=cap.map((capacity,i)=>{const [x,y,z]=places[i];return vessel(g,{capacity,initial:spec.initial[i],goal:spec.goals[i],caption:spec.fractions?fractionText(spec.fractions[i]):fractionOf(capacity,whole),color:spec.colors?.[i]??i,x,y,z},e);});
 const tap=plumbing(a,many?-1.58:-1.36,'tap',.852,many?.60:.18,Math.max(...vessels.map(v=>v.h))+.25),drain=plumbing(a,many?1.58:1.36,'drain',.852,many?.60:.18);
 const stream=makeStream(g);let flow=null,time=0;
 const world=p=>g.localToWorld(p.clone()),local=p=>g.worldToLocal(p.clone()),pos=v=>local(v.group.getWorldPosition(V()));
 const targets=src=>[tap,drain,...vessels.filter(v=>v!==src)];
 const heldVessel=()=>vessels.find(v=>v.group===e.held)||null;
 const top=t=>t===tap||t===drain?t.p.clone():pos(t).add(V(0,t.h,0));
 function rayIntent(src){
  e.setRay();const r=e.ray.ray,origin=local(r.origin),ray=new T.Ray(origin,local(r.origin.clone().add(r.direction)).sub(origin).normalize());
  let result=null,score=Infinity;
  for(const t of targets(src)){
   const pad=t===tap||t===drain,q=top(t),radius=pad?.215:INNER_RADIUS+.025;
   const b=new T.Box3(V(q.x-radius,pad?q.y-.035:q.y-t.h-.025,q.z-radius),V(q.x+radius,pad?q.y+.10:q.y+.035,q.z+radius));
   let hit=ray.intersectBox(b,V()),distance=hit?hit.distanceTo(origin):Infinity;
   // An aim at the visible spout is also a request to fill.
   if(t===tap){hit=ray.intersectBox(new T.Box3(t.point.clone().sub(V(.075,.075,.075)),t.point.clone().add(V(.075,.10,.075))),V());if(hit)distance=Math.min(distance,hit.distanceTo(origin));}
   if(distance<score&&distance<=e.interactionReach){result=t;score=distance;}
  }
  return result;
 }
 function nearby(src){
  const p=pos(src);let result=null,score=Infinity;
  for(const t of targets(src)){
   const q=top(t),d=Math.hypot(q.x-p.x,q.z-p.z),dy=p.y-q.y;
   const ready=t===tap?dy>=-.09&&p.y+src.h<tap.point.y+.08:dy>=-.03&&dy<.85;
   if(ready&&d<(t===tap||t===drain?.24:.20)&&d<score&&world(q).distanceTo(e.camera.position)<=e.interactionReach+.25){score=d;result=t;}
  }
  return result;
 }
 function intent(src){return rayIntent(src)||nearby(src);}
 function carryTarget(src,eng){
  // The object is controlled by the camera ray and wheel, not by a menu
  // or an automatically selected destination.
  const q=local(eng.ray.ray.at(eng.carryDistance,V())).sub(V(0,src.h*.5,0));
  if(Math.abs(q.x)<1.94&&q.z>-.68&&q.z<(many?.99:.83)){
   q.y=Math.max(q.y,.96);
   if(many&&Math.abs(q.x)<1.5&&q.z<.33)q.y=Math.max(q.y,1.83);
  }else q.y=Math.max(.05,q.y);
  const offset=eng.bounds(src.group).getCenter(V()).sub(src.group.getWorldPosition(V()));
  return world(q).add(offset);
 }
 function poseFor(plan,u){
  const theta=plan.angle*smooth(u),lip=V(plan.sign*(INNER_RADIUS+.005),plan.src.h,0).applyAxisAngle(V(0,0,1),theta);
  const p=plan.base.clone();p.x-=lip.x*smooth(u);
  return {p:world(p),q:plan.src.upright.clone().multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),theta)),theta};
 }
 function pose(plan,u){
  const v=poseFor(plan,u);if(!e.tryPose(plan.src.group,v.p,v.q))return false;plan.src.tilt=v.theta;return true;
 }
 function planRoute(src,dst,kind){
  const obj=src.group,home=pos(src),original=obj.position.clone(),q0=obj.quaternion.clone();
  const dest=top(dst),fill=kind==='fill';
  const test={src,dst,kind,home,angle:0,sign:0};
  let candidates=[];
  if(fill)candidates=[{base:V(tap.point.x,.852,tap.point.z),sign:0,angle:0},{base:V(tap.point.x,.91,tap.point.z),sign:0,angle:0}];
  else for(const y of [dest.y+.25,Math.max(dest.y+.32,1.90),Math.max(dest.y+.35,2.25),Math.max(dest.y+.45,2.82),3.15])for(const sign of [1,-1])candidates.push({base:V(dest.x,y,dest.z),sign,angle:-sign*1.24});
  for(const candidate of candidates){
   Object.assign(test,candidate);
   let ok=true;
   for(let i=0;i<=12;i++){const r=poseFor(test,i/12);if(!e.tryPose(obj,r.p,r.q)){ok=false;break;}}
   obj.position.copy(original);obj.quaternion.copy(q0);obj.updateWorldMatrix(true,true);
   if(!ok)continue;
   const base=candidate.base,high=Math.max(base.y,home.y,...vessels.filter(v=>v!==src).map(v=>pos(v).y+v.h+.21),tap.point.y+.26);
   const front=[...new Set([many?1.04:.88,1.14,.88,.70,1.32])];
   const routes=fill?[
    [V(home.x,base.y,home.z),base],
    ...front.flatMap(z=>[
     [V(home.x,high,home.z),V(home.x,high,z),V(base.x,high,z),V(base.x,base.y,z),base],
     [V(home.x,home.y,z),V(home.x,high,z),V(base.x,high,z),V(base.x,base.y,z),base]
    ])
   ]:[
    [V(home.x,base.y,home.z),base],
    [V(home.x,high,home.z),V(base.x,high,home.z),V(base.x,high,base.z),base],
    ...front.map(z=>[V(home.x,home.y,z),V(home.x,high,z),V(base.x,high,z),V(base.x,high,base.z),base])
   ];
   for(const path of routes){
    // Axis-aligned small animation steps match the swept collision test.
    let prev=home.clone(),points=[];
    for(const waypoint of path)for(const axis of ['y','x','z'])if(Math.abs(prev[axis]-waypoint[axis])>1e-8){prev=prev.clone();prev[axis]=waypoint[axis];points.push(world(prev));}
    if(!points.length)points.push(world(base));
    if(e.snapPath(obj,points,false))return {...test,path:points,returnPath:[world(home),...points.slice(0,-1)].reverse()};
   }
  }
  return null;
 }
 function begin(src,dst,kind){
  if(flow||!a.allowed()||!vessels.includes(src)||kind==='pour'&&(!vessels.includes(dst)||src===dst))return false;
  const amount=kind==='fill'?src.capacity-src.volume:kind==='empty'?src.volume:transferAmount(src.volume,dst.capacity,dst.volume);
  if(amount<=1e-7){ctx.feedback?.(kind==='fill'?'Der Zylinder ist bereits voll.':src.volume<=1e-7?'Der Zylinder ist leer.':'Das Zielgefäss ist voll.');return false;}
  const plan=planRoute(src,dst,kind);
  if(!plan){ctx.feedback?.('Der Weg ist versperrt. Hebe den Zylinder etwas höher oder gehe einen Schritt zurück.');return false;}
  flow={...plan,amount,moved:0,t:0,stage:'approach',waypoint:0,duration:Math.max(.70,amount/630),wasHeld:e.held===src.group,sound:null};
  e.audio.play('release');return true;
 }
 function advance(f,path,dt){
  while(f.waypoint<path.length){
   const p=f.src.group.getWorldPosition(V()),delta=path[f.waypoint].clone().sub(p),d=delta.length();
   if(d<1e-6){f.waypoint++;continue;}
   const step=delta.multiplyScalar(Math.min(1,dt*3.0/d));
   if(!e.snapDelta(f.src.group,step,true))return -1;
   if(step.length()+1e-6>=d)f.waypoint++;return 0;
  }
  return 1;
 }
 function finishFlow(f,interrupted=false){
  stream.hide();f.sound?.stop();flow=null;
  if(interrupted){
   const obj=f.src.group;
   if(e.tryPose(obj,obj.getWorldPosition(V()),f.src.upright))f.src.tilt=0;
   else for(const h of [.16,.24,.35,.48]){
    if(e.snapDelta(obj,V(0,h,0),true)&&e.tryPose(obj,obj.getWorldPosition(V()),f.src.upright)){f.src.tilt=0;break;}
   }
   ctx.feedback?.('Der Weg ist blockiert. Du kannst den Zylinder erneut aufnehmen.');
  }
  if(isSolved())a.finish();
  if(f.wasHeld&&!e.held&&!a.solved&&e.withinReach(f.src.group))e.grab(f.src.group);
  e.audio.play('drop');
 }
 function isSolved(){
  if(!spec.goals.some(x=>x!=null)||!spec.goals.every((goal,i)=>goal==null||Math.abs(vessels[i].volume-goal)<.001))return false;
  if(spec.required){const r=vessels[spec.required.target].receipts;if(r.length!==spec.required.amounts.length||r.some(x=>Math.abs(x.capacity-x.amount)>.001))return false;const values=r.map(x=>x.amount).sort((a,b)=>a-b);if(!values.every((x,i)=>Math.abs(x-spec.required.amounts[i])<.001))return false;}
  if(spec.subtraction&&!vessels.some((v,i)=>i!==spec.subtraction.source&&v.initial===0&&Math.abs(v.capacity-spec.subtraction.amount)<.001&&Math.abs(v.volume-v.capacity)<.001))return false;
  return true;
 }
 function update(dt){
  time+=dt;const held=heldVessel(),target=held&&!flow?intent(held):null;
  vessels.forEach(v=>{v.halo.visible=v===target||flow?.dst===v;v.footHalo.visible=v===held||flow?.src===v;v.faceViewer();});
  tap.halo.visible=target===tap||flow?.dst===tap;drain.halo.visible=target===drain||flow?.dst===drain;
  if(!flow){vessels.forEach(v=>v.sync(time,0));if(isSolved())a.finish();return;}
  const f=flow,s=f.src,step=Math.min(dt,.1);f.t+=step;
  const transition=stage=>{f.stage=stage;f.t=0;f.waypoint=0;};
  const startFlow=()=>{transition('flow');f.sound=startWaterSound(e.audio,f.duration,f.kind);};
  if(f.stage==='approach'){
   const done=advance(f,f.path,step);
   if(done===1){if(f.kind==='fill')startFlow();else transition('tip');}
   else if(done<0)finishFlow(f,true);
  }else if(f.stage==='tip'){
   if(!pose(f,Math.min(1,f.t/.38)))finishFlow(f,true);
   else if(f.t>=.38)startFlow();
  }else if(f.stage==='flow'){
   const amount=Math.min(f.amount,f.amount*f.t/f.duration),n=amount-f.moved;f.moved=amount;
   let color=s.liquid.at(-1)?.color??s.color;
   if(f.kind==='fill')s.put([{ml:n,color:s.color}]);else{const parts=s.take(n);color=parts[0]?.color??color;if(f.kind==='pour')f.dst.put(parts);}
   vessels.forEach(v=>v.sync(time,(v===s||v===f.dst)?.7:0));
   let start=local(s.group.localToWorld(V(f.sign*(INNER_RADIUS+.005),s.h,0))),end=f.kind==='pour'?pos(f.dst).add(V(0,heightForML(f.dst.volume)+.008,0)):f.dst.point.clone();
   if(f.kind==='fill'){start=tap.point.clone();end=pos(s).add(V(0,heightForML(s.volume)+.01,0));}
   stream.show(start,end,time,Math.sin(Math.PI*Math.min(.98,f.t/f.duration))*.7+.3,color);
   if(amount>=f.amount-1e-7){
    f.src.receipts=[];if(f.kind==='pour')f.dst.receipts.push({amount:f.amount,capacity:f.src.capacity});
    stream.hide();f.sound?.stop();f.sound=null;transition(f.kind==='fill'?'return':'untilt');
   }
  }else if(f.stage==='untilt'){
   if(!pose(f,1-Math.min(1,f.t/.38)))finishFlow(f,true);
   else if(f.t>=.38)transition('return');
  }else{
   const done=advance(f,f.returnPath,step);if(done!==0)finishFlow(f,done<0);
  }
  vessels.forEach(v=>{v.sync(time,flow?.stage==='flow'&&(v===flow.src||v===flow.dst)?.75:0);v.faceViewer();});
 }
 // Level interaction: click to take, mouse/WASD to carry, right click
 // only when a blue target is selected. Left click puts it down freely.
 for(const v of vessels)e.register(v.group,{draggable:true,solid:true,carryAssist:true,surface:'both',
  hoverHint:'Messzylinder aufnehmen · blaues Ziel anvisieren · Rechtsklick umgiessen',
  isMounted:()=>flow?.src===v||flow?.dst===v,
  onGrab(){return !flow&&a.allowed();},
  carryTarget:(_,eng)=>carryTarget(v,eng),
  onHeldPlace(){if(flow)return false;return undefined;},
  onCancelCarry(){if(flow)return false;const t=intent(v);if(!t){ctx.feedback?.('Visiere den Wasserhahn, ein Gefäss oder den Ausguss an.');return false;}return begin(v,t,t===tap?'fill':t===drain?'empty':'pour');}
 });
 for(const t of [tap,drain])e.register(t.group,{solid:true,interactive:false});
 ctx.updates.push(update);
 return {g,vessels,tap,drain,stream,spec,begin,update,isSolved,rayIntent,nearby,get selected(){return heldVessel();},get flow(){return flow;}};
}
