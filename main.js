import {CAMPAIGNS,VERSION} from './config.js';
import {clean,token} from './core/crypto.js';
import {World} from './core/world.js';
import {stations as fractions} from './levels/fractions.js';
import {stations as primes} from './levels/primes.js';
import {createSoma} from './core/soma-model.js';
import {somaTutorial} from './levels/soma.js';
const modules={fractions,primes};
const $=id=>document.getElementById(id);
const modal=$('modal'),body=$('modalBody');let campaign=0,levelIndex=0,name='',level,stations=[],completed=new Set(),world=null,video=null,videoBar=null,won=false;
function el(tag,txt,cls){const e=document.createElement(tag);if(txt)e.textContent=txt;if(cls)e.className=cls;return e}
function button(txt,fn,cls){const b=el('button',txt,cls);b.onclick=fn;return b}
function showCampaign(i){
 campaign=i;$('campaign').value=i;
 $('campaigns').querySelectorAll('button').forEach((b,k)=>b.classList.toggle('active',k===i));
 $('level').replaceChildren(new Option('0 · SOMA-Würfel · Tutorial',-1));CAMPAIGNS[i].levels.forEach((r,j)=>{const o=new Option((j+1)+' · '+r.name+(r.available?'':' (geplant)'),j);o.disabled=!r.available;$('level').add(o)});
 $('level').value='-1';$('loginError').textContent='';$('login').querySelector('button').disabled=false;$('code').placeholder='Tutorial ohne Code';
}
CAMPAIGNS.forEach((c,i)=>{const b=button('',()=>showCampaign(i),'campaign');b.append(el('span','ESCAPEROOM '+(i+1),'num'),el('h2',c.name),el('p',c.age),el('p',c.focus),el('span','Tutorial + '+c.levels.filter(r=>r.available).length+' / 10 Mathelevels','avail'));$('campaigns').append(b);$('campaign').add(new Option((i+1)+' · '+c.name,i))});
$('campaign').onchange=()=>showCampaign(+$('campaign').value);$('level').onchange=()=>{$('code').placeholder=$('level').value==='-1'?'Tutorial ohne Code':'Zugangscode aus dem vorherigen Level';$('loginError').textContent=''};showCampaign(0);
$('login').onsubmit=e=>{
 e.preventDefault();name=$('player').value.trim();const n=clean(name),idx=Number($('level').value),code=$('code').value.trim().toUpperCase();const selected=idx===-1?CAMPAIGNS[campaign].tutorial:CAMPAIGNS[campaign].levels[idx];
 if(n.length<6){$('loginError').textContent='Wähle einen Spielernamen mit mindestens sechs Buchstaben.';return}
 if(!selected?.available){$('loginError').textContent='Dieses Level ist noch in Entwicklung.';return}
 if(idx!==-1&&code!==token(selected,name)){$('loginError').textContent='Der Code passt nicht zu diesem Level und deinem Namen.';return}
 start(idx)
};
function start(index){
 stopVideo();if(world)world.destroy();levelIndex=index;level=index===-1?{...CAMPAIGNS[campaign].tutorial,soma:createSoma()}:CAMPAIGNS[campaign].levels[index];
 stations=index===-1?[{id:'soma',name:'SOMA-Würfel',desc:'Fünf freie Teile in das 3 × 3 × 3-Raster einsetzen',run:(r,d)=>somaTutorial(r,level.soma,d,()=>world.syncSoma())}]:modules[level.module];completed=new Set();won=false;
 $('home').hidden=true;$('game').hidden=false;$('roomMeta').textContent='ESCAPEROOM '+(campaign+1)+' · '+(index===-1?'LEVEL 0 · TUTORIAL':'LEVEL '+(index+1)+' / 10');$('roomTitle').textContent=level.name;$('tip').hidden=false;
 try{world=new World($('world'),level,stations,use,txt=>$('prompt').textContent=txt)}catch(e){$('game').hidden=true;$('home').hidden=false;$('loginError').textContent='3D konnte nicht gestartet werden. Aktiviere WebGL im Browser.';console.error(e);return}
 update();
}
function update(){
 $('progress').textContent=completed.size+' / '+stations.length+' gelöst';$('stations').replaceChildren();
 stations.forEach(s=>{const done=completed.has(s.id),b=button((done?'✓':'○')+'  '+s.name,()=>{world.focus(s.id);use(s.id)},done?'done':'');b.title=s.desc;$('stations').append(b);if(done)world.setDone(s.id)});
 for(const [id,label] of [['video','▶ Lernvideo'],['pc','▣ Schabi-PC'],['exit','▰ Ausgang']])$('stations').append(button(label,()=>{world.focus(id);use(id)}));
 if(completed.size===stations.length)world.unlock();
}
function show(title,kicker){modal.classList.remove('soma-mode');world.pause();$('tip').hidden=true;$('modalTitle').textContent=title;$('modalKicker').textContent=kicker;body.replaceChildren();if(!modal.open)modal.showModal()}
function done(id){
 if(completed.has(id))return;completed.add(id);update();
 const b=button(completed.size===stations.length?'Zum Ausgang (alle Stationen gelöst)':'Zurück ins Labor',()=>{modal.close();if(completed.size===stations.length){world.focus('exit');use('exit')}},'primary');b.style.marginTop='12px';(id==='soma'?body.querySelector('.soma-actions')||body:body).append(b)
}
function use(id){
 if(!world||modal.open)return;$('tip').hidden=true;
 if(id==='video'){project();return}
 if(id==='pc'){show('Schabi-Lernstation','LERNMATERIAL');if(level.schabi){const a=el('a','Schabi in einem neuen Tab öffnen');a.href=level.schabi;a.target='_blank';a.rel='noopener noreferrer';const frame=document.createElement('iframe');frame.src=level.schabi;frame.title='Schabi-Lernseite';body.append(frame,a,el('p','Falls die Seite nicht eingebettet werden kann, öffne sie im neuen Tab.','muted'))}else body.append(el('p','Für dieses Level wurde noch keine Schabi-Adresse eingetragen.','note'),el('p','Die Lernseite wird später von der Lehrperson verlinkt. Bis dahin kannst du das Lernvideo am Beamer nutzen.'));return}
 if(id==='exit'){show('Ausgang','LEVEL '+(levelIndex+1));if(completed.size!==stations.length){body.append(el('p',levelIndex===-1?'Die Tür ist noch verriegelt. Baue zuerst den vollständigen SOMA-Würfel.':'Die Tür ist noch verriegelt. Löse zuerst alle sechs Arbeitsstationen.'),el('p','Offen: '+stations.filter(s=>!completed.has(s.id)).map(s=>s.name).join(', '),'note'));return}
 won=true;const next=CAMPAIGNS[campaign].levels[levelIndex+1];body.append(el('h3','Level erfolgreich abgeschlossen!'));
 if(next){const code=token(next,name);body.append(el('p','Notiere den Code für Level '+(levelIndex+2)+' · '+next.name+' und verwende wieder den Namen «'+name+'».'),el('strong',code,'code'));body.append(button('Code kopieren',()=>navigator.clipboard?.writeText(code)));if(next.available)body.append(button('Weiter zu Level '+(levelIndex+2),()=>{modal.close();start(levelIndex+1)},'primary'));else body.append(el('p','Das nächste Level ist noch nicht verfügbar. Bewahre den Code für das spätere Update auf.','note'))}
 else body.append(el('p','Du hast diesen Escaperoom abgeschlossen.'));
 body.append(button('Zum Hauptmenü',()=>{modal.close();leave()},'primary'));return
 }
 const s=stations.find(x=>x.id===id);if(!s)return;show(s.name,s.desc);
 if(id==='soma'){
   modal.classList.add('soma-mode');
   s.run(body,()=>done(id));
   if(completed.has(id))(body.querySelector('.soma-actions')||body).append(button('Zurück ins Labor',()=>modal.close(),'primary'));
   return
 }
 if(completed.has(id)){body.append(el('p','✓ Diese Station wurde bereits erfolgreich abgeschlossen.','feedback'),button('Nochmals üben',()=>{body.replaceChildren();s.run(body,()=>{body.append(button('Zurück ins Labor',()=>modal.close(),'primary'))})}));return}
 s.run(body,()=>done(id));
}
function project(){
 if(video){world.focus('video');return}
 world.focus('video');$('game').classList.add('projection');video=document.createElement('video');video.src=level.video;video.preload='metadata';video.playsInline=true;video.volume=.7;video.loop=false;world.setVideo(video);
 videoBar=el('div','', 'videoBar');videoBar.style.cssText='position:absolute;bottom:62px;left:50%;transform:translateX(-50%);width:min(640px,92vw);background:#102830ef;border:1px solid #63838b;border-radius:12px;padding:10px;display:grid;gap:6px;z-index:2';
 const row=el('div');row.style.cssText='display:flex;gap:7px;align-items:center;flex-wrap:wrap';const play=button('⏸ Pause',()=>video.paused?video.play().catch(()=>{}):video.pause()),back=button('↶ 10 s',()=>video.currentTime=Math.max(0,video.currentTime-10)),close=button('Beamer aus',()=>stopVideo());const range=document.createElement('input');range.type='range';range.min=0;range.max=1;range.step=.1;range.value=0;range.setAttribute('aria-label','Videoposition');range.style.margin='0';const volume=document.createElement('input');volume.type='range';volume.min=0;volume.max=1;volume.step=.05;volume.value=.7;volume.style.cssText='width:80px;margin:0';volume.setAttribute('aria-label','Lautstärke');volume.oninput=()=>video.volume=+volume.value;const info=el('span','Lernvideo');info.className='muted';info.style.fontSize='12px';
 range.oninput=()=>video.currentTime=+range.value;video.ontimeupdate=()=>{range.value=video.currentTime;info.textContent=Math.floor(video.currentTime)+' / '+Math.floor(video.duration||0)+' s'};video.onloadedmetadata=()=>range.max=video.duration;video.onplay=()=>play.textContent='⏸ Pause';video.onpause=()=>play.textContent='▶ Abspielen';video.onerror=()=>{info.textContent='Video nicht gefunden. Prüfe den lokalen Dateipfad.'};row.append(play,back,el('span','Lautstärke'),volume,info,close);videoBar.append(row,range);$('game').append(videoBar);video.play().catch(()=>{play.textContent='▶ Abspielen'});
}
function stopVideo(){$('game').classList.remove('projection');if(video){video.ontimeupdate=video.onloadedmetadata=video.onplay=video.onpause=video.onerror=null;video.pause();video.removeAttribute('src');video.load();video=null;world?.clearVideo()}videoBar?.remove();videoBar=null}
function leave(){stopVideo();world?.destroy();world=null;$('game').hidden=true;$('home').hidden=false;$('code').value=''}
$('closeModal').onclick=()=>modal.close();modal.addEventListener('close',()=>{if(!modal.open)world?.resume()});$('leaveBtn').onclick=()=>{if(won||confirm('Zum Menü zurück? Nicht abgeschlossene Räume beginnen erneut.'))leave()};
$('helpBtn').onclick=()=>{show('Steuerung','TUTORIAL');body.innerHTML='<p><b>W A S D / Pfeiltasten:</b> Gehen und seitwärts bewegen.</p><p><b>Maus:</b> Blickrichtung. Klicke in den Raum, um den Mauszeiger zu erfassen. ESC gibt ihn frei.</p><p><b>E / Klick:</b> Station öffnen, wenn du nah genug bist und sie ansiehst.</p><p><b>Leertaste:</b> Springen.</p><p><b>Stationsliste:</b> Direkt zu einer Arbeitsstation gehen. Mit Touch kannst du die Pfeiltasten rechts unten verwenden und den Blick durch Ziehen ändern.</p><p>Im Tutorial musst du den SOMA-Würfel lösen, danach alle Pflichtstationen jedes Mathematiklevels. Notiere den individuellen Code.</p>'};
$('startWalk').onclick=()=>{$('tip').hidden=true};document.querySelectorAll('[data-move]').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);world?.keys.add(b.dataset.move)};b.onpointerup=b.onpointercancel=()=>world?.keys.delete(b.dataset.move)});$('mobileInteract').onclick=()=>world?.interact();
