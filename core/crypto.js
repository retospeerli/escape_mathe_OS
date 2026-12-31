// Bewährte Vigenère-Funktionen aus «Die sechs Schlüssel».
export const clean=s=>s.toUpperCase().replaceAll('Ä','AE').replaceAll('Ö','OE').replaceAll('Ü','UE').normalize('NFD').replace(/[^A-Z]/g,'');
export function encrypt(word,k){return [...word].map((c,i)=>String.fromCharCode(65+(c.charCodeAt()+k.charCodeAt(i%k.length)-130)%26)).join('')}
export const token=(level,name)=>encrypt(level.word,clean(name));

// Die sichtbare Levelnummer ist die einzige Referenz für Zugangscodes.
// Level 0 ist frei. Der Schlüssel eines Levels öffnet genau dieses Level.
export function roomForLevel(campaign,number){
 if(number==='1a')return campaign.exams?.[number];
 if(!Number.isInteger(number)||number<0)return undefined;
 return number===0?campaign.tutorial:campaign.levels[number-1];
}
export function entryCode(campaign,number,name){
 const room=roomForLevel(campaign,number);
 return (number>0||number==='1a')&&room?.word&&clean(name).length>=6?token(room,name):null;
}
export function accessGranted(campaign,number,name,code){
 return !!roomForLevel(campaign,number)?.available&&clean(name).length>=6&&
  (number===0||String(code).trim().toUpperCase()===entryCode(campaign,number,name));
}
export function nextUnlock(campaign,completedNumber,name){
 if(completedNumber==='1a'){const room=roomForLevel(campaign,2),code=entryCode(campaign,2,name);return room&&code?{levelNumber:2,room,code}:null;}
 if(!Number.isInteger(completedNumber)||completedNumber<0||!roomForLevel(campaign,completedNumber))return null;
 const levelNumber=completedNumber+1,room=roomForLevel(campaign,levelNumber),code=entryCode(campaign,levelNumber,name);
 return room&&code?{levelNumber,room,code}:null;
}

export const indexToLevel=i=>i==='1a'?'1a':i+1;
export const levelToIndex=n=>n==='1a'?'1a':n-1;
export const parseLevelIndex=value=>value==='1a'?'1a':Number(value);
