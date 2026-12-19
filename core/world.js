import * as T from '../vendor/three.module.min.js';
import {roomSoma} from '../components/soma-geometry.js';
export {T};
const V=(x,y,z)=>new T.Vector3(x,y,z);
export function mat(c,roughness=.76,metalness=.06){return new T.MeshStandardMaterial({color:c,roughness,metalness})}
export function box(g,w,h,d,x,y,z,c){const m=new T.Mesh(new T.BoxGeometry(w,h,d),typeof c==='number'?mat(c):c);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);return m}
export function cylinder(g,rt,rb,h,x,y,z,c,seg=48){const m=new T.Mesh(new T.CylinderGeometry(rt,rb,h,seg),typeof c==='number'?mat(c):c);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);return m}
export function label(g,text,w,h,x,y,z,rot=0,bg='#102b36',fg='#e1f4ec'){
 const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*h/w);const q=c.getContext('2d');q.fillStyle=bg;q.fillRect(0,0,c.width,c.height);q.strokeStyle='#7ca4a6';q.lineWidth=10;q.strokeRect(11,11,c.width-22,c.height-22);q.fillStyle=fg;q.textAlign='center';q.textBaseline='middle';
 const lines=text.split('\n'),size=Math.min(100,(c.height-40)/lines.length*.65);q.font='700 '+size+'px system-ui';for(let i=0;i<lines.length;i++)q.fillText(lines[i],512,c.height/2+(i-(lines.length-1)/2)*size*1.12,970);
 const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tx}));m.position.set(x,y,z);m.rotation.y=rot;g.add(m);return m;
}
export function discPiece(g,r,h,start,count,total,color,x,y,z){const m=new T.Mesh(new T.CylinderGeometry(r,r,h,Math.max(8,Math.ceil(64*count/total)),1,false,start,Math.PI*2*count/total),mat(color));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);return m}
export function gear(g,r,n,color,x,y,z){const a=new T.Group();a.position.set(x,y,z);g.add(a);cylinder(a,r,r,.25,0,0,0,color,64);for(let i=0;i<n;i++){const theta=i*2*Math.PI/n;const b=box(a,r*2*Math.PI/n*.56,.25,r*.28,Math.cos(theta)*(r+.035),0,Math.sin(theta)*(r+.035),color);b.rotation.y=-theta+Math.PI/2}cylinder(a,r*.21,r*.21,.3,0,0,0,0x222e35);return a}
function table(g,w=3.5,d=2.0){box(g,w,.15,d,0,.98,0,0xd2b68f);for(const x of [-w/2+.18,w/2-.18])for(const z of [-d/2+.16,d/2-.16])box(g,.12,.94,.12,x,.47,z,0x34434a);box(g,w-.25,.08,.13,0,.24,0,0x34434a)}
function prop(g,id,accent){
 if(id==='circle'){for(let i=0;i<4;i++)discPiece(g,.43,.09,Math.PI/2*i,1,4,[0xffbd5f,0x5bb8ba,0xf0806a,0x76c787][i],-.68,1.11,.05);for(let i=0;i<3;i++)discPiece(g,.4,.1,i*2*Math.PI/3,1,3,0x72b6ef,.65+i*.14,1.12,-.1+i*.12)}
 else if(id==='strips'){for(let r=0;r<5;r++)for(let i=0;i<=r;i++)box(g,2.55/(r+1)-.022,.08,.17,-1.275+(i+.5)*2.55/(r+1),1.1,-.42+.21*r,[0xf4b95f,0x6abac8,0x79c490,0xe68a8a,0xb094dc][r])}
 else if(id==='water'){for(let i=0;i<3;i++){const x=-.85+i*.85;cylinder(g,.28,.28,.65,x,1.37,0,new T.MeshPhysicalMaterial({color:0xb1dce5,transparent:true,opacity:.24,roughness:.12,side:T.DoubleSide}));cylinder(g,.265,.265,.16*(i+1),x,1.05+.08*(i+1),0,0x36a8d9)}}
 else if(id==='memory'||id==='sieve'){for(let i=0;i<16;i++){const x=(i%4-1.5)*.52,z=(Math.floor(i/4)-1.5)*.34;box(g,.46,.045,.29,x,1.08,z,i%5===0?0xf7c773:accent)}}
 else if(id==='gear'){gear(g,.49,12,0xf5bf61,-.46,1.2,0);gear(g,.68,16,0x74b5d8,.72,1.2,0)}
 else if(id==='factors'||id==='package'){for(let i=0;i<15;i++)box(g,.22,.22,.22,(i%5-2)*.3,1.17+Math.floor(i/10)*.23,(Math.floor(i/5)%2-.5)*.37,i%3?accent:0xe7b86d)}
 else {box(g,1.9,.035,1.1,0,1.075,0,0xf1eedf);for(let i=0;i<5;i++)box(g,1.25,.005,.015,0,1.1,-.35+.17*i,0x687f86);box(g,.045,.045,.63,1.12,1.1,.0,0xf0b34d)}
}
export class World {
 constructor(host,level,stations,onUse,onHint){
  this.host=host;this.level=level;this.onUse=onUse;this.onHint=onHint;this.scene=new T.Scene();this.scene.background=new T.Color(0x243946);this.scene.fog=new T.Fog(0x243946,27,45);this.camera=new T.PerspectiveCamera(66,1,.08,60);this.camera.rotation.order='YXZ';this.camera.position.set(0,1.72,5.8);this.yaw=0;this.pitch=-.04;this.keys=new Set();this.targets=[];this.colliders=[];this.items={};this.paused=false;this.dead=false;this.jump=0;this.vy=0;
  this.renderer=new T.WebGLRenderer({antialias:true});this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFSoftShadowMap;this.renderer.shadowMap.autoUpdate=false;this.renderer.shadowMap.needsUpdate=true;this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.25;host.append(this.renderer.domElement);this.canvas=this.renderer.domElement;
  this.scene.add(new T.HemisphereLight(0xd8e9fc,0x6b6456,2.0));this.build(stations);this.resize=()=>{this.renderer.setSize(host.clientWidth,host.clientHeight);this.camera.aspect=host.clientWidth/host.clientHeight;this.camera.updateProjectionMatrix()};window.addEventListener('resize',this.resize);this.resize();this.last=performance.now();this.ray=new T.Raycaster();this.bind();this.frame();
 }
 build(stations){
  const s=this.scene,g=new T.Group();s.add(g);const floor=mat(0xb5a998);box(g,18,.18,15,0,-.09,0,floor);for(let x=-8;x<=8;x++)box(g,.012,.003,15,x,.004,0,0x8c8580);for(let z=-7;z<=7;z++)box(g,18,.003,.012,0,.004,z,0x8c8580);
  const wall=0xd3dedc,base=0x284b54;box(g,18,4.8,.25,0,2.4,-7.5,wall);box(g,18,4.8,.25,0,2.4,7.5,wall);box(g,.25,4.8,15,-9,2.4,0,wall);box(g,.25,4.8,15,9,2.4,0,wall);box(g,18,.6,.1,0,.34,-7.32,base);box(g,18,.6,.1,0,.34,7.32,base);for(const x of [-8.82,8.82])box(g,.1,.6,15,x,.34,0,base);
  box(g,18,.15,15,0,4.8,0,0xc4cecc);
  for(const x of [-5.8,0,5.8])for(const z of [-4.5,1,5.4]){box(g,3.4,.08,.42,x,4.67,z,new T.MeshBasicMaterial({color:0xf6f4df}));const l=new T.PointLight(0xfff5de,19,13,1.65);l.position.set(x,4.28,z);s.add(l)}
  const light=new T.DirectionalLight(0xfff4e0,1.7);light.position.set(-4,7,2);light.castShadow=true;light.shadow.camera.left=-11;light.shadow.camera.right=11;light.shadow.camera.top=11;light.shadow.camera.bottom=-11;light.shadow.mapSize.set(1536,1536);light.shadow.bias=-.0002;s.add(light);
  // Wandtafel/Beamer: Originalvideo als Textur auf der Leinwand.
  box(g,5.6,3.2,.1,0,2.7,-7.27,0x3b5059);this.screen=box(g,5.2444,2.95,.08,0,2.7,-7.17,new T.MeshBasicMaterial({color:0xeaf0e9}));this.screenIdle=label(g,this.level.name.toUpperCase()+'\nLERNVIDEO · BEAMER',5.12,2.85,0,2.7,-7.105,0,'#112f3b','#a5ead4');this.mark('video','Lernvideo am Beamer',this.screen,0,this.level.soma?-3.7:-1.65,0);
  box(g,.18,.65,.18,0,4.43,-1.7,0x67767b);box(g,.62,.3,.7,0,4.04,-1.7,0xeaece5);const lens=cylinder(g,.095,.095,.06,0,4.05,-2.08,0x153949);lens.rotation.x=Math.PI/2;
  // Computerstation und Ausgang.
  const pc=new T.Group();pc.position.set(-5.9,0,6.05);pc.rotation.y=Math.PI;s.add(pc);table(pc,3.4,1.7);box(pc,1.26,.73,.11,0,1.61,-.24,0x182d36);label(pc,'SCHABI\nLERNSTATION',1.13,.61,0,1.61,-.17,0,'#194936','#c2f1e1');box(pc,.19,.32,.16,0,1.19,-.21,0x283f45);box(pc,.88,.06,.32,0,1.08,.28,0x34454b);this.mark('pc','PC · Schabi',pc,-5.9,4.25,Math.PI);this.colliders.push([-7.65,-4.15,5.15,6.95]);
  box(g,2.35,3.45,.19,0,1.73,7.27,0x273f47);this.door=box(g,2.06,3.12,.13,0,1.58,7.13,0x79948b);label(g,'AUSGANG',1.8,.45,0,3.58,7.05,Math.PI,'#174e3d','#ddffe9');const keypad=box(g,.3,.52,.12,1.42,1.55,7.06,0x172e37);this.doorLED=box(g,.16,.06,.02,1.42,1.69,6.99,new T.MeshBasicMaterial({color:0xff715e}));this.mark('exit','Ausgangstür',this.door,0,5.4,Math.PI);this.mark('exit','Ausgangstür',keypad,0,5.4,Math.PI);
  // Drei Arbeitstische pro Seite, gut begehbare Mittelachse.
  if(this.level.soma){
   const a=new T.Group();s.add(a);table(a,8.1,5.6);
   box(a,2.12,.09,2.12,0,1.105,0,0x2d5359);
   const model=roomSoma(this.level.soma,.60);model.root.position.y=1.17;a.add(model.root);this.updateSoma=model.update;
   box(a,2.45,.43,.10,0,.73,2.80,0x18323d);
   label(a,'SOMA-WÜRFEL',2.3,.34,0,.73,2.86,0,'#18323d','#e8f2ed');
   const led=box(a,.22,.06,.05,1.02,.56,2.86,new T.MeshBasicMaterial({color:0xf6ca72}));
   this.mark('soma','SOMA-Würfel',a,0,4.2,0,led);this.colliders.push([-4.1,4.1,-2.84,2.84]);
  }else stations.forEach((st,i)=>{
   const left=i<3,x=left?-6.45:6.45,z=[-4.25,-.65,2.95][i%3],rot=left?Math.PI/2:-Math.PI/2;
   const a=new T.Group();a.position.set(x,0,z);a.rotation.y=rot;s.add(a);table(a,3.0,1.75);prop(a,st.id,this.level.accent);
   box(a,2.73,.66,.1,0,1.63,-.76,0x18323d);label(a,st.name.toUpperCase(),2.6,.57,0,1.63,-.695,0,'#18323d','#fff3d1');
   const led=box(a,.18,.07,.055,1.11,1.29,-.61,new T.MeshBasicMaterial({color:0xf6ca72}));this.mark(st.id,st.name,a,left?-4.1:4.1,z,left?Math.PI/2:-Math.PI/2,led);
   this.colliders.push([x-1.0,x+1.0,z-1.55,z+1.55]);
  });
  // Fensterrahmen, Regale und farbige Wandakzente.
  for(const x of [-6.2,6.2]){box(g,3.8,2.6,.08,x,2.7,-7.3,0x344d56);for(let i=0;i<3;i++)box(g,1.16,2.32,.09,x+(i-1)*1.23,2.7,-7.235,new T.MeshBasicMaterial({color:0x91c4cf}));box(g,3.9,.12,.28,x,1.39,-7.16,0xc7d1cc)}
  label(g,'ESCAPE THE MATHS',4.8,.65,5.8,3.65,7.31,Math.PI,'#294c56','#eaefdd');
 }
 mark(id,name,obj,x,z,yaw,led){obj.userData.station=id;this.targets.push(obj);if(!this.items[id])this.items[id]={id,name,x,z,yaw,led}}
 syncSoma(){if(this.updateSoma){this.updateSoma();this.renderer.shadowMap.needsUpdate=true}}
 setDone(id){this.items[id]?.led?.material.color.setHex(0x4bffaf)}
 unlock(){this.doorLED.material.color.setHex(0x4bffaf)}
 focus(id){const p=this.items[id];if(!p)return;this.camera.position.set(p.x,1.72,p.z);this.yaw=p.yaw;this.pitch=id==='exit'?-.05:id==='video'?.17:id==='soma'?-.09:-.105;this.jump=0;this.vy=0;this.camera.rotation.set(this.pitch,this.yaw,0);this.renderer.render(this.scene,this.camera)}
 setVideo(video){const tx=new T.VideoTexture(video);tx.colorSpace=T.SRGBColorSpace;this.screen.material.map=tx;this.screen.material.color.setHex(0xffffff);this.screen.material.needsUpdate=true;this.screenIdle.visible=false}
 clearVideo(){this.screen.material.map?.dispose();this.screen.material.map=null;this.screen.material.color.setHex(0xeaf0e9);this.screen.material.needsUpdate=true;this.screenIdle.visible=true}
 bind(){
  this.down=e=>{if(this.paused)return;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyE'].includes(e.code)){e.preventDefault();if(e.code==='KeyE'&&!e.repeat)this.interact();else this.keys.add(e.code)}};
  this.up=e=>this.keys.delete(e.code);this.blur=()=>this.keys.clear();window.addEventListener('keydown',this.down);window.addEventListener('keyup',this.up);window.addEventListener('blur',this.blur);
  this.move=e=>{if(this.paused)return;if(document.pointerLockElement===this.canvas||this.drag){this.yaw-=e.movementX*.0025;this.pitch=T.MathUtils.clamp(this.pitch-e.movementY*.0025,-1.35,1.2)}};
  this.pointerDown=e=>{if(this.paused)return;this.drag=true;this.dragStart=[e.clientX,e.clientY];if(e.pointerType==='mouse'&&document.pointerLockElement!==this.canvas){try{const p=this.canvas.requestPointerLock();p?.catch(()=>{})}catch{}}};
  this.pointerUp=e=>{if(!this.drag)return;const moved=Math.hypot(e.clientX-this.dragStart[0],e.clientY-this.dragStart[1]);this.drag=false;if(!this.paused&&moved<6&&this.hit)this.interact()};
  this.canvas.addEventListener('pointerdown',this.pointerDown);window.addEventListener('pointermove',this.move);window.addEventListener('pointerup',this.pointerUp);
 }
 interact(){if(this.hit&&!this.paused){this.onUse(this.hit)}}
 pause(){this.paused=true;this.keys.clear();this.drag=false;if(document.pointerLockElement===this.canvas)document.exitPointerLock()}
 resume(){this.paused=false;this.keys.clear()}
 can(x,z){return Math.abs(x)<8.55&&Math.abs(z)<7.03&&!this.colliders.some(([x0,x1,z0,z1])=>x>x0-.28&&x<x1+.28&&z>z0-.28&&z<z1+.28)}
 frame(){if(this.dead)return;this.raf=requestAnimationFrame(()=>this.frame());const time=performance.now(),dt=Math.min(.045,(time-this.last)/1000);this.last=time;
  if(this.paused)return;
  if(!this.paused){
  const a=(this.keys.has('KeyD')||this.keys.has('ArrowRight')?1:0)-(this.keys.has('KeyA')||this.keys.has('ArrowLeft')?1:0),b=(this.keys.has('KeyW')||this.keys.has('ArrowUp')?1:0)-(this.keys.has('KeyS')||this.keys.has('ArrowDown')?1:0);
  const speed=4.5*dt/Math.max(1,Math.hypot(a,b));const dx=(a*Math.cos(this.yaw)-b*Math.sin(this.yaw))*speed,dz=(-a*Math.sin(this.yaw)-b*Math.cos(this.yaw))*speed,p=this.camera.position;if(this.can(p.x+dx,p.z))p.x+=dx;if(this.can(p.x,p.z+dz))p.z+=dz;
  if(this.keys.has('Space')&&this.jump===0)this.vy=4.1;this.jump=Math.max(0,this.jump+this.vy*dt);this.vy=this.jump===0?0:this.vy-12*dt;p.y=1.72+this.jump;this.camera.rotation.set(this.pitch,this.yaw,0);
  this.ray.setFromCamera({x:0,y:0},this.camera);const hit=this.ray.intersectObjects(this.targets,true).find(h=>h.distance<4.2);let o=hit?.object;while(o&&!o.userData.station)o=o.parent;this.hit=o?.userData.station||null;this.onHint(this.hit?('E / Klick · '+this.items[this.hit].name):'');
  }this.renderer.render(this.scene,this.camera)
 }
 destroy(){this.dead=true;cancelAnimationFrame(this.raf);this.pause();window.removeEventListener('resize',this.resize);window.removeEventListener('keydown',this.down);window.removeEventListener('keyup',this.up);window.removeEventListener('blur',this.blur);window.removeEventListener('pointermove',this.move);window.removeEventListener('pointerup',this.pointerUp);this.scene.traverse(o=>{o.geometry?.dispose();const m=o.material;if(m){m.map?.dispose();m.dispose()}});this.renderer.dispose();this.canvas.remove()}
}
