import {FIBONACCI,FIB_TILES,FIB_DURATION,SPIRAL_TOTAL,FIBONACCI_ANSWERS,ODD_TERMS,ODD_SUM,ODD_DURATION,LESSONS,arcPoint,fibonacciFrame,oddFrame,conePoints,spiralFamilies,coneFrame} from './figurative-maths.js';
import {FigurativeProjection} from './figurative-projection.js';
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
const PTS=conePoints(),F8=spiralFamilies(8),F13=spiralFamilies(13);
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
function drawCone(c,time){
 const f=coneFrame(time),cx=661,cy=590,r=324;
 c.save();
 for(const p of PTS){
  const x=cx+p.x*r,y=cy-p.y*r;
  c.save();c.translate(x,y);c.rotate(-p.a+Math.PI/2);c.beginPath();c.ellipse(0,0,13+9*(1-p.t),23+7*(1-p.t),0,0,2*Math.PI);c.fillStyle=p.i%3===0?'#997149':'#70583d';c.fill();c.strokeStyle='#d2ad78';c.lineWidth=1.6;c.stroke();c.restore();
 }
 for(const [families,n,col] of [[F8,f.a,'#65f7ff'],[F13,f.b,'#ffc476']]){
  families.forEach((family,i)=>{if(i>=n)return;const pts=family.map(j=>[cx+PTS[j].x*r,cy-PTS[j].y*r]);trace(c,pts,col,4.5);const q=pts.at(-1);circle(c,q[0],q[1],7,col);const p=PTS[family.at(-1)],qx=cx+p.x*(r+28),qy=cy-p.y*(r+28);text(c,String(i+1),qx,qy,23,col,'center',true);});
 }
 c.restore();
 text(c,'ZAPFENMODELL',1220,278,37,CYAN,'left',true);
 text(c,Math.min(8,Math.ceil(f.a))+' / 8 Spiralzüge',1220,371,50,'#65f7ff','left',true);
 text(c,Math.min(13,Math.ceil(f.b))+' / 13 Spiralzüge',1220,468,50,'#ffc476','left',true);
 text(c,'Zwei benachbarte Fibonacci-Zahlen',1220,572,33,WHITE);
 text(c,'Die Spiralzüge verlaufen gegenläufig.',1220,628,30,MUTED);
 text(c,'Goldener Winkel ≈ 137,5°',1220,705,35,GOLD);
 text(c,'Mathematisches Modell, keine Fotoauszählung.',1220,798,26,MUTED);
 text(c,'Bei echten Zapfen können die Anzahlen abweichen.',1220,844,25,MUTED);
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
  this.refreshControls();
 }
 refreshControls(){const active=this.board.mode==='lesson';this.fields.forEach(o=>o.visible=active&&!this.started);this.submitHit.visible=active&&!this.started;this.replayHit.visible=active&&this.started;}
 setValue(i,value){if(this.started||i<0||i>=this.values.length||!/^\d{0,4}$/.test(String(value)))return false;this.values[i]=String(value);this.message='';this.board.dirty=true;return true;}
 submit(){
  if(this.started)return false;
  if(!this.values.every(v=>v.length>0)){this.message='Fülle zuerst alle Felder aus.';this.board.dirty=true;return false;}
  if(!this.values.every((v,i)=>Number(v)===this.spec.answers[i])){this.message='Noch nicht richtig. Überprüfe deine Rechnung.';this.ctx.engine.audio.play('error');this.board.dirty=true;return false;}
  this.focus=-1;this.started=true;this.time=0;this.message='Richtig! Die Visualisierung startet.';this.ctx.engine.audio.play('confirm');this.ctx.feedback?.(this.message);this.refreshControls();this.board.dirty=true;return true;
 }
 replay(){if(!this.started)return;this.time=0;this.board.dirty=true;}
 update(dt){
  this.refreshControls();
  if(this.focus>=0&&(!this.fields[this.focus].visible||!this.ctx.engine.withinReach(this.fields[this.focus])||this.ctx.engine.dialogOpen)){this.focus=-1;this.board.dirty=true;}
  if(!this.started)return;
  const prev=this.time;this.time=Math.min(this.spec.duration,this.time+Math.max(0,dt));
  if(this.time!==prev)this.board.dirty=true;
  const projectionVisible=!this.projector.body;
  if(this.time!==prev||this.projection.root.visible!==projectionVisible||this.lastProjectionTime!==this.time){
   this.projection.update(this.time,projectionVisible);this.lastProjectionTime=this.time;
  }
  if(this.kind==='fibonacci'){
   if(this.time<FIB_DURATION)this.projector.setLessonInfo('FIBONACCI-SPIRALE','Quadrat und Viertelkreis · n = '+(fibonacciFrame(this.time).idx+1));
   else this.projector.setLessonInfo('ZAPFENMODELL','8 cyanfarbene und 13 goldfarbene Spiralzüge');
  }else this.projector.setLessonInfo('UNGERADE ZAHLEN','Vom Rechteck zur Quadratzahl · n = '+oddFrame(this.time).k);
  if(this.time>=this.spec.duration&&!this.complete){this.complete=true;this.ctx.done(this.spec.id);}
 }
 render(c){
  c.clearRect(0,0,W,H);
  text(c,this.kind==='fibonacci'?'FIBONACCI · ZAHLEN WERDEN GEOMETRIE':'UNGERADE ZAHLEN · WACHSENDE QUADRATE',52,50,40,CYAN,'left',true);
  if(this.started){
   chip(c,1515,92,480,83,'↻ Animation wiederholen');
   if(this.kind==='fibonacci'){
    if(this.time<FIB_DURATION){text(c,'1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89',52,138,33,WHITE);drawFib(c,this.time);}
    else{text(c,'Die Fibonacci-Folge begegnet uns auch bei Spiralstrukturen in der Natur.',52,138,31,WHITE);drawCone(c,this.time-FIB_DURATION);}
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
 dispose(){globalThis.document?.removeEventListener?.('keydown',this.key);this.projection.dispose();}
}
