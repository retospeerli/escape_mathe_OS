// Level 0 only: the original five workbench locations, with tactile tasks.
// Shared engine and the regular mathematics stations are deliberately untouched.
import {T,V,box,material,table,screen,panel,text} from '../core/stations3d.js';
import {docks,visual,label,meshCylinder,staticBody} from '../core/spatial-station-tutorial-v080.js';
import {liquidStation} from './liquid-lab-tutorial-v083.js';
import {fresh,rand,shuffle,pick} from '../core/run-variation.js';

const brass=new T.MeshStandardMaterial({color:0xb89b60,roughness:.28,metalness:.72});
const steel=new T.MeshStandardMaterial({color:0x364950,roughness:.32,metalness:.65});
const wood=new T.MeshStandardMaterial({color:0xb58756,roughness:.68,metalness:.02});
function grain(){
 if(wood.map)return;
 const c=document.createElement('canvas');c.width=1024;c.height=256;const p=c.getContext('2d');
 p.fillStyle='#c49b6e';p.fillRect(0,0,c.width,c.height);
 for(let i=0;i<190;i++){
  p.strokeStyle=i%3===0?'rgba(98,55,29,.13)':'rgba(236,203,156,.18)';p.lineWidth=1+(i%4)*.35;p.beginPath();
  for(let x=0;x<=1024;x+=16){const y=i*256/190+Math.sin(x*.019+i*1.8)*(1+i%5)*.7; if(x===0)p.moveTo(x,y);else p.lineTo(x,y);}p.stroke();
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;wood.map=tex;wood.color.setHex(0xffffff);wood.needsUpdate=true;
}
export function workbench(e,x,z,angle,title,width){
 grain();
 const g=table(e,x,z,angle,title,width);
 g.userData.tutorialWorkbench=true;
 g.children[0].material=wood;
 for(const m of g.children.slice(1,6))if(m.isMesh)m.material=steel;
 // Below-counter apron, metal edge profiles and two thin rear display posts.
 // Decorative trim does not alter the original collision envelope.
 for(const side of [-1,1]){
  g.add(visual(box(width,.032,.023,brass,0,.777,side*.85)));
  g.add(visual(box(.024,.032,1.7,brass,side*width/2,.777,0)));
  g.add(visual(box(.064,2.18,.067,steel,side*(width/2-.13),1.86,-.78)));
  g.add(visual(box(.14,.045,.18,brass,side*(width/2-.13),.823,-.76)));
 }
 g.add(visual(box(width-.19,.13,.045,wood,0,.62,.825)));
 g.add(visual(box(width-.30,.024,.04,brass,0,.58,.85)));
 return g;
}
function task(ctx,g,id,sentence,sub=''){
 const e=ctx.engine;let solved=false;
 const board=screen(g,3.7,.45,0,2.94,-.56,(c,w,h)=>{
  text(c,sentence,w/2,h*.34,h*.18,'#f0ede2','center',w*.95);
  if(sub)text(c,sub,w/2,h*.69,h*.22,'#e7c88c','center',w*.94);
 });
 const led=new T.Mesh(new T.SphereGeometry(.055,20,16),new T.MeshStandardMaterial({color:0xd0a16a,emissive:0x704817,emissiveIntensity:.7}));
 led.position.set(1.99,2.56,-.46);g.add(visual(led));
 return {g,e,id,ctx,board,allowed:()=>!solved&&ctx.require?.(id)!==false,get solved(){return solved;},
  finish(){if(solved||ctx.completed?.has(id)||ctx.tutorial&&ctx.current?.()!==id)return false;if(ctx.done(id)===false)return false;solved=true;led.material.color.setHex(0x79f4b2);led.material.emissive.setHex(0x3bdb85);return true;},
  watch(fn){ctx.updates.push(dt=>{if(!solved&&(!ctx.tutorial||ctx.current?.()===id))fn(dt);});}};
}
function cylinder(r1,r2,h,mat,x,y,z){const m=new T.Mesh(new T.CylinderGeometry(r1,r2,h,48),mat);m.position.set(x,y,z);return m;}
function weight(){
 const g=new T.Group();
 g.add(cylinder(.118,.12,.16,brass,0,-.035,0),cylinder(.087,.102,.033,brass,0,.061,0),cylinder(.043,.042,.065,steel,0,.104,0));
 const rim=new T.Mesh(new T.TorusGeometry(.103,.008,10,36),steel);rim.rotation.x=Math.PI/2;rim.position.y=-.099;g.add(rim);return g;
}
function faceWeight(g,v){label(g,String(v),0,-.02,.124,.15,.105,'#89673c','#fff5d5');}
function chain(g,top,bottom){
 // Linked chain suggested by small metal rings on each suspension line.
 const d=bottom.clone().sub(top),len=d.length(),n=Math.ceil(len/.085);
 for(let i=0;i<n;i++){const p=top.clone().lerp(bottom,(i+.5)/n),m=new T.Mesh(new T.TorusGeometry(.023,.006,7,12),steel);m.position.copy(p);m.quaternion.setFromUnitVectors(V(0,1,0),d.clone().normalize());if(i%2)m.rotateY(Math.PI/2);g.add(visual(m));}
}
export function tableScale(ctx,g){
 const target=fresh(ctx,'tutorial-balance',()=>rand(5,9),7),a=task(ctx,g,'balance','Lege Gewichte rechts auf die Schale, bis der Zeiger auf 0 steht.','Gewicht links = '+target+' Einheiten');
 const {e}=a,cy=1.98,span=1.13,yPan=1.18,zc=.07;
 const base=staticBody(a,cylinder(.37,.43,.11,steel,0,.855,zc),cylinder(.28,.33,.08,brass,0,.95,zc),cylinder(.081,.14,.92,steel,0,1.43,zc),cylinder(.13,.085,.10,brass,0,1.87,zc));
 const beam=new T.Group();beam.position.set(0,cy,zc);g.add(beam);
 beam.add(visual(box(2*span+.18,.075,.12,brass)),visual(cylinder(.08,.08,.17,steel,-span,0,0)),visual(cylinder(.08,.08,.17,steel,span,0,0)));
 const gauge=new T.Group();gauge.position.set(0,1.77,.19);g.add(gauge);
 const disk=new T.Mesh(new T.CircleGeometry(.31,64),new T.MeshStandardMaterial({color:0xf4e5c5,roughness:.76}));gauge.add(visual(disk));
 const rim=new T.Mesh(new T.TorusGeometry(.31,.022,12,64),brass);gauge.add(visual(rim));
 const dial=panel(gauge,.53,.48,0,0,.009,(c,w,h)=>{
  c.fillStyle='#e9ddbf';c.fillRect(0,0,w,h);
  for(let i=-4;i<=4;i++){const th=i*.15; c.strokeStyle=i===0?'#155f49':'#695039';c.lineWidth=i===0?5:2;c.beginPath();c.moveTo(w/2+Math.sin(th)*w*.36,h*.55-Math.cos(th)*h*.39);c.lineTo(w/2+Math.sin(th)*w*.45,h*.55-Math.cos(th)*h*.49);c.stroke();}
  text(c,'0',w/2,h*.17,h*.16,'#204a3f');
 },'#e9ddbf');
 const needle=new T.Group();needle.position.set(0,0,.024);needle.add(visual(box(.021,.22,.011,new T.MeshStandardMaterial({color:0x9f3d35,metalness:.3,roughness:.3}),0,.10,0)));gauge.add(needle);
 const panes=[],suspensions=[];
 for(const x of [-span,span]){
  const pan=new T.Group();pan.position.set(x,yPan,zc);g.add(pan);
  pan.add(cylinder(.53,.49,.035,brass,0,-.02,0));
  // Shallow turned-metal dish, physical flat inner surface and decorative rim.
  const dish=new T.Mesh(new T.LatheGeometry([new T.Vector2(.01,-.017),new T.Vector2(.42,-.017),new T.Vector2(.53,.026),new T.Vector2(.58,.075),new T.Vector2(.56,.09),new T.Vector2(.49,.045),new T.Vector2(.42,.006),new T.Vector2(.01,.006)],64),brass);
  pan.add(visual(dish));e.register(pan,{solid:true});panes.push(pan);
  const suspension=new T.Group();g.add(suspension);
  for(const p of [V(-.47,0,-.14),V(.47,0,-.14),V(0,0,.43)])chain(suspension,V(0,cy-yPan,0),p);
  suspension.position.copy(pan.position);suspensions.push(suspension);
 }
 const fixed=weight();fixed.scale.setScalar(1.48);fixed.position.set(0,.18,0);panes[0].add(fixed);faceWeight(fixed,target);
 const vals=shuffle([1,2,2,3,4,5,6,1]),slots=Array.from({length:6},(_,i)=>({p:[span+(i%3-1)*.31,yPan+.128,zc+(Math.floor(i/3)-.5)*.31],w:.27,h:.27}));
 const pieces=vals.map((v,i)=>({value:v,home:[(i-3.5)*.43,.918,.69],w:.25,h:.265,depth:.24,mesh:weight(),caption:String(v),labelWidth:.16,labelHeight:.10,bg:'#89673c',ink:'#fff5d5',name:'Messinggewicht · '+v}));
 let angle=0,velocity=0,prior=0;
 const m=docks(a,{slots,pieces,showSlot:false,slotWidth:.28,slotHeight:.27,slotDepth:.24,validate:ps=>ps.reduce((sum,p)=>sum+(p?.value||0),0)===target&&angle===0&&velocity===0});
 // Keep weights in the free aisle while carrying them along the bench;
 // the selected bowl position is reached by the existing collision-checked snap path.
 for(const p of m.pieces)e.objects.get(p.obj).carryTarget=(obj,eng)=>{
  const q=g.worldToLocal(eng.ray.ray.at(Math.min(.85,eng.carryDistance),V()));
  q.z=Math.max(.94,q.z);return g.localToWorld(q);
 };
 ctx.updates.push(dt=>{
  if(a.solved)return;
  const total=m.placed.reduce((sum,p)=>sum+(p?.value||0),0),goal=Math.max(-.075,Math.min(.075,(target-total)*.018));
  const h=Math.min(dt,.04);velocity+=(goal-angle)*38*h;velocity*=Math.exp(-5.5*h);angle+=velocity*h;
  if(Math.abs(angle-goal)<.001&&Math.abs(velocity)<.004){angle=goal;velocity=0;}
  beam.rotation.z=angle;needle.rotation.z=-angle*5;
  const dy=Math.sin(angle)*span;
  panes[0].position.y=yPan-dy;panes[1].position.y=yPan+dy;
  suspensions.forEach((s,i)=>{s.position.y=panes[i].position.y;});
  slots.forEach((s,i)=>{s.p[1]=yPan+.128+dy;m.ghosts[i].position.y=s.p[1];if(m.placed[i])m.placed[i].obj.position.y+=dy-prior;});
  prior=dy;
 });
 return {...m,g,a,target,get angle(){return angle;}};
}
export function tableWater(ctx,g){
 const unit=fresh(ctx,'tutorial-water',()=>pick([200,300,400]),300),a=task(ctx,g,'water','Fülle den kleineren Zylinder am Hahn bis zur grünen Marke.','1 Ganzes = 1’200 ml');
 const spec={mode:'tutorial',whole:1200,capacities:[unit,2*unit],initial:[0,0],goals:[unit,null],colors:[0,2]};
 const r=liquidStation(a,{spec,table:true});return Object.assign(r,{g,a});
}
