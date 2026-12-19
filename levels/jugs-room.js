import {T,V,box,material,panel,screen,button,text,later,stationFinish} from '../core/stations3d.js';
import {fresh} from '../core/run-variation.js';
import {jugTasks} from '../core/task-variation.js';
const gcd=(a,b)=>b?gcd(b,a%b):a;
export const jugRounds=[{D:12,A:4,B:7,target:3},{D:8,A:3,B:5,target:4},{D:12,A:5,B:8,target:2}];
export const fmt=(n,d)=>{const g=gcd(n,d)||1,a=n/g,b=d/g;return b===1?''+a:a+'/'+b;};
export function jugStep(a,b,A,B,action){switch(action){case 'fillA':return[A,b];case 'fillB':return[a,B];case 'emptyA':return[0,b];case 'emptyB':return[a,0];case 'AB':{let p=Math.min(a,B-b);return[a-p,b+p];}case 'BA':{let p=Math.min(b,A-a);return[a+p,b-p];}default:return[a,b];}}
export function jugTransfer(values,caps,kind,src,dst){
 const result=values.slice();
 if(kind==='fill'&&src<2)result[src]=caps[src];
 else if(kind==='empty')result[src]=0;
 else if(kind==='pour'&&src<2&&src!==dst&&dst>=0&&dst<caps.length){const n=Math.min(result[src],caps[dst]-result[dst]);result[src]-=n;result[dst]+=n;}
 return result;
}
export function buildJugs(ctx,g){
 const rounds=fresh(ctx,'f5',jugTasks,jugRounds);
 const e=ctx.engine,board=screen(g,3.65,.94,0,2.45,-.62),radius=.255;
 const title=g.children.find(n=>n.isMesh&&n.userData.noCollider&&Math.abs(n.position.y-2.55)<.01);if(title)title.position.y=3.08;
 let round=0,values=[0,0,0],visual=[0,0,0],busy=false,streamTime=0,flow=null,vessels=[],fillDwell=0,lastFill=-1;
 const steel=material(0x9fb9bb),dark=material(0x425961),waterMat=new T.MeshStandardMaterial({color:0x1689c4,transparent:true,opacity:.78,roughness:.2,depthWrite:false});
 const glass=new T.MeshPhysicalMaterial({color:0xa5d0d8,transparent:true,opacity:.20,roughness:.20,metalness:.02,depthWrite:false,side:T.DoubleSide});
 const faucet=new T.Group();g.add(faucet);
 const tap=V(-1.38,1.82,-.38),drain=V(0,.815,-.42);
 faucet.add(box(.09,1.06,.09,steel,-1.70,1.33,-.58),box(.40,.09,.09,steel,-1.52,1.86,-.58),box(.09,.09,.28,steel,-1.38,1.86,-.48),box(.09,.16,.09,steel,-1.38,1.83,-.38));
 // Reale, sichtbare Ablauffläche auf der Werkbank ohne Hindernis im Gefäss.
 const sink=new T.Mesh(new T.CylinderGeometry(.43,.43,.014,48),dark);sink.position.copy(drain);sink.userData.noCollider=true;g.add(sink);
 const ring=new T.Mesh(new T.TorusGeometry(.36,.022,8,48),steel);ring.rotation.x=-Math.PI/2;ring.position.copy(drain).add(V(0,.012,0));ring.userData.noCollider=true;g.add(ring);
 for(let i=0;i<8;i++){const hole=new T.Mesh(new T.CircleGeometry(.017,12),material(0x15252d));hole.rotation.x=-Math.PI/2;hole.position.set(drain.x+.14*Math.cos(i*Math.PI/4),drain.y+.014,drain.z+.14*Math.sin(i*Math.PI/4));hole.userData.noCollider=true;g.add(hole);}
 panel(g,.80,.19,-1.38,1.99,-.68,(c,w,h)=>text(c,'WASSERHAHN',w/2,h/2,h*.52));
 panel(g,.68,.19,0,1.12,-.72,(c,w,h)=>text(c,'AUSGUSS',w/2,h/2,h*.55));
 const stream=new T.Mesh(new T.CylinderGeometry(.028,.042,1,12),waterMat.clone());stream.visible=false;stream.userData.noCollider=true;e.add(stream,{solid:false});
 const roundDef=()=>rounds[round],caps=()=>{const r=roundDef();return [r.A,r.B,r.D];};
 function draw(msg=''){
  const r=roundDef();board.render((c,w,h)=>{text(c,'Miss exakt '+fmt(r.target,r.D)+' l ab',w/2,h*.18,h*.20,'white','center',w*.96);
   text(c,'Gefäss am Hahn abstellen · zum Giessen kippen (R/F, T/G)',w/2,h*.47,h*.105,'#bedee1','center',w*.96);
   text(c,'Über den Ausguss entleeren · am Schluss Prüfgefäss prüfen',w/2,h*.64,h*.103,'#bedee1','center',w*.96);
   text(c,msg||'Runde '+(round+1)+' / '+rounds.length,w/2,h*.85,h*.105,msg?'#f2c987':'#abd6df');});
 }
 function removeVessels(){for(const v of vessels){e.objects.delete(v.root);e.solids.delete(v.root);e.falling.delete(v.root);v.root.removeFromParent();v.root.traverse(o=>{o.geometry?.dispose();if(o.material&&o.material!==glass&&o.material!==steel&&o.material!==dark&&o.material!==waterMat){o.material.map?.dispose();o.material.dispose();}});}vessels=[];}
 function makeVessels(){
  removeVessels();const r=roundDef(),pos=[[-1.11,.49],[0,.49],[1.13,.49]];
  caps().forEach((capacity,i)=>{
   const height=.11+.66*capacity/r.D,root=new T.Group();root.name=i===2?'Prüfgefäss':'Eimer '+(i===0?'A':'B');root.userData.jug=i;
   const shell=new T.Mesh(new T.CylinderGeometry(radius,radius,height,40,1,true),glass);shell.position.y=height/2;root.add(shell);
   const bottom=new T.Mesh(new T.CylinderGeometry(radius,radius,.042,40),dark);bottom.position.y=.021;root.add(bottom);
   const rim=new T.Mesh(new T.TorusGeometry(radius,.014,8,40),steel);rim.rotation.x=Math.PI/2;rim.position.y=height;root.add(rim);
   const fluid=new T.Mesh(new T.CylinderGeometry(radius-.024,radius-.024,1,40),waterMat.clone());fluid.userData.noCollider=true;fluid.scale.y=.0001;fluid.position.y=.043;fluid.visible=false;root.add(fluid);
   // Nur das Füllmass bis zum Rand, keine Skala und kein momentaner Wert.
   const lab=panel(root,.50,.15,0,Math.max(.14,height*.47),radius+.011,(c,w,h)=>text(c,(i===2?'Prüfgefäss · ':'')+fmt(capacity,r.D)+' l',w/2,h/2,h*.55,'#e8f5f4','center',w*.92),'#25424b');
   lab.mesh.userData.ignoreRay=true;root.position.set(pos[i][0],.803,pos[i][1]);g.add(root);g.updateMatrixWorld(true);e.levelRoot.attach(root);
   e.register(root,{draggable:true,solid:true,rotatable:true,rotateOnlyHeld:true,rotationStep:90,hoverHint:i===2?'Prüfgefäss aufnehmen · zum Entleeren über den Ausguss kippen':'Eimer aufnehmen · mit R/F oder T/G kippen',
    onGrab:()=>!busy&&!flow,carryTarget:(obj,engine)=>engine.ray.ray.at(engine.carryDistance,V()),
    onHeldPlace:()=>{if(busy||flow)return false;return undefined;}});
   vessels.push({root,height,fluid,i});
  });draw();
 }
 function local(v){return g.worldToLocal(v.clone());}
 function opening(v){return v.root.localToWorld(V(0,v.height,0));}
 function up(v){return V(0,1,0).applyQuaternion(v.root.getWorldQuaternion(new T.Quaternion()));}
 function lip(v){const u=up(v),low=V(0,-1,0).addScaledVector(u,u.y);return opening(v).add(low.lengthSq()>.001?low.normalize().multiplyScalar(radius):V());}
 function drawStream(a,b){const d=b.clone().sub(a);stream.position.copy(a.clone().add(b).multiplyScalar(.5));stream.scale.y=Math.max(.001,d.length());stream.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());stream.visible=true;}
 function action(kind,src,dst=-1){
  if(flow||busy)return false;const next=jugTransfer(values,caps(),kind,src,dst);if(next.every((n,i)=>n===values[i]))return false;
  flow={kind,src,dst,from:values.slice(),to:next,time:0,duration:.52+Math.max(...next.map((n,i)=>Math.abs(n-values[i])))/roundDef().D*.45};
  e.audio.tone?.(235,125,.48,.035,'triangle');return true;
 }
 function check(){
  if(flow||busy||!values[2])return;
  if(values[2]!==roundDef().target){e.audio.play('error');draw('Noch nicht genau. Entleere das Prüfgefäss und versuche es erneut.');return;}
  busy=true;if(round===rounds.length-1){stationFinish(ctx,'f5',board);return;}e.audio.play('confirm');draw('✓ Genau richtig!');
  later(ctx,()=>{round++;values=[0,0,0];visual=[0,0,0];busy=false;fillDwell=0;lastFill=-1;makeVessels();},1000);
 }
 button(e,g,1.25,1.55,-.52,1.02,.28,'Prüfen',check,{hint:'Erst die abgemessene Gesamtmenge im Prüfgefäss prüfen'});
 function update(dt){
  if(!busy&&!flow){
   let fill=-1;
   for(const v of vessels.slice(0,2)){
    const p=local(v.root.getWorldPosition(V())),o=local(opening(v));
    if(up(v).y>.99&&Math.hypot(o.x-tap.x,o.z-tap.z)<.19&&o.y<tap.y-.10&&Math.abs(p.y-.8)<.10&&values[v.i]<caps()[v.i]&&e.held!==v.root)fill=v.i;
   }
   if(fill>=0){fillDwell=fill===lastFill?fillDwell+dt:0;lastFill=fill;if(fillDwell>.30){action('fill',fill);fillDwell=0;}}
   else{fillDwell=0;lastFill=-1;}
   const source=vessels.find(v=>e.held===v.root);
   if(!flow&&source&&values[source.i]>0&&!e.isRotating(source.root)&&up(source).y<.45){
    const p=local(lip(source));
    if(Math.hypot(p.x-drain.x,p.z-drain.z)<.44&&p.y>drain.y+.06&&p.y<drain.y+1.40)action('empty',source.i);
    else if(source.i<2)for(const target of vessels){
     if(target===source||up(target).y<.97)continue;const o=local(opening(target));
     if(Math.hypot(p.x-o.x,p.z-o.z)<radius+.10&&p.y>=o.y-.015&&p.y<o.y+.60&&action('pour',source.i,target.i))break;
    }
   }
  }
  if(flow){
   const f=flow;f.time+=dt;const t=Math.min(1,f.time/f.duration);visual=f.from.map((n,i)=>n+(f.to[i]-n)*t);
   const source=vessels[f.src],a=f.kind==='fill'?g.localToWorld(tap.clone().add(V(0,-.05,0))):lip(source),b=f.kind==='fill'?opening(source):f.kind==='empty'?g.localToWorld(drain.clone()):opening(vessels[f.dst]);
   drawStream(a,b);if(t===1){values=f.to;visual=values.slice();flow=null;stream.visible=false;}
  }
  vessels.forEach((v,i)=>{const h=(v.height-.046)*visual[i]/caps()[i];v.fluid.visible=h>.001;v.fluid.scale.y=Math.max(.001,h);v.fluid.position.y=.043+h/2;});
 }
 ctx.updates.push(update);makeVessels();
 return {get vessels(){return vessels;},get values(){return values.slice();},get flow(){return flow;},get round(){return round;},get caps(){return caps();},tap,drain,action,check,update,opening,lip};
}
