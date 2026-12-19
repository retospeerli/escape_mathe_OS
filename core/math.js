export const gcd=(a,b)=>{a=Math.abs(a);b=Math.abs(b);while(b)[a,b]=[b,a%b];return a};
export const lcm=(a,b)=>a/gcd(a,b)*b;
export const prime=n=>Number.isInteger(n)&&n>1&&Array.from({length:Math.max(0,Math.floor(Math.sqrt(n))-1)},(_,i)=>i+2).every(i=>n%i!==0);
export function factors(n){let out=[];for(let p=2;p*p<=n;p++){while(n%p===0){out.push(p);n/=p}}if(n>1)out.push(n);return out}
export const rand=(a,b)=>Math.floor(Math.random()*(b-a+1))+a;
export const pick=a=>a[rand(0,a.length-1)];
export const shuffle=a=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=rand(0,i);[b[i],b[j]]=[b[j],b[i]]}return b};
export function frac(n,d){const k=gcd(n,d);return [n/k,d/k]}
export const fr=(n,d)=>'<span class="fraction"><span>'+n+'</span><span>'+d+'</span></span>';
export function readFrac(v){let m=v.trim().match(/^([+-]?\d+)\s*\/\s*([1-9]\d*)$/);if(m)return [+m[1],+m[2]];if(/^[+-]?\d+$/.test(v.trim()))return [+v.trim(),1];return null}
export const eqFrac=(v,n,d,reduced=false)=>{const a=readFrac(v);return !!a&&a[0]*d===a[1]*n&&(!reduced||gcd(...a)===1)};
export function int(v,n){return /^\s*[+-]?\d+\s*$/.test(v)&&Number(v)===n}
export function num(v,n){let s=v.trim().replace(',','.');return /^-?\d+(\.\d+)?$/.test(s)&&Math.abs(+s-n)<1e-8}
export function cardMatch(deck){return deck.every(c=>deck.filter(d=>d.key===c.key).length===2)}
