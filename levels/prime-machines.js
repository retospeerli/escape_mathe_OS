import {T,V,box,material,screen,button,text,stationFinish} from '../core/stations3d.js';
import {fresh,rand,shuffle} from '../core/run-variation.js';
import {prime,lcm} from '../core/math.js';
export function sieveMachine(ctx,g,id='p6'){
 const e=ctx.engine,limit=fresh(ctx,'sieve-real',()=>rand(30+4*(ctx.difficulty||0),40+4*(ctx.difficulty||0))),marked=new Set(),buttons=[];
 let done=false;
 const board=screen(g,3.94,.69,0,2.67,-.54);
 function draw(){board.render((c,w,h)=>{text(c,'Sieb des Eratosthenes · 1 bis '+limit,w/2,h*.21,h*.17);text(c,'Streiche die 1 und alle zusammengesetzten Zahlen.',w/2,h*.51,h*.14,'#d9e9e9','center',w*.95);text(c,'Stempel: alle echten Vielfachen einer Primzahl streichen.',w/2,h*.83,h*.12,'#b9d4df','center',w*.95);});}
 function paint(){buttons.forEach((b,j)=>{const n=j+1;b.group.visible=n<=limit;if(n<=limit)b.set(marked.has(n)?'× '+n:String(n),marked.has(n)?'#7b9298':'#e6ece8','#17303d');});}
 function toggle(n){if(done||n>limit)return;marked.has(n)?marked.delete(n):marked.add(n);paint();}
 for(let j=0;j<48;j++)buttons.push(button(e,g,-1.74+(j%8)*.496,2.22-Math.floor(j/8)*.208,.05,.46,.19,String(j+1),()=>toggle(j+1)));
 const stamp=p=>{if(done)return;for(let n=p*2;n<=limit;n+=p)marked.add(n);paint();};
 [2,3,5,7].forEach((p,i)=>button(e,g,-1.45+i*.97,.94,.57,.88,.24,'× '+p,()=>stamp(p)));
 const reset=()=>{if(done)return;marked.clear();paint();};
 const check=()=>{if(done)return;if(marked.size!==Array.from({length:limit},(_,i)=>i+1).filter(n=>!prime(n)).length||Array.from({length:limit},(_,i)=>i+1).some(n=>marked.has(n)===prime(n))){ctx.feedback('Noch nicht richtig – kontrolliere alle Zahlen.');e.audio.play('error');return;}done=true;stationFinish(ctx,id,board,'Sieb vollständig');};
 button(e,g,-.62,1.23,.57,1.10,.23,'Reset',reset);button(e,g,.62,1.23,.57,1.10,.23,'Prüfen',check,{color:'#a8f0bf'});
 draw();paint();return {limit,marked,toggle,stamp,check,reset,get finished(){return done;}};
}
export const trainIntervals=d=>{const pool=[];for(let a=3+d;a<=8+d*3;a++)for(let b=a+1;b<=12+d*3;b++)for(let c=b+1;c<=16+d*3;c++){const k=lcm(lcm(a,b),c);if(k<=90+80*d&&k>Math.max(a,b,c))pool.push([a,b,c]);}return shuffle(pool).slice(0,3);};
export function trainMachine(ctx,g,id='p7'){
 const e=ctx.engine,ts=fresh(ctx,'train-schedules',()=>trainIntervals(ctx.difficulty||0)),board=screen(g,3.92,.79,0,2.55,-.54);
 const trainMat=[material(0xdd9e4e),material(0x5a9aca),material(0x66ae8d)],trackMat=material(0x3d515a),trains=[];
 let round=0,minute=0,busy=false,done=false,age=0,clock=0,phase=0;
 const root=new T.Group();g.add(root);root.userData.noCollider=true;
 for(let i=0;i<3;i++){
  const x=(i-1)*1.15,r=.42,rail=new T.Mesh(new T.TorusGeometry(r,.025,8,48),trackMat);rail.rotation.x=Math.PI/2;rail.position.set(x,.845,-.16);root.add(rail);
  root.add(box(.39,.05,.22,material(0xdcd7af),x+.42,.84,-.16));
  const car=new T.Group();car.add(box(.26,.15,.15,trainMat[i]),box(.12,.11,.13,trainMat[i],.05,.1,0),box(.07,.06,.016,material(0xc9e8ed),.06,.055,.082));root.add(car);trains.push(car);
 }
 function draw(){board.render((c,w,h)=>{text(c,'Zugfahrplan · '+(round+1)+' / '+ts.length,w/2,h*.13,h*.12,'#a9d6dd');text(c,'Abfahrt alle '+ts[round].join(' / ')+' min',w/2,h*.40,h*.23);text(c,'Wann fahren alle erstmals wieder gleichzeitig ab?',w/2,h*.66,h*.12,'#d8e9ef','center',w*.95);text(c,minute+' min',w/2,h*.88,h*.15,'#ffcf7e');});}
 function change(n){if(!busy&&!done){minute=Math.max(0,Math.min(999,minute+n));draw();}}
 function reset(){if(!busy&&!done){minute=0;draw();}}
 function check(){if(busy||done)return;const k=ts[round].reduce(lcm);if(minute!==k){e.audio.play('error');ctx.feedback('Gesucht ist die erste gemeinsame Abfahrt nach dem Start.');return;}busy=true;age=0;clock=0;e.audio.play('confirm');}
 for(const [j,k] of [-10,-1,1,5,10,50].entries())button(e,g,-1.54+j*.62,1.07,.59,.56,.24,(k>0?'+':'')+k,()=>change(k));
 button(e,g,-.65,1.40,.48,1.10,.24,'Reset',reset);button(e,g,.65,1.40,.48,1.10,.24,'Prüfen',check,{color:'#a8f0bf'});
 ctx.updates.push(dt=>{
  if(busy&&!done){age+=dt;clock=Math.min(minute,age/1.35*minute);}else clock=T.MathUtils.lerp(clock,minute,Math.min(1,dt*5));
  ts[round].forEach((p,i)=>{const a=clock/p*Math.PI*2;trains[i].position.set((i-1)*1.15+.42*Math.cos(a),.96,-.16+.42*Math.sin(a));trains[i].rotation.y=-a-Math.PI/2;});
  if(busy&&!done&&age>=1.35){if(round===ts.length-1){done=true;stationFinish(ctx,id,board,'Gemeinsame Abfahrt');}
   else{round++;minute=0;busy=false;draw();}}
 });draw();return {ts,change,reset,check,get round(){return round;},get finished(){return done;}};
}
