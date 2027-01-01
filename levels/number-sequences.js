// Original number-series generator. The physical docking and progress APIs are
// exactly those used by the other apparatus. No global input handler.
import {T,box,material,panel,text,pedestal,docks} from '../core/spatial-station.js';
import {rand,shuffle} from '../core/run-variation.js';
const fmt=n=>String(n).replace('-','−');
export const SEQUENCE_TYPES=Object.freeze([
 ['plus','01 · Addieren'],['minus','02 · Subtrahieren'],
 ['growing','03 · Wachsende Abstände'],['growingDown','04 · Wachsende Abstände rückwärts'],
 ['alternatingAdd','05 · Wechselnde Plus-/Minusschritte'],['alternating','06 · Wechselnde Operatoren'],
 ['interleaved','07 · Verschachtelte Reihen'],['squares','08 · Quadratzahlen'],
 ['fibonacci','09 · Fibonacci-artige Folgen']
]);
export function makeSequence(kind,difficulty=0){
 const d=Math.min(2,Math.max(0,difficulty)),v=[],steps=7;
 let rule='',x=rand(12,40),a=rand(2+d,6+3*d),b=rand(2,5+d);
 switch(kind){
 case 'plus':for(let i=0;i<steps;i++)v.push(x+i*a);rule='Immer +'+a;break;
 case 'minus':x+=6*a;for(let i=0;i<steps;i++)v.push(x-i*a);rule='Immer −'+a;break;
 case 'growing':v.push(x);for(let i=1;i<steps;i++)v.push(v[i-1]+a+(i-1)*b);rule='Abstände: '+a+', '+(a+b)+', '+(a+2*b)+' … (jeweils +'+b+')';break;
 case 'growingDown':x=rand(45,75)+6*a+15*b;v.push(x);for(let i=1;i<steps;i++)v.push(v[i-1]-a-(i-1)*b);rule='Abziehen: '+a+', '+(a+b)+', '+(a+2*b)+' … (jeweils um '+b+' mehr)';break;
 case 'alternatingAdd':{x=rand(15,30);a=rand(7+d,14+2*d);b=rand(2,6+d);v.push(x);for(let i=1;i<steps;i++)v.push(v[i-1]+(i%2?a:-b));rule='Abwechselnd +'+a+' und −'+b;break;}
 case 'alternating':{
  x=rand(6,12);a=rand(2,3+d);b=rand(1,4+d);v.push(x);
  for(let i=1;i<steps;i++)v.push(i%2?v[i-1]*a:v[i-1]+(d===0?b:-b));
  rule='Abwechselnd ×'+a+' und '+(d===0?'+':'−')+b;break;
 }
 case 'interleaved':{const y=rand(65,100);for(let i=0;i<steps;i++)v.push(i%2?y-Math.floor(i/2)*b:x+Math.floor(i/2)*a);rule='Ungerade Plätze: +'+a+'; gerade Plätze: −'+b;break;}
 case 'squares':{const start=rand(3+d,8+d);for(let i=0;i<steps;i++)v.push((start+i)**2);rule='Quadrate von '+start+'², '+(start+1)+'², '+(start+2)+'² …';break;}
 case 'fibonacci':{const first=rand(6+d,12+3*d);v.push(first,first+rand(1,5+d));for(let i=2;i<steps;i++)v.push(v[i-1]+v[i-2]);rule='Jeweils die beiden vorherigen Zahlen addieren';break;}
 default:throw Error('Unbekannter Reihentyp');
 }
 const answers=v.slice(5),options=new Set(answers);
 for(let i=1;options.size<6;i++){
  for(const n of answers){if(options.size>=6)break;const k=n+(i%2?-1:1)*Math.ceil(i/2)*Math.max(1,d+1);if(k>=0)options.add(k);}
 }
 return {kind,values:v,shown:v.slice(0,5),answers,options:shuffle([...options]),rule};
}
export function validateSequence(spec,placed){return placed.length===spec.answers.length&&placed.every((p,i)=>p!=null&&p.value===spec.answers[i]);}
export function sequenceStation(a,kind){
 const {g,e,ctx}=a,spec=ctx.fresh?.(a.id,()=>makeSequence(kind,ctx.difficulty))||makeSequence(kind,ctx.difficulty);
 a.instruct('Finde das Muster. Setze die beiden fehlenden Zahlen in der richtigen Reihenfolge ein.');
 pedestal(a,3.9,.83,1.25);
 // Each term has its own position. The five visible terms share one sharp
 // canvas; the two sockets are actual physical docking targets.
 const w=.47,step=.55,x=i=>(i-3)*step;
 const board=panel(g,3.85,.83,0,2.04,.14,(c,W,H)=>{
  text(c,'Zahlenreihe fortsetzen',W/2,H*.15,H*.17,'#213c4a');
  for(let i=0;i<5;i++){const px=W/2+x(i)/3.85*W;
   c.fillStyle='#dfe9e6';c.fillRect(px-W*.062,H*.30,W*.124,H*.48);
   text(c,fmt(spec.shown[i]),px,H*.55,H*.28,'#182e37','center',W*.11);
  }
  text(c,'?     ?',W*.79,H*.86,H*.13,'#536c75');
 },'#f3f1e8');
 board.mesh.userData.ignoreRay=true;
 const slots=[5,6].map(i=>({p:[x(i),2.04,.235],w,h:.40}));
 const pieces=spec.options.map((value,i)=>({value,caption:fmt(value),name:'Zahl '+value,w:.43,labelWidth:.42,labelHeight:.25,depth:.08,
  home:[(i-2.5)*.57,1.045,.50],mesh:box(.43,.40,.08,material(0xf7f3e6))}));
 const machine=docks(a,{slots,pieces,slotWidth:w,slotHeight:.40,slotDepth:.085,validate:placed=>validateSequence(spec,placed)});
 const result=panel(g,3.85,.26,0,1.49,.145,(c,W,H)=>text(c,'Zwei Zahlenkarten einsetzen',W/2,H/2,H*.53,'#e8f8f4'),'#183a43');
 result.mesh.userData.ignoreRay=true;
 ctx.updates.push(()=>{if(a.solved&&!result.mesh.userData.shownRule){result.mesh.userData.shownRule=true;result.render((c,W,H)=>text(c,'✓ '+spec.rule,W/2,H/2,H*.47,'#b8f3c9','center',W*.97));}});
 return {...machine,spec};
}
