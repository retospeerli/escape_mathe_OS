// Shared warm classroom appearance. The shell, table collision envelopes and registered
// geometry stay in place; all extra architectural details are visual only.
import * as T from '../vendor/three.module.min.js';
import {V,screen,panel,text} from './stations3d.js';
import {Batch,instanced,lock,mergeGeometries} from '../levels/exam-architecture.js';
import {schoolMaps,schoolMaterial,schoolEnvironment,panoramaBackdrop} from './schoolroom-materials.js';
import {profile,trim,steelBench,aluminiumHandle,doorDetails} from './classroom-details.js';

// Retained API names for the existing station modules.
export const cleanMaps=schoolMaps,cleanMaterial=schoolMaterial;
let shared;
export function cleanMaterials(){
 if(!shared)shared={
  work:cleanMaterial('work'),steel:cleanMaterial('steel'),edge:cleanMaterial('dark'),beech:cleanMaterial('beech'),door:cleanMaterial('door'),
  pearl:new T.MeshStandardMaterial({color:0xd5cabb,metalness:.08,roughness:.44}),
  chrome:new T.MeshStandardMaterial({color:0xd8e4eb,metalness:.9,roughness:.2,envMapIntensity:1.3}),
  cyan:new T.MeshStandardMaterial({color:0x27bfd8,emissive:0x00d8ff,emissiveIntensity:1.1,roughness:.34}),
  lamp:new T.MeshStandardMaterial({color:0xfff3dc,emissive:0xffecd0,emissiveIntensity:.72,roughness:.85}),
  glass:new T.MeshPhysicalMaterial({color:0xffffff,transmission:0,transparent:true,opacity:.22,roughness:.05,metalness:.1,clearcoat:.95,clearcoatRoughness:.05,depthWrite:false,forceSinglePass:true,side:T.FrontSide,envMapIntensity:1.35})
 };return shared;
}
export const visualOnly=o=>{o.castShadow=false;o.userData.noCollider=true;o.userData.ignoreRay=true;return o;};
function visualRoot(parent){const group=visualOnly(new T.Group());parent.add(group);return group;}
function finishBatch(batch){const meshes=batch.finish();for(const m of meshes){visualOnly(m);m.receiveShadow=true;}return meshes;}
function boxBatch(batch,m,w,h,d,x,y,z,rz=0){batch.add(new T.BoxGeometry(w,h,d),m,x,y,z,0,0,rz);}
export const INK='#303b3a',MUTED='#58625b',PAPER='#f1ebdd';
export function cleanPanel(g,w,h,x,y,z,draw,bg=PAPER){
 const p=panel(g,w,h,x,y,z,draw,bg);p.mesh.material.toneMapped=false;return p;
}
export function cleanScreen(g,w,h,x,y,z,draw){
 // Preserve the original frame mesh, position, thickness and ray hit surface.
 const p=screen(g,w,h,x,y,z);
 p.frame.material=cleanMaterials().steel;p.frame.castShadow=false;
 // Repaint through the original API so repeated progress updates keep the same style.
 const render=p.render;p.render=(fn=draw)=>render((c,W,H)=>{
  c.fillStyle=PAPER;c.fillRect(0,0,W,H);
  const gr=c.createLinearGradient(0,0,0,H);if(gr){gr.addColorStop(0,'#f7f3e9');gr.addColorStop(1,'#e4dfd1');c.fillStyle=gr;c.fillRect(0,0,W,H);}
  c.fillStyle='#8e7658';c.fillRect(0,H-3,W,3);fn?.(c,W,H);
 });p.render();return p;
}
// Reusable cleanroom workbench skin. Original tabletop/legs and furniture
// collision geometry are never replaced or repositioned.
export function skinWorkbench(g,width){
 const M=cleanMaterials(),children=g.children.slice();g.userData.cleanroomBench=true;
 // The original 6 meshes are authoritative collision/ground geometry.
 for(const o of children.slice(0,6)){if(!o.isMesh)continue;o.material=new T.MeshBasicMaterial({visible:false,side:o.material.side});o.castShadow=false;}
 const title=children.find(o=>o.material?.map?.isTexture&&o.position.y===2.55);
 if(title){
  const c=title.material.map.image,p=c.getContext('2d'),w=title.userData.panelWidth||c.width,h=title.userData.panelHeight||c.height;
  p.setTransform?.(c.width/w,0,0,c.height/h,0,0);
  p.clearRect(0,0,w,h);p.fillStyle='#203743';p.fillRect(0,0,w,h);
  text(p,g.name,w/2,h*.48,h*.65,'#faf8ef','center',w*.96);title.material.map.needsUpdate=true;
 }
 const root=visualRoot(g),b=new Batch(root);root.userData.cleanroomTrim=true;
 steelBench(b,M,width,1.74,.8,-.02);
 finishBatch(b);return root;
}
// Only visual copies of static boards move. Keep the original geometry and
// ray/physics transforms unchanged (shape and number docks still use the original targets).
function mountPanelOnWall(o,parent,b,M,wallZ){
 const w=o.geometry.parameters.width,h=o.geometry.parameters.height;
 if(!(w>0&&h>0))return;
 const visible=o.material;if(visible.visible===false)return;
 const face=visualOnly(new T.Mesh(o.geometry.clone(),visible));
 face.position.copy(o.position);face.position.z=wallZ+.026;face.rotation.copy(o.rotation);
 face.name='Wandmontage · '+(o.name||'Display');parent.add(face);lock(face);
 o.material=new T.MeshBasicMaterial({visible:false});
 trim(b,M.steel,w+.032,h+.032,.024,o.position.x,o.position.y,wallZ+.012,0,0,0,.012);
}
function benchWallMount(engine,g){
 const M=cleanMaterials(),q=g.getWorldPosition(V()),half=engine.roomHalf,wallZ=-(half-.11-Math.max(Math.abs(q.x),Math.abs(q.z)));
 if(wallZ>-.7||wallZ<-1.15)return; // standalone test fixtures, not room-wall benches
 const name=g.name,root=visualRoot(g),batch=new Batch(root);
 root.name='Fest an der Wand montierte Anzeigen';root.userData.wallMounted=true;
 const children=g.children.slice(),isDock=name==='ZAHLEN ORDNEN'||name==='FLÄCHEN BENENNEN';
 // Docks keep their existing reach and snap locations. A low-profile
 // equipment channel, with closed returns and a wall plate, joins the
 // active surfaces continuously to the wall. No freestanding posts.
 if(isDock){
  const w=name==='ZAHLEN ORDNEN'?4.69:5.92,y=name==='ZAHLEN ORDNEN'?1.63:1.70,h=name==='ZAHLEN ORDNEN'?.66:1.18;
  const front=-.635,dep=front-wallZ;
  if(dep>.015){
   trim(batch,M.work,w,h,.025,0,y,wallZ+.013,0,0,0,.014);
   for(const side of [-1,1])trim(batch,M.steel,.028,h,dep,side*(w/2-.014),y,wallZ+dep/2,0,0,0,.009);
   for(const side of [-1,1])trim(batch,M.steel,w,.028,dep,0,y+side*(h/2-.014),wallZ+dep/2,0,0,0,.009);
   trim(batch,M.work,w-.04,h-.04,.025,0,y,front,0,0,0,.009);
  }
 }
 const sources=[];
 for(const o of children){
  if(o.isMesh&&o.geometry?.type==='PlaneGeometry'&&o.position.y>1.15&&o.material?.map&&o.material.visible!==false&&!engine.objects.has(o)){
   // Slot pictures and relation symbols stay at the original targets.
   if(isDock&&o.position.y<2.1)continue;
   // The PC monitor is mounted on its stand, not on the wall.
   if(name.includes('Recherche')||name.includes('Lernstation')){if(o.position.y<2.3)continue;}
   sources.push(o);
  }
  if(o.isGroup&&o.name==='Tief gesetzte, überlappungsfreie Waagenbeschriftung'){
   for(const child of o.children)if(child.isMesh&&child.geometry.type==='PlaneGeometry')sources.push(child);
  }
 }
 for(const o of sources){
  // Hide associated old visual frame, keeping its physics mesh in place.
  for(const f of children)if(f.isMesh&&f.geometry.type==='BoxGeometry'&&Math.abs(f.position.y-o.position.y)<.001&&Math.abs(f.position.x-o.position.x)<.001&&Math.abs(f.position.z-o.position.z+.064)<.01)f.material=new T.MeshBasicMaterial({visible:false});
  mountPanelOnWall(o,root,batch,M,wallZ);
 }
 // Status LEDs belong to the wall-mounted heading, not mid-air.
 for(const o of children)if(o.geometry?.type==='SphereGeometry'&&o.position.y>2.4&&o.userData.noCollider)o.position.z=wallZ+.055;
 finishBatch(batch);
}
// One 1024² atlas with seven individually fitted, high-contrast names.
export function shapeNameAtlas(g,shapes,xs,draw){
 const c=document.createElement('canvas');c.width=c.height=1024;const p=c.getContext('2d'),t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
 const w=512,h=256,material=new T.MeshBasicMaterial({map:t,toneMapped:false}),original=new T.MeshBasicMaterial({visible:false});
 const meshes=shapes.map((s,i)=>{
  const x=(i%2)*w,y=Math.floor(i/2)*h;
  p.save();p.translate(x,y);p.fillStyle='#f2eddf';p.fillRect(0,0,w,h);p.fillStyle='#9a805b';p.fillRect(0,h-6,w,6);draw(p,w,h,s.label,INK);p.restore();
  const m=new T.Mesh(new T.PlaneGeometry(.77,.48),original);
  const uv=m.geometry.attributes.uv;for(let j=0;j<uv.count;j++)uv.setXY(j,(x+2+uv.getX(j)*(w-4))/1024,1-(y+h-2-uv.getY(j)*(h-4))/1024);
  m.position.set(xs[i],1.98,-.53);m.userData.noCollider=true;g.add(m);lock(m);return m;
 });t.needsUpdate=true;
 const geos=meshes.map(m=>m.geometry.clone().applyMatrix4(m.matrix)),combined=mergeGeometries(geos);geos.forEach(g=>g.dispose());
 const atlas=visualOnly(new T.Mesh(combined,material));g.add(atlas);lock(atlas);return meshes;
}
export function holoPad(g,w,h,x,y,z){
 const p=screen(g,w,h,x,y,z);
 p.frame.material=cleanMaterials().steel;p.frame.castShadow=false;
 const original=p.mesh.material;
 const m=new T.ShaderMaterial({uniforms:{uTime:{value:0},uCorrect:{value:0}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
 varying vec2 vUv;uniform float uTime,uCorrect;
 void main(){
 vec2 a=abs(vUv-.5)*2.;float edge=max(a.x,a.y),pulse=.55+.45*sin(uTime*2.4);
 float corners=step(.83,edge)*step(.66,min(a.x,a.y))*(1.-smoothstep(.962,.985,edge));
 float border=(smoothstep(.84,.90,edge)-smoothstep(.915,.95,edge));
 float scan=.5+.5*sin(vUv.y*155.-uTime*2.);
 float wave=exp(-pow((edge-(1.-fract(uTime*.25)))*13.,2.));
 vec3 base=mix(vec3(.035,.16,.21),vec3(.02,.23,.13),uCorrect);
 vec3 signal=mix(vec3(0.,.83,1.),vec3(0.,.90,.46),uCorrect);
 float glow=mix((.17+.06*scan+.15*wave)*(.72+.28*pulse),.29,uCorrect);
 vec3 col=base+signal*(glow+border*.38+corners*.50);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,toneMapped:false});
 p.mesh.material=m;original.map?.dispose();original.dispose();
 const glass=visualOnly(new T.Mesh(new T.PlaneGeometry(w,h),cleanMaterials().glass));glass.position.set(x,y,z+.004);glass.renderOrder=2;g.add(glass);lock(glass);
 p.mesh.name='Holo-Ablagefeld';p.mesh.userData.holoPad=true;
 return {...p,show(t,correct){m.uniforms.uTime.value=t;m.uniforms.uCorrect.value=correct?1:0;}};
}
export function instrumentTag(g,caption,x,y,z,w,h=.115){
 const p=cleanPanel(g,w,h,x,y,z,(c,W,H)=>text(c,caption,W/2,H*.48,H*.57,INK,'center',W*.93),'#eaf3f6');
 p.mesh.rotation.x=-Math.PI*.31;visualOnly(p.mesh);lock(p.mesh);return p;
}

// Warm daylight PMREM is shared by all levels.
export const cleanEnvironment=schoolEnvironment;
function contactAO(engine,material,half){
 const c=document.createElement('canvas');c.width=c.height=1024;const p=c.getContext('2d');p.fillStyle='#fff';p.fillRect(0,0,1024,1024);
 // Dark contact strip at all four wall/floor junctions, and soft footprints.
 for(const [x0,y0,x1,y1,rx,ry,rw,rh] of [[0,0,25,0,0,0,25,1024],[1024,0,999,0,999,0,25,1024],[0,0,0,25,0,0,1024,25],[0,1024,0,999,0,999,1024,25]]){
  const g=p.createLinearGradient(x0,y0,x1,y1);if(!g)continue;g.addColorStop(0,'#747474');g.addColorStop(1,'#ffffff');p.fillStyle=g;p.fillRect(rx,ry,rw,rh);
 }
 engine.levelRoot.updateWorldMatrix(true,true);
 for(const g of engine.levelRoot.children.filter(o=>o.userData.cleanroomBench)){
  for(const leg of g.children.slice(1,5)){
   const q=leg.getWorldPosition(V()),x=(q.x/half*.5+.5)*1024,y=(q.z/half*.5+.5)*1024,r=1024*.31/(2*half);
   const grad=p.createRadialGradient(x,y,0,x,y,r);if(!grad)continue;grad.addColorStop(0,'rgba(28,40,47,.70)');grad.addColorStop(.48,'rgba(60,68,75,.39)');grad.addColorStop(1,'rgba(60,68,75,0)');p.fillStyle=grad;p.fillRect(x-r,y-r,2*r,2*r);
  }
 }
 const t=new T.CanvasTexture(c);t.flipY=false;t.colorSpace=T.NoColorSpace;
 material.onBeforeCompile=s=>{
  s.uniforms.uCleanContact={value:t};s.uniforms.uCleanHalf={value:half};
  s.vertexShader='varying vec3 vCleanWorld;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvCleanWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader='varying vec3 vCleanWorld;uniform sampler2D uCleanContact;uniform float uCleanHalf;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat contact=texture2D(uCleanContact,vCleanWorld.xz/(2.*uCleanHalf)+.5).r; diffuseColor.rgb*=mix(.65,1.,contact);');
 };material.customProgramCacheKey=()=> 'cleanroom-floor-contact-v1';return t;
}
function softLightMaterial(){
 return new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,uniforms:{},vertexShader:`
 varying vec2 vUv;varying vec3 vP,vN;void main(){vUv=uv;vec4 w=vec4(position,1.);
 #ifdef USE_INSTANCING
 w=instanceMatrix*w;
 #endif
 vP=(modelMatrix*w).xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,fragmentShader:`
 varying vec2 vUv;varying vec3 vP,vN;void main(){float f=abs(dot(normalize(vN),normalize(cameraPosition-vP)));float a=.025*smoothstep(.03,.25,vUv.y)*(1.-smoothstep(.68,1.,vUv.y))*smoothstep(.02,.32,f);gl_FragColor=vec4(.75,.89,1.,a);
 #include <colorspace_fragment>
 }`});
}
// Window furniture is placed against the existing wall. No player collision,
// raycast, room dimensions or door transforms are altered.
export function classroomWindows(root,{x=-13.89,zCenter=0,length=22,y=4.28,height=2.64,wallMaterial=null,wallSpan=28,ceiling=7.5}={}){
 const M=cleanMaterials(),b=new Batch(root),w=length,white=new T.MeshStandardMaterial({color:0xd9dbd8,roughness:.73}),frame=M.steel;
 // True visual opening in the wall; the original room boundaries remain.
 if(wallMaterial){
  const bottom=y-height/2,top=y+height/2,side=(wallSpan-w)/2;
  boxBatch(b,wallMaterial,.22,bottom,wallSpan,x-.11,bottom/2,zCenter);
  boxBatch(b,wallMaterial,.22,ceiling-top,wallSpan,x-.11,(ceiling+top)/2,zCenter);
  for(const sign of [-1,1])boxBatch(b,wallMaterial,.22,height,side,x-.11,y,zCenter+sign*(w/2+side/2));
 }
 root.add(panoramaBackdrop(x-.11,wallSpan,zCenter));
 // A continuous pane, not a picture. Frame has outer casing, inner sash,
 // rubber seals, glazing beads and operable-style handles.
 b.add(new T.PlaneGeometry(w-.05,height-.05),M.glass,x+.032,y,zCenter,0,Math.PI/2);
 const count=Math.max(3,Math.round(w/2.25)),bay=w/count;
 for(const yy of [y-height/2,y+height/2]){
  trim(b,M.edge,w+.13,.13,.15,x+.014,yy,zCenter,0,Math.PI/2);
  trim(b,frame,w+.10,.095,.12,x+.067,yy,zCenter,0,Math.PI/2);
  trim(b,M.chrome,w,.025,.025,x+.104,yy+(yy<y?.047:-.047),zCenter,0,Math.PI/2);
 }
 for(let i=0;i<=count;i++){
  const zz=zCenter-w/2+i*bay;
  trim(b,M.edge,.115,height+.13,.15,x+.014,y,zz,0,Math.PI/2);
  trim(b,frame,.078,height+.08,.13,x+.067,y,zz,0,Math.PI/2);
 }
 for(let i=0;i<count;i++){
  const zz=zCenter-w/2+(i+.5)*bay;
  for(const yy of [y-height/2+.085,y+height/2-.085])trim(b,frame,bay-.12,.036,.045,x+.112,yy,zz,0,Math.PI/2);
  for(const sign of [-1,1])trim(b,frame,.036,height-.21,.045,x+.112,y,zz+sign*(bay/2-.08),0,Math.PI/2);
  const matrix=new T.Matrix4().makeRotationY(Math.PI/2);matrix.setPosition(x+.135,y-.24,zz+bay/2-.14);
  aluminiumHandle(b.scope(matrix),M,0,0,0,Math.PI/2);
 }
 trim(b,M.beech,w+.24,.42,.052,x+.095,y-height/2-.035,zCenter,Math.PI/2,0,Math.PI/2,.023);
 const fins=[];for(let i=0;i<count;i++){
  const z=zCenter-w/2+(i+.5)*w/count;
  for(let k=0;k<12;k++)fins.push([x+.033,.39,z+(k-5.5)*.10,1,.65,.48,0,Math.PI/2,0]);
  for(const yy of [.14,.64])trim(b,white,1.31,.065,.085,x+.033,yy,z,0,Math.PI/2);
 }
 finishBatch(b);visualOnly(instanced(root,profile(.068,.68,.18,.025),white,fins));
}
function classroomBoard(b,M,x,z,y,w,h,ry){
 const chalk=new T.MeshStandardMaterial({color:0x344c40,roughness:.91});b.add(new T.PlaneGeometry(w,h),chalk,x,y,z,0,ry,0);
 const b2=new T.Object3D();b2.position.set(x,y,z);b2.rotation.y=ry;b2.updateMatrix();const q=b.scope(b2.matrix);
 for(const sy of [-1,1])boxBatch(q,M.beech,w+.12,.065,.065,0,sy*h/2,.035);
 for(const sx of [-1,1])boxBatch(q,M.beech,.065,h,.065,sx*w/2,0,.035);
 boxBatch(q,M.beech,w+.12,.03,.17,0,-h/2-.08,.06);
}
function skinCabinets(engine,root){
 const M=cleanMaterials(),half=engine.roomHalf;
 for(const station of engine.levelRoot.children.filter(o=>o.userData.wallApparatus)){
  const wallZ=-(half-.11-Math.max(Math.abs(station.position.x),Math.abs(station.position.z))),r=visualRoot(station),b=new Batch(r);
  r.name='Wandanschluss · Werkbank und Anzeigen';
  // Preserve every original collider and apparatus-local origin. Where a
  // work surface exists, its visible HPL top extends back to the wall.
  let hasBench=false;
  for(const g of station.children.slice()){
   const opt=engine.objects.get(g);if(!opt?.solid||opt.draggable||!g.isGroup)continue;
   const o=g.children.find(c=>c.isMesh&&c.geometry?.type==='BoxGeometry'&&c.geometry.parameters.width>=2.1&&c.geometry.parameters.depth>=.5),p=o?.geometry?.parameters;if(!p||o.geometry.type!=='BoxGeometry'||p.width<2.1)continue;
   const isPedestal=p.height>=.62&&p.height<=1.05&&p.depth>=.7&&Math.abs(o.position.y-p.height/2)<.04;
   const isShelf=p.height<=.15&&p.depth>=.5&&(Math.abs(o.position.y+p.height/2-.84)<.08||Math.abs(o.position.y+p.height/2-.70)<.015);
   if(!isPedestal&&!isShelf)continue;
   const front=o.position.z+p.depth/2,depth=front-wallZ;
   if(depth<=0)continue;
   o.material=new T.MeshBasicMaterial({visible:false,side:o.material.side});o.castShadow=false;
   steelBench(b,M,p.width,depth,isPedestal?p.height:o.position.y+p.height/2,(front+wallZ)/2);hasBench=true;
  }
  // The number-sequence screen includes real insertion targets. Its
  // existing face must remain at the exact same depth. Mount it as a
  // wall-fixed instrument panel using two lateral return profiles.
  const sequence=station.children.find(o=>o.isMesh&&o.geometry?.type==='PlaneGeometry'&&o.geometry.parameters.width===3.85&&o.geometry.parameters.height===.83);
  if(sequence){
   const w=3.87,low=1.33,high=2.47,cy=(low+high)/2,front=.125,dep=front-wallZ;
   trim(b,M.work,w,high-low,.024,0,cy,front,0,0,0,.012);
   trim(b,M.steel,w,high-low,.022,0,cy,wallZ+.012,0,0,0,.012);
   for(const side of [-1,1])trim(b,M.steel,.028,high-low,dep,side*(w/2-.014),cy,wallZ+dep/2,0,0,0,.009);
   for(const y of [low+.014,high-.014])trim(b,M.steel,w,.028,dep,0,y,wallZ+dep/2,0,0,0,.009);
  }
  // Mount instructions/title directly on the wall; controls and puzzle
  // surfaces are unchanged. Backing plates are tied to the wall by short,
  // horizontal edge returns, not tall posts.
  for(const o of station.children.slice()){
   if(o.isMesh&&o.userData.wallSign){
    if(o.position.y===2.58)o.position.y=2.76;
    mountPanelOnWall(o,r,b,M,wallZ);
   }
   if(o.isMesh&&o.userData.wallStatus){o.position.z=wallZ+.055;o.position.y=2.76;}
   if(!o.isGroup||!engine.objects.get(o)?.solid||o.children.length!==1)continue;
   const frame=o.children[0],p=frame.geometry?.parameters;
   if(frame.geometry?.type!=='BoxGeometry'||!p||p.width<2||p.height<.7||p.depth>.18)continue;
   const back=frame.position.z-p.depth/2,dep=back-wallZ;if(dep<=.03)continue;
   for(const side of [-1,1])trim(b,M.steel,.028,p.height,dep,frame.position.x+side*(p.width/2-.015),frame.position.y,wallZ+dep/2,0,0,0,.009);
   for(const side of [-1,1])trim(b,M.steel,p.width,.028,dep,frame.position.x,frame.position.y+side*(p.height/2-.014),wallZ+dep/2,0,0,0,.009);
  }
  finishBatch(b);
 }
}
function styleDoor(engine,root,hidden,remember,title){
 const M=cleanMaterials(),d=engine.door,old=d.children.slice(),leaf=old[0],p=leaf.geometry.parameters,w=p.width,h=p.height;
 for(const o of old){remember(o);o.material=hidden;o.castShadow=false;}
 const moving=visualRoot(d);moving.name='Furniertür mit echten Beschlägen';
 const mb=new Batch(moving);doorDetails(mb,M,w,h,leaf.position.x,engine.lockMaterial);finishBatch(mb);
 const b=new Batch(root),z=d.position.z-.18;
 // Hide only the old jambs, transom and duplicate signs; tunnel stays.
 for(const {object:o} of engine.portalParts){
  if(o===d||!o.isMesh)continue;const q=o.geometry.parameters;
  if(o===engine.sign.mesh||o===engine.roomStatus.mesh||Math.abs(o.position.z-z)<.20&&q.depth<=.32&&o.position.y>.6){remember(o);o.material=hidden;o.castShadow=false;}
 }
 const frameW=w+.04,top=h+.10;
 for(const side of [-1,1]){
  const x=side*(frameW/2+.105);
  trim(b,M.edge,.21,top+.08,.29,x,top/2,z,0,0,0,.005);
  trim(b,M.steel,.13,top+.04,.24,x,top/2,z+.016,0,0,0,.008);
  trim(b,M.beech,.064,top+.02,.055,x+side*.051,top/2,z+.143);
 }
 trim(b,M.edge,frameW+.42,.19,.29,0,top,z);
 trim(b,M.steel,frameW+.34,.12,.24,0,top+.015,z+.02);
 const c=document.createElement('canvas');c.width=1024;c.height=256;const ctx=c.getContext('2d');
 const gradient=ctx.createLinearGradient(0,0,0,256);gradient.addColorStop(0,'#e5e5dd');gradient.addColorStop(.48,'#b5b9b9');gradient.addColorStop(1,'#e0e3df');ctx.fillStyle=gradient;ctx.fillRect(0,0,1024,256);
 for(let i=0;i<256;i+=3){ctx.fillStyle=i%2?'rgba(255,255,255,.10)':'rgba(0,0,0,.08)';ctx.fillRect(0,i,1024,1);}
 const name=engine.levelNumber===0||!engine.levelNumber?'TUTORIAL':title||'LEVEL '+engine.levelNumber;
 text(ctx,name.toUpperCase(),512,128,name.length>26?65:92,'#27343a','center',958);
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;
 trim(b,M.steel,2.47,.50,.035,0,top+.41,z+.17,0,0,0,.012);
 b.add(new T.PlaneGeometry(2.42,.46),new T.MeshBasicMaterial({map:texture,toneMapped:false}),0,top+.41,z+.192);
 for(const x of [-1.17,1.17])b.cylinder(M.chrome,.015,.012,x,top+.41,z+.205,.015,Math.PI/2);
 finishBatch(b);
 return moving;
}
function classroomShelves(b,M,h,root){
 const folders=[];
 // High wall-mounted teaching shelves, outside reachable/interactive space.
 for(const center of [-h*.48,h*.48]){
  const x=h-.18,z=center,y=4.20,w=2.65;
  for(const k of [0,1,2]){
   const yy=y+k*.42;trim(b,M.work,w,.32,.026,x-.13,yy,z,Math.PI/2,0,Math.PI/2);
   for(const s of [-1,1])trim(b,M.steel,.045,.33,.045,x-.06,yy-.15,z+s*(w/2-.10));
  }
  for(const side of [-1,1])trim(b,M.steel,.045,1.10,.065,x,y+.36,z+side*(w/2-.07));
  for(const row of [0,1])for(let i=0;i<17;i++)if((i+row)%5!==4)folders.push([x-.16,y+.16+row*.42,z-w*.43+i*.115,1,1,1,0,-Math.PI/2,0]);
 }
 const books=visualOnly(instanced(root,profile(.095,.30,.23,.012),new T.MeshStandardMaterial({color:0xffffff,roughness:.67}),folders));
 const colors=[0x597480,0xb88b4e,0x58765d,0x9c5350,0xd9d3c4];for(let i=0;i<folders.length;i++)books.setColorAt(i,new T.Color(colors[i%colors.length]));books.instanceColor.needsUpdate=true;
}
function schoolProjector(root,media,h){
 if(!media?.projector)return;
 const M=cleanMaterials(),b=new Batch(root),o=media.projector;
 // Keep the clickable original body at the exact original location.
 o.material=M.pearl;const {x,y,z}=o.position;
 boxBatch(b,M.steel,.065,7.5-y-.12,.065,x,(7.5+y+.12)/2,z);
 boxBatch(b,M.beech,.32,.055,.24,x,7.44,z);
 b.cylinder(M.edge,.058,.035,x,y,z+.207,.058,Math.PI/2);
 b.cylinder(M.chrome,.036,.022,x,y,z+.23,.036,Math.PI/2);
 finishBatch(b);
 const end=V(0,2.45,h-.70),start=V(x,y,z+.24),d=end.clone().sub(start),cone=visualOnly(new T.Mesh(new T.CylinderGeometry(.065,1.22,d.length(),32,1,true),softLightMaterial()));
 cone.position.copy(start).addScaledVector(d,.5);cone.quaternion.setFromUnitVectors(V(0,1,0),d.clone().normalize().negate());root.add(cone);lock(cone);
}
export function applySchoolroom(engine,media=null,title=''){
 const r=engine.renderer,scene=engine.scene,h=engine.roomHalf,M=cleanMaterials(),root=visualRoot(engine.levelRoot);root.name='Schulzimmer Architektur · rein visuell';
 const snapshots=[],remember=o=>snapshots.push([o,o.material,o.castShadow,o.receiveShadow]);
 const oldEnv=scene.environment,oldBG=scene.background,oldHem=[engine.ambientLight.color.clone(),engine.ambientLight.groundColor.clone(),engine.ambientLight.intensity],oldLights=[engine.mainLight,engine.fillLight].map(o=>[o,o.visible,o.intensity]);
 const env=schoolEnvironment(r);if(env)scene.environment=env.texture;scene.background=new T.Color(0xddd3c2);
 const floor=schoolMaterial('floor',1024,[Math.max(1,Math.round(h/1.4)),Math.max(1,Math.round(h/1.4))]),contact=contactAO(engine,floor,h);
 const wall=schoolMaterial('wall',1024,[Math.max(2,Math.round(h/2)),2]),ceiling=schoolMaterial('ceiling',512,[Math.max(1,Math.round(h*1.6)),Math.max(1,Math.round(h*1.6))]);
 const hidden=new T.MeshBasicMaterial({visible:false});
 for(const o of engine.roomShell){
  remember(o);const p=o.geometry.parameters,y=o.position.y;
  if(o===engine.museumFloor){o.material=floor;o.castShadow=false;continue;}
  if(p.height>=3){o.material=o.position.x<-h+.01&&p.width<.3?hidden:wall;o.castShadow=false;continue;}
  if(y>7.5&&p.width>10){o.material=ceiling;o.castShadow=false;continue;}
  if(y>7){o.material=hidden;o.castShadow=false;continue;}
  o.material=M.edge;o.castShadow=false;
 }
 const movingDoor=styleDoor(engine,root,hidden,remember,title);
 const b=new Batch(root),panels=[],diffusers=[];
 for(let z=-h+3;z<h;z+=5.5)for(let x=-h+3;x<h;x+=5.5){panels.push([x,7.43,z,1,1,1,Math.PI/2,0,0]);for(const offset of [-.145,0,.145])diffusers.push([x,7.38,z+offset,1,1,1,Math.PI/2,0,0]);}
 visualOnly(instanced(root,profile(2.90,.53,.060,.025),M.steel,panels));
 visualOnly(instanced(root,profile(2.74,.125,.026,.018),M.lamp,diffusers));
 const shafts=[];for(let x=-h+5;x<h;x+=10)for(let z=-h+5;z<h;z+=10)shafts.push([x,6.42,z,1,1,1]);
 visualOnly(instanced(root,new T.CylinderGeometry(.29,1.08,1.89,16,1,true),softLightMaterial(),shafts));
 classroomWindows(root,{x:-h+.11,length:Math.max(8,h*1.65),y:4.72,height:2.64,wallMaterial:wall,wallSpan:2*h});
 classroomShelves(b,M,h,root);
 // Front wall: useful dark chalk contrast behind the holograms, screen
 // itself remains in its original position and fully interactive.
 for(const side of [-1,1]){const w=Math.min(7.35,h-3.5),x=side*Math.min(h-4.05,7.6);classroomBoard(b,M,x,h-.137,3.35,w,3.4,Math.PI);}
 // Neutral pin rail along the opposite wall, and a small switch beside door.
 trim(b,M.beech,Math.max(6,h*1.58),.18,.055,h-.147,3.84,0,0,-Math.PI/2);
 trim(b,M.pearl,.14,.22,.04,2.02,1.37,-h+.14);trim(b,M.edge,.064,.09,.018,2.02,1.37,-h+.173);trim(b,M.pearl,.18,.16,.035,2.02,.40,-h+.14);for(const x of [1.985,2.055])b.cylinder(M.edge,.013,.006,x,.40,-h+.162,.013,Math.PI/2);
 finishBatch(b);
 schoolProjector(root,media,h);skinCabinets(engine,root);
 engine.ambientLight.color.set(0xfff4e2);engine.ambientLight.groundColor.set(0xc5a780);engine.ambientLight.intensity=1.12;
 for(const [o] of oldLights){o.visible=false;o.intensity=0;}
 const key=new T.DirectionalLight(0xfff7eb,1.65);key.position.set(-h+2,6.9,3.5);key.target.position.set(0,0,0);key.castShadow=true;
 const sc=key.shadow.camera,span=h+1,map=2048;key.shadow.mapSize.set(map,map);const step=2*span/map,snap=n=>Math.round(n/step)*step;key.target.position.set(snap(0),0,snap(0));sc.left=-span;sc.right=span;sc.top=span;sc.bottom=-span;sc.near=.1;sc.far=55;sc.updateProjectionMatrix();key.shadow.normalBias=.015;key.shadow.bias=-.00014;
 root.add(key,key.target);r.setPixelRatio(Math.min(globalThis.devicePixelRatio||globalThis.window?.devicePixelRatio||1,1.25));r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=.98;r.outputColorSpace=T.SRGBColorSpace;r.shadowMap.type=T.PCFSoftShadowMap;r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true;
 for(const g of engine.levelRoot.children.filter(o=>o.userData.cleanroomBench)){benchWallMount(engine,g);g.traverse(o=>{if(o.isMesh&&o!==g.children[0])o.castShadow=false;});batchBenchFrames(engine,g);}
 const prev=engine.levelCleanup;engine.setCleanup(()=>{try{for(const [o,m,cast,receive] of snapshots){o.material=m;o.castShadow=cast;o.receiveShadow=receive;}const [a,b,c]=oldHem;engine.ambientLight.color.copy(a);engine.ambientLight.groundColor.copy(b);engine.ambientLight.intensity=c;for(const [o,visible,intensity] of oldLights){o.visible=visible;o.intensity=intensity;}scene.environment=oldEnv;scene.background=oldBG;movingDoor.removeFromParent();movingDoor.traverse(o=>o.geometry?.dispose());contact.dispose();for(const m of [floor,wall,ceiling]){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose();}hidden.dispose();}finally{prev?.();}});
 return root;
}
// Backwards-compatible test/module entry point; now applies to all rooms.
export const applyCleanroom=applySchoolroom;

// Geometry batching is render-only. Physical/raycast original meshes remain
// visible to the engine but have a non-rendering material. This is especially
// useful for stationary frame pieces, tap segments and individual weights.
export function batchStaticParts(parent,meshes,{mixedMetal=false}={}){
 parent.updateWorldMatrix(true,true);
 const inverse=parent.matrixWorld.clone().invert(),groups=new Map(),metal=mixedMetal?new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.25,metalness:.84}):null;
 for(const o of meshes){
  if(!o.isMesh||o.isInstancedMesh||!o.visible||o.material.visible===false||Array.isArray(o.material)||o.material.isShaderMaterial||!o.geometry.attributes.normal||!o.geometry.attributes.uv)continue;
  const m=o.material,signature=m.isMeshStandardMaterial&&!m.isMeshPhysicalMaterial&&!m.map&&!m.normalMap&&!m.roughnessMap&&!m.aoMap&&!m.transparent&&!m.emissive?.getHex()&&!m.vertexColors?[m.color.getHex(),m.roughness,m.metalness,m.side,m.envMapIntensity].join(':'):m.uuid,key=mixedMetal?'metal':signature+':'+o.renderOrder;
  if(!groups.has(key))groups.set(key,{material:metal||m,order:o.renderOrder,entries:[]});groups.get(key).entries.push(o);
 }
 for(const {material,order,entries} of groups.values()){
  if(entries.length<2)continue;
  const geos=[],colors=[];
  for(const o of entries){
   const g=o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld));geos.push(g);
   if(mixedMetal){const n=g.index?.count||g.attributes.position.count;for(let i=0;i<n;i++)colors.push(o.material.color.r,o.material.color.g,o.material.color.b);}
   const old=o.material;o.material=new T.MeshBasicMaterial({visible:false,side:old.side});o.castShadow=false;
  }
  const geometry=mergeGeometries(geos);geos.forEach(g=>g.dispose());
  if(mixedMetal)geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const m=visualOnly(new T.Mesh(geometry,material));m.renderOrder=order;m.receiveShadow=true;parent.add(m);lock(m);
 }
}
function batchBenchFrames(engine,g){
 const meshes=[];
 for(const o of g.children){
  if(o.isMesh&&o.material.isMeshStandardMaterial&&!o.material.transparent&&!o.material.emissive?.getHex()&&!engine.objects.has(o))meshes.push(o);
  // The workbench's added trim is a static, explicitly noninteractive group.
  if(o.isGroup&&o.userData.cleanroomTrim)o.traverse(m=>{if(m.isMesh&&!m.material.emissive?.getHex())meshes.push(m);});
  // Only the small fixed weight rests (not the movable dishes, beam or needle).
  if(g.name==='BALKENWAAGE'&&o.isGroup&&engine.objects.get(o)?.solid&&o.children.length===1&&o.children[0].geometry?.parameters?.height===.006)meshes.push(o.children[0]);
 }
 batchStaticParts(g,meshes);
}
