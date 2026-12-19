import {sieve,factorTree,gearPuzzle,packagePuzzle,quiz} from '../components/tasks.js';
import {prime,rand,pick,shuffle,gcd,lcm,fr,int,eqFrac,factors} from '../core/math.js';
function calculation(root,done){
 const n=pick([91,97,101,111,121,127,133,137]),opts=['Primzahl','Keine Primzahl'],a=pick([24,36,42,48,54,72]),b=pick([30,45,60,66,84,90]),k=rand(4,9),x=7*k,y=11*k;
 quiz(root,[
 {prompt:'Ist '+n+' eine Primzahl?',options:opts,correct:prime(n)?0:1,hint:'Prüfe mögliche Primteiler bis zur Quadratwurzel.'},
 {prompt:'Welche Zahl ist durch 9 teilbar?',options:['1234','2345','3429','5412'],correct:2,hint:'Eine Zahl ist durch 9 teilbar, wenn ihre Quersumme durch 9 teilbar ist.'},
 {prompt:'ggT('+a+', '+b+') = ?',check:v=>int(v,gcd(a,b)),hint:'Suche gemeinsame Primfaktoren. Multipliziere sie mit der kleineren jeweiligen Anzahl.'},
 {prompt:'kgV('+a+', '+b+') = ?',check:v=>int(v,lcm(a,b)),hint:'Verwende alle Primfaktoren mit der jeweils grösseren Anzahl.'},
 {prompt:'Kürze vollständig mithilfe des ggT: '+fr(x,y),placeholder:'Zähler/Nenner',check:v=>eqFrac(v,7,11,true),hint:'Berechne den grössten gemeinsamen Teiler und teile durch ihn.'}
 ],done,'Teilbarkeit und Grundrechenfertigkeit – einschliesslich Wiederholung des Bruchlabors.');
}
function transfer(root,done){
 const [a,b]=pick([[6,8],[9,12],[8,14],[10,15],[12,18]]),[x,y]=pick([[28,42],[36,48],[45,60],[56,84]]),p=pick([[1,6,1,8],[1,9,1,12],[1,10,1,15],[1,12,1,18]]),[n1,d1,n2,d2]=p;
 quiz(root,[
 {prompt:'Zwei Lampen blinken alle '+a+' bzw. '+b+' Sekunden. Beide blinken jetzt gleichzeitig. Wann blinken sie das nächste Mal gemeinsam?',check:v=>int(v,lcm(a,b)),unit:'s',hint:'Gesucht ist das kleinste gemeinsame Vielfache.'},
 {prompt:'Du hast zwei Seile von '+x+' m und '+y+' m Länge. Schneide sie ohne Rest in maximal lange Stücke gleicher Länge. Wie lang ist ein Stück?',check:v=>int(v,gcd(x,y)),unit:'m',hint:'Gesucht ist der grösste gemeinsame Teiler.'},
 {prompt:'Was ist der kleinste gemeinsame Nenner von '+fr(n1,d1)+' und '+fr(n2,d2)+'?',check:v=>int(v,lcm(d1,d2)),hint:'Berechne das kgV der Nenner.'},
 {prompt:'Addiere und kürze vollständig: '+fr(n1,d1)+' + '+fr(n2,d2),placeholder:'Zähler/Nenner',check:v=>eqFrac(v,n1*d2+n2*d1,d1*d2,true),hint:'Verwende den gemeinsamen Nenner aus der vorherigen Aufgabe.'}
 ],done,'Vernetze Teilbarkeit, ggT und kgV mit Sachrechnen und dem Bruchlabor.');
}
export const stations=[
 {id:'sieve',name:'Primzahlentafel',desc:'Sieb des Eratosthenes',run:sieve},
 {id:'factors',name:'Primfaktorbaum',desc:'Zahlen vollständig zerlegen',run:factorTree},
 {id:'gear',name:'Zahnradgetriebe',desc:'Das kleinste gemeinsame Vielfache',run:gearPuzzle},
 {id:'package',name:'Verpackungsmaschine',desc:'Der grösste gemeinsame Teiler',run:packagePuzzle},
 {id:'calc',name:'Rechenstation',desc:'Teilbarkeit, ggT, kgV',run:calculation},
 {id:'transfer',name:'Transferprüfung',desc:'Anwendungen und Bruchrechnen',run:transfer}
];
