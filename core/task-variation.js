import {rand,pick,shuffle,gcd,lcm,fractions,reduce,fmt,fracEq} from './run-variation.js';
const pool=fractions(2,12);
export const matchingTasks=()=>{const kinds=shuffle(Array(5).fill('rect').concat(Array(5).fill('circle')));return shuffle(pool).slice(0,10).map(([n,d],i)=>({n,d,kind:kinds[i],factor:d<=6?rand(1,2):1}));};
export const orderingTasks=()=>Array.from({length:3},()=>shuffle(pool).slice(0,5));
export const reducingTasks=()=>shuffle(fractions(2,9)).slice(0,6).map(([n,d])=>{const k=rand(2,4);return {n,d,a:n*k,b:d*k};});
export const expandingTasks=()=>shuffle(pool).slice(0,6).map(([n,d],i)=>{const k=rand(2,6);return [fmt([n,d])+(i%2?' auf Nenner '+d*k:' mit '+k+' erweitern'),n*k,d*k];});
export const equivalentTasks=()=>shuffle(pool).slice(0,3).map(target=>{
 const [n,d]=target,ks=shuffle([2,3,4,5,6]).slice(0,2);
 return {target,cards:shuffle([target,...ks.map(k=>[n*k,d*k]),...shuffle(pool.filter(x=>!fracEq(x,target))).slice(0,3).map(([a,b])=>{const k=rand(1,3);return [a*k,b*k]})])};
});
// Jeder Summand passt als konvexes Kreissegment; die Summe bleibt <= 1.
export const cakeTasks=()=>shuffle([4,6,8,10,12]).flatMap(D=>{
 const options=[];for(let a=1;a<=D/2;a++)for(let b=a;b<=D/2;b++){if(a+b>=D||gcd(a+b,D)===1||gcd(a,D)>1&&gcd(b,D)>1)continue;options.push({D,a,b});}return shuffle(options).slice(0,2);
}).slice(0,6).map(t=>Math.random()<.5?{...t,a:t.b,b:t.a}:t);
export const liquidTasks=()=>shuffle([4,6,8,10,12]).slice(0,4).map((D,i)=>{
 const sub=i%2===1;let a,b;
 if(sub){a=rand(Math.ceil(D/2),D-1);b=rand(1,a-1);}
 else{a=rand(1,Math.floor(D/2));b=rand(1,D-a);}
 return {D,a,b,sub};
});
export const sieveTasks=()=>{const nums=shuffle(Array.from({length:100},(_,i)=>i+1));return Array.from({length:5},(_,i)=>nums.slice(i*20,i*20+20));};
export const primeFactorTasks=()=>shuffle([...new Set([2,3,5,7,11,13].flatMap(a=>[2,3,5,7,11,13].flatMap(b=>[2,3,5,7].map(c=>a*b*c))))].filter(x=>x<=210)).slice(0,6);
export const packagingTasks=()=>shuffle([2,3,4,5,6,7,8,9]).slice(0,4).map(k=>{
 const [x,y]=pick([[2,3],[2,5],[3,4],[3,5],[4,5]].filter(([a,b])=>k*b<=36));let a=k*x,b=k*y;
 if(Math.random()<.5)[a,b]=[b,a];return [a,b,shuffle([k,...shuffle(Array.from({length:12},(_,i)=>i+1).filter(n=>n!==k)).slice(0,3)]),k];
});
export const gearTasks=()=>shuffle(Array.from({length:9},(_,i)=>i+4).flatMap(a=>Array.from({length:9},(_,i)=>i+4).filter(b=>b>a&&lcm(a,b)<=60).map(b=>[a,b]))).slice(0,4).map(p=>Math.random()<.5?p:p.reverse());
export const divisibilityTasks=()=>{const ds=shuffle([2,3,4,5,9,10]).slice(0,3);
 return shuffle([...ds.map(d=>{const n=d*rand(12,98)+(Math.random()<.5?0:1);return ['Ist '+n+' durch '+d+' teilbar? 1=ja, 0=nein',+(n%d===0)];}),['Welche Ziffer: '+rand(12,98)+'□ ist durch 10 teilbar?',0],['Welche Ziffer: '+rand(12,98)+'□ ist durch 5 teilbar und ungerade?',5]]);
};
export const transferTasks=()=>{const [a,b]=pick(gearTasks()),[x,y,,k]=pick(packagingTasks()),[n,d]=pick(pool),[u,v]=pick(pool),[r,s]=pick(pool),m=rand(2,5),q=reduce(n*v+u*d,d*v);
 return shuffle([{prompt:'Busse alle '+a+' / '+b+' min: wieder zusammen nach ... min?',n:lcm(a,b)},{prompt:x+' Äpfel / '+y+' Birnen: max. gleiche Körbe?',n:k},{prompt:'Kleinster gemeinsamer Nenner von 1/'+d+' und 1/'+v+'?',n:lcm(d,v)},{prompt:fmt([n,d])+' + '+fmt([u,v])+' vollständig gekürzt',n:q[0],d:q[1]},{prompt:fmt([r*m,s*m])+' vollständig kürzen',n:r,d:s}]);
};
export const jugTasks=()=>shuffle([8,10,12,14,16]).slice(0,3).map(D=>{
 const opts=[];for(let A=3;A<D-1;A++)for(let B=A+1;B<D;B++)if(gcd(A,B)===1)for(let target=2;target<B;target++)if(target!==A&&target!==B)opts.push({D,A,B,target});
 return pick(opts);
});
