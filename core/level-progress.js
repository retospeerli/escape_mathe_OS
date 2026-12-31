// Alle Stations-IDs sind gleichberechtigte Pflichtaufgaben. Keine Reihenfolgesperre.
// Das Auslösen des Levels erfolgt genau einmal, auch bei wiederholten Rückmeldungen.
export function createTaskProgress(ids,{onDone=()=>{},onComplete=()=>{}}={}){
 const required=new Set(ids),completed=new Set();
 if(required.size!==ids.length||!required.size)throw new Error('Ungültige Stationsliste');
 return {completed,
  require(id){return required.has(id)&&!completed.has(id);},
  done(id){
   if(!required.has(id)||completed.has(id))return false;
   completed.add(id);onDone(id);
   if(completed.size===required.size)onComplete();
   return true;
  }
 };
}
