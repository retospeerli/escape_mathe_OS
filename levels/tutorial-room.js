import {apparatus,backing,docks,T,V,box,material,label,polyMesh,palette,visual,staticBody,shuffle} from '../core/spatial-station-tutorial-v080.js';
import {fractionOrder,balance} from './spatial-machines-tutorial-v080.js';
import {liquidStation} from './liquid-lab-tutorial-v080.js';
import {buildSoma} from './soma-room.js';
import {buildTangram} from './tangram-room.js';
import {rand} from '../core/run-variation.js';
export const tutorialSteps=[
 {id:'video',name:'Beamer',instruction:'Gehe zum Beamer und klicke auf die Leinwand.'},
 {id:'pc',name:'PC-Recherche',instruction:'Gehe zum PC und suche im Mathe-Lexikon nach «Würfel».'},
 {id:'numbers',name:'Zahlen ordnen',instruction:'Greife die Zahlentafeln und setze sie aufsteigend in die Halterungen.'},
 {id:'bodies',name:'Körper benennen',instruction:'Setze alle sechs Körper vor die passenden Namen. Rechtsklick legt frei ab.'},
 {id:'shapes',name:'Flächen benennen',instruction:'Ordne die Namensplättchen den Formen zu. Eine komplette Zuordnung löst die Station automatisch.'},
 {id:'mental',name:'Balkenwaage',instruction:'Greife Gewichte und lege sie auf die freie Waagschale, bis der Balken waagrecht steht.'},
 {id:'mc',name:'Wasserwerk',instruction:'Wähle ein Gefäss und danach Hahn, Ausguss oder anderes Gefäss. Die Leuchtkreise zeigen Quelle und Ziel. Erreiche die grüne Füllmarke.'},
 {id:'tangram',name:'Tangram',instruction:'Lege alle sieben Tangramteile in den Quadrat-Umriss. Die grüne Vorschau zeigt, wo ein Teil einrasten kann. Teile bleiben beweglich.'},
 {id:'soma',name:'SOMA-Würfel',instruction:'Baue den SOMA-Würfel in der Raummitte. Greife und bewege Teile mit der Maus, drehe mit Q/E, R/F, T/G. Links einrasten, rechts frei ablegen.'}
];
export const TUTORIAL_NUMBERS=[1740200,1005740,2004010,1075004,1705400];
export const TUTORIAL_BODIES=[
 {id:'cube',name:'Würfel',color:0xe35447},{id:'cuboid',name:'Quader',color:0x30b877},{id:'sphere',name:'Kugel',color:0x469fe9},{id:'cylinder',name:'Zylinder',color:0xebc63e},{id:'cone',name:'Kegel',color:0xb86ce7},{id:'pyramid',name:'Pyramide',color:0xf08e39}
];
export const TUTORIAL_SHAPES=[
 {id:'rectangle',label:'Rechteck'},{id:'square',label:'Quadrat'},{id:'equilateral',label:'Gleichseitiges Dreieck'},{id:'isosceles',label:'Gleichschenkliges Dreieck'},{id:'circle',label:'Kreis'},{id:'semicircle',label:'Halbkreis'},{id:'quadrilateral',label:'Beliebiges Viereck'}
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
function bodies(a){
 const spec=a.ctx.fresh?.('body-shapes',()=>shuffle(TUTORIAL_BODIES))||shuffle(TUTORIAL_BODIES);backing(a,3.85,1.70,1.60);
 const xs=spec.map((_,i)=>(i-2.5)*.60),slots=spec.map((s,i)=>({p:[xs[i],1.81,.30],w:.52,h:.50,caption:s.name,v:s.id}));
 const list=shuffle(spec),pieces=list.map((s,i)=>{
  const mesh=makeBody(s.id,s.color);mesh.scale.setScalar(.64);
  return {value:s.id,home:[xs[i],.82,.44],mesh,w:.50,h:.50,depth:.44,name:s.name};
 });
 return docks(a,{slots,pieces,slotWidth:.52,slotHeight:.50,slotDepth:.43,validate:ps=>ps.every((p,i)=>p&&p.value===slots[i].v)});
}
function shapePoints(id){
 const circle=(n=40,half=false)=>Array.from({length:n+1},(_,i)=>{const t=i/n*(half?Math.PI:Math.PI*2);return [.20*Math.cos(t),.20*Math.sin(t)]});
 return {rectangle:[[-.23,-.13],[.23,-.13],[.23,.13],[-.23,.13]],square:[[-.17,-.17],[.17,-.17],[.17,.17],[-.17,.17]],equilateral:[[-.21,-.12],[.21,-.12],[0,.244]],isosceles:[[-.14,-.17],[.14,-.17],[0,.24]],circle:circle(),semicircle:circle(24,true),quadrilateral:[[-.21,-.13],[.13,-.20],[.21,.17],[-.16,.12]]}[id];
}
function shapes(a){
 backing(a,4.60,1.85,1.58);const spec=a.ctx.fresh?.('shape-order',()=>shuffle(TUTORIAL_SHAPES))||shuffle(TUTORIAL_SHAPES),xs=spec.map((_,i)=>(i-3)*.62);
 const slots=spec.map((s,i)=>{const m=polyMesh(shapePoints(s.id),.10,material(palette[i%6]));m.position.set(xs[i],2.02,.07);staticBody(a,m);return {p:[xs[i],1.53,.14],w:.55,h:.35,value:s.id};});
 const pieces=shuffle(spec).map((s,i)=>({value:s.id,home:[xs[i],.88,.33],w:.52,h:.30,mesh:box(.52,.30,.10,material(0xe8ede5)),caption:s.label,labelWidth:.50,labelHeight:.13,name:s.label}));
 return docks(a,{slots,pieces,slotWidth:.55,slotHeight:.35,validate:ps=>ps.every((p,i)=>p&&p.value===slots[i].value)});
}
export function buildTutorial(ctx){
 const h=ctx.engine.roomHalf,side=h-1.02;
 const n=apparatus(ctx,'numbers','Zahlen-Rangierbahn',[-side,0,3.5,Math.PI/2]),b=apparatus(ctx,'bodies','Körper-Regal',[-side,0,-2.2,Math.PI/2]),s=apparatus(ctx,'shapes','Formen-Werkstatt',[side,0,-2.7,-Math.PI/2]),m=apparatus(ctx,'mental','Balkenwaage',[side,0,3.4,-Math.PI/2]),w=apparatus(ctx,'mc','Wasserwerk',[-4.4,0,-h+1,0]);
 const numbers=fractionOrder(n,true),body=bodies(b),shape=shapes(s),mental=balance(m),unit=ctx.fresh?.('water',()=>[125,150,175,200][rand(0,3)])||125;
 const liquid=liquidStation(w,{spec:{capacities:[2*unit,4*unit],initial:[0,0],goals:[2*unit,null],mode:'tutorial'}});
 const tangram=buildTangram(ctx,{figure:'square',center:[-2.4,0]});
 const soma=buildSoma(ctx,{figure:'cube',center:[2.15,0],compact:true});
 const e=ctx.engine;e.camera.position.set(0,1.7,4.35);e.yaw=Math.PI;e.pitch=.02;e.applyView();
 return {numbers,bodies:body,shapes:shape,mental,liquid,tangram,soma};
}
