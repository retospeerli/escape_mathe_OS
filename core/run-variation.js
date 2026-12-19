// Pro Raum und Station wird die letzte Zusammenstellung ausgeschlossen.
// Keine Nutzerdaten: nur Aufgabensignaturen und Figuren werden gespeichert.
const memory=new Map();
export const rand=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
export const shuffle=a=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=rand(0,i);[b[i],b[j]]=[b[j],b[i]];}return b;};
export const pick=a=>a[rand(0,a.length-1)];
export const gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a);
export const lcm=(a,b)=>a*b/gcd(a,b);
export const reduce=(n,d)=>[n/gcd(n,d),d/gcd(n,d)];
export function freshFactory(scope,storage){
 if(storage===undefined){try{storage=globalThis.localStorage;}catch{}}
 return (key,make,signature=JSON.stringify)=>{
  const id='maths.variation.v2.'+scope+'.'+key;let history=memory.get(id)||[];
  try{history=JSON.parse(storage?.getItem(id)||'null')||history;}catch{}
  // Bei kleinen Figurenpools wird jede verfügbare Figur einmal verwendet,
  // bevor die am längsten nicht gespielte wieder erscheint.
  let value,sig,best=-1;
  for(let i=0;i<80;i++){const candidate=make(),s=signature(candidate),rank=history.indexOf(s);if(rank===-1){value=candidate;sig=s;break;}if(rank>best){best=rank;value=candidate;sig=s;}}
  history=[sig,...history.filter(s=>s!==sig)].slice(0,32);memory.set(id,history);
  try{storage?.setItem(id,JSON.stringify(history));}catch{}return value;
 };
}
export const fresh=(ctx,key,make,fallback,signature)=>ctx.fresh?ctx.fresh(key,make,signature):fallback===undefined?make():fallback;
export const fractions=(min=2,max=12)=>Array.from({length:max-min+1},(_,i)=>i+min).flatMap(d=>Array.from({length:d-1},(_,i)=>i+1).filter(n=>gcd(n,d)===1).map(n=>[n,d]));
export const fracEq=(a,b)=>a[0]*b[1]===b[0]*a[1];
export const fmt=([n,d])=>n+'/'+d;
export const answerIs=(value,n,d)=>{const m=String(value).match(/^\s*(\d+)\s*\/\s*(\d+)\s*$/);return !!m&&+m[1]===n&&+m[2]===d;};
