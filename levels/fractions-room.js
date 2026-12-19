import {T,V,table,screen,panel,button,card,text,fraction,material,box,shuffle,later,stationFinish,keypad} from '../core/stations3d.js';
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
   if(!mount(g.localToWorld(V(1.12,1.83,-.44)))){e.audio.play('error');ctx.feedback?.('Der Steckplatz ist blockiert. Hebe die Karte etwas an.');return false;}busy=true;e.audio.play('confirm');
   if(i===9){slot.mesh.visible=false;slot.frame.visible=false;cards.forEach(c=>c.group.visible=false);stationFinish(ctx,'f0',board);return true;}
   later(ctx,()=>{i++;draw();});return true;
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
   if(k<0){return reset();}if(placed[k]){if(!placed[k].reset()){e.audio.play('error');return false;}placed[k]=null;}
   if(!mount(g.localToWorld(V(xs[k],1.75,-.43)))){e.audio.play('error');ctx.feedback?.('Der Steckplatz ist blockiert. Hebe die Karte etwas an.');return false;}placed[k]=C;
   if(placed.every(Boolean)){
    if(placed.every((v,l)=>l===0||placed[l-1].n*v.d<v.n*placed[l-1].d)){
     e.audio.play('confirm');busy=true;if(i===rounds.length-1){slots.forEach(s=>{s.mesh.visible=false;s.frame.visible=false});cards.forEach(c=>c.group.visible=false);stationFinish(ctx,'f1',board);return true;}later(ctx,()=>{i++;draw()});
    }else {e.audio.play('error');ctx.feedback?.('Die Reihenfolge stimmt noch nicht.');}
   }return true;
  }});cards.push(C);});
 }draw();
}
function numeric(ctx,g,id,arr,heading){keypad(ctx,g,id,arr.map(([prompt,n,d])=>({prompt,n,d,heading})),{fractionMode:true});}
export const jugRounds=[{D:12,A:4,B:7,target:3},{D:8,A:3,B:5,target:4},{D:12,A:5,B:8,target:2}];
const fmt=(n,d)=>{const [a,b]=reduce(n,d);return b===1?''+a:a+'/'+b};
export function jugStep(a,b,A,B,action){switch(action){case 'fillA':return[A,b];case 'fillB':return[a,B];case 'emptyA':return[0,b];case 'emptyB':return[a,0];case 'AB':{let p=Math.min(a,B-b);return[a-p,b+p];}case 'BA':{let p=Math.min(b,A-a);return[a+p,b-p];}default:return[a,b];}}
function buckets(ctx,g){
 const e=ctx.engine,board=screen(g,3.65,.92,0,2.05,-.55);let round=0,values=[0,0],chosen=-1,busy=false,water=[],labels=[],vessels=[],flow=null,flowTime=0;
 const dims=[.95,.95,.88],xs=[-1.12,0,1.12];
 const glass=new T.MeshPhysicalMaterial({color:0xb3d9dc,transparent:true,opacity:.19,roughness:.15,metalness:.02,depthWrite:false,side:T.DoubleSide});
 const waterMat=new T.MeshStandardMaterial({color:0x2296c9,transparent:true,opacity:.82,roughness:.22});
 for(let j=0;j<3;j++){
  const root=new T.Group();root.position.set(xs[j],.8,.15);root.name=j<2?'Eimer '+(j===0?'A':'B'):'Prüfgefäss';g.add(root);
  const shell=new T.Mesh(new T.CylinderGeometry(.34,.34,1,32,1,true),glass);shell.position.y=.50;root.add(shell);
  const bottom=new T.Mesh(new T.CylinderGeometry(.35,.35,.055,32),material(0x4c6a74));bottom.position.y=.03;root.add(bottom);
  const rim=new T.Mesh(new T.TorusGeometry(.34,.023,8,32),material(0xaacdd1));rim.rotation.x=Math.PI/2;rim.position.y=1;root.add(rim);
  const fluid=new T.Mesh(new T.CylinderGeometry(.319,.319,1,32),waterMat.clone());fluid.userData.noCollider=true;fluid.scale.y=.001;fluid.position.y=.055;root.add(fluid);water.push(fluid);
  const marks=new T.Group();root.add(marks);vessels.push({root,shell,rim,marks});
  const lab=panel(g,.84,.29,xs[j],.95,.55,null,'#173946');labels.push(lab);
  e.register(root,{solid:true,interactive:true,hoverHint:j<2?'Eimer anklicken, dann Ziel wählen':'Gemessene Menge hierhin giessen',onClick:()=>select(j)});
  e.register(lab.mesh,{solid:false,interactive:true,hoverHint:j<2?'Eimer auswählen / umfüllen':'Prüfgefäss',onClick:()=>select(j)});
 }
 // Hahn und Ablauf sind reale Bedienobjekte am vorderen Rand.
 const faucet=new T.Group();faucet.position.set(-1.55,1.04,-.54);g.add(faucet);
 faucet.add(box(.08,.65,.08,material(0xa2b6b7),0,.37,0),box(.38,.08,.08,material(0xa2b6b7),.15,.68,0),box(.08,.20,.08,material(0xa2b6b7),.30,.59,0));
 const fillBtn=button(e,g,-1.36,.87,.83,.83,.22,'Hahn',()=>act('fill'),{hint:'Gewählten Eimer bis zum Rand füllen'});
 e.register(faucet,{solid:true,interactive:true,hoverHint:'Gewählten Eimer füllen',onClick:()=>act('fill')});
 const drain=button(e,g,0,.87,.83,.83,.22,'Ablauf',()=>act('empty'),{hint:'Gewählten Eimer vollständig entleeren'});
 button(e,g,1.36,.87,.83,.83,.22,'Reset',()=>{if(!busy){values=[0,0];chosen=-1;draw();}});
 const stream=new T.Mesh(new T.CylinderGeometry(.036,.036,1,12),waterMat.clone());stream.visible=false;stream.userData.noCollider=true;g.add(stream);
 const cap=j=>j===0?jugRounds[round].A:j===1?jugRounds[round].B:jugRounds[round].D;
 const refresh=()=>{const r=jugRounds[round];vessels.forEach((v,j)=>{const h=cap(j)/r.D*.91+.10;v.shell.scale.y=h;v.shell.position.y=h/2;v.rim.position.y=h;v.marks.clear();for(let k=1;k<=cap(j);k++){const mark=box(k===cap(j)?.18:.10,.009,.008,material(0xc6e2e2),-.17,.05+k/r.D*.91,.312);mark.userData.noCollider=true;v.marks.add(mark);}});};
 function draw(msg=''){
  const r=jugRounds[round];board.render((c,w,h)=>{text(c,'Miss exakt '+fmt(r.target,r.D)+' des Ganzen ab',w/2,h*.24,h*.20,'white','center',w*.94);text(c,'Eimer anklicken → Hahn / anderer Eimer / Ablauf',w/2,h*.55,h*.104,'#b8dbe0');text(c,msg||('Runde '+(round+1)+' / '+jugRounds.length),w/2,h*.83,h*.12,msg?'#f1d19b':'#aad7dd');});
  labels.forEach((p,j)=>p.render((c,w,h)=>{if(chosen===j){c.fillStyle='#33795d';c.fillRect(0,0,w,h);}text(c,j<2?('Eimer '+(j===0?'A':'B')+' · max '+fmt(cap(j),r.D)):'Prüfgefäss · 1',w/2,h*.25,h*.20,'#f2f7f6');text(c,j<2?fmt(values[j],r.D):'Ziel '+fmt(r.target,r.D),w/2,h*.72,h*.37,'#9fe5bd');}));
 }
 function animate(from,to){const a=from,b=to;const v=b.clone().sub(a);stream.position.copy(a.clone().add(b).multiplyScalar(.5));stream.scale.y=v.length();stream.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());stream.visible=true;flowTime=.65;e.audio.tone(210,110,.45,.033,'triangle');}
 function act(op){if(busy||chosen<0){if(!busy)e.audio.play('error');return;}const r=jugRounds[round],j=chosen,pre=values[j];values=jugStep(...values,r.A,r.B,(op==='fill'?'fill':'empty')+(j===0?'A':'B'));animate(op==='fill'?V(-1.26,1.8,-.54):V(xs[j],1.4,.15),op==='fill'?V(xs[j],.86,.15):V(0,.83,.62));chosen=-1;draw();}
 function select(j){if(busy)return;const r=jugRounds[round];if(chosen<0){if(j===2){e.audio.play('error');return;}chosen=j;draw('Wähle Hahn, Ablauf oder Zielgefäss.');return;}
 if(j===chosen){chosen=-1;draw();return;}
 const src=chosen;chosen=-1;
 if(j===2){if(values[src]===r.target){animate(V(xs[src],1.4,.15),V(xs[2],.95,.15));values[src]=0;flow=r.target/r.D;busy=true;e.audio.play('confirm');draw('✓ Genau richtig!');if(round===jugRounds.length-1){stationFinish(ctx,'f5',board);return;}later(ctx,()=>{round++;values=[0,0];flow=null;busy=false;refresh();draw();},1000);}
 else{e.audio.play('error');draw('Die Menge stimmt noch nicht.');}return;}
 values=jugStep(...values,r.A,r.B,src===0?'AB':'BA');animate(V(xs[src],1.4,.15),V(xs[j],.92,.15));draw();}
 ctx.updates.push(dt=>{const r=jugRounds[round];for(let j=0;j<3;j++){const target=.91*(j<2?values[j]/r.D:flow||0);const h=T.MathUtils.lerp(water[j].scale.y,Math.max(.001,target),Math.min(1,dt*5));water[j].scale.y=h;water[j].position.y=.055+h/2;}if(flowTime>0){flowTime-=dt;if(flowTime<=0)stream.visible=false;}});
 refresh();draw();
}
export function buildFractions(ctx){
 const p=[[-6,-4.3,Math.PI/2],[-6,0,Math.PI/2],[-6,4.3,Math.PI/2],[6,-4.3,-Math.PI/2],[6,0,-Math.PI/2],[6,4.3,-Math.PI/2]];
 const tables=p.map(([x,z,a],i)=>table(ctx.engine,x,z,a,names[i]));
 matching(ctx,tables[0]);ordering(ctx,tables[1]);
 numeric(ctx,tables[2],'f2',[['6/8 vollständig kürzen',3,4],['10/15 vollständig kürzen',2,3],['12/18 vollständig kürzen',2,3],['18/24 vollständig kürzen',3,4],['14/35 vollständig kürzen',2,5],['24/36 vollständig kürzen',2,3]],'Kürzen');
 numeric(ctx,tables[3],'f3',[['1/2 mit 3 erweitern',3,6],['2/3 mit 4 erweitern',8,12],['3/5 mit 2 erweitern',6,10],['5/6 auf Nenner 24',20,24],['3/4 auf Nenner 20',15,20],['2/7 mit 5 erweitern',10,35]],'Erweitern');
 numeric(ctx,tables[4],'f4',[['1/4 + 2/4',3,4],['1/2 + 1/4',3,4],['5/6 − 1/3',1,2],['2/3 + 1/6',5,6],['3/4 − 1/8',5,8],['1/3 + 1/6',1,2]],'Berechne und kürze vollständig');
 buckets(ctx,tables[5]);
}
