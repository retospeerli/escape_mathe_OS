import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,cpSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {registerHooks} from 'node:module';
import {execFileSync} from 'node:child_process';
import {setupDom,submit,waitForStart} from './helpers/launcher-dom.js';
import {CAMPAIGNS} from '../config.js';
import {entryCode} from '../core/crypto.js';
const root=new URL('../',import.meta.url),html=readFileSync(new URL('index.html',root),'utf8');

function checkMenus($){
 assert.equal($('campaigns').children.length,3);assert.equal($('campaign').options.length,3);
 for(let c=0;c<3;c++){$('campaign').value=c;$('campaign').onchange();assert.equal($('level').options.length,c===0?13:12);assert.equal($('level').value,'-1');assert.ok($('code').disabled);assert.ok($('level').options.every(o=>!o.disabled));}
 assert.equal($('loginError').textContent,'');
}
function loginAdmin($){
 $('adminAccessBtn').onclick();assert.ok($('adminDialog').open);
 $('adminPassword').value='falsch';$('adminPasswordForm').onsubmit(submit);assert.match($('adminPasswordError').textContent,/Falsches Passwort/);
 $('adminPassword').value='tuulikki';$('adminPasswordForm').onsubmit(submit);
 assert.ok($('adminPasswordForm').hidden);assert.ok(!$('adminLevelForm').hidden);assert.equal($('adminCampaign').options.length,3);assert.equal($('adminLevel').options.length,$('adminCampaign').value==='0'?13:12);
}
test('Startmenü und Admin-Login funktionieren sogar ohne sämtliche 3D-Dateien; fehlende Datei sichtbar beim Levelstart',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'maths-launcher-'));
 const priorError=console.error;console.error=()=>{};
 try{
  mkdirSync(join(dir,'core'));for(const file of ['package.json','main.js','config.js','core/admin-access.js','core/crypto.js','core/level-progress.js'])cpSync(new URL(file,root),join(dir,file));
  const $=setupDom(html);await import(pathToFileURL(join(dir,'main.js')).href);
  checkMenus($);loginAdmin($);
  $('adminCampaign').value='2';$('adminCampaign').onchange();$('adminLevel').value='9';$('adminLevel').onchange();$('adminLevelForm').onsubmit(submit);
  await waitForStart($);
  assert.ok(!$('home').hidden&&$('game').hidden);assert.match($('loginError').textContent,/3D-Modul konnte nicht geladen werden/);assert.match($('loginError').textContent,/game-dependencies-v0109|holograms-v01010/);
  assert.equal($('campaign').options.length,3);assert.equal($('level').options.length,12);assert.ok(!$('loginSubmit').disabled);
  $('adminAccessBtn').onclick();assert.ok($('adminDialog').open&&!$('adminLevelForm').hidden);
 }finally{console.error=priorError;rmSync(dir,{recursive:true,force:true});}
});
test('Vollständiger Programmstart: echter Levelaufbau und Adminwechsel für alle 36 Räume, normale Vigenère-Anmeldung',async()=>{
 const $=setupDom(html);
 const mock=new URL('./helpers/mock-three-renderer.js',import.meta.url).href;
 const hook=registerHooks({resolve(specifier,context,next){
  const r=next(specifier,context);
  if(r.url.endsWith('/vendor/three.module.min.js'))return {url:mock,shortCircuit:true};
  return r;
 }});
 try{
  const {nearestOpenTask}=await import('../main.js?startup-test');
  const views=[{id:'a',anchor:{x:1,z:0}},{id:'b',anchor:{x:9,z:0}}];
  assert.equal(nearestOpenTask(views,new Set(),{x:8,z:0}).id,'b');assert.equal(nearestOpenTask(views,new Set(['b']),{x:8,z:0}).id,'a');assert.equal(nearestOpenTask(views,new Set(['a','b']),{x:8,z:0}),null);
  checkMenus($);
  // Falscher und echter normaler Zugangscode über das produktive Formular.
  $('campaign').value='0';$('campaign').onchange();$('player').value='Testperson';$('level').value='0';$('level').onchange();$('code').value='FALSCH';
  $('login').onsubmit(submit);assert.match($('loginError').textContent,/Code passt nicht/);assert.ok($('game').hidden);
  $('code').value=entryCode(CAMPAIGNS[0],1,'Testperson');$('login').onsubmit(submit);await waitForStart($);
  assert.ok(!$('game').hidden,$('loginError').textContent);assert.equal($('roomTitle').textContent,CAMPAIGNS[0].levels[0].name);assert.ok($('adminBtn').hidden);assert.ok(!$('tutorialTask').hidden);assert.match($('tutorialTaskTitle').textContent,/0 \/ \d+ gelöst/);
  $('leaveBtn').onclick();assert.ok(!$('home').hidden&&$('game').hidden);
  loginAdmin($);
  for(let c=0;c<3;c++)for(let n=0;n<=CAMPAIGNS[c].levels.length;n++){
   if(c||n){$('adminBtn').onclick();assert.ok($('adminDialog').open,'Admin-Wechsel '+c+'/'+n);}
   $('adminCampaign').value=c;$('adminCampaign').onchange();$('adminLevel').value=n-1;$('adminLevel').onchange();$('adminLevelForm').onsubmit(submit);await waitForStart($);
   assert.ok(!$('game').hidden,'Raum '+c+'/'+n+': '+$('loginError').textContent);
   assert.equal($('roomTitle').textContent,n===0?CAMPAIGNS[c].tutorial.name:CAMPAIGNS[c].levels[n-1].name);
   assert.ok(!$('adminBtn').hidden);assert.equal($('world').children.length,1);assert.match($('progress').textContent,/^0 \/ \d+ gelöst$/);assert.ok(!$('tutorialTask').hidden);assert.ok($('tutorialTaskText').textContent);assert.equal(document.getElementById('stationList'),null);if(n===0)assert.equal($('progress').textContent,'0 / 9 gelöst');
  }
  $('adminBtn').onclick();$('adminCampaign').value='0';$('adminCampaign').onchange();$('adminLevel').value='1a';$('adminLevel').onchange();$('adminLevelForm').onsubmit(submit);await waitForStart($);
  assert.ok(!$('game').hidden,$('loginError').textContent);assert.equal($('roomTitle').textContent,CAMPAIGNS[0].exams['1a'].name);assert.equal($('progress').textContent,'0 / 5 gelöst');assert.equal($('world').children.length,2);
  $('adminBtn').onclick();$('adminCampaign').value='0';$('adminCampaign').onchange();$('adminLevel').value='0';$('adminLevel').onchange();$('adminLevelForm').onsubmit(submit);await waitForStart($);
  assert.ok(!$('game').hidden,$('loginError').textContent);assert.equal($('roomTitle').textContent,CAMPAIGNS[0].levels[0].name);assert.equal($('world').children.length,1);
  $('leaveBtn').onclick();$('adminAccessBtn').onclick();$('adminLogout').onclick();$('adminAccessBtn').onclick();assert.ok(!$('adminPasswordForm').hidden);
 }finally{hook.deregister();}
});
test('Auslieferungsbundle entspricht den modularen Hologramm-Quellen',()=>{
 execFileSync(process.execPath,['scripts/build-holograms.mjs','--check'],{cwd:root});
});
