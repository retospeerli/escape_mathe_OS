// Level 1a: original indoor research hall. Keep the historical module filename
// and access-code route for compatibility with existing saved usernames.
import * as T from '../vendor/three.module.min.js';
import {BridgeExamState,EXAM_NAMES,TANKS,COOLANT} from './bridge-exam-state.js?v=0.10.2';
import {configureRenderer,makeEnvironment} from '../core/visual-quality.js';
import {LabAudio} from '../core/lab-engine.js';
import {coneMaterial,coneSparks,hologramMaterial} from './hologram-visuals.js?v=0.10.2';
import {ExamHUD} from './exam-hud.js?v=0.10.2';
import {schoolEnvironment,preloadWindowPanorama} from '../core/schoolroom-materials.js';
import {V,lock,emit,materialSet,Batch,part,instanced,makeHall,bench,tags,wheel,mergeGeometries} from './exam-architecture.js?v=0.10.6';
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),TAU=Math.PI*2;
const $=id=>document.getElementById(id);
export const EXAM_LAYOUT=[[-4.72,16,Math.PI/2],[4.72,8,-Math.PI/2],[-4.72,0,Math.PI/2],[4.72,-8,-Math.PI/2],[0,-21.45,0]];
const noDraw=()=>new T.MeshBasicMaterial({visible:false,side:T.DoubleSide});
function updateAngle(object,target,dt){object.rotation.z+=(target-object.rotation.z)*Math.min(1,dt*7);}
function cellMaterial(){
 return new T.ShaderMaterial({transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:true,
  uniforms:{uTime:{value:0},uSolved:{value:0}},
  vertexShader:`attribute float aCell;varying float vCell;varying vec3 vN,vW;void main(){vCell=aCell;vec4 p=instanceMatrix*vec4(position,1.);vec4 w=modelMatrix*p;vW=w.xyz;vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform float uTime,uSolved;varying float vCell;varying vec3 vN,vW;void main(){float fres=pow(1.-abs(dot(normalize(vN),normalize(cameraPosition-vW))),2.);float scan=pow(.5+.5*sin(vW.y*65.-uTime*5.),8.);vec3 c=vec3(.12,.76,1.);float a=.25+.38*fres+.14*scan;if(uSolved>.5){if(vCell<9.){c=vec3(.18,.20,.25);a*=.31;}else if(vCell<15.){c=vec3(1.,.52,.12);a*=.64;}else{c=vec3(.22,1.,.73);a*=1.36;}}gl_FragColor=vec4(c*(1.15+fres+scan*.22),min(a,.84));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`});
}
export class BridgeMission{
 constructor(container,{onDone=()=>{},onComplete=()=>{},onWin=()=>{},onFeedback=()=>{}}={}){
  this.container=container;this.onDone=onDone;this.onComplete=onComplete;this.onWin=onWin;this.feedback=onFeedback;this.state=new BridgeExamState();this.audio=new LabAudio();this.keys=new Set();this.stations=[];this.obstacles=[];this.dialogOpen=false;this.inputOpen=false;this.disposed=false;this.running=false;this.won=false;this.frameNo=0;
  this.scene=new T.Scene();this.scene.background=new T.Color(0xe3d9c8);this.camera=new T.PerspectiveCamera(64,1,.06,85);this.camera.position.set(0,1.72,22.3);this.camera.rotation.order='YXZ';this.yaw=0;this.pitch=-.025;
  this.ray=new T.Raycaster();this.ray.far=4.4;this.ndc=new T.Vector2();this.hits=[];this.lastTime=0;this.shadowOrigin=V(0,0,999);this.dummy=new T.Object3D();this.shadowOffset=V(-3.6,5.65,3.3);this.shadowDepth=this.shadowOffset.clone().normalize();this.shadowX=V(0,1,0).cross(this.shadowDepth).normalize();this.shadowY=V().crossVectors(this.shadowDepth,this.shadowX);this.shadowFocus=V();
  this.renderer=new T.WebGLRenderer({antialias:true,alpha:false});configureRenderer(this.renderer,false);this.renderer.toneMappingExposure=.98;this.renderer.shadowMap.autoUpdate=false;
  this.canvas=this.renderer.domElement;this.canvas.tabIndex=0;Object.assign(this.canvas.style,{position:'absolute',inset:'0',zIndex:'1'});container.appendChild(this.canvas);
  this.env=schoolEnvironment(this.renderer);if(this.env)this.scene.environment=this.env.texture;
  this.M=materialSet();this.materials=new Set(Object.values(this.M));this.sharedMaps=new Set();for(const m of this.materials)for(const v of Object.values(m))if(v?.isTexture)this.sharedMaps.add(v);
  this.scene.add(new T.HemisphereLight(0xfff4e2,0xc5a780,1.12));
  this.sun=new T.DirectionalLight(0xfff7eb,1.65);this.sun.castShadow=true;this.sun.shadow.mapSize.set(2048,2048);const cam=this.sun.shadow.camera;cam.left=-12;cam.right=12;cam.top=12;cam.bottom=-12;cam.near=.2;cam.far=34;this.sun.shadow.normalBias=.025;this.sun.shadow.bias=-.00012;this.scene.add(this.sun,this.sun.target);this.updateSun(true);
  this.batches=new Batch(this.scene);makeHall(this.scene,this.M,this.batches);
  this.stationPressure();this.stationCoolant();this.stationEnergy();this.stationBalance();this.stationDoor();
  this.staticMeshes=this.batches.finish();
  // Four faint light shafts below the recessed bay luminaires, merged into
  // one transparent pass. A soft Fresnel/height fade, never raymarching.
  const shafts=[];for(const st of this.stations.slice(0,4)){
   const geo=new T.CylinderGeometry(.29,1.42,3.65,30,1,true);geo.translate(0,2.29,-.65);geo.applyMatrix4(st.root.matrix);shafts.push(geo);
  }
  const shaftGeo=mergeGeometries(shafts);shafts.forEach(geo=>geo.dispose());
  const shaftMat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,toneMapped:true,
   vertexShader:'varying vec3 w,n;void main(){w=(modelMatrix*vec4(position,1.)).xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
   fragmentShader:`varying vec3 w,n;void main(){float h=clamp((w.y-.465)/3.65,0.,1.);float f=abs(dot(normalize(n),normalize(cameraPosition-w)));float fade=smoothstep(.05,.56,h)*(1.-smoothstep(.94,1.,h))*smoothstep(.04,.46,f);gl_FragColor=vec4(.57,.79,1.,fade*.036);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
  part(this.scene,shaftGeo,shaftMat);
  // 120 fine motes in the enclosed air; one draw call, no shadows.
  const gp=new T.BufferGeometry(),p=new Float32Array(120*3),seed=new Float32Array(120);for(let i=0;i<120;i++){p.set([((i*.618)%1-.5)*12,.2+((i*.754)%1)*5.4,((i*.381966)%1-.5)*49],i*3);seed[i]=(i*.41421)%1;}
  gp.setAttribute('position',new T.BufferAttribute(p,3));gp.setAttribute('aSeed',new T.BufferAttribute(seed,1));
  const dust=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uTime:{value:0}},vertexShader:`attribute float aSeed;uniform float uTime;varying float vA;void main(){vec3 p=position;p.y+=.09*sin(uTime*.31+aSeed*18.);p.x+=.08*cos(uTime*.24+aSeed*44.);vec4 mv=modelViewMatrix*vec4(p,1.);vA=.3+.3*sin(uTime*.7+aSeed*91.);gl_PointSize=clamp(6./max(1.,-mv.z),1.,3.);gl_Position=projectionMatrix*mv;}`,fragmentShader:`varying float vA;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.56,.85,1.,vA*(1.-smoothstep(.1,1.,r))*.38);}`});
  this.dust= new T.Points(gp,dust);this.dust.frustumCulled=false;lock(this.dust);this.scene.add(this.dust);
  this.hud=new ExamHUD(container,this);this.resize();this.bind();
 }
 station(i){
  const [x,z,yaw]=EXAM_LAYOUT[i],root=new T.Group();root.name=EXAM_NAMES[i];root.position.set(x,0,z);root.rotation.y=yaw;lock(root);this.scene.add(root);
  const detail=new T.Group();root.add(detail);const b=this.batches.scope(root.matrix);const s={index:i,root,detail,b,targets:[],refresh(){},update(){},distance:Infinity};this.stations.push(s);
  if(i<4){
   const side=Math.sign(x);this.obstacles.push({x1:side<0?-6.5:3.42,x2:side<0?-3.42:6.5,z1:z-2.45,z2:z+2.45});
   // Separate recessed service bays: narrow chamfered frame, open front,
   // warm-white integrated lighting and painted floor boundary.
   const M=this.M;
   for(const dx of [-2.25,2.25]){
    b.beam(M.schoolWood,[dx,.10,-1.42],[dx,3.66,-1.42],.11,8);
    b.beam(M.schoolWood,[dx,3.66,-1.42],[dx*.83,4.27,-1.06],.11,8);
    b.beam(M.chrome,[dx,.12,-1.31],[dx,3.56,-1.31],.029);
    b.add(new T.PlaneGeometry(.055,2.1),M.cyan,dx,.029,-.39,-Math.PI/2);
   }
   b.beam(M.schoolWood,[-1.87,4.27,-1.06],[1.87,4.27,-1.06],.115,8);
   b.add(new T.PlaneGeometry(3.60,.074),M.white,0,4.12,-.96,Math.PI/2);
   b.add(new T.PlaneGeometry(4.55,.040),M.cyan,0,.028,.67,-Math.PI/2);
  }
  return s;
 }
 target(s,object,fn){object.userData.action=fn;s.targets.push(object);return object;}
 stationPressure(){
  const s=this.station(0),b=s.b,g=s.detail,M=this.M;bench(b,M);
  const valves=[],fluids=[],xs=[-1.48,-.50,.50,1.48],colors=[0x5acbff,0x46f1b4,0xa890ff,0xffbf5d];
  const fluidMat=emit(0xffffff,1.05);fluidMat.emissive.setHex(0x37586a);fluidMat.roughness=.12;
  const fluidMesh=new T.InstancedMesh(new T.CylinderGeometry(.202,.202,1,28),fluidMat,4);fluidMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);g.add(fluidMesh);
  for(let i=0;i<4;i++){
   const x=xs[i],h=1.58,y=1.22;const [n,d]=TANKS[i];
   b.cylinder(M.titanium,.35,.14,x,y,0,.39);b.cylinder(M.chrome,.285,.10,x,y+.13,0,.31);b.torus(M.chrome,.255,.028,x,y+.205,0,Math.PI/2);
   b.cylinder(M.chrome,.32,.12,x,y+h+.18,0,.27);b.torus(M.chrome,.255,.025,x,y+h+.105,0,Math.PI/2);
   b.add(new T.CylinderGeometry(.235,.235,h,32,1,true),M.glass,x,y+.19+h/2,0);
   for(const j of [-1,1])b.beam(M.chrome,[x+j*.24,y+.19,-.06],[x+j*.24,y+h+.12,-.06],.016);
   b.pipe(i%2?M.chrome:M.copper,[[x,y+h+.22,0],[x,y+h+.41,0],[x,y+h+.49,-.18],[x,y+h+.49,-.42],[x,y+h+.29,-.53]],.063);
   b.pipe(M.chrome,[[x,y+.1,0],[x,y-.01,.24],[x,y+.19,.51],[x,y+.20,.67]],.066);
   b.cylinder(M.copper,.095,.11,x,y+.20,.55,.095,Math.PI/2);
   const w=wheel(g,M.copper,x,y+.20,.73,()=>this.act(0,'tank',i));valves.push(w.o);s.targets.push(w.hit,w.o);
   fluidMesh.setColorAt(i,new T.Color(colors[i]));fluids.push({x,part:n/d,height:h*n/d,base:y+.19});
  }
  b.pipe(M.copper,[[-1.75,3.1,-.54],[-1.3,3.10,-.54],[0,3.10,-.54],[1.3,3.10,-.54],[1.75,3.1,-.54]],.092);
  const receiver=part(g,new T.CylinderGeometry(.102,.102,1,20),M.cyan,0,1.3,.40,0,0,0,true);receiver.scale.y=.001;
  b.cylinder(M.chrome,.16,.14,0,1.23,.40);b.add(new T.CylinderGeometry(.13,.13,1.37,28,1,true),M.glass,0,1.98,.40);b.cylinder(M.chrome,.16,.085,0,2.66,.40);
  tags(g,TANKS.map(([n,d],i)=>({label:'TANK '+(i+1),value:n+'/'+d,x:xs[i],y:3.47,z:.25,w:.86,h:.49})));
  s.update=dt=>{let total=0;const o=this.dummy;for(let i=0;i<4;i++){const sel=this.state.tanks.includes(i),f=fluids[i];if(sel)total+=f.part;updateAngle(valves[i],sel?Math.PI/2:0,dt);f.height+=((sel?.035:1.58*f.part)-f.height)*Math.min(1,dt*4);o.position.set(f.x,f.base+f.height/2,0);o.scale.set(1,f.height,1);o.rotation.set(0,0,0);o.updateMatrix();fluidMesh.setMatrixAt(i,o.matrix);}fluidMesh.instanceMatrix.needsUpdate=true;const h=Math.max(.001,total*1.28);receiver.scale.y+=(h-receiver.scale.y)*Math.min(1,dt*4);receiver.position.y=1.30+receiver.scale.y/2;};s.update(0);fluidMesh.computeBoundingSphere();
 }
 stationCoolant(){
  const s=this.station(1),b=s.b,g=s.detail,M=this.M;bench(b,M,4.5);
  const xs=[-1.64,-.82,0,.82,1.64],handles=[],tubePos=[],dials=[],dialGeo=[];
  for(let i=0;i<5;i++){
   const x=xs[i];b.pipe(M.chrome,[[x,1.18,-.36],[x,1.31,-.22],[x,1.50,.12],[x,2.84,.12],[x,3.19,-.06],[x,3.27,-.46]],.113);
   for(const y of [1.64,2.84]){b.cylinder(M.titanium,.20,.075,x,y,.12);b.torus(M.copper,.15,.022,x,y+.045,.12,Math.PI/2);}
   b.pipe(M.copper,[[x,1.84,.12],[x,1.84,.4],[x,1.84,.55]],.09);b.cylinder(M.chrome,.15,.11,x,1.84,.48,.14,Math.PI/2);
   const w=wheel(g,M.copper,x,1.84,.72,()=>this.act(1,'coolant',i));handles.push(w.o);s.targets.push(w.hit,w.o);
   b.cylinder(M.chrome,.19,.09,x,2.62,.35,.19,Math.PI/2);b.torus(M.titanium,.151,.024,x,2.62,.415);
   tubePos.push([x,2.24,.12,1,1,1]);
   // Each manometer is one atlas label and a separate fine needle, not a box.
   dials.push({label:'ABCDE'[i],value:COOLANT[i],x,y:3.48,z:.29,w:.79,h:.55});
  }
  // White dial faces with printed tick marks, reused on every pressure gauge.
  const c=document.createElement('canvas');c.width=c.height=256;const q=c.getContext('2d');q.fillStyle='#e5e7df';q.fillRect(0,0,256,256);q.strokeStyle='#21313a';q.lineWidth=4;
  for(let j=0;j<=10;j++){const a=(-.78+j*.156)*Math.PI;q.beginPath();q.moveTo(128+Math.sin(a)*90,128-Math.cos(a)*90);q.lineTo(128+Math.sin(a)*112,128-Math.cos(a)*112);q.stroke();}q.fillStyle='#162f37';q.font='bold 27px sans-serif';q.textAlign='center';q.fillText('bar',128,191);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const faceMat=new T.MeshBasicMaterial({map:tex,toneMapped:false});
  const dial=instanced(g,new T.CircleGeometry(.147,32),faceMat,xs.map(x=>[x,2.62,.41,1,1,1]));const needle=instanced(g,new T.CylinderGeometry(.009,.018,.11,7).translate(0,.045,0),M.copper,xs.map(x=>[x,2.62,.423,1,1,1,0,0,-.95]));needle.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const tubeMat=emit(0xffffff,.8);tubeMat.emissive.setHex(0x124878);
  const tubes=instanced(g,new T.CylinderGeometry(.121,.121,.47,24),tubeMat,tubePos),on=new T.Color(0x83ffde),off=new T.Color(0x28567d);
  b.pipe(M.copper,[[-2.05,3.27,-.48],[-1.1,3.27,-.48],[0,3.27,-.48],[1.1,3.27,-.48],[2.05,3.27,-.48]],.14);
  tags(g,dials);s.refresh=()=>{for(let i=0;i<5;i++){const active=this.state.coolant.includes(i);tubes.setColorAt(i,active?on:off);const o=this.dummy;o.position.set(xs[i],2.62,.423);o.scale.set(1,1,1);o.rotation.set(0,0,active?.85:-.95);o.updateMatrix();needle.setMatrixAt(i,o.matrix);}tubes.instanceColor.needsUpdate=true;needle.instanceMatrix.needsUpdate=true;};s.refresh();
  s.update=dt=>{for(let i=0;i<5;i++)updateAngle(handles[i],this.state.coolant.includes(i)?Math.PI/2:0,dt);};
 }
 stationEnergy(){
  const s=this.station(2),b=s.b,g=s.detail,M=this.M;
  b.cylinder(M.titanium,1.30,.20,0,.12,0,1.47,0,0,64,true);
  b.cylinder(M.chrome,1.10,.12,0,.29,0,1.30,0,0,64);b.cylinder(M.copper,.69,.17,0,.42,0,.95,0,0,64);
  b.torus(M.cyan,1.20,.024,0,.265,0,Math.PI/2);b.torus(M.cyan,.75,.025,0,.49,0,Math.PI/2);
  b.cylinder(M.glass,.61,.045,0,.52,0,.64,0,0,48);
  const coneMat=coneMaterial(4.6),cone=part(g,new T.CylinderGeometry(1.97,.37,4.6,56,1,true),coneMat,0,2.85,0);cone.renderOrder=2;
  const sparks=coneSparks(4.6,.37,1.97,96);sparks.points.position.y=.13;g.add(sparks.points);this.sparkEffect=sparks;
  const grid=new T.Group();grid.position.set(0,2.81,0);grid.rotation.y=.32;g.add(grid);
  const geo=new T.IcosahedronGeometry(.285,0),ids=new Float32Array(24);for(let i=0;i<24;i++)ids[i]=i;geo.setAttribute('aCell',new T.InstancedBufferAttribute(ids,1));
  const mat=cellMaterial(),poses=[];for(let i=0;i<24;i++){poses.push([(i%4-1.5)*.72,(Math.floor(i/4)%3-1)*.78,(Math.floor(i/12)-.5)*.80,1,1.25,1,0,i*.24,0]);}
  const cells=instanced(grid,geo,mat,poses);cells.name='24 holografische Energie-Zellen';this.energyCells=cells;this.target(s,cells,()=>this.openInput(2));
  const hit=part(g,new T.CylinderGeometry(1.4,1.4,3.1,18),noDraw(),0,2.05,0);this.target(s,hit,()=>this.openInput(2));
  tags(g,[{label:'ENERGIE-RASTER',value:'24 ZELLEN',x:0,y:1.08,z:1.1,w:1.94,h:.46}]);
  s.refresh=()=>{mat.uniforms.uSolved.value=this.state.solved.has(2)?1:0;};
  s.update=dt=>{const t=coneMat.uniforms.uTime.value+=dt;sparks.mat.uniforms.uTime.value=t;mat.uniforms.uTime.value=t;grid.rotation.y=.32+t*.16;};
 }
 stationBalance(){
  const s=this.station(3),b=s.b,g=s.detail,M=this.M;bench(b,M,4.5);
  b.cylinder(M.titanium,.72,.12,0,1.23,0,.9);b.cylinder(M.chrome,.25,.21,0,1.39,0,.35);b.cylinder(M.chrome,.095,.99,0,1.92,0,.14);b.torus(M.copper,.23,.028,0,2.39,0);
  const pivot=new T.Group();pivot.position.set(0,2.42,0);g.add(pivot);this.balancePivot=pivot;
  const pb=new Batch(pivot);pb.beam(M.chrome,[-1.36,0,0],[1.36,0,0],.06,24);pb.cylinder(M.copper,.14,.16,0,0,0,.14,Math.PI/2);pb.finish();
  const pans=[];
  for(const side of [-1,1]){
   const pan=new T.Group();pan.position.set(side*1.21,-.58,0);pivot.add(pan);pans.push(pan);
   const q=new Batch(pan);q.beam(M.chrome,[-.40,.04,.12],[0,.61,0],.014);q.beam(M.chrome,[.40,.04,.12],[0,.61,0],.014);q.beam(M.chrome,[0,.04,-.37],[0,.61,0],.014);
   q.cylinder(M.copper,.47,.07,0,0,0,.36,0,0,48);q.torus(M.chrome,.44,.025,0,.038,0,Math.PI/2);
   if(side<0){for(const x of [-.25,0,.25]){q.cylinder(M.chrome,.105,.26,x,.18,0,.105);q.torus(M.titanium,.095,.013,x,.31,0,Math.PI/2);}q.torus(M.cyan,.27,.045,0,.48,0,Math.PI/2);}
   else{q.cylinder(M.chrome,.23,.36,0,.23,0,.27);q.torus(M.copper,.225,.023,0,.39,0,Math.PI/2);}
   q.finish();
  }
  // Frameless labels face the aisle and are positioned in front of the glass.
  tags(g,[{label:'WOLFRAM',value:'3 × x',x:-1.46,y:2.97,z:.81,w:1.03,h:.44},{label:'AUFTRIEB',value:'−3/4 kg',x:0,y:3.22,z:.67,w:1.08,h:.53},{label:'KALIBRIERUNG',value:'9/2 kg',x:1.43,y:2.97,z:.81,w:1.10,h:.53}]);
  const hoodGeo=new T.SphereGeometry(1.93,48,24,0,TAU,0,Math.PI/2);hoodGeo.scale(1,1.14,.68);
  const hood=part(g,hoodGeo,M.glass,0,1.15,0);this.target(s,hood,()=>this.openInput(3));
  const hit=part(g,new T.CylinderGeometry(1.35,1.35,1.4,16),noDraw(),0,1.9,0);this.target(s,hit,()=>this.openInput(3));
  let angle=.19,velocity=0;s.update=dt=>{const goal=this.state.solved.has(3)?0:.19;velocity+=(goal-angle)*29*dt;velocity*=Math.exp(-5.1*dt);angle+=velocity*dt;if(this.state.solved.has(3)&&Math.abs(angle)<.00012&&Math.abs(velocity)<.00012)angle=velocity=0;pivot.rotation.z=angle;for(const pan of pans)pan.rotation.z=-angle;};
 }
 stationDoor(){
  const s=this.station(4),b=s.b,g=s.detail,M=this.M,cy=2.30,r=2.13;
  // Full internal bulkhead with a real circular aperture. Behind it is a
  // short, closed vestibule, not an exterior or a black terrain void.
  const wall=new T.Shape();wall.moveTo(-6.83,0);wall.lineTo(6.83,0);wall.lineTo(6.83,6.11);wall.lineTo(-6.83,6.11);wall.closePath();
  const hole=new T.Path();hole.absarc(0,cy,r,0,TAU,true);wall.holes.push(hole);
  b.add(new T.ExtrudeGeometry(wall,{depth:.20,bevelEnabled:false,curveSegments:64}),M.titanium,0,0,-.19,0,0,0,true);
  b.torus(M.chrome,2.22,.105,0,cy,.025);b.torus(M.copper,2.46,.075,0,cy,.038);b.torus(M.cyan,2.37,.026,0,cy,.077);
  // Door leaves are real machined semicircles with curved integral ribs.
  const leaves=[];
  for(const side of [-1,1]){
   const leaf=new T.Group();leaf.position.set(0,cy,-.21);g.add(leaf);const sector=new T.Shape();
   sector.moveTo(0,side===1?-r:r);sector.absarc(0,0,r,side===1?-Math.PI/2:Math.PI/2,side===1?Math.PI/2:Math.PI*1.5,false);sector.closePath();
   const lb=new Batch(leaf);lb.add(new T.ExtrudeGeometry(sector,{depth:.13,bevelEnabled:true,bevelSize:.045,bevelThickness:.025,bevelSegments:2,curveSegments:56}),M.chrome,0,0,0,0,0,0,true);
   for(const y of [-1.25,-.63,0,.63,1.25]){const edge=Math.sqrt(r*r-y*y)-.18;lb.beam(M.titanium,[side*.17,y,.17],[side*edge,y,.17],.045);}
   lb.finish();leaves.push({leaf,side});
  }
  const bolts=new T.InstancedMesh(new T.CylinderGeometry(.075,.115,.48,16),M.copper,10);bolts.instanceMatrix.setUsage(T.DynamicDrawUsage);g.add(bolts);
  const coreMat=hologramMaterial(0x5af4ed),core=part(g,new T.IcosahedronGeometry(.42,1),coreMat,0,cy,.39,0,0,0,true);this.target(s,core,()=>this.openInput(4));
  const coreRings=new T.Group();coreRings.position.set(0,cy,0);g.add(coreRings);part(coreRings,new T.TorusGeometry(.62,.05,8,40),M.titanium,0,0,.20);part(coreRings,new T.TorusGeometry(.55,.023,8,40),M.cyan,0,0,.23);const hit=part(g,new T.SphereGeometry(.75,16,12),noDraw(),0,cy,.32);this.target(s,hit,()=>this.openInput(4));
  tags(g,[{label:'HAUPTSCHLEUSE',value:'BRUCH-OVERRIDE',x:0,y:4.97,z:.25,w:2.30,h:.48}]);
  this.door={progress:0,leaves,bolts,core};
  s.update=dt=>{
   coreMat.uniforms.uTime.value+=dt;core.rotation.y+=dt*.6;core.rotation.x+=dt*.35;
   const D=this.door;if(this.state.complete)D.progress=Math.min(1,D.progress+dt*.52);const p=D.progress,boltPhase=clamp(p*3,0,1),slide=clamp((p-.24)/.76,0,1),e=slide*slide*(3-2*slide);
   const o=this.dummy;for(let i=0;i<10;i++){const a=TAU*i/10,rr=2.09+.52*boltPhase;o.position.set(rr*Math.cos(a),cy+rr*Math.sin(a),.14);o.rotation.set(0,0,a-Math.PI/2);o.scale.set(1,1,1);o.updateMatrix();bolts.setMatrixAt(i,o.matrix);}bolts.instanceMatrix.needsUpdate=true;
   for(const l of leaves)l.leaf.position.x=l.side*2.24*e;
   core.scale.setScalar(Math.max(.001,1-boltPhase));core.visible=!this.state.complete||boltPhase<1;coreRings.scale.setScalar(Math.max(.001,1-boltPhase));coreRings.visible=core.visible;
  };s.update(0);bolts.computeBoundingSphere();
 }
 updateSun(force=false){
  // Snap the centre in the light camera's actual horizontal and vertical
  // texel axes, not merely in world Z. Fixed direction, no frame allocation.
  const step=24/2048,z=this.camera.position.z;
  if(!force&&Math.abs(z-this.shadowOrigin.z)<step)return;this.shadowOrigin.z=z;
  const p=this.shadowFocus.set(0,0,z),u=p.dot(this.shadowX),v=p.dot(this.shadowY);
  p.addScaledVector(this.shadowX,Math.round(u/step)*step-u).addScaledVector(this.shadowY,Math.round(v/step)*step-v);
  this.sun.target.position.copy(p);this.sun.position.copy(p).add(this.shadowOffset);this.sun.target.updateMatrixWorld();this.renderer.shadowMap.needsUpdate=true;
 }
 resize(){const w=this.container.clientWidth||960,h=this.container.clientHeight||600;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
 async preload(progress=()=>{}){await preloadWindowPanorama();progress(65);this.resize();this.renderer.shadowMap.needsUpdate=true;this.scene.updateMatrixWorld(true);if(this.renderer.compileAsync)await this.renderer.compileAsync(this.scene,this.camera);progress(93);this.updateVisibility();this.renderer.render(this.scene,this.camera);progress(100);}
 near(i=this.state.stage){const s=this.stations[i];if(!s)return false;return Math.hypot(this.camera.position.x-s.root.position.x,this.camera.position.z-s.root.position.z)<5.1;}
 openInput(i){if(i!==this.state.stage||i<2||this.dialogOpen||!this.near(i))return false;this.inputOpen=true;this.releaseMouse();this.hud.show(i,true);this.syncHUD();return true;}
 closeInput(){this.inputOpen=false;this.hud.hide();this.syncHUD();if(this.running&&!this.dialogOpen&&!this.won)this.captureMouse();}
 act(i,action,value){
  const result=this.state.act(i,action,value);if(result.status==='locked'||result.status==='ignored')return result;
  this.audio.unlock();this.audio.play(result.status==='solved'?'taskComplete':result.status==='error'?'error':'click');this.stations[i].refresh();this.hud.refresh();
  if(result.status==='incomplete'){const msg=i===2?'Gib eine Zahl ein.':'Zähler und Nenner eingeben. Wähle das Bruchfeld mit Tab oder Klick.';this.feedback(msg);if(this.hud.index===i)this.hud.status.textContent=msg;}
  if(result.status==='error'){const msg='Nicht korrekt – versuche es erneut.';this.feedback(msg);if(this.hud.index===i)this.hud.status.textContent=msg;}
  if(result.status==='solved'){this.onDone(i);this.feedback('✓ '+EXAM_NAMES[i]+' freigegeben.');this.inputOpen=false;this.hud.hide();this.syncHUD();this.renderer.shadowMap.needsUpdate=true;if(this.state.complete){this.audio.play('levelComplete');this.onComplete();}if(i>=2&&this.running&&!this.dialogOpen)this.captureMouse();}
  return result;
 }
 bind(){
  this.listeners=[];const on=(target,type,fn)=>{target.addEventListener(type,fn);this.listeners.push([target,type,fn]);};
  on(window,'resize',()=>this.resize());on(document,'pointerlockchange',()=>{this.keys.clear();this.syncHUD();});on(window,'blur',()=>this.keys.clear());
  on(document,'keydown',e=>{
   if(!this.running||this.dialogOpen||this.won)return;const k=e.key.toLowerCase(),i=this.state.stage;
   if(i>=2&&i<=4&&(this.inputOpen||this.locked&&this.near(i))&&(/^[0-9]$/.test(k)||['backspace','delete','enter'].includes(k)||['tab','arrowdown','arrowup'].includes(k)&&this.inputOpen)){
    // Arrow keys remain movement when the HUD is not open. Tab/arrow fields
    // and full keyboard input work with focus on any keypad button.
    if(e.repeat&&k==='enter')return;e.preventDefault();if(!this.inputOpen&&!this.openInput(i))return;
    if(/^[0-9]$/.test(k))this.act(i,'digit',Number(k));else if(k==='backspace')this.act(i,'backspace');else if(k==='delete')this.act(i,'clear');else if(k==='enter')this.act(i,'submit');else if(i>=3)this.act(i,'field',1-this.state.field);return;
   }
   if(this.inputOpen&&k==='escape'){e.preventDefault();this.closeInput();return;}
   if(!this.locked||this.inputOpen)return;
   if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){e.preventDefault();this.keys.add(k);}
  });
  on(document,'keyup',e=>this.keys.delete(e.key.toLowerCase()));
  on(document,'mousemove',e=>{if(!this.locked||this.dialogOpen||this.inputOpen||!this.running)return;this.yaw-=e.movementX*.0022;this.pitch=clamp(this.pitch-e.movementY*.0022,-1.36,1.36);});
  on(this.canvas,'click',()=>{if(!this.running||this.dialogOpen||this.inputOpen||this.won)return;this.audio.unlock();if(!this.locked){this.captureMouse();return;}const hit=this.pick();hit?.object.userData.action?.(hit);});
  on(this.canvas,'contextmenu',e=>e.preventDefault());
 }
 get locked(){return document.pointerLockElement===this.canvas;}
 captureMouse(){if(!this.running||this.dialogOpen||this.inputOpen||this.locked)return;try{this.canvas.requestPointerLock?.()?.catch?.(()=>{});}catch{}}
 releaseMouse(){if(this.locked)document.exitPointerLock();this.keys.clear();}
 syncHUD(){const active=this.running&&!this.dialogOpen&&!this.won&&!this.inputOpen;const c=$('crosshair'),h=$('captureHint'),r=$('reachHint');if(c)c.hidden=!(active&&this.locked);if(h){h.hidden=!active||this.locked;if(active&&!this.locked)h.textContent='Ins Labor klicken, um die Maussteuerung zu aktivieren.';}if(r&&!active)r.hidden=true;if(this.dialogOpen)this.hud.root.hidden=true;}
 pick(){const s=this.stations[this.state.stage];if(!s||!s.detail.visible)return null;this.camera.updateMatrixWorld();s.root.updateWorldMatrix(true,true);this.ray.setFromCamera(this.ndc,this.camera);this.hits.length=0;this.ray.intersectObjects(s.targets,false,this.hits);return this.hits[0]||null;}
 collides(x,z){for(const b of this.obstacles)if(x>b.x1-.24&&x<b.x2+.24&&z>b.z1-.24&&z<b.z2+.24)return true;if(z<-20.91&&(this.door.progress<.98||Math.abs(x)>1.52))return true;return false;}
 updateVisibility(){
  // All static apparatus are one shared set of material batches and remain
  // visible. Only costly animated internals / tags are distance culled.
  for(const s of this.stations){s.distance=Math.abs(s.root.position.z-this.camera.position.z);s.detail.visible=s.distance<11.6;}
  this.stations[4].detail.visible=true; // door never disappears
 }
 start(){this.running=true;this.dialogOpen=false;this.lastTime=performance.now();this.syncHUD();this.renderer.setAnimationLoop(now=>this.frame(now));this.captureMouse();}
 frame(now){
  if(!this.running||this.disposed)return;const dt=clamp((now-this.lastTime)/1000,0,.05);this.lastTime=now;const pos=this.camera.position;
  if(this.locked&&!this.dialogOpen&&!this.inputOpen&&!this.won){
   const f=(this.keys.has('w')||this.keys.has('arrowup')?1:0)-(this.keys.has('s')||this.keys.has('arrowdown')?1:0),r=(this.keys.has('d')||this.keys.has('arrowright')?1:0)-(this.keys.has('a')||this.keys.has('arrowleft')?1:0),speed=4.2*dt/(f&&r?Math.SQRT2:1);
   const nx=clamp(pos.x+(r*Math.cos(this.yaw)-f*Math.sin(this.yaw))*speed,-6.52,6.52),nz=clamp(pos.z+(-f*Math.cos(this.yaw)-r*Math.sin(this.yaw))*speed,-25.35,25.35);
   if(!this.collides(nx,pos.z))pos.x=nx;if(!this.collides(pos.x,nz))pos.z=nz;
   this.camera.rotation.set(this.pitch,this.yaw,0,'YXZ');this.camera.updateMatrixWorld();
   if(this.state.complete&&this.door.progress>=.98&&pos.z< -23.1){this.won=true;this.releaseMouse();this.hud.hide();this.syncHUD();this.onWin();}
  }
  this.updateVisibility();for(const s of this.stations)if(s.detail.visible)s.update(dt);this.dust.material.uniforms.uTime.value+=dt;
  if(!this.dialogOpen&&!this.won){
   const i=this.state.stage;if(this.inputOpen){if(this.hud.root.hidden)this.hud.show(i,true);}else if(this.near(i))this.hud.show(i,false);else this.hud.hide();
  }
  if(this.frameNo++%5===0){this.updateSun();this.renderer.shadowMap.needsUpdate=true;}
  if(this.locked&&!this.dialogOpen&&!this.inputOpen){const hit=this.pick(),hint=$('reachHint');if(hint){hint.hidden=!hit;hint.textContent=hit?(this.state.stage<2?'Linksklick · Ventil bedienen':'Linksklick · Prüfungs-HUD öffnen'):'';}}
  this.renderer.render(this.scene,this.camera);
 }
 stop(){this.running=false;this.inputOpen=false;this.releaseMouse();this.renderer.setAnimationLoop(null);this.hud.hide();this.syncHUD();}
 dispose(){if(this.disposed)return;this.stop();this.disposed=true;this.hud.dispose();for(const [target,type,fn] of this.listeners||[])target.removeEventListener(type,fn);const geometries=new Set(),materials=new Set(this.materials);this.scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)materials.add(m);});for(const g of geometries)g.dispose();const textures=new Set();for(const m of materials){for(const val of Object.values(m))if(val?.isTexture&&!this.sharedMaps.has(val))textures.add(val);m.dispose();}for(const t of textures)t.dispose();this.sparkEffect?.dispose();this.env?.dispose();this.renderer.dispose?.();this.canvas.remove();this.audio.ctx?.close?.();}
}
