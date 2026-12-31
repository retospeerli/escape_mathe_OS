// Ebene Geometrie als wiederverwendbare, kollisionsfreie Lichtprojektion.
// Alle Längen, Winkel und Flächen folgen aus Koordinaten, nicht aus Bildvorlagen.
import * as T from '../vendor/three.module.min.js';
import {ghost,glow,mesh} from './hologram-visuals.js';
export const PLANAR_NAMES=Object.freeze({rectangle:'Rechteck',square:'Quadrat',equilateral:'Gleichseitiges Dreieck',isosceles:'Gleichschenkliges Dreieck',circle:'Kreis',semicircle:'Halbkreis',quadrilateral:'Beliebiges Viereck',pythagoras:'Satz des Pythagoras',altitude:'Höhensatz',thales:'Satz des Thales'});
export const THEOREM_KINDS=['pythagoras','altitude','thales'];
export const POLYGONS=Object.freeze({
 rectangle:[[-1.16,-.66],[1.16,-.66],[1.16,.66],[-1.16,.66]],
 square:[[-.88,-.88],[.88,-.88],[.88,.88],[-.88,.88]],
 equilateral:[[0,-Math.sqrt(3)*2/3],[-1,Math.sqrt(3)/3],[1,Math.sqrt(3)/3]],
 isosceles:[[0,-1.19],[-.72,.78],[.72,.78]],
 quadrilateral:[[-.90,-.76],[1.02,-.98],[.68,.81],[-1.13,.43]]
});
const PI=Math.PI,TAU=2*PI,CYAN='#58f5ff',GOLD='#ffd76a',PINK='#f69dff',GREEN='#84ffbb',BLUE='#92aaff',WHITE='#e7ffff',COLORS=[CYAN,GOLD,PINK,GREEN],W=1000,H=625;
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{const t=clamp(x);return t*t*(3-2*t);},lerp=(a,b,t)=>a+(b-a)*t,between=(t,a,b)=>ease((t-a)/(b-a)),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
const radians=(a,b,o)=>Math.acos(Math.max(-1,Math.min(1,((a[0]-o[0])*(b[0]-o[0])+(a[1]-o[1])*(b[1]-o[1]))/(dist(a,o)*dist(b,o)))));
export function polygonMetrics(points){
 const n=points.length,lengths=points.map((p,i)=>dist(p,points[(i+1)%n])),angles=points.map((p,i)=>radians(points[(i+n-1)%n],points[(i+1)%n],p));
 const classes=values=>{const seen=[];return values.map(a=>{let i=seen.findIndex(v=>Math.abs(v-a)<1e-6);if(i<0){i=seen.length;seen.push(a);}return i;});};
 return {lengths,angles,edgeGroups:classes(lengths),angleGroups:classes(angles),perimeter:lengths.reduce((a,b)=>a+b),area:Math.abs(points.reduce((s,p,i)=>s+p[0]*points[(i+1)%n][1]-p[1]*points[(i+1)%n][0],0))/2};
}
function path(c,pts,close=false){c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));if(close)c.closePath();}
function line(c,a,b,color=CYAN,width=4){c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';path(c,[a,b]);c.stroke();}
function label(c,value,x,y,color=WHITE,size=27){c.fillStyle=color;c.font='600 '+size+'px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(value,x,y);}
function dot(c,p,r=4,col=GOLD){c.fillStyle=col;c.beginPath();c.arc(...p,r,0,TAU);c.fill();}
function polygon(c,pts,color,alpha=.16){c.save();c.shadowBlur=0;c.globalAlpha*=alpha;c.fillStyle=color;path(c,pts,true);c.fill();c.restore();}
function arc(c,center,r,start,end,col=CYAN,width=4,ccw=false){c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.arc(...center,r,start,end,ccw);c.stroke();}
function angle(c,a,o,b,{radius=28,color=GOLD,mark='',right=false}={}){
 let start=Math.atan2(a[1]-o[1],a[0]-o[0]),end=Math.atan2(b[1]-o[1],b[0]-o[0]);let delta=(end-start+TAU)%TAU;if(delta>PI)delta-=TAU;
 arc(c,o,radius,start,start+delta,color,3,delta<0);
 const middle=start+delta/2;
 if(right)dot(c,[o[0]+Math.cos(middle)*radius*.53,o[1]+Math.sin(middle)*radius*.53],3.5,color);
 else if(mark)label(c,mark,o[0]+Math.cos(middle)*(radius+19),o[1]+Math.sin(middle)*(radius+19),color,22);
}
// Der Massstab zeigt vier ganze Durchmesser. Die tatsächlich abgerollte
// Strecke nutzt die ersten drei Farben und eine eigene Restfarbe für π−3.
export const ROLL_DIAMETER_COLORS=Object.freeze([GOLD,CYAN,PINK,GREEN]);
export const ROLL_REMAINDER_COLOR='#ff8b4b';
export function circleRollSegments(radius,theta){
 const d=2*radius,total=TAU*radius,distance=Math.max(0,Math.min(total,radius*theta));
 return [0,1,2,3].map((i)=>({start:i*d,end:Math.min((i+1)*d,total),travelled:Math.max(0,Math.min(distance,Math.min((i+1)*d,total))-i*d),color:i===3?ROLL_REMAINDER_COLOR:ROLL_DIAMETER_COLORS[i]}));
}
function ruler(c,x,y,length,units,unitName=''){
 const d=length/units;
 c.save();c.globalAlpha*=.65;
 for(let i=0;i<units;i++)line(c,[x+i*d,y],[x+(i+1)*d,y],ROLL_DIAMETER_COLORS[i],3);
 c.restore();
 for(let i=0;i<=Math.floor(units*10+1e-6);i++){const p=x+length*i/(units*10),major=i%10===0,color=ROLL_DIAMETER_COLORS[Math.min(units-1,Math.floor(i/10))];line(c,[p,y],[p,y+(major?19:8)],color,major?3:1.5);if(major)label(c,String(i/10),p,y+35,i===0?WHITE:ROLL_DIAMETER_COLORS[i-1],19);}
 if(unitName)label(c,unitName,x+length+27,y+35,WHITE,19);
}
function polygonFrame(c,id,t){
 const raw=POLYGONS[id],m=polygonMetrics(raw),baseScale=Math.min(200,790/m.perimeter),s=baseScale*(1+.48*(1-between(t,6,7)+between(t,15.5,16.5))),cx=500,cy=260,p=raw.map(([x,y])=>[cx+x*s,cy+y*s]),n=p.length;
 const draw=clamp(t/2),fill=between(t,2.2,4.2),unroll=between(t,7,10.3)*(1-between(t,13,15.5)),highlight=between(t,4.2,4.7)*(1-between(t,6.6,7));
 c.save();c.globalAlpha=1-unroll*.68;polygon(c,p,CYAN,.055);c.save();path(c,p,true);c.clip();c.fillStyle='rgba(50,223,235,.29)';c.fillRect(0,cy+210-420*fill,W,420*fill);c.restore();
 if(fill>.1)label(c,'A',cx,cy,WHITE,36);
 const lengths=m.edgeGroups,groups=m.angleGroups,repeated=[...new Set(groups.filter(g=>groups.filter(v=>v===g).length>1&&!m.angles.some((a,i)=>groups[i]===g&&Math.abs(a-PI/2)<1e-6)))];
 for(let i=0;i<n;i++){
  const a=p[i],b=p[(i+1)%n],color=COLORS[lengths[i]],f=clamp(draw*n-i);
  if(f>0){line(c,a,mix(a,b,f),color,5);dot(c,a,4,color);}
  if(f>=1&&fill>.5){const mid=mix(a,b,.5),dx=mid[0]-cx,dy=mid[1]-cy,L=Math.hypot(dx,dy)||1;label(c,'abcd'[lengths[i]],mid[0]+dx/L*20,mid[1]+dy/L*20,color,24);}
  if(t>4&&unroll<.99){const right=Math.abs(m.angles[i]-PI/2)<1e-6,same=groups.filter(g=>g===groups[i]).length>1;if(right||same){c.save();c.globalAlpha*=.7+.3*highlight;angle(c,p[(i+n-1)%n],p[i],p[(i+1)%n],{right,mark:same?'αβγδ'[repeated.indexOf(groups[i])]||'':'',color:right?GOLD:COLORS[groups[i]],radius:24});c.restore();}}
 }
 c.restore();
 let x=(W-m.perimeter*s)/2;for(let i=0;i<n;i++){const y=479,a=p[i],b=p[(i+1)%n],len=m.lengths[i]*s,theta=Math.atan2(b[1]-a[1],b[0]-a[0]),shift=theta>PI?theta-TAU:theta;
  if(t>=7){const pos=mix(a,[x,y],unroll),ang=shift*(1-unroll),end=[pos[0]+len*Math.cos(ang),pos[1]+len*Math.sin(ang)];c.save();c.globalAlpha=clamp(unroll*3);line(c,pos,end,COLORS[lengths[i]],6);if(unroll>.88)label(c,'abcd'[lengths[i]],x+len/2,y-23,COLORS[lengths[i]],24);c.restore();}
  x+=len;
 }
 if(t>8.7){c.save();c.globalAlpha=between(t,8.7,10.3)*(1-between(t,13.8,15.5));const start=(W-m.perimeter*s)/2;line(c,[start,511],[start+m.perimeter*s,511],WHITE,2);line(c,[start,502],[start,520],WHITE,2);line(c,[start+m.perimeter*s,502],[start+m.perimeter*s,520],WHITE,2);label(c,'U = '+lengths.map(i=>'abcd'[i]).join(' + '),500,559,WHITE,30);c.restore();}
}
// A circle rolling without slipping: travelled length equals r*theta.
export function circleRoll(radius,theta){return {distance:radius*theta,rotation:theta,circumference:TAU*radius};}
function circleFrame(c,half,t){
 const r=half?136:lerp(158,100,between(t,5.0,6.2)),center=[500,270],draw=between(t,0,3.0),fill=between(t,3.1,5),split=half?between(t,5.1,7.5):0;
 if(!half&&t>=6.2){
  const q=between(t,6.7,11.7)*(1-between(t,14,18.3)),theta=TAU*q,start=105,base=425,roll=circleRoll(r,theta),o=[start+roll.distance,base-r];
  const intro=between(t,6.2,6.7)*(1-between(t,18.3,19.3)),p=mix(center,o,intro);
  ruler(c,start,base+8,8*r,4,'d');
  c.save();c.globalAlpha=.23;c.fillStyle=CYAN;c.beginPath();c.arc(...p,r,0,TAU);c.fill();c.restore();
  const segments=circleRollSegments(r,theta),active=segments[Math.min(3,Math.floor(roll.distance/(2*r)))].color;
  arc(c,p,r,0,TAU,CYAN,3);
  for(const segment of segments){
   // Derselbe farbige Bogen wird beim Abrollen zur gleich langen geraden Strecke.
   const remainingStart=Math.max(segment.start,roll.distance);
   if(segment.end>remainingStart+.0001)arc(c,p,r,PI/2+theta-segment.end/r,PI/2+theta-remainingStart/r,segment.color,5);
   if(segment.travelled>.0001)line(c,[start+segment.start,base],[start+segment.start+segment.travelled,base],segment.color,8);
   if(segment.start<6*r-.001&&segment.travelled>=2*r-.001){
    const mark=start+segment.start+2*r;line(c,[mark,base-9],[mark,base+2],WHITE,2.5);
    label(c,'1 d',mark-r,base-19,segment.color,21);
   }
  }
  // Durchmesser statt Radius: beide Endpunkte rotieren gemeinsam um den Mittelpunkt.
  const dx=-r*Math.sin(theta),dy=r*Math.cos(theta),a=[p[0]+dx,p[1]+dy],b=[p[0]-dx,p[1]-dy];
  line(c,a,b,active,4);dot(c,a,5,active);dot(c,b,5,active);dot(c,p,4,WHITE);
  label(c,'d = 2r',p[0]+Math.cos(theta)*44,p[1]+Math.sin(theta)*44,WHITE,24);
  if(t>10.5){label(c,'U = π · d',500,515,CYAN,32);label(c,'π ≈ 3,14159…',500,558,GOLD,32);}
  if(q>.995){
   const mark=start+TAU*r;line(c,[mark,base-12],[mark,base+22],ROLL_REMAINDER_COLOR,3);
   label(c,'π',mark,base+57,ROLL_REMAINDER_COLOR,22);
   label(c,'0,14159… d',mark+99,base+57,ROLL_REMAINDER_COLOR,19);
  }
  return;
 }
 const end=-PI/2+TAU*draw;
 c.save();c.shadowBlur=0;c.globalAlpha=.27*fill;c.fillStyle=CYAN;
 if(!half||split===0){c.beginPath();c.arc(...center,r,0,TAU);c.fill();}
 else{c.beginPath();c.arc(...center,r,PI,TAU);c.closePath();c.fill();
  if(split<.999){c.globalAlpha=.27*fill*(1-split);c.beginPath();c.arc(center[0],center[1]+split*160,r,0,PI);c.closePath();c.fill();}}
 c.restore();
 if(split===0){arc(c,center,r,-PI/2,end,CYAN,5);const tip=[center[0]+r*Math.cos(end),center[1]+r*Math.sin(end)];line(c,center,tip,GOLD,4);dot(c,tip);const mid=mix(center,tip,.55);label(c,'r',mid[0]+Math.sin(end)*18,mid[1]-Math.cos(end)*18,GOLD,24);}
 else{
  arc(c,center,r,PI,TAU,CYAN,5);line(c,[center[0]-r,center[1]],[center[0]+r,center[1]],GOLD,5);if(split<.999){c.save();c.globalAlpha=1-split;arc(c,[center[0],center[1]+split*160],r,0,PI,CYAN,4);line(c,[center[0]-r,center[1]+split*160],[center[0]+r,center[1]+split*160],GOLD,3);c.restore();}
  label(c,'d = 2r',500,295,GOLD,25);
 }dot(c,center,5);
 if(!half&&fill>.5)label(c,'A = πr²',500,470,CYAN,34);
 if(half&&t>7.4){
 const u=between(t,8,11)*(1-between(t,14,16));
 // An arc of length πr straightens at equal scale, then the diameter joins.
 const start=500-(PI*r+2*r)/2,y=480;let last=null;for(let i=0;i<=80;i++){const theta=PI+PI*i/80,p=[center[0]+r*Math.cos(theta),center[1]+r*Math.sin(theta)],q=mix(p,[start+PI*r*i/80,y],u);if(last)line(c,last,q,CYAN,4);last=q;}
 line(c,mix([center[0]+r,center[1]],[start+PI*r,y],u),mix([center[0]-r,center[1]],[start+PI*r+2*r,y],u),GOLD,4);
 label(c,'A = πr² / 2',500,378,WHITE,31);label(c,'U = πr + 2r',500,550,GOLD,31);
 }
}
const RIGHT={a:[0,0],b:[4,0],c:[0,3]};
function outwardSquare(a,b,other){const d=[b[0]-a[0],b[1]-a[1]],normal=[-d[1],d[0]];if(normal[0]*(other[0]-a[0])+normal[1]*(other[1]-a[1])>0){normal[0]*=-1;normal[1]*=-1;}return {origin:a,u:d,v:normal};}
function cell(s,i,j,n){const get=(x,y)=>[s.origin[0]+(s.u[0]*x+s.v[0]*y)/n,s.origin[1]+(s.u[1]*x+s.v[1]*y)/n];return [get(i,j),get(i+1,j),get(i+1,j+1),get(i,j+1)];}
export function pythagoreanCells(){const {a,b,c}=RIGHT,defs=[[outwardSquare(a,c,b),3,CYAN],[outwardSquare(a,b,c),4,GOLD],[outwardSquare(b,c,a),5,PINK]];return defs.map(([s,n,color])=>({color,n,cells:Array.from({length:n*n},(_,i)=>cell(s,i%n,Math.floor(i/n),n))}));}
function pythagorasFrame(c,t){
 const sets=pythagoreanCells(),scale=45,to=p=>[365+p[0]*scale,215+p[1]*scale],show=between(t,1,4),move=between(t,5.2,10)*(1-between(t,14,17));
 const {a,b,c:ap}=RIGHT;const pts=[a,b,ap].map(to);polygon(c,pts,BLUE,.15);for(let i=0;i<3;i++)line(c,pts[i],pts[(i+1)%3],WHITE,4);angle(c,pts[1],pts[0],pts[2],{right:true});
 sets.forEach(({cells,color},k)=>{cells.forEach((p,i)=>{const q=p.map(to);c.save();c.globalAlpha=show;if(k===2)polygon(c,q,color,.025);path(c,q,true);c.strokeStyle=color;c.lineWidth=1.4;c.stroke();c.restore();});});
 const sources=[...sets[0].cells.map(p=>[p,CYAN]),...sets[1].cells.map(p=>[p,GOLD])];
 sources.forEach(([p,color],i)=>{const d=sets[2].cells[i],center=p.reduce((a,v)=>[a[0]+v[0]/4,a[1]+v[1]/4],[0,0]),dest=d.reduce((a,v)=>[a[0]+v[0]/4,a[1]+v[1]/4],[0,0]),originAngle=Math.atan2(p[1][1]-p[0][1],p[1][0]-p[0][0]),destAngle=Math.atan2(d[1][1]-d[0][1],d[1][0]-d[0][0]),rot=((destAngle-originAngle+3*PI)%TAU-PI)*move,mid=mix(center,dest,move);
 const q=p.map(v=>to([mid[0]+(v[0]-center[0])*Math.cos(rot)-(v[1]-center[1])*Math.sin(rot),mid[1]+(v[0]-center[0])*Math.sin(rot)+(v[1]-center[1])*Math.cos(rot)]));
 c.save();c.globalAlpha=show;polygon(c,q,color,.58);path(c,q,true);c.strokeStyle=color;c.lineWidth=2;c.stroke();c.restore();});
 label(c,'a = 3',337,282,CYAN,20);label(c,'b = 4',455,197,GOLD,20);label(c,'c = 5',482,303,PINK,20);label(c,'a² + b² = c²',500,552,WHITE,33);if(t>4)label(c,'9 + 16 = 25',500,591,GOLD,26);
}
export function altitudeGeometry(p=2,q=8){return {p,q,h:Math.sqrt(p*q),triangle:[[0,0],[p+q,0],[p,-Math.sqrt(p*q)]]};}
function altitudeFrame(c,t){
 const {p,q,h,triangle}=altitudeGeometry(),s=65,to=v=>[175+v[0]*s,335+v[1]*s],pts=triangle.map(to),foot=to([p,0]);polygon(c,pts,CYAN,.11);for(let i=0;i<3;i++)line(c,pts[i],pts[(i+1)%3],WHITE,4);line(c,foot,pts[2],GOLD,5);angle(c,pts[0],pts[2],pts[1],{right:true});angle(c,pts[2],foot,pts[1],{right:true});
 line(c,pts[0],foot,CYAN,5);line(c,foot,pts[1],PINK,5);label(c,'p = 2',240,359,CYAN,22);label(c,'q = 8',565,359,PINK,22);label(c,'h = 4',foot[0]+44,205,GOLD,22);
 const reveal=between(t,2,4),u=between(t,5,9)*(1-between(t,13,16)),size=34,x=220,y=413;
 c.save();c.globalAlpha=reveal;for(let i=0;i<16;i++){const col=i%8,row=Math.floor(i/8),part=col>=4,src=[x+col*size,y+row*size],dst=[x+(col%4)*size,y+(row+(part?2:0))*size],pos=mix(src,dst,u);c.fillStyle=part?'rgba(246,157,255,.55)':'rgba(88,245,255,.55)';c.fillRect(...pos,size-2,size-2);c.strokeStyle=part?PINK:CYAN;c.lineWidth=1.5;c.strokeRect(...pos,size-2,size-2);}
 label(c,u>.7?'h × h':'p × q',x+330,467,GOLD,28);label(c,'h² = p · q',660,521,WHITE,34);label(c,'16 = 2 · 8',660,562,GOLD,25);c.restore();
}
export function thalesPoint(theta,r=1){return [r*Math.cos(theta),-r*Math.sin(theta)];}
function thalesFrame(c,t){
 const r=208,o=[500,353],a=[o[0]-r,o[1]],b=[o[0]+r,o[1]],f=between(t,0,2),theta=lerp(.85*PI,.15*PI,between(t,3,9))+(0.70*PI)*between(t,11,16),pt=thalesPoint(theta,r),p=[o[0]+pt[0],o[1]+pt[1]];
 arc(c,o,r,PI,PI+PI*f,CYAN,5);line(c,a,b,GOLD,4);dot(c,o);label(c,'A',a[0]-18,a[1]+22,WHITE);label(c,'B',b[0]+18,b[1]+22,WHITE);label(c,'M',o[0],o[1]+28,GOLD,22);
 if(f>.9){polygon(c,[a,p,b],CYAN,.16);line(c,a,p,WHITE,4);line(c,b,p,WHITE,4);dot(c,p,7);angle(c,a,p,b,{right:true,radius:38});label(c,'C',p[0],p[1]-23,GOLD);label(c,'∠ACB = 90°',500,510,GOLD,36);}
}
export const PLANAR_DURATIONS=Object.freeze({circle:20,semicircle:18,pythagoras:18,altitude:18,thales:18});
export function drawPlanarFrame(c,w,h,kind,time){
 c.clearRect(0,0,w,h);c.save();c.scale(w/W,h/H);c.lineJoin='round';c.shadowColor='#46d6ee';c.shadowBlur=3;
 const duration=PLANAR_DURATIONS[kind]||17,t=((time%duration)+duration)%duration;
 if(POLYGONS[kind])polygonFrame(c,kind,t);else if(kind==='circle'||kind==='semicircle')circleFrame(c,kind==='semicircle',t);else if(kind==='pythagoras')pythagorasFrame(c,t);else if(kind==='altitude')altitudeFrame(c,t);else if(kind==='thales')thalesFrame(c,t);
 c.restore();
}
// Echte ebene Flächen: nur Dreiecks-Meshes innerhalb der mathematischen
// Kontur, keine Trägerkarte, Textur, Extrusion oder seitlichen Wände.
// Alle Geometrie-Vertices liegen exakt auf z = 0; beidseitig sichtbar.
export function makeFlatFigure(kind,maxWidth=.72,maxHeight=.42){
 const colors={rectangle:0x68c9e6,square:0xf6c777,equilateral:0xabe6a8,isosceles:0xed9991,circle:0xac9fe8,semicircle:0x67d5c7,quadrilateral:0xe5b277,pythagoras:0x6fcaff,altitude:0xf3b766,thales:0xdf9cf1};
 const pts=POLYGONS[kind]||(kind==='pythagoras'?[[0,0],[4,0],[0,-3]]:kind==='altitude'?altitudeGeometry().triangle:null);
 const contour=new T.Shape();
 if(pts){pts.forEach(([x,y],i)=>i?contour.lineTo(x,-y):contour.moveTo(x,-y));contour.closePath();}
 else if(kind==='circle'){contour.absarc(0,0,1,0,TAU,false);contour.closePath();}
 else if(kind==='semicircle'||kind==='thales'){contour.absarc(0,0,1,0,PI,false);contour.closePath();}
 else throw Error('Unbekannte ebene Figur: '+kind);
 const geometry=new T.ShapeGeometry(contour,64);
 geometry.computeBoundingBox();
 const size=geometry.boundingBox.getSize(new T.Vector3()),center=geometry.boundingBox.getCenter(new T.Vector3());
 geometry.translate(-center.x,-center.y,0);
 const factor=Math.min(maxWidth/size.x,maxHeight/size.y);
 geometry.scale(factor,factor,1);geometry.computeBoundingBox();geometry.computeBoundingSphere();
 const face=new T.Mesh(geometry,new T.MeshBasicMaterial({color:colors[kind],side:T.DoubleSide,toneMapped:false}));
 face.userData.flatFigure=kind;
 return face;
}
export function makePlanarModel(kind,width=5.3,height=3.31){
 const root=ghost(new T.Group()),canvas=document.createElement('canvas');canvas.width=1600;canvas.height=1000;const c=canvas.getContext('2d'),tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter;tex.generateMipmaps=false;
 const plane=glow(mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false,side:T.FrontSide})));root.add(plane);const back=mesh(plane.geometry,plane.material);back.rotation.y=PI;glow(back);root.add(back);
 let last=-1;const update=t=>{const f=Math.floor(t*24);if(f===last)return;last=f;drawPlanarFrame(c,canvas.width,canvas.height,kind,t);tex.needsUpdate=true;};update(0);
 return {root,planar:true,update,dispose(){tex.dispose();plane.geometry.dispose();plane.material.dispose();root.removeFromParent();}};
}
