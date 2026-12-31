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
// Ein Lerngegenstand pro Seite. Die Zahlenaufgaben sind weiterhin eigene Ansichten.
export const GLASS_PAGES=[
 ...KINDS.map(k=>({id:k.id,type:'element',name:k.name})),
 {id:'point',type:'point',name:'Punkt'},
 {id:'angle',type:'angle',name:'Winkel'},
 {id:'coordinates',type:'grid',name:'Koordinatensystem'},
 ...Object.entries(GRAPH_FUNCTIONS).map(([id,g])=>({id,type:'graph',name:g.label}))
];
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
  this.engine=engine;this.time=0;this.active='linear';this.function=GRAPH_FUNCTIONS.linear;this.progress=0;this.dirty=true;this.items=[];this.controls=[];this.mode='geometry';this.pageIndex=0;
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
  this.navPrevious=this.control(65,905,355,85,'Glastafel · vorherige Ansicht',()=>this.setPage(this.pageIndex-1));
  this.navNext=this.control(1628,905,355,85,'Glastafel · nächste Ansicht',()=>this.setPage(this.pageIndex+1));
  this.geometryControls=this.controls.slice();this.refreshGeometryControls();this.render();
 }
 pos(x,y,z=.055){return V((x/W-.5)*BW,(.5-y/H)*BH,z);}
 control(x,y,w,h,hint,click){
  const hit=ghost(mesh(new T.PlaneGeometry(w/W*BW,h/H*BH),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false,side:T.FrontSide})));hit.position.copy(this.pos(x+w/2,y+h/2,.055));this.root.add(hit);
  this.engine.register(hit,{solid:false,interactive:true,hoverHint:hint,onClick:click});this.controls.push(hit);return hit;
 }
 makeItem(spec,i){
  const e=this.engine,home=this.pos(1024,500,.08),root=ghost(new T.Group());root.name='Hologramm · '+spec.name;root.visible=false;e.add(root,{solid:false});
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
  item.hit=this.control(230,235,1588,505,spec.name+' · greifen und drehen',()=>{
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
  this.function={fn,formula,range};this.active='custom';this.pageIndex=GLASS_PAGES.findIndex(p=>p.type==='graph');this.mode='geometry';this.refreshGeometryControls();this.lesson?.refreshControls();this.progress=0;this.dirty=true;
 }
 showAnnotations(){if(!['grid','graph','point'].includes(this.page.type)||this.mode!=='geometry')this.setPage('coordinates');}
 drawPoint(x,y,name='P'){this.showAnnotations();this.annotations??=[];this.annotations.push({type:'point',x,y,name});this.dirty=true;}
 drawGeometry(kind,a,b,name=''){if(!['segment','ray','line'].includes(kind))throw new Error('Unbekanntes Element');this.showAnnotations();this.annotations??=[];this.annotations.push({type:kind,a,b,name});this.dirty=true;}
 drawAngle(vertex,a,b,name='α'){this.showAnnotations();this.annotations??=[];this.annotations.push({type:'angle',vertex,a,b,name});this.dirty=true;}
 clearAnnotations(){this.annotations=[];this.dirty=true;}
 setLesson(lesson){
  this.lesson=lesson;this.modeButton=this.control(1650,8,348,77,'Glastafel · Ansicht wechseln',()=>this.setMode(this.mode==='lesson'?'geometry':'lesson'));
  this.setMode('lesson');
 }
 get page(){return GLASS_PAGES[this.pageIndex];}
 setPage(id){
  const n=typeof id==='string'?GLASS_PAGES.findIndex(p=>p.id===id):id;
  if(!Number.isInteger(n)||typeof id==='string'&&n<0)return false;
  this.pageIndex=(n%GLASS_PAGES.length+GLASS_PAGES.length)%GLASS_PAGES.length;
  if(this.page.type==='graph'){this.active=this.page.id;this.function=GRAPH_FUNCTIONS[this.active];this.progress=0;}
  this.mode='geometry';this.refreshGeometryControls();this.lesson?.refreshControls();this.dirty=true;return true;
 }
 refreshGeometryControls(){
  const visible=this.mode==='geometry';this.geometryControls?.forEach(o=>o.visible=false);
  this.navPrevious.visible=this.navNext.visible=visible;
  for(const item of this.items)item.hit.visible=visible&&item.id===this.page.id;
 }
 setMode(mode){
  this.mode=mode;this.refreshGeometryControls();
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
  const c=this.c,p=this.page;c.clearRect(0,0,W,H);
  label(c,'GEOMETRIE  /  '+(p.type==='graph'?'FUNKTIONEN':p.type==='grid'?'KOORDINATEN':'GRUNDLAGEN'),66,53,27,'#a4cbd4');
  label(c,p.type==='graph'?this.function.formula:p.name,66,137,60,'#e5fdff');
  if(p.type==='element'){
   const item=this.items.find(i=>i.id===p.id),col=css(item.color);
   label(c,item.detail,66,218,35,'#b8dce3');
   const a=365,b=1683,y=500;
   if(item.active)label(c,'HOLOGRAMM IM RAUM',1024,y,45,'#89c6cd','center');
   else if(item.id==='curve')path(c,Array.from({length:100},(_,i)=>[a+(b-a)*i/99,y+125*Math.sin(i/99*2.8*Math.PI)]),col,10);
   else{
    path(c,[[a,y],[b,y]],col,10);
    if(item.id==='line'||item.id==='ray'){
     if(item.id==='line')path(c,[[a+35,y-20],[a,y],[a+35,y+20]],col,8);
     path(c,[[b-35,y-20],[b,y],[b-35,y+20]],col,8);
    }
    if(item.id!=='line'){dot(c,a,y,'#ffdf9e',15);label(c,'A',a,y-58,43,'#ffdf9e','center');}
    if(item.id==='segment'){dot(c,b,y,'#ffdf9e',15);label(c,'B',b,y-58,43,'#ffdf9e','center');}
   }
   label(c,'Anklicken, greifen und mit Q/E · R/F · T/G drehen.',1024,810,32,'#c6eaf0','center');
  }else if(p.type==='angle'){
   label(c,'Zwei Strahlen mit gemeinsamem Anfangspunkt S.',66,218,34,'#b8dce3');
   const O=[550,723],A=[1580,723],B=[1170,350];
   path(c,[A,O,B],'#ffde9d',9);dot(c,...O,'#ffe0a0',13);dot(c,...A,'#ffe0a0',10);dot(c,...B,'#ffe0a0',10);
   label(c,'S',O[0]-35,O[1]+40,39,'#ffe0a0');label(c,'A',A[0]+18,A[1]+35,39,'#ffe0a0');label(c,'B',B[0]+22,B[1]-22,39,'#ffe0a0');
   const angle=Math.atan2(B[1]-O[1],B[0]-O[0]);path(c,Array.from({length:48},(_,i)=>[O[0]+160*Math.cos(angle*i/47),O[1]+160*Math.sin(angle*i/47)]),'#ffde9d',6);label(c,'α',O[0]+196,O[1]-58,48,'#ffe0a0');
   label(c,'S ist der Scheitel des Winkels.',1024,830,30,'#b8dce3','center');
  }else{
   const range=p.type==='graph'?(this.function.range||{xmin:-5,xmax:5,ymin:-3,ymax:3}):{xmin:-5,xmax:5,ymin:-3,ymax:3};
   const aspect=(range.xmax-range.xmin)/(range.ymax-range.ymin),gw=Math.min(1530,630*aspect),gh=gw/aspect,rect={x:(W-gw)/2,y:230+(630-gh)/2,w:gw,h:gh},{px,py}=grid(c,rect,range);c.save();c.beginPath();c.rect(rect.x,rect.y,rect.w,rect.h);c.clip();
   if(p.type==='point'){dot(c,px(2),py(1),'#ffe0a0',13);label(c,'P (2 | 1)',px(2)+22,py(1)-24,32,'#ffe0a0');}
   if(p.type==='graph'){
    const samples=320,end=Math.floor(samples*this.progress);let last=null;
    for(let i=0;i<=end;i++){const x=range.xmin+(range.xmax-range.xmin)*i/samples,y=this.function.fn(x);const q=[px(x),py(y)];if(Number.isFinite(y)&&last&&Math.abs(q[1]-last[1])<rect.h*2)path(c,[last,q],'#87f7ff',7);last=Number.isFinite(y)?q:null;}
   }
  // Grundelemente + Winkelbogen: kartesische Koordinaten, keine Pixelwerte.
  for(const a of this.annotations||[]){
   const xy=p=>[px(p[0]),py(p[1])];
   if(a.type==='point'){dot(c,px(a.x),py(a.y));label(c,a.name,px(a.x)+12,py(a.y)-13,25);}
   else if(a.type==='angle'){const o=a.vertex,d=Math.atan2(a.a[1]-o[1],a.a[0]-o[0]),q=Math.atan2(a.b[1]-o[1],a.b[0]-o[0]);let delta=q-d;while(delta<=-Math.PI)delta+=2*Math.PI;while(delta>Math.PI)delta-=2*Math.PI;const r=.65;path(c,[xy(a.a),xy(o),xy(a.b)],'#ffe0a0',4);path(c,Array.from({length:40},(_,i)=>xy([o[0]+r*Math.cos(d+delta*i/39),o[1]+r*Math.sin(d+delta*i/39)])),'#ffe0a0',3);const p=xy([o[0]+(r+.25)*Math.cos(d+delta/2),o[1]+(r+.25)*Math.sin(d+delta/2)]);label(c,a.name,p[0],p[1],24,'#ffe0a0');}
   else{const dx=a.b[0]-a.a[0],dy=a.b[1]-a.a[1];const l=a.type==='line'?-1000:0,r=a.type==='segment'?1:1000;path(c,[xy([a.a[0]+l*dx,a.a[1]+l*dy]),xy([a.a[0]+r*dx,a.a[1]+r*dy])],'#ffe0a0',4);if(a.type!=='line')dot(c,...xy(a.a));if(a.type==='segment')dot(c,...xy(a.b));if(a.name)label(c,a.name,...xy(a.a),23);}
  }c.restore();

  }
  // Nur zwei Navigationsflächen; kein Raster aus vielen parallelen Themen.
  c.strokeStyle='#74aab7';c.lineWidth=2;
  c.strokeRect(65,905,355,85);c.strokeRect(1628,905,355,85);
  label(c,'‹  Zurück',242,947,34,'#ddfbff','center');label(c,'Weiter  ›',1805,947,34,'#ddfbff','center');
  label(c,(this.pageIndex+1)+' / '+GLASS_PAGES.length,1024,947,31,'#afd3dd','center');
 }
 update(dt){this.time+=dt;for(const item of this.items)this.updateItem(item,dt);if(this.progress<1){this.progress=Math.min(1,this.progress+dt/.85);this.dirty=true;}if(this.dirty&&(this.time-(this.lastPaint||0)>.04||(!this.lesson&&this.progress===1))){this.render();this.lastPaint=this.time;}}
 dispose(){this.env.dispose();}
}
