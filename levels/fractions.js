import {circlePuzzle,stripPuzzle,memory,waterPuzzle,quiz} from '../components/tasks.js';
import {fr,rand,pick,shuffle,frac,gcd,eqFrac,int,num} from '../core/math.js';
const fq=(prompt,n,d,hint,extra={})=>({prompt,placeholder:'Zähler/Nenner (z. B. 2/3)',check:v=>eqFrac(v,n,d,true),hint,wrong:'Überprüfe das Ergebnis. Gib den vollständig gekürzten Bruch ein (z. B. 2/3).',explanation:'Vollständig gekürzt: '+frac(n,d).join('/'),...extra});
function calculation(root,done){
 const [a,b]=pick([[2,3],[3,4],[3,5],[5,6],[4,7],[5,8],[7,9]]),k=rand(3,12),m=rand(2,5);
 const p=pick([[1,3,1,6],[1,4,1,6],[2,5,1,10],[3,8,1,4],[2,3,1,9]]),[x,y,z,w]=p;
 const [c,d]=pick([[3,4],[5,6],[7,8],[4,5]]),[e,f]=pick([[1,3],[1,4],[1,5],[1,6]]);
 const [u,v]=pick([[2,3],[3,5],[5,6],[3,4]]),[s,t]=pick([[3,4],[2,5],[4,7],[2,3]]);
 const q=[
 fq('Kürze vollständig: '+fr(a*k,b*k),a,b,'Teile Zähler und Nenner durch denselben möglichst grossen Teiler.'),
 {prompt:'Erweitere '+fr(a,b)+' auf den Nenner '+b*m+'. Wie gross ist der neue Zähler?',check:h=>int(h,a*m),hint:'Multipliziere Zähler und Nenner mit '+m+'.',explanation:'Der Zähler ist '+a*m+'.'},
 fq(fr(x,y)+' + '+fr(z,w),x*w+z*y,y*w,'Mache die Brüche gleichnamig, addiere die Zähler und kürze.'),
 fq(fr(c,d)+' − '+fr(e,f),c*f-e*d,d*f,'Erweitere auf einen gemeinsamen Nenner. Subtrahiere die Zähler.'),
 fq(fr(u,v)+' · '+fr(s,t),u*s,v*t,'Multipliziere die Zähler und die Nenner. Kürze komplett.'),
 fq('Vertiefung: '+fr(u,v)+' : '+fr(s,t),u*t,v*s,'Multipliziere mit dem Kehrwert des zweiten Bruches.')
 ];quiz(root,q,done,'Rechne auf Papier und gib die Lösung ein. Die letzte Aufgabe ist eine Vorbereitung auf die Sekundarschule.');
}
function transfer(root,done){
 const total=pick([24,36,48,60,72]),p=pick([[1,3],[1,4],[1,6],[1,12]]),part=total*p[0]/p[1],total2=pick([120,180,240,300]),tr=pick([[2,3],[3,5],[3,4]]);
 const a=pick([[3,8],[5,12],[7,10]]),b=pick([[1,2],[2,3],[3,4]]);const options=shuffle(['kleiner als','gleich gross wie','grösser als']);const val=a[0]*b[1]-a[1]*b[0],ans=val<0?'kleiner als':val===0?'gleich gross wie':'grösser als';
 quiz(root,[{prompt:fr(...a)+' ist … '+fr(...b),options,correct:options.indexOf(ans),hint:'Erweitere beide Brüche auf einen gleichen Nenner.'},
 {prompt:'Eine Klasse hat '+total+' Bücher. '+fr(...p)+' davon sind Sachbücher. Wie viele Sachbücher sind es?',check:v=>int(v,part),unit:'Bücher',hint:'Teile die Gesamtmenge durch den Nenner und multipliziere mit dem Zähler.'},
 {prompt:'Eine Strecke ist '+total2+' m lang. '+fr(...tr)+' sind bereits zurückgelegt. Wie viele Meter fehlen?',check:v=>int(v,total2-total2*tr[0]/tr[1]),unit:'m',hint:'Berechne zuerst die zurückgelegte Strecke, dann die Differenz.'},
 fq('Von einer Pizza isst Lea '+fr(1,4)+', Ben '+fr(1,3)+'. Welcher Bruch bleibt übrig?',5,12,'Addiere die gegessenen Anteile und ziehe sie vom Ganzen ab.')],done,'Wende dein Wissen auf Sachaufgaben an. Schreibe deinen Rechenweg auf Papier.');
}
const pairs=()=>shuffle([
 [fr(1,2),fr(3,6)],[fr(1,4),'0,25'],[fr(3,4),'0,75'],[fr(1,5),'0,2'],[fr(2,3),fr(8,12)],[fr(3,5),fr(6,10)],[fr(3,8),'0,375'],[fr(1,10),'0,1']
]).slice(0,6);
export const stations=[
 {id:'circle',name:'Bruchkreise',desc:'Gleichwertige Brüche legen',run:circlePuzzle},
 {id:'strips',name:'Bruchstreifen',desc:'Gleichnamig machen und addieren',run:stripPuzzle},
 {id:'memory',name:'Bruchmemory',desc:'Gleichwerte erkennen',run:(r,d)=>memory(r,pairs(),d)},
 {id:'water',name:'Flüssigkeitslabor',desc:'Bruchteile einer Grösse berechnen',run:waterPuzzle},
 {id:'calc',name:'Rechenstation',desc:'Kürzen, Erweitern und Rechnen',run:calculation},
 {id:'transfer',name:'Transferprüfung',desc:'Vergleichen und Sachaufgaben',run:transfer}
];
