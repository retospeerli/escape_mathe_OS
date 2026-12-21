import {T,V,box,material,visual,label,staticBody,pedestal,meshCylinder,ring,palette} from '../core/spatial-station-tutorial-v080.js';
import {rand,pick,gcd} from '../core/run-variation.js';
// Einheitliches, massstäbliches Modell: alle Längen 3:1, 1 Weltmeter
// entspricht 1/3 m am realen Gefäss. Innen-Ø real exakt 80 mm.
export const MODEL_SCALE=3,INNER_RADIUS=.12;
export const ML_PER_HEIGHT=Math.PI*(INNER_RADIUS/MODEL_SCALE)**2*1e6/MODEL_SCALE;
export const heightForML=ml=>ml/ML_PER_HEIGHT;
export const volumeForHeight=h=>h*ML_PER_HEIGHT;
export const transferAmount=(source,capacity,target)=>Math.max(0,Math.min(source,capacity-target));
const glass=new T.MeshPhysicalMaterial({color:0xb8e2ea,transparent:true,opacity:.24,roughness:.13,metalness:.03,side:T.DoubleSide,depthWrite:false});
const waterColors=[0x20a4df,0xeaaa38,0x42c88e,0xcc72ec];
function waterMat(color){return new T.MeshStandardMaterial({color,transparent:true,opacity:.77,roughness:.17,metalness:.09,depthWrite:false});}
function scaleMesh(cap,h,goal,caption){
 const c=document.createElement('canvas');c.width=1536;c.height=2048;const p=c.getContext('2d');p.clearRect(0,0,c.width,c.height);
 const step=cap<=1000?125:250;
 for(let col=0;col<4;col++){
  const x=col*384+15;p.textAlign='left';p.textBaseline='middle';p.fillStyle='#eefaff';p.strokeStyle='#142c3a';p.lineWidth=6;
  p.font='bold 63px sans-serif';p.strokeText('ml',x+65,48);p.fillText('ml',x+65,48);
  for(let v=0;v<=cap;v+=step){const y=1998-1945*v/cap;p.fillStyle='#e5f9ff';p.fillRect(x,y, v%(step*2)===0?68:43,7);p.font='bold 65px sans-serif';p.strokeText(String(v),x+78,y);p.fillText(String(v),x+78,y);}
  if(cap%step){p.fillRect(x,53,68,7);p.strokeText(String(cap),x+78,53);p.fillText(String(cap),x+78,53);}
  if(goal!=null){const y=1998-1945*goal/cap;p.fillStyle='#baff9d';p.fillRect(x,y-7,360,14);p.font='bold 48px sans-serif';p.fillText('SOLL '+goal+' ml',x+8,y-34);}
  p.font='bold 42px sans-serif';p.fillStyle='#fff';p.strokeText(caption||'3:1',x+16,2025);p.fillText(caption||'3:1',x+16,2025);
 }
 // The texture's y coordinate maps linearly to real water height, including
 // exact zero and capacity. Canvas margins are accounted for in geometry UV.
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
 const geo=new T.CylinderGeometry(INNER_RADIUS+.011,INNER_RADIUS+.011,h*2048/1945,64,1,true);
 const m=new T.Mesh(geo,new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false}));m.position.y=h/2+(1998-1945- (2048-1998))/1945*h/2;return visual(m);
}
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
 geo.userData={N,RINGS};return geo;
}
function deformFluid(geo,h,angle,lower,upper,t,agitation,top){
 const {N,RINGS}=geo.userData,verts=geo.attributes.position.array,R=INNER_RADIUS-.001,cs=Math.max(.08,Math.cos(angle)),sn=Math.sin(angle);
 for(let f=0;f<2;f++)for(let j=0;j<=RINGS;j++)for(let k=0;k<N;k++){const th=k/N*2*Math.PI,r=j/RINGS*R,x=r*Math.cos(th),z=r*Math.sin(th),p=(f?upper:lower),wave=f&&top?agitation*.0022*Math.sin(r*75-t*13)*Math.sin(Math.PI*j/RINGS):0,y=Math.max(0,Math.min(h,(p-sn*x)/cs+wave));verts.set([x,y,z],(f*(RINGS+1)*N+j*N+k)*3);}
 geo.attributes.position.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();
}
function vessel(g,{capacity,initial=0,x,y=.85,z=.18,goal=null,caption='',color=0},e){
 const h=heightForML(capacity),group=new T.Group();group.position.set(x,y,z);g.add(group);
 const shell=new T.Mesh(new T.CylinderGeometry(INNER_RADIUS+.007,INNER_RADIUS+.007,h,64,1,true),glass.clone());shell.position.y=h/2;group.add(shell);
 const foot=meshCylinder(INNER_RADIUS+.035,.032,material(0x6795a0));foot.position.y=-.016;group.add(foot);
 const rim=new T.Mesh(new T.TorusGeometry(INNER_RADIUS+.005,.007,12,64),material(0xc3dfe5));rim.rotation.x=-Math.PI/2;rim.position.y=h;group.add(rim);
 group.add(scaleMesh(capacity,h,goal,caption));
 const layers=[],rippleGroup=new T.Group();group.add(visual(rippleGroup));
 for(let i=0;i<3;i++){const m=new T.Mesh(new T.RingGeometry(.03,.035,48),new T.MeshBasicMaterial({color:0xe1f8ff,side:T.DoubleSide,transparent:true,opacity:0,depthWrite:false}));m.rotation.x=-Math.PI/2;rippleGroup.add(m);}
 const halo=ring(INNER_RADIUS+.045);halo.rotation.x=-Math.PI/2;halo.position.y=-.03;halo.visible=false;group.add(halo);
 const state={group,h,capacity,goal,halo,home:group.position.clone(),layers,volume:initial,color,initial};
 state.liquid=initial?[{ml:initial,color}]:[];
 function meshFor(i,color){if(!layers[i]){const m=new T.Mesh(fluidGeometry(),waterMat(waterColors[color%waterColors.length]));m.material.side=T.DoubleSide;m.userData.noCollider=true;m.userData.ignoreRay=true;m.renderOrder=1;group.add(m);layers[i]=m;}else layers[i].material.color.setHex(waterColors[color%waterColors.length]);return layers[i];}
 state.sync=(t=0,agitation=0)=>{
  let bottom=0,angle=group.rotation.z;state.liquid=state.liquid.filter(p=>p.ml>1e-7);state.volume=state.liquid.reduce((n,l)=>n+l.ml,0);
  state.liquid.forEach((l,i)=>{const m=meshFor(i,l.color),lower=levelPlane(bottom,h,angle);bottom+=l.ml;const upper=levelPlane(bottom,h,angle);m.visible=true;const key=[angle,lower,upper,agitation?t:0].join(',');if(m.userData.fluidKey!==key){deformFluid(m.geometry,h,angle,lower,upper,t,agitation,i===state.liquid.length-1);m.userData.fluidKey=key;}});
  bottom=heightForML(bottom);
  layers.slice(state.liquid.length).forEach(m=>m.visible=false);
  rippleGroup.position.y=bottom+.001;
  rippleGroup.children.forEach((m,i)=>{let phase=(t*2.8+i/3)%1,sc=.5+phase*2.6;m.scale.setScalar(sc);m.material.opacity=state.volume>0?agitation*.6*(1-phase):0;});
 };
 state.take=amount=>{let need=amount,out=[];while(need>1e-8&&state.liquid.length){const l=state.liquid.at(-1),n=Math.min(need,l.ml);l.ml-=n;need-=n;out.push({ml:n,color:l.color});if(l.ml<1e-7)state.liquid.pop();}return out;};
 state.put=parts=>{for(const l of parts){if(state.liquid.at(-1)?.color===l.color)state.liquid.at(-1).ml+=l.ml;else state.liquid.push({...l});}};
 state.sync();return state;
}
// Dynamic tube with animated cross-section, curved centre line, and droplets.
// No CylinderGeometry for the stream; the mesh is deformed on every frame.
function makeStream(g){
 const N=26,K=9,verts=new Float32Array((N+1)*K*3),idx=[];
 for(let i=0;i<N;i++)for(let k=0;k<K;k++){let a=i*K+k,b=i*K+(k+1)%K,c=a+K,d=b+K;idx.push(a,b,c,b,d,c);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(verts,3));geo.setIndex(idx);
 const m=visual(new T.Mesh(geo,waterMat(waterColors[0])));m.frustumCulled=false;m.visible=false;g.add(m);
 const drops=Array.from({length:15},()=>{const d=visual(new T.Mesh(new T.SphereGeometry(.009,8,6),waterMat(waterColors[0])));g.add(d);d.visible=false;return d;});
 function show(start,end,t,strength,color){
  m.visible=true;m.material.color.setHex(waterColors[color%4]);const delta=end.clone().sub(start),curve=u=>start.clone().lerp(end,u).add(V(Math.sin(Math.PI*u)*.06*Math.sign(delta.x||1)+Math.sin(13*u-17*t)*.009*Math.sin(Math.PI*u),.15*u*(1-u),Math.sin(8*u+10*t)*.012*Math.sin(Math.PI*u)));
  for(let i=0;i<=N;i++){const u=i/N,p=curve(u),tangent=curve(Math.min(1,u+.002)).sub(curve(Math.max(0,u-.002))).normalize();const axis=V(0,0,1).cross(tangent).normalize(),other=tangent.clone().cross(axis).normalize();const r=(.013+.008*strength)*(1-.40*u)*(1+.19*Math.sin(22*u-15*t));for(let k=0;k<K;k++){const th=k*2*Math.PI/K,pt=p.clone().addScaledVector(axis,r*Math.cos(th)).addScaledVector(other,r*Math.sin(th));verts.set(pt.toArray(),(i*K+k)*3);}}
  geo.attributes.position.needsUpdate=true;geo.computeVertexNormals();
  drops.forEach((d,i)=>{const u=(t*2.8+i/15)%1;d.visible=true;d.position.copy(curve(u)).add(V(Math.sin(i*5.1+t*8)*u*.025,-u*u*.025,Math.cos(i*2.2-t*5)*u*.025));d.material.color.setHex(waterColors[color%4]);d.scale.setScalar(.6+.5*Math.sin(i*6.2+t*5)**2);});
 }
 return {show,hide(){m.visible=false;drops.forEach(d=>d.visible=false);},mesh:m,drops};
}
function plumbing(a,x,kind,y=.85,z=.25,height=.59){
 const {g,e}=a,grp=new T.Group();grp.position.set(x,y,z);g.add(grp);
 const metal=material(0x91aab6),black=material(0x263e48);
 if(kind==='tap'){
  const p=meshCylinder(.028,height,metal);p.position.set(0,height/2,-.19);grp.add(p,box(.055,.06,.24,metal,0,height,-.075),box(.055,.12,.057,metal,0,height-.05,.038));
 }else{
  const basin=meshCylinder(.21,.035,metal);basin.position.y=.017;grp.add(basin);
  const inner=meshCylinder(.157,.02,black);inner.position.y=.038;grp.add(inner);
  for(let i=0;i<6;i++)grp.add(box(.26,.009,.009,metal,0,.052,(i-2.5)*.042));
 }
 const halo=ring(.184,0x46bfff);halo.rotation.x=-Math.PI/2;halo.position.y=kind==='tap'?.025:.055;halo.position.z=kind==='tap'?.038:0;halo.visible=false;grp.add(halo);
 return {group:grp,kind,halo,point:V(x,kind==='tap'?y+height-.11:y+.06,z+(kind==='tap'?.038:0))};
}
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export function liquidStation(a,options={}){
 const {g,e,ctx}=a,d=ctx.difficulty||0;
 const spec=options.spec||ctx.fresh?.(a.id,()=>{const unit=pick([125,150,175,200]),A=3*unit,B=5*unit;return {capacities:[A,B],initial:[0,0],goals:[null,4*unit],mode:'jug'};})||{capacities:[375,625],initial:[0,0],goals:[null,500],mode:'jug'};
 const cap=spec.capacities,spacing=cap.length===3?.59:.72;
 pedestal(a,3.5,.82,1.05);
 label(g,'Massstab 3:1 · Innen-Ø 80 mm',0,.66,.67,2.26,.14);
 const vessels=cap.map((capacity,i)=>vessel(g,{capacity,initial:spec.initial[i],goal:spec.goals[i],caption:spec.captions?.[i]||(capacity/gcd(capacity,1000))+'/'+(1000/gcd(capacity,1000))+' l',color:i,x:(i-(cap.length-1)/2)*spacing,y:.852,z:.20},e));
 const tap=plumbing(a,-1.36,'tap',.852,.18,Math.max(...vessels.map(v=>v.h))+.25),drain=plumbing(a,1.36,'drain',.852,.18);
 const stream=makeStream(g);let selected=null,flow=null,time=0;
 const entryFor=obj=>vessels.find(v=>v.group===obj)||[tap,drain].find(v=>v.group===obj);
 function activate(target){
  if(!a.allowed()||flow)return false;
  if(vessels.includes(target)){
   if(!selected){selected=target;return true;}if(selected===target){selected=null;return true;}
   return begin(selected,target,'pour');
  }
  if(selected&&target===tap)return begin(selected,tap,'fill');
  if(selected&&target===drain)return begin(selected,drain,'empty');
  return false;
 }
 function begin(src,dst,kind){
  if(flow||!vessels.includes(src)||kind==='pour'&&(!vessels.includes(dst)||src===dst))return false;
  const amount=kind==='fill'?src.capacity-src.volume:kind==='empty'?src.volume:transferAmount(src.volume,dst.capacity,dst.volume);
  if(amount<=1e-7)return false;
  const home=src.home.clone(),sign=kind==='fill'?0:Math.sign(dst.group.position.x-home.x)||1,angle=kind==='fill'?0:-sign*1.24;
  const lip=V(sign*(INNER_RADIUS+.005),src.h,0).applyAxisAngle(V(0,0,1),angle);
  let final,end;
  if(kind==='fill'){// directly under the faucet, keeping glass upright
   end=tap.point.clone();final=end.clone().sub(V(0,src.h+.08,0));

  }else{
   const clearY=Math.max(...vessels.map(v=>v.home.y+v.h))+.44;
   end=kind==='pour'?dst.home.clone().add(V(0,dst.h+.16,0)):drain.point.clone().add(V(0,.20,0));end.y=Math.max(end.y,clearY);
   final=end.clone().sub(lip);
  }
  // Curved path with clearance in front of the standing glass row.
  const liftY=Math.max(home.y+.48,final.y+.43,...vessels.map(v=>v.home.y+v.h+.19));const lifted=V(home.x,liftY,home.z+.56),before=V(final.x,kind==='fill'?final.y:liftY,final.z+.56);
  flow={src,dst,kind,amount,moved:0,t:0,home,final,lifted,before,angle,lip,end,phase:'lift',duration:Math.max(.70,amount/470),sign,originalTapY:tap.group.position.y};
  selected=src;e.audio.play('rotate');return true;
 }
 function update(dt){
  time+=dt;const hit=typeof e.aimTarget==='function'&&e.rideTargets?e.aimTarget():null,hover=hit&&hit.distance<=e.interactionReach?entryFor(hit.object):null;
  vessels.forEach(v=>v.halo.visible=v===hover||v===selected||flow?.dst===v);
  tap.halo.visible=hover===tap||flow?.dst===tap;drain.halo.visible=hover===drain||flow?.dst===drain;
  if(!flow){vessels.forEach(v=>v.sync(time,0));if(spec.goals.every((goal,i)=>goal==null||Math.abs(vessels[i].volume-goal)<.001)&&spec.goals.some(x=>x!=null))a.finish();return;}
  const f=flow,s=f.src;f.t+=dt;
  const move=(p,angle)=>{const previous=s.group.position.clone(),oldAngle=s.group.rotation.z;s.group.position.copy(p);s.group.rotation.z=angle;s.group.updateWorldMatrix(true,true);
   if(e.validObject&&!e.validObject(s.group)){s.group.position.copy(previous);s.group.rotation.z=oldAngle;s.group.updateWorldMatrix(true,true);f.t=Math.max(0,f.t-dt);return false;}return true;};
  const transition=(phase)=>{f.phase=phase;f.t=0;};
  if(f.phase==='lift'){
   const u=smooth(f.t/.48);if(!move(f.home.clone().lerp(f.lifted,u),0))return;if(f.t>=.48)transition('travel');
  }else if(f.phase==='travel'){
   const u=smooth(f.t/.52);if(!move(f.lifted.clone().lerp(f.before,u),0))return;if(f.t>=.52)transition('tip');
  }else if(f.phase==='tip'){
   const u=smooth(f.t/.38);if(!move(f.before.clone().lerp(f.final,u),f.angle*u))return;if(f.t>=.38){transition('flow');e.audio.play('release');}
  }else if(f.phase==='flow'){
   const newAmount=Math.min(f.amount,f.amount*f.t/f.duration),n=newAmount-f.moved;f.moved=newAmount;
   if(f.kind==='fill')s.put([{ml:n,color:0}]);else{const parts=s.take(n);if(f.kind==='pour')f.dst.put(parts);}
   vessels.forEach(v=>v.sync(time,v===s||v===f.dst? .7:0));
   const lipPos=s.group.position.clone().add(V(f.sign*(INNER_RADIUS+.005),s.h,0).applyAxisAngle(V(0,0,1),f.angle));
   let start=lipPos,end=f.kind==='pour'?f.dst.home.clone().add(V(0,heightForML(f.dst.volume)+.008,0)):f.dst.point.clone();
   if(f.kind==='fill'){start=tap.point.clone();end=s.group.position.clone().add(V(0,heightForML(s.volume)+.01,0));}
   stream.show(start,end,time,Math.sin(Math.PI*Math.min(.98,f.t/f.duration))*.7+.3,s.liquid.at(-1)?.color??s.color);
   if(f.kind==='pour')f.dst.sync(time,1);
   if(newAmount>=f.amount-1e-7){stream.hide();transition('retreat');}
  }else if(f.phase==='retreat'){
   const u=smooth(f.t/.40);if(!move(f.final.clone().lerp(f.before,u),f.angle*(1-u)))return;if(f.t>=.40)transition('return');
  }else if(f.phase==='return'){
   const u=smooth(f.t/.52);if(!move(f.before.clone().lerp(f.lifted,u),0))return;if(f.t>=.52)transition('lower');
  }else if(f.phase==='lower'){
   const u=smooth(f.t/.46);if(!move(f.lifted.clone().lerp(f.home,u),0))return;if(f.t>=.46){move(f.home,0);selected=null;flow=null;e.audio.play('drop');}
  }
  vessels.forEach(v=>v.sync(time,flow?.phase==='flow'&&(v===flow.src||v===flow.dst)?.75:0));
 }
 for(const target of [...vessels,tap,drain])e.register(target.group,{interactive:true,solid:true,hoverHint:target===tap?'Wasserhahn':target===drain?'Ausguss':'Messzylinder aufnehmen / umgiessen',onClick:()=>activate(target)});
 ctx.updates.push(update);
 return {vessels,tap,drain,stream,spec,activate,begin,update,get selected(){return selected;},get flow(){return flow;}};
}
