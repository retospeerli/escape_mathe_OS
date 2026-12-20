// Rechenmodelle für die drei spiralförmig aufgebauten Kampagnen.
// Zahlen werden pro Stationsserie neu erzeugt; die Sollwerte folgen exakt
// demselben Modell, das in der 3D-Maschine angezeigt wird.
import {rand,shuffle,pick,gcd,lcm,reduce} from './run-variation.js';
const nice=(v)=>String(Math.round(v*100)/100).replace('.',',');
const factor=(d)=>d+1;
const nz=(d)=>rand(2,5+d*3);
const r=(d)=>rand(3,7+3*d);
const num=(question,answer,model,unit='',detail='')=>({question,answer:String(answer),model,unit,detail});
const dial=(question,targets,controls,model,detail='')=>({question,targets,controls,model,detail});
const ctrl=(label,min,max,step=1,initial=min)=>({label,min,max,step,initial});
const pi=3.14;
const f=(n,d)=>n+'/'+d;
const frac=(n,d)=>reduce(n,d).join('/');
const plate=(w,h,extra={})=>({type:'plate',w,h,...extra});
const bars=(values,labels,extra={})=>({type:'bars',values,labels,...extra});
const blocks=(a,b,c,d)=>({type:'balance',a,b,c,d});
export const STATIONS={
 fractionSum:{title:'Bruch-Mischkammer',make:d=>{
  const q=pick([6,8,10,12,15]),p=rand(1,q-2),vden=d===0?q:pick([4,5,6,7,8,9,10,12]),s=rand(1,vden-1),v=d>0&&Math.random()<.5?-s:s,g=pick([2,3]),a=p*g,b=q*g;
  if(d===2&&Math.random()<.35)return num(f(a,b)+' · '+f(v,vden)+' gekürzt',frac(p*v,q*vden),{type:'fractionCompare',fractions:[[p,q],[v,vden]]},'Bruch','Multiplikation der beiden Bruchfaktoren.');
  return num(f(a,b)+(v<0?' − ':' + ')+f(Math.abs(v),vden)+' gekürzt',frac(p*vden+v*q,q*vden),{type:'fractionCompare',fractions:[[p,q],[v,vden]]},'Bruch','Berechne die resultierende Menge exakt.');
 }},
 fractionScale:{title:'Dosiermaschine',make:d=>{
  const q=pick([3,4,5,6,8]),n=rand(1,q-1),k=rand(2,4+d*3);
  return num(f(n,q)+' von '+q*k, n*k, bars([n,q-n],['Anteil','Rest']),'Stk.','Dosierung für '+q*k+' Bauteile.');
 }},
 fractionCompare:{title:'Bruch-Weiche',make:d=>{
  const q=pick([6,8,10,12]),n=rand(1,q-2),m=rand(n+1,q-1),v=shuffle([[n,q],[m,q]]);
  return dial('Weiche auf den grösseren Bruch stellen', [v[0][0]>v[1][0]?1:2],[ctrl('Gleis',1,2,1,1)],{type:'fractionCompare',fractions:v},'Gleis 1 oder 2 aktivieren.');
 }},
 balance:{title:'Balkenwaage · Gleichung',kind:'balance',make:d=>{
  const x=rand(2,6+d*5),a=rand(2,3+d),c=d?rand(1,a-1):0,b=rand(1,5+d*3),k=(a-c)*x+b;
  return {question:a+'x + '+b+' = '+(c?c+'x + ':'')+k,model:blocks(a,b,c,k),a,b,c,k,x};
 }},
 combine:{title:'Term-Sortierer',make:d=>{
  const a=nz(d),b=nz(d),c=nz(d),e=d?rand(1,b):0;
  return dial(a+'x + '+b+' + '+c+'x'+(e?' − '+e:''),[a+c,b-e],[ctrl('x-Klötzchen',0,30,1,0),ctrl('Einheiten',0,30,1,0)],{type:'term',a,b,c,e},'Fasse gleichartige Klötzchen zusammen.');
 }},
 expand:{title:'Gruppenpresse · Ausmultiplizieren',make:d=>{
  const a=rand(2,4+d),b=rand(1,4+d),c=rand(1,5+d);
  return dial(a+' · ('+b+'x + '+c+')',[a*b,a*c],[ctrl('x-Koeffizient',0,50),ctrl('Konstante',0,60)],{type:'groups',a,b,c},'Verteile die Gruppen auf zwei Ausgänge.');
 }},
 temperature:{title:'Kühlanlage · negative Zahlen',make:d=>{
  const start=rand(3,12),target=-(rand(2,8+d*9)),plus=5,minus=8;
  // Eindeutig lösbar durch +5, -8; per BFS auch über den negativen Bereich.
  return {question:'Von '+start+' °C auf '+target+' °C',model:{type:'temperature',start,target,plus,minus},start,target,plus,minus};
 },kind:'temperature'},
 equation:{title:'Kalibrierpresse · Umformen',make:d=>{
  const x=rand(2,8+d*6),a=rand(2,4+d),b=rand(3,8+d*3),c=d===2?rand(1,a-1):0;
  return num(a+'x − '+b+' = '+(c?c+'x + ':'')+((a-c)*x-b>=0?(a-c)*x-b:'('+((a-c)*x-b)+')'),x,{type:'term',a,b,c,e:0},'x','Stelle die unbekannte Presskraft ein.');
 }},
 perimeter:{title:'Rahmenschneider · Umfang',make:d=>{
  const w=r(d),h=r(d)+1;
  return num('Rahmenlänge für diese Platte?',2*(w+h),plate(w,h,{outline:true}),'cm','Die Maschine schneidet eine geschlossene Leiste.');
 }},
 compound:{title:'L-Platte · Flächeninhalt',make:d=>{
  const w=r(d)+3,h=r(d)+2,u=rand(2,w-1),v=rand(1,h-1);
  return num('Wie viel Material bleibt?',w*h-u*v,plate(w,h,{notch:[u,v]}),'cm²','Die rechte obere Ecke fehlt.');
 }},
 areaHole:{title:'Fräse · Platte mit Loch',make:d=>{
  const w=r(d)+4,h=r(d)+4,u=rand(2,w-3),v=rand(2,h-3);
  return num('Nettofläche der durchbrochenen Platte?',w*h-u*v,plate(w,h,{hole:[u,v]}),'cm²','Das Loch wird vom Rohmaterial abgezogen.');
 }},
 triangle:{title:'Dreiecksstanze',make:d=>{
  const w=2*r(d),h=r(d);
  return num('Fläche des Dreiecks?',w*h/2,plate(w,h,{triangle:true}),'cm²','Zwei gleiche Dreiecke füllen das Rechteck.');
 }},
 circle:{title:'Kreisfräse · Fläche',make:d=>{
  const radius=rand(2,5+d*3);
  return num('Kreisfläche mit π = 3,14?',nice(pi*radius*radius),{type:'circle',radius},'cm²','Radius '+radius+' cm. Auf zwei Dezimalstellen.');
 }},
 circumference:{title:'Kreis abrollen · Umfang',make:d=>{
  const radius=rand(2,6+d*3);
  return num('Abrollstrecke pro Umdrehung (π = 3,14)?',nice(2*pi*radius),{type:'circle',radius,roll:true},'cm','Radius '+radius+' cm.');
 }},
 pythagoras:{title:'Pythagoras · Quadrate',make:d=>{
  const [u,v,c]=pick(d===0?[[3,4,5],[6,8,10],[5,12,13]]:d===1?[[5,12,13],[8,15,17],[9,12,15],[7,24,25]]:[[8,15,17],[12,16,20],[7,24,25],[20,21,29]]);
  return num(d===2?'Fehlende Kathete b?':'Länge der Hypotenuse c?',d===2?v:c,{type:'pythagoras',a:u,b:v,c,missing:d===2?'b':'c'},'cm','Die Quadrate stützen die Beziehung a² + b² = c².');
 }},
 binomialTile:{title:'Bauplatte · (a + b)²',kind:'tiles',make:d=>{
  const a=r(d),b=rand(2,Math.min(a-1,4+d*2));return {question:'Baue das Quadrat ('+a+' + '+b+')²',a,b,mode:'plus',model:{type:'binomial',a,b}};
 }},
 binomialMinus:{title:'Flächendifferenz · (a − b)²',make:d=>{
  const a=r(d)+5,b=rand(2,a-2);
  return num('Welche Fläche bleibt im Quadrat (a − b)²?',(a-b)**2,{type:'binomial',a,b,mode:'minus'},'cm²','a = '+a+' cm, b = '+b+' cm. Überlappung einmal ergänzen.');
 }},
 differenceSquares:{title:'Rechteckpresse · a² − b²',make:d=>{
  const a=r(d)+4,b=rand(2,a-2);
  return dial('Forme a² − b² zum Rechteck',[a+b,a-b],[ctrl('Länge',1,35),ctrl('Breite',1,35)],{type:'binomial',a,b,mode:'difference'},'a = '+a+', b = '+b+'. Setze beide Seitenmasse.');
 }},
 coefficients:{title:'Koeffizienten-Maschine',make:d=>{
  const a=rand(1,3+d),b=rand(2,5+d),sign=d&&Math.random()<.5?-1:1;
  return dial('('+a+'x '+(sign>0?'+':'−')+' '+b+')²',[a*a,sign*2*a*b,b*b],[ctrl('x²',0,36),ctrl('x',-80,80,1,0),ctrl('1',0,64)],{type:'formula',a,b,sign},'Bestimme die drei Koeffizienten.');
 }},
 factorization:{title:'Faktorisiermaschine',make:d=>{
  const a=rand(2,5+d*2),b=rand(1,a-1),sign=d&&Math.random()<.5?-1:1;
  return dial(a*a+'x² '+(sign>0?'+':'−')+' '+2*a*b+'x + '+b*b,[a,sign*b],[ctrl('x-Faktor',1,12),ctrl('Konstante',-12,12,1,0)],{type:'formula',a,b,sign,reverse:true},'Finde (□x + □)². x-Faktor positiv.');
 }},
 angleDial:{title:'Winkelmesser · Zeiger',make:d=>{
  const target=pick(d===0?[30,45,60,90,120,135,150]:[25,35,55,75,105,145,175,210,255,300]);
  return dial('Stelle '+target+'° von rechts gegen den Uhrzeigersinn ein',[target],[ctrl('Winkel °',0,355,5,0)],{type:'angle'},'Zeiger auf die verlangte Gradzahl drehen.');
 }},
 triangleAngle:{title:'Dreieckslaser',make:d=>{
  const a=rand(4,12+d)*5,b=rand(4,Math.floor((155-a)/5))*5;
  return dial('Fehlender Innenwinkel γ?', [180-a-b],[ctrl('γ °',5,175,5,5)],{type:'triangleAngle',a,b},'α = '+a+'°, β = '+b+'°. Richte den dritten Strahl aus.');
 }},
 anglePair:{title:'Winkelsätze · Kreuzung',make:d=>{
  const a=rand(3,15)*10,target=d===2?a:180-a;
  return dial(d===2?'Scheitelwinkel einstellen':'Nebenwinkel einstellen',[target],[ctrl('Winkel °',0,180,5,0)],{type:'anglePair',a},'Gegebener Winkel '+a+'°.');
 }},
 laser:{title:'Laser · Reflexion',kind:'laser',make:d=>{
  const target=pick([30,40,50,60,70,80,90,100,110,120,130,140]);
  return dial('Leite den Laser zum Sensor',[target/2],[ctrl('Spiegelneigung °',0,85,5,0)],{type:'laser',target},'Der Spiegel dreht sich um den Mittelpunkt. Sensor bei '+target+'°.');
 }},
 laserSymmetry:{title:'Laser · Achsensymmetrie',kind:'laser',make:d=>{
  if(d===2){const first=pick([30,40,50,60]),second=pick([-30,-20,0,10,20]);
   return dial('Lenke den Strahl über zwei Spiegel zum Sensor',[first/2,(first+second)/2],[ctrl('Spiegel 1 °',-85,85,5,0),ctrl('Spiegel 2 °',-85,85,5,0)],{type:'laser',target:first,second},'Zwei Reflektionen. Zielrichtungen '+first+'° und '+second+'°.');}
  const target=pick([40,60,80,100,120,140]);
  return dial('Spiegle den Strahl an der Spiegelachse',[target/2],[ctrl('Spiegelachse °',0,85,5,0)],{type:'laser',target,symmetry:true},'Zielstrahl '+target+'° zur Horizontalen.');
 }},
 walkGrid:{title:'Koordinatenfeld · Laufsequenz',kind:'grid',make:d=>{
  const range=2+d;
  return {points:shuffle(Array.from({length:(2*range+1)**2},(_,i)=>[i%(2*range+1)-range,Math.floor(i/(2*range+1))-range])).slice(0,3+d),range};
 }},
 robot:{title:'Roboter · Koordinaten',make:d=>{
  const x=rand(-2-d,2+d),y=rand(-2-d,2+d),u=rand(-3,3),v=rand(-3,3);
  return dial('Roboter von ('+x+'|'+y+') nach ('+(x+u)+'|'+(y+v)+')',[u,v],[ctrl('Δx',-8,8,1,0),ctrl('Δy',-8,8,1,0)],{type:'robot',x,y,tx:x+u,ty:y+v},'Steuere beide Achsen.');
 }},
 linear:{title:'Funktionsgenerator',make:d=>{
  const a=rand(1,3+d)*(d&&Math.random()<.5?-1:1),b=rand(-2-d,3+d),x=rand(2,4+d);
  return num('f('+x+') bei f(x) = '+a+'x '+(b>=0?'+ ':'− ')+Math.abs(b),a*x+b,{type:'graph',a,b,x},'','Der Generator soll den Zielpunkt anfahren.');
 }},
 rate:{title:'Förderband · Weg und Zeit',make:d=>{
  const speed=rand(2,6+d*3),time=rand(3,9+d*2);
  return num('Strecke nach '+time+' s bei '+speed+' m/s?',speed*time,{type:'conveyor',speed,time},'m','Starte die Fahrt mit der berechneten Strecke.');
 }},
 graph:{title:'Diagramm · Leistungsmaximum',make:d=>{
  const values=shuffle(Array.from({length:5+d},(_,i)=>10+5*i)).map((v,i)=>v+(i%3)*.1);
  return num('Zu welcher Stunde ist der Verbrauch am grössten?',values.indexOf(Math.max(...values))+1,bars(values,values.map((_,i)=>String(i+1))),'h','Schalte das passende Zeitrelais.');
 }},
 tank:{title:'Wasserstand · Volumen',make:d=>{
  const [w,l]=pick([[20,20],[20,25],[20,40],[25,40],[40,40]]),h=pick([10,15,20,25]),capacity=w*l*40/1000,target=w*l*h/1000;
  return dial('Fülle bis zur Markierung '+h+' cm',[Math.round(target*10)],[ctrl('Wasser (dl)',0,Math.round(capacity*10),1,0)],{type:'tank',w,l,h,height:40,capacity},'Grundfläche '+w+' × '+l+' cm. 1 dm³ = 1 l; Regler in dl.');
 }},
 volume:{title:'Quaderpresse · Volumen',make:d=>{
  const w=r(d),l=r(d),h=rand(2,5+d);
  return num('Volumen des Körpers?',w*l*h,{type:'cuboid',w,l,h},'cm³','Länge × Breite × Höhe.');
 }},
 surface:{title:'Beschichtung · Oberfläche',make:d=>{
  const w=r(d),l=r(d),h=rand(2,5+d);
  return num('Material für alle sechs Flächen?',2*(w*l+w*h+l*h),{type:'cuboid',w,l,h,coat:true},'cm²','Kantenlängen sind am Modell beschriftet.');
 }},
 net:{title:'Würfelnetz · Faltmaschine',kind:'net',make:d=>{
  const valid=rand(0,2),letters=shuffle(['A','B','C','D','E','F']);
  return {valid,letters,question:'Wähle das faltbare Würfelnetz und die Fläche gegenüber '+letters[0]+'.',opposite:letters[5]};
 }},
 convert:{title:'Masseinheiten · Füllstation',make:d=>{
  const liters=rand(2,8+d*4),dl=rand(1,9),ml=liters*1000+dl*100;
  return num(nice(liters+dl/10)+' l in Milliliter?',ml,{type:'tank',w:25,l:40,h:liters+dl/10,height:30,capacity:30},'ml','Stelle die Füllmenge ein.');
 }},
 mix:{title:'Mischanlage · Proportionalität',make:d=>{
  const a=rand(1,4+d),b=rand(1,4+d),c=d?rand(1,3+d):0,k=rand(2,3+d),targets=[a*k,b*k,...(c?[c*k]:[])];
  return dial('Mische '+targets.reduce((s,n)=>s+n,0)+' dl im Verhältnis '+[a,b,...(c?[c]:[])].join(' : '),targets,targets.map((_,i)=>ctrl(['Blau dl','Orange dl','Grün dl'][i],0,50)),{type:'mix',recipe:[a,b,...(c?[c]:[])]},'Alle Zutaten im gleichen Verhältnis.');
 }},
 percent:{title:'Rabatt-Automat',make:d=>{
  const initial=20*rand(2,8+d*5),percent=pick([10,15,20,25,30,35]),second=d===2?pick([10,20,25]):0;
  const answer=initial*(100-percent)/100*(100-second)/100;
  return num(initial+' CHF, −'+percent+' %'+(second?' danach −'+second+' %':'')+': Endpreis?',nice(answer),bars([initial],['CHF'],{percent,second}),'CHF','Der Automat gibt den Artikel beim richtigen Preis frei.');
 }},
 scale:{title:'Massstab · Modellbau',make:d=>{
  const factor=pick([20,25,50,100,200]),model=rand(3,10+d*4);
  return num('Massstab 1:'+factor+', Modell '+model+' cm: Original in cm?',model*factor,plate(model,3,{scale:factor}),'cm','Skaliere die Modellplatte.');
 }},
 ratio:{title:'Verhältnis · Verteiler',make:d=>{
  const a=rand(1,5+d),b=rand(1,4+d),k=rand(3,7+d*2);
  return dial((a+b)*k+' Teile im Verhältnis '+a+':'+b,[a*k,b*k],[ctrl('Links',0,100),ctrl('Rechts',0,100)],bars([a,b],['Links','Rechts']),'Verteile exakt alle Teile.');
 }},
 recipe:{title:'Generator · Dreisatz',make:d=>{
  const a=rand(2,5),b=a*rand(2,4+d),c=rand(2,7+d*3);
  return num(a+' Module brauchen '+b+' ml. Bedarf für '+c+' Module?',b*c/a,{type:'groups',a,b:1,c},'ml','Kalibriere die Zufuhr.');
 }},
 data:{title:'Überwachungsstation · Daten',make:d=>{
  const values=shuffle(Array.from({length:6},(_,i)=>5*(i+rand(1,2)))).map((n,i)=>n+i);
  const what=d===0?'Maximum':d===1?'Minimum':'Spannweite',answer=d===0?Math.max(...values):d===1?Math.min(...values):Math.max(...values)-Math.min(...values);
  return num(what+' der Messreihe?',answer,bars(values,values.map((_,i)=>i+1)),'kWh','Lies die Werte am Diagramm ab.');
 }},
 probability:{title:'Kugeltrommel · Wahrscheinlichkeit',make:d=>{
  const a=rand(2,6+d),b=rand(3,7+d),c=d===2?rand(2,5):0;
  return num('Wahrscheinlichkeit für Blau, vollständig gekürzt?',frac(a,a+b+c),{type:'balls',counts:[a,b,c]},'Bruch','Genau eine Kugel wird zufällig gezogen.');
 }},
 combination:{title:'Codeschloss · Kombinatorik',make:d=>{
  const digits=shuffle([1,2,3,4,5,6,7,8,9]).slice(0,4+d),k=d===0?2:3,evens=digits.filter(n=>n%2===0).length;
  const answer=d===0?digits.length*(digits.length-1):evens*(digits.length-1)*(digits.length-2);
  return num(k+'-stellig, keine Ziffer doppelt'+(d?', letzte Ziffer gerade':'' )+': Anzahl Codes?',answer,{type:'lock',digits,k},'Codes','Ziffern auf dem Zahlenschloss.');
 }}
};
export const LEVEL_STATIONS={
 rational:['fractionSum','fractionCompare','temperature','fractionScale','mix','probability'],
 algebra:['balance','combine','expand','temperature','equation','fractionScale'],
 geometry:['perimeter','areaHole','triangle','circle','pythagoras','compound','circumference'],
 binomials:['binomialTile','binomialMinus','differenceSquares','coefficients','factorization'],
 angles:['angleDial','triangleAngle','anglePair','laser','laserSymmetry'],
 coordinates:['walkGrid','robot','linear','rate','graph'],
 volume:['tank','volume','surface','net','convert'],
 proportions:['mix','percent','scale','ratio','recipe'],
 mission:['data','probability','combination','balance','pythagoras','mix']
};
