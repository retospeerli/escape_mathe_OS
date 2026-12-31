import * as T from '../vendor/three.module.min.js';
import {BridgeExamState,EXAM_NAMES,TANKS,COOLANT} from './bridge-exam-state.js';
import {drawMathText,frac,row} from '../core/fraction-typography.js';
import {configureRenderer,makeEnvironment,pbr,singlePassGlass,triplanarRock} from '../core/visual-quality.js';
import {LabAudio} from '../core/lab-engine.js';

const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const coords=[22,12,2,-8,-18],gateZ=[17,7,-3,-13,-27];
const $=id=>document.getElementById(id);
const lock=o=>{o.updateMatrix();o.matrixAutoUpdate=false;return o;};
const glow=(c,intensity=1)=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:intensity,roughness:.55,metalness:.15});
const temp=new T.Object3D();
function one(parent,geo,mat,x,y,z,rx=0,ry=0,rz=0,moving=false,shadow=false){
 const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=shadow;m.receiveShadow=shadow;if(!moving)lock(m);parent.add(m);return m;
}
const cube=new T.BoxGeometry(1,1,1);
// Equivalent to BufferGeometryUtils.mergeGeometries for the three attributes
// used here. The installed offline Three.js vendor has no addons directory.
function mergeGeometries(geometries){
 const non=geometries.map(g=>g.index?g.toNonIndexed():g);const result=new T.BufferGeometry();
 for(const attribute of ['position','normal','uv']){
  const arrays=non.map(g=>g.attributes[attribute]);if(arrays.some(a=>!a))continue;
  const data=new Float32Array(arrays.reduce((sum,a)=>sum+a.array.length,0));let at=0;
  for(const a of arrays){data.set(a.array,at);at+=a.array.length;}result.setAttribute(attribute,new T.BufferAttribute(data,arrays[0].itemSize));
 }
 for(let i=0;i<non.length;i++)if(non[i]!==geometries[i])non[i].dispose();result.computeBoundingSphere();return result;
}
const valveGeometry=(()=>{
 const geo=[new T.TorusGeometry(.17,.037,8,24),new T.BoxGeometry(.30,.035,.055),new T.BoxGeometry(.035,.30,.055),new T.CylinderGeometry(.067,.067,.1,20).rotateX(Math.PI/2)];
 const result=mergeGeometries(geo);geo.forEach(g=>g.dispose());return result;
})();

function box(parent,mat,x,y,z,w,h,d,moving=false,shadow=false){
 const m=one(parent,new T.BoxGeometry(w,h,d),mat,x,y,z,0,0,0,moving,shadow);return m;
}
// Shared unit geometry, one draw call per repeated set. Only moving sets update matrices.
function instance(parent,geo,mat,items,shadow=false){
 const m=new T.InstancedMesh(geo,mat,items.length);for(let i=0;i<items.length;i++){const [x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0]=items[i];temp.position.set(x,y,z);temp.scale.set(sx,sy,sz);temp.rotation.set(rx,ry,rz);temp.updateMatrix();m.setMatrixAt(i,temp.matrix);}
 m.instanceMatrix.needsUpdate=true;m.castShadow=shadow;m.receiveShadow=shadow;lock(m);parent.add(m);return m;
}
function display(parent,x,y,z,w,h,draw){
 const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=Math.round(1536*h/w);const c=canvas.getContext('2d'),tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const m=one(parent,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,toneMapped:false}),x,y,z);
 function render(fn=draw){
  const W=canvas.width,H=canvas.height;const bg=c.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#102d40');bg.addColorStop(1,'#06131f');c.fillStyle=bg;c.fillRect(0,0,W,H);
  c.strokeStyle='#4a7789';c.lineWidth=5;c.strokeRect(10,10,W-20,H-20);fn(c,W,H);tex.needsUpdate=true;
 }
 render();return {mesh:m,render,canvas};
}
function ink(c,text,x,y,size=48,color='#e9f7fa',maxWidth=1400,align='center',height=size*2.25){
 c.font='600 '+size+'px system-ui, sans-serif';c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';drawMathText(c,text,x,y,{size,align,maxWidth,maxHeight:height});
}
function heading(c,w,y,label){ink(c,label,44,y,47,'#8ef1de',w-80,'left');}
function sign(parent,steel,label,rows,x=0,y=2.55,z=.1,w=3.95,h=1.36){
 box(parent,steel,x,y,z-.07,w+.13,h+.13,.17);
 return display(parent,x,y,z+.023,w,h,(c,W,H)=>{
  heading(c,W,52,label);c.strokeStyle='#285b6b';c.lineWidth=3;c.beginPath();c.moveTo(40,94);c.lineTo(W-40,94);c.stroke();
  const used=H-105,dy=used/rows.length;rows.forEach((r,i)=>ink(c,r,W/2,105+(i+.5)*dy,Math.min(61,dy*.63),'#e8f6fa',W-80,'center',dy*.9));
 });
}
function cylinder(parent,mat,r,h,x,y,z,rx=0,moving=false){return one(parent,new T.CylinderGeometry(r,r,h,24,1,false),mat,x,y,z,rx,0,0,moving);}
function wheel(parent,mat,x,y,z,action){
 const g=new T.Group();g.position.set(x,y,z);parent.add(g);
 const body=one(g,valveGeometry,mat,0,0,0);
 const hit=one(g,new T.CircleGeometry(.205,20),new T.MeshBasicMaterial({visible:false,side:T.DoubleSide}),0,0,.065);
 hit.userData.action=action;body.userData.action=action;return {g,hit,body};
}
function pointerTarget(parent,mat,x,y,z,w,h,d,action){const m=box(parent,mat,x,y,z,w,h,d);m.userData.action=action;return m;}
function keypad(parent,steel,buttonMat,x,y,z,act){
 // One 3D keypad with real raised keys and printed face, rather than HUD input.
 const cols=3,dx=.35,dy=.27,w=1.18,h=1.22,items=[];
 box(parent,steel,x,y,z-.095,w,h,.18);
 for(let i=0;i<12;i++)items.push([x+(i%cols-1)*dx,y+(.5-(Math.floor(i/cols)-1)*dy)-.22,z,.29,.215,.075]);
 const keys=instance(parent,cube,buttonMat,items);keys.userData.action=hit=>{const ids=[1,2,3,4,5,6,7,8,9,'clear',0,'clear'];const v=ids[hit.instanceId];act(v==='clear'?'clear':'digit',v);};
 const canvas=document.createElement('canvas');canvas.width=600;canvas.height=620;const c=canvas.getContext('2d');c.clearRect(0,0,600,620);const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 const txt=['1','2','3','4','5','6','7','8','9','CLR','0','CLR'];for(let i=0;i<12;i++){
  const xx=(items[i][0]-x+w/2)/w*600,yy=(h/2-(items[i][1]-y))/h*620;ink(c,txt[i],xx,yy,txt[i]==='CLR'?35:58,'#e2f8ff',110);
 }
 const label=one(parent,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false}),x,y,z+.041);label.raycast=()=>{};return keys;
}
export class BridgeMission{
 constructor(container,{onDone=()=>{},onComplete=()=>{},onWin=()=>{},onFeedback=()=>{}}={}){
  this.container=container;this.onDone=onDone;this.onComplete=onComplete;this.onWin=onWin;this.feedback=onFeedback;this.state=new BridgeExamState();this.audio=new LabAudio();this.keys=new Set();this.stations=[];this.gates=[];this.targets=[];this.obstacles=[];this.dialogOpen=false;this.disposed=false;this.running=false;this.won=false;this.frameNo=0;
  this.scene=new T.Scene();this.scene.background=new T.Color(0x090e1b);this.camera=new T.PerspectiveCamera(64,1,.06,230);this.camera.position.set(0,1.72,31);this.camera.rotation.order='YXZ';this.yaw=0;this.pitch=-.03;
  this.ray=new T.Raycaster();this.ray.far=4.5;this.ndc=new T.Vector2();this.hits=[];this.lastTime=0;this.shadowOrigin=new T.Vector3(0,0,999);this.panelDummy=new T.Object3D();this.boundVec=new T.Vector3();
  this.renderer=new T.WebGLRenderer({antialias:true,alpha:false});configureRenderer(this.renderer,true);this.renderer.shadowMap.autoUpdate=false;
  this.canvas=this.renderer.domElement;this.canvas.tabIndex=0;Object.assign(this.canvas.style,{position:'absolute',inset:'0',zIndex:'1'});container.appendChild(this.canvas);
  this.env=makeEnvironment(this.renderer,true);if(this.env)this.scene.environment=this.env.texture;
  this.steel=pbr(0x8095a1,'metal');this.dark=pbr(0x394958,'metal');this.deck=pbr(0x6c7886,'deck',1024);this.rock=triplanarRock(pbr(0x837d78,'rock',1024));
  this.amber=glow(0xffa740,.75);this.cyan=glow(0x48dded,1.4);this.off=glow(0x592a19,.15);this.white=glow(0xd0e9f1,.45);this.keyMat=pbr(0x344e65,'metal');this.glass=singlePassGlass();
  this.createLandscape();this.createBridge();this.createStations();
  this.resize();this.bind();
 }
 createLandscape(){
  this.scene.add(new T.HemisphereLight(0xa7c9ff,0x625348,1.65));
  this.sun=new T.DirectionalLight(0xffefd1,3.4);this.sun.castShadow=true;this.sun.shadow.mapSize.set(2048,2048);const cam=this.sun.shadow.camera;cam.left=-17;cam.right=17;cam.top=17;cam.bottom=-17;cam.near=1;cam.far=110;this.sun.shadow.normalBias=.035;this.sun.shadow.bias=-.00015;this.scene.add(this.sun,this.sun.target);this.updateSun(true);
  const terrain=new T.PlaneGeometry(190,200,112,112);terrain.rotateX(-Math.PI/2);const p=terrain.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),r=Math.abs(x),edge=clamp((r-8)/21,0,1),ridge=Math.sin(z*.14+x*.09)*2.8+Math.sin(x*.37-z*.21)*1.6+Math.sin(z*.66+x*.4)*.57;
   // Deep ravine, two raised landing banks, a broken ridgeline.
   const bank=clamp((Math.abs(z)-36)/12,0,1);p.setY(i,-19+Math.max(edge*21,bank*18.2)+ridge*(.35+edge));
  }terrain.computeVertexNormals();one(this.scene,terrain,this.rock,0,0,0,0,0,0,false,true);
  const boulders=[];for(let i=0;i<150;i++){const s=Math.sin(i*27.813)*43758.54,u=s-Math.floor(s),v=Math.sin(i*78.12)*27653.19,f=v-Math.floor(v);const x=(i%2?1:-1)*(21+u*57),z=(f-.5)*156,y=1.6+Math.sin(z*.14+x*.09)*2.8;const r=.8+u*3;boulders.push([x,y,z,r,r*(.6+f),r,0,i*.9,0]);}
  instance(this.scene,new T.DodecahedronGeometry(1,0),this.rock,boulders,false);
  const stars=new Float32Array(450*3);for(let i=0;i<450;i++){const a=i*2.399963,b=(i+.5)/450;stars[i*3]=Math.sin(a)*Math.sqrt(1-b*b)*185;stars[i*3+1]=b*185;stars[i*3+2]=Math.cos(a)*Math.sqrt(1-b*b)*185;}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(stars,3));const pts=new T.Points(geo,new T.PointsMaterial({color:0xbdd7ee,size:.22,sizeAttenuation:true,depthWrite:false}));lock(pts);this.scene.add(pts);
  one(this.scene,new T.SphereGeometry(3.1,28,16),new T.MeshBasicMaterial({color:0xfff3c4,toneMapped:false}),-70,78,-88);
  const planet=one(this.scene,new T.SphereGeometry(12,40,24),pbr(0x797e9e,'rock'),45,44,-116);planet.castShadow=false;
 }
 updateSun(force=false){
  const step=34/2048,z=Math.round(this.camera.position.z/step)*step;if(!force&&Math.abs(z-this.shadowOrigin.z)<.3)return;
  this.shadowOrigin.z=z;this.sun.target.position.set(0,0,z);this.sun.position.set(-21,32,z-23);this.sun.target.updateMatrixWorld();this.renderer.shadowMap.needsUpdate=true;
 }
 createBridge(){
  const platform=[],rails=[],posts=[],trim=[],pillars=[],struts=[],bolts=[],lights=[];
  for(let j=0;j<13;j++){const z=32-j*5;platform.push([0,-.18,z,8.4,.36,4.96]);trim.push([0,-.54,z,8.7,.36,.41]);for(const side of [-1,1]){rails.push([side*4.08,1.03,z,.115,.115,5]);rails.push([side*4.08,.32,z,.085,.085,5]);posts.push([side*4.08,.57,z+2.25,.17,1.13,.18]);bolts.push([side*3.93,.08,z+2.25,.11,.08,.11]);lights.push([side*4.02,1.11,z+2.1,.11,.065,.30]);}}
  for(const z of [26,6,-14,-29]){pillars.push([0,-8.8,z,2.3,17.2,2.4]);for(const side of [-1,1])struts.push([side*2.4,-3.4,z,.25,7.0,.3,0,0,side*-.68]);}
  instance(this.scene,cube,this.deck,platform,true);instance(this.scene,cube,this.dark,trim,true);instance(this.scene,cube,this.steel,rails);instance(this.scene,cube,this.dark,posts);instance(this.scene,cube,this.steel,bolts);instance(this.scene,cube,this.amber,lights);
  instance(this.scene,cube,this.dark,pillars,true);instance(this.scene,cube,this.steel,struts,true);
  // Large airlocks at both ends; no lights beyond the two scene lights.
  this.airlocks=[];for(const [z,title] of [[34,'LUFTSCHLEUSE A · START'],[-27,'LUFTSCHLEUSE B · ZIEL']]){
   const airlock=new T.Group();this.scene.add(airlock);this.airlocks.push({root:airlock,z});const frame=[];for(const side of [-1,1]){frame.push([side*3.9,2.05,z,.92,4.2,1.1],[side*3.1,3.47,z,.35,1.15,1.15,0,0,side*-.55]);}
   frame.push([0,4.14,z,8.6,.72,1.1]);instance(airlock,cube,this.steel,frame,true);
   box(airlock,this.dark,0,4.62,z,6.3,.28,1.18);
   const s=display(airlock,0,4.13,z+.57,4.8,.49,(c,W,H)=>ink(c,title,W/2,H/2,H*.55,'#b7f2ee',W-50));if(z===34)s.mesh.rotation.y=Math.PI,s.mesh.matrixAutoUpdate=true,s.mesh.position.z=z-.57,lock(s.mesh);
  }
  // All sections retain a solid walking surface; each solved station opens its
  // interlock and energises the next section (a safe bridge rather than a fall trap).
  for(let i=0;i<5;i++){
   const z=gateZ[i],g=new T.Group();g.position.z=z;this.scene.add(g);
   const mat=glow(0xffa040,.6);const beam=box(g,this.dark,0,2.06,0,7.92,.24,.27,true,true);
   const hazard=instance(g,cube,this.amber,Array.from({length:15},(_,j)=>[-3.5+j*.5,2.06,.147,.25,.13,.025,0,0,-.31]));g.remove(hazard);beam.add(hazard);hazard.position.y=-2.06;hazard.updateMatrix();
   if(i!==4){
    const bars=Array.from({length:9},(_,j)=>[-3.55+j*.89,-.99,0,.115,1.98,.13]);
    bars.push([0,-1.92,0,7.92,.11,.20]);instance(beam,cube,this.steel,bars);
   }
   const posts=instance(g,cube,this.steel,[[-3.88,1.83,0,.28,3.65,.35],[3.88,1.83,0,.28,3.65,.35],[0,3.72,0,8.0,.19,.30]]);
   const strip=instance(g,cube,mat,[[-3.65,.015,2,.12,.035,8.7],[3.65,.015,2,.12,.035,8.7]]);
   // The final station controls full-height sliding airlock leaves and bolts.
   let doors=null;
   if(i===4){doors=[box(g,this.steel,-1.88,1.85,0,3.75,3.7,.48,true,true),box(g,this.steel,1.88,1.85,0,3.75,3.7,.48,true,true)];}
   const bolts=i===4?[box(g,this.amber,-.48,1.63,.28,1.0,.22,.23,true),box(g,this.amber,.48,2.09,.28,1.0,.22,.23,true)]:[];
   this.gates.push({g,beam,mat,strip,doors,bolts,progress:0,z});
  }
 }
 makeStation(i,w=3.75){
  const root=new T.Group();root.position.set(-1.8,0,coords[i]);this.scene.add(root);
  // Work stand, flank braces and recessed panel backing; open corridor stays on right.
  const frame=instance(root,cube,this.dark,[[-w/2+.14,.48,0,.20,.96,.96],[w/2-.14,.48,0,.20,.96,.96],[0,.22,0,w,.18,.92],[0,.94,0,w,.16,1.23],[0,1.81,-.55,w,.14,.18]]);
  box(root,this.steel,0,1.02,0,w+.10,.12,1.30,false,true);
  instance(root,cube,this.steel,[[-w/2+.20,.57,-.35,.12,.95,.12,0,0,.22],[w/2-.20,.57,-.35,.12,.95,.12,0,0,-.22]]);
  this.obstacles.push({x1:-1.8-w/2-.15,x2:-1.8+w/2+.15,z1:coords[i]-.73,z2:coords[i]+.72});
  const station={root,index:i,targets:[],refresh:()=>{},update:()=>{}};this.stations.push(station);return station;
 }
 createStations(){
  this.stationPressure();this.stationCoolant();this.stationSolar();this.stationBalance();this.stationOverride();
  for(const s of this.stations){lock(s.root);s.root.traverse(o=>{if(o.userData.action)s.targets.push(o);});}
 }
 stationPressure(){
  const s=this.makeStation(0),g=s.root;
  sign(g,this.steel,'01  ·  SAUERSTOFF', ['Soll-Druck: 5/6 bar.','Wähle genau zwei Tanks zur Einspeisung.'],0,3.25,-.3,3.75,1.05);
  const valves=[],fluids=[],valveMat=pbr(0x447d8a,'metal'),liquid=[glow(0x41bfe3,.95),glow(0x65dec2,.95),glow(0x9c90ff,.95),glow(0xe9bb57,.95)];
  const bases=[],caps=[],pipes=[],shells=[],ticks=[];
  TANKS.forEach(([n,d],i)=>{
   const x=-1.35+i*.78,h=1.02;const b=1.11;
   bases.push([x,b+.04,0,.54,.10,.54]);caps.push([x,b+h,0,.54,.09,.54]);pipes.push([x,b+h+.07,0,.07,.22,.07]);
   shells.push([x,b+h/2,0,1,h,1]);for(let j=1;j<=4;j++)ticks.push([x-.15,b+.045+j*h*.225,.186,.065,.012,.015]);
   const f=one(g,new T.CylinderGeometry(.207,.207,1,24),liquid[i],x,b+.04+h*(n/d)/2,0,0,0,0,true);f.scale.y=h*n/d;fluids.push({f,h,part:n/d,base:b+.04});
   display(g,x,2.40,.28,.61,.39,(c,W,H)=>ink(c,n+'/'+d,W/2,H/2,H*.58,'#f5faff',W-24,'center',H*.88));
   valves.push(wheel(g,valveMat,x,1.36,.64,()=>this.act(0,'tank',i)).g);
  });
  instance(g,cube,this.steel,bases.concat(caps));instance(g,cube,this.dark,pipes);instance(g,cube,this.white,ticks);
  // Receiver column gives a smooth visible response to the selected total.
  const rx=1.73;shells.push([rx,1.62,0,.17/.235,.91,.17/.235]);instance(g,new T.CylinderGeometry(.235,.235,1,28,1,true),this.glass,shells);
  const receiver=one(g,new T.CylinderGeometry(.144,.144,1,24),this.cyan,rx,1.16,0,0,0,0,true);receiver.scale.y=.001;
  const status=display(g,0,1.08,.78,1.25,.20,()=>{});
  s.refresh=()=>status.render((c,W,H)=>ink(c,this.state.solved.has(0)?'DRUCK OK':'TANKS: '+this.state.tanks.length+' von 2',W/2,H/2,H*.58,this.state.solved.has(0)?'#83f6bb':'#a9d4df'));
  s.update=dt=>{let total=0;for(let i=0;i<4;i++){const selected=this.state.tanks.includes(i),target=selected?Math.PI/2:0;valves[i].rotation.z+=(target-valves[i].rotation.z)*Math.min(1,dt*7);const data=fluids[i],height=selected?.035:data.h*data.part;data.f.scale.y+=(height-data.f.scale.y)*Math.min(1,dt*4);data.f.position.y=data.base+data.f.scale.y/2;if(selected)total+=data.part;}const height=Math.max(.001,.85*total);receiver.scale.y+=(height-receiver.scale.y)*Math.min(1,dt*4);receiver.position.y=1.17+receiver.scale.y/2;};s.refresh();
 }
 stationCoolant(){
  const s=this.makeStation(1),g=s.root;
  sign(g,this.steel,'02  ·  KÜHLMITTEL',['Öffne die Kühlventile in aufsteigender Reihenfolge:','von der kältesten zur wärmsten Leitung.','Lies die Prozentangabe als Dezimalzahl in °C.'],0,3.27,-.3,3.95,1.24);
  const pipes=[],handles=[],tubeTransforms=[],mat=pbr(0x5c778b,'metal');
  for(let i=0;i<5;i++){
   const x=-1.46+i*.73;pipes.push([x,1.49,-.1,.14,.83,.14],[x,1.89,.14,.14,.14,.60]);
   tubeTransforms.push([x,1.54,.26,1,1,1]);display(g,x,2.34,.22,.68,.47,(c,W,H)=>{ink(c,'ABCDE'[i],W/2,H*.20,H*.21,'#9aeffc');ink(c,COOLANT[i],W/2,H*.65,H*.32,'#effbff',W*.92,'center',H*.62);});
   handles.push(wheel(g,mat,x,1.39,.67,()=>this.act(1,'coolant',i)).g);
  }
  instance(g,cube,this.steel,pipes);const tubes=instance(g,new T.CylinderGeometry(.13,.13,.78,24),glow(0x8bc5d5,.25),tubeTransforms),activeColor=new T.Color(0x77f7ef),inactiveColor=new T.Color(0x244a69);
  const status=display(g,0,1.08,.77,2.2,.20,()=>{});
  s.refresh=()=>{for(let i=0;i<5;i++)tubes.setColorAt(i,this.state.coolant.includes(i)?activeColor:inactiveColor);tubes.instanceColor.needsUpdate=true;status.render((c,W,H)=>ink(c,this.state.solved.has(1)?'KÜHLKREIS AKTIV':this.state.coolant.length?this.state.coolant.map(i=>'ABCDE'[i]).join('  →  '):'REIHENFOLGE WÄHLEN',W/2,H/2,H*.56,'#a9f5eb',W-60));};
  s.update=dt=>{for(let i=0;i<5;i++){const active=this.state.coolant.includes(i);handles[i].rotation.z+=( (active?Math.PI/2:0)-handles[i].rotation.z)*Math.min(1,dt*8);}};s.refresh();
 }
 stationSolar(){
  const s=this.makeStation(2),g=s.root;
  sign(g,this.steel,'03  ·  SOLAR-ARRAY',['Von 24 Modulen sind 3/8 beschädigt.','Von den intakten sind 2/5 im Energiesparmodus.','Wie viele liefern volle Leistung? Gib zwei Ziffern ein.'],0,3.10,-.35,4.0,1.55);
  const status=display(g,-.79,1.75,.63,1.42,.7,()=>{});keypad(g,this.steel,this.keyMat,.76,1.75,.62,(action,v)=>this.act(2,action,v));
  // 24 individual modules in a single instanced mesh; colour and rotation
  // denote the 9 damaged, 6 in standby and 9 active modules.
  const array=new T.Group();this.solarArray=array;array.position.set(9.8,-.3,coords[2]);this.scene.add(array);
  const panelMat=pbr(0x8ca5de,'metal');panelMat.metalness=.5;
  const panels=new T.InstancedMesh(new T.BoxGeometry(1.03,.09,1.52),panelMat,24),supports=[],wires=[];
  for(let i=0;i<24;i++){const x=(i%6-2.5)*1.2,z=(Math.floor(i/6)-1.5)*1.85;
   supports.push([x,-.1,z,.13,1.5,.13]);panels.setColorAt(i,new T.Color(i<9?0x49505c:i<15?0x326d83:0x4d7cca));
  }
  panels.instanceMatrix.setUsage(T.DynamicDrawUsage);array.add(panels);instance(array,cube,this.steel,supports.concat([[-4.75,-1.15,-2,3.15,.32,.35],[-4.75,-1.15,2,3.15,.32,.35],[-1.5,-3.15,0,.36,4.2,.36],[2.8,-3.15,0,.36,4.2,.36]]));box(array,this.dark,0,-.92,0,7.8,.33,7.6,false,true);
  const solarTex=document.createElement('canvas');solarTex.width=256;solarTex.height=384;const q=solarTex.getContext('2d');q.fillStyle='#d4e4ff';q.fillRect(0,0,256,384);q.fillStyle='#344f87';for(let x=0;x<6;x++)for(let y=0;y<9;y++)q.fillRect(4+x*42,4+y*42,38,38);const tex=new T.CanvasTexture(solarTex);tex.colorSpace=T.SRGBColorSpace;panelMat.map=tex;panelMat.needsUpdate=true;
  const solarTarget=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-21,32,-23).normalize()),solarStart=new T.Quaternion();
  let tilt=0,last=-1;s.update=dt=>{tilt+=( (this.state.solved.has(2)?1:0)-tilt)*Math.min(1,dt*2.8);if(Math.abs(last-tilt)<.001)return;last=tilt;for(let i=0;i<24;i++){const o=this.panelDummy;o.position.set((i%6-2.5)*1.2,.82,(Math.floor(i/6)-1.5)*1.85);if(i>=15)o.quaternion.slerpQuaternions(solarStart,solarTarget,tilt);else o.rotation.set(.15,0,0);o.scale.set(1,1,1);o.updateMatrix();panels.setMatrixAt(i,o.matrix);}panels.instanceMatrix.needsUpdate=true;};s.update(0);
  s.refresh=()=>status.render((c,W,H)=>{ink(c,'MODULZAHL',W/2,H*.19,H*.16,'#97c9d9');ink(c,this.state.solar.padEnd(2,'_'),W/2,H*.64,H*.58,this.state.solved.has(2)?'#83fac3':'#e2f9ff');});s.refresh();
 }
 stationBalance(){
  const s=this.makeStation(3,3.95),g=s.root;
  sign(g,this.steel,'04  ·  WOLFRAM-MESSSTAND',['3x − 3/4 kg = 9/2 kg','Bestimme x vollständig gekürzt. Stelle Zähler','und Nenner an den Stellrädern ein.'],0,3.42,-.45,4.0,1.33);
  const bronze=pbr(0xd1aa66,'metal'),pivot=new T.Group();pivot.position.set(0,2.19,-.12);g.add(pivot);cylinder(g,this.dark,.24,.10,0,1.14,-.12);cylinder(g,bronze,.085,1.02,0,1.68,-.12);box(pivot,this.steel,0,0,0,2.80,.13,.17,true,true);cylinder(pivot,bronze,.115,.19,0,0,.08,Math.PI/2);
  const pans=[];
  for(const side of [-1,1]){const pan=new T.Group();pan.position.set(side*1.12,-.50,0);pivot.add(pan);pans.push(pan);
   instance(pan,cube,bronze,[[-.30,.25,0,.024,.57,.024,0,0,-.17],[.30,.25,0,.024,.57,.024,0,0,.17]]);
   cylinder(pan,bronze,.45,.085,0,-.02,0);if(side<0){instance(pan,cube,this.dark,[[-.24,.13,0,.19,.25,.22],[0,.13,0,.19,.25,.22],[.24,.13,0,.19,.25,.22]]);box(pan,this.cyan,0,.37,0,.56,.12,.27);display(pan,0,.16,.24,.65,.21,(c,W,H)=>ink(c,'x   x   x',W/2,H/2,H*.62));display(pan,0,.40,.15,.69,.30,(c,W,H)=>ink(c,'−3/4 kg',W/2,H/2,H*.55));}else{
    cylinder(pan,this.steel,.26,.34,0,.18,0);display(pan,0,.18,.27,.64,.33,(c,W,H)=>ink(c,'9/2 kg',W/2,H/2,H*.55));}
  }
  const status=display(g,0,1.37,.78,1.1,.51,()=>{});
  const wheels=[wheel(g,bronze,-.91,1.31,.70,()=>this.act(3,'wheel',[0,1])).g,wheel(g,bronze,.91,1.31,.70,()=>this.act(3,'wheel',[1,1])).g];
  display(g,-.91,1.65,.71,.67,.20,(c,W,H)=>ink(c,'ZÄHLER',W/2,H/2,H*.59));display(g,.91,1.65,.71,.67,.20,(c,W,H)=>ink(c,'NENNER',W/2,H/2,H*.59));
  wheels.forEach((wheel,i)=>wheel.traverse(o=>{if(o.userData.action)o.userData.wheelIndex=i;}));
  s.refresh=()=>status.render((c,W,H)=>ink(c,frac(...this.state.balance),W/2,H/2,H*.51,this.state.solved.has(3)?'#90f9b9':'#edf9ff',W-50,'center',H*.88));
  let angle=.17,vel=0;s.update=dt=>{const [n,d]=this.state.balance,target=clamp((3*n/d-.75-4.5)*.055,-.24,.24);vel+=(target-angle)*32*dt;vel*=Math.exp(-6*dt);angle+=vel*dt;if(this.state.solved.has(3)&&Math.abs(angle)<.0002&&Math.abs(vel)<.0002)angle=vel=0;pivot.rotation.z=-angle;for(const pan of pans)pan.rotation.z=angle;for(let i=0;i<2;i++)wheels[i].rotation.z+=(this.state.balance[i]*Math.PI/5-wheels[i].rotation.z)*Math.min(1,dt*9);};s.refresh();
 }
 stationOverride(){
  const s=this.makeStation(4),g=s.root;
  const expr=frac(row(frac(3,4),' − ',frac(1,2),' · (',frac(2,3),' + ',frac(1,6),')'),frac(5,12));
  const math=display(g,0,2.95,-.27,3.95,1.55,(c,W,H)=>{heading(c,W,55,'05  ·  HAUPTSCHLEUSEN-OVERRIDE');ink(c,'Berechne und kürze vollständig.',W/2,H*.24,48,'#dcecf0');ink(c,expr,W/2,H*.66,H*.39,'#f5fcff',W*.88,'center',H*.61);});
  box(g,this.steel,0,2.95,-.37,4.07,1.66,.13);const status=display(g,-.85,1.73,.66,1.45,.83,()=>{});status.mesh.userData.action=hit=>this.act(4,'field',hit.uv.y>.5?0:1);
  keypad(g,this.steel,this.keyMat,.76,1.73,.62,(action,v)=>this.act(4,action,v));
  s.refresh=()=>status.render((c,W,H)=>{const [n,d]=this.state.override;ink(c,frac(n||'_',d||'_'),W/2,H*.49,H*.46,this.state.solved.has(4)?'#8bffc3':'#e4faff',W*.75,'center',H*.87);if(!this.state.solved.has(4)){c.strokeStyle='#60e0cf';c.lineWidth=7;c.strokeRect(W*.24,this.state.field===0?H*.035:H*.52,W*.52,H*.445);}});s.refresh();
 }
 act(i,action,value){
  const result=this.state.act(i,action,value);if(result.status==='locked'||result.status==='ignored')return;
  this.audio.unlock();this.audio.play(result.status==='solved'?'taskComplete':result.status==='error'?'error':'click');
  this.stations[i].refresh();this.renderer.shadowMap.needsUpdate=true;
  if(result.status==='error')this.feedback('Nicht korrekt – Eingabe zurückgesetzt.');
  if(result.status==='solved'){this.gates[i].mat.color.setHex(0x59e6cf);this.gates[i].mat.emissive.setHex(0x59e6cf);this.gates[i].mat.emissiveIntensity=1.7;this.onDone(i);this.feedback('✓ '+EXAM_NAMES[i]+' · Brücke freigegeben.');if(this.state.complete){this.audio.play('levelComplete');this.onComplete();}}
 }
 resize(){const w=this.container.clientWidth||960,h=this.container.clientHeight||600;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
 async preload(progress=()=>{}){progress(70);this.resize();this.renderer.shadowMap.needsUpdate=true;this.scene.updateMatrixWorld(true);if(this.renderer.compileAsync)await this.renderer.compileAsync(this.scene,this.camera);progress(92);this.renderer.render(this.scene,this.camera);progress(100);}
 bind(){
  this.listeners=[];const on=(target,type,fn)=>{target.addEventListener(type,fn);this.listeners.push([target,type,fn]);};
  on(window,'resize',()=>this.resize());on(document,'pointerlockchange',()=>{this.keys.clear();this.syncHUD();});on(window,'blur',()=>this.keys.clear());
  on(document,'keydown',e=>{if(!this.running||this.dialogOpen||!this.locked)return;const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){e.preventDefault();this.keys.add(k);}
   if((k==='q'||k==='e')&&this.state.stage===3&&!e.repeat){const hit=this.pick();if(hit){const i=hit.object.userData.wheelIndex;if(i!==undefined)this.act(3,'wheel',[i,k==='q'?-1:1]);}}
  });
  on(document,'keyup',e=>this.keys.delete(e.key.toLowerCase()));
  on(document,'mousemove',e=>{if(!this.locked||this.dialogOpen||!this.running)return;this.yaw-=e.movementX*.0022;this.pitch=clamp(this.pitch-e.movementY*.0022,-1.36,1.36);});
  on(this.canvas,'click',e=>{if(!this.running||this.dialogOpen)return;this.audio.unlock();if(!this.locked){this.captureMouse();return;}const hit=this.pick();if(hit)hit.object.userData.action?.(hit);});
  on(this.canvas,'contextmenu',e=>{e.preventDefault();});
 }
 get locked(){return document.pointerLockElement===this.canvas;}
 captureMouse(){if(!this.running||this.dialogOpen||this.locked)return;try{const p=this.canvas.requestPointerLock?.();p?.catch?.(()=>{});}catch{}}
 releaseMouse(){if(this.locked)document.exitPointerLock();this.keys.clear();}
 syncHUD(){const active=this.running&&!this.dialogOpen&&!this.won;const c=$('crosshair'),h=$('captureHint');if(c)c.hidden=!(active&&this.locked);if(h){h.hidden=!active||this.locked;if(active&&!this.locked)h.textContent='In die Brücke klicken, um die Maussteuerung zu aktivieren.';}if(!active||!this.locked){const r=$('reachHint');if(r)r.hidden=true;}}
 pick(){const s=this.stations[this.state.stage];if(!s||!s.root.visible)return null;this.camera.updateMatrixWorld();s.root.updateWorldMatrix(true,true);this.ray.setFromCamera(this.ndc,this.camera);this.hits.length=0;this.ray.intersectObjects(s.targets,false,this.hits);return this.hits[0]||null;}
 start(){this.running=true;this.dialogOpen=false;this.lastTime=performance.now();this.syncHUD();this.renderer.setAnimationLoop(now=>this.frame(now));this.captureMouse();}
 frame(now){
  if(!this.running||this.disposed)return;const dt=clamp((now-this.lastTime)/1000,0,.05);this.lastTime=now;
  if(this.locked&&!this.dialogOpen&&!this.won){const f=(this.keys.has('w')||this.keys.has('arrowup')?1:0)-(this.keys.has('s')||this.keys.has('arrowdown')?1:0),r=(this.keys.has('d')||this.keys.has('arrowright')?1:0)-(this.keys.has('a')||this.keys.has('arrowleft')?1:0),speed=4.2*dt/(f&&r?Math.SQRT2:1),dx=(r*Math.cos(this.yaw)-f*Math.sin(this.yaw))*speed,dz=(-f*Math.cos(this.yaw)-r*Math.sin(this.yaw))*speed;
   const gate=this.gates.find(g=>g.progress<.94),minZ=gate?gate.z+.48:-31.7;
   const pos=this.camera.position,collides=(x,z)=>this.obstacles.some(b=>x>b.x1-.22&&x<b.x2+.22&&z>b.z1-.22&&z<b.z2+.22);
   const nx=clamp(pos.x+dx,-3.78,3.78),nz=clamp(pos.z+dz,minZ,33.0);
   if(!collides(nx,pos.z))pos.x=nx;if(!collides(pos.x,nz))pos.z=nz;
   this.camera.rotation.set(this.pitch,this.yaw,0,'YXZ');this.camera.updateMatrixWorld();
   if(this.state.complete&&pos.z< -29.4){this.won=true;this.releaseMouse();this.syncHUD();this.onWin();}
  }
  const z=this.camera.position.z,focus=this.state.stage;
  for(const s of this.stations){const distance=Math.abs(coords[s.index]-z);s.root.visible=distance<5.4||(s.index===focus&&distance<13);s.update(dt);}
  for(const a of this.airlocks)a.root.visible=Math.abs(a.z-z)<25;
  this.solarArray.visible=Math.abs(coords[2]-z)<24;
  for(const gate of this.gates)gate.g.visible=Math.abs(gate.z-z)<13.5;
  for(let i=0;i<5;i++){const gate=this.gates[i];if(this.state.solved.has(i)&&gate.progress<1){gate.progress=Math.min(1,gate.progress+dt*.75);const p=gate.progress*gate.progress*(3-2*gate.progress);gate.beam.position.y=2.06+p*2.85;if(gate.doors){const slide=clamp((p-.20)/.80,0,1);gate.bolts[0].position.x=-.48-p*2.3;gate.bolts[1].position.x=.48+p*2.3;gate.doors[0].position.x=-1.88-slide*3.6;gate.doors[1].position.x=1.88+slide*3.6;}}}
  if(this.frameNo++%6===0){this.updateSun();this.renderer.shadowMap.needsUpdate=true;}
  if(this.locked&&!this.dialogOpen){const hit=this.pick(),hint=$('reachHint');if(hint){hint.hidden=!hit;hint.textContent=hit?(hit.object.userData.wheelIndex!==undefined?'Linksklick · weiter   Q/E · zurück/vor':'Linksklick · bedienen'):'';}}
  this.renderer.render(this.scene,this.camera);
 }
 stop(){this.running=false;this.releaseMouse();this.renderer.setAnimationLoop(null);this.syncHUD();}
 dispose(){if(this.disposed)return;this.stop();this.disposed=true;for(const [target,type,fn] of this.listeners||[])target.removeEventListener(type,fn);const geometries=new Set(),materials=new Set();this.scene.traverse(o=>{if(o.geometry&&o.geometry!==cube&&o.geometry!==valveGeometry)geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)materials.add(m);});for(const g of geometries)g.dispose();const textures=new Set();for(const m of materials){for(const val of Object.values(m))if(val?.isTexture)textures.add(val);m.dispose();}for(const t of textures)t.dispose();this.env?.dispose();this.renderer.dispose?.();this.canvas.remove();this.audio.ctx?.close?.();}
}
