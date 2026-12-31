// Der Login bleibt unabhängig von der Engine, Three.js und den Hologrammen.
import {CAMPAIGNS} from './config.js?v=0.9.2';
import {clean,roomForLevel,accessGranted,nextUnlock} from './core/crypto.js';
import {installAdminMenu} from './core/admin-access.js?v=0.9.2';
let freshFactory,pick,FIGURES,SOMA_TARGETS,LabEngine,T,table,screen,box,material,text,V,
 buildSoma,buildTangram,buildTutorial,tutorialSteps,searchResearch,RESEARCH,
 buildSpatial,stationInfo,instructionPanel,installGeometryHolograms,GEOMETRY_LAYOUT,TUTORIAL_LAYOUT,LESSONS,lessonFor;
let dependencies=null,starting=false;
function loadGameModules(){
 if(!dependencies){
  const load=(file,promise)=>promise.catch(error=>{throw new Error(file+' · '+(error?.message||String(error)),{cause:error});});
  dependencies=Promise.all([
   load('core/game-dependencies-v092.js',import('./core/game-dependencies-v092.js')),
   load('levels/holograms-v092.js',import('./levels/holograms-v092.js'))
  ]).then(([base,holo])=>{
   ({freshFactory,pick,FIGURES,SOMA_TARGETS,LabEngine,THREE:T,table,screen,box,material,text,V,
    buildSoma,buildTangram,buildTutorial,tutorialSteps,searchResearch,RESEARCH,buildSpatial,stationInfo,instructionPanel}=base);
   ({installGeometryHolograms,GEOMETRY_LAYOUT,TUTORIAL_LAYOUT,LESSONS,lessonFor}=holo);
   if(typeof LabEngine!=='function'||typeof installGeometryHolograms!=='function'||typeof lessonFor!=='function')
    throw new Error('Unvollständige 3D-Module. Prüfe die Dateien von v0.9.2.');
  }).catch(error=>{dependencies=null;throw error;});
 }
 return dependencies;
}
const $=id=>document.getElementById(id),modal=$('modal'),body=$('modalBody');
let campaign=0,index=-1,name='',level,engine=null,ctx=null,won=false,reward=null,video=null,videoTexture=null,toastTimer,playingAsAdmin=false;
const el=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt)e.textContent=txt;if(cls)e.className=cls;return e};
const btn=(txt,fn,cls)=>{const b=el('button',txt,cls);b.onclick=fn;return b};
function updateLogin(){
 const tutorial=$('level').value==='-1';
 $('code').disabled=tutorial;
 $('code').placeholder=tutorial?'Tutorial ohne Code':'Code für Level '+(+$('level').value+1);
 $('loginError').textContent='';
}
function showCampaign(i){
 campaign=i;$('campaign').value=i;$('campaigns').querySelectorAll('button').forEach((b,k)=>b.classList.toggle('active',k===i));
 $('level').replaceChildren(new Option('0 · Gameplay-Tutorial',-1));
 CAMPAIGNS[i].levels.forEach((r,j)=>{const o=new Option((j+1)+' · '+r.name,j);o.disabled=!r.available;$('level').add(o)});
 $('level').value='-1';$('code').value='';updateLogin();
}
CAMPAIGNS.forEach((c,i)=>{const b=btn('',()=>showCampaign(i),'campaign');b.append(el('span','ESCAPEROOM '+(i+1),'num'),el('h2',c.name),el('p',c.age),el('p',c.focus),el('span','Tutorial + '+c.levels.filter(r=>r.available).length+' / 10 Mathelevels','avail'));$('campaigns').append(b);$('campaign').add(new Option((i+1)+' · '+c.name,i))});
$('campaign').onchange=()=>showCampaign(+$('campaign').value);$('level').onchange=updateLogin;$('player').oninput=updateLogin;showCampaign(0);
$('login').onsubmit=e=>{e.preventDefault();if(starting)return;name=$('player').value.trim();const i=+$('level').value,selected=roomForLevel(CAMPAIGNS[campaign],i+1);if(clean(name).length<6){$('loginError').textContent='Wähle einen Spielernamen mit mindestens sechs Buchstaben.';return;}if(!selected?.available){$('loginError').textContent='Dieses Level ist noch in Entwicklung.';return;}if(!accessGranted(CAMPAIGNS[campaign],i+1,name,$('code').value)){$('loginError').textContent='Der Code passt nicht zu diesem Level und deinem Namen.';return;}playingAsAdmin=false;adminMenu.signOut();start(i);};
function toast(msg){$('toast').textContent=msg;$('toast').hidden=!msg;clearTimeout(toastTimer);if(msg)toastTimer=setTimeout(()=>$('toast').hidden=true,3500);}
function cleanup(){if(ctx){ctx.active=false;ctx.timers.forEach(clearTimeout);ctx=null;}if(video){video.pause();video.removeAttribute('src');video.load();video=null;}videoTexture?.dispose();videoTexture=null;engine?.clearLevel();}
// Keine leeren Auswahllisten bei einem fehlenden 3D-Modul. Bei Fehlern
// bleibt die Anmeldung bedienbar, die eigentliche Ursache wird angezeigt.
async function start(i){
 if(starting)return false;
 if(!roomForLevel(CAMPAIGNS[campaign],i+1)?.available)return false;
 const request={campaign,index:i,name,playingAsAdmin,code:$("code").value};
 starting=true;
 $('loginError').textContent='3D-Labor wird geladen …';
 $('login').setAttribute('aria-busy','true');
 if($('loginSubmit'))$('loginSubmit').disabled=true;
 try{
  await loadGameModules();
  // Ein während des Ladens geänderter Dropdown darf das angeforderte
  // Level nicht mit der falschen Kampagne oder dem falschen Namen starten.
  campaign=request.campaign;name=request.name;playingAsAdmin=request.playingAsAdmin;
  showCampaign(campaign);$('level').value=String(request.index);updateLogin();$('code').value=request.code;
  startRoom(request.index);
  return !$('game').hidden;
 }catch(err){
  console.error('Start des 3D-Labors fehlgeschlagen:',err);
  $('game').hidden=true;$('home').hidden=false;
  $('loginError').textContent='3D-Modul konnte nicht geladen werden: '+(err?.message||String(err))+' — Prüfe, ob alle Update-Dateien mit ihren Ordnern hochgeladen wurden.';
  return false;
 }finally{
  starting=false;$('login').removeAttribute('aria-busy');
  if($('loginSubmit'))$('loginSubmit').disabled=false;
 }
}
function startRoom(i){
 if(modal.open)modal.close();cleanup();index=i;level=roomForLevel(CAMPAIGNS[campaign],i+1);won=false;reward=null;$('adminBtn').hidden=!playingAsAdmin;$('rewardBtn').hidden=true;$('home').hidden=true;$('game').hidden=false;
 $('roomMeta').textContent='ESCAPEROOM '+(campaign+1)+' · '+(i===-1?'LEVEL 0 · TUTORIAL':'LEVEL '+(i+1)+' / 10');$('roomTitle').textContent=level.name;
 try{
  if(!engine)engine=new LabEngine($('world'),{onWin:win,onTask:(step,msg)=>toast(msg)});
  engine.resetRoom();engine.setRoomHalf(level.roomHalf||8.5);engine.setLevelNumber(i+1);engine.setMainTableVisible(false);
  const fresh=freshFactory(campaign+':'+i),tutorial=i===-1,module=level.module,
    puzzles=tutorial?[]:(level.puzzles||[{id:'soma'}]).map(p=>{const figure=fresh(p.id+'-figure',()=>pick(p.id==='soma'?['stairs','chair','bathtub','diamond']:['wing','step','cat','bird']));return {...p,figure,label:(p.id==='soma'?SOMA_TARGETS:FIGURES)[figure].name};}),
    lessonKind=lessonFor(CAMPAIGNS[campaign].difficulty,i+1),
    stations=tutorial?tutorialSteps:[...stationInfo(module),...(lessonKind?[LESSONS[lessonKind]]:[])],
    names=stations.map(s=>s.name),
    ids=stations.map(s=>s.id);
  ctx={engine,fresh,difficulty:CAMPAIGNS[campaign].difficulty,researchTarget:tutorial?fresh('pc-search',()=>pick(RESEARCH)):null,feedback:toast,active:true,timers:new Set(),updates:[],names,ids,tutorial,completed:new Set(),bonusPuzzles:[],bonusCompleted:new Set(),somaCount:2,tangramCount:0,
   tutorialLayout:tutorial?TUTORIAL_LAYOUT:null,
   current(){return ids.find(id=>!this.completed.has(id));},
   require(id){if(!tutorial)return true;if(this.completed.has(id))return false;if(this.current()===id)return true;toast('Zuerst: '+names[ids.indexOf(this.current())]);return false;},
   somaProgress(n){this.somaCount=n;updateTask();},
   tangramProgress(n){this.tangramCount=n;updateTask();},
   done(id){
    if(!ids.includes(id)||this.completed.has(id)||tutorial&&this.current()!==id)return false;
    this.completed.add(id);engine.audio.play('taskComplete');update();toast('✓ '+names[ids.indexOf(id)]+' gelöst');
    if(this.completed.size===ids.length){reward=nextUnlock(CAMPAIGNS[campaign],index+1,name);if(reward){$('rewardBtn').textContent='Code für Level '+reward.levelNumber+' sichern';$('rewardBtn').hidden=false;}engine.completeLevel();}return true;
   }};
  const tutorialBuilt=tutorial?buildTutorial(ctx):null;if(!tutorial)buildSpatial(ctx,module);
  if(!tutorial){
   // Die Bauplatten bleiben Originalmodule, stehen links/rechts vor der Tür
   // und sind freiwillige Bonusaufgaben. Kein Bonus blockiert einen Levelcode.
   const bonus=Object.create(ctx);
   bonus.tutorial=false;bonus.require=id=>!ctx.bonusCompleted.has(id);
   bonus.done=id=>{
    if(ctx.bonusCompleted.has(id))return false;
    ctx.bonusCompleted.add(id);engine.audio.play('taskComplete');update();
    toast('✓ '+(id==='soma'?'SOMA':'Tangram')+' · Bonusaufgabe gelöst');return true;
   };
   bonus.somaProgress=()=>{};bonus.tangramProgress=()=>{};
   // Bisherige Figuren bleiben erhalten; der jeweils zweite Puzzle-Typ
   // ergänzt den Raum als ebenfalls freiwilliges Rätsel.
   for(const kind of ['tangram','soma']){
    let p=puzzles.find(x=>x.id===kind);
    if(!p){const figure=fresh(kind+'-bonus-figure',()=>pick(kind==='soma'?['stairs','chair','bathtub','diamond']:['wing','step','cat','bird']));p={id:kind,figure,label:(kind==='soma'?SOMA_TARGETS:FIGURES)[figure].name};}
    ctx.bonusPuzzles.push(p);
    const center=GEOMETRY_LAYOUT[kind];
    if(kind==='soma')buildSoma(bonus,{center,compact:true,figure:p.figure||'cube'});else buildTangram(bonus,{figure:p.figure,center});
    const sign=new T.Group();sign.position.set(center[0],3.10,center[1]);engine.add(sign,{solid:false});
    instructionPanel(sign,(kind==='soma'?'BONUS · SOMA: Baue die Figur mit allen sieben Teilen.':'BONUS · Tangram: Fülle den Umriss mit allen sieben Teilen.'),0,0,0,2.8,.30);
    ctx.updates.push(()=>{const eye=engine.camera.position;sign.rotation.y=Math.atan2(eye.x-sign.position.x,eye.z-sign.position.z);});
   }
  }
  if(!tutorial){engine.camera.position.set(0,1.7,4.35);engine.yaw=0;engine.pitch=-.12;engine.applyView();}
  installMedia();ctx.holograms=installGeometryHolograms(ctx,{module,tutorialBodies:tutorialBuilt?.bodies,lessonKind});engine.setUpdate(dt=>ctx?.updates.forEach(fn=>fn(dt)));engine.resize();update();engine.start();
 }catch(err){
  console.error(err);
  try{engine?.stop();cleanup();if(!engine)$('world').replaceChildren();}catch(cleanupError){console.error(cleanupError);}
  $('game').hidden=true;$('home').hidden=false;$('loginError').textContent='3D konnte nicht gestartet werden. '+(err?.message||String(err));
 }
}
function updateTask(){
 const block=$('tutorialTask');
 if(!ctx?.tutorial){block.hidden=true;return;}
 const id=ctx.current(),step=tutorialSteps.find(s=>s.id===id);block.hidden=false;
 $('tutorialTaskTitle').textContent=step?'Aufgabe '+(ctx.completed.size+1)+' / '+ctx.ids.length+' · '+step.name:'Tutorial abgeschlossen';
 $('tutorialTaskText').textContent=step?(id==='pc'?step.instruction.replace('Würfel',ctx.researchTarget.title):step.instruction)+(id==='soma'?' ('+ctx.somaCount+' / 7 Teile eingesetzt)':id==='tangram'?' ('+ctx.tangramCount+' / 7 Teile eingesetzt)':''):'Gehe durch die offene Ausgangstür.';
}
function update(){
 $('progress').textContent=ctx.completed.size+' / '+ctx.ids.length+' gelöst';
 $('stations').replaceChildren(...ctx.names.map((n,j)=>{
  const id=ctx.ids[j],done=ctx.completed.has(id),active=ctx.tutorial&&ctx.current()===id;
  return el('div',(done?'✓  ':active?'▶  ':'○  ')+n,done?'done':active?'current':'');
 }),...ctx.bonusPuzzles.map(p=>el('div',(ctx.bonusCompleted.has(p.id)?'✓  ':'◇  ')+'Bonus · '+(p.id==='soma'?'SOMA':'Tangram')+' · '+p.label,ctx.bonusCompleted.has(p.id)?'done':'bonus')));updateTask();
}
function show(title,kicker){engine.dialogOpen=true;engine.releaseMouse();engine.syncHUD();$('modalTitle').textContent=title;$('modalKicker').textContent=kicker;body.replaceChildren();if(!modal.open)modal.showModal();}
function tutorialPC(){
 if(!ctx.completed.has('pc')&&!ctx.require('pc'))return;
 show('PC-Recherche','MATHE-LEXIKON');
 const target=ctx.researchTarget||RESEARCH[0];
 body.append(el('p','Suche nach «'+target.title+'», um im Mathe-Lexikon Informationen zu finden.'));
 const form=el('form','','tutorial-answer'),input=document.createElement('input'),submit=el('button','Suchen','primary'),results=el('div','','research-results');
 input.type='search';input.placeholder='Suchbegriff eingeben';input.required=true;input.autocomplete='off';input.setAttribute('aria-label','Suchbegriff');submit.type='submit';form.append(input,submit);
 const back=btn('Zurück ins Labor',()=>modal.close());
 body.append(form,results,back);
 form.onsubmit=ev=>{
  ev.preventDefault();engine.audio.unlock();const found=searchResearch(input.value);results.replaceChildren();
  if(!found.length){results.append(el('p','Kein Treffer. Versuche es mit «'+target.title+'».','note'));engine.audio.play('error');return;}
  found.forEach(item=>{const card=el('article','','panel');card.append(el('h3',item.title),el('p',item.body));results.append(card);});
  if(found.some(x=>x.id===target.id)&&!ctx.completed.has('pc')){
   ctx.done('pc');results.append(el('p','✓ Recherche erfolgreich. Kehre ins Labor zurück.','feedback'));
  }
 };
 if(level.schabi){const a=el('a','Schabi-Lernmaterial zusätzlich öffnen');a.href=level.schabi;a.target='_blank';a.rel='noopener noreferrer';body.append(a);}
 input.focus();
}
function pc(){
 if(ctx?.tutorial){tutorialPC();return;}
 show('Schabi-Lernstation','LERNMATERIAL');
 if(level.schabi){const a=el('a','Schabi in neuem Tab öffnen');a.href=level.schabi;a.target='_blank';a.rel='noopener noreferrer';const frame=document.createElement('iframe');frame.src=level.schabi;frame.title='Schabi-Lernseite';body.append(frame,a);}else body.append(el('p','Die Schabi-Adresse wird später von der Lehrperson eingetragen. Die Aufgaben im Raum sind bereits spielbar.','note'));
}
function installMedia(){
 const e=engine,h=e.roomHalf,mediaCtx=ctx;
 const g=new T.Group();g.position.set(0,0,h-.6);g.rotation.y=Math.PI;e.add(g,{solid:false});
 const s=screen(g,4.8,2.7,0,2.45,.09);
 if(ctx.tutorial)instructionPanel(g,'Klicke auf die Leinwand, um den Beamer einzuschalten.',0,.83,.11,3.85,.27);
 const standby=()=>s.render((c,w,H)=>{text(c,'BEAMER',w/2,H*.34,H*.13);text(c,level.video?'▶ Lernvideo starten':'▶ Beamer testen',w/2,H*.62,H*.085,'#9be6c1');if(!level.video)text(c,'Video folgt',w/2,H*.82,H*.07,'#b3cbd2');});
 standby();let preview=false,failed=false;
 const original=s.mesh.material.map;
 function demo(){preview=!preview;s.mesh.material.map=original;s.mesh.material.needsUpdate=true;
  if(preview)s.render((c,w,H)=>{text(c,level.name,w/2,H*.28,H*.11,'#d8f2e6','center',w*.92);text(c,'Beamer eingeschaltet',w/2,H*.54,H*.10);text(c,'Lernvideo wird später ergänzt',w/2,H*.78,H*.075,'#d0e3e5');});else standby();
  if(preview&&mediaCtx.active&&mediaCtx.tutorial&&mediaCtx.current()==='video')mediaCtx.done('video');
 }
 if(level.video){
  video=document.createElement('video');video.src=level.video;video.playsInline=true;video.preload='metadata';video.volume=.7;
  video.addEventListener('playing',()=>{if(mediaCtx.active&&mediaCtx===ctx&&mediaCtx.tutorial&&mediaCtx.current()==='video')mediaCtx.done('video');});
  video.addEventListener('error',()=>{if(mediaCtx.active&&mediaCtx===ctx){failed=true;standby();}});
  videoTexture=new T.VideoTexture(video);videoTexture.colorSpace=T.SRGBColorSpace;
 }
 function power(){e.audio.unlock();if(!video||failed){demo();return;}
  if(video.paused){s.mesh.material.map=videoTexture;s.mesh.material.needsUpdate=true;video.play().catch(()=>{if(mediaCtx.active&&mediaCtx===ctx){failed=true;demo();}});}else video.pause();
 }
 function off(){video?.pause();preview=false;s.mesh.material.map=original;s.mesh.material.needsUpdate=true;standby();}
 e.register(s.mesh,{interactive:true,solid:false,hoverHint:'Beamer ein / aus',onClick:power});
 const projector=box(.48,.18,.37,material(0xe3e8e7),0,3.64,h-2.9);e.add(projector);e.register(projector,{interactive:true,solid:true,onClick:power,hoverHint:'Beamer ein / aus'});
 e.wallMedia={powerOff(){video?.pause();}};
 const p=table(e,h>=13.5?10.6:4.6,-h+1.5,0,ctx.tutorial?'PC · Recherche':'Schabi · Lernstation',2.5);
 if(ctx.tutorial)instructionPanel(p,'Suche im Mathe-Lexikon nach «'+ctx.researchTarget.title+'».',0,2.91,.01,2.52,.32);
 const pcScreen=screen(p,1.8,1.02,0,1.58,-.25,(c,w,H)=>{text(c,ctx.tutorial?'RECHERCHE':'SCHABI',w/2,H*.36,H*.24);text(c,ctx.tutorial?'Mathe-Lexikon öffnen':level.schabi?'Klicke für Lernmaterial':'Lernseite folgt',w/2,H*.75,H*.12,'#a2e5c5');});
 p.add(box(.12,.32,.15,material(0x38464d),0,1.0,-.25),box(.6,.05,.46,material(0x283c45),0,.84,-.25),box(1.05,.05,.32,material(0x3b4950),0,.84,.27));e.register(pcScreen.mesh,{interactive:true,solid:false,onClick:pc,hoverHint:ctx.tutorial?'PC-Recherche öffnen':'Schabi öffnen'});
}
function showReward(final=false){
 const finished=index+1;
 show(final?'Level '+finished+' abgeschlossen!':'Level '+finished+' gelöst!','ESCAPEROOM '+(campaign+1));
 $('closeModal').hidden=final;
 if(reward){
  const {levelNumber,room,code}=reward;
  body.append(el('h3','ZUGANGSCODE FÜR LEVEL '+levelNumber+' · '+room.name),el('strong',code,'code'),
   el('p','Notiere diesen Code, Escaperoom '+(campaign+1)+', Level '+levelNumber+' und deinen Spielernamen «'+name+'». Damit kannst du beim nächsten Mal direkt bei Level '+levelNumber+' einsteigen.'));
  const status=el('p','','note');
  body.append(btn('Code kopieren',async()=>{try{await navigator.clipboard.writeText(code);status.textContent='Code kopiert.';}catch{status.textContent='Markiere und kopiere den angezeigten Code von Hand.';}}),status);
  if(final&&room.available)body.append(btn('Weiter zu Level '+levelNumber,()=>{modal.close();start(levelNumber-1)},'primary'));
  else if(!room.available)body.append(el('p','Das nächste Level ist noch in Entwicklung. Bewahre den Zugangscode für das Update auf.','note'));
 }else body.append(el('p','Du hast diesen Escaperoom abgeschlossen.'));
 if(final)body.append(btn('Zum Hauptmenü',()=>{modal.close();leave()},'primary'));
 else body.append(btn('Zurück ins Labor · durch die Ausgangstür gehen',()=>modal.close(),'primary'),btn('Code notiert · Zum Hauptmenü',()=>{modal.close();leave()}));
}
function win(){
 won=true;reward=reward||nextUnlock(CAMPAIGNS[campaign],index+1,name);showReward(true);
}
function leave(){
 const next=playingAsAdmin?null:reward;engine?.stop();cleanup();$('game').hidden=true;$('home').hidden=false;$('rewardBtn').hidden=true;
 $('code').value='';updateLogin();
 if(next?.room.available){$('level').value=String(next.levelNumber-1);$('level').onchange();$('code').value=next.code;}
 reward=null;
}
$('rewardBtn').onclick=()=>{if(reward)showReward(false);};
$('closeModal').onclick=()=>modal.close();modal.addEventListener('cancel',e=>{if(won)e.preventDefault()});modal.addEventListener('close',()=>{if(!modal.open&&engine){engine.dialogOpen=false;engine.syncHUD();}$('closeModal').hidden=false;});
const adminMenu=installAdminMenu({
 elements:{dialog:$('adminDialog'),title:$('adminTitle'),homeButton:$('adminAccessBtn'),closeButton:$('adminClose'),passwordForm:$('adminPasswordForm'),password:$('adminPassword'),passwordError:$('adminPasswordError'),levelForm:$('adminLevelForm'),campaign:$('adminCampaign'),level:$('adminLevel'),logout:$('adminLogout')},
 campaigns:CAMPAIGNS,
 onOpen(){if(!$('game').hidden&&engine){engine.dialogOpen=true;engine.releaseMouse();engine.syncHUD();}},
 onClose(){if(engine&&!modal.open&&!$('adminDialog').open){engine.dialogOpen=false;engine.syncHUD();}},
 onStart(c,i){if(starting)return;playingAsAdmin=true;name='AdminTest';showCampaign(c);$('level').value=String(i);updateLogin();start(i);},
 onLogout(){if(playingAsAdmin&&!$('game').hidden)leave();playingAsAdmin=false;$('adminBtn').hidden=true;}
});
$('adminAccessBtn').onclick=()=>{if(!starting)adminMenu.open(campaign,+$('level').value);};
$('adminBtn').onclick=()=>{if(!starting&&playingAsAdmin&&adminMenu.authenticated)adminMenu.open(campaign,index);};
$('leaveBtn').onclick=()=>{if(playingAsAdmin){leave();return;}if(reward&&!won){showReward(false);return;}if(won||confirm('Zum Menü zurück? Nicht abgeschlossene Räume beginnen erneut.'))leave();};
$('helpBtn').onclick=()=>{show('Steuerung','WIE IM OPTIK-LABOR');body.innerHTML=ctx?.tutorial?'<p><b>W A S D / Pfeiltasten:</b> Gehen und seitwärts bewegen.</p><p><b>Maus:</b> Umschauen. ESC gibt die Maus frei; Klick ins Labor erfasst sie erneut.</p><p><b>Linksklick:</b> Objekt greifen, bedienen oder einsetzen. Rechtsklick legt freie Werkstücke ab. Gegriffene Drehachsen und Schieber werden durch erneutes Klicken arretiert.</p><p><b>Q / E · R / F · T / G:</b> Gegenstände um die drei Raumachsen drehen (Tangram 45°; SOMA 90°). Leertaste und Ctrl sind zusätzliche Drehbefehle.</p><p><b>X:</b> Gehaltenes SOMA- oder Tangramteil sofort loslassen, falls es sich verklemmt. Es bleibt an Ort und Stelle und behält seine Drehung.</p><p><b>Mausrad:</b> Entfernung gehaltener Gegenstände verändern.</p><p>Erst vollständige Teilaufgaben werden akustisch bestätigt. Im Wasserwerk greifst du einen Eimer per Linksklick, stellst ihn unter dem Hahn auf die blaue Fläche und füllst ihn; über einem blau leuchtenden Gefäss oder Ausguss giesst du per Rechtsklick aus. Ziel: 4 kg auf der Waage. Sind alle Stationen und Bauplatten gelöst, öffnet sich die Tür. Geh selbst hindurch.</p>':'<p><b>W A S D / Pfeiltasten:</b> Gehen und seitwärts bewegen.</p><p><b>Maus:</b> Umschauen. ESC gibt die Maus frei; Klick ins Labor erfasst sie erneut.</p><p><b>Linksklick:</b> Objekt greifen, bedienen oder einsetzen. Rechtsklick legt freie Werkstücke ab. Gegriffene Drehachsen und Schieber werden durch erneutes Klicken arretiert.</p><p><b>Q / E · R / F · T / G:</b> Gegenstände um die drei Raumachsen drehen (Tangram 45°; SOMA 90°). Leertaste und Ctrl sind zusätzliche Drehbefehle.</p><p><b>X:</b> Gehaltenes SOMA- oder Tangramteil sofort loslassen, falls es sich verklemmt. Es bleibt an Ort und Stelle und behält seine Drehung.</p><p><b>Mausrad:</b> Entfernung gehaltener Gegenstände verändern.</p><p>Erst vollständige Teilaufgaben werden akustisch bestätigt. Im Wasserwerk greifst du einen Messzylinder per Linksklick und trägst ihn selbst. Visiere ein Gefäss, den Wasserhahn oder den Ausguss an, bis der Rand blau leuchtet; Rechtsklick füllt, giesst um oder leert. Linksklick stellt den Zylinder ab. Zahnräder nach Montage mit Q/E um je einen Zahn vor- oder zurückdrehen; Spiegel direkt greifen und mit der Maus drehen. Sind alle Pflichtstationen gelöst, öffnet sich die Tür. SOMA und Tangram sind freiwillige Bonusaufgaben. Geh selbst hindurch.</p>';};
