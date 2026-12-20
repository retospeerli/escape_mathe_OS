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
  for(let completed=0;completed<10;completed++){
   const n=nextUnlock(campaign,completed,name);
   assert.equal(n.levelNumber,completed+1);
   assert.equal(n.room,campaign.levels[completed]);
   assert.equal(n.code,token(n.room,name));
   assert.equal(entryCode(campaign,completed+1,name),n.code);
   if(completed>0)assert.notEqual(n.code,entryCode(campaign,completed,name));
   assert.equal(accessGranted(campaign,completed+1,name,n.code),!!n.room.available);
   assert.equal(accessGranted(campaign,completed+1,'AndererName',n.code),false);
  }
  assert.equal(nextUnlock(campaign,10,name),null);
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
