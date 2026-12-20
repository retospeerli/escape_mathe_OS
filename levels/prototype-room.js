// Voll spielbare Werkstatt-Prototypen: alle Interaktionen finden an
// 3D-Bedienelementen, Modellen oder Bauplatten statt. Kein Aufgaben-Popup.
import {T,V,box,material,table,screen,panel,button,text} from '../core/stations3d.js';
import {fresh,shuffle} from '../core/run-variation.js';
import {readFrac,gcd} from '../core/math.js';
import {STATIONS,LEVEL_STATIONS} from '../core/prototype-tasks.js';
import {buildModel,clearModel,label,line} from './prototype-models.js';
const PALE='#d7eeed',GREEN='#8ef5bb',GOLD='#ffcf7e';
const fmt=n=>String(n).replace('.',',');
const eq=(a,b)=>Math.abs(a-b)<1e-8;
const parseNumber=s=>/^[+-]?\d+(?:[.,]\d+)?$/.test(s)?Number(s.replace(',','.')):NaN;
export function correctNumber(input,answer){
 if(String(answer).includes('/')){
  const a=readFrac(String(input).trim()),b=readFrac(String(answer));
  return !!a&&!!b&&a[0]*b[1]===a[1]*b[0]&&gcd(a[0],a[1])===1;
 }
 return eq(parseNumber(String(input)),parseNumber(String(answer)));
}
const valuesEqual=(a,b)=>a.length===b.length&&a.every((n,i)=>eq(n,b[i]));
function status(ctx,ok,msg){ctx.engine.audio.play(ok?'confirm':'error');ctx.feedback?.(msg);}
function boardFor(g){return screen(g,3.95,.70,0,2.62,-.51);}
function print(board,title,prompt,info='',value='',done=false){
 board.render((c,w,h)=>{
  text(c,title,w/2,h*.13,h*.13,PALE,'center',w*.94);
  text(c,prompt,w/2,h*.39,h*.20,'white','center',w*.95);
  if(info)text(c,info,w/2,h*.64,h*.105,PALE,'center',w*.95);
  if(value)text(c,value,w/2,h*.87,h*.145,done?GREEN:GOLD,'center',w*.95);
 });
}
function station(ctx,g,id,spec,tasks,make){
 const e=ctx.engine,board=boardFor(g);let index=0,done=false,success=false,age=0,elapsed=0,model=null,actions,view=[];
 const api={id,tasks,buttons:{},get round(){return index;},get finished(){return done;},get task(){return tasks[index];},
   get success(){return success;},get view(){return view.slice();}, get model(){return model;},
   accept(values=[]){if(done||success)return false;view=values.slice();success=true;age=0;status(ctx,true,'✓ '+spec.title+' · korrekt');draw('✓ Maschine aktiviert',true);return true;},
   reject(msg='Noch nicht richtig – überprüfe deine Einstellungen.'){if(!success&&!done)status(ctx,false,msg);return false;},
   set(values){view=values.slice();},
   draw(extra='',good=false){draw(extra,good);},
   button(name,x,y,w,h,fn,opts={}){
     const b=button(e,g,x,y,.63,w,h,name,()=>{if(!done&&!success)fn();},{color:opts.color||'#e6ece8',hint:opts.hint||name});api.buttons[name]=b;return b;
   }
 };
 function draw(extra='',good=false){
  const t=tasks[index],info=t.detail||'',message=extra||actions?.display?.()||'';
  print(board,spec.title+' · '+(index+1)+' / '+tasks.length,t.question||'Stelle die Maschine ein.',info,message,good);
 }
 function next(){
  if(model)clearModel(model);model=tasks[index].model?buildModel(g,tasks[index].model):null;
  success=false;age=0;elapsed=0;view=[];actions?.reset?.(tasks[index]);draw();
 }
 actions=make(api,()=>tasks[index]);next();
 ctx.updates.push(dt=>{
   elapsed+=dt;model?.update?.(view,success?age:elapsed,success);
   if(success&&!done){age+=dt;if(age>=1.05){
    if(index===tasks.length-1){done=true;print(board,spec.title,'✓ Station gelöst','Mechanismus freigegeben','',true);ctx.done(id);}
    else{index++;next();}
   }}
 });
 return api;
}
function numeric(ctx,g,id,spec,tasks){
 return station(ctx,g,id,spec,tasks,(api,task)=>{
  let value='';
  const keys=['1','2','3','4','5','6','7','8','9','0','−',',','/','⌫','C','✓'];
  const input=k=>{
   if(k==='✓'){if(correctNumber(value,task().answer))api.accept([]);else api.reject();return;}
   if(k==='C')value='';else if(k==='⌫')value=value.slice(0,-1);else if(value.length<13){
    if(k==='−'){if(!value)value='-';}
    else if(k===','||k==='/'){if(value&&!value.includes(',')&&!value.includes('/'))value+=k;}
    else value+=k;
   }
   api.draw();
  };
  keys.forEach((k,j)=>api.button(k,-1.76+(j%8)*.503,1.12-Math.floor(j/8)*.26,.46,.23,()=>input(k),{color:k==='✓'?'#a8f0bf':undefined,hint:k==='✓'?'Gesamte Eingabe prüfen':'Taste '+k}));
  return {reset(){value='';},display:()=>value+(value?' '+task().unit:'□ '+task().unit)};
 });
}
function dials(ctx,g,id,spec,tasks){
 return station(ctx,g,id,spec,tasks,(api,task)=>{
  const n=Math.max(...tasks.map(t=>t.controls.length)),values=[];let selected=0;
  const update=()=>{api.set(values);tabs.forEach((b,j)=>{const c=task().controls[j];b.group.visible=!!c;if(c)b.set(c.label,selected===j?'#9ac8df':'#e6ece8','#193641');});api.draw();};
  const tabs=Array.from({length:n},(_,j)=>api.button('Regler '+(j+1),-1.25+j*1.25+(n===1?1.25:n===2?.625:0),1.22,1.12,.23,()=>{if(j<task().controls.length){selected=j;update();}}));
  const change=sign=>{const c=task().controls[selected];
    const step=c.step*Math.abs(sign);
    values[selected]=Math.max(c.min,Math.min(c.max,values[selected]+Math.sign(sign)*step));update();};
  [['−50',-50],['−10',-10],['−5',-5],['−1',-1],['+1',1],['+5',5],['+10',10],['+50',50]].forEach(([s,k],j)=>api.button(s,-1.76+j*.503,.94,.46,.24,()=>change(k),{hint:s+' Regler-Schritte'}));
  api.button('Reset',-1.35,1.49,.65,.23,()=>reset(task()));
  api.button('Prüfen',1.35,1.49,.76,.23,()=>valuesEqual(values,task().targets)?api.accept(values):api.reject(),{color:'#a8f0bf'});
  function reset(t){values.splice(0,values.length,...t.controls.map(c=>c.initial));selected=0;update();}
  return {reset,display:()=>task().controls.map((c,i)=>c.label+': '+fmt(values[i])+(selected===i?' ◀':'')).join('  ·  ')};
 });
}
function temperature(ctx,g,id,spec,tasks){
 return station(ctx,g,id,spec,tasks,(api,task)=>{
  let value=0;const set=n=>{value=n;api.set([value]);api.draw();};
  api.button('+5 °C',-1.03,1.02,.91,.30,()=>{if(value+task().plus<=60)set(value+task().plus)});
  api.button('−8 °C',0,1.02,.91,.30,()=>{if(value-task().minus>=-80)set(value-task().minus)});
  api.button('Reset',1.03,1.02,.91,.30,()=>set(task().start));
  api.button('Prüfen',0,1.35,1.2,.24,()=>value===task().target?api.accept([value]):api.reject(),{color:'#a8f0bf'});
  return {reset:t=>set(t.start),display:()=>value+' °C'};
 });
}
function balance(ctx,g,id,spec,tasks){
 return station(ctx,g,id,spec,tasks,(api,task)=>{
  let x=0,u=0,v=0;const update=()=>{api.set([x,u,v]);api.draw();};
  api.button('−1 beidseits',-1.35,1.14,1.17,.24,()=>{u=Math.min(u+1,task().b);update();});
  api.button('−x beidseits',0,1.14,1.17,.24,()=>{v=Math.min(v+1,task().c);update();});
  api.button('Reset',1.35,1.14,1.17,.24,()=>{x=0;u=0;v=0;update();});
  api.button('x −',-1.05,.91,.85,.23,()=>{x=Math.max(0,x-1);update();});
  api.button('x +',0,.91,.85,.23,()=>{x=Math.min(30,x+1);update();});
  api.button('Prüfen',1.09,.91,.94,.23,()=>x===task().x&&u===task().b&&v===task().c?api.accept([x,u,v]):api.reject('Gleichartige Gewichte beidseits entfernen und x bestimmen.'),{color:'#a8f0bf'});
  return {reset(){x=u=v=0;update();},display(){const t=task(),a=t.a-v,b=t.b-u,c=t.c-v,k=t.k-u;return a+'x'+(b?' + '+b:'')+' = '+(c?c+'x + ':'')+k+'  |  x = '+x;}};
 });
}
// Vier frei greifbare Flächenstücke. Die Zielposition folgt der tatsächlichen
// Grösse, nicht der Farbe; beide ab-Rechtecke sind austauschbar.
function tiles(ctx,g,id,spec,tasks){
 const e=ctx.engine,board=boardFor(g),task=tasks[0],a=task.a,b=task.b,scale=1.0/(a+b),A=a*scale,B=b*scale,
   origin=V(-1.18,1.12,-.29),dims=[[A,A],[B,A],[A,B],[B,B]],locs=[[0,0],[A,0],[0,A],[A,A]],pieces=[],occupied=new Map();
 let done=false;
 label(g,'BAUPLATTE',-0.68,2.10,-.37,1.0,.15);
 framePlate();
 function framePlate(){
  const points=[V(0,0,0),V(1,0,0),V(1,1,0),V(0,1,0)];
  points.forEach((p,j)=>line(g,p.clone().add(origin),points[(j+1)%4].clone().add(origin),0xe7eac9,.014));
 }
 const colors=[0x4b99d0,0x62bc8e,0x62bc8e,0xe1b253],homes=shuffle([[.05,1.15],[.69,1.15],[.05,1.78],[.69,1.78]]);
 // Separate larger plate homes so the models cannot overlap.
 homes[0]=[.05,1.00];homes[1]=[.99,1.00];homes[2]=[.05,1.90];homes[3]=[.99,1.90];
 const order=shuffle([0,1,2,3]);
 dims.forEach(([w,h],i)=>{
  const group=new T.Group();group.name='Flächenplatte '+['a²','ab','ab','b²'][i];
  const [hx,hy]=homes[order[i]];
  group.position.set(hx+w/2,hy+h/2,-.09);
  group.add(box(w-.008,h-.008,.065,material(colors[i])));
  label(group,[a+' × '+a,b+' × '+a,a+' × '+b,b+' × '+b][i],0,0,.038,Math.max(.14,w*.92),Math.min(.17,h*.7));
  g.add(group);g.updateMatrixWorld(true);e.levelRoot.attach(group);
  let mounted=true,slot=-1;const home=group.position.clone(),homeQ=group.quaternion.clone();
  function orientValid(){return group.quaternion.angleTo(homeQ)<.05;}
  function put(k){
   if(done||k<0||k>3||occupied.has(k)||!orientValid()||!eq(w,dims[k][0])||!eq(h,dims[k][1]))return false;
   const pos=g.localToWorld(V(origin.x+locs[k][0]+w/2,origin.y+locs[k][1]+h/2,origin.z+.035));
   const z=.27,local=g.worldToLocal(group.getWorldPosition(V()));
   const path=[g.localToWorld(V(local.x,local.y,z)),g.localToWorld(V(origin.x+locs[k][0]+w/2,origin.y+locs[k][1]+h/2,z)),pos];
   if(!e.snapDelta(group,pos.clone().sub(group.position),true)&&!e.snapPath(group,path,true))return false;
   occupied.set(k,group);slot=k;mounted=true;draw();
   if(occupied.size===4){done=true;print(board,spec.title,'✓ '+a+'² + 2·'+a+'·'+b+' + '+b+'² = '+(a+b)**2,'Die vier Platten bedecken das Quadrat.','',true);ctx.done(id);}
   return true;
  }
  e.register(group,{draggable:true,solid:true,carryAssist:true,hoverHint:'Flächenplatte greifen und in den Umriss legen',isMounted:()=>mounted,
   onGrab(){if(done)return false;if(slot>=0){occupied.delete(slot);slot=-1;}mounted=false;draw();return true;},
   carryTarget:(obj,eng)=>eng.ray.ray.at(eng.carryDistance,V()),
   onHeldPlace(){
    const normal=V(0,0,1).applyQuaternion(g.getWorldQuaternion(new T.Quaternion())),point=g.localToWorld(origin.clone()),hit=e.ray.ray.intersectPlane(new T.Plane().setFromNormalAndCoplanarPoint(normal,point),V());
    if(!hit||hit.distanceTo(e.camera.position)>e.interactionReach)return undefined;
    const local=g.worldToLocal(hit),k=locs.findIndex(([x,y],j)=>local.x>=origin.x+x-.03&&local.x<=origin.x+x+dims[j][0]+.03&&local.y>=origin.y+y-.03&&local.y<=origin.y+y+dims[j][1]+.03);
    return put(k)?true:undefined;
   }});
  pieces.push({group,put,home,homeQ,get slot(){return slot;}});
 });
 function draw(){print(board,spec.title,task.question,'Fasse die vier Platten an. Linksklick in die Bauplatte.',occupied.size+' / 4 Platten');}draw();
 return {id,tasks,pieces,occupied,get finished(){return done;}};
}
// Reale Bodenmarkierungen: eine Koordinate zählt nur, wenn der Spieler
// darauf steht und die Platte anklickt; blosses Darüberlaufen zählt nicht.
function walkGrid(ctx,g,id,spec,tasks){
 const e=ctx.engine,t=tasks[0],board=boardFor(g),grid=new T.Group();grid.name='Vier Quadranten';grid.userData.walkThrough=true;e.add(grid,{solid:false});
 const step=.60,center=V(0,0,5.6),answer=[],pads=new Map();let done=false;
 const update=()=>print(board,spec.title,'Gehe auf die Koordinaten und klicke die Bodenplatte an.',
  'Ziel: '+t.points.map(p=>'('+p.join('|')+')').join(' → '),
  answer.map(p=>'('+p.join('|')+')').join(' → ')||'Noch keine Platte aktiviert');
 for(let x=-t.range;x<=t.range;x++)for(let y=-t.range;y<=t.range;y++){
  const pad=new T.Group();pad.position.set(center.x+x*step,.012,center.z-y*step);grid.add(pad);
  const base=box(.57,.022,.57,material(x===0||y===0?0x617e8c:0x3a5968));base.userData.noCollider=true;pad.add(base);
  const tag=panel(pad,.50,.50,0,.014,0,(c,w,h)=>text(c,x+'|'+y,w/2,h/2,h*.26),'#2e4655');tag.mesh.rotation.x=-Math.PI/2;tag.mesh.userData.ignoreRay=true;
  const choose=()=>{if(done)return;const pos=pad.getWorldPosition(V());if(Math.hypot(e.camera.position.x-pos.x,e.camera.position.z-pos.z)>.44){ctx.feedback?.('Stelle dich auf die gewünschte Bodenplatte.');return;}
   if(answer.length>=t.points.length)return;answer.push([x,y]);base.material.color.setHex(0x4aa5bb);update();};
  e.register(pad,{interactive:true,solid:false,hoverHint:'Koordinate ('+x+'|'+y+') betreten und aktivieren',onClick:choose});pads.set(x+','+y,{pad,base,choose,x,y});
 }
 const reset=()=>{if(done)return;answer.length=0;for(const {base,x,y} of pads.values())base.material.color.setHex(x===0||y===0?0x617e8c:0x3a5968);update();};
 const check=()=>{if(done)return;if(answer.length!==t.points.length||!answer.every((p,i)=>valuesEqual(p,t.points[i]))){status(ctx,false,'Koordinatenfolge stimmt noch nicht.');return;}done=true;print(board,spec.title,'✓ Stromkreis geschlossen','Koordinatenfolge stimmt.','',true);ctx.done(id);};
 const b1=button(e,g,-.65,1.20,.42,1.12,.30,'Reset',reset),b2=button(e,g,.65,1.20,.42,1.12,.30,'Prüfen',check,{color:'#a8f0bf'});
 update();return {id,tasks,pads,answer,reset,check,get finished(){return done;}};
}
const VALID=[[0,0],[1,0],[-1,0],[0,1],[0,-1],[0,2]];
const INVALID=[Array.from({length:6},(_,i)=>[i,0]),Array.from({length:6},(_,i)=>[i%3,Math.floor(i/3)])];
function net(ctx,g,id,spec,tasks){
 const e=ctx.engine,t=tasks[0],board=boardFor(g),models=[],opt=[],s=.20;let selected=-1,opposite='',done=false,fold=0,busy=false;
 const makeTile=(parent,x,y,i)=>{const part=new T.Group();part.position.set(x,y,0);parent.add(part);part.add(box(s-.008,s-.008,.025,material(0x4f91b6+i*0x080500)));label(part,t.letters[i],0,0,.017,.17,.15);return part;};
 function validNet(root){
  makeTile(root,0,0,0);const hinges=[];
  for(const [i,x,y,axis,dir] of [[1,1,0,'y',-1],[2,-1,0,'y',1],[3,0,1,'x',1],[4,0,-1,'x',-1]]){
   const hinge=new T.Group();hinge.position.set(x*s/2,y*s/2,0);root.add(hinge);makeTile(hinge,x*s/2,y*s/2,i);hinges.push([hinge,axis,dir]);
   if(i===3){const ext=new T.Group();ext.position.set(0,s,0);hinge.add(ext);makeTile(ext,0,s/2,5);hinges.push([ext,'x',1]);}
  }
  return amount=>hinges.forEach(([h,a,d])=>h.rotation[a]=d*amount*Math.PI/2);
 }
 let invalid=0;for(let i=0;i<3;i++){
  const root=new T.Group();root.position.set((i-1)*1.22,1.46,-.20);g.add(root);root.userData.noCollider=true;
  let action;if(i===t.valid)action=validNet(root);
  else {const ps=INVALID[invalid++],xs=ps.map(p=>p[0]),ys=ps.map(p=>p[1]),mx=(Math.min(...xs)+Math.max(...xs))/2,my=(Math.min(...ys)+Math.max(...ys))/2;
   ps.forEach(([x,y],j)=>makeTile(root,(x-mx)*s,(y-my)*s,j));action=()=>{};}
  models.push(action);
  opt.push(button(e,g,(i-1)*1.22,1.05,.51,1.0,.25,'Netz '+(i+1),()=>{if(busy||done)return;selected=i;draw();}));
 }
 const letters=t.letters.map((c,i)=>button(e,g,-1.50+i*.6,.91,.60,.53,.23,c,()=>{if(!busy&&!done){opposite=c;draw();}}));
 function draw(){print(board,spec.title,t.question,'Erst Netz, dann gegenüberliegende Fläche auswählen.',(selected>=0?'Netz '+(selected+1):'Netz □')+'  ·  Gegenfläche '+(opposite||'□'));
  opt.forEach((b,i)=>b.set('Netz '+(i+1),selected===i?'#9ac8df':'#e6ece8'));letters.forEach((b,i)=>b.set(t.letters[i],opposite===t.letters[i]?'#9ac8df':'#e6ece8'));}
 const check=()=>{if(busy||done)return;if(selected!==t.valid||opposite!==t.opposite){status(ctx,false,'Netz oder Gegenfläche stimmt noch nicht.');return;}busy=true;status(ctx,true,'✓ Würfelnetz korrekt.');};
 button(e,g,0,1.89,.51,1.0,.24,'Falten',check,{color:'#a8f0bf'});ctx.updates.push(dt=>{if(busy&&!done){fold=Math.min(1,fold+dt);models[selected](fold);if(fold===1){done=true;print(board,spec.title,'✓ Würfel geschlossen','Gegenflächen stimmen.','',true);ctx.done(id);}}});draw();
 return {id,tasks,opt,letters,check,get finished(){return done;}};
}
export function stationInfo(module){return (LEVEL_STATIONS[module]||[]).map((k,i)=>({key:k,id:'n'+i,name:STATIONS[k].title}));}
export function buildPrototype(ctx,module,difficulty=0){
 const e=ctx.engine,half=e.roomHalf,info=stationInfo(module),positions=[
  [-half+1.8,-4.7,Math.PI/2],[-half+1.8,0,Math.PI/2],[-half+1.8,4.7,Math.PI/2],
  [half-1.8,-4.7,-Math.PI/2],[half-1.8,0,-Math.PI/2],[half-1.8,4.7,-Math.PI/2],[-4.35,-half+1.45,0]
 ];
 return info.map(({key,id,name},i)=>{
  const spec=STATIONS[key],count=['tiles','grid','net'].includes(spec.kind)?1:2,
   tasks=fresh(ctx,'prototype-'+key,()=>Array.from({length:count},()=>spec.make(difficulty)));
  const g=table(e,...positions[i],'',4.28);g.name=name;
  if(spec.kind==='tiles')return tiles(ctx,g,id,spec,tasks);
  if(spec.kind==='grid')return walkGrid(ctx,g,id,spec,tasks);
  if(spec.kind==='net')return net(ctx,g,id,spec,tasks);
  if(spec.kind==='balance')return balance(ctx,g,id,spec,tasks);
  if(spec.kind==='temperature')return temperature(ctx,g,id,spec,tasks);
  if(tasks[0].controls)return dials(ctx,g,id,spec,tasks);
  return numeric(ctx,g,id,spec,tasks);
 });
}
