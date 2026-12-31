// Ein gemeinsames Gameplay-Tutorial in allen drei Escaperooms.
import {T,V,box,material,screen,panel,text} from '../core/stations3d.js';
import {workbench,tableScale,tableWater} from './tutorial-workbenches.js';
import {fresh,rand,shuffle} from '../core/run-variation.js';
import {buildSoma} from './soma-room.js';
import {buildTangram} from './tangram-room.js';

export const tutorialSteps=[
 {id:'video',name:'Beamer',instruction:'Gehe mit WASD zum Beamer und starte das Video per Linksklick.'},
 {id:'pc',name:'PC-Recherche',instruction:'Öffne am PC das Mathe-Lexikon und suche nach «Würfel».'},
 {id:'numbers',name:'Zahlen ordnen',instruction:'Greife die Zahlentafeln und setze sie von links nach rechts aufsteigend in die Halterungen.'},
 {id:'bodies',name:'Körper benennen',instruction:'Stelle alle sechs Körper zu den passenden Namen; mit Q/E, R/F und T/G kannst du drehen.'},
 {id:'shapes',name:'Flächen benennen',instruction:'Greife die beschrifteten Tafeln und ordne jedem Flächenmodell den richtigen Namen zu.'},
 {id:'balance',name:'Balkenwaage',instruction:'Lege Gewichte auf die rechte Waagschale, bis der Zeiger genau auf 0 steht.'},
 {id:'water',name:'Wasserwerk',instruction:'Miss mit den 3- und 5-Liter-Eimern genau 4 Liter ab und giesse sie in den Behälter auf der Waage; Linksklick greift und stellt unter den Hahn, Rechtsklick giesst um oder leert über dem Ausguss.'},
 {id:'tangram',name:'Tangram',instruction:'Fülle den Quadratumriss mit allen sieben Teilen; Q/E dreht um 45°.'},
 {id:'soma',name:'SOMA-Würfel',instruction:'Baue den Würfel mit allen sieben Teilen fertig; Q/E, R/F und T/G drehen, Rechtsklick legt frei ab.'}
];
export const TUTORIAL_NUMBERS=[1740200,1005740,2004010,1075004,1705400];
export const TUTORIAL_BODIES=[
 {id:'cube',name:'Würfel',color:0xe35447},
 {id:'cuboid',name:'Quader',color:0x30b877},
 {id:'sphere',name:'Kugel',color:0x469fe9},
 {id:'cylinder',name:'Zylinder',color:0xebc63e},
 {id:'cone',name:'Kegel',color:0xb86ce7},
 {id:'pyramid',name:'Pyramide',color:0xf08e39}
];
export const TUTORIAL_SHAPES=[
 {id:'rectangle',label:'Rechteck'}, {id:'square',label:'Quadrat'},
 {id:'equilateral',label:'Gleichseitiges Dreieck'}, {id:'isosceles',label:'Gleichschenkliges Dreieck'},
 {id:'circle',label:'Kreis'}, {id:'semicircle',label:'Halbkreis'}, {id:'quadrilateral',label:'Beliebiges Viereck'}
];
export const RESEARCH=[
 {id:'cube',title:'Würfel',body:'Ein Würfel hat 6 quadratische Flächen, 12 gleich lange Kanten und 8 Ecken.',keywords:['würfel','wuerfel','wurfel','cube','ecken']},
 {id:'cuboid',title:'Quader',body:'Ein Quader hat 6 rechteckige Flächen, 12 Kanten und 8 Ecken.',keywords:['quader']},
 {id:'triangle',title:'Dreieck',body:'Ein Dreieck hat 3 Seiten und 3 Ecken.',keywords:['dreieck']},
 {id:'fraction',title:'Bruch',body:'Der Zähler steht über dem Bruchstrich, der Nenner darunter.',keywords:['bruch','brüche','brueche']}
];
export function searchResearch(query){
 const q=String(query).trim().toLowerCase();if(!q)return [];
 return RESEARCH.filter(item=>item.keywords.some(k=>q.includes(k)));
}
export const numberLabel=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'’');
export const ordered=values=>values.length===TUTORIAL_NUMBERS.length&&values.every((n,i)=>i===0||values[i-1]<n);
const allowed=(ctx,id)=>ctx.require?.(id)!==false;
const xsFor=(n,gap)=>Array.from({length:n},(_,i)=>(i-(n-1)/2)*gap);
const okColor='#8ff0b8';
function countLine(p,caption,n,total){
 p.render((c,w,h)=>{text(c,caption,w*.5,h*.27,h*.20,'#e7f3ed','center',w*.94);text(c,n+' / '+total,w*.5,h*.73,h*.24,n===total?okColor:'#b4d8de');});
}
function labelText(c,w,h,label,ink='#18323d'){
 const parts=label.split(' '),lines=parts.length>1?[parts.slice(0,-1).join(' '),parts.at(-1)]:[label];
 lines.forEach((line,i)=>text(c,line,w/2,h/2+(i-(lines.length-1)/2)*h*.34,Math.min(h*.36,w*.18),ink,'center',w*.93));
}
function aimLocal(e,g,z){
 e.setRay();
 const n=V(0,0,1).applyQuaternion(g.getWorldQuaternion(new T.Quaternion())),p=g.localToWorld(V(0,0,z));
 const hit=e.ray.ray.intersectPlane(new T.Plane().setFromNormalAndCoplanarPoint(n,p),V());
 return hit&&hit.distanceTo(e.camera.position)<=e.interactionReach?g.worldToLocal(hit):null;
}
function targetIndex(e,g,xs,{z=-.47,y=1.55,dy=.34,dx=.40}={}){
 const p=aimLocal(e,g,z);
 return !p||Math.abs(p.y-y)>dy?-1:xs.findIndex(x=>Math.abs(p.x-x)<=dx);
}
// Physical label plaques, not menu entries. No return-to-start on release.
function plaque(ctx,g,{id,label,x,y,z=.40,width=.76,height=.42,active,grab,place}){
 const e=ctx.engine,root=new T.Group();root.name=label;root.userData.tutorialTile=id;
 root.position.set(x,y??.8+height/2+.003,z);g.add(root);
 root.add(box(width,height,.092,material(0xe3eee6)));
 const face=panel(root,width-.04,height-.035,0,0,.051,(c,w,h)=>labelText(c,w,h,label),'#e7eee4');
 g.updateMatrixWorld(true);e.levelRoot.attach(root);
 let mounted=false,locked=false;
 function mount(local){
  const point=g.localToWorld(local.clone()),delta=point.clone().sub(root.getWorldPosition(V()));
  if(!e.snapDelta(root,delta,true)){
   const a=g.worldToLocal(root.getWorldPosition(V())),p=g.worldToLocal(point.clone()),way=(x,y,z)=>g.localToWorld(V(x,y,z));let ok=false;
   routes:for(const z of [.22,.40,.08])for(const y of [1.85,2.02,2.19]){
    if(e.snapPath(root,[way(a.x,y,z),way(p.x,y,z),way(p.x,p.y,z),point])){ok=true;break routes;}
   }
   if(!ok)return false;
  }
  mounted=true;return true;
 }
 const self={root,id,label,mount,lock(){locked=true;face.render((c,w,h)=>{c.fillStyle='#b4efcf';c.fillRect(0,0,w,h);labelText(c,w,h,label,'#12513c');});}};
 e.register(root,{draggable:true,solid:true,carryAssist:true,isMounted:()=>mounted,
  hoverHint:'Tafel aufnehmen: '+label,carryTarget:(obj,eng)=>eng.ray.ray.at(Math.min(1.35,eng.carryDistance),V()).add(V(0,-.20,0)),
  onGrab(){if(locked||!active())return false;mounted=false;grab?.(self);return true;},
  onHeldPlace:()=>place(self)
 });
 return self;
}
function numbersStation(ctx){
 const g=workbench(ctx.engine,...(ctx.tutorialLayout?.numbers||[-6.25,3.65,Math.PI/2]),'ZAHLEN ORDNEN',5.05),e=ctx.engine,xs=xsFor(5,.94),assigned=Array(5).fill(null),cards=[];
 const heading=screen(g,4.75,.45,0,2.16,-.55);
 const slots=xs.map((x,i)=>screen(g,.82,.53,x,1.63,-.53,(c,w,h)=>{text(c,String(i+1),w*.5,h*.5,h*.40,'#9cb9bf');}));
 const draw=()=>countLine(heading,'Ordne von der kleinsten zur grössten Zahl',assigned.filter(Boolean).length,5);
 draw();
 function placeCard(c){
  const k=targetIndex(e,g,xs,{y:1.63,dy:.30,dx:.43});
  if(k<0)return undefined; // Physisch auf dem Tisch oder Boden ablegen.
  if(assigned[k]&&assigned[k]!==c){ctx.feedback('Dieser Platz ist besetzt. Nimm die andere Tafel zuerst heraus.');return false;}
  if(!c.mount(V(xs[k],1.63,-.415))){ctx.feedback('Hebe die Tafel etwas an. Der Platz muss frei sein.');return false;}
  assigned[k]=c;draw();
  if(assigned.every(Boolean)){
   if(ordered(assigned.map(a=>a.id))){cards.forEach(c=>c.lock());ctx.done('numbers');}
   else{ctx.feedback('Die Reihenfolge stimmt noch nicht. Tausche die Tafeln.');e.audio.play('error');}
  }
  return true;
 }
 fresh(ctx,'tutorial-numbers',()=>shuffle([...new Set(Array.from({length:20},()=>rand(1000000,9999999)))].slice(0,5)),TUTORIAL_NUMBERS).forEach((n,i)=>cards.push(plaque(ctx,g,{id:n,label:numberLabel(n),x:xs[i],width:.80,height:.40,
  active:()=>allowed(ctx,'numbers'),grab(c){const i=assigned.indexOf(c);if(i>=0)assigned[i]=null;draw();},place:placeCard})));
 return {g,cards,assigned,slots};
}
function makeBody(kind,color){
 let geometry;
 switch(kind){
  case 'cube':geometry=new T.BoxGeometry(.52,.52,.52);break;
  case 'cuboid':geometry=new T.BoxGeometry(.66,.36,.47);break;
  case 'sphere':geometry=new T.SphereGeometry(.285,36,22);break;
  case 'cylinder':geometry=new T.CylinderGeometry(.25,.25,.56,40);break;
  case 'cone':geometry=new T.ConeGeometry(.29,.61,40);break;
  case 'pyramid':geometry=new T.ConeGeometry(.39,.62,4);geometry.rotateY(Math.PI/4);break;
  default:throw Error('Unbekannter Körper');
 }
 const root=new T.Group(),mesh=new T.Mesh(geometry,new T.MeshPhysicalMaterial({color,transparent:true,opacity:.67,roughness:.24,metalness:.04,depthWrite:false}));
 mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);
 if(['cube','cuboid','pyramid'].includes(kind)){
  const edges=new T.LineSegments(new T.EdgesGeometry(geometry),new T.LineBasicMaterial({color,transparent:true,opacity:.95}));root.add(edges);
 }
 return root;
}
function bodiesStation(ctx){
 const e=ctx.engine,g=workbench(e,...(ctx.tutorialLayout?.bodies||[-6.25,-2.65,Math.PI/2]),'KÖRPER BENENNEN',5.9),xs=xsFor(6,.92),done=new Set(),bodies=[],assigned=Array(6).fill(null);let locked=false;
 const heading=screen(g,5.55,.44,0,2.15,-.76);
 const names=fresh(ctx,'tutorial-body-labels',()=>shuffle(TUTORIAL_BODIES),[2,4,0,5,1,3].map(j=>TUTORIAL_BODIES[j]));
 const labels=names.map((spec,i)=>{
  const x=xs[i],pad=box(.79,.047,.64,material(0x52737c),x,.825,-.30);g.add(pad);
  return screen(g,.81,.36,x,1.63,-.65,(c,w,h)=>labelText(c,w,h,spec.name,'#eaf4f5'));
 });
 const draw=()=>countLine(heading,'Stelle jeden Körper zum richtigen Namen.',assigned.filter(Boolean).length,6);draw();
 function mountBody(root,k){
  const b=e.bounds(root),size=b.getSize(V()),center=b.getCenter(V()),dest=g.localToWorld(V(xs[k],.851+size.y/2,-.30)),delta=dest.clone().sub(center);
  if(e.snapDelta(root,delta,true))return true;
  const a=g.worldToLocal(center.clone()),offset=root.getWorldPosition(V()).sub(center);
  const way=(x,y,z)=>g.localToWorld(V(x,y,z)).add(offset);
  for(const h of [1.95,2.12,2.30,2.48])for(const z of [.85,1.08,.28]){
   if(e.snapPath(root,[way(a.x,h,a.z),way(a.x,h,z),way(xs[k],h,z),way(xs[k],h,-.30),dest.clone().add(offset)]))return true;
  }
  return false;
 }
 fresh(ctx,'tutorial-bodies',()=>shuffle(TUTORIAL_BODIES),TUTORIAL_BODIES).forEach((spec,i)=>{
  const m=makeBody(spec.id,spec.color);m.name='Geometrischer Körper';m.userData.tutorialBody=spec.id;
  const b=new T.Box3().setFromObject(m);m.position.set(xs[i],.803-b.min.y,.51);g.add(m);g.updateMatrixWorld(true);e.levelRoot.attach(m);
  let mounted=false;
  e.register(m,{draggable:true,rotatable:true,solid:true,compoundCollider:true,carryAssist:true,rotateOnlyHeld:true,isMounted:()=>mounted,
   hoverHint:'Körper aufnehmen / drehen',carryTarget:(obj,eng)=>eng.ray.ray.at(eng.carryDistance,V()),
   onGrab:()=>{if(locked||!allowed(ctx,'bodies'))return false;const old=assigned.indexOf(spec.id);if(old>=0)assigned[old]=null;mounted=false;done.delete(spec.id);draw();return true;},
   onHeldPlace:()=>{
    let k=targetIndex(e,g,xs,{z:-.54,y:1.35,dy:.54,dx:.43});
    if(k<0){
     // Auch der horizontale Stellplatz selbst kann anvisiert werden.
     e.setRay();const hit=e.ray.ray.intersectPlane(new T.Plane(V(0,1,0),-(.85+g.getWorldPosition(V()).y)),V());
     if(hit&&hit.distanceTo(e.camera.position)<=e.interactionReach){const p=g.worldToLocal(hit);if(p.z>=-.65&&p.z<=.05)k=xs.findIndex(x=>Math.abs(p.x-x)<=.43);}
    }
    if(k<0)return undefined;
    if(assigned[k]||!mountBody(m,k)){ctx.feedback('Der Stellplatz ist besetzt oder blockiert.');return false;}
    mounted=true;done.add(spec.id);assigned[k]=spec.id;draw();
    if(assigned.every(Boolean)){
     if(assigned.every((id,i)=>id===names[i].id)){locked=true;labels.forEach((p,i)=>p.render((c,w,h)=>{c.fillStyle='#265941';c.fillRect(0,0,w,h);labelText(c,w,h,'✓ '+names[i].name,okColor);}));ctx.done('bodies');}
     else{ctx.feedback('Die Zuordnung stimmt noch nicht. Prüfe alle Körper.');e.audio.play('error');}
    }
    return true;
   }});
  bodies.push(m);
 });
 return {g,bodies,names,done,assigned};
}
// Proportionsgenaue Silhouetten. Das gleichschenklige Dreieck ist bewusst
// nicht gleichseitig; das beliebige Viereck hat keine besonderen Winkel.
export function drawShape(c,w,h,id){
 c.fillStyle='#142e3b';c.fillRect(0,0,w,h);
 const cx=w/2,cy=h/2,r=Math.min(w,h)*.31,colors={rectangle:'#68c9e6',square:'#f6c777',equilateral:'#abe6a8',isosceles:'#ed9991',circle:'#ac9fe8',semicircle:'#67d5c7',quadrilateral:'#e5b277'};
 c.beginPath();c.fillStyle=colors[id];c.strokeStyle='#eaf5f2';c.lineWidth=Math.max(2,h*.012);
 const poly=pts=>{pts.forEach(([x,y],i)=>i?c.lineTo(cx+x*r,cy+y*r):c.moveTo(cx+x*r,cy+y*r));c.closePath();};
 switch(id){
  case 'rectangle':poly([[-1.16,-.66],[1.16,-.66],[1.16,.66],[-1.16,.66]]);break;
  case 'square':poly([[-.88,-.88],[.88,-.88],[.88,.88],[-.88,.88]]);break;
  case 'equilateral':poly([[0,-Math.sqrt(3)*2/3],[-1.0,Math.sqrt(3)/3],[1.0,Math.sqrt(3)/3]]);break;
  case 'isosceles':poly([[0,-1.19],[-.72,.78],[.72,.78]]);break;
  case 'circle':c.arc(cx,cy,r*.98,0,2*Math.PI);break;
  case 'semicircle':c.arc(cx,cy+r*.30,r,Math.PI,2*Math.PI);c.closePath();break;
  case 'quadrilateral':poly([[-.90,-.76],[1.02,-.98],[.68,.81],[-1.13,.43]]);break;
 }
 c.fill();c.stroke();
}
function shapesStation(ctx){
 const g=workbench(ctx.engine,...(ctx.tutorialLayout?.shapes||[6.25,-2.65,-Math.PI/2]),'FLÄCHEN BENENNEN',6.2),e=ctx.engine,xs=xsFor(7,.84),done=new Set(),cards=[],assigned=Array(7).fill(null);let locked=false;
 const heading=screen(g,5.98,.40,0,2.86,-.55);
 const shapes=fresh(ctx,'tutorial-shape-models',()=>shuffle(TUTORIAL_SHAPES),[4,1,3,0,6,2,5].map(i=>TUTORIAL_SHAPES[i]));
 // Tangible, bevelled shape samples on dark backing plates, not clickable answers.
 function model(spec,i){
  const x=xs[i],y=1.98,r=.245,shape=new T.Shape();
  const poly=pts=>{pts.forEach(([u,v],k)=>k?shape.lineTo(u*r,v*r):shape.moveTo(u*r,v*r));shape.closePath();};
  switch(spec.id){
   case 'rectangle':poly([[-1.16,-.66],[1.16,-.66],[1.16,.66],[-1.16,.66]]);break;
   case 'square':poly([[-.88,-.88],[.88,-.88],[.88,.88],[-.88,.88]]);break;
   case 'equilateral':poly([[0,Math.sqrt(3)*2/3],[-1,-Math.sqrt(3)/3],[1,-Math.sqrt(3)/3]]);break;
   case 'isosceles':poly([[0,1.19],[-.72,-.78],[.72,-.78]]);break;
   case 'circle':shape.absarc(0,0,r*.98,0,Math.PI*2);break;
   case 'semicircle':shape.moveTo(r,-.10);shape.absarc(0,-.10,r,0,Math.PI);shape.closePath();break;
   case 'quadrilateral':poly([[-.90,.76],[1.02,.98],[.68,-.81],[-1.13,-.43]]);break;
  }
  const support=box(.77,.60,.06,material(0x263b44),x,y,-.59);g.add(support);
  const geo=new T.ExtrudeGeometry(shape,{depth:.031,bevelEnabled:true,bevelSize:.008,bevelThickness:.007,bevelSegments:2,curveSegments:48});
  const face=new T.MeshStandardMaterial({color:[0xe7b472,0x69b6bc,0xb8c593,0xbe8c6c,0xaeb2d6,0x84b4a2,0xd8b66b][i],roughness:.56,metalness:.13});
  const rim=new T.MeshStandardMaterial({color:0x947341,roughness:.38,metalness:.53});
  const sample=new T.Mesh(geo,[face,rim]);sample.position.set(x,y,-.55);g.add(sample);
 }
 shapes.forEach(model);
 const slots=shapes.map((s,i)=>screen(g,.77,.44,xs[i],1.42,-.53,(c,w,h)=>text(c,'Name hier',w/2,h/2,h*.21,'#a4bec7')));
 const draw=()=>countLine(heading,'Ordne jeder Fläche die richtige Namenstafel zu.',done.size,7);draw();
 fresh(ctx,'tutorial-shape-labels',()=>shuffle(TUTORIAL_SHAPES),TUTORIAL_SHAPES).forEach((spec,i)=>cards.push(plaque(ctx,g,{id:spec.id,label:spec.label,x:xs[i],width:.76,height:.42,
  active:()=>!locked&&allowed(ctx,'shapes'),grab(c){const old=assigned.indexOf(c);if(old>=0)assigned[old]=null;done.delete(c.id);draw();},place(c){
   const k=targetIndex(e,g,xs,{y:1.56,dy:.46,dx:.39});
   if(k<0)return undefined;
   if(assigned[k]||!c.mount(V(xs[k],1.42,-.415))){ctx.feedback('Der Platz ist besetzt oder blockiert.');return false;}
   assigned[k]=c;done.add(c.id);draw();
   if(assigned.every(Boolean)){
    if(assigned.every((v,i)=>v.id===shapes[i].id)){locked=true;cards.forEach(c=>c.lock());ctx.done('shapes');}
    else{ctx.feedback('Die Zuordnung stimmt noch nicht. Prüfe alle Flächen.');e.audio.play('error');}
   }return true;
  }})));
 return {g,cards,shapes,done,slots,assigned};
}
export function buildTutorial(ctx){
 const numbers=numbersStation(ctx),bodies=bodiesStation(ctx),shapes=shapesStation(ctx);
 const mental=tableScale(ctx,workbench(ctx.engine,...(ctx.tutorialLayout?.mental||[6.25,3.65,-Math.PI/2]),'BALKENWAAGE',5.20));
 const liquid=tableWater(ctx,workbench(ctx.engine,...(ctx.tutorialLayout?.liquid||[-4.40,-7,0]),'WASSERWERK',4.65));
 const tangram=buildTangram(ctx,{figure:'square',center:ctx.tutorialLayout?.tangram||[-2.4,0]});
 const soma=buildSoma(ctx,{figure:'cube',center:ctx.tutorialLayout?.soma||[2.15,0],compact:true});
 const e=ctx.engine;e.camera.position.set(0,1.7,4.35);e.yaw=Math.PI;e.pitch=.02;e.applyView();
 return {numbers,bodies,shapes,mental,liquid,soma,tangram};
}
