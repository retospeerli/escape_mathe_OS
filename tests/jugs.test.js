import test from 'node:test';
import assert from 'node:assert/strict';
import {jugRounds,jugStep} from '../levels/fractions-room.js';
const actions=['fillA','fillB','emptyA','emptyB','AB','BA'];
test('Alle Eimerrätsel sind mit exakten Bruchanteilen lösbar',()=>{
 for(const {A,B,D,target} of jugRounds){
  assert.ok(target>0&&target<=Math.max(A,B)&&A<=D&&B<=D&&target!==A&&target!==B);
  const states=[[0,0]],visited=new Set(['0,0']);let solvable=false;
  for(let i=0;i<states.length;i++){
   const [a,b]=states[i];if(a===target||b===target)solvable=true;
   for(const action of actions){const [x,y]=jugStep(a,b,A,B,action);assert.ok(Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&x<=A&&y>=0&&y<=B);if(action==='AB'||action==='BA')assert.equal(x+y,a+b);const key=x+','+y;if(!visited.has(key)){visited.add(key);states.push([x,y]);}}
  }
  assert.ok(solvable);
 }
});
