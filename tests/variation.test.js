import test from 'node:test';
import assert from 'node:assert/strict';
import {freshFactory,gcd,lcm,fracEq,reduce,pick} from '../core/run-variation.js';
import {matchingTasks,orderingTasks,reducingTasks,expandingTasks,equivalentTasks,cakeTasks,liquidTasks,sieveTasks,primeFactorTasks,packagingTasks,gearTasks,divisibilityTasks,transferTasks,jugTasks} from '../core/task-variation.js';
import {jugStep} from '../levels/jugs-room.js';
test('Jede Aufgabenstation erhält beim erneuten Start eine neue Kombination',()=>{
 const f=freshFactory('generators',null);
 for(const [i,fn] of [matchingTasks,orderingTasks,reducingTasks,expandingTasks,equivalentTasks,cakeTasks,liquidTasks,sieveTasks,primeFactorTasks,packagingTasks,gearTasks,divisibilityTasks,transferTasks,jugTasks].entries()){
  const values=new Set();for(let j=0;j<15;j++){const t=JSON.stringify(f(String(i),fn));assert.ok(!values.has(t));values.add(t);}
 }
 const pool=['Katze','Vogel','Quadrat'];for(let i=0;i<3;i++)assert.equal(new Set(Array.from({length:3},()=>f('figur',()=>pick(pool)))).size,3);
});
test('100 neue Übungssätze: exakte Lösungen, eindeutige Bruchwerte, sinnvolle Distraktoren, lösbare Eimerrätsel',()=>{
 for(let i=0;i<100;i++){
  const match=matchingTasks();assert.equal(match.length,10);assert.equal(new Set(match.map(t=>t.n+'/'+t.d)).size,10);
  for(const row of orderingTasks())assert.equal(new Set(row.map(([n,d])=>n/d)).size,5);
  for(const t of reducingTasks()){assert.ok(t.a>t.n&&t.b>t.d);assert.deepEqual(reduce(t.a,t.b),[t.n,t.d]);}
  for(const t of equivalentTasks()){assert.equal(t.cards.length,6);assert.equal(t.cards.filter(c=>fracEq(c,t.target)).length,3);}
  const cake=cakeTasks();assert.equal(cake.length,6);
  for(const {D,a,b} of cake){assert.ok(a>0&&b>0&&a<=D/2&&b<=D/2&&a+b<D&&gcd(a+b,D)>1);}
  const liquid=liquidTasks();assert.equal(liquid.length,4);for(const {D,a,b,sub} of liquid)assert.ok(sub?a>b&&a<D:a+b<=D);
  for(const [a,b,opts,k] of packagingTasks()){assert.equal(gcd(a,b),k);assert.equal(new Set(opts).size,4);assert.ok(opts.includes(k));}
  for(const [a,b] of gearTasks())assert.ok(lcm(a,b)<=60);
  for(const {A,B,target} of jugTasks()){
   const q=[[0,0]],seen=new Set(['0,0']);let possible=false;
   for(let j=0;j<q.length;j++){const [a,b]=q[j];if(a===target||b===target){possible=true;break;}
    for(const action of ['fillA','fillB','emptyA','emptyB','AB','BA']){const v=jugStep(a,b,A,B,action),k=v.join(',');if(!seen.has(k)){seen.add(k);q.push(v);}}
   }assert.ok(possible);
  }
 }
});
