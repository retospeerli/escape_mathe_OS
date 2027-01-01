// Level 0 only: physically carried 3/5 litre vessels and a tared scale.
// Integer millilitres are authoritative; the animated stream never creates or loses water.
import {T,V,box,panel,text} from '../core/stations3d.js';
import {curvedFaucet,startWaterSound} from '../core/water-fixtures.js';
import {cleanMaterials,visualOnly,cleanPanel,batchStaticParts,INK} from '../core/cleanroom-visuals.js';
import {borosilicateShell,basinDetails,waterTags} from './cleanroom-water.js';
import {borosilicateMaterial,etchedCapacity,markSurface,waterAppearance,streamMaterial,splashPoints,caustic} from '../core/water-visuals.js';
import {visual,label} from '../core/spatial-station-tutorial-v080.js';
const BLUE=0x36bfff, TOP=.8, R=.29, SCALE3=27, GOAL=4000;
export const pourAmount=(source,capacity,volume)=>Math.max(0,Math.min(source,capacity-volume));
const height=(ml,r)=>ml*1e-6*SCALE3/(Math.PI*r*r);
const metal=new T.MeshStandardMaterial({color:0xd8e4eb,metalness:.9,roughness:.20});
const dark=new T.MeshStandardMaterial({color:0x617886,metalness:.62,roughness:.28});
const brass=new T.MeshStandardMaterial({color:0xd3e0e7,metalness:.85,roughness:.24});
const glass=borosilicateMaterial();
const smooth=t=>{t=Math.max(0,Math.min(t,1));return t*t*(3-2*t);};
function cylinder(r,h,mat,x,y,z){const m=new T.Mesh(new T.CylinderGeometry(r,r,h,64),mat);m.position.set(x,y,z);return m;}
function glow(r){const m=visual(new T.Mesh(new T.RingGeometry(r,r+.035,64),new T.MeshBasicMaterial({color:BLUE,side:T.DoubleSide,transparent:true,opacity:.95,depthWrite:false,toneMapped:false})));m.rotation.x=-Math.PI/2;m.visible=false;m.renderOrder=8;return m;}
function rim(r,mat=metal){const m=new T.Mesh(new T.TorusGeometry(r,.015,12,64),mat);m.rotation.x=-Math.PI/2;return m;}
function waterSurface(r,h){
 // Cylinder side and triangulated horizontal free surface, clipped against
 // the vessel during the tilt. The true fill height is derived from volume.
 const N=48,K=5,verts=new Float32Array((2*(K+1)*N)*3),idx=[];
 const at=(f,j,i)=>f*(K+1)*N+j*N+i%N;
 for(let f=0;f<2;f++)for(let j=0;j<K;j++)for(let i=0;i<N;i++){const a=at(f,j,i),b=at(f,j+1,i),c=at(f,j+1,i+1),d=at(f,j,i+1);if(f)idx.push(a,b,c,a,c,d);else idx.push(a,c,b,a,d,c);}
 for(let i=0;i<N;i++){const a=at(0,K,i),b=at(1,K,i),c=at(1,K,i+1),d=at(0,K,i+1);idx.push(a,b,c,a,c,d);}
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(verts,3));geometry.setIndex(idx);
 markSurface(geometry,N,K);const fx=waterAppearance(0x00a9dc,r,h+.014,.014);
 const m=visual(new T.Mesh(geometry,fx.material));m.renderOrder=2;m.frustumCulled=false;
 function update(fraction,theta,time,agitation){
  fx.update(time,agitation);m.visible=fraction>1e-8;if(!m.visible)return;
  const sn=Math.sin(theta),cs=Math.max(.1,Math.cos(theta));const rr=r-.003;
  let k=h*fraction;
  if(Math.abs(theta)>.0001&&fraction<.999999){
   let lo=-rr*Math.abs(sn),hi=h*cs+rr*Math.abs(sn);
   for(let i=0;i<17;i++){const mid=(lo+hi)/2;let sum=0,weight=0;for(let j=0;j<40;j++){const z=rr*(2*(j+.5)/40-1),w=Math.sqrt(Math.max(0,rr*rr-z*z));sum+=w*Math.max(0,Math.min(h,(mid-sn*z)/cs));weight+=w;}if(sum/weight<h*fraction)lo=mid;else hi=mid;}
   k=(lo+hi)/2;
  }
  for(let f=0;f<2;f++)for(let j=0;j<=K;j++)for(let i=0;i<N;i++){
   const angle=i/N*2*Math.PI,rad=rr*j/K,x=rad*Math.cos(angle),z=rad*Math.sin(angle);
   const wave=f&&agitation?Math.sin(time*15+rad*40)*.003*agitation*(1-j/K):0;
   const y=f?(fraction>=.999999?h:Math.max(0,Math.min(h,(k-sn*z)/cs+wave))):0;
   const i0=3*at(f,j,i);verts[i0]=x;verts[i0+1]=y+.014;verts[i0+2]=z;
  }
  geometry.attributes.position.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere();
 }
 return {mesh:m,update};
}
function vessel(g,e,capacity,r,home,caption,portable){
 const group=new T.Group();group.name=caption||'Wiegebehälter';group.position.copy(home);g.add(group);
 const h=height(capacity,r),H=h+.014;
 const coating=glass;
 // Preserve the original cylinder and its ray/collision geometry, rendering
 // the separate borosilicate skin instead. Material visibility does not
 // change the engine's physicalMesh/aimTarget tests.
 const proxy=new T.MeshBasicMaterial({visible:false,side:T.DoubleSide});
 const shell=new T.Mesh(new T.CylinderGeometry(r+.013,r+.013,H,64,1,true),proxy);shell.position.y=H/2;group.add(shell);
 group.add(borosilicateShell(r,H,coating));
 const bottom=cylinder(r+.015,.028,coating,0,.014,0);group.add(bottom);
 const top=rim(r+.012,coating);top.position.y=H;group.add(top);bottom.renderOrder=top.renderOrder=4;batchStaticParts(group,group.children.filter(o=>o.material===coating));
 const foot=rim(r+.012,dark);foot.position.y=.018;group.add(foot);
 if(portable){
  // Preserve the old non-physical bounding envelope used by carry assist.
  // Only a bounding box exists: no handle triangles, material or ray hits.
  const curve=new T.CatmullRomCurve3([V(-r-.025,H*.80,0),V(-r-.045,H*.34,.12),V(0,H*.18,r+.045),V(r+.045,H*.34,.12),V(r+.025,H*.80,0)]);
  const former=new T.TubeGeometry(curve,36,.018,10,false);former.computeBoundingBox();
  const bounds=new T.BufferGeometry();bounds.boundingBox=former.boundingBox.clone();former.dispose();
  const helper=visual(new T.Mesh(bounds,new T.MeshBasicMaterial({visible:false})));helper.visible=false;group.add(helper);
 }
 const sign=new T.Group();group.add(sign);
 if(caption)sign.add(etchedCapacity(caption,r,H));
 const surface=waterSurface(r,h);group.add(surface.mesh);
 const halo=glow(r+.025);halo.position.y=H+.022;group.add(halo);
 const footHalo=portable?glow(r+.025):null;
 if(footHalo){footHalo.position.y=.008;group.add(footHalo);}
 const obj={group,capacity,r,h:H,volume:0,halo,footHalo,surface,portable,home:home.clone()};
 const viewer=V(),reflection=caustic(g,r,portable?TOP:TOP+.192);
 obj.sync=(time=0,agitation=0)=>{
  group.updateWorldMatrix(true,true);const p=group.worldToLocal(e.camera.getWorldPosition(viewer));sign.rotation.y=Math.atan2(p.x,p.z);surface.update(obj.volume/capacity,-group.rotation.x,time,agitation);reflection.update(group,obj.volume/capacity,time);
 };
 if(portable){g.updateWorldMatrix(true,true);e.levelRoot.attach(group);}
 obj.sync();return obj;
}
function stream(g){
 const N=24,K=8,verts=new Float32Array((N+1)*K*3),idx=[];
 for(let j=0;j<N;j++)for(let i=0;i<K;i++){let a=j*K+i,b=j*K+(i+1)%K,c=a+K,d=b+K;idx.push(a,c,b,b,c,d);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(verts,3));geo.setIndex(idx);
 const fx=streamMaterial(0x00a9dc),m=visual(new T.Mesh(geo,fx.material));m.visible=false;m.frustumCulled=false;g.add(m);
 const drops=splashPoints(g),a=V(),b=V(),p=V(),t=V(),l=V(),from=V(),to=V();
 function f(u,time,out){return out.set(
 from.x+(to.x-from.x)*u+Math.sin(Math.PI*u)*.026*Math.sin(12*u-10*time),
 from.y+(to.y-from.y)*u+.14*u*(1-u),
 from.z+(to.z-from.z)*u+.014*Math.sin(8*u-14*time)*Math.sin(Math.PI*u));}
 return {mesh:m,hide(){m.visible=false;drops.hide();},show(start,end,time){
  from.copy(start);to.copy(end);m.visible=true;fx.uniforms.uTime.value=time;
  for(let j=0;j<=N;j++){const u=j/N;f(u,time,p);f(Math.min(1,u+.003),time,t).sub(f(Math.max(0,u-.003),time,l)).normalize();a.set(1,0,0).cross(t).normalize();b.copy(t).cross(a).normalize();const r=(.025-.013*u)*(1+.16*Math.sin(time*18-u*19));
   for(let i=0;i<K;i++){const th=i/K*2*Math.PI,co=r*Math.cos(th),si=r*Math.sin(th),k=(j*K+i)*3;verts[k]=p.x+a.x*co+b.x*si;verts[k+1]=p.y+a.y*co+b.y*si;verts[k+2]=p.z+a.z*co+b.z*si;}}
  geo.attributes.position.needsUpdate=true;geo.computeVertexNormals();
  drops.show((u,out)=>f(u,time,out),to,time,0x48c5ef);
 }};

}
export function bucketWater(a){
 const {g,e,ctx}=a;
 // Unchanged workbench; tap and waste basin occupy separate work areas.
 const tap={kind:'tap',p:V(-1.66,TOP+.028,-.03),r:.34,spout:V(-1.66,1.75,-.03)};
 const drain={kind:'drain',p:V(-.66,TOP+.065,-.35),r:.29};
 const pad=cylinder(.35,.026,dark,tap.p.x,TOP+.013,tap.p.z);g.add(pad);
 tap.halo=glow(.35);tap.halo.position.copy(tap.p);tap.halo.position.y+=.008;g.add(tap.halo);
 const faucet=curvedFaucet(g,V(tap.p.x,TOP,tap.p.z),tap.spout,{reach:.63,radius:.037});
 faucet.traverse(o=>{if(o.isMesh){o.material=o.material.color?.getHex()===0x253238?cleanMaterials().edge:cleanMaterials().chrome;o.castShadow=false;}});batchStaticParts(faucet,faucet.children.slice());
 const basin=cylinder(.32,.065,metal,drain.p.x,TOP+.0325,drain.p.z);g.add(basin);
 // Decorative grate is now the radial stainless drain (same original basin collider).
 drain.halo=glow(.30);drain.halo.position.copy(drain.p);drain.halo.position.y+=.027;g.add(drain.halo);
 basinDetails(g,drain.p);waterTags(g,tap,drain);
 const vessels=[vessel(g,e,3000,R,V(.05,TOP+.002,.47),'3 l',true),vessel(g,e,5000,R,V(.76,TOP+.002,.47),'5 l',true)];
 // The ungraduated collection tank deliberately holds MORE than 4 litres.
 // Its weight is shown only on the tared scale; portable vessels show capacity only.
 const scaleGroup=new T.Group();scaleGroup.position.set(1.65,TOP+.002,-.10);g.add(scaleGroup);
 scaleGroup.add(box(.92,.155,.91,dark,0,.0775,0),box(.81,.035,.79,metal,0,.173,0));
 for(const x of [-.36,.36])for(const z of [-.35,.35])scaleGroup.add(visual(cylinder(.06,.028,steelMat(),x,.014,z)));
 const tank=vessel(g,e,10000,.36,V(1.65,TOP+.194,-.10),'',false);
 const screenBack=box(.74,.21,.05,dark,0,.26,.465);scaleGroup.add(screenBack);batchStaticParts(scaleGroup,scaleGroup.children.slice());
 const display=cleanPanel(scaleGroup,.70,.18,0,.26,.494,null,'#dff4f5');display.mesh.renderOrder=5;
 const valve=new T.Group();valve.position.set(2.045,1.055,.37);g.add(valve);
 valve.add(cylinder(.043,.14,brass,0,.02,0),box(.18,.035,.06,brass,0,.105,0));
 const waterJet=stream(g);let flow=null,time=0,lastRead='';
 function steelMat(){return dark;}
 function refreshScale(){
  const amount=(tank.volume/1000).toFixed(3)+' kg';if(amount===lastRead)return;lastRead=amount;
  display.render((c,w,h)=>{text(c,amount,w/2,h*.50,h*.62,tank.volume===GOAL?'#007f52':'#07536a','center',w*.95);});
 }
 function local(v){return g.worldToLocal(v.clone());}
 function world(v){return g.localToWorld(v.clone());}
 function position(v){return local(v.group.getWorldPosition(V()));}
 function top(v){return position(v).y+v.h;}
 function targetPoint(t){return t===tap||t===drain?t.p.clone():position(t).add(V(0,t.h,0));}
 function targets(src){return [tap,drain,...vessels.filter(v=>v!==src),tank];}
 function rayIntent(src){
  // Targets are their visible bodies, not an infinitely thin horizontal plane.
  // This also works when the rim of the weighing vessel is above eye level.
  e.setRay();const r=e.ray.ray;
  const ray=new T.Ray(local(r.origin),local(r.origin.clone().add(r.direction)).sub(local(r.origin)).normalize());
  let best=null,score=Infinity;
  for(const t of targets(src)){
   const p=targetPoint(t),low=t===tap||t===drain?p.y-.045:p.y-t.h-.025;
   const pad=t===tap||t===drain, radius=t.r+.045;
   const bounds=new T.Box3(V(p.x-radius,low,p.z-radius),V(p.x+radius,p.y+(pad?.12:.065),p.z+radius));
   const hit=ray.intersectBox(bounds,V());
   if(!hit)continue;
   const distance=hit.distanceTo(ray.origin);
   if(distance<=e.interactionReach && distance<score){score=distance;best=t;}
  }
  return best;
 }
 function nearby(src){
  const p=position(src);let best=null,score=Infinity;
  for(const t of targets(src)){
   const q=targetPoint(t),d=Math.hypot(p.x-q.x,p.z-q.z),dy=p.y-q.y;
   const ready=t===tap?dy>=-.012&&dy<.30&&p.y+src.h<tap.spout.y-.025:dy>=.028&&dy<.78;
   if(ready&&d<Math.min(.30,t.r*.82)&&d<score){best=t;score=d;}
  }
  return best;
 }
 function carryTarget(src,eng){
  const p=position(src),intent=rayIntent(src),offset=eng.bounds(src.group).getCenter(V()).sub(src.group.getWorldPosition(V()));
  let desired=local(eng.ray.ray.at(eng.carryDistance,V())).sub(V(0,src.h*.5,0));
  if(intent){
   const q=targetPoint(intent);desired.set(q.x,q.y+(intent===tap?.075:.19),q.z);
   // A full-height bucket must enter the faucet from the free aisle at
   // counter height. Sliding it sideways at pouring height hits the neck.
   if(intent===tap){
    const side=Math.abs(p.x-q.x)>.045,high=p.y>desired.y+.035,front=.94;
    if((side||high)&&p.z<front-.045){
     desired.set(p.x,Math.max(p.y,TOP+.07),front);
    }else if((side||high)&&high){
     desired.set(p.x,q.y+.075,front);
    }else if(side){
     desired.set(q.x,q.y+.075,front);
    }
   }else{
    // Lift before sliding over another solid vessel.
    const horizontal=Math.hypot(p.x-q.x,p.z-q.z);
    if(horizontal>.23&&p.x<-1.10&&p.z<.89)desired.set(p.x,p.y,.94);
    else if(horizontal>.23&&p.y<desired.y-.025)desired.set(p.x,desired.y,p.z);
   }
  }else{
   const above=Math.abs(desired.x)<2.32+src.r&&Math.abs(desired.z)<.85+src.r;
   if(above)desired.y=Math.max(TOP+.115,desired.y);
   else desired.y=Math.max(.07,desired.y);
  }
  return world(desired).add(offset);
 }
 function atTap(src){
  const p=position(src);
  return Math.hypot(p.x-tap.p.x,p.z-tap.p.z)<.09&&Math.abs(p.y-tap.p.y)<.035;
 }
 function beginFill(src){
  if(flow||src.volume>=src.capacity||!a.allowed())return false;
  const goal=world(tap.p.clone().add(V(0,.002,0))),delta=goal.sub(src.group.getWorldPosition(V()));
  if(!atTap(src)&&!e.snapDelta(src.group,delta,true))return false;
  src.group.updateWorldMatrix(true,true);
  flow={kind:'fill',src,amount:src.capacity-src.volume,start:src.volume,t:0,duration:Math.max(.65,(src.capacity-src.volume)/2400)};
  e.audio.play('release');return true;
 }
 function pourPose(f,u){
  // The outflow lip approaches the target's centre while the bucket tilts.
  // Choose the entire collision-free tilt BEFORE allowing any water to flow.
  const src=f.src,theta=1.12*smooth(u),p=f.base.clone();
  p.z+=(src.h*Math.sin(theta)+src.r*Math.cos(theta))*smooth(u);
  const q=new T.Quaternion().setFromAxisAngle(V(1,0,0),-theta);
  return {p:world(p),q};
 }
 function pose(f,u){const {p,q}=pourPose(f,u);return e.tryPose(f.src.group,p,q);}
 function planPour(src,dst){
  const obj=src.group,home=position(src),q=targetPoint(dst),original=obj.position.clone(),rotation=obj.quaternion.clone();
  const candidate={src,dst,home,q:rotation};
  const checkTilt=base=>{
   candidate.base=base;
   // Only test poses; always restore the original held transform.
   let ok=true;
   for(let i=0;i<=16;i++){const v=pourPose(candidate,i/16);if(!e.tryPose(obj,v.p,v.q)){ok=false;break;}}
   obj.position.copy(original);obj.quaternion.copy(rotation);obj.updateWorldMatrix(true,true);return ok;
  };
  // Routes are collision-checked using existing solid-body physics. In particular,
  // a bucket below the tap must first leave the neck, not pass through it.
  for(const y of [Math.max(q.y+.43,1.87),Math.max(q.y+.56,2.12),q.y+.38,2.35,3.15]){
   const base=V(q.x,y,q.z);
   if(!checkTilt(base))continue;
   const high=Math.max(y,home.y,2.13);
   const routes=[
    [V(home.x,y,home.z),base],
    [V(home.x,high,home.z),V(q.x,high,home.z),V(q.x,high,q.z),base],
    ...[.85,1.02,.65,1.20].map(z=>[V(home.x,home.y,z),V(home.x,high,z),V(q.x,high,z),V(q.x,high,q.z),base]),
    [V(home.x,3.15,home.z),V(q.x,3.15,home.z),V(q.x,3.15,q.z),base]
   ];
   for(const path of routes){
    const points=[];let previous=home.clone();
    for(const waypoint of path){for(const axis of ['y','x','z']){if(Math.abs(previous[axis]-waypoint[axis])<1e-8)continue;previous=previous.clone();previous[axis]=waypoint[axis];points.push(world(previous));}}
    if(!points.length)points.push(world(base));
    if(e.snapPath(obj,points,false))return {...candidate,base,path:points,returnPath:[world(home),...points.slice(0,-1)].reverse()};
   }
  }
  return null;
 }
 function beginPour(src,dst){
  if(flow||!a.allowed()||dst===tap)return false;
  if(src.volume<=0){ctx.feedback?.('Der Eimer ist leer.');return false;}
  const amount=dst===drain?src.volume:pourAmount(src.volume,dst.capacity,dst.volume);
  if(!amount){ctx.feedback?.(dst===drain?'Der Eimer ist leer.':'Das Zielgefäss ist voll.');return false;}
  const plan=planPour(src,dst);
  if(!plan){ctx.feedback?.('Der Weg zum Gefäss ist versperrt. Halte den Eimer etwas höher oder tritt einen Schritt zurück.');return false;}
  flow={...plan,kind:'pour',amount,start:src.volume,to:dst.volume||0,t:0,duration:Math.max(.70,amount/2100),stage:'approach',waypoint:0};
  e.audio.play('release');return true;
 }
 // Take smooth, small, solid-body-checked steps along the planned route.
 function advance(f,path,dt){
  while(f.waypoint<path.length){
   const p=f.src.group.getWorldPosition(V()),delta=path[f.waypoint].clone().sub(p),d=delta.length();
   if(d<.00001){f.waypoint++;continue;}
   const step=delta.multiplyScalar(Math.min(1,dt*3.2/d));
   if(!e.snapDelta(f.src.group,step,true))return -1;
   if(step.length()+.00001>=d)f.waypoint++;
   return 0;
  }
  return 1;
 }
 function beginReset(){
  if(flow||!a.allowed()||tank.volume===0)return false;
  flow={kind:'reset',amount:tank.volume,start:tank.volume,t:0,duration:Math.max(.5,tank.volume/3000)};return true;
 }
 e.register(valve,{interactive:true,solid:true,onClick:beginReset,hoverHint:'Ablassventil: Behälter vollständig entleeren'});
 for(const src of vessels){
  const obj=src.group;
  e.register(obj,{draggable:true,solid:true,carryAssist:true,surface:'both',hoverHint:'Eimer aufnehmen · unter Hahn abstellen · über Gefäss/Ausguss rechtsklicken',
   isMounted:()=>flow?.src===src||flow?.dst===src,
   onGrab(){return !flow&&a.allowed();},
   carryTarget:(_,eng)=>carryTarget(src,eng),
   onHeldPlace(){if(flow)return false;return nearby(src)===tap&&src.volume<src.capacity?beginFill(src):undefined;},
   onCancelCarry(){if(flow)return false;const t=rayIntent(src)||nearby(src);if(t===tap)return src.volume<src.capacity?beginFill(src):e.drop(obj,e.objects.get(obj));if(t)return beginPour(src,t);ctx.feedback?.('Visiere ein Zielgefäss oder den Ausguss an.');return false;}
  });
 }
 function finishFlow(f){
  waterJet.hide();f.sound?.stop();flow=null;
  if(f.kind==='pour'){
   // The checked return route has already run. If interrupted, straighten in
   // place, or just above the last safe position, without jumping to the spawn.
   const p=position(f.src);
   if(!e.tryPose(f.src.group,world(p),f.q))e.tryPose(f.src.group,world(p.add(V(0,.32,0))),f.q);
   if(!e.held&&e.withinReach(f.src.group)&&!a.solved)e.grab(f.src.group);
  }
  if(tank.volume===GOAL){refreshScale();a.finish();}
 }
 function update(dt){
  time+=dt;
  const held=vessels.find(v=>v.group===e.held);
  const ready=held&&!flow?(rayIntent(held)||nearby(held)):null;
  for(const v of vessels)v.footHalo.visible=v===held||flow?.src===v;
  for(const t of [tap,drain,...vessels,tank])t.halo.visible=t===ready||(flow?.kind==='fill'&&t===tap)||(flow?.kind==='pour'&&t===flow.dst);
  if(!flow&&!a.solved){
   // Also fill if a bucket is released normally and comes to rest on the pad.
   const placed=vessels.find(v=>v.group!==e.held&&atTap(v)&&v.volume<v.capacity);
   if(placed&&(!ctx.tutorial||ctx.current?.()==='water'))beginFill(placed);
  }
  if(flow){
   const f=flow;f.t+=Math.min(dt,.1);
   if(f.kind==='fill'){
    if(!f.soundStarted){f.soundStarted=true;f.sound=startWaterSound(e.audio,f.duration,'fill');}
    const u=Math.min(1,f.t/f.duration);f.src.volume=f.start+f.amount*u;
    waterJet.show(tap.spout.clone(),position(f.src).add(V(0,.014+height(f.src.volume,f.src.r),0)),time);
    if(u===1){f.src.volume=f.src.capacity;finishFlow(f);}
   }else if(f.kind==='reset'){
    if(!f.soundStarted){f.soundStarted=true;f.sound=startWaterSound(e.audio,f.duration,'empty');}
    const u=Math.min(1,f.t/f.duration);tank.volume=f.start*(1-u);
    waterJet.show(V(2.045,1.055,.37),V(2.045,.85,.37),time);
    if(u===1){tank.volume=0;finishFlow(f);}
   }else{
    const tilt=.34,dtSafe=Math.min(dt,.1);
    if(f.stage==='approach'){
     const done=advance(f,f.path,dtSafe);
     if(done===1){f.stage='tilt';f.t=0;}
     else if(done<0){ctx.feedback?.('Der Weg ist versperrt. Versuche es erneut.');finishFlow(f);}
    }else if(f.stage==='tilt'){
     if(!pose(f,Math.min(1,f.t/tilt))){finishFlow(f);}
     else if(f.t>=tilt){f.stage='pour';f.t=0;f.sound=startWaterSound(e.audio,f.duration,'pour');}
    }else if(f.stage==='pour'){
     // All volume changes happen after the tilt, never during an obstructed approach.
     const u=Math.min(1,f.t/f.duration),moved=f.amount*u;
     f.src.volume=f.start-moved;if(f.dst!==drain)f.dst.volume=f.to+moved;
     const lip=local(f.src.group.localToWorld(V(0,f.src.h,-f.src.r)));
     const end=f.dst===drain?drain.p.clone():position(f.dst).add(V(0,.014+height(f.dst.volume,f.dst.r),0));
     waterJet.show(lip,end,time);
     if(u===1){f.src.volume=f.start-f.amount;if(f.dst!==drain)f.dst.volume=f.to+f.amount;waterJet.hide();f.sound?.stop();f.sound=null;f.stage='untilt';f.t=0;}
    }else if(f.stage==='untilt'){
     if(!pose(f,1-Math.min(1,f.t/tilt))){finishFlow(f);}
     else if(f.t>=tilt){f.stage='return';f.waypoint=0;f.t=0;}
    }else{
     if(advance(f,f.returnPath,dtSafe)!==0)finishFlow(f);
    }

   }
  }
  for(const v of [...vessels,tank])v.sync(time,flow&&(v===flow.src||v===flow.dst||v===tank&&flow.kind==='reset')?1:0);
  refreshScale();
 }
 refreshScale();ctx.updates.push(update);
 return {g,a,vessels,tank,tap,drain,valve,display,update,nearby,rayIntent,get flow(){return flow;},get reading(){return tank.volume/1000;}};
}
