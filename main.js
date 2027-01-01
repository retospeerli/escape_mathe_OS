// Der Login bleibt unabhängig von der Engine, Three.js und den Hologrammen.
import {CAMPAIGNS} from './config.js?v=0.10.9';
import {clean,roomForLevel,accessGranted,nextUnlock,entryCode,indexToLevel,levelToIndex,parseLevelIndex} from './core/crypto.js';
import {createTaskProgress} from './core/level-progress.js?v=0.10.7';
import {installAdminMenu} from './core/admin-access.js?v=0.10.7';
let freshFactory,pick,FIGURES,SOMA_TARGETS,LabEngine,T,table,screen,box,material,text,V,
 buildSoma,buildTangram,buildTutorial,tutorialSteps,searchResearch,RESEARCH,
 buildSpatial,stationInfo,instructionPanel,installGeometryHolograms,GEOMETRY_LAYOUT,TUTORIAL_LAYOUT,LESSONS,lessonFor;
let dependencies=null,starting=false;
function loadGameModules(){
 if(!dependencies){
  const load=(file,promise)=>promise.catch(error=>{throw new Error(file+' · '+(error?.message||String(error)),{cause:error});});
  dependencies=Promise.all([
   load('core/game-dependencies-v0109.js',import('./core/game-dependencies-v0109.js')),
   load('levels/holograms-v01010.js',import('./levels/holograms-v01010.js'))
  ]).then(([base,holo])=>{
   ({freshFactory,pick,FIGURES,SOMA_TARGETS,LabEngine,THREE:T,table,screen,box,material,text,V,
    buildSoma,buildTangram,buildTutorial,tutorialSteps,searchResearch,RESEARCH,buildSpatial,stationInfo,instructionPanel}=base);
   ({installGeometryHolograms,GEOMETRY_LAYOUT,TUTORIAL_LAYOUT,LESSONS,lessonFor}=holo);
   if(typeof LabEngine!=='function'||typeof installGeometryHolograms!=='function'||typeof lessonFor!=='function')
    throw new Error('Unvollständige 3D-Module. Prüfe die Dateien von v0.10.10.');
  }).catch(error=>{dependencies=null;throw error;});
 }
 return dependencies;
}
const $=id=>document.getElementById(id),modal=$('modal'),body=$('modalBody');
let campaign=0,index=-1,name='',level,engine=null,ctx=null,won=false,reward=null,video=null,videoTexture=null,toastTimer,playingAsAdmin=false,bridge=null;
let mathUI=null;
const el=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt){if(mathUI&&tag==='p'&&/\d+\/\d+/.test(txt)&&document.createTextNode)mathUI(e,txt);else e.textContent=txt;}if(cls)e.className=cls;return e};
const btn=(txt,fn,cls)=>{const b=el('button',txt,cls);b.onclick=fn;return b};
const activeEngine=()=>bridge||engine;
function updateLogin(){
 const tutorial=$('level').value==='-1';
 $('code').disabled=tutorial;
 $('code').placeholder=tutorial?'Tutorial ohne Code':'Code für Level '+indexToLevel(parseLevelIndex($('level').value));
 $('loginError').textContent='';
}
function showCampaign(i){
 campaign=i;$('campaign').value=i;$('campaigns').querySelectorAll('button').forEach((b,k)=>b.classList.toggle('active',k===i));
 $('level').replaceChildren(new Option('0 · Gameplay-Tutorial',-1));
 CAMPAIGNS[i].levels.forEach((r,j)=>{const o=new Option((j+1)+' · '+r.name,j);o.disabled=!r.available;$('level').add(o);if(j===0&&CAMPAIGNS[i].exams?.['1a'])$('level').add(new Option('1a · '+CAMPAIGNS[i].exams['1a'].name,'1a'));});
 $('level').value='-1';$('code').value='';updateLogin();
}
CAMPAIGNS.forEach((c,i)=>{const b=btn('',()=>showCampaign(i),'campaign');b.append(el('span','ESCAPEROOM '+(i+1),'num'),el('h2',c.name),el('p',c.age),el('p',c.focus),el('span','Tutorial + '+c.levels.filter(r=>r.available).length+' / '+c.levels.length+' Mathelevels'+(c.exams?' + Prüfungsraum':''),'avail'));$('campaigns').append(b);$('campaign').add(new Option((i+1)+' · '+c.name,i))});
$('campaign').onchange=()=>showCampaign(+$('campaign').value);$('level').onchange=updateLogin;$('player').oninput=updateLogin;showCampaign(0);
$('login').onsubmit=e=>{e.preventDefault();if(starting)return;name=$('player').value.trim();const i=parseLevelIndex($('level').value),selected=roomForLevel(CAMPAIGNS[campaign],indexToLevel(i));if(clean(name).length<6){$('loginError').textContent='Wähle einen Spielernamen mit mindestens sechs Buchstaben.';return;}if(!selected?.available){$('loginError').textContent='Dieses Level ist noch in Entwicklung.';return;}if(!accessGranted(CAMPAIGNS[campaign],indexToLevel(i),name,$('code').value)){$('loginError').textContent='Der Code passt nicht zu diesem Level und deinem Namen.';return;}playingAsAdmin=false;adminMenu.signOut();start(i);};
function toast(msg){$('toast').textContent=msg;$('toast').hidden=!msg;clearTimeout(toastTimer);if(msg)toastTimer=setTimeout(()=>$('toast').hidden=true,3500);}
function cleanup(){if(bridge){bridge.dispose();bridge=null;document.body.classList.remove('bridge-mode');$('world').replaceChildren();}lastHint='';hudAt=-Infinity;$('gameMenu').hidden=true;$('tutorialTask').hidden=true;if(ctx){ctx.active=false;ctx.timers.forEach(clearTimeout);ctx=null;}if(video){video.pause();video.removeAttribute('src');video.load();video=null;}videoTexture?.dispose();videoTexture=null;engine?.clearLevel();document.body.classList.remove('cleanroom-mode','schoolroom-mode');}
// Keine leeren Auswahllisten bei einem fehlenden 3D-Modul. Bei Fehlern
// bleibt die Anmeldung bedienbar, die eigentliche Ursache wird angezeigt.
async function start(i){
 if(starting)return false;
 if(!roomForLevel(CAMPAIGNS[campaign],indexToLevel(i))?.available)return false;
 const request={campaign,index:i,name,playingAsAdmin,code:$("code").value};
 starting=true;
 $('loginError').textContent='3D-Labor wird geladen …';
 $('login').setAttribute('aria-busy','true');
 if($('loginSubmit'))$('loginSubmit').disabled=true;
 try{
  if(i!=='1a')await loadGameModules();
  // Ein während des Ladens geänderter Dropdown darf das angeforderte
  // Level nicht mit der falschen Kampagne oder dem falschen Namen starten.
  campaign=request.campaign;name=request.name;playingAsAdmin=request.playingAsAdmin;
  showCampaign(campaign);$('level').value=String(request.index);updateLogin();$('code').value=request.code;
  if(request.index==='1a')await startBridge();else await startRoom(request.index);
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
const moduleScope=room=>room.module;
async function startRoom(i){
 if(modal.open)modal.close();cleanup();index=i;level=roomForLevel(CAMPAIGNS[campaign],indexToLevel(i));won=false;reward=null;$('adminBtn').hidden=!playingAsAdmin;$('rewardBtn').hidden=true;$('home').hidden=true;$('game').hidden=false;
 $('roomMeta').textContent='ESCAPEROOM '+(campaign+1)+' · '+(i===-1?'LEVEL 0 · TUTORIAL':'LEVEL '+(i+1)+' / '+CAMPAIGNS[campaign].levels.length);$('roomTitle').textContent=level.name;
 try{
  const [{installFractionCanvasAdapter,appendMathText},{applySchoolroom,skinWorkbench},{preloadWindowPanorama}]=await Promise.all([import('./core/fraction-typography.js'),import('./core/cleanroom-visuals.js'),import('./core/schoolroom-materials.js')]);
  await preloadWindowPanorama();
  installFractionCanvasAdapter();mathUI=appendMathText;
  if(!engine)engine=new LabEngine($('world'),{onWin:win,onTask:(step,msg)=>toast(msg)});
  engine.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.25));
  if(engine.canvas.parentNode!==$('world'))$('world').replaceChildren(engine.canvas);
  let visualFrame=0;engine.renderer.setAnimationLoop(now=>{if(visualFrame++%5===0)engine.renderer.shadowMap.needsUpdate=true;engine.frame(now);refreshGameHUD(now);});
  if(engine.captureHint)engine.captureHint.textContent='Ins Labor klicken, um die Maussteuerung zu aktivieren.';
  engine.resetRoom();engine.setRoomHalf(level.roomHalf||8.5);engine.setLevelNumber(i+1);engine.setMainTableVisible(false);
  const fresh=freshFactory(campaign+':'+(level.legacyIndex??(i===-1?-1:moduleScope(level)))),tutorial=i===-1,module=level.module,
    puzzles=tutorial?[]:['tangram','soma'].map(id=>{const figure=fresh(id+'-figure',()=>pick(id==='soma'?['stairs','chair','bathtub','diamond']:['wing','step','cat','bird']));return {id,figure,name:(id==='soma'?'SOMA · ':'Tangram · ')+(id==='soma'?SOMA_TARGETS:FIGURES)[figure].name};}),
    lessonKind=lessonFor(CAMPAIGNS[campaign].difficulty,i+1),
    stations=tutorial?tutorialSteps:[...stationInfo(module),...(lessonKind?[LESSONS[lessonKind]]:[]),...puzzles],
    names=stations.map(s=>s.name),
    ids=stations.map(s=>s.id);
  ctx={engine,fresh,difficulty:CAMPAIGNS[campaign].difficulty,researchTarget:tutorial?fresh('pc-search',()=>pick(RESEARCH)):null,feedback:toast,active:true,timers:new Set(),updates:[],names,ids,isTutorial:tutorial,tutorial:false,somaCount:2,tangramCount:0,
   tutorialLayout:tutorial?TUTORIAL_LAYOUT:null,
   // Das Legacy-Flag tutorial aktivierte in den unveränderten Rätselmodulen
   // die alte Reihenfolge. isTutorial steuert nur Tutorial-Medien und HUD.
   ...createTaskProgress(ids,{
    onDone(id){engine.audio.play('taskComplete');update();toast('✓ '+names[ids.indexOf(id)]+' gelöst');},
    onComplete(){reward=nextUnlock(CAMPAIGNS[campaign],indexToLevel(index),name);if(reward){$('rewardBtn').textContent='Code für Level '+reward.levelNumber+' sichern';$('rewardBtn').hidden=false;}engine.completeLevel();}
   }),
   somaProgress(n){if(this.somaCount!==n){this.somaCount=n;update();}},
   tangramProgress(n){if(this.tangramCount!==n){this.tangramCount=n;update();}}
  };
  const tutorialBuilt=tutorial?buildTutorial(ctx):null,spatialBuilt=tutorial?null:buildSpatial(ctx,module);
  if(!tutorial){
   // Beide Original-Bauplatten sind Pflichtaufgaben; keine Reihenfolge.
   for(const p of puzzles){
    const kind=p.id,center=GEOMETRY_LAYOUT[kind];
    if(kind==='soma')buildSoma(ctx,{center,compact:true,figure:p.figure});else buildTangram(ctx,{figure:p.figure,center});
    const sign=new T.Group();sign.position.set(center[0],2.58,-engine.roomHalf+.13);engine.add(sign,{solid:false});
    instructionPanel(sign,(kind==='soma'?'SOMA: Baue die Figur mit allen sieben Teilen.':'Tangram: Fülle den Umriss mit allen sieben Teilen.'),0,0,0,2.8,.30);

   }
  }
  if(!tutorial){engine.camera.position.set(0,1.7,4.35);engine.yaw=0;engine.pitch=-.12;engine.applyView();}
  const media=installMedia();skinWorkbench(media.pc,2.5);document.body.classList.add('schoolroom-mode');if(tutorial){document.body.classList.add('cleanroom-mode');}ctx.holograms=installGeometryHolograms(ctx,{module,tutorialBodies:tutorialBuilt?.bodies,tutorialShapes:tutorialBuilt?.shapes,lessonKind});engine.setUpdate(dt=>ctx?.updates.forEach(fn=>fn(dt)));engine.resize();applySchoolroom(engine,media,level.name);ctx.taskViews=stationTaskViews(ctx,stations,tutorialBuilt,spatialBuilt,media,lessonKind);update();
  if(engine.renderer.compileAsync){const loading=$('bridgeLoading');loading.hidden=false;$('bridgeLoadingText').textContent='Labor wird vorbereitet …';$('bridgeLoadProgress').value=70;try{await engine.renderer.compileAsync(engine.scene,engine.camera);$('bridgeLoadProgress').value=100;}finally{loading.hidden=true;}}
  engine.start();
 }catch(err){
  console.error(err);
  try{engine?.stop();cleanup();if(!engine)$('world').replaceChildren();}catch(cleanupError){console.error(cleanupError);}
  $('game').hidden=true;$('home').hidden=false;$('loginError').textContent='3D konnte nicht gestartet werden. '+(err?.message||String(err));
 }
}
// Separate examination scene. The established LabEngine and every existing
// station remain untouched. Only this route uses a dedicated controller.
async function startBridge(){
 if(modal.open)modal.close();engine?.stop();cleanup();if(engine)engine.renderer.setAnimationLoop(null);
 index='1a';level=roomForLevel(CAMPAIGNS[campaign],'1a');won=false;reward=null;
 $('adminBtn').hidden=!playingAsAdmin;$('rewardBtn').hidden=true;$('home').hidden=true;$('game').hidden=false;
 $('roomMeta').textContent='ESCAPEROOM 1 · LEVEL 1a · PRÜFUNGSRAUM';$('roomTitle').textContent=level.name;
 $('world').replaceChildren();document.body.classList.add('bridge-mode');$('rotationHint').hidden=true;
 const loading=$('bridgeLoading'),bar=$('bridgeLoadProgress');loading.hidden=false;bar.value=10;$('bridgeLoadingText').textContent='Forschungshalle wird vorbereitet …';
 try{
  const [{BridgeMission},{EXAM_NAMES},{installFractionCanvasAdapter}]=await Promise.all([import('./levels/bridge-exam.js?v=0.10.9'),import('./levels/bridge-exam-state.js?v=0.10.2'),import('./core/fraction-typography.js')]);
  installFractionCanvasAdapter();bar.value=30;
  ctx={active:true,timers:new Set(),completed:new Set(),ids:EXAM_NAMES.map((_,i)=>i),names:EXAM_NAMES,isTutorial:false,isExam:true};
  bridge=new BridgeMission($('world'),{
   onFeedback:toast,onDone(i){ctx.completed.add(i);update();},
   onComplete(){reward=nextUnlock(CAMPAIGNS[campaign],'1a',name);if(reward){$('rewardBtn').textContent='Code für Level '+reward.levelNumber+' sichern';$('rewardBtn').hidden=false;}},
   onWin:win
  });
  update();await bridge.preload(n=>bar.value=n);loading.hidden=true;bridge.start();bridge.renderer.setAnimationLoop(now=>{bridge?.frame(now);refreshGameHUD(now);});
 }catch(error){cleanup();document.body.classList.remove('bridge-mode');$('world').replaceChildren();throw error;}
 finally{loading.hidden=true;}
}
// HUD only: task completion, access codes and all station handlers remain
// independent of the selected hint. Locations follow the actual station roots.
function stationTaskViews(c,stations,tutorial,spatial,media,lessonKind){
 const anchors={video:media.screen.mesh.parent.position,pc:media.pc.position};
 if(tutorial)Object.assign(anchors,{numbers:tutorial.numbers.g.position,bodies:tutorial.bodies.g.position,shapes:tutorial.shapes.g.position,balance:tutorial.mental.g.position,water:tutorial.liquid.g.position});
 const point=pair=>({x:pair[0],z:pair[1]});
 anchors.soma=point(GEOMETRY_LAYOUT.soma);anchors.tangram=point(GEOMETRY_LAYOUT.tangram);
 if(lessonKind)anchors[LESSONS[lessonKind].id]=c.holograms.board.root.position;
 const tasks=new Map((spatial||[]).map(s=>[s.id,s.a]));
 const descriptions={
  pc:()=> 'Öffne das Mathe-Lexikon und recherchiere «'+c.researchTarget.title+'».',
  soma:()=>c.isTutorial?'Baue den Würfel mit allen sieben Teilen.':'Baue die vorgegebene Figur mit allen sieben SOMA-Teilen.',
  tangram:()=>c.isTutorial?'Fülle das Quadrat mit allen sieben Teilen.':'Fülle den vorgegebenen Umriss mit allen sieben Teilen.',
  'holo-fibonacci':()=> 'Ergänze die Zahlenfolge an der Glastafel. Untersuche danach die Spiralen.',
  'holo-odd':()=> 'Addiere die ersten neun ungeraden Zahlen an der Glastafel.'
 };
 return stations.map(s=>({id:s.id,name:s.name,anchor:tasks.get(s.id)?.g.position||anchors[s.id],instruction:()=>tasks.get(s.id)?.instruction||descriptions[s.id]?.()||s.instruction||'Löse die Aufgabe direkt an der Station.'}));
}
export function nearestOpenTask(views,completed,position){
 let nearest=null,best=Infinity;
 for(const task of views||[]){if(completed.has(task.id)||!task.anchor)continue;const dx=task.anchor.x-position.x,dz=task.anchor.z-position.z,d=dx*dx+dz*dz;if(d<best){nearest=task;best=d;}}
 return nearest;
}
let hudAt=-Infinity,lastHint='';
function updateTask(){
 const block=$('tutorialTask'),current=activeEngine();
 if(!ctx||!current){block.hidden=true;return;}
 const done=ctx.completed.size===ctx.ids.length;
 // In an examination, the existing apparatus HUD supplies the complete
 // fractions and inputs. Never display a second task card over it.
 if(current.dialogOpen||ctx.isExam&&!done&&!bridge?.hud.root.hidden){block.hidden=true;return;}
 const task=ctx.isExam?null:nearestOpenTask(ctx.taskViews,ctx.completed,current.camera.position);
 const count=ctx.completed.size+' / '+ctx.ids.length+' gelöst';
 const title=done?'Alle Aufgaben gelöst':(task?.name|| (ctx.isExam?ctx.names[bridge?.state.stage]:'Aufgabenstation'))+' · '+count;
 const instruction=done?'Gehe durch die offene Ausgangstür.':task?.instruction()||(ctx.isExam?'Gehe zur nächsten Prüfungsapparatur.':'Gehe zu einer Aufgabenstation.');
 const key=title+'\n'+instruction;
 if(key!==lastHint){$('tutorialTaskTitle').textContent=title;const p=$('tutorialTaskText');if(mathUI&&document.createTextNode&&/\d+\/\d+/.test(instruction)){p.replaceChildren();mathUI(p,instruction);}else p.textContent=instruction;lastHint=key;}
 block.hidden=false;
}
function refreshGameHUD(now=performance.now(),force=false){
 if(!force&&now-hudAt<120)return;hudAt=now;
 const current=activeEngine();if(!current||!ctx||$('game').hidden)return;
 $('gameMenu').hidden=!!(current.locked||current.dialogOpen||current.inputOpen||won);
 updateTask();
}
function update(){
 $('progress').textContent=ctx.completed.size+' / '+ctx.ids.length+' gelöst';
 refreshGameHUD(performance.now(),true);
}
function show(title,kicker){const current=activeEngine();current.dialogOpen=true;current.releaseMouse();current.syncHUD();$('modalTitle').textContent=title;$('modalKicker').textContent=kicker;body.replaceChildren();if(!modal.open)modal.showModal();}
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
 if(ctx?.isTutorial){tutorialPC();return;}
 show('Schabi-Lernstation','LERNMATERIAL');
 if(level.schabi){const a=el('a','Schabi in neuem Tab öffnen');a.href=level.schabi;a.target='_blank';a.rel='noopener noreferrer';const frame=document.createElement('iframe');frame.src=level.schabi;frame.title='Schabi-Lernseite';body.append(frame,a);}else body.append(el('p','Die Schabi-Adresse wird später von der Lehrperson eingetragen. Die Aufgaben im Raum sind bereits spielbar.','note'));
}
function installMedia(){
 const e=engine,h=e.roomHalf,mediaCtx=ctx;
 const g=new T.Group();g.position.set(0,0,h-.11);g.rotation.y=Math.PI;e.add(g,{solid:false});
 const s=screen(g,4.8,2.7,0,2.45,.09);
 if(ctx.isTutorial)instructionPanel(g,'Klicke auf die Leinwand, um den Beamer einzuschalten.',0,.83,.11,3.85,.27);
 const standby=()=>s.render((c,w,H)=>{c.fillStyle='#f8f5e9';c.fillRect(0,0,w,H);text(c,'BEAMER',w/2,H*.34,H*.13,'#333c39');text(c,level.video?'▶ Lernvideo starten':'▶ Beamer testen',w/2,H*.62,H*.085,'#365e4e');if(!level.video)text(c,'Video folgt',w/2,H*.82,H*.07,'#66716a');});
 s.frame.material=new T.MeshStandardMaterial({color:0xa9a9a3,metalness:.65,roughness:.36});
 standby();let preview=false,failed=false;
 const original=s.mesh.material.map;
 function demo(){preview=!preview;s.mesh.material.map=original;s.mesh.material.needsUpdate=true;
  if(preview)s.render((c,w,H)=>{c.fillStyle='#f8f5e9';c.fillRect(0,0,w,H);text(c,level.name,w/2,H*.28,H*.11,'#333c39','center',w*.92);text(c,'Beamer eingeschaltet',w/2,H*.54,H*.10,'#365e4e');text(c,'Lernvideo wird später ergänzt',w/2,H*.78,H*.075,'#66716a');});else standby();
  if(preview&&mediaCtx.active&&mediaCtx.isTutorial&&!mediaCtx.completed.has('video'))mediaCtx.done('video');
 }
 if(level.video){
  video=document.createElement('video');video.src=level.video;video.playsInline=true;video.preload='metadata';video.volume=.7;
  video.addEventListener('playing',()=>{if(mediaCtx.active&&mediaCtx===ctx&&mediaCtx.isTutorial&&!mediaCtx.completed.has('video'))mediaCtx.done('video');});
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
 const p=table(e,h>=13.5?10.6:4.6,-h+1.0,0,ctx.isTutorial?'PC · Recherche':'Schabi · Lernstation',2.5);
 if(ctx.isTutorial)instructionPanel(p,'Suche im Mathe-Lexikon nach «'+ctx.researchTarget.title+'».',0,2.91,.01,2.52,.32);
 const pcScreen=screen(p,1.8,1.02,0,1.58,-.25,(c,w,H)=>{text(c,ctx.isTutorial?'RECHERCHE':'SCHABI',w/2,H*.36,H*.24);text(c,ctx.isTutorial?'Mathe-Lexikon öffnen':level.schabi?'Klicke für Lernmaterial':'Lernseite folgt',w/2,H*.75,H*.12,'#a2e5c5');});
 p.add(box(.12,.32,.15,material(0x38464d),0,1.0,-.25),box(.6,.05,.46,material(0x283c45),0,.84,-.25),box(1.05,.05,.32,material(0x3b4950),0,.84,.27));e.register(pcScreen.mesh,{interactive:true,solid:false,onClick:pc,hoverHint:ctx.isTutorial?'PC-Recherche öffnen':'Schabi öffnen'});return {pc:p,screen:s,projector};
}
function showReward(final=false){
 const finished=indexToLevel(index);
 show(final?'Level '+finished+' abgeschlossen!':'Level '+finished+' gelöst!','ESCAPEROOM '+(campaign+1));
 $('closeModal').hidden=final;
 if(reward){
  const {levelNumber,room,code}=reward;
  body.append(el('h3','ZUGANGSCODE FÜR LEVEL '+levelNumber+' · '+room.name),el('strong',code,'code'),
   el('p','Notiere diesen Code, Escaperoom '+(campaign+1)+', Level '+levelNumber+' und deinen Spielernamen «'+name+'». Damit kannst du beim nächsten Mal direkt bei Level '+levelNumber+' einsteigen.'));
  const status=el('p','','note');
  body.append(btn('Code kopieren',async()=>{try{await navigator.clipboard.writeText(code);status.textContent='Code kopiert.';}catch{status.textContent='Markiere und kopiere den angezeigten Code von Hand.';}}),status);
  if(final&&room.available)body.append(btn('Weiter zu Level '+levelNumber,()=>{modal.close();start(levelToIndex(levelNumber))},'primary'));
  else if(!room.available)body.append(el('p','Das nächste Level ist noch in Entwicklung. Bewahre den Zugangscode für das Update auf.','note'));
 }else body.append(el('p','Du hast diesen Escaperoom abgeschlossen.'));
 // Voluntary additional examination route: keep the original Level-2 code and
 // all numerical level transitions as before, and issue the separate exam code.
 if(index===0&&CAMPAIGNS[campaign].exams?.['1a']){
  const code=entryCode(CAMPAIGNS[campaign],'1a',name);
  body.append(el('h3','ZUSÄTZLICHE PRÜFUNG · LEVEL 1a'),el('strong',code,'code'),el('p','Mit diesem Code kannst du den Prüfungsraum jederzeit starten.'));
  if(final)body.append(btn('Prüfungsraum 1a betreten',()=>{modal.close();start('1a')},'primary'));
 }
 if(final)body.append(btn('Zum Hauptmenü',()=>{modal.close();leave()},'primary'));
 else body.append(btn('Zurück ins Labor · durch die Ausgangstür gehen',()=>modal.close(),'primary'),btn('Code notiert · Zum Hauptmenü',()=>{modal.close();leave()}));
}
function win(){
 won=true;reward=reward||nextUnlock(CAMPAIGNS[campaign],indexToLevel(index),name);showReward(true);
}
function leave(){
 const next=playingAsAdmin?null:reward;engine?.stop();cleanup();$('game').hidden=true;$('home').hidden=false;$('rewardBtn').hidden=true;
 $('code').value='';updateLogin();
 if(next?.room.available){$('level').value=String(levelToIndex(next.levelNumber));$('level').onchange();$('code').value=next.code;}
 reward=null;
}
$('resumeBtn').onclick=()=>activeEngine()?.captureMouse();
$('rewardBtn').onclick=()=>{if(reward)showReward(false);};
$('closeModal').onclick=()=>modal.close();modal.addEventListener('cancel',e=>{if(won)e.preventDefault()});modal.addEventListener('close',()=>{if(!modal.open&&activeEngine()){activeEngine().dialogOpen=false;activeEngine().syncHUD();}$('closeModal').hidden=false;});
const adminMenu=installAdminMenu({
 elements:{dialog:$('adminDialog'),title:$('adminTitle'),homeButton:$('adminAccessBtn'),closeButton:$('adminClose'),passwordForm:$('adminPasswordForm'),password:$('adminPassword'),passwordError:$('adminPasswordError'),levelForm:$('adminLevelForm'),campaign:$('adminCampaign'),level:$('adminLevel'),logout:$('adminLogout')},
 campaigns:CAMPAIGNS,
 onOpen(){if(!$('game').hidden&&activeEngine()){const current=activeEngine();current.dialogOpen=true;current.releaseMouse();current.syncHUD();}},
 onClose(){if(activeEngine()&&!modal.open&&!$('adminDialog').open){activeEngine().dialogOpen=false;activeEngine().syncHUD();}},
 onStart(c,i){if(starting)return;playingAsAdmin=true;name='AdminTest';showCampaign(c);$('level').value=String(i);updateLogin();start(i);},
 onLogout(){if(playingAsAdmin&&!$('game').hidden)leave();playingAsAdmin=false;$('adminBtn').hidden=true;}
});
$('adminAccessBtn').onclick=()=>{if(!starting)adminMenu.open(campaign,parseLevelIndex($('level').value));};
$('adminBtn').onclick=()=>{if(!starting&&playingAsAdmin&&adminMenu.authenticated)adminMenu.open(campaign,index);};
$('leaveBtn').onclick=()=>{if(playingAsAdmin){leave();return;}if(reward&&!won){showReward(false);return;}if(won||confirm('Zum Menü zurück? Nicht abgeschlossene Räume beginnen erneut.'))leave();};
document.addEventListener('pointerlockchange',()=>refreshGameHUD(performance.now(),true));
$('helpBtn').onclick=()=>{if(bridge){show('Steuerung · Forschungshalle','PRÜFUNGSRAUM');body.append(el('p','W A S D oder Pfeiltasten: gehen. Maus: umschauen. ESC: Maus freigeben. Linksklick: Ventile und Apparaturen bedienen. Im Hologramm-HUD: Zahlen per Mausklick oder 0–9 eingeben; bei Brüchen Zähler/Nenner mit Tab oder Klick wählen; Backspace löscht, Enter bestätigt. ESC schliesst die Eingabe. Löse die fünf Apparaturen der Reihe nach und gehe durch das geöffnete runde Schott.'));return;}show('Steuerung','WIE IM OPTIK-LABOR');body.innerHTML=ctx?.isTutorial?'<p><b>W A S D / Pfeiltasten:</b> Gehen und seitwärts bewegen.</p><p><b>Maus:</b> Umschauen. ESC gibt die Maus frei; Klick ins Labor erfasst sie erneut.</p><p><b>Linksklick:</b> Objekt greifen, bedienen oder einsetzen. Rechtsklick legt freie Werkstücke ab. Gegriffene Drehachsen und Schieber werden durch erneutes Klicken arretiert.</p><p><b>Q / E · R / F · T / G:</b> Gegenstände um die drei Raumachsen drehen (Tangram 45°; SOMA 90°). Leertaste und Ctrl sind zusätzliche Drehbefehle.</p><p><b>X:</b> Gehaltenes SOMA- oder Tangramteil sofort loslassen, falls es sich verklemmt. Es bleibt an Ort und Stelle und behält seine Drehung.</p><p><b>Mausrad:</b> Entfernung gehaltener Gegenstände verändern.</p><p>Erst vollständige Teilaufgaben werden akustisch bestätigt. Im Wasserwerk greifst du einen Eimer per Linksklick, stellst ihn unter dem Hahn auf die blaue Fläche und füllst ihn; über einem blau leuchtenden Gefäss oder Ausguss giesst du per Rechtsklick aus. Ziel: 4 kg auf der Waage. Die Reihenfolge ist frei. Sind alle Stationen und Bauplatten gelöst, öffnet sich die Tür. Geh selbst hindurch.</p>':'<p><b>W A S D / Pfeiltasten:</b> Gehen und seitwärts bewegen.</p><p><b>Maus:</b> Umschauen. ESC gibt die Maus frei; Klick ins Labor erfasst sie erneut.</p><p><b>Linksklick:</b> Objekt greifen, bedienen oder einsetzen. Rechtsklick legt freie Werkstücke ab. Gegriffene Drehachsen und Schieber werden durch erneutes Klicken arretiert.</p><p><b>Q / E · R / F · T / G:</b> Gegenstände um die drei Raumachsen drehen (Tangram 45°; SOMA 90°). Leertaste und Ctrl sind zusätzliche Drehbefehle.</p><p><b>X:</b> Gehaltenes SOMA- oder Tangramteil sofort loslassen, falls es sich verklemmt. Es bleibt an Ort und Stelle und behält seine Drehung.</p><p><b>Mausrad:</b> Entfernung gehaltener Gegenstände verändern.</p><p>Erst vollständige Teilaufgaben werden akustisch bestätigt. Im Wasserwerk greifst du einen Messzylinder per Linksklick und trägst ihn selbst. Visiere ein Gefäss, den Wasserhahn oder den Ausguss an, bis der Rand blau leuchtet; Rechtsklick füllt, giesst um oder leert. Linksklick stellt den Zylinder ab. Zahnräder nach Montage mit Q/E um je einen Zahn vor- oder zurückdrehen; Spiegel direkt greifen und mit der Maus drehen. Löse alle Stationen, SOMA und Tangram in beliebiger Reihenfolge. Erst dann öffnet sich die Tür. Geh selbst hindurch.</p>';};
