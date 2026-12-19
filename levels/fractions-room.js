import {T,V,table,screen,panel,button,card,text,fraction,material,box,shuffle,later,stationFinish,keypad} from '../core/stations3d.js';
import {fresh,fracEq,answerIs} from '../core/run-variation.js';
import {matchingTasks,orderingTasks,reducingTasks,expandingTasks,equivalentTasks} from '../core/task-variation.js';
import {buildCake,buildLiquid} from './fraction-experiments.js';
import {buildJugs} from './jugs-room.js';
export {jugRounds,jugStep} from './jugs-room.js';
export const names=['Brüche zuordnen','Brüche ordnen','Brüche kürzen','Brüche erweitern','Kreismodell · Addieren','Eimerlabor','Gleichwertige Brüche','Brüche im Reagenzglas'];
const gcd=(a,b)=>b?gcd(b,a%b):a;
const reduce=(n,d)=>[n/gcd(n,d),d/gcd(n,d)];
function aim(e,g,z){const normal=V(0,0,1).applyQuaternion(g.getWorldQuaternion(new T.Quaternion()));const point=g.localToWorld(V(0,0,z));e.setRay();const p=e.ray.ray.intersectPlane(new T.Plane().setFromNormalAndCoplanarPoint(normal,point),V());if(!p||p.distanceTo(e.camera.position)>e.interactionReach)return null;return g.worldToLocal(p);}
function erase(e,cards){for(const c of cards){e.objects.delete(c.group);e.solids.delete(c.group);e.falling.delete(c.group);c.group.removeFromParent();c.group.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});}}
function matching(ctx,g){
 const e=ctx.engine,board=screen(g,3.6,1.32,0,1.83,-.55),slot=screen(g,.68,.72,1.12,1.83,-.52);
 const tasks=fresh(ctx,'f0',matchingTasks);let i=0,cards=[],busy=false;
 slot.render((c,w,h)=>{c.strokeStyle='#9abec2';c.lineWidth=5;c.setLineDash([13,10]);c.strokeRect(9,9,w-18,h-18);text(c,'KARTE',w/2,h*.44,h*.16,'#add5da');text(c,'HIER',w/2,h*.61,h*.16,'#add5da');});
 function draw(){
  if(cards.length)erase(e,cards);cards=[];busy=false;const t=tasks[i],n=t.n*t.factor,d=t.d*t.factor;
  board.render((c,w,h)=>{text(c,'Welcher Bruch ist dargestellt?',w*.37,h*.10,h*.09,'#e3f5f6');text(c,(i+1)+' / 10',w*.88,h*.1,h*.09,'#a6d2d6');const cx=w*.36,cy=h*.54;
   if(t.kind==='circle'){const r=h*.34;for(let k=0;k<d;k++){c.beginPath();c.moveTo(cx,cy);c.arc(cx,cy,r,-Math.PI/2+k*2*Math.PI/d,-Math.PI/2+(k+1)*2*Math.PI/d);c.closePath();c.fillStyle=k<n?'#6bddb1':'#e4e8e0';c.fill();c.strokeStyle='#244b53';c.lineWidth=4;c.stroke();}}
   else{const cols=d<=8||d%2?d:d/2,rows=d/cols,W=w*.61,H=h*.45,x=cx-W/2,y=cy-H/2;for(let k=0;k<d;k++){let col=k%cols,row=Math.floor(k/cols);c.fillStyle=k<n?'#6bddb1':'#e4e8e0';c.fillRect(x+col*W/cols,y+row*H/rows,W/cols-3,H/rows-3);}}
   text(c,'Karte rechts einsetzen',w*.41,h*.91,h*.067,'#bbd5d7');
  });
  const candidates=shuffle([[t.n,t.d],...shuffle(tasks.filter(x=>x.n*t.d!==t.n*x.d)).slice(0,3).map(x=>[x.n,x.d])]);
  candidates.forEach(([n,d],j)=>cards.push(card(e,g,-1.35+j*.90,1.13,.28,n,d,{onGrab:()=>!busy,onPlace:(obj,a,b,reset,mount)=>{
   if(busy)return false;const p=aim(e,g,-.46);if(!p||Math.abs(p.x-1.12)>.45||Math.abs(p.y-1.83)>.42){return reset();}
   if(a*t.d!==t.n*b){e.audio.play('error');ctx.feedback?.('Dieser Bruch passt nicht zum Modell.');return reset();}
   if(!mount(g.localToWorld(V(1.12,1.83,-.44)))){e.audio.play('error');ctx.feedback?.('Der Steckplatz ist blockiert. Hebe die Karte etwas an.');return false;}busy=true;
   if(i===9){slot.mesh.visible=false;slot.frame.visible=false;cards.forEach(c=>c.group.visible=false);stationFinish(ctx,'f0',board);return true;}
   e.audio.play('confirm');later(ctx,()=>{i++;draw();});return true;
  }})));
 }draw();
}
function ordering(ctx,g){
 const e=ctx.engine,board=screen(g,3.65,1.30,0,1.84,-.55);let i=0,cards=[],placed=new Array(5).fill(null),busy=false;
 const rounds=fresh(ctx,'f1',orderingTasks);
 const xs=Array.from({length:5},(_,j)=>-1.38+j*.69);
 const slots=xs.map((x,j)=>screen(g,.56,.73,x,1.75,-.51,(c,w,h)=>{text(c,''+(j+1),w/2,h/2,h*.26,'#789ea5');}));
 function draw(){
  if(cards.length)erase(e,cards);cards=[];placed.fill(null);busy=false;
  board.render((c,w,h)=>{text(c,'Ordne von klein nach gross',w/2,h*.105,h*.10);text(c,'kleinster   →   grösster',w/2,h*.22,h*.07,'#b0d1d5');text(c,'Runde '+(i+1)+' / '+rounds.length,w/2,h*.95,h*.07,'#b0d1d5');});
  shuffle(rounds[i]).forEach(([n,d],j)=>{let C;C=card(e,g,xs[j],1.11,.28,n,d,{onGrab:()=>{if(busy)return false;const k=placed.indexOf(C);if(k>=0)placed[k]=null;return true;},onPlace:(obj,a,b,reset,mount)=>{
   const p=aim(e,g,-.45);const k=p?xs.findIndex(x=>Math.abs(p.x-x)<.34&&Math.abs(p.y-1.75)<.43):-1;
   if(k<0){return reset();}if(placed[k]){ctx.feedback?.('Dieser Platz ist besetzt. Nimm die Tafel zuerst heraus.');return false;}
   if(!mount(g.localToWorld(V(xs[k],1.75,-.43)))){e.audio.play('error');ctx.feedback?.('Der Steckplatz ist blockiert. Hebe die Karte etwas an.');return false;}placed[k]=C;
   if(placed.every(Boolean)){
    if(placed.every((v,l)=>l===0||placed[l-1].n*v.d<v.n*placed[l-1].d)){
     busy=true;if(i===rounds.length-1){slots.forEach(s=>{s.mesh.visible=false;s.frame.visible=false});cards.forEach(c=>c.group.visible=false);stationFinish(ctx,'f1',board);return true;}e.audio.play('confirm');later(ctx,()=>{i++;draw()});
    }else {e.audio.play('error');ctx.feedback?.('Die Reihenfolge stimmt noch nicht.');}
   }return true;
  }});cards.push(C);});
 }draw();
}
function numeric(ctx,g,id,arr,heading){keypad(ctx,g,id,arr.map(([prompt,n,d])=>({prompt,n,d,heading})),{fractionMode:true});}
// Kreidetafel: grafische Fläche und exakte, vollständig gekürzte Eingabe.
function reduction(ctx,g){
 const e=ctx.engine,p=screen(g,3.55,1.65,0,1.97,-.51),tasks=fresh(ctx,'f2',reducingTasks);let i=0,busy=false;
 function draw(solved=false){const t=tasks[i];p.render((c,w,h)=>{
  c.fillStyle='#23443b';c.fillRect(0,0,w,h);text(c,'Kürze vollständig  ·  '+(i+1)+' / '+tasks.length,w/2,h*.10,h*.083,'#dbe8d7');
  const cols=t.b%2===0&&t.b>10?t.b/2:t.b,rows=t.b/cols,W=w*.85,H=h*.34,x=(w-W)/2,y=h*.20;
  for(let j=0;j<t.b;j++){const X=x+(j%cols)*W/cols,Y=y+Math.floor(j/cols)*H/rows;c.fillStyle=j<t.a?'#9bceb0':'#3c5b52';c.fillRect(X+2,Y+2,W/cols-4,H/rows-4);c.strokeStyle='#d9e7d8';c.lineWidth=2;c.strokeRect(X+2,Y+2,W/cols-4,H/rows-4);}
  c.font='italic bold '+h*.16+'px "Segoe Print", "Comic Sans MS", cursive';c.fillStyle='#f3eedc';c.textAlign='center';c.textBaseline='middle';c.fillText(t.a+'/'+t.b+' = '+(solved?t.n+'/'+t.d:'___ / ___'),w/2,h*.72);
  text(c,solved?'Richtig gekürzt':'Klicke auf die Tafel, um den Bruch einzutragen.',w/2,h*.91,h*.063,solved?'#94f0b0':'#dce8d7');
 });}
 e.register(p.mesh,{interactive:true,solid:false,hoverHint:'Bruch vollständig kürzen',onClick:()=>{
  if(busy)return;const t=tasks[i];ctx.askText('Brüche kürzen','Bruch '+t.a+'/'+t.b+' vollständig kürzen (Zähler/Nenner)',value=>{
   if(!answerIs(value,t.n,t.d))return false;busy=true;draw(true);if(i===tasks.length-1){ctx.done('f2');return true;}e.audio.play('confirm');later(ctx,()=>{i++;busy=false;draw()});return true;
  });
 }});draw();return {p,tasks};
}
function equivalents(ctx,g){
 const e=ctx.engine,board=screen(g,3.65,1.50,0,1.99,-.55),rounds=fresh(ctx,'f6',equivalentTasks),xs=[-.75,0,.75];let i=0,cards=[],placed=[null,null,null],busy=false;
 const slots=xs.map(x=>screen(g,.56,.73,x,1.68,-.51,(c,w,h)=>text(c,'?',w/2,h/2,h*.28,'#a2c4c6')));
 function draw(){
  if(cards.length)erase(e,cards);cards=[];placed.fill(null);busy=false;const t=rounds[i];
  board.render((c,w,h)=>{text(c,'Welche drei Brüche sind gleich viel?',w/2,h*.095,h*.095);text(c,'Ziel: '+t.target.join('/'),w/2,h*.23,h*.13,'#b5f3cc');text(c,'Drei passende Tafeln einsetzen · drei bleiben übrig',w/2,h*.365,h*.060,'#bcdde1');text(c,(i+1)+' / '+rounds.length,w*.93,h*.22,h*.075,'#bcdde1');});
  t.cards.forEach(([n,d],j)=>{let C;C=card(e,g,-1.45+j*.58,1.13,.48,n,d,{onGrab:()=>{if(busy)return false;const k=placed.indexOf(C);if(k>=0)placed[k]=null;return true;},onPlace:(obj,a,b,reset,mount)=>{
   const p=aim(e,g,-.45),k=p?xs.findIndex(x=>Math.abs(p.x-x)<.33&&Math.abs(p.y-1.68)<.40):-1;
   if(k<0)return undefined;if(placed[k])return false;
   if(!mount(g.localToWorld(V(xs[k],1.68,-.43))))return false;placed[k]=C;
   if(placed.every(Boolean)){
    if(placed.every(v=>fracEq([v.n,v.d],t.target))){busy=true;if(i===rounds.length-1){slots.forEach(s=>{s.mesh.visible=false;s.frame.visible=false});cards.forEach(c=>c.group.visible=false);stationFinish(ctx,'f6',board);}else{e.audio.play('confirm');later(ctx,()=>{i++;draw()});}}
    else{e.audio.play('error');ctx.feedback?.('Noch nicht alle drei Brüche sind gleichwertig. Tausche die Tafeln aus.');}
   }return true;
  }});cards.push(C);});
 }draw();return {get cards(){return cards;},get placed(){return placed;},rounds,board};
}
export function buildFractions(ctx){
 const e=ctx.engine,p=[[-6.5,-4.3,Math.PI/2],[-6.5,0,Math.PI/2],[-6.5,4.3,Math.PI/2],[6.5,-4.3,-Math.PI/2],[6.5,0,-Math.PI/2],[6.5,4.3,-Math.PI/2],[-3.5,-7,0],[-4.1,7,Math.PI]];
 const tables=p.map(([x,z,a],i)=>{
  if(i===2){const wall=new T.Group();wall.name=names[i];wall.position.set(-7.75,0,z);wall.rotation.y=a;e.add(wall);return wall;}
  const g=table(e,x,z,a,i===6?'':names[i],i===7?3.5:3.9);if(i===6)g.name=names[i];return g;
 });
 matching(ctx,tables[0]);ordering(ctx,tables[1]);const reduce=reduction(ctx,tables[2]);
 numeric(ctx,tables[3],'f3',fresh(ctx,'f3',expandingTasks),'Erweitern');
 const cake=buildCake(ctx,tables[4]),jug=buildJugs(ctx,tables[5]),equal=equivalents(ctx,tables[6]),liquid=buildLiquid(ctx,tables[7]);
 return {cake,jug,equal,liquid,reduce};
}
