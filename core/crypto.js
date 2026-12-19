// Bewährte Vigenère-Funktionen aus «Die sechs Schlüssel».
export const clean=s=>s.toUpperCase().replaceAll('Ä','AE').replaceAll('Ö','OE').replaceAll('Ü','UE').normalize('NFD').replace(/[^A-Z]/g,'');
export function encrypt(word,k){return [...word].map((c,i)=>String.fromCharCode(65+(c.charCodeAt()+k.charCodeAt(i%k.length)-130)%26)).join('')}
export const token=(level,name)=>encrypt(level.word,clean(name));
