import {T,V,table,screen,panel,button,card,text,fraction,material,box,shuffle,later,stationFinish,keypad} from '../core/stations3d.js';
import {buildJugs} from './jugs-room.js';
export {jugRounds,jugStep} from './jugs-room.js';
export const names=['Brüche zuordnen','Brüche ordnen','Brüche kürzen','Brüche erweitern','Brüche berechnen','Eimerlabor'];
const gcd=(a,b)=>b?gcd(b,a%b):a;
const reduce=(n,d)=>[n/gcd(n,d),d/gcd(n,d)];
function aim(e,g,z){const normal=V(0,0,1).applyQuaternion(g.getWorldQuaternion(new T.Quaternion()));const point=g.localToWorld(V(0,0,z));e.setRay();const p=e.ray.ray.intersectPlane(new T.Plane().setFromNormalAndCoplanarPoint(normal,point),V());if(!p||p.distanceTo(e.camera.position)>e.interactionReach)return null;return g.worldToLocal(p);}
function erase(e,cards){for(const c of cards){e.objects.delete(c.group);e.solids.delete(c.group);e.falling.delete(c.group);c.group.removeFromParent();c.group.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});}}
function matching(ctx,g){
 const e=ctx.engine,board=screen(g,3.6,1.32,0,1.83,-.55),slot=screen(g,.68,.72,1.12,1.83,-.52);
 const tasks=shuffle([[1,2],[1,3],[2,3],[1,4],[3,4],[2,5],[3,5],[4,5],[5,6],[3,8]]).map(([n,d],i)=>({n,d,kind:i%2?'rect':'circle',factor:i%3===0?2:1}));let i=0,cards=[],busy=false;
 slot.render((c,w,h)=>{c.strokeStyle='#9abec2';c.lineWidth=5;c.setLineDash([13,10]);c.strokeRect(9,9,w-18,h-18);text(c,'KARTE',w/2,h*.44,h*.16,'#add5da');text(c,'HIER',w/2,h*.61,h*.16,'#add5da');});
 function draw(){
  if(cards.length)erase(e,cards);cards=[];busy=false;const t=tasks[i],n=t.n*t.factor,d=t.d*t.factor;
  board.render((c,w,h)=>{text(c,'Welcher Bruch ist dargestellt?',w*.37,h*.10,h*.09,'#e3f5f6');text(c,(i+1)+' / 10',w*.88,h*.1,h*.09,'#a6d2d6');const cx=w*.36,cy=h*.54;
   if(t.kind==='circle'){const r=h*.34;for(let k=0;k<d;k++){c.beginPath();c.moveTo(cx,cy);c.arc(cx,cy,r,-Math.PI/2+k*2*Math.PI/d,-Math.PI/2+(k+1)*2*Math.PI/d);c.closePath();c.fillStyle=k<n?'#6bddb1':'#e4e8e0';c.fill();c.strokeStyle='#244b53';c.lineWidth=4;c.stroke();}}
   else{const cols=d<=8?d:d/2,rows=d/cols,W=w*.61,H=h*.45,x=cx-W/2,y=cy-H/2;for(let k=0;k<d;k++){let col=k%cols,row=Math.floor(k/cols);c.fillStyle=k<n?'#6bddb1':'#e4e8e0';c.fillRect(x+col*W/cols,y+row*H/rows,W/cols-3,H/rows-3);}}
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
 const rounds=[[[1,2],[1,5],[3,4],[2,3],[1,4]],[[5,6],[2,7],[3,5],[7,8],[1,2]],[[7,10],[3,8],[5,12],[2,3],[4,5]]];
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
export function buildFractions(ctx){
 const p=[[-6,-4.3,Math.PI/2],[-6,0,Math.PI/2],[-6,4.3,Math.PI/2],[6,-4.3,-Math.PI/2],[6,0,-Math.PI/2],[6,4.3,-Math.PI/2]];
 const tables=p.map(([x,z,a],i)=>table(ctx.engine,x,z,a,names[i]));
 matching(ctx,tables[0]);ordering(ctx,tables[1]);
 numeric(ctx,tables[2],'f2',[['6/8 vollständig kürzen',3,4],['10/15 vollständig kürzen',2,3],['12/18 vollständig kürzen',2,3],['18/24 vollständig kürzen',3,4],['14/35 vollständig kürzen',2,5],['24/36 vollständig kürzen',2,3]],'Kürzen');
 numeric(ctx,tables[3],'f3',[['1/2 mit 3 erweitern',3,6],['2/3 mit 4 erweitern',8,12],['3/5 mit 2 erweitern',6,10],['5/6 auf Nenner 24',20,24],['3/4 auf Nenner 20',15,20],['2/7 mit 5 erweitern',10,35]],'Erweitern');
 numeric(ctx,tables[4],'f4',[['1/4 + 2/4',3,4],['1/2 + 1/4',3,4],['5/6 − 1/3',1,2],['2/3 + 1/6',5,6],['3/4 − 1/8',5,8],['1/3 + 1/6',1,2]],'Berechne und kürze vollständig');
 buildJugs(ctx,tables[5]);
}
