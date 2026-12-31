import * as T from '../vendor/three.module.min.js';
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const GLOW_LAYER=7;
export const ghost=obj=>(obj.userData.noCollider=true,obj);
export const decor=obj=>(ghost(obj),obj.userData.ignoreRay=true,obj);
export const glow=obj=>(obj.layers.enable(GLOW_LAYER),obj);
export const mesh=(g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);return o;};
export const lightMat=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:false,toneMapped:false});
export function ring(radius,color=0x5fddff,tube=.012){const r=glow(decor(mesh(new T.TorusGeometry(radius,tube,8,72),lightMat(color,.88))));r.rotation.x=-Math.PI/2;return r;}
export function studioMap(){
 const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d'),grad=g.createLinearGradient(0,0,0,256);
 grad.addColorStop(0,'#c9e7ee');grad.addColorStop(.38,'#55707c');grad.addColorStop(.62,'#242b35');grad.addColorStop(1,'#586467');g.fillStyle=grad;g.fillRect(0,0,512,256);
 for(const x of [20,190,370]){g.fillStyle='#e7fbff';g.fillRect(x,40,78,9);g.fillStyle='#91c3d3';g.fillRect(x+8,112,14,48);}
 const tex=new T.CanvasTexture(c);tex.mapping=T.EquirectangularReflectionMapping;tex.colorSpace=T.SRGBColorSpace;return tex;
}
export function label(parent,w,h,x,y,z,lines,{dark=true}={}){
 const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*h/w);const g=c.getContext('2d'),tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const m=decor(mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:!dark,depthWrite:dark,toneMapped:false,side:T.DoubleSide})),x,y,z);parent.add(m);
 function set(rows){g.clearRect(0,0,c.width,c.height);if(dark){g.fillStyle='#102831';g.fillRect(0,0,c.width,c.height);g.strokeStyle='#63afbb';g.lineWidth=3;g.strokeRect(2,2,c.width-4,c.height-4);}
 rows.forEach((s,i)=>{g.font=(i===0?'600 ':'400 ')+Math.min(64,c.height/(rows.length+1)*.8)+'px system-ui';g.fillStyle=i===0?'#d6fdff':'#a9d8e1';g.textAlign='center';g.textBaseline='middle';g.fillText(s,c.width/2,c.height*(i+1)/(rows.length+1),c.width-32);});tex.needsUpdate=true;}
 set(lines);return {mesh:m,set};
}
const AXES={Q:[0,1,0,1],E:[0,1,0,-1],R:[1,0,0,1],F:[1,0,0,-1],T:[0,0,1,1],G:[0,0,1,-1]};
// Adapter nur für die neuen, kollisionsfreien Objekte. Keine Event-Listener,
// kein Eingriff in PointerLock, Raycaster, Bewegungs-/Rätsellogik.
export function ghostCarry(engine,obj,{grab,release,move,step=30,boundsMesh=obj,hint='Hologramm aufnehmen'}={}){
 ghost(obj);obj.userData.walkThrough=true;let turn=null;const target=V();
 function drop(){turn=null;engine.falling.delete(obj);release?.(obj);return true;}
 engine.register(obj,{solid:false,interactive:true,rotatable:true,rotateOnlyHeld:true,carryAssist:true,rotationStep:step,boundsMesh,hoverHint:hint,
  onClick(){if(grab?.(obj)===false)return;engine.select(obj);engine.grab(obj);},
  carryTarget(_o,e){const p=e.ray.ray.at(T.MathUtils.clamp(e.carryDistance,.85,1.65),target);const b=e.roomHalf-.32;p.x=T.MathUtils.clamp(p.x,-b,b);p.z=T.MathUtils.clamp(p.z,-b,b);p.y=T.MathUtils.clamp(p.y,.32,7.14);return p;},
  onMove(){move?.(obj);},onHeldPlace:drop,onCancelCarry:drop,onCarryLost:drop,onDrop:drop,
  onTurnCommand(mode){const a=AXES[mode];if(!a)return false;const from=obj.quaternion.clone(),to=new T.Quaternion().setFromAxisAngle(V(...a.slice(0,3)),a[3]*step*Math.PI/180).multiply(turn?.to||from);turn={from,to,t:0};engine.audio.play('rotate');return true;}
 });
 return {grab(){engine.select(obj);engine.grab(obj);},update(dt){if(turn){turn.t=Math.min(1,turn.t+dt/.18);obj.quaternion.slerpQuaternions(turn.from,turn.to,turn.t*turn.t*(3-2*turn.t));if(turn.t===1)turn=null;}}};
}
// Slab-Schnitt mit den Innenwänden. Eine Gerade reicht in BEIDE Richtungen,
// ein Strahl nur ab A. Enden an der Wand sind keine mathematischen Endpunkte.
export function clipLineInto(origin,dir,bounds,ray,a,b){
 let lo=ray?0:-Infinity,hi=Infinity;
 for(let i=0;i<3;i++){const x=origin.getComponent(i),d=dir.getComponent(i),min=bounds.min.getComponent(i),max=bounds.max.getComponent(i);if(Math.abs(d)<1e-9){if(x<min||x>max)return false;continue;}
 const a0=(min-x)/d,a1=(max-x)/d;lo=Math.max(lo,Math.min(a0,a1));hi=Math.min(hi,Math.max(a0,a1));if(lo>hi)return false;}
 a.copy(origin).addScaledVector(dir,lo);b.copy(origin).addScaledVector(dir,hi);return true;
}
export function clipLine(origin,dir,bounds,ray=false){const a=V(),b=V();return clipLineInto(origin,dir,bounds,ray,a,b)?[a,b]:null;}
export function hologramMaterial(color=0x43dfff){
 return new T.ShaderMaterial({uniforms:{uTime:{value:0},uColor:{value:new T.Color(color)}},side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:true,
 vertexShader:`varying vec3 vWorld; varying vec3 vNormal; void main(){vec4 w=modelMatrix*vec4(position,1.0);vWorld=w.xyz;vNormal=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`uniform float uTime; uniform vec3 uColor; varying vec3 vWorld; varying vec3 vNormal; void main(){vec3 eye=normalize(cameraPosition-vWorld);float fres=pow(1.0-abs(dot(normalize(vNormal),eye)),2.2);float scan=pow(0.5+0.5*sin(vWorld.y*65.0-uTime*4.5),9.0);float travel=pow(.5+.5*sin(vWorld.y*8.-uTime*2.5),9.);float flicker=.98+.02*sin(uTime*28.);float a=(.15+.32*fres+.09*scan+.12*travel)*flicker;vec3 col=mix(uColor,vec3(.27,1.,.92),travel*.25);gl_FragColor=vec4(col*(1.15+.65*fres+.25*scan),a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
}
export function coneMaterial(height=5.6){return new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,toneMapped:true,
 uniforms:{uTime:{value:0},uHeight:{value:height}},vertexShader:`varying vec3 p;varying vec3 n;varying vec3 w;void main(){p=position;n=normalize(mat3(modelMatrix)*normal);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
 fragmentShader:`uniform float uTime,uHeight;varying vec3 p;varying vec3 n;varying vec3 w;void main(){float h=clamp(p.y/uHeight+.5,0.,1.);float rim=pow(1.-abs(dot(normalize(n),normalize(cameraPosition-w))),2.3);float ends=smoothstep(0.,.055,h)*(1.-smoothstep(.78,1.,h));float wave=pow(.5+.5*sin(39.*h-uTime*2.8),8.);float interference=pow(.5+.5*sin(19.*h-uTime*1.6+sin(47.*h-uTime*2.)*.65),5.);float edgeFade=1.-smoothstep(.86,1.,rim);float a=ends*(.045+.067*rim+.074*wave+.035*interference)*(1.-.55*h)*edgeFade;vec3 c=mix(vec3(.035,.75,1.),vec3(.08,1.,.67),h);c=mix(c,vec3(.92,.13,.65),interference*.32*h);gl_FragColor=vec4(c*1.3,a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});}
// Selektiver Bloom: normaler Engine-Render bleibt unverändert; nur Layer 7
// wird separat auf halber Auflösung gerendert, weichgezeichnet und addiert.
// Kein globales Tone-Mapping, keine Änderungen an Licht/Rätseln anderer Levels.
export class SelectiveHologramBloom {
 constructor(engine){
  this.engine=engine;const r=engine.renderer;this.renderer=r;this.original=r.render;this.active=true;this.size=new T.Vector2();this.savedColor=new T.Color();
  const target=()=>new T.WebGLRenderTarget(1,1,{depthBuffer:true,type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
  this.a=target();this.b=target();this.c=target();
  this.scene=new T.Scene();this.camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const vertexShader='varying vec2 uvv;void main(){uvv=uv;gl_Position=vec4(position.xy,0.,1.);}';
  this.blur=new T.ShaderMaterial({vertexShader,uniforms:{image:{value:null},uStep:{value:new T.Vector2()}},fragmentShader:`varying vec2 uvv;uniform sampler2D image;uniform vec2 uStep;void main(){vec3 c=texture2D(image,uvv).rgb*.227027;for(int i=1;i<=4;i++){float f=float(i);float k=i==1?.1945946:i==2?.1216216:i==3?.054054:.016216;c+=(texture2D(image,uvv+uStep*f).rgb+texture2D(image,uvv-uStep*f).rgb)*k;}gl_FragColor=vec4(c,1.);}`,depthTest:false,depthWrite:false,toneMapped:false});
  this.composite=new T.ShaderMaterial({vertexShader,uniforms:{image:{value:null}},fragmentShader:'varying vec2 uvv;uniform sampler2D image;void main(){gl_FragColor=vec4(texture2D(image,uvv).rgb*.38,1.);}',depthTest:false,depthWrite:false,transparent:true,blending:T.AdditiveBlending,toneMapped:false});
  this.quad=mesh(new T.PlaneGeometry(2,2),this.blur);this.quad.frustumCulled=false;this.scene.add(this.quad);
  const self=this;r.render=function(scene,camera){const main=self.active&&scene===engine.scene&&camera===engine.camera&&r.getRenderTarget()===null;if(main)self.beforeRender?.();self.original.call(r,scene,camera);if(main)self.render(scene,camera);};
 }
 render(scene,camera){
  const r=this.renderer,draw=(s,c)=>this.original.call(r,s,c),size=r.getDrawingBufferSize(this.size),w=Math.max(1,Math.round(size.x*.5)),h=Math.max(1,Math.round(size.y*.5));
  if(this.a.width!==w||this.a.height!==h)for(const t of [this.a,this.b,this.c])t.setSize(w,h);
  const mask=camera.layers.mask,bg=scene.background,ac=r.autoClear,col=r.getClearColor(this.savedColor),alpha=r.getClearAlpha(),shadowUpdate=r.shadowMap.autoUpdate;
  try{
   r.shadowMap.autoUpdate=false;camera.layers.set(GLOW_LAYER);scene.background=null;r.autoClear=true;r.setClearColor(0,0);r.setRenderTarget(this.a);draw(scene,camera);
   camera.layers.mask=mask;scene.background=bg;
   this.quad.material=this.blur;this.blur.uniforms.image.value=this.a.texture;this.blur.uniforms.uStep.value.set(1.45/w,0);r.setRenderTarget(this.b);draw(this.scene,this.camera);
   this.blur.uniforms.image.value=this.b.texture;this.blur.uniforms.uStep.value.set(0,1.45/h);r.setRenderTarget(this.c);draw(this.scene,this.camera);
   r.setRenderTarget(null);r.autoClear=false;this.quad.material=this.composite;this.composite.uniforms.image.value=this.c.texture;draw(this.scene,this.camera);
  }finally{camera.layers.mask=mask;scene.background=bg;r.setRenderTarget(null);r.setClearColor(col,alpha);r.autoClear=ac;r.shadowMap.autoUpdate=shadowUpdate;}
 }
 dispose(){this.active=false;this.renderer.render=this.original;for(const t of [this.a,this.b,this.c])t.dispose();this.blur.dispose();this.composite.dispose();this.quad.geometry.dispose();}
}

// All effects below are decorative, allocation-free during update, and never cast shadows.
export function magicSparkTexture(){
 const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
 const grad=g.createRadialGradient(32,32,0,32,32,31);grad.addColorStop(0,'rgba(255,255,255,1)');grad.addColorStop(.11,'rgba(255,255,255,.94)');grad.addColorStop(.36,'rgba(255,255,255,.34)');grad.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=grad;g.fillRect(0,0,64,64);
 g.fillStyle='rgba(255,255,255,.8)';g.beginPath();g.moveTo(32,1);g.lineTo(35,29);g.lineTo(63,32);g.lineTo(35,35);g.lineTo(32,63);g.lineTo(29,35);g.lineTo(1,32);g.lineTo(29,29);g.closePath();g.fill();
 return new T.CanvasTexture(c);
}
export function coneSparks(height,r0=.34,r1=1.9,count=96){
 const geo=new T.BufferGeometry(),p=new Float32Array(count*3),seed=new Float32Array(count);
 for(let i=0;i<count;i++){p[i*3]=(i*.61803398875)%1;p[i*3+1]=(i*.754877666)%1;p[i*3+2]=Math.sqrt((i*.56984029+.18)%1);seed[i]=(i*.41421356)%1;}
 geo.setAttribute('position',new T.BufferAttribute(p,3));geo.setAttribute('aSeed',new T.BufferAttribute(seed,1));
 const tex=magicSparkTexture(),mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:true,
  uniforms:{uTime:{value:0},uHeight:{value:height},uR0:{value:r0},uR1:{value:r1},uSpark:{value:tex}},
  vertexShader:`attribute float aSeed; uniform float uTime,uHeight,uR0,uR1; varying float vTwinkle,vSeed,vFade;
   void main(){float h=fract(position.x+uTime*(.045+.032*aSeed));float a=position.y*6.2831853+uTime*(.22+.31*aSeed)+h*4.;
   float r=mix(uR0,uR1,h)*position.z*.87;vec3 p=vec3(r*cos(a),.39+h*uHeight,r*sin(a));
   vFade=smoothstep(0.,.09,h)*(1.-smoothstep(.84,1.,h));vTwinkle=.28+.72*pow(.5+.5*sin(uTime*(2.4+5.*aSeed)+aSeed*117.),3.);vSeed=aSeed;
   vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp((1.8+5.5*vTwinkle)*7./max(1.,-mv.z),1.2,13.);}`,
  fragmentShader:`uniform sampler2D uSpark;varying float vTwinkle,vSeed,vFade;void main(){float a=texture2D(uSpark,gl_PointCoord).a*vTwinkle*vFade;
   vec3 c=mix(vec3(.12,1.,1.),vec3(.2,.75,1.),vSeed);if(vSeed>.77)c=mix(vec3(1.,.31,.78),vec3(1.,.8,.28),smoothstep(.77,1.,vSeed));
   gl_FragColor=vec4(c*1.32,a*.86);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`});
 const points=decor(new T.Points(geo,mat));points.frustumCulled=false;points.castShadow=false;points.name='Lichtfunken · ein Points-Draw-Call';points.renderOrder=6;return {points,mat,dispose(){tex.dispose();}};
}
export function hudMaterial(){
 return new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.FrontSide,blending:T.AdditiveBlending,toneMapped:true,
 uniforms:{uTime:{value:0},uGrid:{value:1},uElement:{value:-1}},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 vUv;uniform float uTime,uGrid,uElement;void main(){
 vec2 p=vUv,q=min(p,1.-p);float edge=1.-smoothstep(.005,.016,min(q.x,q.y));
 float br=max((1.-smoothstep(.006,.01,q.x))*(1.-smoothstep(.085,.1,q.y)),(1.-smoothstep(.008,.014,q.y))*(1.-smoothstep(.045,.055,q.x)));
 vec2 grid=abs(fract(p*vec2(32.,16.)+.5)-.5);float lattice=(1.-smoothstep(.015,.036,min(grid.x,grid.y)))*uGrid;
 float vign=1.-smoothstep(.08,.45,min(q.x,q.y));float scan=.5+.5*sin(p.y*400.-uTime*3.);
 float sweep=exp(-pow((p.y-fract(uTime*.075))*23.,2.));float knot=exp(-dot(q*vec2(105.,53.),q*vec2(105.,53.)))*(.68+.32*sin(uTime*2.6));
 vec3 col=mix(vec3(.025,.28,.65),vec3(.07,.8,.96),p.y);float a=.038+.032*vign+.01*scan+.018*sweep+.032*lattice*vign;
 col+=vec3(.12,.48,.52)*(edge*.42+br*.85+knot*1.3);a+=edge*.20+br*.42+knot*.56;
 if(uElement>=0.){
   float u=(p.x-365./2048.)/(1318./2048.);float y=1.-500./1024.;if(uElement<.5)y-=125./1024.*sin(u*2.8*3.14159265);
   float pulseX=fract(uTime*.48);float along=exp(-pow((u-pulseX)*22.,2.))*step(0.,u)*step(u,1.);
   float fine=exp(-pow((p.y-y)*220.,2.));float halo=exp(-pow((p.y-y)*75.,2.));
   float pulse=along*(fine*.80+halo*.20);col=mix(col,uElement>1.5&&uElement<2.5?vec3(1.,.85,.2):vec3(.27,1.,1.),pulse);a+=pulse*.8;
 }
 gl_FragColor=vec4(col,clamp(a,0.,.85));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
}
// One GPU-simulated burst plus one short connection line; reused on every grab.
export function grabMagic(){
 const g=new T.BufferGeometry(),p=new Float32Array(36*3);
 for(let i=0;i<36;i++){const a=i*2.39996323,y=1-2*(i+.5)/36,r=Math.sqrt(1-y*y);p.set([r*Math.cos(a),y,r*Math.sin(a)],i*3);}
 g.setAttribute('position',new T.BufferAttribute(p,3));
 const tex=magicSparkTexture(),m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 uniforms:{uAge:{value:1},uSpark:{value:tex}},
 vertexShader:`uniform float uAge;varying float vA;void main(){float t=clamp(uAge,0.,1.);vec3 p=position*(.03+.62*t);vA=pow(1.-t,1.3);vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp((8.+17.*(1.-t))/max(1.,-mv.z),1.,14.);gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`uniform sampler2D uSpark;varying float vA;void main(){gl_FragColor=vec4(mix(vec3(.18,.9,1.),vec3(1.,.77,.25),vA),texture2D(uSpark,gl_PointCoord).a*vA);}`});
 const burst=decor(new T.Points(g,m));burst.frustumCulled=false;burst.visible=false;
 const lg=new T.BufferGeometry();lg.setAttribute('position',new T.BufferAttribute(new Float32Array(6),3).setUsage(T.DynamicDrawUsage));
 const lm=new T.LineBasicMaterial({color:0xa4faff,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});const trail=decor(new T.Line(lg,lm));trail.frustumCulled=false;trail.visible=false;
 return {burst,trail,age:1,origin:V(),start(at){this.origin.copy(at);burst.position.copy(at);this.age=0;burst.visible=trail.visible=true;},update(dt,target){if(this.age>=1)return;this.age=Math.min(1,this.age+dt/.48);m.uniforms.uAge.value=this.age;const a=lg.attributes.position;a.setXYZ(0,this.origin.x,this.origin.y,this.origin.z);a.setXYZ(1,target.x,target.y,target.z);a.needsUpdate=true;lm.opacity=(1-this.age)*.46;burst.visible=trail.visible=this.age<1;},dispose(){tex.dispose();}};
}
// Reuse the engine AudioContext; no context, listeners or playback before an interaction.
export class HologramAudio{
 constructor(audio){this.audio=audio;this.voice=null;this.generation=0;this.noise=null;this.wanted=false;}
 start(){
  this.stop();this.wanted=true;const ticket=++this.generation;
  try{this.audio?.unlock?.();const c=this.audio?.ctx;if(!c)return;
   const begin=()=>{if(this.wanted&&ticket===this.generation&&c.state==='running')try{this.begin(c);}catch{this.stop();}};
   if(c.state==='running')begin();else if(c.state==='suspended')c.resume().then(begin).catch(()=>{});
  }catch{}
 }
 begin(c){
  const t=c.currentTime,master=c.createGain(),sine=c.createOscillator(),tri=c.createOscillator(),lfo=c.createOscillator(),mod=c.createGain(),low=c.createBiquadFilter(),a=c.createGain(),b=c.createGain();
  master.gain.setValueAtTime(.0001,t);master.gain.exponentialRampToValueAtTime(.055,t+.17);
  sine.type='sine';sine.frequency.value=64;tri.type='triangle';tri.frequency.value=96;a.gain.value=.65;b.gain.value=.24;
  low.type='lowpass';low.frequency.value=310;low.Q.value=.35;lfo.frequency.value=1.45;mod.gain.value=.12;
  sine.connect(a).connect(low);tri.connect(b).connect(low);low.connect(master).connect(c.destination);lfo.connect(mod).connect(a.gain);sine.start(t);tri.start(t);lfo.start(t);
  this.voice={c,master,sine,tri,lfo,nodes:[master,sine,tri,lfo,mod,low,a,b]};
  // Short filtered noise + gliding oscillator, strictly a sound effect.
  if(!this.noise||this.noise.sampleRate!==c.sampleRate){this.noise=c.createBuffer(1,Math.floor(c.sampleRate*.26),c.sampleRate);const data=this.noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.exp(-i/data.length*3);}
  const noise=c.createBufferSource(),filter=c.createBiquadFilter(),ng=c.createGain(),zap=c.createOscillator(),zg=c.createGain();
  noise.buffer=this.noise;filter.type='bandpass';filter.frequency.setValueAtTime(850,t);filter.frequency.exponentialRampToValueAtTime(3600,t+.18);filter.Q.value=.85;
  ng.gain.setValueAtTime(.0001,t);ng.gain.exponentialRampToValueAtTime(.14,t+.014);ng.gain.exponentialRampToValueAtTime(.0001,t+.235);
  noise.connect(filter).connect(ng).connect(c.destination);noise.start(t);noise.stop(t+.26);noise.onended=()=>{noise.disconnect();filter.disconnect();ng.disconnect();};
  zap.type='triangle';zap.frequency.setValueAtTime(240,t);zap.frequency.exponentialRampToValueAtTime(1220,t+.15);zap.frequency.exponentialRampToValueAtTime(620,t+.24);zg.gain.setValueAtTime(.0001,t);zg.gain.exponentialRampToValueAtTime(.045,t+.025);zg.gain.exponentialRampToValueAtTime(.0001,t+.25);zap.connect(zg).connect(c.destination);zap.start(t);zap.stop(t+.27);zap.onended=()=>{zap.disconnect();zg.disconnect();};
 }
 stop(){
  this.wanted=false;this.generation++;const v=this.voice;this.voice=null;if(!v)return;
  const t=v.c.currentTime;try{const gain=v.master.gain;if(gain.cancelAndHoldAtTime)gain.cancelAndHoldAtTime(t);else{gain.cancelScheduledValues(t);gain.setValueAtTime(Math.max(.0001,gain.value),t);}gain.setTargetAtTime(.0001,t,.047);
   v.sine.onended=()=>v.nodes.forEach(n=>n.disconnect());for(const n of [v.sine,v.tri,v.lfo])n.stop(t+.28);
  }catch{v.nodes.forEach(n=>n.disconnect());}
 }
 dispose(){this.stop();this.noise=null;}
}
// Merge static decorative meshes grouped by material/layer, without touching any raycast targets.
export function batchDecor(parent){
 const groups=new Map();
 for(const o of parent.children.slice()){if(!o.isMesh||Array.isArray(o.material)||!o.geometry.attributes.normal||!o.geometry.attributes.uv)continue;const key=o.material.uuid+':'+o.layers.mask;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o);}
 for(const list of groups.values()){
  if(list.length<2)continue;const arrays=[],normals=[],uvs=[];
  for(const o of list){o.updateMatrix();const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrix);arrays.push(g.attributes.position.array);normals.push(g.attributes.normal.array);uvs.push(g.attributes.uv.array);g.dispose();}
  const join=aa=>{const result=new Float32Array(aa.reduce((n,a)=>n+a.length,0));let off=0;for(const a of aa){result.set(a,off);off+=a.length;}return result;};
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(join(arrays),3));g.setAttribute('normal',new T.BufferAttribute(join(normals),3));g.setAttribute('uv',new T.BufferAttribute(join(uvs),2));g.computeBoundingSphere();
  const m=decor(mesh(g,list[0].material));m.layers.mask=list[0].layers.mask;m.castShadow=false;m.updateMatrix();m.matrixAutoUpdate=false;parent.add(m);for(const o of list){o.removeFromParent();o.geometry.dispose();}
 }
}
