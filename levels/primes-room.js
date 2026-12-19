import {T,V,box,material,table,screen,button,text,keypad,later,stationFinish,shuffle} from '../core/stations3d.js';
import {fresh} from '../core/run-variation.js';
import {sieveTasks,primeFactorTasks,packagingTasks,gearTasks,divisibilityTasks,transferTasks} from '../core/task-variation.js';
export const names=['Primzahlen erkennen','Primfaktoren','Teilbarkeit','ggT · Verpackung','kgV · Zahnradgetriebe','Anwendungsaufgaben'];
const prime=n=>n>1&&Array.from({length:Math.floor(Math.sqrt(n))-1},(_,i)=>i+2).every(d=>n%d);
function sieve(ctx,g){
 const e=ctx.engine,board=screen(g,3.7,.48,0,2.18,-.50),sets=fresh(ctx,'p0',sieveTasks,Array.from({length:5},(_,j)=>Array.from({length:20},(_,i)=>j*20+i+1)));let i=0,selected=new Set(),buttons=[],locked=false;
 function draw(){board.render((c,w,h)=>{text(c,'Markiere alle Primzahlen · '+(i+1)+' / '+sets.length,w/2,h*.30,h*.26);text(c,'Wähle alle Zahlen aus und prüfe am Schluss.',w/2,h*.72,h*.15,'#b7d9dc');});}
 function make(){locked=false;selected.clear();buttons.forEach((v,j)=>{v.n=sets[i][j];v.set(''+v.n)});draw();}
 for(let j=0;j<20;j++){let b;b=button(e,g,-1.48+(j%5)*.74,1.78-Math.floor(j/5)*.285,.05,.66,.25,''+(j+1),()=>{
  if(locked)return;const n=b.n;if(selected.has(n)){selected.delete(n);b.set(''+n);}else{selected.add(n);b.set(''+n,'#c1d8e4','#153643');}
 });b.n=j+1;buttons.push(b);}
 button(e,g,0,.93,.45,1.06,.23,'Prüfen',()=>{if(locked)return;const correct=sets[i].filter(prime);
  if(selected.size!==correct.length||!correct.every(n=>selected.has(n))){e.audio.play('error');ctx.feedback('Die Auswahl stimmt noch nicht. Prüfe alle Zahlen.');return;}
  locked=true;if(i===sets.length-1){stationFinish(ctx,'p0',board);return;}e.audio.play('confirm');later(ctx,()=>{i++;make()});
 });make();
}
function factors(ctx,g){
 const e=ctx.engine,board=screen(g,3.6,1.05,0,1.93,-.55),nums=fresh(ctx,'p1',primeFactorTasks,[12,18,30,42,60,84]);let i=0,factors=[],locked=false;
 const product=()=>factors.reduce((a,b)=>a*b,1);
 function draw(){board.render((c,w,h)=>{text(c,'Primfaktorzerlegung · '+(i+1)+' / '+nums.length,w/2,h*.13,h*.11,'#a4d1d9');text(c,''+nums[i]+' = '+(factors.length?factors.join(' × '):'□'),w/2,h*.47,h*.25,'white','center',w*.94);text(c,'Wähle alle Primfaktoren, dann prüfe.',w/2,h*.85,h*.095,'#acd3db','center',w*.94);});}
 [2,3,5,7,11,13].forEach((p,j)=>button(e,g,-1.5+j*.60,1.17,.16,.52,.31,''+p,()=>{if(!locked&&factors.length<9){factors.push(p);draw();}}));
 button(e,g,-.65,.93,.45,1.05,.23,'Letzten löschen',()=>{if(!locked){factors.pop();draw();}});
 button(e,g,.65,.93,.45,1.05,.23,'Prüfen',()=>{if(locked||!factors.length)return;if(product()!==nums[i]){e.audio.play('error');ctx.feedback('Die Zerlegung stimmt noch nicht.');return;}locked=true;
  if(i===nums.length-1){stationFinish(ctx,'p1',board);return;}e.audio.play('confirm');later(ctx,()=>{i++;factors=[];locked=false;draw()});
 });draw();
}
function num(ctx,g,id,items,heading){keypad(ctx,g,id,items.map(([prompt,n])=>({prompt,n,heading})),{fractionMode:false});}
// Modell der Verpackungsmaschine: farbige Waren auf zwei Förderflächen.
function packaging(ctx,g){
 const e=ctx.engine,board=screen(g,3.6,.95,0,2.05,-.55),cases=fresh(ctx,'p3',packagingTasks,[[12,18,[2,3,6,9],6],[15,25,[1,3,5,10],5],[24,36,[4,6,8,12],12],[21,35,[3,5,7,14],7]]);
 let i=0,busy=false,goods=new T.Group();g.add(goods);
 const blocks=[material(0xdd9951),material(0x559bd1)];
 const btns=Array.from({length:4},(_,j)=>button(e,g,-1.38+j*.92,.98,.64,.82,.29,'',()=>choose(j)));
 function draw(){
  const [a,b,opts]=cases[i];busy=false;goods.clear();board.render((c,w,h)=>{text(c,'Wie viele gleiche Pakete sind maximal möglich?',w/2,h*.19,h*.15,'white','center',w*.94);text(c,a+' orange + '+b+' blaue Teile',w/2,h*.49,h*.23,'#c4e9e4');text(c,'Ohne Rest · jedes Paket gleich · '+(i+1)+' / '+cases.length,w/2,h*.80,h*.105,'#bcd9df');});
  for(const [j,count] of [a,b].entries())for(let k=0;k<count;k++){const x=(j?0.89:-0.89)+(k%6-2.5)*.205,z=-.40+Math.floor(k/6)*.145;goods.add(box(.16,.16,.12,blocks[j],x,.88,z));}
  btns.forEach((b,j)=>b.set(''+opts[j]));
 }
 function choose(j){if(busy)return;if(cases[i][2][j]!==cases[i][3]){e.audio.play('error');ctx.feedback?.('Nicht die grösstmögliche Anzahl gleicher Pakete.');return;}busy=true;if(i===cases.length-1){stationFinish(ctx,'p3',board);return;}e.audio.play('confirm');board.render((c,w,h)=>text(c,'✓ Alle Teile ohne Rest verteilt',w/2,h/2,h*.22,'#8fefbd','center',w*.94));later(ctx,()=>{i++;draw()});}
 draw();
}
function gears(ctx,g){
 const e=ctx.engine,board=screen(g,3.65,.75,0,2.15,-.55),pairs=fresh(ctx,'p4',gearTasks,[[4,6],[6,8],[8,12],[9,12]]),gearRoot=new T.Group();g.add(gearRoot);let i=0,n=0,busy=false,gs=[];
 const gcd=(a,b)=>b?gcd(b,a%b):a;
 const gearMat=[material(0x4989a7),material(0xc5a15b)];
 function model(zähne,size,color){
  const shape=new T.Shape(),steps=zähne*4;for(let j=0;j<steps;j++){const phi=j/steps*2*Math.PI,r=size*(j%4===0||j%4===3?.83:1),x=Math.cos(phi)*r,y=Math.sin(phi)*r;if(j===0)shape.moveTo(x,y);else shape.lineTo(x,y);}shape.closePath();
  const hole=new T.Path();hole.absarc(0,0,.09,0,Math.PI*2,true);shape.holes.push(hole);
  const group=new T.Group();group.add(new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.12,bevelEnabled:false}),color));group.add(box(.055,.16,.025,material(0xeaffdc),0,size*.69,.14));return group;
 }
 function reset(){gearRoot.clear();gs=[];n=0;busy=false;const [a,b]=pairs[i],r1=a/(a+b)*1.04,r2=b/(a+b)*1.04;
  for(const [j,zähne] of [a,b].entries()){const r=j?r2:r1,m=model(zähne,r,gearMat[j]);m.position.set(j?r2*.85:-r1*.85,1.36,.13);gearRoot.add(m);gs.push(m);}draw();}
 function draw(){const [a,b]=pairs[i];board.render((c,w,h)=>{text(c,'Drehe beide bis zur ersten gemeinsamen Markierung oben.',w/2,h*.18,h*.125,'white','center',w*.95);text(c,a+' Zähne  ·  '+b+' Zähne',w/2,h*.48,h*.24,'#d8f1e7');text(c,n+' Schritte · Runde '+(i+1)+' / '+pairs.length,w/2,h*.82,h*.15,'#afd9df');});}
 function step(d){if(busy)return;const before=n;n=Math.max(0,n+d);if(before!==n)e.audio.play('rotate');draw();}
 function check(){if(busy||!n)return;const [a,b]=pairs[i];if(n!==a*b/gcd(a,b)){ctx.feedback?.('Noch nicht richtig. Gesucht ist das kleinste gemeinsame Vielfache.');e.audio.play('error');return;}busy=true;if(i===pairs.length-1){stationFinish(ctx,'p4',board);return;}e.audio.play('confirm');later(ctx,()=>{i++;reset()},950);}
 button(e,g,-1.42,1.05,.38,.65,.28,'+1',()=>step(1));button(e,g,-1.42,1.39,.38,.65,.28,'+5',()=>step(5));button(e,g,1.42,1.05,.38,.65,.28,'−1',()=>step(-1));button(e,g,1.42,1.39,.38,.65,.28,'Reset',()=>{if(!busy){n=0;draw();}});
 button(e,g,0,.93,.66,1.05,.23,'Prüfen',check);
 ctx.updates.push(dt=>{const [a,b]=pairs[i];gs.forEach((m,j)=>{const dest=(j?-1:1)*n/(j?b:a)*Math.PI*2;m.rotation.z=T.MathUtils.lerp(m.rotation.z,dest,Math.min(1,dt*7));});});reset();
}
export function buildPrimes(ctx){
 const p=[[-6,-4.3,Math.PI/2],[-6,0,Math.PI/2],[-6,4.3,Math.PI/2],[6,-4.3,-Math.PI/2],[6,0,-Math.PI/2],[6,4.3,-Math.PI/2]];
 const t=p.map(([x,z,a],i)=>table(ctx.engine,x,z,a,names[i]));
 sieve(ctx,t[0]);factors(ctx,t[1]);
 num(ctx,t[2],'p2',fresh(ctx,'p2',divisibilityTasks,[['Ist 126 durch 3 teilbar? 1=ja, 0=nein',1],['Ist 145 durch 2 teilbar? 1=ja, 0=nein',0],['Welche Ziffer: 34□ ist durch 10 teilbar?',0],['Ist 235 durch 9 teilbar? 1=ja, 0=nein',0],['Welche Ziffer: 81□ ist durch 5 teilbar und ungerade?',5]]),'Teilbarkeit');
 packaging(ctx,t[3]);
 gears(ctx,t[4]);
 keypad(ctx,t[5],'p5',fresh(ctx,'p5',transferTasks,[{prompt:'Busse alle 6 / 8 min: wieder zusammen nach ... min?',n:24},{prompt:'24 Äpfel / 36 Birnen: max. gleiche Körbe?',n:12},{prompt:'Kleinster gemeinsamer Nenner von 1/6 und 1/8?',n:24},{prompt:'1/6 + 1/8 vollständig gekürzt',n:7,d:24},{prompt:'18/30 vollständig kürzen',n:3,d:5}]),{fractionMode:'mixed',title:'Anwenden und Bruchlabor wiederholen'});
}
