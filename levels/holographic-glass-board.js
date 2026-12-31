import * as T from '../vendor/three.module.min.js';
import {V,ghost,decor,glow,mesh,lightMat,studioMap,ghostCarry,clipLineInto,hudMaterial,grabMagic,HologramAudio} from './hologram-visuals.js';
const W=2048,H=1024,BW=5.0,BH=2.50;
const KINDS=[
 {id:'curve',name:'Geschwungene Linie',detail:'Eine Linie ist eine zusammenhängende Folge von Punkten; sie kann gekrümmt sein.',color:0x17f6ff},
 {id:'line',name:'Gerade g',detail:'Eine Gerade verläuft geradlinig und ist in beiden Richtungen unbegrenzt.',color:0x27eaff},
 {id:'ray',name:'Strahl AB',detail:'Ein Strahl beginnt in A, verläuft durch B und ist in dieser Richtung unbegrenzt.',color:0xffcd36},
 {id:'segment',name:'Strecke AB',detail:'Eine Strecke ist der geradlinige, begrenzte Teil zwischen A und B.',color:0x3dffc0}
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
 {id:'perpendicular',type:'relation',name:'Rechtwinklig / senkrecht'},
 {id:'parallel',type:'relation',name:'Parallel'}
];
const CUSTOM_GRAPH={id:'custom',type:'graph',name:'Funktion'};
const POINT_X=1234,POINT_Y=440;
const css=n=>'#'+n.toString(16).padStart(6,'0');
const ease=t=>t*t*(3-2*t);
function label(c,s,x,y,size=30,col='#e3fcff',align='left'){c.save();c.font=(size>=40?'650 ':'500 ')+size+'px system-ui,sans-serif';c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.shadowColor=col;c.shadowBlur=size>=35?5:2;c.fillText(s,x,y);c.restore();}
function path(c,points,color,width=5){c.save();c.strokeStyle=color;c.lineWidth=width;c.shadowColor=color;c.shadowBlur=width>=4?7:0;c.lineCap='round';c.lineJoin='round';c.beginPath();for(let i=0;i<points.length;i++){const [x,y]=points[i];i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();c.restore();}
function dot(c,x,y,col='#ffe0a0',r=9){c.save();c.fillStyle=col;c.shadowColor=col;c.shadowBlur=12;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();c.restore();}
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
  this.engine=engine;this.time=0;this.active='linear';this.function=GRAPH_FUNCTIONS.linear;this.progress=0;this.dirty=true;this.items=[];this.controls=[];this.mode='geometry';this.pageIndex=0;this.customPage=false;this.audio=new HologramAudio(engine.audio);this.bounds=engine.roomLimits().expandByScalar(.10);this.scratch={origin:V(),dir:V(),a:V(),b:V(),diff:V(),mid:V(),axis:V(0,1,0),target:V(),relationOrigin:V(),relationDir:V(),offset:V()};
  const root=this.root=ghost(new T.Group());root.name='Holografische Glaswandtafel';root.position.copy(position);root.rotation.y=yaw;root.scale.setScalar(scale);engine.add(root,{solid:false});
  this.env=studioMap();
  const glass=decor(mesh(new T.BoxGeometry(BW,BH,.048),new T.MeshPhysicalMaterial({color:0x9ccde8,transmission:0,ior:1.52,roughness:.08,clearcoat:.9,envMap:this.env,envMapIntensity:1.15,metalness:0,transparent:true,opacity:.22,depthWrite:false,forceSinglePass:true})));root.add(glass);
  const edges=glow(decor(new T.LineSegments(new T.EdgesGeometry(glass.geometry),new T.LineBasicMaterial({color:0x69d9ee,toneMapped:false,transparent:true,opacity:.92}))));root.add(edges);
  this.hud=decor(mesh(new T.PlaneGeometry(BW,BH),hudMaterial(),0,0,.031));this.hud.renderOrder=11;root.add(this.hud);
  this.magic=grabMagic();engine.add(this.magic.burst,{solid:false});engine.add(this.magic.trail,{solid:false});this.magicItem=null;
  // Scharfes transparentes Leuchtbild mit separater Alpha-Maske, keine
  // rechteckige Hintergrundtextur. Das Glas bleibt tatsächlich durchsehbar.
  this.canvas=document.createElement('canvas');this.canvas.width=W;this.canvas.height=H;this.c=this.canvas.getContext('2d');
  this.mask=document.createElement('canvas');this.mask.width=W;this.mask.height=H;this.mc=this.mask.getContext('2d');
  this.tex=new T.CanvasTexture(this.canvas);this.tex.colorSpace=T.SRGBColorSpace;this.tex.anisotropy=8;this.alpha=new T.CanvasTexture(this.mask);this.alpha.anisotropy=8;
  const ink=glow(decor(mesh(new T.PlaneGeometry(BW,BH),new T.MeshStandardMaterial({map:this.tex,emissive:0xffffff,emissiveMap:this.tex,emissiveIntensity:1.12,alphaMap:this.alpha,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,side:T.FrontSide,roughness:1}),0,0,.035)));ink.renderOrder=12;root.add(ink);
  KINDS.forEach((kind,i)=>this.makeItem(kind,i));this.makeItem({id:'point',name:'Punkt P',color:0xffd45b},4);this.makeItem({id:'perpendicular',name:'Senkrechte Geraden',color:0x27eaff},5);this.makeItem({id:'parallel',name:'Parallele Geraden',color:0x27eaff},6);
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
  const e=this.engine,home=spec.id==='point'?this.pos(POINT_X,POINT_Y,.08):this.pos(1024,spec.id==='perpendicular'?565:spec.id==='parallel'?550:500,.08),root=ghost(new T.Group());root.name='Hologramm · '+spec.name;root.visible=false;e.add(root,{solid:false});
  const handle=glow(mesh(new T.SphereGeometry(.045,16,10),lightMat(0xc7fcff,.85)));handle.visible=spec.id==='curve';root.add(handle);
  const halo=glow(decor(mesh(new T.TorusGeometry(.095,.008,8,32),lightMat(spec.color,.75))));halo.visible=spec.id!=='point';root.add(halo);
  const proxy=decor(mesh(new T.SphereGeometry(.16,8,6),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false})));root.add(proxy);
  const visual=decor(new T.Group());visual.visible=false;e.add(visual,{solid:false});
  const mat=new T.MeshStandardMaterial({color:spec.color,emissive:spec.color,emissiveIntensity:1.1,roughness:1,transparent:true,opacity:.95,depthWrite:false}),soft=lightMat(spec.color,.17),core=glow(decor(mesh(new T.CylinderGeometry(.012,.012,1,12),mat))),outer=glow(decor(mesh(new T.CylinderGeometry(.045,.045,1,12),soft)));
  const start=glow(decor(mesh(new T.SphereGeometry(.037,16,12),lightMat(0xffdf9e)))),end=glow(decor(mesh(new T.SphereGeometry(.037,16,12),lightMat(0xffdf9e))));visual.add(core,outer,start,end);
  if(spec.id==='curve'){
   const pts=Array.from({length:65},(_,k)=>{const x=k/64*1.8-.9;return V(x,.25*Math.sin(x*3.5),0);});
   for(const [r,m] of [[.012,mat],[.038,soft]])root.add(glow(decor(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),64,r,8,false),m))));
  }
  if(spec.id==='point'){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.33,0,0,.33,0,0,0,-.33,0,0,.33,0,0,0,-.33,0,0,.33],3));
   g.setAttribute('color',new T.Float32BufferAttribute([.22,1,1,.22,1,1,.26,.95,.72,.26,.95,.72,.69,.64,1,.69,.64,1],3));
   const axes=glow(decor(new T.LineSegments(g,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.94,depthWrite:false,toneMapped:false}))));root.add(axes);
   const gold=glow(decor(mesh(new T.SphereGeometry(.034,16,10),new T.MeshStandardMaterial({color:0xffd45b,emissive:0xffbd24,emissiveIntensity:2.1,roughness:1,depthWrite:false}))));
   root.add(gold);const haloPoint=glow(decor(mesh(new T.SphereGeometry(.080,12,8),lightMat(0xffcb32,.18))));root.add(haloPoint);mat.emissiveIntensity=1.1;
  }
  const relation=spec.id==='perpendicular'||spec.id==='parallel';let relationBeams=null;
  if(relation){
   start.visible=end.visible=false;
   const secondMat=spec.id==='perpendicular'?new T.MeshStandardMaterial({color:0xffd45b,emissive:0xffcf54,emissiveIntensity:1.6,transparent:true,opacity:.95,depthWrite:false}):mat;
   const secondCore=glow(decor(mesh(new T.CylinderGeometry(.012,.012,1,12),secondMat))),secondOuter=glow(decor(mesh(new T.CylinderGeometry(.045,.045,1,12),spec.id==='perpendicular'?lightMat(0xffd45b,.17):soft)));
   visual.add(secondCore,secondOuter);relationBeams=[[core,outer],[secondCore,secondOuter]];
   if(spec.id==='perpendicular'){
    // Schweizer Winkelzeichen: Viertelkreisbogen und Punkt im rechten Winkel.
    // Auf der lokalen XY-Ebene bleiben die Schenkel exakt orthogonal, auch bei Perspektivverkürzung.
    const arc=Array.from({length:33},(_,j)=>V(.34*Math.cos(j*Math.PI/64),.34*Math.sin(j*Math.PI/64),0));
    root.add(glow(decor(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(arc),32,.007,7,false),lightMat(0xffda65)))));
    root.add(glow(decor(mesh(new T.SphereGeometry(.026,12,10),lightMat(0xffe481)))));
    root.children.at(-1).position.set(.13,.13,0);
   }else{
    // Markierung beider paralleler Linien am Griff (gleiche Pfeilzeichen).
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.055,.23,0,.045,.30,0,.045,.30,0,-.055,.37,0,-.055,-.37,0,.045,-.30,0,.045,-.30,0,-.055,-.23,0],3));
    root.add(glow(decor(new T.LineSegments(g,new T.LineBasicMaterial({color:0xffdf63,toneMapped:false,depthWrite:false})))));
   }
  }
  const item={...spec,root,visual,core,outer,start,end,mat,home,i,relationBeams,returning:false,active:false,from:V(),fromQ:new T.Quaternion(),target:V()};
  const carry=ghostCarry(e,root,{boundsMesh:proxy,hint:spec.name+' greifen',release:()=>this.returnItem(item)});
  item.carry=carry;this.items.push(item);
  const isPoint=spec.id==='point';const rect=isPoint?[POINT_X-100,POINT_Y-80,200,160]:relation?[320,280,1408,540]:[230,235,1588,505];
  item.hit=this.control(...rect,spec.name+' · greifen und drehen',()=>{
   if(item.active||item.returning)return;
   root.position.copy(this.root.localToWorld(home.clone()));root.quaternion.copy(this.root.quaternion);root.visible=true;root.scale.setScalar(1);visual.visible=spec.id!=='curve'&&!isPoint;item.active=true;item.beamFactor=1;this.dirty=true;
   carry.grab();if(e.held!==root){this.returnItem(item);return;}
   this.magicItem=item;this.magic.start(root.position);this.audio.start();this.updateItem(item,0);
  });
 }
 returnItem(item){
  if(!item.active||item.returning)return;item.returning=true;item.elapsed=0;item.from.copy(item.root.position);item.fromQ.copy(item.root.quaternion);item.beamFactor=1;this.audio.stop();
 }
 updateItem(item,dt){
  const {root,visual}=item;item.carry.update(dt);
  if(item.active&&!item.returning&&this.engine.held!==root)this.returnItem(item);
  if(item.returning){
   item.elapsed+=dt;const p=Math.min(1,item.elapsed/.38),k=ease(p),target=this.root.localToWorld(item.target.copy(item.home));
   root.position.lerpVectors(item.from,target,k);root.quaternion.slerpQuaternions(item.fromQ,this.root.quaternion,k);root.scale.setScalar(1-.78*k);item.beamFactor=1-k;
   if(p===1){item.active=false;item.returning=false;root.visible=false;visual.visible=false;this.dirty=true;return;}
  }
  if(!item.active)return;item.mat.emissiveIntensity+=( (item.returning?1.1:1.85)-item.mat.emissiveIntensity)*Math.min(1,dt*10);
  if(item.id==='curve'||item.id==='point')return;
  if(item.relationBeams){
   const q=this.scratch,parallel=item.id==='parallel',factor=item.beamFactor??1;
   for(let i=0;i<2;i++){
    const o=q.relationOrigin.copy(root.position),d=q.relationDir.set(i===1&&!parallel?0:1,i===1&&!parallel?1:0,0).applyQuaternion(root.quaternion).normalize();
    if(parallel)o.add(q.offset.set(0,i===0?.30:-.30,0).applyQuaternion(root.quaternion));
    const ok=clipLineInto(o,d,this.bounds,false,q.a,q.b);const beams=item.relationBeams[i];
    for(const beam of beams)beam.visible=ok;
    if(!ok)continue;
    q.a.lerp(root.position,1-factor);q.b.lerp(root.position,1-factor);
    q.diff.copy(q.b).sub(q.a);const len=Math.max(.0001,q.diff.length());q.diff.normalize();q.mid.copy(q.a).add(q.b).multiplyScalar(.5);
    for(const beam of beams){beam.position.copy(q.mid);beam.scale.set(1,len,1);beam.quaternion.setFromUnitVectors(q.axis,q.diff);}
   }
   return;
  }
  const q=this.scratch,o=q.origin.copy(root.position),d=q.dir.set(1,0,0).applyQuaternion(root.quaternion).normalize(),s=item.beamFactor??1,a=q.a,b=q.b;
  if(item.id==='segment'){a.copy(o).addScaledVector(d,-.85);b.copy(o).addScaledVector(d,.85);}
  else if(!clipLineInto(o,d,this.bounds,item.id==='ray',a,b)){visual.visible=false;return;}visual.visible=true;
  a.lerp(o,1-s);b.lerp(o,1-s);const diff=q.diff.copy(b).sub(a),mid=q.mid.copy(a).add(b).multiplyScalar(.5),len=Math.max(.0001,diff.length());diff.normalize();
  for(const beam of [item.core,item.outer]){beam.position.copy(mid);beam.scale.set(1,len,1);beam.quaternion.setFromUnitVectors(q.axis,diff);}
  item.start.visible=item.id!=='line';item.end.visible=item.id==='segment';item.start.position.copy(a);item.end.position.copy(b);
 }
 drawFunction(fn,{label:formula='y = f(x)',range={xmin:-5,xmax:5,ymin:-3,ymax:3}}={}){
  if(typeof fn!=='function'||!(range.xmax>range.xmin&&range.ymax>range.ymin))throw new TypeError('Funktion und Wertebereich angeben');
  this.function={fn,formula,range};this.active='custom';this.customPage=true;this.pageIndex=GLASS_PAGES.findIndex(p=>p.id==='coordinates');this.mode='geometry';this.refreshGeometryControls();this.lesson?.refreshControls();this.progress=0;this.dirty=true;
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
 get page(){return this.customPage?CUSTOM_GRAPH:GLASS_PAGES[this.pageIndex];}
 setPage(id){
  const n=typeof id==='string'?GLASS_PAGES.findIndex(p=>p.id===id):id;
  if(!Number.isInteger(n)||typeof id==='string'&&n<0)return false;
  this.customPage=false;this.pageIndex=(n%GLASS_PAGES.length+GLASS_PAGES.length)%GLASS_PAGES.length;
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
   label(c,item.detail,66,218,33,'#b7f4ff');
   const a=365,b=1683,y=500;
   if(item.active)label(c,'HOLOGRAMM IM RAUM',1024,y,45,'#89c6cd','center');
   else if(item.id==='curve')path(c,Array.from({length:100},(_,i)=>[a+(b-a)*i/99,y+125*Math.sin(i/99*2.8*Math.PI)]),col,10);
   else{
    path(c,[[a,y],[b,y]],col,10);
    if(item.id==='line'||item.id==='ray'){
     if(item.id==='line')path(c,[[a+35,y-20],[a,y],[a+35,y+20]],col,8);
     path(c,[[b-35,y-20],[b,y],[b-35,y+20]],col,8);
    }
    if(item.id!=='line'){dot(c,a,y,'#ffd94c',15);label(c,'A',a,y-58,43,'#ffe36a','center');}
    if(item.id==='ray'){const px=1130;dot(c,px,y,'#ffd94c',10);label(c,'B',px,y-57,43,'#ffe36a','center');}
    if(item.id==='segment'){dot(c,b,y,'#ffdf9e',15);label(c,'B',b,y-58,43,'#ffdf9e','center');}
   }
   label(c,'Anklicken, greifen und mit Q/E · R/F · T/G drehen.',1024,810,32,'#c6eaf0','center');
  }else if(p.type==='angle'){
   label(c,'Ein Winkel wird von zwei Strahlen mit gemeinsamem Anfangspunkt S gebildet.',66,218,34,'#b8dce3');
   const O=[550,723],A=[1580,723],B=[1170,350];
   path(c,[A,O,B],'#ffde9d',9);dot(c,...O,'#ffe0a0',13);dot(c,...A,'#ffe0a0',10);dot(c,...B,'#ffe0a0',10);
   label(c,'S',O[0]-35,O[1]+40,39,'#ffe0a0');label(c,'A',A[0]+18,A[1]+35,39,'#ffe0a0');label(c,'B',B[0]+22,B[1]-22,39,'#ffe0a0');
   const angle=Math.atan2(B[1]-O[1],B[0]-O[0]);path(c,Array.from({length:48},(_,i)=>[O[0]+160*Math.cos(angle*i/47),O[1]+160*Math.sin(angle*i/47)]),'#ffde9d',6);label(c,'α',O[0]+196,O[1]-58,48,'#ffe0a0');
   label(c,'S ist der Scheitel des Winkels.',1024,830,30,'#b8dce3','center');
  }else if(p.type==='relation'){
   const right=p.id==='perpendicular';label(c,right?'Zwei Geraden sind senkrecht, wenn sie sich im Winkel von 90° schneiden.':'Zwei verschiedene Geraden sind parallel, wenn sie in einer Ebene liegen und sich nicht schneiden.',66,218,right?34:29,'#b7f4ff');
   const cy='#39f0ff',gold='#ffdf63';
   if(this.items.find(i=>i.id===p.id).active){label(c,'HOLOGRAMM IM RAUM',1024,540,45,'#89c6cd','center');}
   else if(right){const x=1024,y=565;path(c,[[420,y],[1628,y]],cy,9);path(c,[[x,305],[x,820]],gold,9);path(c,Array.from({length:33},(_,i)=>[x+116*Math.cos(i*Math.PI/64),y-116*Math.sin(i*Math.PI/64)]),gold,7);dot(c,x+43,y-43,gold,11);label(c,'g',1575,y-53,48,cy);label(c,'h',x+42,320,48,gold);label(c,'90°',x+140,y-116,42,gold);}
   else{for(const y of [435,665]){path(c,[[420,y],[1628,y]],cy,9);for(const x of [980,1025])path(c,[[x-14,y-16],[x+4,y],[x-14,y+16]],gold,6);}label(c,'g',1560,382,48,cy);label(c,'h',1560,612,48,cy);}
   label(c,right?'g ⊥ h':'g ∥ h',1024,840,46,gold,'center');label(c,right?'Greifen und drehen: Der rechte Winkel bleibt 90°.':'Greifen und drehen: Die parallelen Geraden scheinen im Fluchtpunkt zusammenzulaufen.',1024,884,25,'#d2f8ff','center');
  }else{
   const range=p.type==='graph'?(this.function.range||{xmin:-5,xmax:5,ymin:-3,ymax:3}):{xmin:-5,xmax:5,ymin:-3,ymax:3};
   if(p.type==='point')label(c,'Ein Punkt bezeichnet eine genaue Position und besitzt keine Ausdehnung.',66,202,34,'#b7f4ff');
   if(p.type==='grid')label(c,'Zwei rechtwinklige Zahlenachsen bestimmen die Lage eines Punktes durch (x | y).',66,202,33,'#b7f4ff');
   const aspect=(range.xmax-range.xmin)/(range.ymax-range.ymin),gw=Math.min(1530,630*aspect),gh=gw/aspect,rect={x:(W-gw)/2,y:230+(630-gh)/2,w:gw,h:gh},{px,py}=grid(c,rect,range);c.save();c.beginPath();c.rect(rect.x,rect.y,rect.w,rect.h);c.clip();
   if(p.type==='point'){const item=this.items.find(i=>i.id==='point');if(!item.active){dot(c,px(2),py(1),'#ffdf63',14);label(c,'P (2 | 1)',px(2)+22,py(1)-24,32,'#ffdf63');}}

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
  if(p.type==='point')label(c,this.items.find(i=>i.id==='point').active?'P ist als Hologramm im Raum.':'P anklicken: als feines Achsenkreuz herausnehmen.',1024,884,28,'#e2fbff','center');
  // Nur zwei Navigationsflächen; kein Raster aus vielen parallelen Themen.
  c.strokeStyle='#74aab7';c.lineWidth=2;
  c.strokeRect(65,905,355,85);c.strokeRect(1628,905,355,85);
  label(c,'‹  Zurück',242,947,34,'#ddfbff','center');label(c,'Weiter  ›',1805,947,34,'#ddfbff','center');
  label(c,(this.pageIndex+1)+' / '+GLASS_PAGES.length,1024,947,31,'#afd3dd','center');
 }
 update(dt){this.time+=dt;this.hud.material.uniforms.uTime.value=this.time;this.hud.material.uniforms.uGrid.value=this.mode==='geometry'?1:.25;
 const current=this.mode==='geometry'?this.items.find(i=>i.id===this.page.id&&!i.active):null;this.hud.material.uniforms.uElement.value=current&&current.i<4?current.i:-1;
 for(const item of this.items)this.updateItem(item,dt);if(this.magicItem)this.magic.update(dt,this.magicItem.root.position);
 if(this.audio.wanted&&!this.items.some(i=>i.active&&!i.returning&&this.engine.held===i.root))this.audio.stop();if(this.progress<1){this.progress=Math.min(1,this.progress+dt/.85);this.dirty=true;}if(this.dirty&&(this.time-(this.lastPaint||0)>.04||(!this.lesson&&this.progress===1))){this.render();this.lastPaint=this.time;}}
 syncAudio(){if(this.audio.wanted&&(this.engine.held!==this.magicItem?.root||this.engine.state!=='playing'||this.engine.dialogOpen))this.audio.stop();}
 dispose(){this.audio.dispose();this.magic.dispose();this.env.dispose();}
}
