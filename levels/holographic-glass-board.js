import * as T from '../vendor/three.module.min.js';
import {V,ghost,decor,glow,mesh,lightMat,studioMap,ghostCarry,clipLine} from './hologram-visuals.js';
const W=2048,H=1024,BW=5.0,BH=2.50;
const KINDS=[
 {id:'curve',name:'Geschwungene Linie',detail:'Nicht geradlinig',color:0x77f5ff},
 {id:'line',name:'Gerade g',detail:'In beide Richtungen unbegrenzt',color:0x6befff},
 {id:'ray',name:'Strahl AB',detail:'Anfang A, kein Ende',color:0xffd286},
 {id:'segment',name:'Strecke AB',detail:'Anfang A und Ende B',color:0xb2f4bc}
];
export const GRAPH_FUNCTIONS={
 linear:{label:'Linear',formula:'y = 0,6x + 1',fn:x=>.6*x+1},
 quadratic:{label:'Quadratisch',formula:'y = 0,3x² − 2',fn:x=>.3*x*x-2},
 trig:{label:'Trigonometrisch',formula:'y = 2 sin(x)',fn:x=>2*Math.sin(x)},
 exp:{label:'Exponentiell',formula:'y = 1,6ˣ',fn:x=>1.6**x}
};
const css=n=>'#'+n.toString(16).padStart(6,'0');
const ease=t=>t*t*(3-2*t);
function label(c,s,x,y,size=30,col='#e3fcff',align='left'){c.font='500 '+size+'px system-ui,sans-serif';c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);}
function path(c,points,color,width=5){c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.beginPath();for(let i=0;i<points.length;i++){const [x,y]=points[i];i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();}
function dot(c,x,y,col='#ffe0a0',r=9){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();}
function arrow(c,x,y,dir,color){path(c,[[x-17*dir,y-10],[x,y],[x-17*dir,y+10]],color,4);}
function grid(c,rect,range,step=.5){
 const {x,y,w,h}=rect,{xmin,xmax,ymin,ymax}=range,px=n=>x+(n-xmin)/(xmax-xmin)*w,py=n=>y+h-(n-ymin)/(ymax-ymin)*h;
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
 for(let n=Math.ceil(xmin/step)*step;n<=xmax+.0001;n+=step)path(c,[[px(n),y],[px(n),y+h]],Math.abs(n%1)<.001?'#3c7a86':'#234b58',1.3);
 for(let n=Math.ceil(ymin/step)*step;n<=ymax+.0001;n+=step)path(c,[[x,py(n)],[x+w,py(n)]],Math.abs(n%1)<.001?'#3c7a86':'#234b58',1.3);
 path(c,[[x,py(0)],[x+w,py(0)]],'#b0dce4',3);path(c,[[px(0),y],[px(0),y+h]],'#b0dce4',3);
 for(let i=Math.ceil(xmin);i<=xmax;i++)if(i!==0)label(c,String(i),px(i),py(0)+20,21,'#c6e3e7','center');
 for(let i=Math.ceil(ymin);i<=ymax;i++)if(i!==0)label(c,String(i),px(0)-12,py(i),21,'#c6e3e7','right');
 label(c,'x',x+w-17,py(0)-19,23);label(c,'y',px(0)+17,y+15,23);c.restore();return {px,py};
}
export class HolographicGlassBoard {
 constructor(engine,{position=V(-5.2,2.0,4.6),yaw=Math.PI,scale=1}={}){
  this.engine=engine;this.time=0;this.active='linear';this.function=GRAPH_FUNCTIONS.linear;this.progress=0;this.dirty=true;this.items=[];this.controls=[];this.mode='geometry';
  const root=this.root=ghost(new T.Group());root.name='Holografische Glaswandtafel';root.position.copy(position);root.rotation.y=yaw;root.scale.setScalar(scale);engine.add(root,{solid:false});
  this.env=studioMap();
  const glass=decor(mesh(new T.BoxGeometry(BW,BH,.048),new T.MeshPhysicalMaterial({color:0xc7eef5,transmission:.92,ior:1.52,roughness:.08,thickness:.15,envMap:this.env,envMapIntensity:1.5,attenuationColor:new T.Color(0xb3eaff),attenuationDistance:2.2,metalness:0,transparent:true,opacity:1,depthWrite:false})));root.add(glass);
  const edges=glow(decor(new T.LineSegments(new T.EdgesGeometry(glass.geometry),new T.LineBasicMaterial({color:0x69d9ee,toneMapped:false,transparent:true,opacity:.92}))));root.add(edges);
  for(const sx of [-1,1])for(const sy of [-1,1]){const corner=glow(decor(mesh(new T.SphereGeometry(.028,12,8),lightMat(0xd6ffff),sx*BW/2,sy*BH/2,.038)));root.add(corner);}
  // Scharfes transparentes Leuchtbild mit separater Alpha-Maske, keine
  // rechteckige Hintergrundtextur. Das Glas bleibt tatsächlich durchsehbar.
  this.canvas=document.createElement('canvas');this.canvas.width=W;this.canvas.height=H;this.c=this.canvas.getContext('2d');
  this.mask=document.createElement('canvas');this.mask.width=W;this.mask.height=H;this.mc=this.mask.getContext('2d');
  this.tex=new T.CanvasTexture(this.canvas);this.tex.colorSpace=T.SRGBColorSpace;this.tex.anisotropy=8;this.alpha=new T.CanvasTexture(this.mask);this.alpha.anisotropy=8;
  const ink=glow(decor(mesh(new T.PlaneGeometry(BW,BH),new T.MeshStandardMaterial({map:this.tex,emissive:0xffffff,emissiveMap:this.tex,emissiveIntensity:1.25,alphaMap:this.alpha,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,side:T.FrontSide,roughness:1}),0,0,.035)));ink.renderOrder=12;root.add(ink);
  KINDS.forEach((kind,i)=>this.makeItem(kind,i));
  Object.keys(GRAPH_FUNCTIONS).forEach((id,i)=>this.control(1460,568+i*104,495,88,'Graph: '+GRAPH_FUNCTIONS[id].label,()=>{this.active=id;this.drawFunction(GRAPH_FUNCTIONS[id].fn,{label:GRAPH_FUNCTIONS[id].formula});}));
  this.geometryControls=this.controls.slice();this.render();
 }
 pos(x,y,z=.055){return V((x/W-.5)*BW,(.5-y/H)*BH,z);}
 control(x,y,w,h,hint,click){
  const hit=ghost(mesh(new T.PlaneGeometry(w/W*BW,h/H*BH),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false,side:T.FrontSide})));hit.position.copy(this.pos(x+w/2,y+h/2,.055));this.root.add(hit);
  this.engine.register(hit,{solid:false,interactive:true,hoverHint:hint,onClick:click});this.controls.push(hit);return hit;
 }
 makeItem(spec,i){
  const e=this.engine,home=this.pos(292+i*488,309,.08),root=ghost(new T.Group());root.name='Hologramm · '+spec.name;root.visible=false;e.add(root,{solid:false});
  const handle=glow(mesh(new T.SphereGeometry(.045,16,10),lightMat(0xc7fcff,.85)));handle.visible=spec.id==='curve';root.add(handle);
  const halo=glow(decor(mesh(new T.TorusGeometry(.095,.008,8,32),lightMat(spec.color,.75))));root.add(halo);
  const proxy=decor(mesh(new T.SphereGeometry(.16,8,6),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false})));root.add(proxy);
  const visual=decor(new T.Group());visual.visible=false;e.add(visual,{solid:false});
  const mat=lightMat(spec.color,.90),soft=lightMat(spec.color,.12),core=glow(decor(mesh(new T.CylinderGeometry(.012,.012,1,12),mat))),outer=glow(decor(mesh(new T.CylinderGeometry(.045,.045,1,12),soft)));
  const start=glow(decor(mesh(new T.SphereGeometry(.037,16,12),lightMat(0xffdf9e)))),end=glow(decor(mesh(new T.SphereGeometry(.037,16,12),lightMat(0xffdf9e))));visual.add(core,outer,start,end);
  if(spec.id==='curve'){
   const pts=Array.from({length:65},(_,k)=>{const x=k/64*1.8-.9;return V(x,.25*Math.sin(x*3.5),0);});
   for(const [r,m] of [[.012,mat],[.038,soft]])root.add(glow(decor(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),64,r,8,false),m))));
  }
  const item={...spec,root,visual,core,outer,start,end,home,i,returning:false,active:false};
  const carry=ghostCarry(e,root,{boundsMesh:proxy,hint:spec.name+' greifen',release:()=>this.returnItem(item)});
  item.carry=carry;this.items.push(item);
  this.control(52+i*488,142,462,322,spec.name+' · greifen und drehen',()=>{
   if(item.active||item.returning)return;
   root.position.copy(this.root.localToWorld(home.clone()));root.quaternion.copy(this.root.quaternion);root.visible=true;root.scale.setScalar(1);visual.visible=spec.id!=='curve';item.active=true;item.beamFactor=1;this.dirty=true;
   carry.grab();if(e.held!==root){this.returnItem(item);return;}
   this.updateItem(item,0);
  });
 }
 returnItem(item){
  if(!item.active||item.returning)return;item.returning=true;item.elapsed=0;item.from=item.root.position.clone();item.fromQ=item.root.quaternion.clone();item.beamFactor=1;
 }
 updateItem(item,dt){
  const {root,visual}=item;item.carry.update(dt);
  if(item.active&&!item.returning&&this.engine.held!==root)this.returnItem(item);
  if(item.returning){
   item.elapsed+=dt;const p=Math.min(1,item.elapsed/.38),k=ease(p),target=this.root.localToWorld(item.home.clone());
   root.position.lerpVectors(item.from,target,k);root.quaternion.slerpQuaternions(item.fromQ,this.root.quaternion,k);root.scale.setScalar(1-.78*k);item.beamFactor=1-k;
   if(p===1){item.active=false;item.returning=false;root.visible=false;visual.visible=false;this.dirty=true;return;}
  }
  if(!item.active||item.id==='curve')return;
  const o=root.position.clone(),d=V(1,0,0).applyQuaternion(root.quaternion).normalize(),s=item.beamFactor??1;
  const bounds=this.engine.roomLimits();bounds.expandByScalar(.10);
  let ab=item.id==='segment'?[o.clone().addScaledVector(d,-.85),o.clone().addScaledVector(d,.85)]:clipLine(o,d,bounds,item.id==='ray');
  if(!ab){visual.visible=false;return;}visual.visible=true;
  const [a,b]=ab.map(p=>p.lerp(o,1-s)),diff=b.clone().sub(a),mid=a.clone().add(b).multiplyScalar(.5);
  for(const beam of [item.core,item.outer]){beam.position.copy(mid);beam.scale.set(1,Math.max(.0001,diff.length()),1);beam.quaternion.setFromUnitVectors(V(0,1,0),diff.clone().normalize());}
  item.start.visible=item.id!=='line';item.end.visible=item.id==='segment';item.start.position.copy(a);item.end.position.copy(b);
 }
 drawFunction(fn,{label:formula='y = f(x)',range={xmin:-5,xmax:5,ymin:-3,ymax:3}}={}){
  if(typeof fn!=='function'||!(range.xmax>range.xmin&&range.ymax>range.ymin))throw new TypeError('Funktion und Wertebereich angeben');
  this.function={fn,formula,range};this.progress=0;this.dirty=true;
 }
 drawPoint(x,y,name='P'){this.annotations??=[];this.annotations.push({type:'point',x,y,name});this.dirty=true;}
 drawGeometry(kind,a,b,name=''){if(!['segment','ray','line'].includes(kind))throw new Error('Unbekanntes Element');this.annotations??=[];this.annotations.push({type:kind,a,b,name});this.dirty=true;}
 drawAngle(vertex,a,b,name='α'){this.annotations??=[];this.annotations.push({type:'angle',vertex,a,b,name});this.dirty=true;}
 clearAnnotations(){this.annotations=[];this.dirty=true;}
 setLesson(lesson){
  this.lesson=lesson;this.modeButton=this.control(1650,8,348,77,'Glastafel · Ansicht wechseln',()=>this.setMode(this.mode==='lesson'?'geometry':'lesson'));
  this.setMode('lesson');
 }
 setMode(mode){
  this.mode=mode;this.geometryControls.forEach(o=>o.visible=mode==='geometry');
  if(this.lesson){this.lesson.focus=-1;this.lesson.refreshControls();}
  this.dirty=true;
 }
 render(){
  if(this.mode==='lesson'&&this.lesson)this.lesson.render(this.c);else this.renderGeometry();
  if(this.lesson){
   const c=this.c;c.strokeStyle='#90c6d1';c.lineWidth=2;c.strokeRect(1650,8,348,77);
   label(c,this.mode==='lesson'?'Geometrie →':'Zahlenaufgabe →',1824,48,27,'#e0f8ff','center');
  }
  const m=this.mc;m.clearRect(0,0,W,H);m.drawImage(this.canvas,0,0);m.globalCompositeOperation='source-in';m.fillStyle='white';m.fillRect(0,0,W,H);m.globalCompositeOperation='destination-over';m.fillStyle='black';m.fillRect(0,0,W,H);m.globalCompositeOperation='source-over';this.tex.needsUpdate=this.alpha.needsUpdate=true;this.dirty=false;
 }
 renderGeometry(){
  const c=this.c;c.clearRect(0,0,W,H);label(c,'GEOMETRIE  /  2D–3D',52,50,45,'#dcfcff');label(c,'Greife eine Linie, drehe sie mit Q/E, R/F, T/G und lasse sie wieder los.',52,107,29,'#c6eaf0');
  this.items.forEach((item,i)=>{
   const x=52+i*488,mid=x+231,col=css(item.color);
   c.strokeStyle='#4f98a5';c.lineWidth=2;c.strokeRect(x,142,462,322);
   label(c,item.name,mid,180,34,'#e9ffff','center');label(c,item.detail,mid,426,24,'#b8dce3','center');
   if(item.active){label(c,'IM RAUM',mid,309,28,'#89c6cd','center');return;}
   const a=x+65,b=x+397,y=305;
   if(item.id==='curve'){path(c,Array.from({length:80},(_,i)=>[a+(b-a)*i/79,y+42*Math.sin(i/79*2.8*Math.PI)]),col,6);}
   else{path(c,[[a,y],[b,y]],col,6);if(item.id==='line'){arrow(c,a,y,-1,col);arrow(c,b,y,1,col);}else{dot(c,a,y);label(c,'A',a,y-37,29,'#ffdf9e','center');if(item.id==='ray')arrow(c,b,y,1,col);else{dot(c,b,y);label(c,'B',b,y-37,29,'#ffdf9e','center');}}}
  });
  label(c,'KOORDINATENSYSTEM & FUNKTIONEN',52,520,30,'#d6f8ff');label(c,this.function.formula,1390,520,31,'#ffdf9e','right');
  const range=this.function.range||{xmin:-5,xmax:5,ymin:-3,ymax:3},aspect=(range.xmax-range.xmin)/(range.ymax-range.ymin),gw=Math.min(940,410*aspect),gh=gw/aspect,rect={x:56+(940-gw)/2,y:568+(410-gh)/2,w:gw,h:gh},{px,py}=grid(c,rect,range);c.save();c.beginPath();c.rect(rect.x,rect.y,rect.w,rect.h);c.clip();
  const samples=320,end=Math.floor(samples*this.progress);let last=null;
  for(let i=0;i<=end;i++){const x=range.xmin+(range.xmax-range.xmin)*i/samples,y=this.function.fn(x);const p=[px(x),py(y)];if(Number.isFinite(y)&&last&&Math.abs(p[1]-last[1])<rect.h*2)path(c,[last,p],'#87f7ff',5);last=Number.isFinite(y)?p:null;}
  // Grundelemente + Winkelbogen: kartesische Koordinaten, keine Pixelwerte.
  for(const a of this.annotations||[]){
   const xy=p=>[px(p[0]),py(p[1])];
   if(a.type==='point'){dot(c,px(a.x),py(a.y));label(c,a.name,px(a.x)+12,py(a.y)-13,25);}
   else if(a.type==='angle'){const o=a.vertex,d=Math.atan2(a.a[1]-o[1],a.a[0]-o[0]),q=Math.atan2(a.b[1]-o[1],a.b[0]-o[0]);let delta=q-d;while(delta<=-Math.PI)delta+=2*Math.PI;while(delta>Math.PI)delta-=2*Math.PI;const r=.65;path(c,[xy(a.a),xy(o),xy(a.b)],'#ffe0a0',4);path(c,Array.from({length:40},(_,i)=>xy([o[0]+r*Math.cos(d+delta*i/39),o[1]+r*Math.sin(d+delta*i/39)])),'#ffe0a0',3);const p=xy([o[0]+(r+.25)*Math.cos(d+delta/2),o[1]+(r+.25)*Math.sin(d+delta/2)]);label(c,a.name,p[0],p[1],24,'#ffe0a0');}
   else{const dx=a.b[0]-a.a[0],dy=a.b[1]-a.a[1];const l=a.type==='line'?-1000:0,r=a.type==='segment'?1:1000;path(c,[xy([a.a[0]+l*dx,a.a[1]+l*dy]),xy([a.a[0]+r*dx,a.a[1]+r*dy])],'#ffe0a0',4);if(a.type!=='line')dot(c,...xy(a.a));if(a.type==='segment')dot(c,...xy(a.b));if(a.name)label(c,a.name,...xy(a.a),23);}
  }c.restore();
  Object.entries(GRAPH_FUNCTIONS).forEach(([id,g],i)=>{const y=568+i*104;c.strokeStyle=this.active===id?'#93faff':'#426d79';c.lineWidth=this.active===id?3:1.5;c.strokeRect(1460,y,495,88);if(this.active===id){c.fillStyle='rgba(46,167,189,.16)';c.fillRect(1460,y,495,88);}label(c,g.label,1483,y+27,30);label(c,g.formula,1483,y+61,24,'#a4d6e1');});
  // Illustration mit echten Punkten, Schenkeln und Winkelbogen neben
  // dem Funktionsgraphen; gleiche Massstäbe auf beiden Koordinatenachsen.
  label(c,'PUNKT & WINKEL',1190,596,25,'#d6f8ff','center');
  const O=[1095,876],A=[1336,876],B=[1265,696];
  path(c,[A,O,B],'#ffde9d',5);dot(c,...O);dot(c,...A);dot(c,...B);
  label(c,'S',O[0]-16,O[1]+27,25,'#ffe0a0');label(c,'A',A[0]+8,A[1]+23,25,'#ffe0a0');label(c,'B',B[0]+10,B[1]-18,25,'#ffe0a0');
  const angle=Math.atan2(B[1]-O[1],B[0]-O[0]);path(c,Array.from({length:32},(_,i)=>[O[0]+75*Math.cos(angle*i/31),O[1]+75*Math.sin(angle*i/31)]),'#ffde9d',4);label(c,'α',1187,840,29,'#ffe0a0');
  label(c,'Punkt S · Scheitel',1190,960,22,'#b8dce3','center');
 }
 update(dt){this.time+=dt;for(const item of this.items)this.updateItem(item,dt);if(this.progress<1){this.progress=Math.min(1,this.progress+dt/.85);this.dirty=true;}if(this.dirty&&(this.time-(this.lastPaint||0)>.04||(!this.lesson&&this.progress===1))){this.render();this.lastPaint=this.time;}}
 dispose(){this.env.dispose();}
}
