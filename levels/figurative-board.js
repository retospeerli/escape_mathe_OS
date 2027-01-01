import {FIBONACCI,FIB_TILES,FIB_DURATION,SPIRAL_TOTAL,FIBONACCI_ANSWERS,ODD_TERMS,ODD_SUM,ODD_DURATION,LESSONS,arcPoint,fibonacciFrame,oddFrame} from './figurative-maths.js';
import {FigurativeProjection} from './figurative-projection.js';
import {REFERENCE_RECT,naturalFrame,makePhotoPlane} from './natural-spirals.js';
import {AMMONITE_DEFAULTS} from './ammonite-projection.js';
const W=2048,H=1024;
const CYAN='#b6f5ff',WHITE='#e7fbff',MUTED='#b2d4dd',GOLD='#ffd994',GREEN='#a5ffc7',RED='#ffad9f';
const css=n=>'#'+n.toString(16).padStart(6,'0');
const text=(c,s,x,y,size=36,color=WHITE,align='left',bold=false)=>{c.font=(bold?'700 ':'500 ')+size+'px system-ui,sans-serif';c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);};
const line=(c,a,b,color=CYAN,width=3)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();};
function box(c,x,y,w,h,color,fill=null,width=3){if(fill){c.fillStyle=fill;c.fillRect(x,y,w,h);}c.strokeStyle=color;c.lineWidth=width;c.strokeRect(x,y,w,h);}
function circle(c,x,y,r,color){c.beginPath();c.fillStyle=color;c.arc(x,y,r,0,Math.PI*2);c.fill();}
function trace(c,pts,color,width=5){if(pts.length<2)return;c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();}
function chip(c,x,y,w,h,s,active=false){box(c,x,y,w,h,active?'#ffd994':'#629eae',active?'rgba(255,217,148,.12)':'rgba(55,113,132,.13)',3);text(c,s,x+w/2,y+h/2,32,active?GOLD:WHITE,'center',true);}
const inputRect=(kind,i)=>kind==='fibonacci'?{x:104+i*460,y:400,w:420,h:132}:{x:665,y:400,w:718,h:145};
function drawFib(c,time){
 const f=fibonacciFrame(time),b=f.bounds,region={x:70,y:208,w:1260,h:718},s=Math.min(region.w/(b.maxX-b.minX),region.h/(b.maxY-b.minY))*.94;
 const X=x=>region.x+region.w/2+(x-(b.minX+b.maxX)/2)*s,Y=y=>region.y+region.h/2-(y-(b.minY+b.maxY)/2)*s;
 c.save();c.beginPath();c.rect(region.x,region.y,region.w,region.h);c.clip();
 for(const t of FIB_TILES.slice(0,f.idx+1)){
  const x=X(t.x),y=Y(t.y+t.s),w=t.s*s,current=t.i===f.idx,color=css(t.color);
  c.globalAlpha=current?Math.max(.035,f.fill)*.66:.57;c.fillStyle=color;c.fillRect(x,y,w,w);c.globalAlpha=1;
  box(c,x,y,w,w,color,null,Math.max(1,Math.min(4,w*.024)));if(w>42)text(c,String(t.s),x+w/2,y+w/2,Math.min(52,w*.36),WHITE,'center',true);
  if(current&&f.fill>.35&&w>140){const h=Y(t.y);line(c,[x,h-3],[x+w,h-3],GOLD,5);text(c,'Seite '+t.s,x+w/2,h-28,Math.min(35,w*.15),GOLD,'center',true);}
 }
 for(const t of FIB_TILES.slice(0,f.idx+1)){
  const p=t.i<f.idx?1:f.arc;if(p<=0)continue;
  const pts=Array.from({length:Math.max(2,Math.ceil(p*84))},(_,i,a)=>{const [x,y]=arcPoint(t,(i/(Math.max(2,Math.ceil(p*84))-1))*p);return [X(x),Y(y)];});trace(c,pts,'#fff2be',7);
  if(t.i===f.idx&&f.arc>.05&&f.arc<1){const [x,y]=arcPoint(t,f.arc);circle(c,X(x),Y(y),8,'#fff2be');}
 }
 c.restore();line(c,[1350,220],[1350,920],'#47727f',2);
 const t=FIB_TILES[f.idx],prev=f.idx>1?FIBONACCI[f.idx-1]+' + '+FIBONACCI[f.idx-2]+' = '+t.s:'Start mit zwei Einsen';
 text(c,'SCHRITT '+t.n+' / 11',1400,245,30,CYAN,'left',true);text(c,'Quadrat '+t.s+' × '+t.s,1400,317,44,GOLD,'left',true);text(c,prev,1400,380,36,WHITE);
 text(c,'1  Quadrat anfügen',1400,475,35,f.fill<1?GOLD:MUTED);
 text(c,'2  Viertelkreis ziehen',1400,540,35,f.arc<1?GOLD:MUTED);
 text(c,'Radius = Seitenlänge',1400,624,31,WHITE);
 text(c,'90° pro Bogen',1400,678,31,WHITE);
 text(c,'Fibonacci-Spirale',1400,781,35,CYAN,'left',true);text(c,'aus Viertelkreisen',1400,833,31,MUTED);
 text(c,'Annäherung an die goldene Spirale',1400,885,24,MUTED);
}
const AMMONITE_ROWS=[['scale','Grösse',.05,.4,1.8],['rotation','Drehung',5,-180,180],['x','Versatz X',.025,-.5,.5],['y','Versatz Y',.025,-.5,.5]];
function drawNatural(c,f,photo,settings){
 const r=REFERENCE_RECT,x=1240,both=f.family==='both',schema=f.display==='schema';
 const n=f.family,asset=f.kind==='ammonite'?'fibonacci':schema?'schema':both?'8':n&&f.count>0?String(n):'photo';
 const ready=photo.entries[asset]?.status==='ready'||photo.status==='ready';
 if(!ready)text(c,photo.status==='error'?'Bild fehlt – Update-Dateien prüfen':'Bild wird geladen …',r.x+r.w/2,r.y+r.h/2,32,MUTED,'center');
 if(both){
  text(c,'8 · im Uhrzeigersinn',536,815,38,CYAN,'center',true);
  text(c,'13 · gegen den Uhrzeigersinn',1526,815,38,GOLD,'center',true);
  return;
 }
 if(f.kind==='ammonite'){
  text(c,'AMMONIT · Fibonacci-Spirale',x,234,36,GOLD,'left',true);
  text(c,'Discoscaphites conradi',x,282,29,WHITE);
  text(c,'Näherung an die natürliche Windung.',x,321,27,MUTED);
  AMMONITE_ROWS.forEach(([key,title],i)=>{
   const y=365+i*92,v=settings[key];
   text(c,title,x,y+38,31,WHITE);
   chip(c,1510,y,97,74,'−');chip(c,1890,y,97,74,'+');
   text(c,key==='rotation'?v+'°':v.toFixed(2).replace('.',','),1748,y+37,35,CYAN,'center',true);
  });
  chip(c,1240,749,360,76,settings.boxes?'Quadrate: an':'Quadrate: aus',settings.boxes);
  chip(c,1620,749,367,76,'Zurücksetzen');
  text(c,'Quadrate und Bögen: auf die Schale projiziert.',600,864,27,WHITE,'center');

 }else{
  const is8=n===8,col=is8?'#53fbff':'#ffd067',dir=is8?'↻':'↺';
  text(c,schema?'SCHUPPENSCHEMA':'FICHTENZAPFEN',x,263,42,CYAN,'left',true);
  text(c,dir+'  '+n+' Reihen',x,380,84,col,'left',true);
  text(c,is8?'Im Uhrzeigersinn':'Gegen den Uhrzeigersinn',x,475,35,WHITE);
  text(c,'8 und 13 sind benachbarte',x,565,33,GOLD);
  text(c,'Fibonacci-Zahlen.',x,608,33,GOLD);
  text(c,'Die Spuren folgen den Schuppen.',x,704,31,MUTED);
  text(c,'Keine idealisierten exakten Spiralen.',x,750,29,MUTED);
  text(c,'3D: 8 = Gold · 13 = Cyan',x,811,29,WHITE);
 }
}
function drawOdd(c,time){
 const f=oddFrame(time),u=63,ox=88,oy=330,unit=(cell,alpha=1)=>{
  const x=ox+cell.x*u,y=oy+cell.y*u,col=css(cell.color);
  c.globalAlpha=alpha;c.fillStyle=col;c.fillRect(x+2,y+2,u-4,u-4);c.strokeStyle='#def5ff';c.lineWidth=1.4;c.strokeRect(x+2,y+2,u-4,u-4);c.globalAlpha=1;
 };
 text(c,'Wachsende Quadratzahl',ox,252,35,CYAN,'left',true);
 text(c,'Neue ungerade Zahl',ox+11*u,252,35,GOLD,'left',true);
 for(const a of f.completed)unit(a,.84);
 for(const a of f.active)unit(a,.88);
 const k=f.k,term=2*k-1,done=f.phase>=.91;
 // Die Umrandung markiert nach dem Einfügen das vollständige Quadrat.
 if(done)box(c,ox,oy,k*u,k*u,'#fcf4c5',null,5);
 const words={rectangle:'Rechteck + ein Quadrat',angle:'Dieselben Quadrate zum Winkel umlegen',join:'Winkel an das alte Quadrat schieben',square:'Ein neues vollständiges Quadrat'};
 text(c,words[f.stage],88,186,42,GOLD,'left',true);
 const x=1425;
 text(c,'n = '+k,x,260,40,CYAN,'left',true);
 text(c,'2 · '+(k-1)+' + 1 = '+term,x,348,39,WHITE);
 text(c,'('+ (k-1) +')² + '+term,x,438,39,WHITE);
 if(done){text(c,k+'² = '+k*k,x,520,54,GOLD,'left',true);}
 else{text(c,'→ neues Quadrat',x,520,35,MUTED);}
 text(c,'Die Anzahl der kleinen',x,650,29,MUTED);text(c,'Quadrate bleibt gleich.',x,698,29,MUTED);
 text(c,'1 + 3 + 5 + … + (2n − 1) = n²',x,815,31,CYAN,'left',true);
}
// Eine eigene Eingabeschicht nur für die neuen Glastafel-Aufgaben. Keine
// Änderung an den Eingaben, Bewegungen, Raycasts oder Rätselhandlern der Engine.
export class FigurativeBoardLesson{
 constructor(ctx,board,projector,kind){
  this.ctx=ctx;this.board=board;this.projector=projector;this.kind=kind;this.spec=LESSONS[kind];this.values=this.spec.answers.map(()=> '');this.focus=-1;this.time=0;this.started=false;this.complete=false;this.message='';this.group=[];
  this.projection=new FigurativeProjection(projector,kind);
  this.review=null;this.natureClock=0;this.waited={cone:0,ammonite:0};this.photo=kind==='fibonacci'?makePhotoPlane(board,()=>{board.dirty=true;this.refreshControls();}):null;
  this.addControls();
  this.key=e=>{
   if(this.focus<0||this.board.mode!=='lesson'||this.started||this.ctx.engine.dialogOpen||this.ctx.engine.state!=='playing')return;
   if(e.ctrlKey||e.altKey||e.metaKey)return;
   if(!/^\d$/.test(e.key)&&!['Backspace','Enter','Delete'].includes(e.key))return;
   if(!this.ctx.engine.locked||!this.ctx.engine.withinReach(this.fields[this.focus])){this.focus=-1;this.board.dirty=true;return;}
   e.preventDefault();
   if(/^\d$/.test(e.key))this.setValue(this.focus,(this.values[this.focus]+e.key).slice(0,4));
   else if(e.key==='Backspace')this.setValue(this.focus,this.values[this.focus].slice(0,-1));
   else if(e.key==='Delete')this.setValue(this.focus,'');
   else if(this.focus<this.values.length-1){this.focus++;this.board.dirty=true;}
   else this.submit();
  };
  globalThis.document?.addEventListener?.('keydown',this.key);
 }
 addControls(){
  const b=this.board;this.fields=this.values.map((_,i)=>{const r=inputRect(this.kind,i),hit=b.control(r.x,r.y,r.w,r.h,'Zahl eingeben',()=>{if(this.started)return;this.focus=i;this.board.dirty=true;});this.group.push(hit);return hit;});
  this.submitHit=b.control(745,656,558,105,'Eingabe bestätigen',()=>this.submit());this.group.push(this.submitHit);
  this.replayHit=b.control(1515,92,480,83,'Animation erneut starten',()=>this.replay());this.group.push(this.replayHit);
  this.reviewHits=this.kind==='fibonacci'?[
   [56,8,'8 Reihen'],[454,13,'13 Reihen'],[852,'both','Beide'],[1250,'schema','Schema'],[1648,0,'Ammonit']
  ].map(([x,family,name])=>{const hit=b.control(x,890,344,80,name+' ansehen',()=>{
    if(!this.complete)return;const n=family==='schema'?13:family;
    this.review={kind:n?'cone':'ammonite',family:n,count:n==='both'?13:n,display:family==='schema'?'schema':null,review:true,time:this.time-FIB_DURATION};
    this.board.dirty=true;this.refreshControls();
   });this.group.push(hit);return {hit,x,family,name};}):[];
  this.ammoniteHits=[];
  if(this.kind==='fibonacci'){
   const add=(x,y,w,h,hint,fn)=>{const hit=b.control(x,y,w,h,hint,()=>{if(!hit.visible)return;fn();this.board.dirty=true;});this.ammoniteHits.push(hit);this.group.push(hit);};
   AMMONITE_ROWS.forEach(([key,title,step,min,max],i)=>[-1,1].forEach(dir=>add(dir<0?1510:1890,365+i*92,97,74,title+(dir<0?' kleiner':' grösser'),()=>{
    const old=this.projection.ammoniteSettings[key];let v=Math.round((old+dir*step)*1000)/1000;
    if(key==='rotation'){if(v>180)v-=360;if(v< -180)v+=360;}else v=Math.max(min,Math.min(max,v));
    this.projection.setAmmonite({[key]:v});
   })));
   add(1240,749,360,76,'Fibonacci-Quadrate ein / aus',()=>this.projection.setAmmonite({boxes:!this.projection.ammoniteSettings.boxes}));
   add(1620,749,367,76,'Originalausrichtung wiederherstellen',()=>this.projection.setAmmonite(AMMONITE_DEFAULTS));
  }
  this.refreshControls();
 }
 currentNature(){return this.review||naturalFrame(this.time-FIB_DURATION);}
 refreshControls(){const active=this.board.mode==='lesson';this.fields.forEach(o=>o.visible=active&&!this.started);this.submitHit.visible=active&&!this.started;this.replayHit.visible=active&&this.started;this.reviewHits?.forEach(r=>r.hit.visible=active&&this.complete&&this.time>=FIB_DURATION);this.ammoniteHits?.forEach(hit=>hit.visible=active&&this.started&&this.time>=FIB_DURATION&&this.currentNature().kind==='ammonite');this.photo?.show(active&&this.started&&this.time>=FIB_DURATION,this.currentNature());}
 setValue(i,value){if(this.started||i<0||i>=this.values.length||!/^\d{0,4}$/.test(String(value)))return false;this.values[i]=String(value);this.message='';this.board.dirty=true;return true;}
 submit(){
  if(this.started)return false;
  if(!this.values.every(v=>v.length>0)){this.message='Fülle zuerst alle Felder aus.';this.board.dirty=true;return false;}
  if(!this.values.every((v,i)=>Number(v)===this.spec.answers[i])){this.message='Noch nicht richtig. Überprüfe deine Rechnung.';this.ctx.engine.audio.play('error');this.board.dirty=true;return false;}
  this.focus=-1;this.started=true;this.time=0;this.message='Richtig! Die Visualisierung startet.';this.ctx.engine.audio.play('confirm');this.ctx.feedback?.(this.message);this.refreshControls();this.board.dirty=true;return true;
 }
 replay(){if(!this.started)return;this.time=0;this.review=null;this.natureClock=0;this.refreshControls();this.board.dirty=true;}
 update(dt){
  this.refreshControls();
  if(this.focus>=0&&(!this.fields[this.focus].visible||!this.ctx.engine.withinReach(this.fields[this.focus])||this.ctx.engine.dialogOpen)){this.focus=-1;this.board.dirty=true;}
  if(!this.started)return;
  const prev=this.time;let next=Math.min(this.spec.duration,this.time+Math.max(0,dt));
  if(this.kind==='fibonacci'){
   // Bei langsamer Verbindung nicht einfach die Modellphase überspringen.
   // Nach begrenzter Wartezeit weiterlernen; ein fehlendes Asset sperrt den Code nicht.
   for(const [kind,start,waiting] of [
    ['cone',FIB_DURATION,this.photo.status==='loading'||this.projection.models.cone.status==='loading'],
    ['ammonite',FIB_DURATION+23,this.projection.models.ammonite.status==='loading']
   ])if(waiting&&prev<=start&&next>start&&this.waited[kind]<12){
    this.waited[kind]+=Math.max(0,dt);next=start;break;
   }
  }
  this.time=next;
  if(this.kind==='fibonacci'&&this.time>=FIB_DURATION){this.natureClock+=Math.max(0,dt);if(this.review)this.review.time=this.natureClock;}
  if(this.time!==prev)this.board.dirty=true;
  const projectionVisible=!this.projector.body;
  if(this.time!==prev||this.projection.root.visible!==projectionVisible||this.lastProjectionTime!==this.time||this.kind==='fibonacci'&&this.time>=FIB_DURATION){
   this.projection.update(this.time,projectionVisible,this.review);this.lastProjectionTime=this.time;
  }
  if(this.kind==='fibonacci'){
   if(this.time<FIB_DURATION)this.projector.setLessonInfo('FIBONACCI-SPIRALE','Quadrat und Viertelkreis · n = '+(fibonacciFrame(this.time).idx+1));
   else {const frame=this.currentNature(),status=this.projection.models[frame.kind].status;this.projector.setLessonInfo(frame.kind==='cone'?'FICHTENZAPFEN':'AMMONIT',status==='ready'?(frame.kind==='cone'?(frame.family==='both'?'8 Gold · 13 Cyan':frame.family===8?'8 Spiralzüge · Gold':'13 Spiralzüge · Cyan'):'Fibonacci-Quadrate und Spirale · Original-GLB'):status==='error'?'GLB-Datei fehlt oder konnte nicht gelesen werden':'3D-Modell wird geladen …');}
  }else this.projector.setLessonInfo('FREIER FALL AUS DER RUHE','g = 9,81 m/s² · ohne Luftwiderstand');
  if(this.time>=this.spec.duration&&!this.complete){this.complete=true;this.refreshControls();this.board.dirty=true;this.ctx.done(this.spec.id);}
 }
 render(c){
  c.clearRect(0,0,W,H);
  text(c,this.kind==='fibonacci'?'FIBONACCI · ZAHLEN WERDEN GEOMETRIE':'UNGERADE ZAHLEN · WACHSENDE QUADRATE',52,50,40,CYAN,'left',true);
  if(this.started){
   chip(c,1515,92,480,83,'↻ Animation wiederholen');
   if(this.kind==='fibonacci'){
    if(this.time<FIB_DURATION){text(c,'1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89',52,138,33,WHITE);drawFib(c,this.time);}
    else{text(c,'Spiralstrukturen in der Natur',52,138,38,WHITE);drawNatural(c,this.currentNature(),this.photo,this.projection.ammoniteSettings);if(this.complete)this.reviewHits.forEach(r=>chip(c,r.x,890,344,80,r.name,(this.currentNature().display||this.currentNature().family)===r.family));}
   }else{text(c,'1 + 3 + 5 + 7 + 9 + 11 + 13 + 15 + 17 = 81',52,138,34,WHITE);drawOdd(c,this.time);}
   return;
  }
  text(c,this.kind==='fibonacci'?'Setze die Zahlenfolge fort. Welche vier Zahlen fehlen?':'Addiere die ersten neun ungeraden Zahlen.',52,126,39,WHITE);
  text(c,this.kind==='fibonacci'?'1   ·   1   ·   2   ·   3   ·   5   ·   8   ·   13   ·   ?   ·   ?   ·   ?   ·   ?':'1 + 3 + 5 + 7 + 9 + 11 + 13 + 15 + 17 = ?',W/2,258,67,GOLD,'center',true);
  this.values.forEach((v,i)=>{
   const r=inputRect(this.kind,i),on=this.focus===i;
   text(c,this.kind==='fibonacci'?'F'+(8+i):'SUMME',r.x+r.w/2,r.y-31,31,MUTED,'center',true);
   box(c,r.x,r.y,r.w,r.h,on?GOLD:'#67acbd',on?'rgba(240,195,102,.15)':'rgba(66,154,173,.10)',on?6:3);
   text(c,v+(on?'▏':''),r.x+r.w/2,r.y+r.h/2,68,WHITE,'center',true);
  });
  text(c,'Klicke ein Feld an und tippe die Zahl. Enter springt weiter.',W/2,600,32,MUTED,'center');
  chip(c,745,656,558,105,'Eingabe bestätigen',true);
  text(c,this.message||'Die Animation wird nach der richtigen Eingabe freigeschaltet.',W/2,864,36,this.message?RED:CYAN,'center');
 }
 dispose(){globalThis.document?.removeEventListener?.('keydown',this.key);this.photo?.dispose();this.projection.dispose();}
}
