import test from 'node:test';
import assert from 'node:assert/strict';
import {installAdminMenu} from '../core/admin-access.js';
import {CAMPAIGNS} from '../config.js';
class FakeSelect{
 options=[];selectedIndex=-1;
 add(o){this.options.push(o);if(this.selectedIndex===-1)this.selectedIndex=0;}
 replaceChildren(){this.options=[];this.selectedIndex=-1;}
 set value(v){this.selectedIndex=this.options.findIndex(o=>o.value===String(v));}
 get value(){return this.options[this.selectedIndex]?.value??'';}
 focus(){}
}
class FakeDialog{
 open=false;listeners={};
 showModal(){this.open=true;}
 close(){this.open=false;this.listeners.close?.();}
 addEventListener(t,fn){this.listeners[t]=fn;}
}
const field=()=>({value:'',textContent:'',hidden:false,focus(){}});
const submit={preventDefault(){}};
test('Admin-Menü: Passwortmaske, falsches Passwort, alle Kampagnen und Level, Neustart, Abmeldung',()=>{
 const old=globalThis.Option;globalThis.Option=class{constructor(text,value){this.text=text;this.value=String(value);this.disabled=false;}};
 try{
  const elements=Object.fromEntries(['title','homeButton','closeButton','passwordForm','password','passwordError','levelForm','logout'].map(k=>[k,field()]));
  elements.dialog=new FakeDialog();elements.campaign=new FakeSelect();elements.level=new FakeSelect();
  const visits=[];let loggedOut=0;
  const menu=installAdminMenu({elements,campaigns:CAMPAIGNS,onStart:(c,i)=>visits.push([c,i]),onLogout:()=>loggedOut++});
  const {dialog,password,passwordForm,passwordError,levelForm,campaign,level,logout,homeButton}=elements;
  menu.open(0,-1);assert.ok(dialog.open);assert.ok(levelForm.hidden);assert.equal(homeButton.textContent,'Adminzugang');
  password.value='false';passwordForm.onsubmit(submit);assert.ok(passwordError.textContent);assert.ok(levelForm.hidden);assert.equal(menu.authenticated,false);
  password.value='tuulikki';passwordForm.onsubmit(submit);assert.ok(menu.authenticated);assert.ok(passwordForm.hidden);assert.ok(!levelForm.hidden);assert.equal(password.value,'');
  for(let c=0;c<3;c++)for(let i=-1;i<CAMPAIGNS[c].levels.length;i++){
   menu.open(c,i);assert.ok(dialog.open);assert.equal(campaign.options.length,3);assert.equal(level.options.length,c===0?13:12);assert.equal(+level.value,i);
   levelForm.onsubmit(submit);assert.deepEqual(visits.at(-1),[c,i]);assert.equal(dialog.open,false);
  }
  assert.equal(visits.length,36);
  menu.open(0,'1a');assert.equal(level.value,'1a');levelForm.onsubmit(submit);assert.deepEqual(visits.at(-1),[0,'1a']);
  menu.open(2,8);campaign.value='1';campaign.onchange();level.value='3';level.onchange();levelForm.onsubmit(submit);assert.deepEqual(visits.at(-1),[1,3]);
  menu.open(1,3);logout.onclick();assert.equal(loggedOut,1);assert.equal(menu.authenticated,false);
  menu.open(0,3);assert.ok(!passwordForm.hidden);assert.ok(levelForm.hidden);level.value='3';levelForm.onsubmit(submit);assert.equal(visits.length,38);
 }finally{globalThis.Option=old;}
});
