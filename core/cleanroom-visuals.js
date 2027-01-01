// Shared warm classroom appearance. The shell, table collision envelopes and registered
// geometry stay in place; all extra architectural details are visual only.
import * as T from '../vendor/three.module.min.js';
import {V,screen,panel,text} from './stations3d.js';
import {Batch,instanced,lock,mergeGeometries} from '../levels/exam-architecture.js';
import {schoolMaps,schoolMaterial,schoolEnvironment,windowView} from './schoolroom-materials.js';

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
  glass:new T.MeshPhysicalMaterial({color:0xd8f4f4,transmission:0,transparent:true,opacity:.22,roughness:.06,metalness:.08,clearcoat:.95,clearcoatRoughness:.06,depthWrite:false,forceSinglePass:true,side:T.FrontSide,envMapIntensity:1.35})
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
 children[0].material=M.work;for(const o of children.slice(1,6))if(o.isMesh)o.material=M.beech;
 const title=children.find(o=>o.material?.map?.isTexture&&o.position.y===2.55);
 if(title){
  // Existing title plane remains the same size and location.
  const c=title.material.map.image,p=c.getContext('2d'),w=c.width,h=c.height;
  p.clearRect(0,0,w,h);p.fillStyle='#e8dfcf';p.fillRect(0,0,w,h);
  p.fillStyle='#896c4a';p.fillRect(0,h-5,w,5);text(p,g.name,w/2,h*.47,h*.55,INK,'center',w*.95);title.material.map.needsUpdate=true;
 }
 const root=visualRoot(g),b=new Batch(root);root.userData.cleanroomTrim=true;
 // Only a thin perimeter edge; the old collision envelope and table height stay .80.
 for(const side of [-1,1]){
  boxBatch(b,M.edge,width,.042,.032,0,.766,side*.846);
  boxBatch(b,M.edge,.028,.042,1.68,side*(width/2-.014),.766,0);
  boxBatch(b,M.beech,.073,2.18,.073,side*(width/2-.13),1.86,-.78);
  boxBatch(b,M.pearl,.17,.045,.18,side*(width/2-.13),.823,-.76);
  boxBatch(b,M.beech,width-.35,.071,.081,0,.215,side*.69);
  boxBatch(b,M.edge,.20,.028,.20,side*(width/2-.16),.014,.69);
  boxBatch(b,M.edge,.20,.028,.20,side*(width/2-.16),.014,-.69);
 }
 boxBatch(b,M.beech,width-.19,.13,.045,0,.62,.825);
 boxBatch(b,M.edge,width-.3,.024,.04,0,.58,.85);

 finishBatch(b);return root;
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
export function classroomWindows(root,{x=-13.86,zCenter=0,length=22,y=4.13,height=2.8}={}){
 const M=cleanMaterials(),b=new Batch(root),w=length,back=new T.MeshBasicMaterial({map:windowView(),toneMapped:false,color:0xc8d4ce}),white=new T.MeshStandardMaterial({color:0xd8d4c8,roughness:.72}),frame=M.beech;
 // Continuous outdoor view and single-pass glass, framed as individual bays.
 b.add(new T.PlaneGeometry(w,height),back,x,y,zCenter,0,Math.PI/2,0);
 b.add(new T.PlaneGeometry(w-.08,height-.08),M.glass,x+.024,y,zCenter,0,Math.PI/2,0);
 for(const yy of [y-height/2,y+height/2,y+.14])boxBatch(b,frame,.11,.09,w+.13,x+.065,yy,zCenter);
 const count=Math.max(3,Math.round(w/2.25));for(let i=0;i<=count;i++){const z=zCenter-w/2+i*w/count;boxBatch(b,frame,.13,height+.11,.09,x+.065,y,z);}
 boxBatch(b,M.beech,.40,.12,w+.24,x+.13,y-height/2-.09,zCenter);
 // Radiator fins beneath the sill, grouped in three banks, away from the
 // apparatus' interaction surfaces.
 const fins=[];for(let i=0;i<count;i++){const z=zCenter-w/2+(i+.5)*w/count;for(let k=0;k<12;k++)fins.push([x+.1,.67,z+(k-5.5)*.105,.18,.69,.068]);for(const yy of [.30,1.04])boxBatch(b,white,.20,.09,1.31,x+.1,yy,z);}
 finishBatch(b);visualOnly(instanced(root,new T.BoxGeometry(1,1,1),white,fins));
}
function classroomBoard(b,M,x,z,y,w,h,ry){
 const chalk=new T.MeshStandardMaterial({color:0x344c40,roughness:.91});b.add(new T.PlaneGeometry(w,h),chalk,x,y,z,0,ry,0);
 const b2=new T.Object3D();b2.position.set(x,y,z);b2.rotation.y=ry;b2.updateMatrix();const q=b.scope(b2.matrix);
 for(const sy of [-1,1])boxBatch(q,M.beech,w+.12,.065,.065,0,sy*h/2,.035);
 for(const sx of [-1,1])boxBatch(q,M.beech,.065,h,.065,sx*w/2,0,.035);
 boxBatch(q,M.beech,w+.12,.03,.17,0,-h/2-.08,.06);
}
function skinCabinets(engine,root){
 const M=cleanMaterials();
 for(const [g,opt] of engine.objects){
  if(!opt.solid||opt.draggable||!g.isGroup||g.children.length!==1)continue;
  const o=g.children[0],p=o.geometry?.parameters;if(!p||o.geometry.type!=='BoxGeometry'||p.width<2.1||p.height<.62||p.height>1.05||p.depth<.7||Math.abs(o.position.y-p.height/2)>.04)continue;
  // Same solid cabinet envelope, only the cabinet face and top are dressed.
  o.material=M.beech;o.castShadow=false;const b=new Batch(g),{width:w,height:h,depth:d}=p,z=o.position.z;
  boxBatch(b,M.work,w,.025,d,0,h-.01,z);
  const n=Math.max(2,Math.round(w/.83)),cw=w/n;
  for(let i=0;i<n;i++){const xx=-w/2+(i+.5)*cw;boxBatch(b,M.edge,.009,h-.14,.006,xx-cw/2+.022,h*.49,z+d/2+.004);boxBatch(b,M.steel,.23,.032,.035,xx,h*.76,z+d/2+.025);}
  boxBatch(b,M.edge,w,.075,.035,0,.065,z+d/2);
  finishBatch(b);
 }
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
export function applySchoolroom(engine,media=null){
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
  if(p.height>=3){o.material=wall;o.castShadow=false;continue;}
  if(y>7.5&&p.width>10){o.material=ceiling;o.castShadow=false;continue;}
  if(y>7){o.material=hidden;o.castShadow=false;continue;}
  o.material=M.edge;o.castShadow=false;
 }
 // Retain the original hinged door, lock indicator and doorway clearance.
 for(const {object:o} of engine.portalParts){if(o===engine.door||!o.isMesh||o.material.map)continue;remember(o);if(o.geometry.parameters?.height<1||o.position.y>3.5||o.position.z> -h-.45)o.material=M.door;}
 for(const [i,o] of engine.door.children.entries()){if(o.material===engine.lockMaterial)continue;remember(o);o.material=i===0?M.door:i===4?M.chrome:M.beech;}
 const b=new Batch(root),panels=[],diffusers=[];
 for(let z=-h+3;z<h;z+=5.5)for(let x=-h+3;x<h;x+=5.5){panels.push([x,7.43,z,2.9,.075,.53]);diffusers.push([x,7.38,z,2.74,.032,.46]);}
 for(const [m,poses] of [[M.beech,panels],[M.lamp,diffusers]])visualOnly(instanced(root,new T.BoxGeometry(1,1,1),m,poses));
 classroomWindows(root,{x:-h+.127,length:Math.max(8,h*1.65),y:4.28,height:2.64});
 // Front wall: useful dark chalk contrast behind the holograms, screen
 // itself remains in its original position and fully interactive.
 for(const side of [-1,1]){const w=Math.min(7.35,h-3.5),x=side*Math.min(h-4.05,7.6);classroomBoard(b,M,x,h-.137,3.35,w,3.4,Math.PI);}
 // Neutral pin rail along the opposite wall, and a small switch beside door.
 boxBatch(b,M.beech,.055,.18,Math.max(6,h*1.58),h-.147,3.55,0);
 boxBatch(b,M.pearl,.14,.22,.04,2.02,1.37,-h+.14);boxBatch(b,M.edge,.064,.09,.018,2.02,1.37,-h+.173);
 finishBatch(b);
 schoolProjector(root,media,h);skinCabinets(engine,root);
 engine.ambientLight.color.set(0xfff4e2);engine.ambientLight.groundColor.set(0xc5a780);engine.ambientLight.intensity=1.12;
 for(const [o] of oldLights){o.visible=false;o.intensity=0;}
 const key=new T.DirectionalLight(0xfff7eb,1.65);key.position.set(-h+2,6.9,3.5);key.target.position.set(0,0,0);key.castShadow=true;
 const sc=key.shadow.camera,span=h+1,map=2048;key.shadow.mapSize.set(map,map);const step=2*span/map,snap=n=>Math.round(n/step)*step;key.target.position.set(snap(0),0,snap(0));sc.left=-span;sc.right=span;sc.top=span;sc.bottom=-span;sc.near=.1;sc.far=55;sc.updateProjectionMatrix();key.shadow.normalBias=.015;key.shadow.bias=-.00014;
 root.add(key,key.target);r.setPixelRatio(Math.min(globalThis.devicePixelRatio||globalThis.window?.devicePixelRatio||1,1.25));r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=.98;r.outputColorSpace=T.SRGBColorSpace;r.shadowMap.type=T.PCFSoftShadowMap;r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true;
 for(const g of engine.levelRoot.children.filter(o=>o.userData.cleanroomBench)){g.traverse(o=>{if(o.isMesh&&o!==g.children[0])o.castShadow=false;});batchBenchFrames(engine,g);}
 const prev=engine.levelCleanup;engine.setCleanup(()=>{try{for(const [o,m,cast,receive] of snapshots){o.material=m;o.castShadow=cast;o.receiveShadow=receive;}const [a,b,c]=oldHem;engine.ambientLight.color.copy(a);engine.ambientLight.groundColor.copy(b);engine.ambientLight.intensity=c;for(const [o,visible,intensity] of oldLights){o.visible=visible;o.intensity=intensity;}scene.environment=oldEnv;scene.background=oldBG;contact.dispose();for(const m of [floor,wall,ceiling]){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose();}hidden.dispose();}finally{prev?.();}});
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
