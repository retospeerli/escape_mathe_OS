import {roomForLevel,indexToLevel,parseLevelIndex} from './crypto.js';

// Clientseitiger Testzugang für GitHub Pages. Kein Server-Login.
// Das Passwort wird niemals als Spielername oder Zugangscode ausgewertet.
export function createAdminSession(){
 let authenticated=false;
 return {
  get authenticated(){return authenticated;},
  login(password){authenticated=password==='tuulikki';return authenticated;},
  logout(){authenticated=false;},
  canEnter(campaign,number){return authenticated&&!!roomForLevel(campaign,number)?.available;}
 };
}

export function installAdminMenu({elements,campaigns,onStart,onOpen=()=>{},onClose=()=>{},onLogout=()=>{}}){
 const {dialog,title,homeButton,closeButton,passwordForm,password,passwordError,levelForm,campaign,level,logout}=elements;
 const session=createAdminSession();
 const option=(label,value)=>new Option(label,String(value));
 let selectedCampaign=0,selectedLevel=-1;
 campaign.replaceChildren();
 campaigns.forEach((c,i)=>campaign.add(option((i+1)+' · '+c.name,i)));
 function fill(){
  const c=campaigns[+campaign.value];level.replaceChildren();
  if(!c)return;
  const tutorial=option('0 · Gameplay-Tutorial',-1);tutorial.disabled=!c.tutorial.available;level.add(tutorial);
  c.levels.forEach((r,i)=>{const o=option((i+1)+' · '+r.name,i);o.disabled=!r.available;level.add(o);if(i===0&&c.exams?.['1a'])level.add(option('1a · '+c.exams['1a'].name,'1a'));});
 }
 function render(){
  title.textContent=session.authenticated?'Admin · Levelwahl':'Adminzugang';
  homeButton.textContent=session.authenticated?'Admin · Levelwahl':'Adminzugang';
  passwordForm.hidden=session.authenticated;levelForm.hidden=!session.authenticated;
  if(session.authenticated){
   campaign.value=String(selectedCampaign);fill();level.value=String(selectedLevel);
   if(level.selectedIndex<0||level.options[level.selectedIndex]?.disabled){
    const i=Array.from(level.options).findIndex(o=>!o.disabled);level.selectedIndex=i;
   }
  }else{password.value='';passwordError.textContent='';}
 }
 function open(c=0,i=-1){
  selectedCampaign=Number.isInteger(c)&&campaigns[c]?c:0;selectedLevel=(Number.isInteger(i)||i==='1a')?i:-1;
  render();onOpen();if(!dialog.open)dialog.showModal();
  (session.authenticated?campaign:password).focus();
 }
 passwordForm.onsubmit=e=>{
  e.preventDefault();const ok=session.login(password.value);password.value='';
  if(!ok){passwordError.textContent='Falsches Passwort.';password.focus();return;}
  passwordError.textContent='';render();campaign.focus();
 };
 campaign.onchange=()=>{selectedCampaign=+campaign.value;selectedLevel=-1;fill();};
 level.onchange=()=>{selectedLevel=parseLevelIndex(level.value);};
 levelForm.onsubmit=e=>{
  e.preventDefault();
  if(!campaign.value.length||!level.value.length)return;
  const c=+campaign.value,i=parseLevelIndex(level.value);
  if(!Number.isInteger(c)||(!Number.isInteger(i)&&i!=='1a')||!campaigns[c]||!session.canEnter(campaigns[c],indexToLevel(i)))return;
  selectedCampaign=c;selectedLevel=i;dialog.close();onStart(c,i);
 };
 function signOut(){
  session.logout();render();
 }
 logout.onclick=()=>{signOut();dialog.close();onLogout();};
 closeButton.onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{password.value='';passwordError.textContent='';onClose();});
 return {open,signOut,get authenticated(){return session.authenticated;}};
}
