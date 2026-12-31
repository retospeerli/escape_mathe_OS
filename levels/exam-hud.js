import {EXAM_NAMES,TANKS,COOLANT} from './bridge-exam-state.js?v=0.10.2';
import {mathParts,frac,row} from '../core/fraction-typography.js';
export const EXPR=frac(row(frac(3,4),' − ',frac(1,2),' · (',frac(2,3),' + ',frac(1,6),')'),frac(5,12));
const el=(tag,cls='',text='')=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text)x.textContent=text;return x;};
function formula(value){
 if(value?.type==='fraction'){const f=el('span','exam-fraction');f.append(formula(value.n),formula(value.d));return f;}
 if(value?.type==='row'){const r=el('span','exam-formula');for(const p of value.parts)r.append(formula(p));return r;}
 const span=el('span');span.textContent=String(value);return span;
}
function textMath(value){return formula(row(...mathParts(value)));}
function button(label,fn,cls=''){const b=el('button','exam-key '+cls,label);b.type='button';b.onclick=fn;return b;}
export class ExamHUD{
 constructor(parent,mission){
  this.mission=mission;this.root=el('aside','exam-overlay');this.root.hidden=true;this.root.setAttribute('aria-label','Prüfungsapparatur');
  this.heading=el('h2','exam-title');this.kicker=el('div','exam-kicker');this.content=el('div','exam-task');this.status=el('div','exam-hud-status');this.status.setAttribute('role','status');
  this.close=button('×',()=>mission.closeInput(),'exam-close');this.close.setAttribute('aria-label','Hologramm schliessen');
  this.root.append(this.kicker,this.heading,this.close,this.content,this.status);parent.appendChild(this.root);this.index=-1;this.interactive=false;
 }
 hide(){if(!this.root.hidden)this.root.hidden=true;this.index=-1;this.interactive=false;}
 show(i,interactive=false){
  this.root.hidden=false;
  if(this.index===i&&this.interactive===interactive)return;
  this.index=i;this.interactive=interactive;this.root.className='exam-overlay'+(interactive?' exam-input-open':'');this.kicker.textContent='FORSCHUNGSHALLE   ·   '+String(i+1).padStart(2,'0')+' / 05';
  this.heading.textContent=EXAM_NAMES[i];this.content.replaceChildren();this.close.hidden=!interactive;this.status.textContent='';
  const p=(v)=>{const n=el('p');n.append(textMath(v));this.content.append(n);};this.readout=null;this.fieldButtons=null;
  if(i===0){p('Soll-Druck der Hauptschleuse: exakt 5/6 bar. Öffne genau ZWEI Ventile zur Einspeisung.');const values=el('div','exam-readings');TANKS.forEach(([n,d],k)=>{const v=el('div','exam-reading');v.append(el('small','','Tank '+(k+1)),formula(frac(n,d)));values.append(v);});this.content.append(values);p('Ventile direkt an der Apparatur anklicken.');}
  if(i===1){p('Öffne die Kühlventile in aufsteigender Reihenfolge – von der kältesten bis zur wärmsten Leitung!');const values=el('div','exam-readings cool');COOLANT.forEach((n,k)=>{const v=el('div','exam-reading');v.append(el('small','','ABCDE'[k]),textMath(n));values.append(v);});this.content.append(values);p('Prozentangabe als Dezimalzahl in °C lesen.');}
  if(i===2){p('Von den 24 Energie-Zellen sind 3/8 ausgefallen. Von den verbleibenden intakten Zellen laufen 2/5 im Sparmodus. Wie viele Zellen liefern volle Leistung?');}
  if(i===3){p('Berechne die exakte Masse x eines Wolfram-Zylinders als vollständig gekürzten Bruch.');const e=el('div','exam-equation');e.append(textMath('3x − 3/4 kg = 9/2 kg'));this.content.append(e);}
  if(i===4){p('Berechne und kürze vollständig:');const e=el('div','exam-equation nested');e.append(formula(EXPR));this.content.append(e);}
  if(i>=2&&!interactive){p('Apparatur anklicken oder Zahl eingeben, um die Eingabe zu öffnen.');}
  if(i>=2&&interactive){
   const out=el('div','exam-answer');
   if(i===2){this.readout=el('div','exam-digit-answer');this.readout.setAttribute('aria-label','Anzahl aktiver Zellen');out.append(this.readout);}
   else{const f=el('div','exam-answer-frac');this.fieldButtons=[button('—',()=>this.mission.act(i,'field',0)),button('—',()=>this.mission.act(i,'field',1))];this.fieldButtons[0].setAttribute('aria-label','Zähler');this.fieldButtons[1].setAttribute('aria-label','Nenner');f.append(...this.fieldButtons);out.append(el('span','','Zähler / Nenner'),f);}
   this.content.append(out);const keypad=el('div','exam-keypad');for(const n of [1,2,3,4,5,6,7,8,9])keypad.append(button(String(n),()=>this.mission.act(i,'digit',n)));
   keypad.append(button('CLR',()=>this.mission.act(i,'clear')),button('0',()=>this.mission.act(i,'digit',0)),button('OK',()=>this.mission.act(i,'submit'),'confirm'));
   this.content.append(keypad,el('div','exam-hud-hint',i===2?'0–9 · Backspace · Enter':'0–9 · Tab / ↓ / Bruchfeld wählen · Backspace · Enter'));
  }
  this.refresh();
 }
 refresh(){
  const s=this.mission.state,i=this.index;if(i>=2)this.status.textContent='';
  if(i===0)this.status.textContent='Geöffnet: '+s.tanks.length+' / 2';
  if(i===1)this.status.textContent=s.coolant.length?'Reihenfolge: '+s.coolant.map(x=>'ABCDE'[x]).join(' → '):'Noch kein Ventil geöffnet.';
  if(i===2&&this.readout)this.readout.textContent=s.solar||'—';
  if(i>=3&&this.fieldButtons){const f=i===3?s.balance:s.override;for(let k=0;k<2;k++){this.fieldButtons[k].textContent=f[k]||'—';this.fieldButtons[k].classList.toggle('active',s.field===k);}}
 }
 dispose(){this.root.remove();}
}
