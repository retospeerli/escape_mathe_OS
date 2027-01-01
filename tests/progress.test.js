import test from 'node:test';
import assert from 'node:assert/strict';
import {CAMPAIGNS} from '../config.js';
import {entryCode,accessGranted,nextUnlock,roomForLevel,token} from '../core/crypto.js';
test('Alle drei Kampagnen: jedes bestandene Level schaltet exakt die nachfolgende Levelnummer frei',()=>{
 const name='Mathetest';
 for(const campaign of CAMPAIGNS){
  assert.equal(roomForLevel(campaign,0),campaign.tutorial);
  assert.equal(entryCode(campaign,0,name),null);
  assert.ok(accessGranted(campaign,0,name,''));
  for(let completed=0;completed<campaign.levels.length;completed++){
   const n=nextUnlock(campaign,completed,name);
   assert.equal(n.levelNumber,completed+1);
   assert.equal(n.room,campaign.levels[completed]);
   assert.equal(n.code,token(n.room,name));
   assert.equal(entryCode(campaign,completed+1,name),n.code);
   if(completed>0)assert.notEqual(n.code,entryCode(campaign,completed,name));
   assert.equal(accessGranted(campaign,completed+1,name,n.code),!!n.room.available);
   assert.equal(accessGranted(campaign,completed+1,'AndererName',n.code),false);
  }
  assert.equal(nextUnlock(campaign,campaign.levels.length,name),null);
 }
});
test('Fortschritt mit Username und Code sichern: Wiedereinstieg in Level 1 und Level 2',()=>{
 const c=CAMPAIGNS[0],name='Mathetest',one=nextUnlock(c,0,name),two=nextUnlock(c,1,name);
 assert.ok(accessGranted(c,1,name,one.code.toLowerCase()));
 assert.ok(accessGranted(c,2,name,' '+two.code+' '));
 assert.equal(accessGranted(c,2,name,one.code),false);
 assert.equal(accessGranted(c,1,name,two.code),false);
 assert.equal(accessGranted(c,1,name,'FALSCH'),false);
 assert.equal(two.code,'BRBTDTLDXZ');
});

import {createAdminSession} from '../core/admin-access.js';
test('Separater Adminzugang: ausschliesslich Passwort, alle 36 Räume, ohne Spielername',()=>{
 const a=createAdminSession();
 for(const c of CAMPAIGNS)for(let n=0;n<=c.levels.length;n++)assert.equal(a.canEnter(c,n),false);
 assert.equal(a.login('falsch'),false);
 assert.equal(a.login('TUULIKKI'),false);
 assert.ok(a.login('tuulikki'));
 for(const c of CAMPAIGNS)for(let n=0;n<=c.levels.length;n++){
  assert.ok(a.canEnter(c,n));
  assert.equal(accessGranted(c,n,'tuulikki',''),n===0);
  assert.equal(accessGranted(c,n,'Mathetest','tuulikki'),n===0);
 }
 assert.equal(a.canEnter(CAMPAIGNS[0],12),false);
 assert.equal(a.canEnter(CAMPAIGNS[0],-1),false);
 a.logout();assert.equal(a.canEnter(CAMPAIGNS[0],4),false);
});

test('Level 3 ergänzt alle Kampagnen, alte Räume und persönliche Codes bleiben zugeordnet',()=>{
 const words=[
 ['BRUCHLABOR','PRIMZAHLEN','ZAHLENRAUM','MASSEINHEIT','WINKELRAUM','FLAECHEN','VERHAELTNIS','MUSTERWEG','DATENLABOR','BASISMISSION'],
 ['RATIONALE','POTENZWEG','TERMEN','GLEICHUNGEN','PROZENTWEG','GEOMETRIE','FUNKTIONEN','KOERPERBAU','BEWEGUNG','SEKMISSION'],
 ['GYMZAHLEN','GYMTERME','GYMGLEICH','GYMPROZENT','GYMWINKEL','GYMRAUM','GYMFUNK','GYMDATEN','GYMTRANSFER','GYMFINALE']
 ];
 for(const c of CAMPAIGNS){
  assert.equal(c.levels[2].module,'sequences');assert.equal(c.levels[3].module,'algebra');
  for(let i=0;i<10;i++){
   const n=i<2?i+1:i+2,old={word:words[c.difficulty][i]},cur=roomForLevel(c,n);
   assert.equal(cur.legacyIndex,i);assert.equal(cur.word,old.word);
   assert.ok(accessGranted(c,n,'Mathetest',token(old,'Mathetest')));
  }
 }
});
