// Die Prüfungsreihenfolge und die exakten Aufgaben bleiben unverändert.
export const EXAM_NAMES=['Kryo-Sauerstoff-Synthesizer','Supraleiter-Kühlverteiler','Holografischer Energie-Projektor','Magnet-Präzisionswaage','Tresor-Schleusenkern'];
export const TANKS=[[1,4],[1,3],[1,2],[2,5]];
export const COOLANT=['−3/4 °C','−0,85 °C','−4/5 °C','−70 % °C','−7/8 °C'];
const units=TANKS.map(([n,d])=>60*n/d),coolantOrder=[4,1,2,0,3];
export class BridgeExamState{
 constructor(){this.stage=0;this.solved=new Set();this.tanks=[];this.coolant=[];this.solar='';this.balance=['',''];this.override=['',''];this.field=0;}
 finish(){const index=this.stage;this.solved.add(index);this.stage++;this.field=0;return {status:'solved',index};}
 act(index,action,value){
  if(index!==this.stage)return {status:'locked'};
  if(index===0){
   if(action!=='tank'||!Number.isInteger(value)||value<0||value>3)return {status:'ignored'};
   if(this.tanks.includes(value)){this.tanks=this.tanks.filter(x=>x!==value);return {status:'changed'};}
   this.tanks.push(value);
   if(this.tanks.length===2){if(this.tanks.reduce((s,i)=>s+units[i],0)===50)return this.finish();this.tanks=[];return {status:'error'};}
   return {status:'changed'};
  }
  if(index===1){
   if(action!=='coolant'||!Number.isInteger(value)||value<0||value>4)return {status:'ignored'};
   if(coolantOrder[this.coolant.length]!==value){this.coolant=[];return {status:'error'};}
   this.coolant.push(value);return this.coolant.length===5?this.finish():{status:'changed'};
  }
  if(index===2){
   if(action==='clear')this.solar='';
   else if(action==='backspace')this.solar=this.solar.slice(0,-1);
   else if(action==='digit'&&Number.isInteger(value)&&value>=0&&value<=9){if(this.solar.length<2)this.solar+=String(value);}
   else if(action==='submit'){if(this.solar==='')return {status:'incomplete'};if(this.solar==='9'||this.solar==='09')return this.finish();this.solar='';return {status:'error'};}
   else return {status:'ignored'};
   return {status:'changed'};
  }
  if(index===3||index===4){
   const f=index===3?this.balance:this.override;
   if(action==='clear'){f[0]=f[1]='';this.field=0;}
   else if(action==='field'&&[0,1].includes(value))this.field=value;
   else if(action==='backspace'){if(f[this.field])f[this.field]=f[this.field].slice(0,-1);else if(this.field===1){this.field=0;f[0]=f[0].slice(0,-1);}}
   else if(action==='digit'&&Number.isInteger(value)&&value>=0&&value<=9){if(f[this.field].length<3)f[this.field]+=String(value);}
   else if(action==='submit'){
    if(!f[0]||!f[1])return {status:'incomplete'};
    if(f[0]===(index===3?'7':'4')&&f[1]===(index===3?'4':'5'))return this.finish();
    f[0]=f[1]='';this.field=0;return {status:'error'};
   }else return {status:'ignored'};
   return {status:'changed'};
  }
  return {status:'ignored'};
 }
 get complete(){return this.stage===5;}
}
