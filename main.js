import {CAMPAIGNS} from './config.js';
import {clean,token} from './core/crypto.js';
import {LabEngine,THREE as T} from './core/lab-engine.js';
import {table,screen,button,box,material,text,V} from './core/stations3d.js';
import {buildFractions,names as fractions} from './levels/fractions-room.js';
import {buildPrimes,names as primes} from './levels/primes-room.js';
import {buildSoma} from './levels/soma-room.js';
const $=id=>document.getElementById(id),modal=$('modal'),body=$('modalBody');
let campaign=0,index=-1,name='',level,engine=null,ctx=null,won=false,video=null,videoTexture=null,toastTimer;
const el=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt)e.textContent=txt;if(cls)e.className=cls;return e};
const btn=(txt,fn,cls)=>{const b=el('button',txt,cls);b.onclick=fn;return b};
function showCampaign(i){
 campaign=i;$('campaign').value=i;$('campaigns').querySelectorAll('button').forEach((b,k)=>b.classList.toggle('active',k===i));
 $('level').replaceChildren(new Option('0 · SOMA-Würfel · Tutorial',-1));CAMPAIGNS[i].levels.forEach((r,j)=>{const o=new Option((j+1)+' · '+r.name+(r.available?'':' (geplant)'),j);o.disabled=!r.available;$('level').add(o)});$('level').value='-1';$('loginError').textContent='';$('code').placeholder='Tutorial ohne Code';
}
CAMPAIGNS.forEach((c,i)=>{const b=btn('',()=>showCampaign(i),'campaign');b.append(el('span','ESCAPEROOM '+(i+1),'num'),el('h2',c.name),el('p',c.age),el('p',c.focus),el('span','Tutorial + '+c.levels.filter(r=>r.available).length+' / 10 Mathelevels','avail'));$('campaigns').append(b);$('campaign').add(new Option((i+1)+' · '+c.name,i))});
$('campaign').onchange=()=>showCampaign(+$('campaign').value);$('level').onchange=()=>{$('code').placeholder=$('level').value==='-1'?'Tutorial ohne Code':'Zugangscode aus dem vorherigen Level';$('loginError').textContent=''};showCampaign(0);
$('login').onsubmit=e=>{e.preventDefault();name=$('player').value.trim();const i=+$('level').value,selected=i===-1?CAMPAIGNS[campaign].tutorial:CAMPAIGNS[campaign].levels[i];if(clean(name).length<6){$('loginError').textContent='Wähle einen Spielernamen mit mindestens sechs Buchstaben.';return;}if(!selected?.available){$('loginError').textContent='Dieses Level ist noch in Entwicklung.';return;}if(i!==-1&&$('code').value.trim().toUpperCase()!==token(selected,name)){$('loginError').textContent='Der Code passt nicht zu diesem Level und deinem Namen.';return;}start(i);};
function toast(msg){$('toast').textContent=msg;$('toast').hidden=!msg;clearTimeout(toastTimer);if(msg)toastTimer=setTimeout(()=>$('toast').hidden=true,3500);}
function cleanup(){if(ctx){ctx.active=false;ctx.timers.forEach(clearTimeout);ctx=null;}if(video){video.pause();video.removeAttribute('src');video.load();video=null;}videoTexture?.dispose();videoTexture=null;engine?.clearLevel();}
function start(i){
 if(modal.open)modal.close();cleanup();index=i;level=i===-1?CAMPAIGNS[campaign].tutorial:CAMPAIGNS[campaign].levels[i];won=false;$('home').hidden=true;$('game').hidden=false;
 $('roomMeta').textContent='ESCAPEROOM '+(campaign+1)+' · '+(i===-1?'LEVEL 0 · TUTORIAL':'LEVEL '+(i+1)+' / 10');$('roomTitle').textContent=level.name;
 try{
  if(!engine)engine=new LabEngine($('world'),{onWin:win,onTask:(step,msg)=>toast(msg)});
  engine.resetRoom();engine.setLevelNumber(i+1);engine.setMainTableVisible(i===-1);
  const names=i===-1?['SOMA-Würfel']:i===0?fractions:primes,ids=i===-1?['soma']:names.map((_,j)=>(i===0?'f':'p')+j);
  ctx={engine,feedback:toast,active:true,timers:new Set(),updates:[],names,ids,completed:new Set(),done(id){if(this.completed.has(id))return;this.completed.add(id);update();toast('✓ '+names[ids.indexOf(id)]+' gelöst');if(this.completed.size===ids.length)engine.completeLevel();}};
  (i===-1?buildSoma:i===0?buildFractions:buildPrimes)(ctx);installMedia();engine.setUpdate(dt=>ctx?.updates.forEach(fn=>fn(dt)));engine.resize();update();engine.start();
 }catch(err){console.error(err);$('game').hidden=true;$('home').hidden=false;$('loginError').textContent='3D konnte nicht gestartet werden. '+err.message;}
}
function update(){$('progress').textContent=ctx.completed.size+' / '+ctx.ids.length+' gelöst';$('stations').replaceChildren(...ctx.names.map((n,j)=>el('div',(ctx.completed.has(ctx.ids[j])?'✓  ':'○  ')+n,ctx.completed.has(ctx.ids[j])?'done':'')));}
function show(title,kicker){engine.dialogOpen=true;engine.releaseMouse();engine.syncHUD();$('modalTitle').textContent=title;$('modalKicker').textContent=kicker;body.replaceChildren();if(!modal.open)modal.showModal();}
function pc(){show('Schabi-Lernstation','LERNMATERIAL');if(level.schabi){const a=el('a','Schabi in neuem Tab öffnen');a.href=level.schabi;a.target='_blank';a.rel='noopener noreferrer';const frame=document.createElement('iframe');frame.src=level.schabi;frame.title='Schabi-Lernseite';body.append(frame,a);}else body.append(el('p','Die Schabi-Adresse wird später von der Lehrperson eingetragen. Nutze unterdessen das Lernvideo am Beamer.','note'));}
function installMedia(){
 const e=engine;
 // Eine echte Projektionsfläche und der Projektor im Raum, keine Video-Popups.
 const g=new T.Group();g.position.set(0,0,7.9);g.rotation.y=Math.PI;e.add(g,{solid:false});
 const s=screen(g,4.8,2.7,0,2.45,.09,(c,w,h)=>{text(c,'LERNVIDEO',w/2,h*.38,h*.13);text(c,'▶ Am Beamer starten',w/2,h*.65,h*.09,'#9be6c1');});
 video=document.createElement('video');video.src=level.video;video.playsInline=true;video.preload='metadata';video.volume=.7;
 videoTexture=new T.VideoTexture(video);videoTexture.colorSpace=T.SRGBColorSpace;const original=s.mesh.material.map;
 function power(){e.audio.unlock();if(video.paused){s.mesh.material.map=videoTexture;s.mesh.material.needsUpdate=true;video.play().catch(()=>toast('Video konnte nicht gestartet werden.'));}else video.pause();}
 e.register(s.mesh,{interactive:true,solid:false,hoverHint:'Lernvideo starten / pausieren',onClick:power});
 button(e,g,-1.45,.87,.15,.85,.32,'▶ / ‖',power,{hint:'Video abspielen / pausieren'});
 button(e,g,-.49,.87,.15,.85,.32,'−10 s',()=>{video.currentTime=Math.max(0,video.currentTime-10)});
 button(e,g,.49,.87,.15,.85,.32,'+10 s',()=>{if(Number.isFinite(video.duration))video.currentTime=Math.min(video.duration,video.currentTime+10)});
 button(e,g,1.45,.87,.15,.85,.32,'Aus',()=>{video.pause();s.mesh.material.map=original;s.mesh.material.needsUpdate=true;});
 const projector=box(.48,.18,.37,material(0xe3e8e7),0,3.64,5.6);e.add(projector,{solid:false});e.register(projector,{interactive:true,solid:false,onClick:power,hoverHint:'Beamer ein / aus'});
 e.wallMedia={powerOff(){video?.pause();}};
 const p=table(e,4.6,-7,0,'Schabi · Lernstation',2.5);
 const pcScreen=screen(p,1.8,1.02,0,1.58,-.25,(c,w,h)=>{text(c,'SCHABI',w/2,h*.36,h*.27);text(c,'Klicke für Lernmaterial',w/2,h*.75,h*.12,'#a2e5c5');});
 p.add(box(.12,.32,.15,material(0x38464d),0,1.0,-.25),box(.6,.05,.46,material(0x283c45),0,.84,-.25),box(1.05,.05,.32,material(0x3b4950),0,.84,.27));e.register(pcScreen.mesh,{interactive:true,solid:false,onClick:pc,hoverHint:'Schabi öffnen'});
}
function win(){
 won=true;const next=CAMPAIGNS[campaign].levels[index+1];show('Level erfolgreich abgeschlossen!','ESCAPEROOM '+(campaign+1));$('closeModal').hidden=true;
 if(next){const code=token(next,name);body.append(el('p','Notiere den Code für Level '+(index+2)+' · '+next.name+' und verwende wieder den Namen «'+name+'».'),el('strong',code,'code'),btn('Code kopieren',()=>navigator.clipboard?.writeText(code)));
 if(next.available)body.append(btn('Weiter zu Level '+(index+2),()=>{modal.close();start(index+1)},'primary'));else body.append(el('p','Das nächste Level ist in Entwicklung. Bewahre den Code auf.','note'));}else body.append(el('p','Du hast diesen Escaperoom abgeschlossen.'));
 body.append(btn('Zum Hauptmenü',()=>{modal.close();leave()},'primary'));
}
function leave(){engine?.stop();cleanup();$('game').hidden=true;$('home').hidden=false;$('code').value='';}
$('closeModal').onclick=()=>modal.close();modal.addEventListener('cancel',e=>{if(won)e.preventDefault()});modal.addEventListener('close',()=>{if(!modal.open&&engine){engine.dialogOpen=false;engine.syncHUD();}$('closeModal').hidden=false;});
$('leaveBtn').onclick=()=>{if(won||confirm('Zum Menü zurück? Nicht abgeschlossene Räume beginnen erneut.'))leave();};
$('helpBtn').onclick=()=>{show('Steuerung','WIE IM OPTIK-LABOR');body.innerHTML='<p><b>W A S D / Pfeiltasten:</b> Gehen und seitwärts bewegen.</p><p><b>Maus:</b> Umschauen. ESC gibt die Maus frei; Klick ins Labor erfasst sie erneut.</p><p><b>Linksklick:</b> Objekt greifen, bedienen oder einsetzen. Rechtsklick legt eine gehaltene Karte oder ein SOMA-Teil zurück.</p><p><b>Q / E · R / F · T / G:</b> Gegenstände um die drei Raumachsen drehen. Leertaste und Ctrl sind zusätzliche Drehbefehle.</p><p><b>Mausrad:</b> Entfernung gehaltener Gegenstände verändern.</p><p>Richtige Lösungen werden sofort akustisch bestätigt. Sind alle Stationen gelöst, öffnet sich die Tür. Geh selbst hindurch.</p>';};
