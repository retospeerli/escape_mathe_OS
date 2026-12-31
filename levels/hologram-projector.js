import * as T from '../vendor/three.module.min.js';
import {PLANAR_NAMES,makePlanarModel,drawPlanarCard} from './planar-holograms.js';
import {BODY_NAMES,POLYHEDRA,getNetModels,polyGeometry,foldNet} from './hologram-nets.js';
import {V,ghost,decor,glow,mesh,ring,label,lightMat,studioMap,ghostCarry,hologramMaterial,coneMaterial,coneSparks,batchDecor} from './hologram-visuals.js';
const TAU=2*Math.PI,PI=Math.PI,clamp=T.MathUtils.clamp,ease=t=>t*t*(3-2*t);
const COLORS=[0x24e4ff,0x32f9c7,0xffcf4b,0xe16bfa,0x549aff,0x89ffe0];
const R=.86,CYL_H=1.95,CONE_H=1.9,SLANT=Math.hypot(R,CONE_H);
const KINDS=Object.keys(BODY_NAMES);
const solidGeo=kind=>POLYHEDRA[kind]?polyGeometry(kind):kind==='cylinder'?new T.CylinderGeometry(R,R,CYL_H,48):kind==='cone'?new T.ConeGeometry(R,CONE_H,48):new T.SphereGeometry(1,48,32);
function boundary(points,color,closed=true){
 const g=new T.BufferGeometry().setFromPoints(closed?[...points,points[0]]:points),l=glow(decor(new T.Line(g,new T.LineBasicMaterial({color,transparent:true,opacity:.93,toneMapped:false,depthWrite:false,blending:T.AdditiveBlending}))));return l;
}
function polygonMesh(points,material,color){
 const g=new T.BufferGeometry(),positions=[];
 for(let i=1;i<points.length-1;i++)for(const j of [0,i,i+1])positions.push(...points[j].toArray());
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.computeVertexNormals();
 const a=ghost(new T.Group()),f=glow(mesh(g,material));a.add(f,boundary(points,color));return a;
}
function disk(radius,material,color){
 const p=Array.from({length:64},(_,i)=>V(radius*Math.cos(TAU*i/64),radius*Math.sin(TAU*i/64),0));
 return polygonMesh(p,material,color);
}
// Wiederverwendbare parametrisierte Mantelfläche mit animierter Randlinie.
function paramSurface(nu,nv,material,color){
 const g=new T.BufferGeometry(),arr=new Float32Array((nu+1)*(nv+1)*3),indices=[];
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+nu+1;indices.push(a,a+1,b,a+1,b+1,b);}
 g.setAttribute('position',new T.BufferAttribute(arr,3).setUsage(T.DynamicDrawUsage));g.setIndex(indices);const m=glow(mesh(g,material));m.frustumCulled=false;
 const border=Array.from({length:2*(nu+nv)+1},()=>V()),edge=boundary(border,color,false);edge.frustumCulled=false;const root=new T.Group();root.add(m,edge);const scratch=V();g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();edge.geometry.computeBoundingBox();edge.geometry.computeBoundingSphere();
 function update(fn){
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){fn(i/nu,j/nv,scratch).toArray(arr,(j*(nu+1)+i)*3);}
  g.attributes.position.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();let k=0;
  for(let i=0;i<=nu;i++)fn(i/nu,0,border[k++]);
  for(let j=1;j<=nv;j++)fn(1,j/nv,border[k++]);
  for(let i=nu-1;i>=0;i--)fn(i/nu,1,border[k++]);
  for(let j=nv-1;j>=0;j--)fn(0,j/nv,border[k++]);
  const a=edge.geometry.attributes.position;for(let i=0;i<border.length;i++)a.setXYZ(i,border[i].x,border[i].y,border[i].z);a.needsUpdate=true;edge.geometry.computeBoundingBox();edge.geometry.computeBoundingSphere();
 }
 return {root,update};
}
function cylinderNet(materials){
 const root=new T.Group(),surf=paramSurface(64,8,materials[0],COLORS[0]);root.add(surf.root);
 const caps=[-1,1].map(sign=>{const pivot=new T.Group();pivot.position.y=sign*CYL_H/2;const face=disk(R,materials[sign===1?1:2],COLORS[sign===1?1:2]);face.position.y=sign*R;pivot.add(face);root.add(pivot);return {pivot,sign};});
 return {root,setProgress(p){const k=p/R;surf.update((u,v,out)=>{const s=(u-.5)*TAU*R,theta=s*k;return out.set(k<1e-7?s:Math.sin(theta)/k,(v-.5)*CYL_H,k<1e-7?0:(1-Math.cos(theta))/k);});for(const {pivot,sign} of caps)pivot.rotation.x=sign*p*PI/2;},extent:TAU*R};
}
function coneNet(materials){
 const root=new T.Group(),surf=paramSurface(64,20,materials[0],COLORS[0]);root.add(surf.root);
 const axis=V(1,0,0),capPoint=V();const cap=new T.Group(),face=disk(R,materials[2],COLORS[2]);face.position.y=R;cap.add(face);root.add(cap);
 return {root,setProgress(p){
  const beta=T.MathUtils.lerp(PI/2,Math.asin(R/SLANT),p),rot=PI/2*(1-p),az=PI*R/SLANT,sin=Math.sin(beta),cos=Math.cos(beta);
  const point=(u,v,out)=>{const l=v*SLANT,theta=(2*u-1)*az/sin;return out.set(l*sin*Math.sin(theta),l*cos,-l*sin*Math.cos(theta)).applyAxisAngle(axis,rot);};
  surf.update(point);cap.position.copy(point(.5,1,capPoint));cap.rotation.x=T.MathUtils.lerp(-PI/2,PI/2,p)+rot;
 },extent:Math.max(2*SLANT,SLANT+2*R)};
}
function sphereNet(materials){
 const root=new T.Group(),n=8,r=1,step=TAU/n,gores=[],folded=V();
 for(let i=0;i<n;i++){const item=paramSurface(8,40,materials[i%materials.length],COLORS[i%COLORS.length]);root.add(item.root);gores.push(item);}
 return {root,setProgress(p){gores.forEach((item,i)=>item.update((u,v,out)=>{
  const lat=(v-.5)*PI,offset=(u-.5)*step,lon=(i-(n-1)/2)*step+offset;
  // Flache Sinusstreifen: flächentreue Annäherung, KEIN exaktes Kugelnetz.
  out.set((i-(n-1)/2)*(step*r+.09)+r*offset*Math.cos(lat),r*lat,0);
  folded.set(r*Math.cos(lat)*Math.sin(lon),r*Math.sin(lat),r*Math.cos(lat)*Math.cos(lon));return out.lerp(folded,p);
 }));},extent:TAU+.7};
}
function disposeModel(root,shared){root.traverse(o=>{o.geometry?.dispose();if(o.material&&!shared.includes(o.material))o.material.dispose();});root.removeFromParent();}
export class HologramProjector{
 constructor(engine,{position=V(5.35,0,4.7),tableZ=7.45,tableX=position.x,table=true,scale=1,yaw=0,standalone=false,lesson=false}={}){
  this.engine=engine;this.pos=position.clone();this.time=0;this.elapsed=0;this.index=0;this.body=null;this.model=null;this.bodyItems=[];this.progress=1;this.scale=scale;this.standalone=standalone;this.lessonMode=lesson;this.hasTable=table;this.demoKind=null;
  const ceiling=(engine.roomLimits().max.y-position.y)/scale;this.coneHeight=Math.min(5.8,ceiling-.72);this.projectionY=.43+this.coneHeight*.49;this.fitHeight=2*Math.min(this.projectionY-.48,ceiling-this.projectionY-.30);this.modelCache=null;this.fitBounds=new T.Box3();this.fitPart=new T.Box3();this.fitInverse=new T.Matrix4();this.fitMatrix=new T.Matrix4();this.fitCenter=V();this.fitSize=V();
  const root=this.root=ghost(new T.Group());root.position.copy(position);root.rotation.y=yaw;root.scale.setScalar(scale);root.name='Hologramm-Projektor · Geometrische Körper';engine.add(root,{solid:false});
  this.env=studioMap();
  const steel=new T.MeshStandardMaterial({color:0x627681,metalness:.9,roughness:.2,envMap:this.env,envMapIntensity:1.25}),dark=new T.MeshStandardMaterial({color:0x122b36,metalness:.83,roughness:.28,envMap:this.env}),brass=new T.MeshStandardMaterial({color:0xb5975d,metalness:.85,roughness:.22,envMap:this.env});
  const base=decor(new T.Group());root.add(base);
  base.add(mesh(new T.CylinderGeometry(.8,.88,.16,72),dark,0,.082,0),mesh(new T.CylinderGeometry(.76,.8,.08,72),steel,0,.20,0),mesh(new T.CylinderGeometry(.45,.54,.12,64),brass,0,.30,0),mesh(new T.CylinderGeometry(.42,.43,.033,64),new T.MeshPhysicalMaterial({color:0x7ac7d9,metalness:.23,roughness:.075,clearcoat:1,envMap:this.env,emissive:0x073242}),0,.376,0));
  for(let i=0;i<12;i++){const a=i*TAU/12;base.add(mesh(new T.CylinderGeometry(.035,.035,.021,12),steel,.65*Math.cos(a),.249,.65*Math.sin(a)));}
  let ringMaterial;for(const [r,y] of [[.48,.342],[.68,.245],[.84,.13]]){const r0=ring(r,0x7deeff,.009);if(ringMaterial){r0.material.dispose();r0.material=ringMaterial;}else ringMaterial=r0.material;r0.position.y=y;base.add(r0);}
  this.target=ring(1.24,0x4eafff,.022);this.target.position.y=.035;root.add(this.target);this.target.visible=false;
  const subtle=ring(1.12,0x467a90,.008);subtle.position.y=.033;root.add(subtle);
  batchDecor(base);
  const coneMat=this.coneMat=coneMaterial(this.coneHeight),cone=this.cone=decor(mesh(new T.CylinderGeometry(1.92,.34,this.coneHeight,64,1,true),coneMat,0,.39+this.coneHeight/2,0));cone.renderOrder=2;root.add(cone);
  this.sparks=coneSparks(this.coneHeight,.34,1.92,96);root.add(this.sparks.points);
  this.materials=COLORS.map(hologramMaterial);
  // compileAsync traversiert auch unsichtbare Meshes. Shader vor dem ersten Einlegen vorwärmen.
  this.shaderPrewarm=decor(mesh(new T.PlaneGeometry(.01,.01),this.materials[0]));this.shaderPrewarm.visible=false;root.add(this.shaderPrewarm);
  // Einmal beim Aufbau berechnen; beim Wechseln des Körpers kein Rechenstopp.
  for(const kind of Object.keys(POLYHEDRA))getNetModels(kind);
  this.display=ghost(new T.Group());this.display.name='Greifbares Körpernetz';this.display.position.set(0,this.projectionY,0);this.display.rotation.y=Math.PI;root.add(this.display);
  engine.register(this.display,{solid:false,interactive:true,hoverHint:'Netz greifen · Körper aus der Projektion nehmen',onClick:()=>this.retrieve()});
  this.info=label(root,3.1,.44,0,.53,-1.36,['KÖRPERNETZE','Körper vom Tisch in den Lichtkegel legen.'],{dark:true});this.info.mesh.rotation.y=Math.PI;
  if(table)this.makeTable(tableZ,steel,dark,brass,tableX);
  if(standalone&&!lesson)this.addPreviewControl();
  this.setInfo();
 }
 makeTable(z,steel,dark,brass,x0=this.pos.x){
  const e=this.engine,g=ghost(new T.Group());g.name='Körperlabor · Werkbank';g.position.set(x0,0,z);e.add(g,{solid:false});const staticParts=decor(new T.Group());g.add(staticParts);
  const oak=new T.MeshStandardMaterial({color:0x77553a,roughness:.46,metalness:.06,envMap:this.env});
  // Schichtplatte, Metallrahmen, eingelassene Holzleisten und verschraubte Füsse.
  staticParts.add(mesh(new T.BoxGeometry(4.45,.13,1.9),oak,0,.88,0),mesh(new T.BoxGeometry(4.52,.05,1.97),dark,0,.79,0));
  for(const x of [-2.08,2.08])for(const zz of [-.78,.78]){
   staticParts.add(mesh(new T.BoxGeometry(.13,.76,.13),steel,x,.38,zz),mesh(new T.BoxGeometry(.24,.06,.24),dark,x,.035,zz),mesh(new T.CylinderGeometry(.029,.029,.025,12),brass,x,.952,zz));
  }
  for(const zz of [-.9,.9])staticParts.add(mesh(new T.BoxGeometry(4.39,.035,.055),brass,0,.952,zz));
  staticParts.add(mesh(new T.BoxGeometry(4.19,.08,.1),dark,0,.23,.72));
  const rack=label(g,4.35,.48,0,1.67,.97,['KÖRPER-SORTIMENT','Körper aufnehmen, in die Projektion legen, Netz zum Herausnehmen anklicken.']);rack.mesh.rotation.y=Math.PI;
  for(let i=0;i<KINDS.length;i++){
   const kind=KINDS[i],x=(i%4-1.5)*1.03,zz=i<4?-.43:.43;
   const lift=i<4?0:.24;if(lift)staticParts.add(mesh(new T.CylinderGeometry(.35,.38,lift,48),steel,x,.95+lift/2,zz));
   const pad=mesh(new T.CylinderGeometry(.38,.38,.028,48),dark,x,.963+lift,zz);staticParts.add(pad);const trim=ring(.37,0x7b9799,.007);trim.position.set(x,.981+lift,zz);staticParts.add(trim);
   const name=label(g,.96,.17,x,.989+lift,zz+.34,[BODY_NAMES[kind]],{dark:true});name.mesh.rotation.x=-PI/2;name.mesh.rotation.z=PI;
   const geom=solidGeo(kind);geom.computeBoundingBox();const c=geom.boundingBox.getCenter(V());geom.translate(-c.x,-c.y,-c.z);geom.computeBoundingBox();const max=geom.boundingBox.getSize(V());geom.scale(.60/max.x,.60/max.x,.60/max.x);geom.computeBoundingBox();const size=geom.boundingBox.getSize(V());
   const body=ghost(new T.Group());body.name=BODY_NAMES[kind];const mat=new T.MeshPhysicalMaterial({color:COLORS[i%COLORS.length],metalness:.45,roughness:.27,clearcoat:.52,envMap:this.env,envMapIntensity:1.25});
   const m=mesh(geom,mat);body.add(m);if(POLYHEDRA[kind])body.add(decor(new T.LineSegments(new T.EdgesGeometry(geom),new T.LineBasicMaterial({color:0xd1e2e6,transparent:true,opacity:.5}))));
   e.add(body,{solid:false});const home=V(x0+x,.986+lift+size.y/2,z+zz);body.position.copy(home);
   const item={kind,body,home,homeQ:body.quaternion.clone(),height:size.y,carry:null};
   item.carry=ghostCarry(e,body,{boundsMesh:m,hint:BODY_NAMES[kind]+' aufnehmen',step:45,release:()=>this.place(item)});
   this.bodyItems.push(item);
  }
  batchDecor(staticParts);
 }
 // Existing models can be borrowed only after their original task is solved.
 addExistingBody(body,kind,available){
  const e=this.engine,o=e.objects.get(body);if(!o||!(BODY_NAMES[kind]||PLANAR_NAMES[kind]))return null;
  const oldGrab=o.onGrab;
  const item={kind,body,external:true,home:null,homeQ:null,loaned:false,available,carry:{grab(){e.select(body);e.grab(body);},update(){}}};
  // Vor dem Abschluss werden keinerlei Ablege-, Fall- oder Drehhandler
  // verändert. Erst die abgeschlossene Station aktiviert den Leihmodus.
  const enable=()=>{
   if(item.home||!available())return;
   item.home=body.position.clone();item.homeQ=body.quaternion.clone();
   o.onGrab=()=>{item.loaned=true;return true;};
   o.isMounted=()=>!item.loaned||this.body===item;
   o.onHeldPlace=()=>this.place(item);
   o.onCancelCarry=()=>this.returnToTable(item);
   o.onCarryLost=()=>this.returnToTable(item);
   o.onDrop=()=>{if(this.returnToTable(item))e.falling.delete(body);};
  };
  item.remember=enable;
  o.onGrab=(...args)=>{if(!available())return oldGrab?.(...args);enable();item.loaned=true;return true;};
  this.bodyItems.push(item);return item;
 }
 // Sieben ebene Figuren und drei Lehrsatzkarten auf einem eigenen Lesepult.
 // Die Pultgruppe ist wie der Projektor selbst nicht kollidierbar.
 makeTheoremCards(x,z){
  this.hasPlanarCards=true;
  const e=this.engine,g=ghost(new T.Group());g.name='Planimetrie · Lehrsatzkarten';g.position.set(x,0,z);e.add(g,{solid:false});
  const metal=new T.MeshStandardMaterial({color:0x344b58,metalness:.78,roughness:.29,envMap:this.env}),wood=new T.MeshStandardMaterial({color:0x846344,roughness:.48,envMap:this.env});
  const tray=decor(new T.Group());g.add(tray);tray.add(mesh(new T.CylinderGeometry(.47,.57,.075,48),metal,-1.65,.04,0),mesh(new T.CylinderGeometry(.065,.13,.97,32),metal,-1.65,.52,0),mesh(new T.CylinderGeometry(.47,.57,.075,48),metal,1.65,.04,0),mesh(new T.CylinderGeometry(.065,.13,.97,32),metal,1.65,.52,0),mesh(new T.BoxGeometry(4.85,.055,1.48),wood,0,1.02,0));
  batchDecor(tray);
  const title=label(g,4.6,.24,0,1.63,.80,['FLÄCHEN & LEHRSÄTZE · Karte in Lichtkegel legen']);title.mesh.rotation.y=Math.PI;
  Object.keys(PLANAR_NAMES).forEach((kind,i)=>{
   const body=ghost(new T.Group());body.name=PLANAR_NAMES[kind];const c=document.createElement('canvas');c.width=512;c.height=384;const d=c.getContext('2d');drawPlanarCard(d,512,300,kind);d.fillStyle='#edf4eb';d.fillRect(0,300,512,84);d.fillStyle='#17384a';d.font='600 35px system-ui';d.textAlign='center';d.textBaseline='middle';d.fillText(PLANAR_NAMES[kind],256,342,492);
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
   const geo=new T.PlaneGeometry(.81,.61),mat=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,toneMapped:false});const card=mesh(geo,mat);body.add(card);card.rotation.x=-Math.PI/2;card.rotation.z=Math.PI;
   const home=V(x+(i%5-2)*.91,1.057,z+(i<5?-.37:.37));body.position.copy(home);e.add(body,{solid:false});
   const item={kind,body,home,homeQ:body.quaternion.clone(),carry:null,cardTexture:tex};
   item.carry=ghostCarry(e,body,{boundsMesh:card,hint:PLANAR_NAMES[kind]+' aufnehmen',step:45,release:()=>this.place(item)});this.bodyItems.push(item);
  });this.setInfo();
 }
 addPreviewControl(){
  const p=label(this.root,2.58,.44,0,1.0,-1.27,['Würfelnetz ansehen','Anklicken · öffnen / schliessen']);p.mesh.rotation.y=Math.PI;
  const hit=ghost(mesh(new T.PlaneGeometry(2.58,.44),new T.MeshBasicMaterial({transparent:true,opacity:0,colorWrite:false,depthWrite:false,side:T.DoubleSide}),0,1.0,-1.29));this.root.add(hit);
  this.engine.register(hit,{solid:false,interactive:true,hoverHint:'Würfelnetz ansehen / beenden',onClick:()=>this.demoKind?this.stopPreview():this.previewNet('cube')});
 }
 previewNet(kind='cube'){
  if(this.body||!BODY_NAMES[kind])return false;this.demoKind=kind;this.index=0;this.elapsed=0;this.createModel();this.setFoldingProgress(1);this.setInfo();return true;
 }
 stopPreview(){if(!this.demoKind)return;this.demoKind=null;this.clearModel();this.setInfo();}
 inProjector(item){const p=item.body.position;return Math.hypot(p.x-this.pos.x,p.z-this.pos.z)<1.40*this.scale&&p.y>.23*this.scale&&p.y<3.7*this.scale;}
 place(item){
  this.target.visible=false;
  if(this.inProjector(item)){
   if(this.body&&this.body!==item&&!this.returnToTable(this.body))return false;
   this.activate(item);return true;
  }return this.returnToTable(item);
 }
 returnToTable(item){
  const wasVisible=item.body.visible;item.body.visible=true;
  if(item.external){
   if(!item.home||!this.engine.tryPose(item.body,item.home,item.homeQ)){item.body.visible=wasVisible;return false;}
   item.loaned=false;this.engine.falling.delete(item.body);
  }else{item.body.position.copy(item.home);item.body.quaternion.copy(item.homeQ);}
  if(this.body===item){this.body=null;this.clearModel();this.setInfo();}
  return true;
 }
 activate(item){
  this.demoKind=null;this.body=item;item.body.visible=false;this.index=0;this.elapsed=0;this.createModel();this.setFoldingProgress(1);this.setInfo();this.engine.audio.play('confirm');
 }
 retrieve(){
  if(!this.body){if(this.demoKind)this.stopPreview();return;}
  if(this.engine.held)return;
  const item=this.body,e=this.engine;e.setRay();
  const oldP=item.body.position.clone(),oldQ=item.body.quaternion.clone();
  item.body.visible=true;
  const goal=e.ray.ray.at(Math.min(1.3,e.interactionReach-.35),V());
  if(item.external){
   let ok=false;
   for(const offset of [V(),V(0,.22,0),V(.22,.12,0),V(-.22,.12,0)]){
    if(e.tryPose(item.body,goal.clone().add(offset),item.homeQ)){ok=true;break;}
   }
   if(!ok){item.body.position.copy(oldP);item.body.quaternion.copy(oldQ);item.body.visible=false;return;}
  }else{item.body.position.copy(goal);item.body.quaternion.copy(item.homeQ);}
  this.clearModel();this.body=null;item.carry.grab();
  if(e.held!==item.body){if(!this.returnToTable(item)){item.body.position.copy(oldP);item.body.quaternion.copy(oldQ);this.activate(item);}}
  this.setInfo();
 }
 clearModel(){
  if(this.model?.planar){this.model.dispose();this.model=null;return;}
  if(this.modelCache){for(const model of this.modelCache.models)disposeModel(model.root,this.materials);this.modelCache=null;}else if(this.model)disposeModel(this.model.root,this.materials);this.model=null;
 }
 createModel(){
  const kind=this.body?.kind||this.demoKind;
  if(PLANAR_NAMES[kind]){this.clearModel();this.total=1;this.display.rotation.set(0,Math.PI,0);this.model=makePlanarModel(kind,Math.min(5.3,this.fitHeight*1.6),Math.min(3.31,this.fitHeight));this.display.add(this.model.root);return;}
  // Build the entire current body's net family on user activation: the timed
  // transitions only switch cached roots, never allocate Three objects.
  if(!this.modelCache||this.modelCache.kind!==kind){
   this.clearModel();const defs=getNetModels(kind);let models;
   if(defs.length){const extent=Math.max(...defs.map(d=>d.extent));models=defs.map(def=>({...foldNet(def,(poly,i)=>polygonMesh(poly,this.materials[i%COLORS.length],COLORS[i%COLORS.length])),extent}));}
   else models=[kind==='cylinder'?cylinderNet(this.materials):kind==='cone'?coneNet(this.materials):sphereNet(this.materials)];
   this.modelCache={kind,models};
  }
  this.model?.root.removeFromParent();this.total=this.modelCache.models.length;this.model=this.modelCache.models[this.index%this.total];this.display.add(this.model.root);
 }
 setInfo(){
  const kind=this.body?.kind||this.demoKind;
  if(!kind){
   this.setLessonInfo(this.lessonMode?'ZAHLENPROJEKTION':'GEOMETRIE-HOLOGRAMM',this.lessonMode?'Löse die Aufgabe an der Glastafel.':this.standalone?'Würfelnetz an der Basis starten.':this.externalTutorial?'Nach der Zuordnung Körper oder Bildkarten hineinlegen.':this.hasPlanarCards?'Körper oder Bildkarte in den Lichtkegel legen.':'Körper vom Tisch in den Lichtkegel legen.');return;
  }
  if(PLANAR_NAMES[kind]){this.setLessonInfo(PLANAR_NAMES[kind],'Anklicken, um die Bildkarte herauszunehmen.');return;}
  const desc=kind==='sphere'?'Kein exaktes ebenes Netz · Streifen-Annäherung':kind==='cone'?'Mantelsektor + Grundkreis':kind==='cylinder'?'Mantelrechteck + zwei Kreise':`Netz ${this.index+1} / ${this.total} · Anklicken zum Herausnehmen`;
  this.setLessonInfo(BODY_NAMES[kind],desc);
 }
 setLessonInfo(title,subtitle){const key=title+"|"+subtitle;if(this.infoKey!==key){this.infoKey=key;this.info.set([title,subtitle]);}}
 setFoldingProgress(p){
  if(!this.model||this.model.planar)return;this.progress=clamp(p,0,1);this.model.setProgress(this.progress);
  this.display.rotation.set(-.22*this.progress,Math.PI+.38*this.progress,0);this.display.updateWorldMatrix(true,false);
  const r=this.model.root;r.position.set(0,0,0);r.scale.setScalar(1);r.updateMatrixWorld(true);
  const inv=this.fitInverse.copy(this.display.matrixWorld).invert(),b=this.fitBounds.makeEmpty();
  r.traverse(o=>{if(!o.geometry)return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();this.fitMatrix.multiplyMatrices(inv,o.matrixWorld);this.fitPart.copy(o.geometry.boundingBox).applyMatrix4(this.fitMatrix);b.union(this.fitPart);});
  if(!b.isEmpty()){
   // Uniform, smooth display magnification (mathematical shape / fold timing
   // unchanged). Fit expanded nets inside the room while greatly enlarging
   // the folded solids. No stretching of any individual face.
   const size=b.getSize(this.fitSize),openScale=Math.min(1.22,5.2/this.model.extent),desired=T.MathUtils.lerp(openScale,1.28,ease(this.progress));
   const zoom=Math.min(desired,5.5/Math.max(.001,size.x),this.fitHeight/Math.max(.001,size.y),4.3/Math.max(.001,size.z));
   const stableZoom=Math.floor((zoom+1e-9)*1e6)/1e6;r.scale.setScalar(stableZoom);r.position.copy(b.getCenter(this.fitCenter)).multiplyScalar(-stableZoom);
  }
 }
 update(dt){
  this.time+=dt;this.coneMat.uniforms.uTime.value=this.time;this.sparks.mat.uniforms.uTime.value=this.time;for(const m of this.materials)m.uniforms.uTime.value=this.time;
  for(const b of this.bodyItems){if(b.external&&b.available()&&!b.home)b.remember();b.carry.update(dt);}
  const held=this.bodyItems.find(i=>i.body===this.engine.held);this.target.visible=!!held&&this.inProjector(held);
  if(!this.model)return;this.elapsed+=dt;
  if(this.model.planar){this.model.update(this.elapsed);return;}
  // Start geschlossen; öffnen, flaches Netz betrachten, wieder
  // schliessen. Der nächste Schnitt wird erst am geschlossenen Körper
  // gewählt, sodass weder Lage noch Grösse des Körpers springen.
  let changed=false;
  if(this.elapsed>=10){const cycles=Math.floor(this.elapsed/10);this.elapsed-=10*cycles;this.index=(this.index+cycles)%this.total;
   if(this.total>1){this.createModel();changed=true;}this.setInfo();
  }
  let p=1,t=this.elapsed;
  if(t<1.6)p=1;
  else if(t<4.0)p=1-ease((t-1.6)/2.4);
  else if(t<6.0)p=0;
  else if(t<8.4)p=ease((t-6.0)/2.4);
  if(changed||Math.abs(this.progress-p)>1e-6)this.setFoldingProgress(p);
 }
 dispose(){this.clearModel();for(const item of this.bodyItems)item.cardTexture?.dispose();this.shaderPrewarm.geometry.dispose();this.sparks.dispose();this.materials.forEach(m=>m.dispose());this.env.dispose();}
}
