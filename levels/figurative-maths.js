// Mathematische Modelle ohne DOM oder Three.js: gemeinsam für Glastafel,
// 3D-Projektion und Tests. Koordinaten in Einheitslängen.
export const FIBONACCI=Object.freeze([1,1,2,3,5,8,13,21,34,55,89]);
export const FIBONACCI_ANSWERS=Object.freeze(FIBONACCI.slice(7));
export const ODD_TERMS=Object.freeze(Array.from({length:9},(_,i)=>2*i+1));
export const ODD_SUM=ODD_TERMS.reduce((a,b)=>a+b,0);
export const NUMBER_COLORS=Object.freeze([0x64cfff,0xb897fa,0x7af0ca,0xe4c464,0xff8d9d,0x55bfff,0xb3f267,0xffa65d,0xb2a0ff,0x50e6cf,0xf5d477]);
const PI=Math.PI,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=v=>{v=clamp(v);return v*v*(3-2*v);},lerp=(a,b,t)=>a+(b-a)*t;
export function fibonacciTiles(count=11){
 const all=[];let bounds={minX:0,maxX:1,minY:0,maxY:1};
 for(let i=0;i<Math.min(count,FIBONACCI.length);i++){
  const s=FIBONACCI[i];let x=0,y=0,cx=1,cy=0,a=PI;
  if(i){
   switch((i-1)%4){
    case 0:x=bounds.maxX;y=bounds.minY;cx=x;cy=y;a=PI/2;break;
    case 1:x=bounds.minX;y=bounds.minY-s;cx=x;cy=y+s;a=0;break;
    case 2:x=bounds.minX-s;y=bounds.minY;cx=x+s;cy=y+s;a=-PI/2;break;
    case 3:x=bounds.minX;y=bounds.maxY;cx=x+s;cy=y;a=PI;break;
   }
   bounds={minX:Math.min(bounds.minX,x),maxX:Math.max(bounds.maxX,x+s),minY:Math.min(bounds.minY,y),maxY:Math.max(bounds.maxY,y+s)};
  }
  all.push({i,n:i+1,s,x,y,cx,cy,a,b:a-PI/2,color:NUMBER_COLORS[i],bounds:{...bounds}});
 }
 return all;
}
export const FIB_TILES=fibonacciTiles();
export function arcPoint(tile,fraction){const a=lerp(tile.a,tile.b,clamp(fraction));return [tile.cx+tile.s*Math.cos(a),tile.cy+tile.s*Math.sin(a)];}
export const FIB_STEP=2.2,FIB_DURATION=FIB_STEP*11+2,CONE_DURATION=12,SPIRAL_TOTAL=FIB_DURATION+30;
export function fibonacciFrame(time){
 const q=clamp(time,0,FIB_STEP*11),idx=Math.min(10,Math.floor(q/FIB_STEP)),phase=clamp((q-idx*FIB_STEP)/FIB_STEP);
 const current=FIB_TILES[idx],previous=FIB_TILES[Math.max(0,idx-1)],zoom=ease(phase/.29),bounds={};
 for(const k of ['minX','maxX','minY','maxY'])bounds[k]=lerp(previous.bounds[k],current.bounds[k],zoom);
 // Im frühen Zoom wächst das neue Quadrat genau dort, wo es angefügt wird.
 const fill=clamp((phase-.12)/.22),arc=clamp((phase-.35)/.52);
 return {idx,phase,bounds,fill,arc,finished:time>=FIB_STEP*11};
}
// Die ersten n ungeraden Zahlen als 2 Reihen (n−1)+ (n−1) und 1 Ecke.
// Beim Umbau werden dieselben Einheitsquadrate verschoben, niemals erzeugt/verloren.
export const ODD_STEP=3.25,ODD_DURATION=ODD_STEP*9+2;
export function oddCells(k){
 if(!Number.isInteger(k)||k<1||k>9)throw new RangeError('n muss 1..9 sein');
 const a=[];
 for(let j=0;j<k-1;j++){
  a.push({source:[j,0],target:[j,k-1],color:NUMBER_COLORS[k-1],corner:false});
  a.push({source:[j,1],target:[k-1,j],color:NUMBER_COLORS[k-1],corner:false});
 }
 a.push({source:[k-1,k===1?0:1],target:[k-1,k-1],color:0xff807c,corner:true});
 return a;
}
export function oddFrame(time){
 const cl=clamp(time,0,ODD_STEP*9),k=Math.min(9,Math.floor(cl/ODD_STEP)+1),phase=clamp((cl-(k-1)*ODD_STEP)/ODD_STEP),morph=ease((phase-.19)/.37),slide=ease((phase-.60)/.31);
 const completed=[];for(let i=1;i<k;i++)for(const c of oddCells(i))completed.push({...c,x:c.target[0],y:c.target[1],layer:i});
 const active=oddCells(k).map(c=>({...c,x:lerp(c.source[0],c.target[0],morph)+11*(1-slide),y:lerp(c.source[1],c.target[1],morph),layer:k}));
 return {k,phase,completed,active,morph,slide,finished:time>=ODD_STEP*9,stage:phase<.19?'rectangle':phase<.60?'angle':phase<.91?'join':'square'};
}
// Idealer freier Fall aus der Ruhe. Dieselben neun Zeitschritte wie
// bei der Quadratanimation; jeder reale Zeitabschnitt ist 0,10 s lang.
// s(t)=½gt². Die Strecken in gleichen Zeitintervallen verhalten sich
// daher wie 1:3:5:…:17, nicht die Geschwindigkeiten.
export const FALL_GRAVITY=9.81,FALL_DT=.1,FALL_UNIT=.5*FALL_GRAVITY*FALL_DT**2;
export const FALL_TOTAL=FALL_UNIT*ODD_SUM;
export function fallFrame(time){
 const steps=clamp(time/ODD_STEP,0,ODD_TERMS.length),seconds=steps*FALL_DT;
 const units=steps**2,distance=FALL_UNIT*units;
 const intervals=ODD_TERMS.map((term,i)=>{
  const n=i+1,from=i*i,to=n*n,filled=clamp(units-from,0,term);
  return {n,term,from,to,filled,complete:units>=to-1e-9,color:NUMBER_COLORS[i]};
 });
 return {steps,seconds,units,distance,velocity:FALL_GRAVITY*seconds,intervals,finished:steps>=ODD_TERMS.length};
}
// Zapfenmodell: die Skalenschuppen werden im Goldenen Winkel angeordnet.
// Die Restklassen modulo 8 bzw. 13 ergeben 8 bzw. 13 disjunkte Spiralzüge.
// 8*goldener Winkel und 13*goldener Winkel haben entgegengesetzte Drehsinne.
export const GOLDEN_ANGLE=2*PI*(1-2/(1+Math.sqrt(5)));
export const CONE_COUNT=117;
export function conePoints(count=CONE_COUNT){
 return Array.from({length:count},(_,i)=>{
  const t=(i+.5)/count,a=i*GOLDEN_ANGLE,r=Math.sqrt(t),profile=Math.pow(Math.sin(PI*(.13+.87*t)),.64);
  return {i,t,a,x:r*Math.cos(a),y:r*Math.sin(a),r3:.78*profile,y3:1.18-2.36*t};
 });
}
export function spiralFamilies(step,count=CONE_COUNT){
 if(![8,13].includes(step))throw new RangeError('8 oder 13 Spiralzüge');
 return Array.from({length:step},(_,start)=>Array.from({length:Math.ceil((count-start)/step)},(_,k)=>start+k*step));
}
export function coneFrame(time){
 // Nacheinander beide Familien, abschliessend beide gleichzeitig.
 const t=clamp(time,0,CONE_DURATION);
 return {a:Math.min(8,t/3.6*8),b:Math.min(13,Math.max(0,(t-4.6)/5.0*13)),both:t>=9.6,t};
}
export const LESSONS=Object.freeze({
 fibonacci:{id:'holo-fibonacci',name:'Fibonacci · Zahlen und Spiralen',answers:FIBONACCI_ANSWERS,duration:SPIRAL_TOTAL},
 odd:{id:'holo-odd',name:'Ungerade Zahlen · Quadratzahlen',answers:[ODD_SUM],duration:ODD_DURATION}
});
export function lessonFor(difficulty,number){return difficulty===0?number===1?'fibonacci':number===2?'odd':null:null;}
