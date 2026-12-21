import {T,V,box,material,visual,label,staticBody,backing,pedestal,meshCylinder,disk,polyMesh,ring,planeAim,localPose,rotor,slider,docks,palette,shuffle} from '../core/spatial-station-tutorial-v080.js';
import {rand,pick,gcd,lcm,reduce} from '../core/run-variation.js';
import {prime,factors} from '../core/math.js';
const fresh=(a,fn)=>a.ctx.fresh?.(a.id,fn)||fn(),D=a=>a.ctx.difficulty||0;
const mathLabel=(n,d)=>n+'/'+d;
const xrow=(n,gap)=>Array.from({length:n},(_,i)=>(i-(n-1)/2)*gap);
const brick=(w,h,d,color)=>box(w,h,d,material(color));
function dataPiece(value,home,{w=.52,h=.30,color=0xdee8e3,caption=String(value),mesh,depth=.10}={}){
 return {value,home,w,h,depth,caption,mesh:mesh||brick(w,h,depth,color),labelWidth:w-.04};
}
function shelf(a,w=3.3,y=.84,z=.35){staticBody(a,box(w,.10,.56,material(0x607781),0,y-.05,z));}
function bank(a,values,make,{y=.99,z=.35,gap=.56}={}){return shuffle(values).map((v,i)=>make(v,[xrow(values.length,gap)[i],y,z]));}
const equality=(a,b)=>a[0]*b[1]===b[0]*a[1];
function fractionModel(g,n,d,x,y,z,kind,color){
 if(kind==='circle'){
  const r=.255;for(let j=0;j<d;j++){const pts=[[0,0]];for(let k=0;k<=24;k++){const th=(j+k/24)*2*Math.PI/d;pts.push([Math.cos(th)*r,Math.sin(th)*r]);}const m=polyMesh(pts,.07,material(j<n?color:0x556b76));m.position.set(x,y,z);g.add(m);}
  for(let j=0;j<d;j++){const th=j*2*Math.PI/d,ln=new T.Line(new T.BufferGeometry().setFromPoints([V(x,y,z+.039),V(x+r*Math.cos(th),y+r*Math.sin(th),z+.039)]),new T.LineBasicMaterial({color:0x152b36}));g.add(visual(ln));}
 }else{
  const w=.53/d;for(let j=0;j<d;j++)g.add(brick(w-.008,.34,.07,j<n?color:0x556b76).translateX(x+(j-(d-1)/2)*w).translateY(y).translateZ(z));
 }
}
export function fractionMatch(a,mode='model'){
 const diff=D(a);const spec=fresh(a,()=>{const pool=[];for(let d=3;d<=7+diff*2;d++)for(let n=1;n<d;n++)if(gcd(n,d)===1)pool.push([n,d]);return shuffle(pool).slice(0,4).map(v=>({base:v,multiple:rand(2,3+diff),kind:pick(['circle','bar'])}));});
 backing(a,3.35,1.65,1.63);shelf(a);
 const xs=xrow(4,.77),slots=spec.map((v,i)=>({p:[xs[i],1.48,.14],w:.57,h:.31}));
 spec.forEach((v,i)=>{
  const [n,d]=v.base,m=v.multiple;
  if(mode==='model')fractionModel(a.g,n,d,xs[i],2.08,.085,v.kind,palette[i]);
  else if(mode==='reduce'){fractionModel(a.g,n*m,d*m,xs[i],2.08,.085,'bar',palette[i]);label(a.g,mathLabel(n*m,d*m),xs[i],1.74,.06,.56,.14);}
  else if(mode==='expand'){fractionModel(a.g,n,d,xs[i],2.08,.085,'bar',palette[i]);label(a.g,mathLabel(n,d)+' · '+m+'/'+m,xs[i],1.74,.06,.63,.13);}
  else label(a.g,mathLabel(n,d),xs[i],2.06,.06,.65,.22);
 });
 const correct=spec.map(v=>mode==='reduce'?v.base:v.base.map(n=>n*v.multiple));
 const vals=[...correct];if(mode==='equiv'){const [n,d]=spec[0].base;vals.push([n*n,d*d]);}
 const pieces=bank(a,vals,(v,home)=>dataPiece(v,home,{w:.55,h:.30,caption:mathLabel(...v)}),{gap:.62,y:1.005,z:.34});
 return docks(a,{slots,pieces,slotWidth:.57,slotHeight:.31,validate:placed=>placed.every((p,i)=>p&&equality(p.value,spec[i].base)&&(mode==='reduce'?gcd(...p.value)===1:mode==='expand'?p.value[1]===correct[i][1]:true))});
}
export function fractionOrder(a,numbers=false){
 const vals=fresh(a,()=>numbers?Array.from({length:5},(_,i)=>rand(1000000,8999999)+i):shuffle(Array.from({length:10},(_,i)=>[i+1,11])).slice(0,5).map(([n,d])=>{const m=rand(1,3+D(a));return [n*m,d*m];}));
 backing(a,3.5,1.4,1.62);shelf(a,3.5);const xs=xrow(5,.66);
 // Real ordered measuring rail; arrow etched into the bar.
 staticBody(a,box(3.27,.065,.07,material(0x729b9d),0,1.80,.05));
 label(a.g,numbers?'1’000’000   →   9’000’000':'0   ──────────────────→   1',0,2.18,.07,3.08,.18);
 const pieces=bank(a,vals,(v,h)=>dataPiece(v,h,{w:.56,h:.31,caption:numbers?String(v).replace(/\B(?=(\d{3})+(?!\d))/g,'’'):mathLabel(...v)}),{gap:.66,y:1.01});
 const val=p=>numbers?p.value:p.value[0]/p.value[1];
 return docks(a,{slots:xs.map(x=>({p:[x,1.57,.14],w:.59,h:.33})),pieces,validate:ps=>ps.every((p,i)=>p&&(i===0||val(ps[i-1])<val(p)))});
}
export function fractionCake(a){
 // Sector pieces are actual fraction-sized solid plates. Each sector can be
 // placed in any empty matching part of the circle. Adjacent slots represent
 // fractions of the same whole; one complete coloured target arc is required.
 const d=fresh(a,()=>pick(D(a)?[6,8,10]:[4,6,8])),n=fresh(a,()=>rand(2,Math.min(5,d-1))),r=.52,cy=1.82,cx=0;
 backing(a,3.3,1.7,1.66);
 const slots=[],pieces=[],step=2*Math.PI/d,base=-Math.PI/2;
 const points=(ang)=>{const p=[[0,0]];for(let k=0;k<=32;k++){const t=ang+step*(.018+.964*k/32);p.push([r*Math.cos(t),r*Math.sin(t)]);}return p;};
 // Sector itself is centred at the circle's centre. Each is mounted with
 // its own orientation; use a free rotating arc rack for geometric fit.
 const {e,g}=a;const axis=new T.Group();axis.position.set(cx,cy,.10);g.add(axis);
 const plate=disk(r+.025,.055,material(0x748c98));axis.add(plate);
 const correct=fresh(a,()=>rand(0,d-1));const chosen=Array.from({length:n},(_,i)=>(correct+i)%d);
 const sectors=[];
 for(let j=0;j<d;j++){const pts=points(base+j*step),m=polyMesh(pts,.016,material(chosen.includes(j)?0x63c19a:0x344d5b));m.position.z=.035;axis.add(visual(m));}
 label(g,mathLabel(n,d),0,2.46,.08,1.5,.16);
 // Compact loose sectors on two side racks; rotation is real angular motion.
 const occupied=Array(d).fill(null),preview=polyMesh(points(0),.02,new T.MeshBasicMaterial({color:0x64ffb4,transparent:true,opacity:.35,depthWrite:false}));preview.position.set(cx,cy,.242);g.add(visual(preview));preview.visible=false;
 function target(){const p=planeAim(e,g,.18);if(!p)return -1;const x=p.x-cx,y=p.y-cy;if(Math.hypot(x,y)>r+.09||Math.hypot(x,y)<.12)return -1;return Math.floor(((Math.atan2(y,x)-base+Math.PI*4)%(2*Math.PI))/step);}
 for(let j=0;j<n;j++){
  const obj=new T.Group(),m=polyMesh(points(-step/2),.085,material(palette[j%palette.length]));
  // Actual circular segment geometry uses the same grid as the circle.
  // Compound convex parts avoid a rectangular collision box for each wedge.
  const poly=points(-step/2);m.geometry.rotateX(Math.PI/2);m.rotation.x=-Math.PI/2;m.userData.convexPrism={polygon:poly,height:.085};obj.add(m);
  const home=V((j-(n-1)/2)*.62-r*.22,.72,.62);const supportY=home.y-r*Math.sin(step/2)-.012;staticBody(a,box(.24,.015,.13,material(0x607781),home.x+r*.32,supportY,home.z));obj.position.copy(home);g.add(obj);g.updateWorldMatrix(true,true);e.levelRoot.attach(obj);
  const piece={obj,slot:-1,mounted:true};sectors.push(piece);
  label(obj,'1/'+d,r*.55,0,.047,.14,.095);
  e.register(obj,{draggable:true,solid:true,carryAssist:true,isMounted:()=>piece.mounted,hoverHint:'Kuchenstück greifen',carryTarget(){const p=g.worldToLocal(e.ray.ray.at(e.carryDistance,V()));p.z=Math.max(.28,p.z);return g.localToWorld(p);},
   onGrab(){if(!a.allowed())return false;if(piece.slot>=0)occupied[piece.slot]=null;piece.slot=-1;piece.mounted=false;return true;},
   onMove(){const k=target();preview.visible=k>=0&&!occupied[k];if(preview.visible)preview.rotation.z=base+k*step;},onDrop(){preview.visible=false;},
   onHeldPlace(){const k=target();if(k<0)return undefined;if(occupied[k])return false;
    const old=obj.quaternion.clone(),q=g.getWorldQuaternion(new T.Quaternion()).multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),base+(k+.5)*step));const pos=g.localToWorld(V(cx,cy,.18));
    // Each sector shares the disk origin; exact radial wedges do not overlap.
    obj.quaternion.copy(q);obj.updateWorldMatrix(true,true);
    if(!e.snapPath(obj,[g.localToWorld(V(cx,cy,.85)),pos])){obj.quaternion.copy(old);return false;}
    occupied[k]=piece;piece.slot=k;piece.mounted=true;preview.visible=false;return true;
   }});
 }
 a.watch(()=>{if(!e.held&&chosen.every(i=>occupied[i])&&sectors.every(p=>p.slot>=0))a.finish();});
 return {occupied,sectors,chosen};
}
export function sieve(a){
 const n=12,nums=fresh(a,()=>{const start=rand(2,8+D(a)*9);return Array.from({length:n},(_,i)=>start+i);});
 backing(a,3.65,1.8,1.60);const xs=xrow(6,.56);
 label(a.g,'Primzahlen',-.90,2.47,.07,1.42,.17);label(a.g,'Zusammengesetzte Zahlen',.90,2.47,.07,1.79,.17);
 const primes=nums.filter(prime),non=nums.filter(v=>!prime(v)),slots=[];
 for(const [k,arr] of [[0,primes],[1,non]])arr.forEach((_,i)=>slots.push({p:[(k? .93:-.93)+(i%3-1)*.52,2.13-Math.floor(i/3)*.36,.13],w:.45,h:.29,kind:k}));
 const pieces=shuffle(nums).map((v,i)=>dataPiece(v,[xs[i%6],.55+Math.floor(i/6)*.35,.36],{w:.44,h:.28}));
 return docks(a,{slots,pieces,slotWidth:.45,slotHeight:.29,validate:ps=>ps.every((p,i)=>p&&(prime(p.value)?0:1)===slots[i].kind)});
}
export function factorTree(a){
 const spec=fresh(a,()=>{const choices=D(a)?[2,3,5,7]:[2,3,5];const fs=Array.from({length:3+D(a)},()=>pick(choices));return {fs,n:fs.reduce((x,y)=>x*y,1)};});
 backing(a,3.3,1.8,1.61);shelf(a);
 const xs=xrow(spec.fs.length,.59),slots=xs.map(x=>({p:[x,1.51,.15],w:.47,h:.38}));
 const head=brick(.82,.36,.10,0x419bb2);head.position.set(0,2.20,.12);staticBody(a,head);label(a.g,String(spec.n),0,2.20,.18,.74,.25);
 xs.forEach(x=>{const geo=new T.BufferGeometry().setFromPoints([V(0,2.02,.055),V(x,1.73,.055)]);a.g.add(visual(new T.Line(geo,new T.LineBasicMaterial({color:0xb7dce1}))));});
 const vals=[...spec.fs,4,6];const pieces=shuffle(vals).map((v,i)=>dataPiece(v,[(i%4-1.5)*.60,.99+Math.floor(i/4)*.36,.39],{w:.44,h:.30,color:0xe7c97d}));
 return docks(a,{slots,pieces,validate:ps=>ps.every(p=>p&&prime(p.value))&&ps.reduce((acc,p)=>acc*p.value,1)===spec.n});
}
export function packaging(a){
 const spec=fresh(a,()=>{const k=rand(2,3+D(a)),red=2*k,blue=pick([1,3])*k;return {red,blue,k};});
 // Ware shelf and packing rack. Both colours are actual unit packages.
 // Each bin has independent slots; equal groups are only certified when
 // every package is present and the maximum possible number of bins is used.
 backing(a,3.55,1.95,1.54);
 const bins=spec.k+1,cols=2,rows=3,slots=[];
 for(let i=0;i<bins;i++){
  const bx=(i-(bins-1)/2)*(.60+(bins<5?.09:0)),by=1.74;
  staticBody(a,box(.55,.055,.24,material(0x7c949a),bx,by-.48,.08),box(.045,1.02,.22,material(0x7c949a),bx-.29,by,.08),box(.045,1.02,.22,material(0x7c949a),bx+.29,by,.08));
  for(let j=0;j<rows*cols;j++)slots.push({p:[bx+(j%cols-.5)*.24,by+.32-Math.floor(j/cols)*.31,.16],w:.207,h:.24,bin:i});
 }
 const values=[...Array(spec.red).fill('R'),...Array(spec.blue).fill('B')];
 const pieces=shuffle(values).map((v,i)=>({value:v,home:[(i%12-5.5)*.27,.42+Math.floor(i/12)*.28,.39],w:.19,h:.22,mesh:brick(.19,.22,.16,v==='R'?0xd95849:0x3e9edb),depth:.16,name:v==='R'?'Rotes Paket':'Blaues Paket'}));
 return docks(a,{slots,pieces,slotWidth:.207,slotHeight:.24,slotDepth:.16,validate:(ps,all)=>{
  if(ps.filter(Boolean).length!==all.length)return false;const counts=Array.from({length:bins},()=>[0,0]);ps.forEach((p,i)=>{if(p)counts[slots[i].bin][p.value==='R'?0:1]++;});const used=counts.filter(c=>c[0]+c[1]);return used.length===gcd(spec.red,spec.blue)&&used.every(c=>c[0]===spec.red/used.length&&c[1]===spec.blue/used.length);
 }});
}
function gearGeometry(teeth,r,depth=.105){
 const pts=[],root=r*.81;for(let i=0;i<teeth*4;i++){const th=i/(teeth*4)*2*Math.PI,rr=i%4===1||i%4===2?r:root;pts.push([rr*Math.cos(th),rr*Math.sin(th)]);}
 return polyMesh(pts,depth,material(0xc8a35e));
}
export function gearTrain(a,train=false){
 const numbers=fresh(a,()=>{const pool=D(a)?[[6,8,12],[5,8,10],[8,12,16],[6,9,12]]:[[4,6,8],[3,4,6],[4,5,10],[4,6,9]];return pick(pool);});
 const target=numbers.reduce(lcm),pitch=.056,radii=numbers.map(n=>pitch*n),centers=[0];for(let i=1;i<3;i++)centers[i]=centers[i-1]+.86*(radii[i-1]+radii[i])+.035;
 const shift=(centers[0]+centers[2])/2;centers.forEach((x,i)=>centers[i]=x-shift);
 backing(a,3.65,1.85,1.66);
 const gears=[],axles=[],mounted=Array(3).fill(false),e=a.e,g=a.g,cy=1.76,z=.20;
 for(let i=0;i<3;i++){
  const rr=radii[i],x=centers[i],mount=new T.Group();mount.position.set(x,cy,z);g.add(mount);
  const axle=disk(.048+i*.014,.18,material(0x8499a1));axle.position.set(x,cy,.04);staticBody(a,axle);
  const marker=polyMesh([[-.065,0],[.065,0],[0,-.09]],.035,material(0x64edb5));marker.position.set(x,cy+rr+.12,.11);g.add(visual(marker));
  label(g,train?numbers[i]+' min':numbers[i]+' Z',x,cy-rr-.17,.08,.50,.14);
  const obj=new T.Group();obj.name='Zahnrad · '+numbers[i];obj.position.set(x,rr+.12,.56+(i%2)*.30);g.add(obj);
  const mesh=gearGeometry(numbers[i],rr);obj.add(mesh);mesh.userData.noCollider=true;
  // Solid hub, teeth are visual articulation; physical carriers do not intersect.
  obj.add(disk(rr*.68,.105,material(0x967d46)));
  const mark=brick(.038,rr*.78,.014,0x3a514a);mark.position.set(0,rr*.42,.063);obj.add(visual(mark));
  label(obj,String(numbers[i]),0,0,.065,.19,.12);
  const hub=disk(.052+i*.009,.037,material(0x9daad0));hub.position.z=.08;obj.add(hub);
  g.updateWorldMatrix(true,true);e.levelRoot.attach(obj);obj.userData.racked=true;gears.push(obj);axles.push(mount);
 }
 let theta=0,prev=null,steps=0,attached=false;
 function setTurns(t){theta=Math.max(0,t);steps=theta/(2*Math.PI)*numbers[0];gears.forEach((o,i)=>{if(mounted[i])o.quaternion.copy(g.getWorldQuaternion(new T.Quaternion()).multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),theta*numbers[0]/numbers[i]*(i%2?-1:1))));});}
 function rayAngle(){const p=planeAim(e,g,z+.1);if(!p)return null;const dx=p.x-centers[0],dy=p.y-cy;return Math.hypot(dx,dy)>.04?Math.atan2(dy,dx):null;}
 gears.forEach((obj,i)=>{
  const option={draggable:true,solid:true,carryAssist:true,isMounted:()=>mounted[i]||obj.userData.racked===true,hoverHint:'Zahnrad aufnehmen und auf Achse stecken',
   onGrab(){if(!a.allowed())return false;if(mounted[i]){if(!mounted.every(Boolean)||i!==0)return false;prev=rayAngle();return true;}obj.userData.racked=false;return true;},
   onMove(){if(!mounted[i])return;if(!mounted.every(Boolean))return;const p=rayAngle();if(p===null)return;if(prev!==null){const delta=Math.atan2(Math.sin(p-prev),Math.cos(p-prev));if(Math.abs(delta)<1)setTurns(theta+delta);}prev=p;},
   onHeldPlace(){if(mounted[i]){setTurns(Math.round(steps)*2*Math.PI/numbers[0]);prev=null;return true;}
    const p=planeAim(e,g,z+.02);if(!p||Math.hypot(p.x-centers[i],p.y-cy)>.22)return undefined;
    const dest=g.localToWorld(V(centers[i],cy,z));if(!e.snapPath(obj,[g.localToWorld(V(centers[i],cy,.80)),dest]))return false;
    mounted[i]=true;attached=true;setTurns(theta);return true;},
   onCancelCarry(){if(mounted[i]){prev=null;setTurns(Math.round(steps)*2*Math.PI/numbers[0]);return true;}obj.userData.racked=false;return true;},
   carryTarget(object){if(mounted[i])return e.bounds(obj).getCenter(V());const p=g.worldToLocal(e.ray.ray.at(e.carryDistance,V()));p.z=Math.max(.40,p.z);return g.localToWorld(p);}};
  e.register(obj,option);
 });
 // An odometer records gear tooth advances, not a numerical input.
 const od=label(g,'0',0,.98,.09,.68,.22);
 let last=-1;a.watch(()=>{const v=Math.round(steps);if(v!==last){last=v;od.render((c,W,H)=>{c.fillStyle='#18323d';c.fillRect(0,0,W,H);c.font='bold '+H*.62+'px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#eaf8ef';c.fillText(String(v)+(train?' min':' Z'),W/2,H/2);});}if(mounted.every(Boolean)&&Math.abs(steps-target)<.035&&!e.held)a.finish();});
 return {gears,mounted,numbers,target,get steps(){return steps;},setTurns};
}
export function balance(a,variant='equation'){
 const d=D(a),spec=fresh(a,()=>{let x=rand(2,4+d),n=rand(1,2+d),m=variant==='combine'?1:rand(1,3+d);return {x,n,m,target:n*x+m};});
 const {g,e}=a;const base=staticBody(a,box(2.9,.12,.82,material(0x657e84),0,.64,.20),box(.21,1.19,.26,material(0x647e8b),0,1.24,.07));
 const arm=new T.Group();arm.position.set(0,1.81,.22);g.add(arm);arm.add(visual(box(2.6,.09,.12,material(0xc3cdc9))));
 const scale=disk(.17,.055,material(0xe4ece6));scale.position.set(0,1.81,.30);g.add(visual(scale));
 const pointer=brick(.035,.20,.045,0xe69958);pointer.position.set(0,.09,.075);arm.add(visual(pointer));
 const left=V(-.99,1.26,.24),right=V(.99,1.26,.24);
 const panL=staticBody(a,box(1.20,.06,.57,material(0xa4babe),left.x,left.y-.09,left.z));
 const panR=staticBody(a,box(1.16,.06,.57,material(0xa4babe),right.x,right.y-.09,right.z));
 const movingL=[panL],movingR=[panR];
 for(const x of [left.x,right.x])for(const k of [-1,1]){const rod=brick(.022,.52,.022,0xc5d6da);rod.position.set(x+k*.37,1.47,.27);g.add(visual(rod));(x<0?movingL:movingR).push(rod);}
 const unit=.16;
 for(let i=0;i<spec.n;i++){const b=brick(unit,.30,.27,0x67a5b7);b.position.set(left.x-.36+i*.20,1.35,.22);movingL.push(staticBody(a,b));movingL.push(label(g,'x',b.position.x,b.position.y,.36,.14,.15,'#437687').mesh);}
 const known=brick(.16,.24,.26,0xceb16c);known.position.set(left.x+.44,1.32,.22);movingL.push(staticBody(a,known));movingL.push(label(g,String(spec.m),known.position.x,known.position.y,.36,.14,.14,'#d5c18d','#233d44').mesh);
 const weights=D(a)?[1,2,2,3,3,4,5,5]:[1,1,2,2,3,3,4,4];if(weights.reduce((n,v)=>n+v,0)<spec.target)weights.push(5,6);
 const slots=Array.from({length:8},(_,i)=>({p:[right.x+(i%4-1.5)*.24,1.31+Math.floor(i/4)*.255,.23],w:.215,h:.23}));
 const pieces=weights.map((v,i)=>dataPiece(v,[(i%6-2.5)*.46,.89+Math.floor(i/6)*.25,.78],{w:.205,h:.21,caption:String(v),depth:.19,color:0xd4b36e}));
 const m=docks(a,{slots,pieces,slotWidth:.215,slotHeight:.23,slotDepth:.19,validate:ps=>ps.reduce((sum,p)=>sum+(p?.value||0),0)===spec.target&&ps.filter(Boolean).length>0&&Math.abs(arm.rotation.z)<.018});
 let prior=0;const homeL=movingL.map(o=>o.position.y),homeR=movingR.map(o=>o.position.y),slotY=slots.map(s=>s.p[1]);
 a.ctx.updates.push(dt=>{const total=m.placed.reduce((s,p)=>s+(p?.value||0),0),desired=Math.max(-.14,Math.min(.14,(spec.target-total)*.026));arm.rotation.z+=(desired-arm.rotation.z)*Math.min(1,dt*5);const dy=Math.sin(arm.rotation.z)*.93;
 movingL.forEach((o,i)=>o.position.y=homeL[i]-dy);movingR.forEach((o,i)=>o.position.y=homeR[i]+dy);
 slots.forEach((s,i)=>{s.p[1]=slotY[i]+dy;m.ghosts[i].position.y=s.p[1];if(m.placed[i])m.placed[i].obj.position.y+=dy-prior;});prior=dy;});
 label(g,'∑ x + Gewichte',0,2.32,.11,1.75,.18);
 return {...m,spec};
}
export function temperature(a){
 const d=D(a),target=fresh(a,()=>-rand(5,12+d*4)),start=rand(3,12),min=-25,max=25,x=0,y0=.61,y1=2.24,z=.17;
 backing(a,2.65,1.97,1.44);
 const tube=meshCylinder(.055,y1-y0,material(0xa5d8e4));tube.position.set(-.65,(y0+y1)/2,.10);staticBody(a,tube);
 const fill=meshCylinder(.038,1,material(0xe85b5c));fill.position.set(-.65,y0,.16);a.g.add(visual(fill));
 const rail=box(.045,y1-y0,.06,material(0xa3c1c8),0,(y0+y1)/2,.065);staticBody(a,rail);
 for(let t=min;t<=max;t+=5){const y=y0+(y1-y0)*(t-min)/(max-min);label(a.g,t+' °C',-.33,y,.09,.41,.11);staticBody(a,box(.11,.011,.025,material(0xc1d7dc),.10,y,.09));}
 const targetY=y0+(y1-y0)*(target-min)/(max-min);
 const marker=brick(.30,.026,.055,0x5be3a7);marker.position.set(-.65,targetY,.17);a.g.add(visual(marker));
 // Pressure-valve stem: mechanical offset from initial temperature.
 const handle=new T.Group();a.g.add(handle);handle.add(brick(.40,.13,.15,0xe0ae57));const val=slider(a,handle,{x,y0,y1,z:.24,min,max,step:1,initial:start,change(v){const h=Math.max(.004,(y1-y0)*(v-min)/(max-min));fill.scale.y=h;fill.position.y=y0+h/2;}});
 label(a.g,'Soll '+target+' °C',.79,1.92,.06,.76,.18);label(a.g,'Start '+start+' °C',.79,1.58,.06,.76,.16);
 a.watch(()=>{if(!a.e.held&&Math.abs(val.value-target)<.01)a.finish();});return val;
}
function plateFrame(a,{w,h,cx=0,cy=1.69,cell=.32,holes=[]}){
 const {g}=a,W=w*cell,H=h*cell;staticBody(a,box(W+.14,H+.14,.10,material(0x667f88),cx,cy,-.055));
 for(const [dx,dy,dw,dh] of [[0,-H/2-.02,W+.10,.04],[0,H/2+.02,W+.10,.04],[-W/2-.02,0,.04,H],[W/2+.02,0,.04,H]])staticBody(a,box(dw,dh,.08,material(0x9bb1b5),cx+dx,cy+dy,.06));
 const coords=[];for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=cx+(i-(w-1)/2)*cell,y=cy+(j-(h-1)/2)*cell;
  if(holes.some(([u,v])=>u===i&&v===j))staticBody(a,box(cell-.012,cell-.012,.12,material(0x415562),x,y,.06));
  else coords.push({p:[x,y,.12],w:cell-.025,h:cell-.025,i,j});
 }
 return coords;
}
export function areaTiles(a,variant='hole'){
 const d=D(a),spec=fresh(a,()=>{const w=rand(3,4+d),h=rand(2,3),holes=variant==='hole'?[[rand(0,w-1),rand(0,h-1)]]:variant==='triangle'?Array.from({length:w},(_,i)=>[i,2]).filter(([i])=>i>0&&i<w-1&&h===3):[];return {w,h,holes};});
 const cell=.34,cx=0,cy=1.80,slots=plateFrame(a,{...spec,cx,cy,cell});
 label(a.g,spec.w+' cm',0,cy-spec.h*cell/2-.17,.015,1.3,.14);
 label(a.g,spec.h+' cm',spec.w*cell/2+.34,cy,.02,.54,.14);
 const pieces=shuffle(slots.map((_,i)=>i)).map((i,j)=>({value:i,home:[(j%8-3.5)*.40,.48+Math.floor(j/8)*.38,.44],w:cell-.028,h:cell-.028,mesh:brick(cell-.028,cell-.028,.10,palette[i%3]),name:'Quadratplatte · 1 cm²'}));
 return docks(a,{slots,pieces,slotWidth:cell-.025,slotHeight:cell-.025,validate:ps=>ps.every(Boolean)});
}
export function perimeter(a){
 const d=D(a),spec=fresh(a,()=>({w:rand(3,5+d),h:rand(2,4)})),cell=.27,W=cell*spec.w,H=cell*spec.h,cy=1.77;
 staticBody(a,box(W,H,.10,material(0x567884),0,cy,.00));
 const slots=[{p:[0,cy+H/2+.056,.10],w:W,h:.09,len:spec.w,horizontal:true},{p:[0,cy-H/2-.056,.10],w:W,h:.09,len:spec.w,horizontal:true},{p:[-W/2-.056,cy,.10],w:.09,h:H,len:spec.h,horizontal:false},{p:[W/2+.056,cy,.10],w:.09,h:H,len:spec.h,horizontal:false}];
 const lengths=shuffle([spec.w,spec.w,spec.h,spec.h]).map((len,i)=>({len,horizontal:i<2})); // orientation fixed by the rail, two horizontal, two vertical
 const pieces=[0,1,2,3].map((_,i)=>{const s=slots[i],w=s.w-.012,h=s.h-.012;return {value:s.len,horizontal:s.horizontal,w,h,home:[s.horizontal?0:(i===2?-1.25:1.25),s.horizontal?.44+i*.24:.25+h/2,.50],mesh:brick(w,h,.09,palette[i]),caption:s.horizontal?s.len+' cm':null};});
 slots.forEach(s=>s.accept=p=>p.horizontal===s.horizontal&&p.value===s.len);
 return docks(a,{slots,pieces,validate:ps=>ps.every(Boolean)});
}
export function binomial(a,variant='plus'){
 const d=D(a),spec=fresh(a,()=>({A:rand(3,4+d),B:rand(1,2+d)})),u=.15,A=spec.A*u,B=spec.B*u,W=A+B,cy=1.80;
 staticBody(a,box(W+.12,W+.12,.10,material(0x5b7782),0,cy,-.05));const slots=[
 {p:[-B/2,cy+B/2,.12],w:A,h:A,k:'a²'},
 {p:[A/2,cy+B/2,.12],w:B,h:A,k:'ab'},
 {p:[-B/2,cy-A/2,.12],w:A,h:B,k:'ab'},
 {p:[A/2,cy-A/2,.12],w:B,h:B,k:'b²'}];
 label(a.g,'a = '+spec.A+' cm   b = '+spec.B+' cm',0,2.48,.03,2.25,.17);
 label(a.g,variant==='plus'?'(a + b)²':variant==='difference'?'a² + 2ab + b²':'a² + ab + ab + b²',0,.19,.04,2.25,.18);
 const pieces=slots.map((s,i)=>({value:s.k,home:[(i%2-.5)*1.64,.17+Math.floor(i/2)*.94+s.h/2,.48],w:s.w-.012,h:s.h-.012,mesh:brick(s.w-.012,s.h-.012,.105,palette[i===2?1:i]),caption:s.k,labelWidth:Math.min(.36,s.w-.04),labelHeight:Math.min(.14,s.h-.04)}));
 slots.forEach(s=>s.accept=p=>Math.abs(p.w+.012-s.w)<.001&&Math.abs(p.h+.012-s.h)<.001);
 return docks(a,{slots,pieces,validate:ps=>ps.every(Boolean)});
}
export function pythagoras(a){
 // The two smaller square areas are assembled from real blocks. Transfer
 // every unit square into the third square: 3²+4²=5² (or scaled 6/8/10).
 const u=.19,d=D(a),scale=fresh(a,()=>rand(1,1+d)),side=5,cy=1.76,slots=plateFrame(a,{w:side,h:side,cell:u,cx:.78,cy});
 label(a.g,(5*scale)+' cm',.78,2.38,.06,.8,.15);
 const pieces=[];for(const [n,cx,color] of [[3,-1.17,0x49afc7],[4,-.34,0xe6af56]])for(let j=0;j<n;j++)for(let i=0;i<n;i++)pieces.push({value:n,home:[cx+(i-(n-1)/2)*u,.72+j*u,.33],w:u-.012,h:u-.012,mesh:brick(u-.012,u-.012,.085,color),name:(scale*scale)+' cm²'});
 label(a.g,'a = '+(3*scale)+' cm   b = '+(4*scale)+' cm',-.72,1.94,.05,1.52,.16);
 const m=docks(a,{slots,pieces,slotWidth:u-.02,slotHeight:u-.02,slotDepth:.085,validate:ps=>ps.every(Boolean)});return m;
}
export function circleWheel(a){
 const r=2.40/(2*Math.PI),d=D(a),radius=fresh(a,()=>rand(2,4+d)),circumference=2*Math.PI*r;
 backing(a,3.4,1.85,1.62);
 const g=a.g;const diskObj=new T.Group();diskObj.position.set(-.9,1.62,.20);g.add(diskObj);
 diskObj.add(disk(r,.13,material(0x78a7bd)));const rad=brick(.035,r,.025,0xe1ba62);rad.position.set(0,r/2,.075);diskObj.add(visual(rad));label(diskObj,'r = '+radius+' cm',0,0,.08,.55,.13);
 const rail=brick(2.52,.06,.06,0xa5bcc1);rail.position.set(0,1.00,.10);staticBody(a,rail);
 const mark=brick(.025,.25,.05,0x64dfa6);mark.position.set(1.22,1.1,.13);g.add(visual(mark));
 let turnValue=0;const rot=rotor(a,diskObj,{step:Math.PI/24,limit:[0,2*Math.PI],turn(v){turnValue=v;diskObj.position.x=-1.20+2.40*v/(2*Math.PI);}});
 label(g,'0',-1.2,.86,.05,.30,.12);label(g,'2πr',1.2,.86,.05,.40,.12);
 a.watch(()=>{if(!rot.held&&turnValue>=2*Math.PI-.01)a.finish();});return rot;
}
function rayLine(g,color=0xff536c){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(6),3));const line=new T.Line(geo,new T.LineBasicMaterial({color,transparent:true,opacity:1,toneMapped:false}));line.frustumCulled=false;g.add(visual(line));return (a,b)=>{geo.attributes.position.array.set([...a.toArray(),...b.toArray()]);geo.attributes.position.needsUpdate=true;};}
export function laser(a,variant='reflection'){
 const d=D(a),spec=fresh(a,()=>({s:pick([-1,1]),dy:pick([.52,.72,.9]),dx:pick([.47,.64,.84])}));
 backing(a,3.45,1.9,1.54);
 const g=a.g,z=.20,sym=variant==='symmetry',source=sym?V(-1.10,1.02,z):V(-1.32,1.50,z),pivot=sym?V(0,1.86,z):V(0,1.50,z),receiver=sym?V(1.10,1.02,z):V(spec.dx,spec.s*spec.dy+1.50,z),dir=pivot.clone().sub(source).normalize();
 const emitter=brick(.31,.25,.19,0x4f6977);emitter.position.copy(source.clone().addScaledVector(dir,-.12));staticBody(a,emitter);
 const receiverMesh=disk(.10,.09,material(0x76cab9));receiverMesh.position.copy(receiver);staticBody(a,receiverMesh);
 const mark=ring(.115,0x6be7bb);mark.position.copy(receiver).add(V(0,0,.06));g.add(mark);
 const mirror=new T.Group();mirror.position.copy(pivot);g.add(mirror);
 mirror.add(brick(.52,.065,.15,0xccecf3),brick(.12,.14,.16,0x6f8795));
 const incoming=rayLine(g),outgoing=rayLine(g);incoming(source,pivot);let ok=false;
 const rot=rotor(a,mirror,{angle:fresh(a,()=>rand(-3,3)*Math.PI/9),step:Math.PI/180,turn(v){
  const normal=V(-Math.sin(v),Math.cos(v),0),ref=dir.clone().reflect(normal).normalize(),delta=receiver.clone().sub(pivot),t=delta.dot(ref),error=delta.clone().addScaledVector(ref,-t).length();
  ok=t>0&&error<.045;let dist=ok?t:1.55;outgoing(pivot,pivot.clone().addScaledVector(ref,dist));receiverMesh.material.emissive.setHex(ok?0x57eab0:0x000000);
 }});
 if(variant==='symmetry'){const geo=new T.BufferGeometry().setFromPoints([V(0,.62,.08),V(0,2.44,.08)]);g.add(visual(new T.Line(geo,new T.LineDashedMaterial({color:0xa9e7e2,dashSize:.08,gapSize:.05}))));}
 a.watch(()=>{if(!rot.held&&ok)a.finish();});return rot;
}
export function angleGauge(a,triangle=false){
 const d=D(a),wanted=fresh(a,()=>pick([30,45,60,75,90,105,120,135,150].slice(0,d?9:6))),g=a.g,p=V(-.2,1.40,.17),r=.81;
 backing(a,3.3,1.9,1.55);
 const frame=new T.Group();frame.position.copy(p);g.add(frame);
 const arc=[];for(let j=0;j<=180;j++){const t=j*Math.PI/180;arc.push(V(r*Math.cos(t),r*Math.sin(t),0));}frame.add(visual(new T.Line(new T.BufferGeometry().setFromPoints(arc),new T.LineBasicMaterial({color:0x9dbbc3}))));
 for(let j=0;j<=180;j+=15){const t=j*Math.PI/180,pt=V(r*Math.cos(t),r*Math.sin(t),0);label(frame,j+'°',pt.x,pt.y,.015,.25,.10);}
 const fixed=brick(r,.055,.08,0x7f9aa0);fixed.position.set(r/2,0,0);frame.add(fixed);
 const target=brick(r,.037,.035,0x59dfae);target.position.set(r/2,0,.018);const targetGroup=new T.Group();targetGroup.rotation.z=wanted*Math.PI/180;targetGroup.add(visual(target));frame.add(targetGroup);
 const moving=new T.Group();moving.position.copy(p).add(V(0,0,.13));g.add(moving);const pointer=brick(r,.063,.10,0xeeb35a);pointer.position.x=r/2;moving.add(pointer, disk(.10,.14,material(0x6d8790)));
 const rot=rotor(a,moving,{angle:Math.PI/12,step:Math.PI/180,limit:[0,Math.PI]});
 if(triangle)label(g,(180-wanted)+'° + α = 180°',.76,.64,.04,1.35,.15);
 a.watch(()=>{if(!rot.held&&Math.abs(rot.value-wanted*Math.PI/180)<.018)a.finish();});return rot;
}
export function coordinates(a,mode='plot'){
 const {g,e}=a,d=D(a),n=d?3:2,cell=.40,cy=1.65;
 if(mode==='walk'){
  const pitch=.63,center=V(0,.012,1.68),points=fresh(a,()=>shuffle(Array.from({length:(2*n+1)**2},(_,i)=>[i%(2*n+1)-n,Math.floor(i/(2*n+1))-n])).filter(([x,y])=>x&&y).slice(0,3+d));
  const pads=[];for(let x=-n;x<=n;x++)for(let y=-n;y<=n;y++){
   const p=V(x*pitch,.013,center.z-y*pitch),m=box(pitch-.023,.025,pitch-.023,material(x===0||y===0?0x7196a0:0x3e5c6c),...p.toArray());g.add(visual(m));
   const floorLabel=label(g,'('+x+' | '+y+')',p.x,.029,p.z,.52,.17,'#39576a');floorLabel.mesh.rotation.x=-Math.PI/2;pads.push({x,y,m});
  }
  const terminal=label(g,'',0,1.73,.07,2.22,.27);let i=0,cool=0,prev='';
  const draw=()=>terminal.render((c,w,h)=>{c.fillStyle='#294351';c.fillRect(0,0,w,h);c.fillStyle='#b5f4d7';c.font='bold '+h*.61+'px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(points.slice(i).map(p=>'('+p.join('|')+')').join('  →  '),w/2,h/2,w*.94);});draw();
  a.watch(dt=>{const p=g.worldToLocal(e.camera.position.clone()),x=Math.round(p.x/pitch),y=Math.round((center.z-p.z)/pitch);if(Math.abs(p.x-x*pitch)>pitch*.44||Math.abs(center.z-p.z-y*pitch)>pitch*.44){cool=0;return;}const k=x+','+y;if(k!==prev){prev=k;cool=0;}if(i<points.length&&x===points[i][0]&&y===points[i][1]){cool+=dt;if(cool>.24){pads.find(p=>p.x===x&&p.y===y).m.material.color.setHex(0x4bdb9d);i++;cool=0;draw();if(i===points.length)a.finish();}}});
  return {pads,points,get index(){return i;}};
 }
 backing(a,3.55,2.10,1.54);
 const cells=[],N=n*2+1;
 for(let x=-n;x<=n;x++)for(let y=-n;y<=n;y++){
  const p=[x*cell,cy+y*cell,.12];cells.push({p,w:.22,h:.22,x,y});const m=box(cell-.022,cell-.022,.024,material(x===0||y===0?0x587f8d:0x354e5f),p[0],p[1],.04);a.g.add(visual(m));
  if(x===0||y===0)label(g,x===0?String(y):String(x),p[0]-.11,p[1]-.11,.057,.17,.10,'#4c6878');
 }
 const pts=fresh(a,()=>{if(mode==='linear'){const b=rand(-1,1),m=pick([-1,1]);return Array.from({length:3},(_,i)=>[i-1,m*(i-1)+b]);}return shuffle(cells.filter(c=>c.x&&c.y)).slice(0,3+d).map(c=>[c.x,c.y]);});
 const pieces=pts.map((p,i)=>({value:p,home:[(i-(pts.length-1)/2)*.55,.35,.36],w:.20,h:.20,mesh:disk(.10,.11,material(palette[i])),caption:p.join('|'),labelWidth:.28,labelHeight:.095}));
 if(mode==='linear')label(g,'y = '+(pts[2][1]>pts[0][1]?'x':'−x')+(pts[1][1]?' '+(pts[1][1]>0?'+ ':'− ')+Math.abs(pts[1][1]):''),0,2.85,.08,1.55,.16);
 return docks(a,{slots:cells,pieces,showSlot:false,slotWidth:.24,slotHeight:.24,validate:ps=>ps.filter(Boolean).length===pieces.length&&ps.every((p,i)=>!p||p.value[0]===cells[i].x&&p.value[1]===cells[i].y)});
}
export function volumeBlocks(a){
 const d=D(a),dim=fresh(a,()=>[rand(2,3),rand(2,3+d),rand(1,2)]),[nx,ny,nz]=dim,u=.22,slots=[];
 // Cross-section grid of a real transparent container; each unit block goes
 // into one physical cell. Include depth in the target, not just a count.
 const g=a.g,depth=nz*u,cy=1.40;
 for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)slots.push({p:[(x-(nx-1)/2)*u,cy+(y-(ny-1)/2)*u,.10+z*u],w:u-.01,h:u-.01,x,y,z});
 const frame=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(nx*u,ny*u,nz*u)),new T.LineBasicMaterial({color:0xd3f7f3}));frame.position.set(0,cy,.1+(nz-1)*u/2);g.add(visual(frame));
 label(g,dim.join(' × ')+' cm',0,2.17,.04,1.32,.17);
 const pieces=slots.map((_,i)=>({value:i,home:[(i%9-4)*.27,.37+Math.floor(i/9)*.25,.65],w:u-.015,h:u-.015,depth:u-.015,mesh:brick(u-.015,u-.015,u-.015,palette[i%5]),name:'1 cm³'}));
 // To make the back row accessible, the outer front row is filled last.
 return docks(a,{slots,pieces,slotWidth:u-.01,slotHeight:u-.01,slotDepth:u-.015,validate:ps=>ps.every(Boolean)});
}
export function cubeNet(a){
 const {g,e}=a,u=.43,y=1.02,z=.75;pedestal(a,3.2,.91,1.7);
 const frame=new T.Group();frame.position.set(0,y,z);g.add(frame);
 const base=brick(u-.012,.052,u-.012,palette[0]);frame.add(base);
 // Three-dimensional hinges: the four side panels start flat. Each is
 // folded upwards by physically lifting it with the mouse.
 const faces=[];
 function makeFace(dir,i,parent=frame,top=false){
  const hinge=new T.Group(),axis=dir[0]?V(0,0,1):V(1,0,0),sign=dir[0]?dir[0]:-dir[1];hinge.position.set(dir[0]*u/2,0,dir[1]*u/2);parent.add(hinge);
  const body=new T.Group();body.position.set(dir[0]*u/2,0,dir[1]*u/2);hinge.add(body);body.add(brick(u-.012,.052,u-.012,palette[(i+1)%6]));
  let value=0,startPitch=0,start=0;
  function set(t){value=Math.max(0,Math.min(Math.PI/2,t));hinge.quaternion.setFromAxisAngle(axis,sign*value);}
  function release(){set(value>Math.PI/4?Math.PI/2:0);return true;}
  e.register(body,{draggable:true,solid:true,isMounted:()=>true,hoverHint:'Fläche greifen und nach oben klappen',
   onGrab(){if(!a.allowed())return false;startPitch=e.pitch;start=value;return true;},carryTarget:()=>e.bounds(body).getCenter(V()),onMove(){set(start+(e.pitch-startPitch)*2.6);},onHeldPlace:release,onCancelCarry:release,onCarryLost:release});
  const f={hinge,body,get value(){return value;},set,release};faces.push(f);return f;
 }
 const front=makeFace([0,-1],0);makeFace([-1,0],1);makeFace([1,0],2);makeFace([0,1],3);
 makeFace([0,-1],4,front.body,true);
 a.watch(()=>{if(!e.held&&faces.every(f=>f.value>=Math.PI/2-.001))a.finish();});return {faces};
}
export function ratioBars(a,mode='ratio'){
 const d=D(a),spec=fresh(a,()=>{let p=rand(2,3+Math.min(1,d)),q=rand(1,3),k=rand(2,3);if(p===q)q++;return {p,q,k};});
 const n=spec.p+spec.q,l=.22;backing(a,3.55,1.9,1.57);
 // Recipe physically shown by a small reference bar. The larger machine's
 // channels accept real unit charges; all spaces and both proportions matter.
 const g=a.g;for(let j=0;j<n;j++){const m=brick(l-.006,.28,.07,j<spec.p?0x4da9ce:0xe2ac43);m.position.set((j-(n-1)/2)*l,2.22,.08);staticBody(a,m);}
 const total=n*spec.k,cols=Math.min(total,12),slots=[];
 for(let i=0;i<total;i++)slots.push({p:[(i%cols-(cols-1)/2)*l,1.78-Math.floor(i/cols)*.30,.12],w:l-.014,h:.25});
 const pieces=shuffle([...Array(spec.p*spec.k).fill(0),...Array(spec.q*spec.k).fill(1),0,1]).map((v,i)=>({value:v,home:[(i%13-6)*.23,.30+Math.floor(i/13)*.28,.41],w:l-.017,h:.23,mesh:brick(l-.017,.23,.10,v===0?0x4da9ce:0xe2ac43),name:v===0?'Blaue Einheit':'Goldene Einheit'}));
 label(g,'× '+spec.k,0,1.99,.06,.65,.12);
 return docks(a,{slots,pieces,slotWidth:l-.014,slotHeight:.25,validate:ps=>ps.every(Boolean)&&ps.filter(p=>p.value===0).length===spec.p*spec.k});
}
export function dataGraph(a){
 const d=D(a),values=fresh(a,()=>Array.from({length:4},()=>rand(2,5+d)));
 backing(a,3.3,1.93,1.52);const unit=.20,xs=xrow(4,.69),y0=.93;
 const slots=[],pieces=[];
 for(let i=0;i<4;i++){
  const x=xs[i],v=values[i];label(a.g,['Mo','Di','Mi','Do'][i],x,.75,.05,.50,.13);
  const silhouette=brick(.48,v*unit,.03,0x4e707f);silhouette.position.set(x,y0+v*unit/2,.012);a.g.add(visual(silhouette));
  for(let j=0;j<v;j++)slots.push({p:[x,y0+(j+.5)*unit,.105],w:.45,h:unit-.012,value:i});
  for(let j=0;j<v;j++)pieces.push({value:i,home:[(pieces.length%10-4.5)*.31,.30+Math.floor(pieces.length/10)*.23,.43],w:.28,h:.17,mesh:brick(.28,.17,.10,palette[i]),name:['Mo','Di','Mi','Do'][i]+' · 1 kWh'});
 }
 return docks(a,{slots,pieces,slotWidth:.45,slotHeight:unit-.012,validate:ps=>ps.every((p,i)=>p&&p.value===slots[i].value)});
}
export function probability(a){
 const counts=fresh(a,()=>[rand(2,4),rand(2,4),rand(1,3+D(a))]),N=counts.reduce((x,y)=>x+y,0);
 backing(a,3.4,1.9,1.53);const slots=[],xs=xrow(3,.96);
 counts.forEach((n,i)=>{
  label(a.g,mathLabel(n,N),xs[i],2.35,.07,.51,.18);
  staticBody(a,box(.78,.055,.26,material(0x80969d),xs[i],1.02,.10));
  for(let j=0;j<n;j++)slots.push({p:[xs[i]+(j%2-.5)*.27,1.30+Math.floor(j/2)*.32,.15],w:.25,h:.25,color:i});
 });
 const values=counts.flatMap((n,i)=>Array(n).fill(i));
 const pieces=shuffle(values).map((v,i)=>({value:v,home:[(i%10-4.5)*.33,.38+Math.floor(i/10)*.30,.40],w:.23,h:.23,mesh:new T.Mesh(new T.SphereGeometry(.112,24,16),material(palette[v])),name:'Kugel'}));
 return docks(a,{slots,pieces,slotWidth:.25,slotHeight:.25,validate:ps=>ps.every((p,i)=>p&&p.value===slots[i].color)});
}
export function combination(a){
 const colors=fresh(a,()=>shuffle([0,1,2,3]).slice(0,3)),slots=[];
 backing(a,3.35,1.95,1.52);
 // Three real cable routing positions. Each ordered pair of different
 // colours must occur exactly once; the six rows become a working relay.
 for(let i=0;i<6;i++)for(let j=0;j<2;j++)slots.push({p:[(i%3-1)*1.06+(j-.5)*.31,2.04-Math.floor(i/3)*.52,.13],w:.27,h:.27});
 const values=colors.flatMap(c=>Array(4).fill(c));
 const pieces=shuffle(values).map((v,i)=>({value:v,home:[(i%8-3.5)*.38,.41+Math.floor(i/8)*.33,.38],w:.24,h:.24,mesh:disk(.12,.10,material(palette[v])),name:'Relaisstecker'}));
 return docks(a,{slots,pieces,slotWidth:.27,slotHeight:.27,validate:ps=>{if(!ps.every(Boolean))return false;const combos=Array.from({length:6},(_,i)=>[ps[2*i].value,ps[2*i+1].value]);return combos.every(([x,y])=>x!==y)&&new Set(combos.map(p=>p.join(','))).size===6;}});
}
export function triangleArea(a){
 const d=D(a),spec=fresh(a,()=>({b:rand(3,5+d),h:rand(2,4+d)})),u=.19,w=spec.b*u,h=spec.h*u,cy=1.76;
 staticBody(a,box(w+.10,h+.10,.10,material(0x5e7884),0,cy,-.04));
 const pts1=[[-w/2,-h/2],[w/2,-h/2],[-w/2,h/2]],pts2=[[w/2,h/2],[-w/2,h/2],[w/2,-h/2]];
 const ln=new T.Line(new T.BufferGeometry().setFromPoints([V(-w/2,cy+h/2,.08),V(w/2,cy-h/2,.08)]),new T.LineBasicMaterial({color:0xc5e9df}));a.g.add(visual(ln));
 label(a.g,spec.b+' cm',0,cy-h/2-.15,.06,.96,.15);label(a.g,spec.h+' cm',-w/2-.28,cy,.06,.52,.15);
 const slots=[{p:[0,1.76,.12],w,h,value:0},{p:[0,1.76,.12],w,h,value:1}];
 // Two identical right triangles, with physical mirrored orientations,
 // fill two congruent triangular seats. Each seat carries area half a rectangle.
 const pieces=[pts1,pts2].map((p,i)=>{const m=polyMesh(p,.09,material(palette[i]));m.geometry.rotateX(Math.PI/2);m.rotation.x=-Math.PI/2;m.userData.convexPrism={polygon:p,height:.09};return {value:i,home:[i?1:-1,.17+h/2,.45],mesh:m,w,h,caption:'½ · '+spec.b+' · '+spec.h,labelWidth:.64,labelHeight:.12};});
 slots.forEach((s,i)=>{s.accept=p=>p.value===i;const m=polyMesh(i?pts2:pts1,.022,material(0x537e8a));m.position.set(s.p[0],s.p[1],.01);a.g.add(visual(m));});
 return docks(a,{slots,pieces,showSlot:false,validate:ps=>ps.every(Boolean)});
}
export function binomialCut(a,kind='minus'){
 const d=D(a),spec=fresh(a,()=>({a:rand(4,6+d),b:rand(1,3)})),u=.15,A=spec.a*u,B=spec.b*u,C=A-B,cy=1.80;
 backing(a,3.45,1.86,1.57);
 const slots=kind==='minus'?
 [{p:[-B/2,cy-B/2,.13],w:C,h:C,k:'(a−b)²'},{p:[C/2,cy-B/2,.13],w:B,h:C,k:'ab−b²'},{p:[-B/2,cy+C/2,.13],w:C,h:B,k:'ab−b²'},{p:[C/2,cy+C/2,.13],w:B,h:B,k:'b²'}]:
 [{p:[-B/2,cy,.13],w:C,h:A,k:'a(a−b)'},{p:[C/2,cy-B/2,.13],w:B,h:C,k:'b(a−b)'}];
 staticBody(a,box(A+.07,A+.07,.035,material(0x697f85),0,cy,.017));
 if(kind==='difference'){const hole=brick(B-.006,B-.006,.11,0x314854);hole.position.set(C/2,cy+C/2,.08);staticBody(a,hole);label(a.g,'b²',C/2,cy+C/2,.14,Math.max(.12,B-.018),.11);}
 label(a.g,'a = '+spec.a+' cm · b = '+spec.b+' cm',0,2.43,.07,2.25,.16);
 label(a.g,kind==='minus'?'(a − b)²':'a² − b² = (a − b)(a + b)',0,.36,.07,2.9,.16);
 const pieces=slots.map((s,i)=>({value:s.k,home:[(i%2-.5)*1.64,.16+Math.floor(i/2)*(Math.max(...slots.slice(0,2).map(p=>p.h))+.11)+s.h/2,.51],mesh:brick(s.w-.009,s.h-.009,.09,palette[i]),w:s.w-.009,h:s.h-.009,caption:s.k,labelWidth:Math.min(.60,s.w-.012),labelHeight:.10}));
 slots.forEach(s=>s.accept=p=>Math.abs(p.w+.009-s.w)<.001&&Math.abs(p.h+.009-s.h)<.001);
 return docks(a,{slots,pieces,slotDepth:.09,validate:ps=>ps.every(Boolean)});
}
export function trainTimetable(a){
 const chosen=fresh(a,()=>pick(D(a)?[[5,8,10],[6,8,12],[6,9,15],[8,10,12]]:[[3,4,6],[4,6,8],[3,5,6]])),target=chosen.reduce(lcm),g=a.g;
 backing(a,3.65,1.90,1.63);const lines=[],maxTime=target*2;
 // Each line is a real railway loop. Cars traverse their own periods, and the
 // shared physical clock shaft drives the three trains synchronously.
 for(let i=0;i<3;i++){
  const x=(i-1)*1.08,y=1.83,r=.43;
  const rail=new T.Mesh(new T.TorusGeometry(r,.023,12,80),material(0x819aa3));rail.position.set(x,y,.10);staticBody(a,rail);
  const sleeper=brick(.19,.10,.07,0x75dca7);sleeper.position.set(x,y+r,.16);g.add(visual(sleeper));
  const car=new T.Group();car.add(brick(.23,.12,.13,palette[i]),brick(.14,.075,.10,0xe5ebdf,.03,.065,0));g.add(car);
  label(g,chosen[i]+' min',x,2.42,.05,.62,.15);lines.push({car,x,y,r,interval:chosen[i]});
 }
 const dial=new T.Group();dial.position.set(0,.79,.22);g.add(dial);dial.add(disk(.24,.105,material(0xd4b36e)));const handle=brick(.10,.13,.10,0x426b7b);handle.position.set(0,.16,.07);dial.add(handle);const od=label(g,'0 min',.76,.81,.05,.79,.18);
 let minutes=0,last=-1;
 const r=rotor(a,dial,{step:Math.PI/15,limit:[0,maxTime*Math.PI/15],turn(t){minutes=t*15/Math.PI;for(const l of lines){const th=Math.PI/2-2*Math.PI*minutes/l.interval;l.car.position.set(l.x+Math.cos(th)*l.r,l.y+Math.sin(th)*l.r,.20);l.car.rotation.z=th-Math.PI/2;}const whole=Math.round(minutes);if(last!==whole){last=whole;od.render((c,w,h)=>{c.fillStyle='#284350';c.fillRect(0,0,w,h);c.fillStyle='#e8f6ee';c.font='bold '+h*.65+'px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(whole+' min',w/2,h/2);});}}});
 a.watch(()=>{if(!r.held&&Math.abs(minutes-target)<.02)a.finish();});return {r,chosen,target,lines};
}
