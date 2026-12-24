// Level 2: motor-driven, externally meshing spur gears.
// All three wheels have the same module and pressure angle. One input turn
// corresponds to exactly teeth[0] tooth advances, not one tooth advance.
import {T,V,box,visual,label,staticBody,disk} from '../core/spatial-station.js';
import {lcm,pick} from '../core/run-variation.js';

const TAU=2*Math.PI, ALPHA=20*Math.PI/180;
const POOLS=[
 [[12,18,24],[12,16,24],[12,18,30]],
 [[14,20,28],[16,24,36],[12,18,30]],
 [[16,20,28],[18,24,30],[14,20,28]]
];
export function gearSpec(teeth){
 if(teeth.length!==3||teeth.some(n=>!Number.isInteger(n)||n<12||n%2))throw new Error('Drei gerade Zahnzahlen erforderlich');
 const module=Math.min(.047,2.68/teeth.reduce((a,b)=>a+b,0),1.19/Math.max(...teeth));
 const radii=teeth.map(n=>module*n/2),outer=radii.map(r=>r+module);
 const x=[0,radii[0]+radii[1],radii[0]+2*radii[1]+radii[2]];
 const mid=(x[0]-outer[0]+x[2]+outer[2])/2;
 const target=teeth.reduce(lcm)/teeth[0];
 return {teeth:[...teeth],module,radii,outer,x:x.map(v=>v-mid),target,phase:[0,Math.PI/teeth[1],0]};
}
export const rotationsAt=(spec,input)=>spec.teeth.map((n,i)=>spec.phase[i]+(i===1?-1:1)*TAU*input*spec.teeth[0]/n);
export function isFirstReset(spec,turns){return Number.isInteger(turns)&&turns>0&&turns===spec.target;}
const involute=a=>Math.tan(a)-a;
const polar=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
// Involute-profile flanks, rounded/chamfered edges, equal circular pitch.
// The small dedendum extension is radial below the base circle.
export function toothOutline(n,m){
 const pitch=n*m/2, base=pitch*Math.cos(ALPHA), root=pitch-1.25*m, tip=pitch+m,p=TAU/n;
 const half=r=>Math.PI/(2*n)+involute(ALPHA)-involute(Math.acos(Math.min(1,base/r)));
 const r0=Math.max(root,base), flanks=6, points=[];
 for(let i=0;i<n;i++){
  const c=i*p,hr=half(r0),ht=half(tip);
  points.push(polar(root,c-p/2),polar(root,c-hr));
  for(let j=0;j<=flanks;j++){const r=r0+(tip-r0)*j/flanks;points.push(polar(r,c-half(r)));}
  for(let j=1;j<=4;j++)points.push(polar(tip,c-ht+2*ht*j/4));
  for(let j=flanks-1;j>=0;j--){const r=r0+(tip-r0)*j/flanks;points.push(polar(r,c+half(r)));}
  points.push(polar(root,c+hr),polar(root,c+p/2-.00001));
 }
 return points;
}
const mat=(c,roughness=.37,metalness=.65)=>new T.MeshStandardMaterial({color:c,roughness,metalness});
const brass=()=>mat(0xb6a06a,.31,.72),steel=()=>mat(0xaab8bd,.29,.76),darkSteel=()=>mat(0x46525b,.43,.62);
function shapeFrom(pts){const s=new T.Shape();pts.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();return s;}
function hole(s,x,y,r){const h=new T.Path();h.absarc(x,y,r,0,TAU,true);s.holes.push(h);}
function extrude(s,m,d,bevel=.003){const geo=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:30,steps:1});geo.translate(0,0,-d/2);return visual(new T.Mesh(geo,m));}
function cyl(g,r,d,x,y,z,m,segments=64){const mesh=disk(r,d,m);mesh.position.set(x,y,z);if(segments!==64){mesh.geometry.dispose();mesh.geometry=new T.CylinderGeometry(r,r,d,segments);}g.add(visual(mesh));return mesh;}
function torus(g,r,t,x,y,z,m){const o=new T.Mesh(new T.TorusGeometry(r,t,10,80),m);o.position.set(x,y,z);g.add(visual(o));return o;}
function screw(g,x,y,z,r=.017){cyl(g,r,.011,x,y,z,steel(),6);g.add(visual(box(r*1.35,.003,.003,mat(0x333e44),x,y,z+.007)));}
function gearWheel(n,m,i,phase){
 const r=n*m/2,root=r-1.25*m,g=new T.Group(),s=shapeFrom(toothOutline(n,m));
 const hub=Math.max(.062,r*.22),holes=n>=24?6:4,ringR=(root+hub)/2,holeR=Math.min((root-hub)*.34,ringR*Math.sin(Math.PI/holes)*.56);
 hole(s,0,0,hub*.45);
 if(holeR>.025)for(let k=0;k<holes;k++){const p=polar(ringR,TAU*k/holes);hole(s,p[0],p[1],holeR);}
 const metal=i===1?brass():steel(),front=mat(i===1?0xcfb67a:0xc5ccd0,.31,.69),d=.105;
 g.add(extrude(s,metal,d,.0025));
 // Machined concentric reliefs and hub; fasteners, keyway, shaft and witness mark.
 torus(g,root-.013,.003,0,0,d/2+.003,front);
 torus(g,root-.026,.0018,0,0,d/2+.004,darkSteel());
 cyl(g,hub,.055,0,0,d/2+.025,front);
 torus(g,hub*.77,.004,0,0,d/2+.055,darkSteel());
 cyl(g,hub*.50,.075,0,0,d/2+.045,darkSteel());
 cyl(g,hub*.38,.078,0,0,d/2+.053,steel(),6);
 for(let j=0;j<3;j++){const p=polar(hub*.72,TAU*j/3);screw(g,p[0],p[1],d/2+.058,.008);}
 const mark=new T.MeshStandardMaterial({color:0xef903b,roughness:.58,metalness:.17,emissive:0x542200,emissiveIntensity:.25});
 const witness=new T.Group();witness.name='Drehmarkierung';witness.rotation.z=-phase;witness.add(visual(box(.016,Math.min(.065,r*.23),.009,mark,0,root-.029,d/2+.009)));g.add(witness);
 return g;
}
export function precisionGearTrain(a){
 const {g,e}=a,make=()=>pick(POOLS[Math.min(2,Math.max(0,a.ctx.difficulty||0))]),teeth=a.ctx.fresh?.(a.id,make)||make(),s=gearSpec(teeth);
 const cy=1.76,z=.24;
 const body=mat(0x31414a,.57,.38),frame=darkSteel(),oak=mat(0x6b4b30,.68,.08);
 // Industrial machine panel with steel rails, a lower control enclosure and feet.
 staticBody(a,box(3.52,2.26,.16,body,0,1.39,-.08),box(3.65,.15,.65,oak,0,.28,.19),box(3.60,.07,.28,frame,0,2.47,.01));
 for(const x of [-1.72,1.72]){
  staticBody(a,box(.075,2.21,.18,frame,x,1.39,.025),box(.25,.25,.46,frame,x,.125,.19));
  for(const y of [.42,1.35,2.33])screw(g,x,y,.125,.026);
 }
 for(const x of [-1.35,1.35])for(const y of [.42,2.33])screw(g,x,y,.014,.019);
 const wheels=s.teeth.map((n,i)=>{
  const x=s.x[i],r=s.radii[i],hub=Math.max(.07,r*.23);
  cyl(g,hub*1.4,.16,x,cy,.065,darkSteel());
  torus(g,hub*1.35,.012,x,cy,.14,steel());
  for(let j=0;j<4;j++){const p=polar(hub*1.12,TAU*j/4+Math.PI/4);screw(g,x+p[0],cy+p[1],.158,.012);}
  cyl(g,hub*.46,.23,x,cy,.17,steel());
  const w=gearWheel(n,s.module,i,s.phase[i]);w.position.set(x,cy,z);g.add(w);
  // Stationary orange witness marks at 12 o'clock, separate from the moving marks.
  const marker=shapeFrom([[-.027,.034],[.027,.034],[0,-.012]]);
  const tip=extrude(marker,mat(0xef903b,.55,.16),.008,.001);tip.position.set(x,cy+s.outer[i]+.045,.135);g.add(tip);
  label(g,(` ${'ABC'[i]}  ·  ${n} Zähne `).trim(),x,cy-s.outer[i]-.10,.115,.52,.12,'#17282f','#ece6d5');
  return w;
 });
 // A small motor / shaft on the input side and an output pump witness lamp.
 const input=s.x[0],motorY=cy-s.outer[0]-.29;
 cyl(g,.09,.11,input,motorY,.12,darkSteel());
 for(let j=-2;j<=2;j++)g.add(visual(box(.19,.016,.10,frame,input,motorY+j*.029,.15)));
 cyl(g,.044,.08,input,motorY,.225,steel());
 const lampMat=new T.MeshStandardMaterial({color:0x9b682b,emissive:0x643a0c,emissiveIntensity:.6,roughness:.27});
 const lamp=new T.Mesh(new T.SphereGeometry(.065,24,16),lampMat);lamp.position.set(1.31,.83,.21);g.add(visual(lamp));
 torus(g,.074,.014,1.31,.83,.19,steel());
 label(g,'ANTRIEB',1.31,.70,.09,.54,.10,'#17282f');
 // Visible output rotor: the successful synchronization frees the clutch.
 const output=new T.Group();output.position.set(1.35,.50,.18);g.add(output);
 cyl(g,.17,.08,1.35,.50,.09,darkSteel());
 torus(output,.128,.019,0,0,.045,steel());
 cyl(output,.045,.095,0,0,.015,brass(),6);
 for(let i=0;i<5;i++){const blade=box(.038,.112,.035,steel(),0,.077,.025),holder=new T.Group();holder.rotation.z=i*TAU/5;holder.add(visual(blade));output.add(holder);}
 ctxOutput();
 function ctxOutput(){a.ctx.updates.push(dt=>{if(a.solved)output.rotation.z-=dt*TAU*1.25;});}

 const panelBack=box(2.34,.69,.14,frame,0,.69,.10);g.add(visual(panelBack));
 // The numeric controller is part of the machine, not a modal or worksheet.
 const screen=label(g,'',.53,.89,.188,1.22,.265,'#071e20','#e3f1d8');
 const status=label(g,'',.53,.66,.188,1.22,.145,'#17282f','#e4e9e2');
 let entry='',mode='idle',turns=0,elapsed=0,duration=1,requested=0,pause=0;
 const setRot=t=>{turns=t;rotationsAt(s,t).forEach((ang,i)=>{wheels[i].rotation.z=ang;});};
 setRot(0);
 function paint(message=''){
  screen.render((c,W,H)=>{c.fillStyle='#081e20';c.fillRect(0,0,W,H);c.fillStyle='#90b1a2';c.font='600 '+H*.18+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText('VOLLE UMDREHUNGEN · RAD A',W/2,H*.20);c.font='bold '+H*.55+'px monospace';c.fillStyle='#d2ffc8';c.fillText((entry||'0').padStart(2,'0'),W/2,H*.66);});
  status.render((c,W,H)=>{c.fillStyle='#17282f';c.fillRect(0,0,W,H);c.fillStyle='#eef5e6';c.font='600 '+H*.58+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(message||'KLEINSTE POSITIVE ANZAHL',W/2,H/2,W*.94);});
 }
 function digit(n){if(mode!=='idle'||!a.allowed())return false;if(entry.length>=2)entry='';entry=(entry+n).replace(/^0+(?=\d)/,'');paint();return true;}
 function clear(){if(mode!=='idle'||!a.allowed())return false;entry='';paint();return true;}
 function start(){const n=Number(entry);if(mode!=='idle'||!a.allowed()||!n)return false;requested=n;elapsed=0;duration=Math.min(8,Math.max(2.3,n*.45));mode='running';paint('GETRIEBE LÄUFT');lampMat.emissive.setHex(0xd99326);lampMat.emissiveIntensity=1.5;return true;}
 function button(name,x,y,w,h,color,fn){
  const obj=new T.Group();obj.name='Getriebe · '+name;obj.position.set(x,y,.198);g.add(obj);
  const bezel=box(w+.024,h+.024,.045,darkSteel(),0,0,0),cap=box(w,h,.047,mat(color,.59,.12),0,0,.028);obj.add(bezel,cap);
  label(obj,name,0,0,.052,w-.025,h-.026,color===0x337650?'#337650':color===0x985a39?'#985a39':'#374851');
  e.register(obj,{interactive:true,solid:false,hoverHint:name==='START'?'Getriebe starten':name==='C'?'Eingabe löschen':'Ziffer '+name,onClick:fn});
  return obj;
 }
 const buttons={};for(let n=1;n<=9;n++)buttons[n]=button(String(n),-.99+((n-1)%3)*.19,.94-Math.floor((n-1)/3)*.15,.157,.12,0x4a5d64,()=>digit(n));
 buttons.C=button('C',-.99,.49,.157,.12,0x985a39,clear);buttons[0]=button('0',-.80,.49,.157,.12,0x4a5d64,()=>digit(0));
 buttons.START=button('START',.53,.47,1.22,.16,0x337650,start);
 paint();
 a.instruct('Berechne, wie oft sich Rad A mindestens vollständig drehen muss, bis alle drei Markierungen wieder an ihrer Startposition stehen. Stelle die Anzahl ein und starte das Getriebe.');
 a.watch(dt=>{
  if(mode==='running'){
   elapsed+=dt;const t=Math.min(1,elapsed/duration),p=t*t*(3-2*t);setRot(requested*p);
   if(t===1){
    if(isFirstReset(s,requested)){
     mode='solved';lampMat.color.setHex(0x69d48b);lampMat.emissive.setHex(0x48ff8b);lampMat.emissiveIntensity=2;paint('GLEICHLAUF · ANTRIEB FREI');a.finish();
    }else {mode='pause';pause=0;lampMat.emissive.setHex(0x643a0c);lampMat.emissiveIntensity=.6;paint(requested%s.target===0?'NICHT DIE KLEINSTE ANZAHL':'MARKIERUNGEN NICHT SYNCHRON');}
   }
  }else if(mode==='pause'){
   pause+=dt;if(pause>=1.7){mode='rewind';elapsed=0;paint('ZURÜCK ZUM START');}
  }else if(mode==='rewind'){
   elapsed+=dt;const t=Math.min(1,elapsed/Math.min(4,duration)),p=t*t*(3-2*t);setRot(requested*(1-p));
   if(t===1){mode='idle';paint('ERNEUT EINSTELLEN');}
  }
 });
 return {spec:s,wheels,output,buttons,digit,clear,start,get turns(){return turns;},get entry(){return entry;},get mode(){return mode;}};
}
