// Level 1a is deliberately independent of the regular room state machines.
export const EXAM_NAMES=['Sauerstoff-Druckausgleich','Kühlmittel-Leitungen','Solar-Array-Ausrichtung','Schwerelosigkeits-Balkenwaage','Hauptschleusen-Override'];
export const TANKS=[[1,4],[1,3],[1,2],[2,5]];
export const COOLANT=['−3/4 °C','−0,85 °C','−4/5 °C','−70 % °C','−7/8 °C'];
const units=TANKS.map(([n,d])=>60*n/d);
const coolantOrder=[4,1,2,0,3];
export class BridgeExamState{
 constructor(){this.stage=0;this.solved=new Set();this.tanks=[];this.coolant=[];this.solar='';this.balance=[1,1];this.override=['',''];this.field=0;}
 finish(){const index=this.stage;this.solved.add(index);this.stage++;return {status:'solved',index};}
 act(index,action,value){
  if(index!==this.stage)return {status:'locked'};
  switch(index){
   case 0:
    if(action!=='tank'||!Number.isInteger(value)||value<0||value>3)return {status:'ignored'};
    if(this.tanks.includes(value)){this.tanks=this.tanks.filter(x=>x!==value);return {status:'changed'};}
    this.tanks.push(value);
    if(this.tanks.length===2){if(this.tanks.reduce((s,i)=>s+units[i],0)===50)return this.finish();this.tanks=[];return {status:'error'};}
    return {status:'changed'};
   case 1:
    if(action!=='coolant'||!Number.isInteger(value)||value<0||value>4)return {status:'ignored'};
    if(coolantOrder[this.coolant.length]!==value){this.coolant=[];return {status:'error'};}
    this.coolant.push(value);return this.coolant.length===5?this.finish():{status:'changed'};
   case 2:
    if(action==='clear'){this.solar='';return {status:'changed'};}
    if(action!=='digit'||!Number.isInteger(value)||value<0||value>9)return {status:'ignored'};
    this.solar+=String(value);
    if(this.solar.length===2){if(this.solar==='09')return this.finish();this.solar='';return {status:'error'};}
    return {status:'changed'};
   case 3:
    if(action!=='wheel'||!Array.isArray(value)||![0,1].includes(value[0])||![-1,1].includes(value[1]))return {status:'ignored'};
    {const [i,step]=value,lo=i===0?0:1,range=10-lo;this.balance[i]=lo+(this.balance[i]-lo+step+range)%range;}
    return this.balance[0]===7&&this.balance[1]===4?this.finish():{status:'changed'};
   case 4:
    if(action==='clear'){this.override=['',''];this.field=0;return {status:'changed'};}
    if(action==='field'&&[0,1].includes(value)){this.field=value;return {status:'changed'};}
    if(action!=='digit'||!Number.isInteger(value)||value<0||value>9)return {status:'ignored'};
    this.override[this.field]=String(value);this.field=1-this.field;
    if(this.override.every(x=>x!=='')){if(this.override[0]==='4'&&this.override[1]==='5')return this.finish();this.override=['',''];this.field=0;return {status:'error'};}
    return {status:'changed'};
  }
  return {status:'ignored'};
 }
 get complete(){return this.stage===5;}
}
