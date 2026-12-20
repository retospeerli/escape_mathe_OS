// Bewährte Vigenère-Funktionen aus «Die sechs Schlüssel».
export const clean=s=>s.toUpperCase().replaceAll('Ä','AE').replaceAll('Ö','OE').replaceAll('Ü','UE').normalize('NFD').replace(/[^A-Z]/g,'');
export function encrypt(word,k){return [...word].map((c,i)=>String.fromCharCode(65+(c.charCodeAt()+k.charCodeAt(i%k.length)-130)%26)).join('')}
export const token=(level,name)=>encrypt(level.word,clean(name));
// Lokaler Testzugang auf GitHub Pages – kein serverseitiger Adminschutz.
export const isMasterUser=name=>typeof name==='string'&&name.trim().toLowerCase()==='tuulikki';

// Die sichtbare Levelnummer ist die einzige Referenz für Zugangscodes.
// Level 0 ist frei. Der Schlüssel eines Levels öffnet genau dieses Level.
export function roomForLevel(campaign,number){
 if(!Number.isInteger(number)||number<0)return undefined;
 return number===0?campaign.tutorial:campaign.levels[number-1];
}
export function entryCode(campaign,number,name){
 const room=roomForLevel(campaign,number);
 return number>0&&room?.word&&clean(name).length>=6?token(room,name):null;
}
export function accessGranted(campaign,number,name,code){
 return !!roomForLevel(campaign,number)?.available&&clean(name).length>=6&&
  (number===0||isMasterUser(name)||String(code).trim().toUpperCase()===entryCode(campaign,number,name));
}
export function nextUnlock(campaign,completedNumber,name){
 if(!Number.isInteger(completedNumber)||completedNumber<0||!roomForLevel(campaign,completedNumber))return null;
 const levelNumber=completedNumber+1,room=roomForLevel(campaign,levelNumber),code=entryCode(campaign,levelNumber,name);
 return room&&code?{levelNumber,room,code}:null;
}
