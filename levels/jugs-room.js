// Reine Rechenlogik; die räumliche Flüssigkeitsmechanik liegt in liquid-lab.js.
import {liquidStation} from './liquid-lab.js';
export {liquidStation as buildJugs};
const gcd=(a,b)=>b?gcd(b,a%b):a;
export const jugRounds=[{D:12,A:4,B:7,target:3},{D:8,A:3,B:5,target:4},{D:12,A:5,B:8,target:2}];
export const fmt=(n,d)=>{const g=gcd(n,d)||1,a=n/g,b=d/g;return b===1?''+a:a+'/'+b;};
export function jugStep(a,b,A,B,action){switch(action){case 'fillA':return[A,b];case 'fillB':return[a,B];case 'emptyA':return[0,b];case 'emptyB':return[a,0];case 'AB':{let p=Math.min(a,B-b);return[a-p,b+p];}case 'BA':{let p=Math.min(b,A-a);return[a+p,b-p];}default:return[a,b];}}
export function jugTransfer(values,caps,kind,src,dst){
 const result=values.slice();
 if(kind==='fill'&&src<2)result[src]=caps[src];
 else if(kind==='empty')result[src]=0;
 else if(kind==='pour'&&src<2&&src!==dst&&dst>=0&&dst<caps.length){const n=Math.min(result[src],caps[dst]-result[dst]);result[src]-=n;result[dst]+=n;}
 return result;
}
