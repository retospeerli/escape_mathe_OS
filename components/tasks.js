import {T,box,mat,cylinder,discPiece,gear,label} from '../core/world.js';
import {rand,pick,shuffle,gcd,lcm,prime,fr,int} from '../core/math.js';
const $=(root,sel)=>root.querySelector(sel);
const html=(el,s)=>el.innerHTML=s;
const btn=(text,action,cls='')=>{const b=document.createElement('button');b.textContent=text;b.className=cls;b.onclick=action;return b};
function feedback(el,msg,bad=false){el.textContent=msg;el.classList.toggle('bad',bad)}
function finish(root,done,desc='Station erfolgreich gelöst.'){
 root.querySelectorAll('button,input').forEach(el=>el.disabled=true);const p=document.createElement('p');p.className='feedback';p.textContent='✓ '+desc;root.append(p);done();
}
export function quiz(root,questions,done,lead=''){
 let i=0,choice=null;
 function render(){
  const q=questions[i];html(root,`<p class="muted">${lead}</p><div class="qcount">Aufgabe ${i+1} von ${questions.length}</div><div class="large-question">${q.prompt}</div><form class="questionform"><div class="choices"></div><div class="answer-row"></div><p class="feedback" aria-live="polite"></p><div class="modal-actions"><button type="submit" class="primary">Überprüfen</button><button type="button" class="hint">Tipp</button></div></form>`);
  const f=$ (root,'.questionform'),feed=$(root,'.feedback');choice=null;let entry;
  if(q.options){const choices=$(root,'.choices');q.options.forEach((x,j)=>{const b=btn(x,()=>{choice=j;[...choices.children].forEach((e,k)=>e.classList.toggle('selected',k===j))});b.type='button';choices.append(b)})}
  else{entry=document.createElement('input');entry.placeholder=q.placeholder||'Ergebnis';entry.autocomplete='off';entry.required=true;entry.setAttribute('aria-label','Antwort');$(root,'.answer-row').append(entry);if(q.unit)$(root,'.answer-row').append(q.unit);entry.focus()}
  $(root,'.hint').onclick=()=>feedback(feed,q.hint||'Überlege, welche Rechenregel hier gilt.');
  f.onsubmit=e=>{e.preventDefault();const answer=q.options?choice:entry.value;const ok=q.options?choice===q.correct:q.check(answer);
   if(!ok){feedback(feed,q.wrong||'Noch nicht richtig. Überprüfe deinen Rechenweg oder nutze den Tipp.',true);return}
   feedback(feed,'✓ Richtig. '+(q.explanation||''));f.querySelectorAll('button,input').forEach(x=>x.disabled=true);const next=btn(i===questions.length-1?'Station abschliessen':'Nächste Aufgabe',()=>{i++;if(i===questions.length)finish(root,done);else render()},'primary');f.append(next)
  }
 }render();
}
export function memory(root,pairs,done){
 let deck=shuffle(pairs.flatMap((p,k)=>p.map(v=>({key:k,v}))));let open=[],matched=new Set(),busy=false,tries=0;
 html(root,'<p>Finde zwei gleichwertige Darstellungen. Decke immer zwei Karten auf.</p><div class="memorygrid"></div><p class="statusline"></p><p class="feedback" aria-live="polite"></p>');
 const grid=$(root,'.memorygrid'),status=$(root,'.statusline'),feed=$(root,'.feedback');
 const render=()=>{status.textContent=`${matched.size/2} / ${pairs.length} Paare · ${tries} Versuche`;deck.forEach((c,i)=>{const b=grid.children[i],show=open.includes(i)||matched.has(i);b.className='memcard'+(matched.has(i)?' matched':show?' open':'');b.innerHTML=show?c.v:'◆';b.disabled=matched.has(i);b.setAttribute('aria-label',show?'Aufgedeckte Karte '+b.textContent:'Karte '+(i+1))})};
 deck.forEach((c,i)=>grid.append(btn('◆',()=>{if(busy||open.includes(i)||matched.has(i))return;open.push(i);render();if(open.length!==2)return;tries++;const[a,b]=open;if(deck[a].key===deck[b].key){matched.add(a);matched.add(b);open=[];feedback(feed,'✓ Gleichwertig!');render();if(matched.size===deck.length)finish(root,done,'Alle Paare gefunden.')}else{busy=true;feedback(feed,'Diese Karten sind nicht gleichwertig.',true);setTimeout(()=>{if(!grid.isConnected)return;open=[];busy=false;render()},900)}})));
 render();
}
// Eine kleine, echte 3D-Werkbank mit Strahlenwahl. Objekte werden direkt
// mit Maus oder Touch ausgewählt; jede Bewegung wird im Modell dargestellt.
export function bench(root,instruction){
 html(root,`<div class="gamegrid"><div><p class="muted">${instruction}</p><div class="puzzleCanvas"></div></div><div class="panel"><div class="work-controls"></div><p class="feedback" aria-live="polite"></p></div></div>`);
 const host=$(root,'.puzzleCanvas'),controls=$(root,'.work-controls'),feed=$(root,'.feedback');
 const scene=new T.Scene();scene.background=new T.Color(0x183541);scene.add(new T.HemisphereLight(0xffffff,0x5a6d75,1.65));const l=new T.DirectionalLight(0xfff5dc,1.9);l.position.set(-3,7,5);scene.add(l);
 const camera=new T.PerspectiveCamera(46,1,.05,40);camera.position.set(0,8.6,7.6);camera.lookAt(0,0,0);
 const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));host.append(renderer.domElement);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
 const size=()=>{renderer.setSize(host.clientWidth,host.clientHeight);camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix()};size();const ro=new ResizeObserver(size);ro.observe(host);
 box(scene,9,.14,6.8,0,-.16,0,0x8c9c9a);box(scene,9.3,.08,7.1,0,-.27,0,0x304954);
 const hits=[],ray=new T.Raycaster(),pointer=new T.Vector2();
 renderer.domElement.addEventListener('pointerdown',e=>{const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);const h=ray.intersectObjects(hits,true)[0];if(h){let o=h.object;while(o&&!o.userData.action)o=o.parent;o?.userData.action?.()}});
 let frame;const render=()=>{if(!host.isConnected||!host.closest('dialog')?.open){dispose();return}renderer.render(scene,camera);frame=requestAnimationFrame(render)};function dispose(){cancelAnimationFrame(frame);ro.disconnect();scene.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});renderer.dispose()}render();
 return {scene,controls,feed,renderer,action:(obj,fn)=>{obj.userData.action=fn;hits.push(obj);return obj},say:(txt,bad=false)=>feedback(feed,txt,bad)};
}
const palette=[0xf5bf62,0x68bcd2,0x7bd39e,0xe88c8c,0xb298db,0x62c6c2];
export function circlePuzzle(root,done){
 const [den,num,baseDen,baseNum]=pick([[6,4,3,2],[8,6,4,3],[10,4,5,2],[12,9,4,3],[8,4,2,1]]);
 const b=bench(root,'Wähle die passenden Kreissegmente auf dem linken Kreis. Rechts entsteht dein Bruch. Klicke erneut, um ein Segment zurückzulegen.');
 const {scene,controls}=b;controls.innerHTML=`<h3>Gleichwertige Brüche</h3><div class="large-question">${fr(baseNum,baseDen)} = ${fr('?',den)}</div><p>Setze den Kreis rechts mit gleich grossen Teilen zusammen. Der Anteil muss dem vorgegebenen Bruch entsprechen.</p><p id="current" class="statusline"></p><div class="stack"></div>`;
 const stack=$(controls,'.stack');let selected=0;
 cylinder(scene,1.65,1.65,.10,-2.15,.01,0,0xd7e6e5);cylinder(scene,1.65,1.65,.10,2.15,.01,0,0xd7e6e5);for(let i=0;i<baseDen;i++){discPiece(scene,.62,.08,i*2*Math.PI/baseDen,1,baseDen,i<baseNum?0xf7ce78:0xa0b2b2,-.02,.12,-2.36)}
 const pieces=[];const refresh=()=>{$(controls,'#current').innerHTML='Platziert: '+fr(selected,den);b.say('')};
 for(let i=0;i<den;i++){
  const a=discPiece(scene,1.52,.18,i*2*Math.PI/den+.015,1,den, palette[i%palette.length],-2.15,.19,0);let placed=false;
  b.action(a,()=>{if(a.userData.locked)return;placed=!placed;selected+=placed?1:-1;a.position.x=placed?2.15:-2.15;refresh()});pieces.push(a)
 }
 stack.append(btn('Prüfen',()=>{if(selected!==num){b.say('Der dargestellte Anteil stimmt noch nicht. Erweitere Zähler und Nenner mit demselben Faktor.',true);return}pieces.forEach(p=>p.userData.locked=true);finish(root,done,'Der Kreis zeigt einen gleichwertigen Bruch.')},'primary'),btn('Zurücksetzen',()=>{pieces.forEach(p=>{if(p.position.x>0)p.userData.action()});selected=0;refresh()}));refresh();
}
export function stripPuzzle(root,done){
 const [d1,d2,n1,n2]=pick([[2,3,1,1],[3,4,2,1],[4,6,1,1],[3,6,1,2],[2,8,1,3]]);const ld=lcm(d1,d2),total=n1*ld/d1+n2*ld/d2;
 const b=bench(root,'Der obere und der mittlere Streifen zeigen die beiden Brüche. Wähle einen gemeinsamen Nenner und platziere die nötigen Felder im unteren Streifen.');
 const {scene,controls}=b;controls.innerHTML=`<h3>Brüche addieren</h3><div class="large-question">${fr(n1,d1)} + ${fr(n2,d2)}</div><label>Kleinster gemeinsamer Nenner<input inputmode="numeric" id="den" placeholder="Nenner"></label><button id="make">Streifen unterteilen</button><p id="now"></p><div class="stack"></div>`;
 const strip=(d,n,z,col)=>{for(let i=0;i<d;i++)box(scene,7/d-.045,.18,.62,-3.5+(i+.5)*7/d,.13,z,i<n?col:0xc0c8c8)};
 strip(d1,n1,-1.9,0xf4c474);strip(d2,n2,-.85,0x70c2d3);let made=false,placed=0,tiles=[];
 $(controls,'#make').onclick=()=>{if(made)return;if(!int($(controls,'#den').value,ld)){b.say('Überlege, welche kleinste Zahl durch beide Nenner teilbar ist.',true);return}
 made=true;$(controls,'#den').disabled=true;$(controls,'#make').disabled=true;b.say('✓ Gemeinsamer Nenner stimmt.');const upd=()=>$(controls,'#now').innerHTML='Summe: '+fr(placed,ld);
 for(let i=0;i<ld;i++){
  const mesh=box(scene,7/ld-.04,.18,.70,-3.5+(i+.5)*7/ld,.13,1.25,0x9baaaa);let state=false;b.action(mesh,()=>{if(mesh.userData.locked)return;state=!state;placed+=state?1:-1;mesh.material.color.setHex(state?0x83d0a9:0x9baaaa);mesh.position.y=state?.24:.13;upd()});tiles.push(mesh)
 }upd();$(controls,'.stack').append(btn('Summe überprüfen',()=>{if(placed!==total){b.say('Zähle die Teile beider gleichnamigen Brüche zusammen.',true);return}tiles.forEach(t=>t.userData.locked=true);finish(root,done,'Die Summe stimmt.')},'primary'))};
}
export function waterPuzzle(root,done){
 const capacity=pick([800,1200,1600,2000]),step=capacity/8,target=pick([3,5,6,7]),reduced=gcd(target,8);
 const b=bench(root,'Klicke auf die Messkanne, um eine Portion in das grosse Gefäss zu giessen. Klicke auf das grosse Gefäss, um eine Portion zurückzugiessen.');
 const {scene,controls}=b;controls.innerHTML=`<h3>Flüssigkeitslabor</h3><p>Das grosse Gefäss fasst <b>${capacity} ml</b>. Fülle genau ${fr(target/reduced,8/reduced)} davon.</p><p>Eine Portion = ${step} ml.</p><p class="large-question" id="ml">0 ml</p><div class="stack"></div>`;
 const glass=new T.MeshPhysicalMaterial({color:0xb3e2f2,transparent:true,opacity:.18,roughness:.08,side:T.DoubleSide});const big=cylinder(scene,1.06,1.06,3.05,1.65,1.58,0,glass,64);const small=cylinder(scene,.70,.70,.85,-1.8,.48,0,glass.clone());cylinder(scene,.665,.665,.65,-1.8,.38,0,0x32a1d1);let volume=0,locked=false;const liquid=cylinder(scene,1.02,1.02,1,1.65,.05,0,0x38a9dc);liquid.visible=false;
 for(let i=0;i<=8;i++){const marking=box(scene,.35,.025,.035,2.35,.08+i*.365,.94,i%2?0x768f99:0xffffff);marking.material=new T.MeshBasicMaterial({color:i%2?0x768f99:0xffffff})}
 function change(d){if(locked)return;volume=Math.max(0,Math.min(8,volume+d));liquid.visible=volume>0;liquid.scale.y=volume*.365;liquid.position.y=.06+volume*.365/2;$(controls,'#ml').textContent=volume*step+' ml';b.say('')}
 b.action(small,()=>change(1));b.action(big,()=>change(-1));b.action(liquid,()=>change(-1));$(controls,'.stack').append(btn('Portion eingiessen',()=>change(1)),btn('Portion zurückgiessen',()=>change(-1)),btn('Füllstand prüfen',()=>{if(volume!==target){b.say('Multipliziere das Fassungsvermögen mit dem verlangten Bruch.',true);return}locked=true;finish(root,done,'Die geforderte Flüssigkeitsmenge stimmt.')},'primary'));
}
export function sieve(root,done){
 const max=100,correct=Array.from({length:max},(_,i)=>i+1).filter(prime),chosen=new Set();
 html(root,'<p>Markiere alle Primzahlen von 1 bis 100. Eine Primzahl hat genau zwei positive Teiler: 1 und sich selbst.</p><div class="num-grid"></div><p class="feedback"></p><div class="modal-actions"></div>');
 const grid=$(root,'.num-grid'),feed=$(root,'.feedback');for(let n=1;n<=max;n++){let button=btn(n,()=>{if(chosen.has(n))chosen.delete(n);else chosen.add(n);button.classList.toggle('selected',chosen.has(n));button.setAttribute('aria-pressed',chosen.has(n));feedback(feed,chosen.size+' Zahlen ausgewählt.')});grid.append(button)}
 $(root,'.modal-actions').append(btn('Primzahlen prüfen',()=>{const wrong=[...chosen].filter(n=>!prime(n)),missing=correct.filter(n=>!chosen.has(n));if(wrong.length||missing.length){feedback(feed,`${wrong.length} ausgewählte Zahlen sind keine Primzahlen; ${missing.length} Primzahlen fehlen. Prüfe Vielfache von 2, 3, 5 und 7.`,true);return}finish(root,done,'Alle 25 Primzahlen erkannt.')},'primary'),btn('Tipp',()=>feedback(feed,'Streiche gedanklich die 1 und die Vielfachen der kleineren Primzahlen. Die Primzahlen selbst bleiben stehen.')));
}
export function factorTree(root,done){
 const nums=shuffle([36,48,60,72,84,90,120,126,150,180,210,216,225,252,360]).slice(0,3);let idx=0;
 function start(){
 let leaves=[{value:nums[idx],id:0}],serial=1;const edges=[];let selected=0;let solved=false;
 html(root,`<div class="qcount">Zerlegung ${idx+1} von 3</div><p>Wähle eine zusammengesetzte Zahl und zerlege sie in zwei ganzzahlige Faktoren grösser als 1. Führe dies fort, bis alle Endpunkte Primzahlen sind.</p><div class="panel" id="tree"></div><form id="split"><div class="formrow"><label>Erster Faktor<input id="a" type="number" min="2" required></label><label>Zweiter Faktor<input id="b" type="number" min="2" required></label></div><button class="primary">Zahl zerlegen</button></form><p class="feedback"></p><div class="modal-actions"></div>`);
 const tree=$(root,'#tree'),feed=$(root,'.feedback');
 const render=()=>{tree.replaceChildren();const draw=(id,n)=>{const row=document.createElement('div');row.style.cssText='display:flex;flex-direction:column;align-items:center;gap:6px;flex:1;min-width:48px';const edge=edges.find(x=>x.id===id);const b=btn(String(n),()=>{selected=id;render()});b.type='button';if(edge)b.disabled=true;else if(prime(n)){b.style.background='#285747';b.disabled=true}else if(selected===id)b.style.borderColor='#f9cc79';row.append(b);if(edge){const child=document.createElement('div');child.style.cssText='display:flex;gap:8px;border-top:1px solid #76949b;padding-top:10px;justify-content:center';child.append(draw(edge.a.id,edge.a.value),draw(edge.b.id,edge.b.value));row.append(child)}return row};tree.append(draw(0,nums[idx]));const leaf=leaves.find(x=>x.id===selected);$(root,'#split').hidden=solved;};
 $(root,'#split').onsubmit=e=>{e.preventDefault();const node=leaves.find(x=>x.id===selected),a=+$(root,'#a').value,b=+$(root,'#b').value;if(!node||prime(node.value)||!Number.isInteger(a)||!Number.isInteger(b)||a<2||b<2||a*b!==node.value){feedback(feed,'Das Produkt muss genau der markierten zusammengesetzten Zahl entsprechen.',true);return}
 const aa={value:a,id:serial++},bb={value:b,id:serial++};edges.push({id:node.id,a:aa,b:bb});leaves=leaves.filter(x=>x.id!==selected).concat(aa,bb);const next=leaves.find(x=>!prime(x.value));selected=next?.id??-1;solved=!next;$(root,'#a').value=$(root,'#b').value='';render();
 if(solved){feedback(feed,'✓ '+nums[idx]+' = '+leaves.map(x=>x.value).sort((a,b)=>a-b).join(' · '));$(root,'.modal-actions').append(btn(idx===2?'Station abschliessen':'Nächste Zahl',()=>{idx++;if(idx===3)finish(root,done,'Alle Primfaktorzerlegungen stimmen.');else start()},'primary'))}else feedback(feed,'✓ Zerlegung stimmt. Weiter mit einer zusammengesetzten Zahl.')};
 render()
 }start();
}
export function gearPuzzle(root,done){
 const [a,c]=pick([[8,12],[9,15],[10,15],[12,18],[12,16],[14,21]]),answer=lcm(a,c);
 const b=bench(root,'Die beiden markierten Zähne stehen anfangs einander gegenüber. Drehe die Zahnräder oder stelle die Schrittzahl direkt ein.');
 const {scene,controls}=b;controls.innerHTML=`<h3>Zahnradgetriebe · kgV</h3><p>Das linke Rad hat <b>${a}</b> Zähne, das rechte <b>${c}</b>. Nach wie vielen Zahnschritten treffen die markierten Zähne erstmals wieder zusammen?</p><p class="large-question" id="steps">0 Schritte</p><p class="statusline" id="rounds"></p><label>Vermutung (Zahnschritte)<input id="answer" inputmode="numeric" placeholder="kgV"></label><div class="stack"></div>`;
 const r1=a*.09,r2=c*.09,ga=gear(scene,r1,a,0xf2b35e,-r1-.05,.3,0),gb=gear(scene,r2,c,0x6db4e2,r2+.05,.3,0);const ca=box(ga,.16,.11,.18,r1+.035,.19,0,0xf14747),cb=box(gb,.16,.11,.18,-r2-.035,.19,0,0xf14747);
 let steps=0,locked=false;
 const update=()=>{ga.rotation.y=2*Math.PI*steps/a;gb.rotation.y=-2*Math.PI*steps/c;$(controls,'#steps').textContent=steps+' Schritte';$(controls,'#rounds').textContent=`Links: ${steps%a} Restzähne · rechts: ${steps%c} Restzähne`};
 const step=()=>{if(locked)return;steps++;update()};b.action(ga,step);b.action(gb,step);const stack=$(controls,'.stack');stack.append(btn('1 Zahn weiter',step),btn('5 Zähne weiter',()=>{if(!locked){steps+=5;update()}}),btn('Zurück auf Start',()=>{if(!locked){steps=0;update()}}),btn('Überprüfen',()=>{if(!int($(controls,'#answer').value,answer)){b.say('Gesucht ist die kleinste positive Zahl, die durch beide Zahnzahlen teilbar ist.',true);return}steps=answer;update();locked=true;finish(root,done,'Die markierten Zähne treffen sich nach '+answer+' Schritten.')},'primary'));update();
}
export function packagePuzzle(root,done){
 const [a,c]=pick([[18,24],[16,24],[20,30],[12,18],[15,25],[24,36]]),answer=gcd(a,c);
 const b=bench(root,'Verteile die goldenen und blauen Würfel auf gleichartige Kisten. Stelle ein, wie viele Kisten verwendet werden sollen.');
 const {scene,controls}=b;controls.innerHTML=`<h3>Verpackungsmaschine · ggT</h3><p>Du hast <b>${a}</b> goldene und <b>${c}</b> blaue Würfel. Packe alle in möglichst viele identische Kisten. Es darf kein Würfel übrig bleiben.</p><label>Anzahl Kisten<input id="count" type="number" min="1" max="${Math.min(a,c)}" value="1"></label><button id="split">Verteilen</button><p id="status" class="statusline"></p><div class="stack"></div>`;
 let display=new T.Group();scene.add(display);let count=1,locked=false;
 function render(){scene.remove(display);display.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});display=new T.Group();scene.add(display);let qa=Math.floor(a/count),qc=Math.floor(c/count),ra=a%count,rc=c%count;const cols=Math.min(6,count),rows=Math.ceil(count/cols),sx=7.2/cols,sz=5.5/rows;
 for(let i=0;i<count;i++){const x=-3.6+(i%cols+.5)*sx,z=-2.75+(Math.floor(i/cols)+.5)*sz;box(display,sx*.88,.13,sz*.88,x,.05,z,0x46595d);const total=qa+qc;const ncols=Math.ceil(Math.sqrt(total||1)),unit=Math.min(sx*.75,sz*.75)/ncols;for(let j=0;j<total;j++)box(display,unit*.8,unit*.8,unit*.8,x+(j%ncols-(ncols-1)/2)*unit,.13+unit*.45,z+(Math.floor(j/ncols)-(ncols-1)/2)*unit,j<qa?0xf5bf62:0x68b9dd)}
 $(controls,'#status').textContent=`Je Kiste: ${qa} goldene, ${qc} blaue. Übrig: ${ra} goldene, ${rc} blaue.`};
 $(controls,'#split').onclick=()=>{if(locked)return;const n=Number($(controls,'#count').value);if(!Number.isInteger(n)||n<1||n>Math.min(a,c)){b.say('Wähle eine sinnvolle ganze Anzahl Kisten.',true);return}count=n;render();b.say('')};
 $(controls,'.stack').append(btn('Verteilung abschliessen',()=>{if(count!==answer||+$(controls,'#count').value!==count){b.say('Gesucht ist die grösste mögliche Anzahl identischer Kisten ohne Rest.',true);return}locked=true;finish(root,done,'Alle Kisten sind identisch und die Anzahl ist maximal.')},'primary'));render();
}
