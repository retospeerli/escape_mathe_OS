// Tutorial-only appearance. The shell, table collision envelopes and registered
// geometry stay in place; all extra architectural details are visual only.
import * as T from '../vendor/three.module.min.js';
import {V,screen,panel,text} from './stations3d.js';
import {Batch,instanced,lock,mergeGeometries} from '../levels/exam-architecture.js';

const cache=new Map();
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const hash=(x,y)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;};
function noise(x,y,n){
 const ix=Math.floor(x),iy=Math.floor(y),a=x-ix,b=y-iy,u=a*a*(3-2*a),v=b*b*(3-2*b),f=(i,j)=>hash((i+n)%n,(j+n)%n);
 return (f(ix,iy)*(1-u)+f(ix+1,iy)*u)*(1-v)+(f(ix,iy+1)*(1-u)+f(ix+1,iy+1)*u)*v;
}
function tex(size,bytes,srgb=false){
 const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');
 const image=g.createImageData(size,size);if(image){image.data.set(bytes);g.putImageData(image,0,0);}
 const t=new T.CanvasTexture(c);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;
}
// Distinct, calibrated roughness and height maps rather than a painted wood texture.
export function cleanMaps(kind,size=512){
 const key=kind+size;if(cache.has(key))return cache.get(key);
 const light={wall:[238,243,247],floor:[220,227,234],work:[238,242,246],steel:[207,217,225],dark:[84,101,115]}[kind];
 const roughness={wall:.85,floor:.32,work:.35,steel:.25,dark:.48}[kind];
 const height=new Float32Array(size*size),color=new Uint8ClampedArray(size*size*4),rough=new Uint8ClampedArray(color.length),ao=new Uint8ClampedArray(color.length),normal=new Uint8ClampedArray(color.length);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size,n=noise(u*8,v*8,8)*.38+noise(u*32,v*32,32)*.27+noise(u*128,v*128,128)*.2+hash(x,y)*.15;
  const d=kind==='wall'?Math.min(x,size-x):kind==='floor'?Math.min(x% (size/2),size/2-x%(size/2),y%(size/2),size/2-y%(size/2)):99;
  const grout=d<2,bevel=clamp((d-1)/4,0,1);
  const brush=kind==='steel'?.07*Math.sin(v*2*Math.PI*128)+.05*noise(u*4,v*64,64):0;
  height[y*size+x]=.19*n+brush+bevel*.23;
  const i=(y*size+x)*4,shade=grout?(kind==='wall'?.45:.67):.985+(n-.5)*.036+(brush*.08);
  for(let k=0;k<3;k++){color[i+k]=light[k]*shade;rough[i+k]=255*clamp(roughness+(n-.5)*.075+(grout?.12:0),0,1);ao[i+k]=255*(grout?.55:.94+.06*bevel);}
  color[i+3]=rough[i+3]=ao[i+3]=255;
 }
 const at=(x,y)=>height[((y+size)%size)*size+((x+size)%size)];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const dx=at(x+1,y-1)+2*at(x+1,y)+at(x+1,y+1)-at(x-1,y-1)-2*at(x-1,y)-at(x-1,y+1),dy=at(x-1,y+1)+2*at(x,y+1)+at(x+1,y+1)-at(x-1,y-1)-2*at(x,y-1)-at(x+1,y-1);
  const strength=kind==='steel'?.38:kind==='work'?.32:.8,len=Math.hypot(dx*strength,dy*strength,1),i=(y*size+x)*4;
  normal[i]=127.5*(1-dx*strength/len);normal[i+1]=127.5*(1-dy*strength/len);normal[i+2]=127.5*(1+1/len);normal[i+3]=255;
 }
 const result={map:tex(size,color,true),normalMap:tex(size,normal),roughnessMap:tex(size,rough),aoMap:tex(size,ao)};cache.set(key,result);return result;
}
export function cleanMaterial(kind,size=512,repeat=[1,1]){
 const maps=cleanMaps(kind,size),m=new T.MeshStandardMaterial({color:0xffffff,metalness:kind==='steel'?.85:kind==='dark'?.45:0,roughness:1,aoMapIntensity:.75,normalScale:new T.Vector2(.55,.55),envMapIntensity:kind==='steel'?1.15:.45});
 for(const [k,t] of Object.entries(maps)){m[k]=t.clone();m[k].repeat.set(...repeat);m[k].needsUpdate=true;}
 return m;
}
let shared;
export function cleanMaterials(){
 if(!shared)shared={
  work:cleanMaterial('work'),steel:cleanMaterial('steel'),edge:cleanMaterial('dark'),
  pearl:new T.MeshStandardMaterial({color:0xeef2f6,metalness:.08,roughness:.37}),
  chrome:new T.MeshStandardMaterial({color:0xd8e4eb,metalness:.9,roughness:.2,envMapIntensity:1.3}),
  cyan:new T.MeshStandardMaterial({color:0x27bfd8,emissive:0x00d8ff,emissiveIntensity:1.1,roughness:.34}),
  lamp:new T.MeshStandardMaterial({color:0xf7fbff,emissive:0xf4faff,emissiveIntensity:1.1,roughness:.85}),
  glass:new T.MeshPhysicalMaterial({color:0xc9ecf1,transmission:0,transparent:true,opacity:.22,roughness:.08,metalness:.1,clearcoat:.9,depthWrite:false,forceSinglePass:true,side:T.FrontSide,envMapIntensity:1.35})
 };return shared;
}
export const visualOnly=o=>{o.castShadow=false;o.userData.noCollider=true;o.userData.ignoreRay=true;return o;};
function visualRoot(parent){const group=visualOnly(new T.Group());parent.add(group);return group;}
function finishBatch(batch){const meshes=batch.finish();for(const m of meshes){visualOnly(m);m.receiveShadow=true;}return meshes;}
function boxBatch(batch,m,w,h,d,x,y,z,rz=0){batch.add(new T.BoxGeometry(w,h,d),m,x,y,z,0,0,rz);}
export const INK='#163643',MUTED='#47717e',PAPER='#eaf3f6';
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
  const gr=c.createLinearGradient(0,0,0,H);if(gr){gr.addColorStop(0,'#f6fbfd');gr.addColorStop(1,'#dcebf0');c.fillStyle=gr;c.fillRect(0,0,W,H);}
  c.fillStyle='#25b8ca';c.fillRect(0,H-3,W,3);fn?.(c,W,H);
 });p.render();return p;
}
// Reusable cleanroom workbench skin. Original tabletop/legs and furniture
// collision geometry are never replaced or repositioned.
export function skinWorkbench(g,width){
 const M=cleanMaterials(),children=g.children.slice();g.userData.cleanroomBench=true;
 children[0].material=M.work;for(const o of children.slice(1,6))if(o.isMesh)o.material=M.steel;
 const title=children.find(o=>o.material?.map?.isTexture&&o.position.y===2.55);
 if(title){
  // Existing title plane remains the same size and location.
  const c=title.material.map.image,p=c.getContext('2d'),w=c.width,h=c.height;
  p.clearRect(0,0,w,h);p.fillStyle='#dbe9ee';p.fillRect(0,0,w,h);
  p.fillStyle='#0e7183';p.fillRect(0,h-5,w,5);text(p,g.name,w/2,h*.47,h*.55,INK,'center',w*.95);title.material.map.needsUpdate=true;
 }
 const root=visualRoot(g),b=new Batch(root);root.userData.cleanroomTrim=true;
 // Only a thin perimeter edge; the old collision envelope and table height stay .80.
 for(const side of [-1,1]){
  boxBatch(b,M.edge,width,.042,.032,0,.766,side*.846);
  boxBatch(b,M.edge,.028,.042,1.68,side*(width/2-.014),.766,0);
  boxBatch(b,M.steel,.073,2.18,.073,side*(width/2-.13),1.86,-.78);
  boxBatch(b,M.pearl,.17,.045,.18,side*(width/2-.13),.823,-.76);
  boxBatch(b,M.steel,width-.35,.071,.081,0,.215,side*.69);
  boxBatch(b,M.edge,.20,.028,.20,side*(width/2-.16),.014,.69);
  boxBatch(b,M.edge,.20,.028,.20,side*(width/2-.16),.014,-.69);
 }
 boxBatch(b,M.work,width-.19,.13,.045,0,.62,.825);
 boxBatch(b,M.edge,width-.3,.024,.04,0,.58,.85);
 boxBatch(b,M.cyan,width-.30,.013,.012,0,.713,.855);
 finishBatch(b);return root;
}
// One 1024² atlas with seven individually fitted, high-contrast names.
export function shapeNameAtlas(g,shapes,xs,draw){
 const c=document.createElement('canvas');c.width=c.height=1024;const p=c.getContext('2d'),t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
 const w=512,h=256,material=new T.MeshBasicMaterial({map:t,toneMapped:false}),original=new T.MeshBasicMaterial({visible:false});
 const meshes=shapes.map((s,i)=>{
  const x=(i%2)*w,y=Math.floor(i/2)*h;
  p.save();p.translate(x,y);p.fillStyle='#edf7fa';p.fillRect(0,0,w,h);p.fillStyle='#83c2ce';p.fillRect(0,h-6,w,6);draw(p,w,h,s.label,INK);p.restore();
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

// A dedicated neutral, bright environment used only in the tutorial.
const envs=new WeakMap();
export function cleanEnvironment(renderer){
 if(!renderer?.isWebGLRenderer)return null;
 if(envs.has(renderer))return envs.get(renderer);
 const c=document.createElement('canvas');c.width=1024;c.height=512;const p=c.getContext('2d'),g=p.createLinearGradient(0,0,0,512);
 g.addColorStop(0,'#f0f7ff');g.addColorStop(.22,'#d9e4eb');g.addColorStop(.48,'#aebecb');g.addColorStop(.62,'#718493');g.addColorStop(1,'#a9b8c4');p.fillStyle=g;p.fillRect(0,0,1024,512);
 for(let x=12;x<1024;x+=256){p.fillStyle='#ffffff';p.fillRect(x,42,192,62);p.fillStyle='#b5d4e0';p.fillRect(x+7,120,180,9);p.fillStyle='#697c89';p.fillRect(x+212,145,16,119);}
 const t=new T.CanvasTexture(c);t.mapping=T.EquirectangularReflectionMapping;t.colorSpace=T.SRGBColorSpace;
 const gen=new T.PMREMGenerator(renderer);gen.compileEquirectangularShader();const env=gen.fromEquirectangular(t);gen.dispose();t.dispose();envs.set(renderer,env);return env;
}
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
export function applyCleanroom(engine){
 const r=engine.renderer,scene=engine.scene,h=engine.roomHalf,M=cleanMaterials(),root=visualRoot(engine.levelRoot);root.name='Reinraum Architektur · rein visuell';
 const snapshots=[],remember=o=>snapshots.push([o,o.material,o.castShadow,o.receiveShadow]);
 const oldEnv=scene.environment,oldBG=scene.background,oldHem=[engine.ambientLight.color.clone(),engine.ambientLight.groundColor.clone(),engine.ambientLight.intensity],oldLights=[engine.mainLight,engine.fillLight].map(o=>[o,o.visible,o.intensity]);
 const env=cleanEnvironment(r);if(env)scene.environment=env.texture;scene.background=new T.Color(0xe7eef4);
 const floor=cleanMaterial('floor',1024,[Math.max(1,Math.round(h/2)),Math.max(1,Math.round(h/2))]),contact=contactAO(engine,floor,h);
 const wall=cleanMaterial('wall',1024,[Math.max(1,Math.round(h)),1]),ceiling=cleanMaterial('wall',512,[Math.max(1,Math.round(h/2)),Math.max(1,Math.round(h/2))]);
 // No new collision bodies. Keep the untouched architectural meshes and door opening.
 const hidden=new T.MeshBasicMaterial({visible:false});
 for(const o of engine.roomShell){
  remember(o);const p=o.geometry.parameters;const y=o.position.y;
  if(o===engine.museumFloor){o.material=floor;o.castShadow=false;continue;}
  if(p.height>=3){o.material=wall;o.castShadow=false;continue;}
  if(y>7.5&&p.width>10){o.material=ceiling;o.castShadow=false;continue;}
  if(y>7){o.material=hidden;o.castShadow=false;continue;}
  o.material=M.steel;o.castShadow=false;
 }
 // Door panel/portals: polished aluminium with the existing red/green lock intact.
 for(const {object:o} of engine.portalParts){
  if(o===engine.door||!o.isMesh||o.material.map)continue;
  remember(o);if(o.geometry.parameters?.height<1||o.position.y>3.5||o.position.z> -h-.45)o.material=M.edge;
 }
 for(const [i,o] of engine.door.children.entries()){if(o.material===engine.lockMaterial)continue;remember(o);o.material=i===0?M.steel:i===4?M.chrome:M.edge;}
 const posts=[],rails=[],seams=[],panels=[],diffusers=[],cones=[],bolts=[];
 const add=(a,x,y,z,w,d,l)=>a.push([x,y,z,w,d,l]);
 const spacing=2.0,inside=h-.15,ceilingY=7.43;
 for(const s of [-1,1]){
  for(let z=-h+1;z<h;z+=spacing){
   add(posts,s*inside,3.82,z,.055,7.15,.045);
   for(const y of [.26,3.60,7.15])add(bolts,s*(inside-.045),y,z,.036,.036,.036);
  }
  for(let x=-h+1;x<h;x+=spacing){
   if(s===-1&&Math.abs(x)<1.7)continue;
   add(posts,x,3.82,s*inside,.045,7.15,.055);
   for(const y of [.26,3.60,7.15])add(bolts,x,y,s*(inside-.045),.036,.036,.036);
  }
  add(rails,s*(inside-.038),1.94,0,.032,.11,2*h-.32);add(seams,s*(inside-.060),1.94,0,.012,.028,2*h-.34);
  if(s===1){add(rails,0,1.94,s*(inside-.038),2*h-.32,.11,.032);add(seams,0,1.94,s*(inside-.060),2*h-.34,.028,.012);}
  else for(const sign of [-1,1]){const w=h-1.6;add(rails,sign*(1.6+w/2),1.94,-inside+.038,w,.11,.032);add(seams,sign*(1.6+w/2),1.94,-inside+.060,w,.028,.012);}
 }
 for(let z=-h+3;z<h;z+=5.5)for(let x=-h+3;x<h;x+=5.5){
  add(panels,x,ceilingY,z,3.40,.105,2.30);add(diffusers,x,ceilingY-.062,z,3.24,.027,2.14);
  // One instanced, faint beam group. Kept in the upper room volume.
  cones.push([x,ceilingY-1.41,z,1.16,1,1.16]);
 }
 const cube=new T.BoxGeometry(1,1,1);
 for(const [m,poses] of [[M.steel,posts],[M.edge,rails],[M.cyan,seams],[M.steel,panels],[M.lamp,diffusers]])visualOnly(instanced(root,cube,m,poses));
 visualOnly(instanced(root,new T.SphereGeometry(.5,8,6),M.chrome,bolts));
 visualOnly(instanced(root,new T.CylinderGeometry(.85,1.8,2.64,20,1,true),softLightMaterial(),cones));
 // The media bay uses two restrained blue-grey contrast panels behind the
 // glass projections. They are wall finishes, not obstructions in the room.
 const mediaMat=new T.MeshStandardMaterial({color:0x46616c,roughness:.86,metalness:.06});
 const mediaBatch=new Batch(root);for(const sign of [-1,1]){
  const width=Math.min(8.7,h-.85),center=Math.min(h-4.5,8.25)*sign;
  boxBatch(mediaBatch,M.steel,width+.13,5.84,.035,center,3.17,h-.122);
  boxBatch(mediaBatch,mediaMat,width,5.70,.042,center,3.17,h-.148);
  boxBatch(mediaBatch,M.cyan,width,.022,.008,center,.32,h-.176);
 }
 finishBatch(mediaBatch);
 // Two real lights. Diffusers and accents emit visually but do not create lights.
 engine.ambientLight.color.set(0xf5f9ff);engine.ambientLight.groundColor.set(0xc1ccd5);engine.ambientLight.intensity=2.0;
 for(const [o] of oldLights){o.visible=false;o.intensity=0;}
 const key=new T.DirectionalLight(0xf5f9ff,2.1);key.position.set(-4,6.9,4);key.target.position.set(0,0,0);key.castShadow=true;
 const sc=key.shadow.camera,span=h+1,map=2048;key.shadow.mapSize.set(map,map);
 const step=2*span/map,snap=n=>Math.round(n/step)*step;key.target.position.set(snap(0),0,snap(0));sc.left=-span;sc.right=span;sc.top=span;sc.bottom=-span;sc.near=.1;sc.far=40;sc.updateProjectionMatrix();key.shadow.normalBias=.015;key.shadow.bias=-.00014;
 root.add(key,key.target);r.setPixelRatio(Math.min(globalThis.devicePixelRatio||globalThis.window?.devicePixelRatio||1,1.25));r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.04;r.outputColorSpace=T.SRGBColorSpace;r.shadowMap.type=T.PCFSoftShadowMap;r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true;
 // Non-decorative apparatus retain their original physics and shapes. Disable
 // expensive tiny shadows, without traversing or changing the puzzle models.
 for(const g of engine.levelRoot.children.filter(o=>o.userData.cleanroomBench)){
  g.traverse(o=>{if(o.isMesh&&o!==g.children[0])o.castShadow=false;});batchBenchFrames(engine,g);
 }
 const prev=engine.levelCleanup;
 engine.setCleanup(()=>{try{
  for(const [o,m,cast,receive] of snapshots){o.material=m;o.castShadow=cast;o.receiveShadow=receive;}
  const [a,b,c]=oldHem;engine.ambientLight.color.copy(a);engine.ambientLight.groundColor.copy(b);engine.ambientLight.intensity=c;
  for(const [o,visible,intensity] of oldLights){o.visible=visible;o.intensity=intensity;}
  scene.environment=oldEnv;scene.background=oldBG;contact.dispose();
  for(const m of [floor,wall,ceiling]){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose();}
  hidden.dispose();
 }finally{prev?.();}});
 return root;
}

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
