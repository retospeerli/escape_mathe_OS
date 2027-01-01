// GENERATED — node scripts/build-holograms.mjs. Nicht direkt bearbeiten.
// Escape the Maths: Hologramm-Lernwerkzeuge (atomare Auslieferung).
import * as T from '../vendor/three.module.min.js';

// figurative-maths.js
const lessonMath=(()=>{
// Mathematische Modelle ohne DOM oder Three.js: gemeinsam für Glastafel,
// 3D-Projektion und Tests. Koordinaten in Einheitslängen.
const FIBONACCI=Object.freeze([1,1,2,3,5,8,13,21,34,55,89]);
const FIBONACCI_ANSWERS=Object.freeze(FIBONACCI.slice(7));
const ODD_TERMS=Object.freeze(Array.from({length:9},(_,i)=>2*i+1));
const ODD_SUM=ODD_TERMS.reduce((a,b)=>a+b,0);
const NUMBER_COLORS=Object.freeze([0x64cfff,0xb897fa,0x7af0ca,0xe4c464,0xff8d9d,0x55bfff,0xb3f267,0xffa65d,0xb2a0ff,0x50e6cf,0xf5d477]);
const PI=Math.PI,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=v=>{v=clamp(v);return v*v*(3-2*v);},lerp=(a,b,t)=>a+(b-a)*t;
function fibonacciTiles(count=11){
 const all=[];let bounds={minX:0,maxX:1,minY:0,maxY:1};
 for(let i=0;i<Math.min(count,FIBONACCI.length);i++){
  const s=FIBONACCI[i];let x=0,y=0,cx=1,cy=0,a=PI;
  if(i){
   switch((i-1)%4){
    case 0:x=bounds.maxX;y=bounds.minY;cx=x;cy=y;a=PI/2;break;
    case 1:x=bounds.minX;y=bounds.minY-s;cx=x;cy=y+s;a=0;break;
    case 2:x=bounds.minX-s;y=bounds.minY;cx=x+s;cy=y+s;a=-PI/2;break;
    case 3:x=bounds.minX;y=bounds.maxY;cx=x+s;cy=y;a=PI;break;
   }
   bounds={minX:Math.min(bounds.minX,x),maxX:Math.max(bounds.maxX,x+s),minY:Math.min(bounds.minY,y),maxY:Math.max(bounds.maxY,y+s)};
  }
  all.push({i,n:i+1,s,x,y,cx,cy,a,b:a-PI/2,color:NUMBER_COLORS[i],bounds:{...bounds}});
 }
 return all;
}
const FIB_TILES=fibonacciTiles();
function arcPoint(tile,fraction){const a=lerp(tile.a,tile.b,clamp(fraction));return [tile.cx+tile.s*Math.cos(a),tile.cy+tile.s*Math.sin(a)];}
const FIB_STEP=2.2,FIB_DURATION=FIB_STEP*11+2,CONE_DURATION=12,SPIRAL_TOTAL=FIB_DURATION+30;
function fibonacciFrame(time){
 const q=clamp(time,0,FIB_STEP*11),idx=Math.min(10,Math.floor(q/FIB_STEP)),phase=clamp((q-idx*FIB_STEP)/FIB_STEP);
 const current=FIB_TILES[idx],previous=FIB_TILES[Math.max(0,idx-1)],zoom=ease(phase/.29),bounds={};
 for(const k of ['minX','maxX','minY','maxY'])bounds[k]=lerp(previous.bounds[k],current.bounds[k],zoom);
 // Im frühen Zoom wächst das neue Quadrat genau dort, wo es angefügt wird.
 const fill=clamp((phase-.12)/.22),arc=clamp((phase-.35)/.52);
 return {idx,phase,bounds,fill,arc,finished:time>=FIB_STEP*11};
}
// Die ersten n ungeraden Zahlen als 2 Reihen (n−1)+ (n−1) und 1 Ecke.
// Beim Umbau werden dieselben Einheitsquadrate verschoben, niemals erzeugt/verloren.
const ODD_STEP=3.25,ODD_DURATION=ODD_STEP*9+2;
function oddCells(k){
 if(!Number.isInteger(k)||k<1||k>9)throw new RangeError('n muss 1..9 sein');
 const a=[];
 for(let j=0;j<k-1;j++){
  a.push({source:[j,0],target:[j,k-1],color:NUMBER_COLORS[k-1],corner:false});
  a.push({source:[j,1],target:[k-1,j],color:NUMBER_COLORS[k-1],corner:false});
 }
 a.push({source:[k-1,k===1?0:1],target:[k-1,k-1],color:0xff807c,corner:true});
 return a;
}
function oddFrame(time){
 const cl=clamp(time,0,ODD_STEP*9),k=Math.min(9,Math.floor(cl/ODD_STEP)+1),phase=clamp((cl-(k-1)*ODD_STEP)/ODD_STEP),morph=ease((phase-.19)/.37),slide=ease((phase-.60)/.31);
 const completed=[];for(let i=1;i<k;i++)for(const c of oddCells(i))completed.push({...c,x:c.target[0],y:c.target[1],layer:i});
 const active=oddCells(k).map(c=>({...c,x:lerp(c.source[0],c.target[0],morph)+11*(1-slide),y:lerp(c.source[1],c.target[1],morph),layer:k}));
 return {k,phase,completed,active,morph,slide,finished:time>=ODD_STEP*9,stage:phase<.19?'rectangle':phase<.60?'angle':phase<.91?'join':'square'};
}
// Idealer freier Fall aus der Ruhe. Dieselben neun Zeitschritte wie
// bei der Quadratanimation; jeder reale Zeitabschnitt ist 0,10 s lang.
// s(t)=½gt². Die Strecken in gleichen Zeitintervallen verhalten sich
// daher wie 1:3:5:…:17, nicht die Geschwindigkeiten.
const FALL_GRAVITY=9.81,FALL_DT=.1,FALL_UNIT=.5*FALL_GRAVITY*FALL_DT**2;
const FALL_TOTAL=FALL_UNIT*ODD_SUM;
function fallFrame(time){
 const steps=clamp(time/ODD_STEP,0,ODD_TERMS.length),seconds=steps*FALL_DT;
 const units=steps**2,distance=FALL_UNIT*units;
 const intervals=ODD_TERMS.map((term,i)=>{
  const n=i+1,from=i*i,to=n*n,filled=clamp(units-from,0,term);
  return {n,term,from,to,filled,complete:units>=to-1e-9,color:NUMBER_COLORS[i]};
 });
 return {steps,seconds,units,distance,velocity:FALL_GRAVITY*seconds,intervals,finished:steps>=ODD_TERMS.length};
}
// Zapfenmodell: die Skalenschuppen werden im Goldenen Winkel angeordnet.
// Die Restklassen modulo 8 bzw. 13 ergeben 8 bzw. 13 disjunkte Spiralzüge.
// 8*goldener Winkel und 13*goldener Winkel haben entgegengesetzte Drehsinne.
const GOLDEN_ANGLE=2*PI*(1-2/(1+Math.sqrt(5)));
const CONE_COUNT=117;
function conePoints(count=CONE_COUNT){
 return Array.from({length:count},(_,i)=>{
  const t=(i+.5)/count,a=i*GOLDEN_ANGLE,r=Math.sqrt(t),profile=Math.pow(Math.sin(PI*(.13+.87*t)),.64);
  return {i,t,a,x:r*Math.cos(a),y:r*Math.sin(a),r3:.78*profile,y3:1.18-2.36*t};
 });
}
function spiralFamilies(step,count=CONE_COUNT){
 if(![8,13].includes(step))throw new RangeError('8 oder 13 Spiralzüge');
 return Array.from({length:step},(_,start)=>Array.from({length:Math.ceil((count-start)/step)},(_,k)=>start+k*step));
}
function coneFrame(time){
 // Nacheinander beide Familien, abschliessend beide gleichzeitig.
 const t=clamp(time,0,CONE_DURATION);
 return {a:Math.min(8,t/3.6*8),b:Math.min(13,Math.max(0,(t-4.6)/5.0*13)),both:t>=9.6,t};
}
const LESSONS=Object.freeze({
 fibonacci:{id:'holo-fibonacci',name:'Fibonacci · Zahlen und Spiralen',answers:FIBONACCI_ANSWERS,duration:SPIRAL_TOTAL},
 odd:{id:'holo-odd',name:'Ungerade Zahlen · Quadratzahlen',answers:[ODD_SUM],duration:ODD_DURATION}
});
function lessonFor(difficulty,number){return difficulty===0?number===1?'fibonacci':number===2?'odd':null:null;}

return {FIBONACCI,FIBONACCI_ANSWERS,ODD_TERMS,ODD_SUM,NUMBER_COLORS,fibonacciTiles,FIB_TILES,arcPoint,FIB_STEP,FIB_DURATION,CONE_DURATION,SPIRAL_TOTAL,fibonacciFrame,ODD_STEP,ODD_DURATION,oddCells,oddFrame,FALL_GRAVITY,FALL_DT,FALL_UNIT,FALL_TOTAL,fallFrame,GOLDEN_ANGLE,CONE_COUNT,conePoints,spiralFamilies,coneFrame,LESSONS,lessonFor};
})();

// hologram-visuals.js
const visuals=(()=>{
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const GLOW_LAYER=7;
const ghost=obj=>(obj.userData.noCollider=true,obj);
const decor=obj=>(ghost(obj),obj.userData.ignoreRay=true,obj);
const glow=obj=>(obj.layers.enable(GLOW_LAYER),obj);
const mesh=(g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);return o;};
const lightMat=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:false,toneMapped:false});
function ring(radius,color=0x5fddff,tube=.012){const r=glow(decor(mesh(new T.TorusGeometry(radius,tube,8,72),lightMat(color,.88))));r.rotation.x=-Math.PI/2;return r;}
function studioMap(){
 const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d'),grad=g.createLinearGradient(0,0,0,256);
 grad.addColorStop(0,'#c9e7ee');grad.addColorStop(.38,'#55707c');grad.addColorStop(.62,'#242b35');grad.addColorStop(1,'#586467');g.fillStyle=grad;g.fillRect(0,0,512,256);
 for(const x of [20,190,370]){g.fillStyle='#e7fbff';g.fillRect(x,40,78,9);g.fillStyle='#91c3d3';g.fillRect(x+8,112,14,48);}
 const tex=new T.CanvasTexture(c);tex.mapping=T.EquirectangularReflectionMapping;tex.colorSpace=T.SRGBColorSpace;return tex;
}
function label(parent,w,h,x,y,z,lines,{dark=true}={}){
 const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*h/w);const g=c.getContext('2d'),tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const m=decor(mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:!dark,depthWrite:dark,toneMapped:false,side:T.DoubleSide})),x,y,z);parent.add(m);
 function set(rows){g.clearRect(0,0,c.width,c.height);if(dark){g.fillStyle='#102831';g.fillRect(0,0,c.width,c.height);g.strokeStyle='#63afbb';g.lineWidth=3;g.strokeRect(2,2,c.width-4,c.height-4);}
 rows.forEach((s,i)=>{g.font=(i===0?'600 ':'400 ')+Math.min(64,c.height/(rows.length+1)*.8)+'px system-ui';g.fillStyle=i===0?'#d6fdff':'#a9d8e1';g.textAlign='center';g.textBaseline='middle';g.fillText(s,c.width/2,c.height*(i+1)/(rows.length+1),c.width-32);});tex.needsUpdate=true;}
 set(lines);return {mesh:m,set};
}
const AXES={Q:[0,1,0,1],E:[0,1,0,-1],R:[1,0,0,1],F:[1,0,0,-1],T:[0,0,1,1],G:[0,0,1,-1]};
// Adapter nur für die neuen, kollisionsfreien Objekte. Keine Event-Listener,
// kein Eingriff in PointerLock, Raycaster, Bewegungs-/Rätsellogik.
function ghostCarry(engine,obj,{grab,release,move,step=30,boundsMesh=obj,hint='Hologramm aufnehmen'}={}){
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
function clipLineInto(origin,dir,bounds,ray,a,b){
 let lo=ray?0:-Infinity,hi=Infinity;
 for(let i=0;i<3;i++){const x=origin.getComponent(i),d=dir.getComponent(i),min=bounds.min.getComponent(i),max=bounds.max.getComponent(i);if(Math.abs(d)<1e-9){if(x<min||x>max)return false;continue;}
 const a0=(min-x)/d,a1=(max-x)/d;lo=Math.max(lo,Math.min(a0,a1));hi=Math.min(hi,Math.max(a0,a1));if(lo>hi)return false;}
 a.copy(origin).addScaledVector(dir,lo);b.copy(origin).addScaledVector(dir,hi);return true;
}
function clipLine(origin,dir,bounds,ray=false){const a=V(),b=V();return clipLineInto(origin,dir,bounds,ray,a,b)?[a,b]:null;}
function hologramMaterial(color=0x43dfff){
 return new T.ShaderMaterial({uniforms:{uTime:{value:0},uColor:{value:new T.Color(color)}},side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:true,
 vertexShader:`varying vec3 vWorld; varying vec3 vNormal; void main(){vec4 w=modelMatrix*vec4(position,1.0);vWorld=w.xyz;vNormal=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`uniform float uTime; uniform vec3 uColor; varying vec3 vWorld; varying vec3 vNormal; void main(){vec3 eye=normalize(cameraPosition-vWorld);float fres=pow(1.0-abs(dot(normalize(vNormal),eye)),2.2);float scan=pow(0.5+0.5*sin(vWorld.y*65.0-uTime*4.5),9.0);float travel=pow(.5+.5*sin(vWorld.y*8.-uTime*2.5),9.);float flicker=.98+.02*sin(uTime*28.);float a=(.15+.32*fres+.09*scan+.12*travel)*flicker;vec3 col=mix(uColor,vec3(.27,1.,.92),travel*.25);gl_FragColor=vec4(col*(1.15+.65*fres+.25*scan),a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
}
function coneMaterial(height=5.6){return new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,toneMapped:true,
 uniforms:{uTime:{value:0},uHeight:{value:height}},vertexShader:`varying vec3 p;varying vec3 n;varying vec3 w;void main(){p=position;n=normalize(mat3(modelMatrix)*normal);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
 fragmentShader:`uniform float uTime,uHeight;varying vec3 p;varying vec3 n;varying vec3 w;void main(){float h=clamp(p.y/uHeight+.5,0.,1.);float rim=pow(1.-abs(dot(normalize(n),normalize(cameraPosition-w))),2.3);float ends=smoothstep(0.,.055,h)*(1.-smoothstep(.78,1.,h));float wave=pow(.5+.5*sin(39.*h-uTime*2.8),8.);float interference=pow(.5+.5*sin(19.*h-uTime*1.6+sin(47.*h-uTime*2.)*.65),5.);float edgeFade=1.-smoothstep(.86,1.,rim);float a=ends*(.045+.067*rim+.074*wave+.035*interference)*(1.-.55*h)*edgeFade;vec3 c=mix(vec3(.035,.75,1.),vec3(.08,1.,.67),h);c=mix(c,vec3(.92,.13,.65),interference*.32*h);gl_FragColor=vec4(c*1.3,a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});}
// Selektiver Bloom: normaler Engine-Render bleibt unverändert; nur Layer 7
// wird separat auf halber Auflösung gerendert, weichgezeichnet und addiert.
// Kein globales Tone-Mapping, keine Änderungen an Licht/Rätseln anderer Levels.
class SelectiveHologramBloom {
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
function magicSparkTexture(){
 const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
 const grad=g.createRadialGradient(32,32,0,32,32,31);grad.addColorStop(0,'rgba(255,255,255,1)');grad.addColorStop(.11,'rgba(255,255,255,.94)');grad.addColorStop(.36,'rgba(255,255,255,.34)');grad.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=grad;g.fillRect(0,0,64,64);
 g.fillStyle='rgba(255,255,255,.8)';g.beginPath();g.moveTo(32,1);g.lineTo(35,29);g.lineTo(63,32);g.lineTo(35,35);g.lineTo(32,63);g.lineTo(29,35);g.lineTo(1,32);g.lineTo(29,29);g.closePath();g.fill();
 return new T.CanvasTexture(c);
}
function coneSparks(height,r0=.34,r1=1.9,count=96){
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
function hudMaterial(){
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
function grabMagic(){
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
class HologramAudio{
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
function batchDecor(parent){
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

return {V,GLOW_LAYER,ghost,decor,glow,mesh,lightMat,ring,studioMap,label,ghostCarry,clipLine,clipLineInto,hologramMaterial,coneMaterial,magicSparkTexture,coneSparks,hudMaterial,grabMagic,HologramAudio,batchDecor,SelectiveHologramBloom};
})();

// hologram-nets.js
const nets=(()=>{
// Geometrische Netze: jede Fläche behält ihre exakte Grösse beim Falten.
// Aus den Kanten des konvexen Körpers werden alle nicht überlappenden
// Spannbäume erzeugt und bis auf ebene Kongruenz (auch Spiegelung) dedupliziert.
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const EPS=1e-6;
const BODY_NAMES={cube:'Würfel',cuboid:'Quader',prism:'Dreiecksprisma',pyramid:'Quadratische Pyramide',tetra:'Tetraeder',cylinder:'Zylinder',cone:'Kegel',sphere:'Kugel'};
const POLYHEDRA={
 cube:{vertices:[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],faces:[[0,3,2,1],[4,5,6,7],[0,1,5,4],[3,7,6,2],[0,4,7,3],[1,2,6,5]]},
 cuboid:{vertices:[[-1.1,-.65,-.8],[1.1,-.65,-.8],[1.1,.65,-.8],[-1.1,.65,-.8],[-1.1,-.65,.8],[1.1,-.65,.8],[1.1,.65,.8],[-1.1,.65,.8]],faces:[[0,3,2,1],[4,5,6,7],[0,1,5,4],[3,7,6,2],[0,4,7,3],[1,2,6,5]]},
 prism:{vertices:[[-1,-.65,-.58],[1,-.65,-.58],[0,-.65,1.152],[-1,.65,-.58],[1,.65,-.58],[0,.65,1.152]],faces:[[0,1,2],[3,5,4],[0,3,4,1],[1,4,5,2],[2,5,3,0]]},
 pyramid:{vertices:[[-1,-.55,-1],[1,-.55,-1],[1,-.55,1],[-1,-.55,1],[0,1.1,0]],faces:[[0,1,2,3],[0,4,1],[1,4,2],[2,4,3],[3,4,0]]},
 tetra:{vertices:[[1,1,1],[-1,-1,1],[-1,1,-1],[1,-1,-1]],faces:[[0,1,2],[0,3,1],[0,2,3],[1,3,2]]}
};
const cache=new Map();
function frames(body){
 const verts=body.vertices.map(p=>v(...p)),center=verts.reduce((a,p)=>a.add(p),v()).multiplyScalar(1/verts.length);
 const faces=body.faces.map(indices=>{
  indices=[...indices];const origin=indices.reduce((a,i)=>a.add(verts[i]),v()).multiplyScalar(1/indices.length);
  let normal=verts[indices[1]].clone().sub(verts[indices[0]]).cross(verts[indices[2]].clone().sub(verts[indices[0]])).normalize();
  if(normal.dot(origin.clone().sub(center))<0){indices.reverse();normal.negate();}
  const u=verts[indices[1]].clone().sub(verts[indices[0]]).normalize(),w=normal.clone().cross(u);
  const world=new T.Matrix4().makeBasis(u,w,normal).setPosition(origin),inverse=world.clone().invert();
  return {indices,origin,normal,world,inverse,polygon:indices.map(i=>verts[i].clone().applyMatrix4(inverse))};
 });
 const edges=[];
 for(let i=0;i<faces.length;i++)for(let j=i+1;j<faces.length;j++){
  const shared=faces[i].indices.filter(k=>faces[j].indices.includes(k));
  if(shared.length===2)edges.push({i,j,shared});
 }
 return {verts,faces,edges};
}
function hierarchy(f,tree){
 const links=Array.from({length:f.faces.length},()=>[]);for(const edge of tree){links[edge.i].push([edge.j,edge]);links[edge.j].push([edge.i,edge]);}
 const seen=new Set([0]),nodes=[];
 function visit(parent){
  for(const [child,{shared}] of links[parent]){
   if(seen.has(child))continue;seen.add(child);
   const a=f.faces[parent],b=f.faces[child],joint=f.verts[shared[0]].clone().applyMatrix4(a.inverse);
   const axis=f.verts[shared[1]].clone().applyMatrix4(a.inverse).sub(joint).normalize();
   const closed=a.inverse.clone().multiply(b.world),normal=v(0,0,1).transformDirection(closed),target=v(0,0,1);
   const angle=Math.atan2(axis.dot(normal.clone().cross(target)),normal.dot(target));
   nodes.push({parent,child,joint,axis,angle,closed,shared});visit(child);
  }
 }
 visit(0);if(seen.size!==f.faces.length)return null;return nodes;
}
function planar(f,nodes){
 const matrices=[new T.Matrix4()];
 for(const n of nodes){
  const t=new T.Matrix4().makeTranslation(n.joint.x,n.joint.y,n.joint.z),
   r=new T.Matrix4().makeRotationAxis(n.axis,n.angle),back=new T.Matrix4().makeTranslation(-n.joint.x,-n.joint.y,-n.joint.z);
  matrices[n.child]=matrices[n.parent].clone().multiply(t).multiply(r).multiply(back).multiply(n.closed);
 }
 return f.faces.map((a,i)=>a.polygon.map(p=>{const q=p.clone().applyMatrix4(matrices[i]);return [q.x,q.y];}));
}
function overlap(a,b){
 // SAT mit striktem Flächenüberlapp: gemeinsamer Rand ist erlaubt.
 for(const poly of [a,b])for(let i=0;i<poly.length;i++){
  const p=poly[i],q=poly[(i+1)%poly.length],nx=q[1]-p[1],ny=p[0]-q[0];
  const x=a.map(r=>r[0]*nx+r[1]*ny),y=b.map(r=>r[0]*nx+r[1]*ny);
  if(Math.max(...x)<=Math.min(...y)+EPS||Math.max(...y)<=Math.min(...x)+EPS)return false;
 }
 return true;
}
function canonical(polys){
 const angles=polys.flatMap(p=>p.map((a,i)=>Math.atan2(p[(i+1)%p.length][1]-a[1],p[(i+1)%p.length][0]-a[0])));
 const signatures=[];
 for(const a of angles)for(const flip of [-1,1]){
  const c=Math.cos(a),s=Math.sin(a),rot=polys.map(p=>p.map(([x,y])=>[x*c+y*s,flip*(-x*s+y*c)]));
  const all=rot.flat(),minX=Math.min(...all.map(p=>p[0])),minY=Math.min(...all.map(p=>p[1]));
  signatures.push(rot.map(p=>p.map(([x,y])=>[Math.round((x-minX)*1e5),Math.round((y-minY)*1e5)].join(',')).sort().join(';')).sort().join('|'));
 }
 return signatures.sort()[0];
}
function getNetModels(kind){
 if(cache.has(kind))return cache.get(kind);
 const body=POLYHEDRA[kind];if(!body)return [];
 const f=frames(body),out=[],keys=new Set(),tree=[];
 function search(start){
  if(tree.length===f.faces.length-1){
   const nodes=hierarchy(f,tree);if(!nodes)return;
   const polys=planar(f,nodes);
   for(let i=0;i<polys.length;i++)for(let j=i+1;j<polys.length;j++)if(overlap(polys[i],polys[j]))return;
   const k=canonical(polys);if(keys.has(k))return;keys.add(k);
   const flat=polys.flat(),minX=Math.min(...flat.map(p=>p[0])),maxX=Math.max(...flat.map(p=>p[0])),minY=Math.min(...flat.map(p=>p[1])),maxY=Math.max(...flat.map(p=>p[1]));
   out.push({kind,faces:f.faces,nodes,polys,center:v((minX+maxX)/2,(minY+maxY)/2,0),extent:Math.max(maxX-minX,maxY-minY),size:[maxX-minX,maxY-minY]});return;
  }
  for(let i=start;i<=f.edges.length-(f.faces.length-1-tree.length);i++){tree.push(f.edges[i]);search(i+1);tree.pop();}
 }
 search(0);out.sort((a,b)=>a.extent-b.extent||a.size[0]-b.size[0]);cache.set(kind,out);return out;
}
function polyGeometry(kind){
 const d=POLYHEDRA[kind],pos=[];
 for(const face of frames(d).faces)for(let i=1;i<face.indices.length-1;i++)for(const j of [face.indices[0],face.indices[i],face.indices[i+1]])pos.push(...d.vertices[j]);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();return g;
}
function foldNet(model,faceFactory){
 const root=new T.Group(),nodes=[new T.Group()],hinges=[];root.add(nodes[0]);
 nodes[0].add(faceFactory(model.faces[0].polygon,0));
 for(const n of model.nodes){
  const pivot=new T.Group();pivot.position.copy(n.joint);nodes[n.parent].add(pivot);
  const child=new T.Group(),relative=new T.Matrix4().makeTranslation(-n.joint.x,-n.joint.y,-n.joint.z).multiply(n.closed);
  relative.decompose(child.position,child.quaternion,child.scale);pivot.add(child);nodes[n.child]=child;
  child.add(faceFactory(model.faces[n.child].polygon,n.child));hinges.push({pivot,...n});
 }
 return {root,nodes,setProgress(p){p=T.MathUtils.clamp(p,0,1);for(const h of hinges)h.pivot.quaternion.setFromAxisAngle(h.axis,h.angle*(1-p));}};
}

return {BODY_NAMES,POLYHEDRA,getNetModels,polyGeometry,foldNet};
})();

// holographic-glass-board.js
const glassBoard=(()=>{
const {V,ghost,decor,glow,mesh,lightMat,studioMap,ghostCarry,clipLineInto,hudMaterial,grabMagic,HologramAudio}=visuals;
const W=2048,H=1024,BW=5.0,BH=2.50;
const KINDS=[
 {id:'curve',name:'Geschwungene Linie',detail:'Eine Linie ist eine zusammenhängende Folge von Punkten; sie kann gekrümmt sein.',color:0x17f6ff},
 {id:'line',name:'Gerade g',detail:'Eine Gerade verläuft geradlinig und ist in beiden Richtungen unbegrenzt.',color:0x27eaff},
 {id:'ray',name:'Strahl AB',detail:'Ein Strahl beginnt in A, verläuft durch B und ist in dieser Richtung unbegrenzt.',color:0xffcd36},
 {id:'segment',name:'Strecke AB',detail:'Eine Strecke ist der geradlinige, begrenzte Teil zwischen A und B.',color:0x3dffc0}
];
const GRAPH_FUNCTIONS={
 linear:{label:'Linear',formula:'y = 0,6x + 1',fn:x=>.6*x+1},
 quadratic:{label:'Quadratisch',formula:'y = 0,3x² − 2',fn:x=>.3*x*x-2},
 trig:{label:'Trigonometrisch',formula:'y = 2 sin(x)',fn:x=>2*Math.sin(x)},
 exp:{label:'Exponentiell',formula:'y = 1,6ˣ',fn:x=>1.6**x}
};
// Ein Lerngegenstand pro Seite. Die Zahlenaufgaben sind weiterhin eigene Ansichten.
const GLASS_PAGES=[
 ...KINDS.map(k=>({id:k.id,type:'element',name:k.name})),
 {id:'point',type:'point',name:'Punkt'},
 {id:'angle',type:'angle',name:'Winkel'},
 {id:'coordinates',type:'grid',name:'Koordinatensystem'},
 {id:'perpendicular',type:'relation',name:'Rechtwinklig / senkrecht'},
 {id:'parallel',type:'relation',name:'Parallel'}
];
const CUSTOM_GRAPH={id:'custom',type:'graph',name:'Funktion'};
const POINT_X=1234,POINT_Y=440;
const css=n=>'#'+n.toString(16).padStart(6,'0');
const ease=t=>t*t*(3-2*t);
function label(c,s,x,y,size=30,col='#e3fcff',align='left'){c.save();c.font=(size>=40?'650 ':'500 ')+size+'px system-ui,sans-serif';c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.shadowColor=col;c.shadowBlur=size>=35?5:2;c.fillText(s,x,y);c.restore();}
function path(c,points,color,width=5){c.save();c.strokeStyle=color;c.lineWidth=width;c.shadowColor=color;c.shadowBlur=width>=4?7:0;c.lineCap='round';c.lineJoin='round';c.beginPath();for(let i=0;i<points.length;i++){const [x,y]=points[i];i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();c.restore();}
function dot(c,x,y,col='#ffe0a0',r=9){c.save();c.fillStyle=col;c.shadowColor=col;c.shadowBlur=12;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();c.restore();}
function arrow(c,x,y,dir,color){path(c,[[x-17*dir,y-10],[x,y],[x-17*dir,y+10]],color,4);}
function grid(c,rect,range,step=.5){
 const {x,y,w,h}=rect,{xmin,xmax,ymin,ymax}=range,px=n=>x+(n-xmin)/(xmax-xmin)*w,py=n=>y+h-(n-ymin)/(ymax-ymin)*h;
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
 for(let n=Math.ceil(xmin/step)*step;n<=xmax+.0001;n+=step)path(c,[[px(n),y],[px(n),y+h]],Math.abs(n%1)<.001?'#3c7a86':'#234b58',1.3);
 for(let n=Math.ceil(ymin/step)*step;n<=ymax+.0001;n+=step)path(c,[[x,py(n)],[x+w,py(n)]],Math.abs(n%1)<.001?'#3c7a86':'#234b58',1.3);
 path(c,[[x,py(0)],[x+w,py(0)]],'#b0dce4',3);path(c,[[px(0),y],[px(0),y+h]],'#b0dce4',3);
 for(let i=Math.ceil(xmin);i<=xmax;i++)if(i!==0)label(c,String(i),px(i),py(0)+20,21,'#c6e3e7','center');
 for(let i=Math.ceil(ymin);i<=ymax;i++)if(i!==0)label(c,String(i),px(0)-12,py(i),21,'#c6e3e7','right');
 label(c,'x',x+w-17,py(0)-19,23);label(c,'y',px(0)+17,y+15,23);c.restore();return {px,py};
}
class HolographicGlassBoard {
 constructor(engine,{position=V(-5.2,2.0,4.6),yaw=Math.PI,scale=1}={}){
  this.engine=engine;this.time=0;this.active='linear';this.function=GRAPH_FUNCTIONS.linear;this.progress=0;this.dirty=true;this.items=[];this.controls=[];this.mode='geometry';this.pageIndex=0;this.customPage=false;this.audio=new HologramAudio(engine.audio);this.bounds=engine.roomLimits().expandByScalar(.10);this.scratch={origin:V(),dir:V(),a:V(),b:V(),diff:V(),mid:V(),axis:V(0,1,0),target:V(),relationOrigin:V(),relationDir:V(),offset:V()};
  const root=this.root=ghost(new T.Group());root.name='Holografische Glaswandtafel';root.position.copy(position);root.rotation.y=yaw;root.scale.setScalar(scale);engine.add(root,{solid:false});
  this.env=studioMap();
  const glass=decor(mesh(new T.BoxGeometry(BW,BH,.048),new T.MeshPhysicalMaterial({color:0x9ccde8,transmission:0,ior:1.52,roughness:.08,clearcoat:.9,envMap:this.env,envMapIntensity:1.15,metalness:0,transparent:true,opacity:.22,depthWrite:false,forceSinglePass:true})));root.add(glass);
  const edges=glow(decor(new T.LineSegments(new T.EdgesGeometry(glass.geometry),new T.LineBasicMaterial({color:0x69d9ee,toneMapped:false,transparent:true,opacity:.92}))));root.add(edges);
  this.hud=decor(mesh(new T.PlaneGeometry(BW,BH),hudMaterial(),0,0,.031));this.hud.renderOrder=11;root.add(this.hud);
  this.magic=grabMagic();engine.add(this.magic.burst,{solid:false});engine.add(this.magic.trail,{solid:false});this.magicItem=null;
  // Scharfes transparentes Leuchtbild mit separater Alpha-Maske, keine
  // rechteckige Hintergrundtextur. Das Glas bleibt tatsächlich durchsehbar.
  this.canvas=document.createElement('canvas');this.canvas.width=W;this.canvas.height=H;this.c=this.canvas.getContext('2d');
  this.mask=document.createElement('canvas');this.mask.width=W;this.mask.height=H;this.mc=this.mask.getContext('2d');
  this.tex=new T.CanvasTexture(this.canvas);this.tex.colorSpace=T.SRGBColorSpace;this.tex.anisotropy=8;this.alpha=new T.CanvasTexture(this.mask);this.alpha.anisotropy=8;
  const ink=glow(decor(mesh(new T.PlaneGeometry(BW,BH),new T.MeshStandardMaterial({map:this.tex,emissive:0xffffff,emissiveMap:this.tex,emissiveIntensity:1.12,alphaMap:this.alpha,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,side:T.FrontSide,roughness:1}),0,0,.035)));ink.renderOrder=12;root.add(ink);
  KINDS.forEach((kind,i)=>this.makeItem(kind,i));this.makeItem({id:'point',name:'Punkt P',color:0xffd45b},4);this.makeItem({id:'perpendicular',name:'Senkrechte Geraden',color:0x27eaff},5);this.makeItem({id:'parallel',name:'Parallele Geraden',color:0x27eaff},6);
  this.navPrevious=this.control(65,905,355,85,'Glastafel · vorherige Ansicht',()=>this.setPage(this.pageIndex-1));
  this.navNext=this.control(1628,905,355,85,'Glastafel · nächste Ansicht',()=>this.setPage(this.pageIndex+1));
  this.geometryControls=this.controls.slice();this.refreshGeometryControls();this.render();
 }
 pos(x,y,z=.055){return V((x/W-.5)*BW,(.5-y/H)*BH,z);}
 control(x,y,w,h,hint,click){
  const hit=ghost(mesh(new T.PlaneGeometry(w/W*BW,h/H*BH),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false,side:T.FrontSide})));hit.position.copy(this.pos(x+w/2,y+h/2,.055));this.root.add(hit);
  this.engine.register(hit,{solid:false,interactive:true,hoverHint:hint,onClick:click});this.controls.push(hit);return hit;
 }
 makeItem(spec,i){
  const e=this.engine,home=spec.id==='point'?this.pos(POINT_X,POINT_Y,.08):this.pos(1024,spec.id==='perpendicular'?565:spec.id==='parallel'?550:500,.08),root=ghost(new T.Group());root.name='Hologramm · '+spec.name;root.visible=false;e.add(root,{solid:false});
  const handle=glow(mesh(new T.SphereGeometry(.045,16,10),lightMat(0xc7fcff,.85)));handle.visible=spec.id==='curve';root.add(handle);
  const halo=glow(decor(mesh(new T.TorusGeometry(.095,.008,8,32),lightMat(spec.color,.75))));halo.visible=spec.id!=='point';root.add(halo);
  const proxy=decor(mesh(new T.SphereGeometry(.16,8,6),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false})));root.add(proxy);
  const visual=decor(new T.Group());visual.visible=false;e.add(visual,{solid:false});
  const mat=new T.MeshStandardMaterial({color:spec.color,emissive:spec.color,emissiveIntensity:1.1,roughness:1,transparent:true,opacity:.95,depthWrite:false}),soft=lightMat(spec.color,.17),core=glow(decor(mesh(new T.CylinderGeometry(.012,.012,1,12),mat))),outer=glow(decor(mesh(new T.CylinderGeometry(.045,.045,1,12),soft)));
  const start=glow(decor(mesh(new T.SphereGeometry(.037,16,12),lightMat(0xffdf9e)))),end=glow(decor(mesh(new T.SphereGeometry(.037,16,12),lightMat(0xffdf9e))));visual.add(core,outer,start,end);
  if(spec.id==='curve'){
   const pts=Array.from({length:65},(_,k)=>{const x=k/64*1.8-.9;return V(x,.25*Math.sin(x*3.5),0);});
   for(const [r,m] of [[.012,mat],[.038,soft]])root.add(glow(decor(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),64,r,8,false),m))));
  }
  if(spec.id==='point'){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.33,0,0,.33,0,0,0,-.33,0,0,.33,0,0,0,-.33,0,0,.33],3));
   g.setAttribute('color',new T.Float32BufferAttribute([.22,1,1,.22,1,1,.26,.95,.72,.26,.95,.72,.69,.64,1,.69,.64,1],3));
   const axes=glow(decor(new T.LineSegments(g,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.94,depthWrite:false,toneMapped:false}))));root.add(axes);
   const gold=glow(decor(mesh(new T.SphereGeometry(.034,16,10),new T.MeshStandardMaterial({color:0xffd45b,emissive:0xffbd24,emissiveIntensity:2.1,roughness:1,depthWrite:false}))));
   root.add(gold);const haloPoint=glow(decor(mesh(new T.SphereGeometry(.080,12,8),lightMat(0xffcb32,.18))));root.add(haloPoint);mat.emissiveIntensity=1.1;
  }
  const relation=spec.id==='perpendicular'||spec.id==='parallel';let relationBeams=null;
  if(relation){
   start.visible=end.visible=false;
   const secondMat=spec.id==='perpendicular'?new T.MeshStandardMaterial({color:0xffd45b,emissive:0xffcf54,emissiveIntensity:1.6,transparent:true,opacity:.95,depthWrite:false}):mat;
   const secondCore=glow(decor(mesh(new T.CylinderGeometry(.012,.012,1,12),secondMat))),secondOuter=glow(decor(mesh(new T.CylinderGeometry(.045,.045,1,12),spec.id==='perpendicular'?lightMat(0xffd45b,.17):soft)));
   visual.add(secondCore,secondOuter);relationBeams=[[core,outer],[secondCore,secondOuter]];
   if(spec.id==='perpendicular'){
    // Schweizer Winkelzeichen: Viertelkreisbogen und Punkt im rechten Winkel.
    // Auf der lokalen XY-Ebene bleiben die Schenkel exakt orthogonal, auch bei Perspektivverkürzung.
    const arc=Array.from({length:33},(_,j)=>V(.34*Math.cos(j*Math.PI/64),.34*Math.sin(j*Math.PI/64),0));
    root.add(glow(decor(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(arc),32,.007,7,false),lightMat(0xffda65)))));
    root.add(glow(decor(mesh(new T.SphereGeometry(.026,12,10),lightMat(0xffe481)))));
    root.children.at(-1).position.set(.13,.13,0);
   }else{
    // Markierung beider paralleler Linien am Griff (gleiche Pfeilzeichen).
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.055,.23,0,.045,.30,0,.045,.30,0,-.055,.37,0,-.055,-.37,0,.045,-.30,0,.045,-.30,0,-.055,-.23,0],3));
    root.add(glow(decor(new T.LineSegments(g,new T.LineBasicMaterial({color:0xffdf63,toneMapped:false,depthWrite:false})))));
   }
  }
  const item={...spec,root,visual,core,outer,start,end,mat,home,i,relationBeams,returning:false,active:false,from:V(),fromQ:new T.Quaternion(),target:V()};
  const carry=ghostCarry(e,root,{boundsMesh:proxy,hint:spec.name+' greifen',release:()=>this.returnItem(item)});
  item.carry=carry;this.items.push(item);
  const isPoint=spec.id==='point';const rect=isPoint?[POINT_X-100,POINT_Y-80,200,160]:relation?[320,280,1408,540]:[230,235,1588,505];
  item.hit=this.control(...rect,spec.name+' · greifen und drehen',()=>{
   if(item.active||item.returning)return;
   root.position.copy(this.root.localToWorld(home.clone()));root.quaternion.copy(this.root.quaternion);root.visible=true;root.scale.setScalar(1);visual.visible=spec.id!=='curve'&&!isPoint;item.active=true;item.beamFactor=1;this.dirty=true;
   carry.grab();if(e.held!==root){this.returnItem(item);return;}
   this.magicItem=item;this.magic.start(root.position);this.audio.start();this.updateItem(item,0);
  });
 }
 returnItem(item){
  if(!item.active||item.returning)return;item.returning=true;item.elapsed=0;item.from.copy(item.root.position);item.fromQ.copy(item.root.quaternion);item.beamFactor=1;this.audio.stop();
 }
 updateItem(item,dt){
  const {root,visual}=item;item.carry.update(dt);
  if(item.active&&!item.returning&&this.engine.held!==root)this.returnItem(item);
  if(item.returning){
   item.elapsed+=dt;const p=Math.min(1,item.elapsed/.38),k=ease(p),target=this.root.localToWorld(item.target.copy(item.home));
   root.position.lerpVectors(item.from,target,k);root.quaternion.slerpQuaternions(item.fromQ,this.root.quaternion,k);root.scale.setScalar(1-.78*k);item.beamFactor=1-k;
   if(p===1){item.active=false;item.returning=false;root.visible=false;visual.visible=false;this.dirty=true;return;}
  }
  if(!item.active)return;item.mat.emissiveIntensity+=( (item.returning?1.1:1.85)-item.mat.emissiveIntensity)*Math.min(1,dt*10);
  if(item.id==='curve'||item.id==='point')return;
  if(item.relationBeams){
   const q=this.scratch,parallel=item.id==='parallel',factor=item.beamFactor??1;
   for(let i=0;i<2;i++){
    const o=q.relationOrigin.copy(root.position),d=q.relationDir.set(i===1&&!parallel?0:1,i===1&&!parallel?1:0,0).applyQuaternion(root.quaternion).normalize();
    if(parallel)o.add(q.offset.set(0,i===0?.30:-.30,0).applyQuaternion(root.quaternion));
    const ok=clipLineInto(o,d,this.bounds,false,q.a,q.b);const beams=item.relationBeams[i];
    for(const beam of beams)beam.visible=ok;
    if(!ok)continue;
    q.a.lerp(root.position,1-factor);q.b.lerp(root.position,1-factor);
    q.diff.copy(q.b).sub(q.a);const len=Math.max(.0001,q.diff.length());q.diff.normalize();q.mid.copy(q.a).add(q.b).multiplyScalar(.5);
    for(const beam of beams){beam.position.copy(q.mid);beam.scale.set(1,len,1);beam.quaternion.setFromUnitVectors(q.axis,q.diff);}
   }
   return;
  }
  const q=this.scratch,o=q.origin.copy(root.position),d=q.dir.set(1,0,0).applyQuaternion(root.quaternion).normalize(),s=item.beamFactor??1,a=q.a,b=q.b;
  if(item.id==='segment'){a.copy(o).addScaledVector(d,-.85);b.copy(o).addScaledVector(d,.85);}
  else if(!clipLineInto(o,d,this.bounds,item.id==='ray',a,b)){visual.visible=false;return;}visual.visible=true;
  a.lerp(o,1-s);b.lerp(o,1-s);const diff=q.diff.copy(b).sub(a),mid=q.mid.copy(a).add(b).multiplyScalar(.5),len=Math.max(.0001,diff.length());diff.normalize();
  for(const beam of [item.core,item.outer]){beam.position.copy(mid);beam.scale.set(1,len,1);beam.quaternion.setFromUnitVectors(q.axis,diff);}
  item.start.visible=item.id!=='line';item.end.visible=item.id==='segment';item.start.position.copy(a);item.end.position.copy(b);
 }
 drawFunction(fn,{label:formula='y = f(x)',range={xmin:-5,xmax:5,ymin:-3,ymax:3}}={}){
  if(typeof fn!=='function'||!(range.xmax>range.xmin&&range.ymax>range.ymin))throw new TypeError('Funktion und Wertebereich angeben');
  this.function={fn,formula,range};this.active='custom';this.customPage=true;this.pageIndex=GLASS_PAGES.findIndex(p=>p.id==='coordinates');this.mode='geometry';this.refreshGeometryControls();this.lesson?.refreshControls();this.progress=0;this.dirty=true;
 }
 showAnnotations(){if(!['grid','graph','point'].includes(this.page.type)||this.mode!=='geometry')this.setPage('coordinates');}
 drawPoint(x,y,name='P'){this.showAnnotations();this.annotations??=[];this.annotations.push({type:'point',x,y,name});this.dirty=true;}
 drawGeometry(kind,a,b,name=''){if(!['segment','ray','line'].includes(kind))throw new Error('Unbekanntes Element');this.showAnnotations();this.annotations??=[];this.annotations.push({type:kind,a,b,name});this.dirty=true;}
 drawAngle(vertex,a,b,name='α'){this.showAnnotations();this.annotations??=[];this.annotations.push({type:'angle',vertex,a,b,name});this.dirty=true;}
 clearAnnotations(){this.annotations=[];this.dirty=true;}
 setLesson(lesson){
  this.lesson=lesson;this.modeButton=this.control(1650,8,348,77,'Glastafel · Ansicht wechseln',()=>this.setMode(this.mode==='lesson'?'geometry':'lesson'));
  this.setMode('lesson');
 }
 get page(){return this.customPage?CUSTOM_GRAPH:GLASS_PAGES[this.pageIndex];}
 setPage(id){
  const n=typeof id==='string'?GLASS_PAGES.findIndex(p=>p.id===id):id;
  if(!Number.isInteger(n)||typeof id==='string'&&n<0)return false;
  this.customPage=false;this.pageIndex=(n%GLASS_PAGES.length+GLASS_PAGES.length)%GLASS_PAGES.length;
  if(this.page.type==='graph'){this.active=this.page.id;this.function=GRAPH_FUNCTIONS[this.active];this.progress=0;}
  this.mode='geometry';this.refreshGeometryControls();this.lesson?.refreshControls();this.dirty=true;return true;
 }
 refreshGeometryControls(){
  const visible=this.mode==='geometry';this.geometryControls?.forEach(o=>o.visible=false);
  this.navPrevious.visible=this.navNext.visible=visible;
  for(const item of this.items)item.hit.visible=visible&&item.id===this.page.id;
 }
 setMode(mode){
  this.mode=mode;this.refreshGeometryControls();
  if(this.lesson){this.lesson.focus=-1;this.lesson.refreshControls();}
  this.dirty=true;
 }
 render(){
  if(this.mode==='lesson'&&this.lesson)this.lesson.render(this.c);else this.renderGeometry();
  if(this.lesson){
   const c=this.c;c.strokeStyle='#90c6d1';c.lineWidth=2;c.strokeRect(1650,8,348,77);
   label(c,this.mode==='lesson'?'Geometrie →':'Zahlenaufgabe →',1824,48,27,'#e0f8ff','center');
  }
  const m=this.mc;m.clearRect(0,0,W,H);m.drawImage(this.canvas,0,0);m.globalCompositeOperation='source-in';m.fillStyle='white';m.fillRect(0,0,W,H);m.globalCompositeOperation='destination-over';m.fillStyle='black';m.fillRect(0,0,W,H);m.globalCompositeOperation='source-over';this.tex.needsUpdate=this.alpha.needsUpdate=true;this.dirty=false;
 }
 renderGeometry(){
  const c=this.c,p=this.page;c.clearRect(0,0,W,H);
  label(c,'GEOMETRIE  /  '+(p.type==='graph'?'FUNKTIONEN':p.type==='grid'?'KOORDINATEN':'GRUNDLAGEN'),66,53,27,'#a4cbd4');
  label(c,p.type==='graph'?this.function.formula:p.name,66,137,60,'#e5fdff');
  if(p.type==='element'){
   const item=this.items.find(i=>i.id===p.id),col=css(item.color);
   label(c,item.detail,66,218,33,'#b7f4ff');
   const a=365,b=1683,y=500;
   if(item.active)label(c,'HOLOGRAMM IM RAUM',1024,y,45,'#89c6cd','center');
   else if(item.id==='curve')path(c,Array.from({length:100},(_,i)=>[a+(b-a)*i/99,y+125*Math.sin(i/99*2.8*Math.PI)]),col,10);
   else{
    path(c,[[a,y],[b,y]],col,10);
    if(item.id==='line'||item.id==='ray'){
     if(item.id==='line')path(c,[[a+35,y-20],[a,y],[a+35,y+20]],col,8);
     path(c,[[b-35,y-20],[b,y],[b-35,y+20]],col,8);
    }
    if(item.id!=='line'){dot(c,a,y,'#ffd94c',15);label(c,'A',a,y-58,43,'#ffe36a','center');}
    if(item.id==='ray'){const px=1130;dot(c,px,y,'#ffd94c',10);label(c,'B',px,y-57,43,'#ffe36a','center');}
    if(item.id==='segment'){dot(c,b,y,'#ffdf9e',15);label(c,'B',b,y-58,43,'#ffdf9e','center');}
   }
   label(c,'Anklicken, greifen und mit Q/E · R/F · T/G drehen.',1024,810,32,'#c6eaf0','center');
  }else if(p.type==='angle'){
   label(c,'Ein Winkel wird von zwei Strahlen mit gemeinsamem Anfangspunkt S gebildet.',66,218,34,'#b8dce3');
   const O=[550,723],A=[1580,723],B=[1170,350];
   path(c,[A,O,B],'#ffde9d',9);dot(c,...O,'#ffe0a0',13);dot(c,...A,'#ffe0a0',10);dot(c,...B,'#ffe0a0',10);
   label(c,'S',O[0]-35,O[1]+40,39,'#ffe0a0');label(c,'A',A[0]+18,A[1]+35,39,'#ffe0a0');label(c,'B',B[0]+22,B[1]-22,39,'#ffe0a0');
   const angle=Math.atan2(B[1]-O[1],B[0]-O[0]);path(c,Array.from({length:48},(_,i)=>[O[0]+160*Math.cos(angle*i/47),O[1]+160*Math.sin(angle*i/47)]),'#ffde9d',6);label(c,'α',O[0]+196,O[1]-58,48,'#ffe0a0');
   label(c,'S ist der Scheitel des Winkels.',1024,830,30,'#b8dce3','center');
  }else if(p.type==='relation'){
   const right=p.id==='perpendicular';label(c,right?'Zwei Geraden sind senkrecht, wenn sie sich im Winkel von 90° schneiden.':'Zwei verschiedene Geraden sind parallel, wenn sie in einer Ebene liegen und sich nicht schneiden.',66,218,right?34:29,'#b7f4ff');
   const cy='#39f0ff',gold='#ffdf63';
   if(this.items.find(i=>i.id===p.id).active){label(c,'HOLOGRAMM IM RAUM',1024,540,45,'#89c6cd','center');}
   else if(right){const x=1024,y=565;path(c,[[420,y],[1628,y]],cy,9);path(c,[[x,305],[x,820]],gold,9);path(c,Array.from({length:33},(_,i)=>[x+116*Math.cos(i*Math.PI/64),y-116*Math.sin(i*Math.PI/64)]),gold,7);dot(c,x+43,y-43,gold,11);label(c,'g',1575,y-53,48,cy);label(c,'h',x+42,320,48,gold);label(c,'90°',x+140,y-116,42,gold);}
   else{for(const y of [435,665]){path(c,[[420,y],[1628,y]],cy,9);for(const x of [980,1025])path(c,[[x-14,y-16],[x+4,y],[x-14,y+16]],gold,6);}label(c,'g',1560,382,48,cy);label(c,'h',1560,612,48,cy);}
   label(c,right?'g ⊥ h':'g ∥ h',1024,840,46,gold,'center');label(c,right?'Greifen und drehen: Der rechte Winkel bleibt 90°.':'Greifen und drehen: Die parallelen Geraden scheinen im Fluchtpunkt zusammenzulaufen.',1024,884,25,'#d2f8ff','center');
  }else{
   const range=p.type==='graph'?(this.function.range||{xmin:-5,xmax:5,ymin:-3,ymax:3}):{xmin:-5,xmax:5,ymin:-3,ymax:3};
   if(p.type==='point')label(c,'Ein Punkt bezeichnet eine genaue Position und besitzt keine Ausdehnung.',66,202,34,'#b7f4ff');
   if(p.type==='grid')label(c,'Zwei rechtwinklige Zahlenachsen bestimmen die Lage eines Punktes durch (x | y).',66,202,33,'#b7f4ff');
   const aspect=(range.xmax-range.xmin)/(range.ymax-range.ymin),gw=Math.min(1530,630*aspect),gh=gw/aspect,rect={x:(W-gw)/2,y:230+(630-gh)/2,w:gw,h:gh},{px,py}=grid(c,rect,range);c.save();c.beginPath();c.rect(rect.x,rect.y,rect.w,rect.h);c.clip();
   if(p.type==='point'){const item=this.items.find(i=>i.id==='point');if(!item.active){dot(c,px(2),py(1),'#ffdf63',14);label(c,'P (2 | 1)',px(2)+22,py(1)-24,32,'#ffdf63');}}

   if(p.type==='graph'){
    const samples=320,end=Math.floor(samples*this.progress);let last=null;
    for(let i=0;i<=end;i++){const x=range.xmin+(range.xmax-range.xmin)*i/samples,y=this.function.fn(x);const q=[px(x),py(y)];if(Number.isFinite(y)&&last&&Math.abs(q[1]-last[1])<rect.h*2)path(c,[last,q],'#87f7ff',7);last=Number.isFinite(y)?q:null;}
   }
  // Grundelemente + Winkelbogen: kartesische Koordinaten, keine Pixelwerte.
  for(const a of this.annotations||[]){
   const xy=p=>[px(p[0]),py(p[1])];
   if(a.type==='point'){dot(c,px(a.x),py(a.y));label(c,a.name,px(a.x)+12,py(a.y)-13,25);}
   else if(a.type==='angle'){const o=a.vertex,d=Math.atan2(a.a[1]-o[1],a.a[0]-o[0]),q=Math.atan2(a.b[1]-o[1],a.b[0]-o[0]);let delta=q-d;while(delta<=-Math.PI)delta+=2*Math.PI;while(delta>Math.PI)delta-=2*Math.PI;const r=.65;path(c,[xy(a.a),xy(o),xy(a.b)],'#ffe0a0',4);path(c,Array.from({length:40},(_,i)=>xy([o[0]+r*Math.cos(d+delta*i/39),o[1]+r*Math.sin(d+delta*i/39)])),'#ffe0a0',3);const p=xy([o[0]+(r+.25)*Math.cos(d+delta/2),o[1]+(r+.25)*Math.sin(d+delta/2)]);label(c,a.name,p[0],p[1],24,'#ffe0a0');}
   else{const dx=a.b[0]-a.a[0],dy=a.b[1]-a.a[1];const l=a.type==='line'?-1000:0,r=a.type==='segment'?1:1000;path(c,[xy([a.a[0]+l*dx,a.a[1]+l*dy]),xy([a.a[0]+r*dx,a.a[1]+r*dy])],'#ffe0a0',4);if(a.type!=='line')dot(c,...xy(a.a));if(a.type==='segment')dot(c,...xy(a.b));if(a.name)label(c,a.name,...xy(a.a),23);}
  }c.restore();

  }
  if(p.type==='point')label(c,this.items.find(i=>i.id==='point').active?'P ist als Hologramm im Raum.':'P anklicken: als feines Achsenkreuz herausnehmen.',1024,884,28,'#e2fbff','center');
  // Nur zwei Navigationsflächen; kein Raster aus vielen parallelen Themen.
  c.strokeStyle='#74aab7';c.lineWidth=2;
  c.strokeRect(65,905,355,85);c.strokeRect(1628,905,355,85);
  label(c,'‹  Zurück',242,947,34,'#ddfbff','center');label(c,'Weiter  ›',1805,947,34,'#ddfbff','center');
  label(c,(this.pageIndex+1)+' / '+GLASS_PAGES.length,1024,947,31,'#afd3dd','center');
 }
 update(dt){this.time+=dt;this.hud.material.uniforms.uTime.value=this.time;this.hud.material.uniforms.uGrid.value=this.mode==='geometry'?1:.25;
 const current=this.mode==='geometry'?this.items.find(i=>i.id===this.page.id&&!i.active):null;this.hud.material.uniforms.uElement.value=current&&current.i<4?current.i:-1;
 for(const item of this.items)this.updateItem(item,dt);if(this.magicItem)this.magic.update(dt,this.magicItem.root.position);
 if(this.audio.wanted&&!this.items.some(i=>i.active&&!i.returning&&this.engine.held===i.root))this.audio.stop();if(this.progress<1){this.progress=Math.min(1,this.progress+dt/.85);this.dirty=true;}if(this.dirty&&(this.time-(this.lastPaint||0)>.04||(!this.lesson&&this.progress===1))){this.render();this.lastPaint=this.time;}}
 syncAudio(){if(this.audio.wanted&&(this.engine.held!==this.magicItem?.root||this.engine.state!=='playing'||this.engine.dialogOpen))this.audio.stop();}
 dispose(){this.audio.dispose();this.magic.dispose();this.env.dispose();}
}

return {GRAPH_FUNCTIONS,GLASS_PAGES,HolographicGlassBoard};
})();

// planar-holograms.js
const planar=(()=>{
// Ebene Geometrie als wiederverwendbare, kollisionsfreie Lichtprojektion.
// Alle Längen, Winkel und Flächen folgen aus Koordinaten, nicht aus Bildvorlagen.
const {ghost,glow,mesh}=visuals;
const PLANAR_NAMES=Object.freeze({rectangle:'Rechteck',square:'Quadrat',equilateral:'Gleichseitiges Dreieck',isosceles:'Gleichschenkliges Dreieck',circle:'Kreis',semicircle:'Halbkreis',quadrilateral:'Beliebiges Viereck',pythagoras:'Satz des Pythagoras',altitude:'Höhensatz',thales:'Satz des Thales'});
const THEOREM_KINDS=['pythagoras','altitude','thales'];
const POLYGONS=Object.freeze({
 rectangle:[[-1.16,-.66],[1.16,-.66],[1.16,.66],[-1.16,.66]],
 square:[[-.88,-.88],[.88,-.88],[.88,.88],[-.88,.88]],
 equilateral:[[0,-Math.sqrt(3)*2/3],[-1,Math.sqrt(3)/3],[1,Math.sqrt(3)/3]],
 isosceles:[[0,-1.19],[-.72,.78],[.72,.78]],
 quadrilateral:[[-.90,-.76],[1.02,-.98],[.68,.81],[-1.13,.43]]
});
const PI=Math.PI,TAU=2*PI,CYAN='#58f5ff',GOLD='#ffd76a',PINK='#f69dff',GREEN='#84ffbb',BLUE='#92aaff',WHITE='#e7ffff',COLORS=[CYAN,GOLD,PINK,GREEN],W=1000,H=625;
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{const t=clamp(x);return t*t*(3-2*t);},lerp=(a,b,t)=>a+(b-a)*t,between=(t,a,b)=>ease((t-a)/(b-a)),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
const radians=(a,b,o)=>Math.acos(Math.max(-1,Math.min(1,((a[0]-o[0])*(b[0]-o[0])+(a[1]-o[1])*(b[1]-o[1]))/(dist(a,o)*dist(b,o)))));
function polygonMetrics(points){
 const n=points.length,lengths=points.map((p,i)=>dist(p,points[(i+1)%n])),angles=points.map((p,i)=>radians(points[(i+n-1)%n],points[(i+1)%n],p));
 const classes=values=>{const seen=[];return values.map(a=>{let i=seen.findIndex(v=>Math.abs(v-a)<1e-6);if(i<0){i=seen.length;seen.push(a);}return i;});};
 return {lengths,angles,edgeGroups:classes(lengths),angleGroups:classes(angles),perimeter:lengths.reduce((a,b)=>a+b),area:Math.abs(points.reduce((s,p,i)=>s+p[0]*points[(i+1)%n][1]-p[1]*points[(i+1)%n][0],0))/2};
}
function path(c,pts,close=false){c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));if(close)c.closePath();}
function line(c,a,b,color=CYAN,width=4){c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';path(c,[a,b]);c.stroke();}
function label(c,value,x,y,color=WHITE,size=27){c.fillStyle=color;c.font='600 '+size+'px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(value,x,y);}
function dot(c,p,r=4,col=GOLD){c.fillStyle=col;c.beginPath();c.arc(...p,r,0,TAU);c.fill();}
function polygon(c,pts,color,alpha=.16){c.save();c.shadowBlur=0;c.globalAlpha*=alpha;c.fillStyle=color;path(c,pts,true);c.fill();c.restore();}
function arc(c,center,r,start,end,col=CYAN,width=4,ccw=false){c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.arc(...center,r,start,end,ccw);c.stroke();}
function angle(c,a,o,b,{radius=28,color=GOLD,mark='',right=false}={}){
 let start=Math.atan2(a[1]-o[1],a[0]-o[0]),end=Math.atan2(b[1]-o[1],b[0]-o[0]);let delta=(end-start+TAU)%TAU;if(delta>PI)delta-=TAU;
 arc(c,o,radius,start,start+delta,color,3,delta<0);
 const middle=start+delta/2;
 if(right)dot(c,[o[0]+Math.cos(middle)*radius*.53,o[1]+Math.sin(middle)*radius*.53],3.5,color);
 else if(mark)label(c,mark,o[0]+Math.cos(middle)*(radius+19),o[1]+Math.sin(middle)*(radius+19),color,22);
}
// Der Massstab zeigt vier ganze Durchmesser. Die tatsächlich abgerollte
// Strecke nutzt die ersten drei Farben und eine eigene Restfarbe für π−3.
const ROLL_DIAMETER_COLORS=Object.freeze([GOLD,CYAN,PINK,GREEN]);
const ROLL_REMAINDER_COLOR='#ff8b4b';
function circleRollSegments(radius,theta){
 const d=2*radius,total=TAU*radius,distance=Math.max(0,Math.min(total,radius*theta));
 return [0,1,2,3].map((i)=>({start:i*d,end:Math.min((i+1)*d,total),travelled:Math.max(0,Math.min(distance,Math.min((i+1)*d,total))-i*d),color:i===3?ROLL_REMAINDER_COLOR:ROLL_DIAMETER_COLORS[i]}));
}
function ruler(c,x,y,length,units,unitName=''){
 const d=length/units;
 c.save();c.globalAlpha*=.65;
 for(let i=0;i<units;i++)line(c,[x+i*d,y],[x+(i+1)*d,y],ROLL_DIAMETER_COLORS[i],3);
 c.restore();
 for(let i=0;i<=Math.floor(units*10+1e-6);i++){const p=x+length*i/(units*10),major=i%10===0,color=ROLL_DIAMETER_COLORS[Math.min(units-1,Math.floor(i/10))];line(c,[p,y],[p,y+(major?19:8)],color,major?3:1.5);if(major)label(c,String(i/10),p,y+35,i===0?WHITE:ROLL_DIAMETER_COLORS[i-1],19);}
 if(unitName)label(c,unitName,x+length+27,y+35,WHITE,19);
}
function polygonFrame(c,id,t){
 const raw=POLYGONS[id],m=polygonMetrics(raw),baseScale=Math.min(200,790/m.perimeter),s=baseScale*(1+.48*(1-between(t,6,7)+between(t,15.5,16.5))),cx=500,cy=260,p=raw.map(([x,y])=>[cx+x*s,cy+y*s]),n=p.length;
 const draw=clamp(t/2),fill=between(t,2.2,4.2),unroll=between(t,7,10.3)*(1-between(t,13,15.5)),highlight=between(t,4.2,4.7)*(1-between(t,6.6,7));
 c.save();c.globalAlpha=1-unroll*.68;polygon(c,p,CYAN,.055);c.save();path(c,p,true);c.clip();c.fillStyle='rgba(50,223,235,.29)';c.fillRect(0,cy+210-420*fill,W,420*fill);c.restore();
 if(fill>.1)label(c,'A',cx,cy,WHITE,36);
 const lengths=m.edgeGroups,groups=m.angleGroups,repeated=[...new Set(groups.filter(g=>groups.filter(v=>v===g).length>1&&!m.angles.some((a,i)=>groups[i]===g&&Math.abs(a-PI/2)<1e-6)))];
 for(let i=0;i<n;i++){
  const a=p[i],b=p[(i+1)%n],color=COLORS[lengths[i]],f=clamp(draw*n-i);
  if(f>0){line(c,a,mix(a,b,f),color,5);dot(c,a,4,color);}
  if(f>=1&&fill>.5){const mid=mix(a,b,.5),dx=mid[0]-cx,dy=mid[1]-cy,L=Math.hypot(dx,dy)||1;label(c,'abcd'[lengths[i]],mid[0]+dx/L*20,mid[1]+dy/L*20,color,24);}
  if(t>4&&unroll<.99){const right=Math.abs(m.angles[i]-PI/2)<1e-6,same=groups.filter(g=>g===groups[i]).length>1;if(right||same){c.save();c.globalAlpha*=.7+.3*highlight;angle(c,p[(i+n-1)%n],p[i],p[(i+1)%n],{right,mark:same?'αβγδ'[repeated.indexOf(groups[i])]||'':'',color:right?GOLD:COLORS[groups[i]],radius:24});c.restore();}}
 }
 c.restore();
 let x=(W-m.perimeter*s)/2;for(let i=0;i<n;i++){const y=479,a=p[i],b=p[(i+1)%n],len=m.lengths[i]*s,theta=Math.atan2(b[1]-a[1],b[0]-a[0]),shift=theta>PI?theta-TAU:theta;
  if(t>=7){const pos=mix(a,[x,y],unroll),ang=shift*(1-unroll),end=[pos[0]+len*Math.cos(ang),pos[1]+len*Math.sin(ang)];c.save();c.globalAlpha=clamp(unroll*3);line(c,pos,end,COLORS[lengths[i]],6);if(unroll>.88)label(c,'abcd'[lengths[i]],x+len/2,y-23,COLORS[lengths[i]],24);c.restore();}
  x+=len;
 }
 if(t>8.7){c.save();c.globalAlpha=between(t,8.7,10.3)*(1-between(t,13.8,15.5));const start=(W-m.perimeter*s)/2;line(c,[start,511],[start+m.perimeter*s,511],WHITE,2);line(c,[start,502],[start,520],WHITE,2);line(c,[start+m.perimeter*s,502],[start+m.perimeter*s,520],WHITE,2);label(c,'U = '+lengths.map(i=>'abcd'[i]).join(' + '),500,559,WHITE,30);c.restore();}
}
// A circle rolling without slipping: travelled length equals r*theta.
function circleRoll(radius,theta){return {distance:radius*theta,rotation:theta,circumference:TAU*radius};}
function circleFrame(c,half,t){
 const r=half?136:lerp(158,100,between(t,5.0,6.2)),center=[500,270],draw=between(t,0,3.0),fill=between(t,3.1,5),split=half?between(t,5.1,7.5):0;
 if(!half&&t>=6.2){
  const q=between(t,6.7,11.7)*(1-between(t,14,18.3)),theta=TAU*q,start=105,base=425,roll=circleRoll(r,theta),o=[start+roll.distance,base-r];
  const intro=between(t,6.2,6.7)*(1-between(t,18.3,19.3)),p=mix(center,o,intro);
  ruler(c,start,base+8,8*r,4,'d');
  c.save();c.globalAlpha=.23;c.fillStyle=CYAN;c.beginPath();c.arc(...p,r,0,TAU);c.fill();c.restore();
  const segments=circleRollSegments(r,theta),active=segments[Math.min(3,Math.floor(roll.distance/(2*r)))].color;
  arc(c,p,r,0,TAU,CYAN,3);
  for(const segment of segments){
   // Derselbe farbige Bogen wird beim Abrollen zur gleich langen geraden Strecke.
   const remainingStart=Math.max(segment.start,roll.distance);
   if(segment.end>remainingStart+.0001)arc(c,p,r,PI/2+theta-segment.end/r,PI/2+theta-remainingStart/r,segment.color,5);
   if(segment.travelled>.0001)line(c,[start+segment.start,base],[start+segment.start+segment.travelled,base],segment.color,8);
   if(segment.start<6*r-.001&&segment.travelled>=2*r-.001){
    const mark=start+segment.start+2*r;line(c,[mark,base-9],[mark,base+2],WHITE,2.5);
    label(c,'1 d',mark-r,base-19,segment.color,21);
   }
  }
  // Durchmesser statt Radius: beide Endpunkte rotieren gemeinsam um den Mittelpunkt.
  const dx=-r*Math.sin(theta),dy=r*Math.cos(theta),a=[p[0]+dx,p[1]+dy],b=[p[0]-dx,p[1]-dy];
  line(c,a,b,active,4);dot(c,a,5,active);dot(c,b,5,active);dot(c,p,4,WHITE);
  label(c,'d = 2r',p[0]+Math.cos(theta)*44,p[1]+Math.sin(theta)*44,WHITE,24);
  if(t>10.5){label(c,'U = π · d',500,515,CYAN,32);label(c,'π ≈ 3,14159…',500,558,GOLD,32);}
  if(q>.995){
   const mark=start+TAU*r;line(c,[mark,base-12],[mark,base+22],ROLL_REMAINDER_COLOR,3);
   label(c,'π',mark,base+57,ROLL_REMAINDER_COLOR,22);
   label(c,'0,14159… d',mark+99,base+57,ROLL_REMAINDER_COLOR,19);
  }
  return;
 }
 const end=-PI/2+TAU*draw;
 c.save();c.shadowBlur=0;c.globalAlpha=.27*fill;c.fillStyle=CYAN;
 if(!half||split===0){c.beginPath();c.arc(...center,r,0,TAU);c.fill();}
 else{c.beginPath();c.arc(...center,r,PI,TAU);c.closePath();c.fill();
  if(split<.999){c.globalAlpha=.27*fill*(1-split);c.beginPath();c.arc(center[0],center[1]+split*160,r,0,PI);c.closePath();c.fill();}}
 c.restore();
 if(split===0){arc(c,center,r,-PI/2,end,CYAN,5);const tip=[center[0]+r*Math.cos(end),center[1]+r*Math.sin(end)];line(c,center,tip,GOLD,4);dot(c,tip);const mid=mix(center,tip,.55);label(c,'r',mid[0]+Math.sin(end)*18,mid[1]-Math.cos(end)*18,GOLD,24);}
 else{
  arc(c,center,r,PI,TAU,CYAN,5);line(c,[center[0]-r,center[1]],[center[0]+r,center[1]],GOLD,5);if(split<.999){c.save();c.globalAlpha=1-split;arc(c,[center[0],center[1]+split*160],r,0,PI,CYAN,4);line(c,[center[0]-r,center[1]+split*160],[center[0]+r,center[1]+split*160],GOLD,3);c.restore();}
  label(c,'d = 2r',500,295,GOLD,25);
 }dot(c,center,5);
 if(!half&&fill>.5)label(c,'A = πr²',500,470,CYAN,34);
 if(half&&t>7.4){
 const u=between(t,8,11)*(1-between(t,14,16));
 // An arc of length πr straightens at equal scale, then the diameter joins.
 const start=500-(PI*r+2*r)/2,y=480;let last=null;for(let i=0;i<=80;i++){const theta=PI+PI*i/80,p=[center[0]+r*Math.cos(theta),center[1]+r*Math.sin(theta)],q=mix(p,[start+PI*r*i/80,y],u);if(last)line(c,last,q,CYAN,4);last=q;}
 line(c,mix([center[0]+r,center[1]],[start+PI*r,y],u),mix([center[0]-r,center[1]],[start+PI*r+2*r,y],u),GOLD,4);
 label(c,'A = πr² / 2',500,378,WHITE,31);label(c,'U = πr + 2r',500,550,GOLD,31);
 }
}
const RIGHT={a:[0,0],b:[4,0],c:[0,3]};
function outwardSquare(a,b,other){const d=[b[0]-a[0],b[1]-a[1]],normal=[-d[1],d[0]];if(normal[0]*(other[0]-a[0])+normal[1]*(other[1]-a[1])>0){normal[0]*=-1;normal[1]*=-1;}return {origin:a,u:d,v:normal};}
function cell(s,i,j,n){const get=(x,y)=>[s.origin[0]+(s.u[0]*x+s.v[0]*y)/n,s.origin[1]+(s.u[1]*x+s.v[1]*y)/n];return [get(i,j),get(i+1,j),get(i+1,j+1),get(i,j+1)];}
function pythagoreanCells(){const {a,b,c}=RIGHT,defs=[[outwardSquare(a,c,b),3,CYAN],[outwardSquare(a,b,c),4,GOLD],[outwardSquare(b,c,a),5,PINK]];return defs.map(([s,n,color])=>({color,n,cells:Array.from({length:n*n},(_,i)=>cell(s,i%n,Math.floor(i/n),n))}));}
function pythagorasFrame(c,t){
 const sets=pythagoreanCells(),scale=45,to=p=>[365+p[0]*scale,215+p[1]*scale],show=between(t,1,4),move=between(t,5.2,10)*(1-between(t,14,17));
 const {a,b,c:ap}=RIGHT;const pts=[a,b,ap].map(to);polygon(c,pts,BLUE,.15);for(let i=0;i<3;i++)line(c,pts[i],pts[(i+1)%3],WHITE,4);angle(c,pts[1],pts[0],pts[2],{right:true});
 sets.forEach(({cells,color},k)=>{cells.forEach((p,i)=>{const q=p.map(to);c.save();c.globalAlpha=show;if(k===2)polygon(c,q,color,.025);path(c,q,true);c.strokeStyle=color;c.lineWidth=1.4;c.stroke();c.restore();});});
 const sources=[...sets[0].cells.map(p=>[p,CYAN]),...sets[1].cells.map(p=>[p,GOLD])];
 sources.forEach(([p,color],i)=>{const d=sets[2].cells[i],center=p.reduce((a,v)=>[a[0]+v[0]/4,a[1]+v[1]/4],[0,0]),dest=d.reduce((a,v)=>[a[0]+v[0]/4,a[1]+v[1]/4],[0,0]),originAngle=Math.atan2(p[1][1]-p[0][1],p[1][0]-p[0][0]),destAngle=Math.atan2(d[1][1]-d[0][1],d[1][0]-d[0][0]),rot=((destAngle-originAngle+3*PI)%TAU-PI)*move,mid=mix(center,dest,move);
 const q=p.map(v=>to([mid[0]+(v[0]-center[0])*Math.cos(rot)-(v[1]-center[1])*Math.sin(rot),mid[1]+(v[0]-center[0])*Math.sin(rot)+(v[1]-center[1])*Math.cos(rot)]));
 c.save();c.globalAlpha=show;polygon(c,q,color,.58);path(c,q,true);c.strokeStyle=color;c.lineWidth=2;c.stroke();c.restore();});
 label(c,'a = 3',337,282,CYAN,20);label(c,'b = 4',455,197,GOLD,20);label(c,'c = 5',482,303,PINK,20);label(c,'a² + b² = c²',500,552,WHITE,33);if(t>4)label(c,'9 + 16 = 25',500,591,GOLD,26);
}
function altitudeGeometry(p=2,q=8){return {p,q,h:Math.sqrt(p*q),triangle:[[0,0],[p+q,0],[p,-Math.sqrt(p*q)]]};}
function altitudeFrame(c,t){
 const {p,q,h,triangle}=altitudeGeometry(),s=65,to=v=>[175+v[0]*s,335+v[1]*s],pts=triangle.map(to),foot=to([p,0]);polygon(c,pts,CYAN,.11);for(let i=0;i<3;i++)line(c,pts[i],pts[(i+1)%3],WHITE,4);line(c,foot,pts[2],GOLD,5);angle(c,pts[0],pts[2],pts[1],{right:true});angle(c,pts[2],foot,pts[1],{right:true});
 line(c,pts[0],foot,CYAN,5);line(c,foot,pts[1],PINK,5);label(c,'p = 2',240,359,CYAN,22);label(c,'q = 8',565,359,PINK,22);label(c,'h = 4',foot[0]+44,205,GOLD,22);
 const reveal=between(t,2,4),u=between(t,5,9)*(1-between(t,13,16)),size=34,x=220,y=413;
 c.save();c.globalAlpha=reveal;for(let i=0;i<16;i++){const col=i%8,row=Math.floor(i/8),part=col>=4,src=[x+col*size,y+row*size],dst=[x+(col%4)*size,y+(row+(part?2:0))*size],pos=mix(src,dst,u);c.fillStyle=part?'rgba(246,157,255,.55)':'rgba(88,245,255,.55)';c.fillRect(...pos,size-2,size-2);c.strokeStyle=part?PINK:CYAN;c.lineWidth=1.5;c.strokeRect(...pos,size-2,size-2);}
 label(c,u>.7?'h × h':'p × q',x+330,467,GOLD,28);label(c,'h² = p · q',660,521,WHITE,34);label(c,'16 = 2 · 8',660,562,GOLD,25);c.restore();
}
function thalesPoint(theta,r=1){return [r*Math.cos(theta),-r*Math.sin(theta)];}
function thalesFrame(c,t){
 const r=208,o=[500,353],a=[o[0]-r,o[1]],b=[o[0]+r,o[1]],f=between(t,0,2),theta=lerp(.85*PI,.15*PI,between(t,3,9))+(0.70*PI)*between(t,11,16),pt=thalesPoint(theta,r),p=[o[0]+pt[0],o[1]+pt[1]];
 arc(c,o,r,PI,PI+PI*f,CYAN,5);line(c,a,b,GOLD,4);dot(c,o);label(c,'A',a[0]-18,a[1]+22,WHITE);label(c,'B',b[0]+18,b[1]+22,WHITE);label(c,'M',o[0],o[1]+28,GOLD,22);
 if(f>.9){polygon(c,[a,p,b],CYAN,.16);line(c,a,p,WHITE,4);line(c,b,p,WHITE,4);dot(c,p,7);angle(c,a,p,b,{right:true,radius:38});label(c,'C',p[0],p[1]-23,GOLD);label(c,'∠ACB = 90°',500,510,GOLD,36);}
}
const PLANAR_DURATIONS=Object.freeze({circle:20,semicircle:18,pythagoras:18,altitude:18,thales:18});
function drawPlanarFrame(c,w,h,kind,time){
 c.clearRect(0,0,w,h);c.save();c.scale(w/W,h/H);c.lineJoin='round';c.shadowColor='#46d6ee';c.shadowBlur=3;
 const duration=PLANAR_DURATIONS[kind]||17,t=((time%duration)+duration)%duration;
 if(POLYGONS[kind])polygonFrame(c,kind,t);else if(kind==='circle'||kind==='semicircle')circleFrame(c,kind==='semicircle',t);else if(kind==='pythagoras')pythagorasFrame(c,t);else if(kind==='altitude')altitudeFrame(c,t);else if(kind==='thales')thalesFrame(c,t);
 c.restore();
}
// Echte ebene Flächen: nur Dreiecks-Meshes innerhalb der mathematischen
// Kontur, keine Trägerkarte, Textur, Extrusion oder seitlichen Wände.
// Alle Geometrie-Vertices liegen exakt auf z = 0; beidseitig sichtbar.
function makeFlatFigure(kind,maxWidth=.72,maxHeight=.42){
 const colors={rectangle:0x68c9e6,square:0xf6c777,equilateral:0xabe6a8,isosceles:0xed9991,circle:0xac9fe8,semicircle:0x67d5c7,quadrilateral:0xe5b277,pythagoras:0x6fcaff,altitude:0xf3b766,thales:0xdf9cf1};
 const pts=POLYGONS[kind]||(kind==='pythagoras'?[[0,0],[4,0],[0,-3]]:kind==='altitude'?altitudeGeometry().triangle:null);
 const contour=new T.Shape();
 if(pts){pts.forEach(([x,y],i)=>i?contour.lineTo(x,-y):contour.moveTo(x,-y));contour.closePath();}
 else if(kind==='circle'){contour.absarc(0,0,1,0,TAU,false);contour.closePath();}
 else if(kind==='semicircle'||kind==='thales'){contour.absarc(0,0,1,0,PI,false);contour.closePath();}
 else throw Error('Unbekannte ebene Figur: '+kind);
 const geometry=new T.ShapeGeometry(contour,64);
 geometry.computeBoundingBox();
 const size=geometry.boundingBox.getSize(new T.Vector3()),center=geometry.boundingBox.getCenter(new T.Vector3());
 geometry.translate(-center.x,-center.y,0);
 const factor=Math.min(maxWidth/size.x,maxHeight/size.y);
 geometry.scale(factor,factor,1);geometry.computeBoundingBox();geometry.computeBoundingSphere();
 const face=new T.Mesh(geometry,new T.MeshBasicMaterial({color:colors[kind],side:T.DoubleSide,toneMapped:false}));
 face.userData.flatFigure=kind;
 return face;
}
function makePlanarModel(kind,width=5.3,height=3.31){
 const root=ghost(new T.Group()),canvas=document.createElement('canvas');canvas.width=1600;canvas.height=1000;const c=canvas.getContext('2d'),tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter;tex.generateMipmaps=false;
 const plane=glow(mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false,side:T.FrontSide})));root.add(plane);const back=mesh(plane.geometry,plane.material);back.rotation.y=PI;glow(back);root.add(back);
 let last=-1;const update=t=>{const f=Math.floor(t*24);if(f===last)return;last=f;drawPlanarFrame(c,canvas.width,canvas.height,kind,t);tex.needsUpdate=true;};update(0);
 return {root,planar:true,update,dispose(){tex.dispose();plane.geometry.dispose();plane.material.dispose();root.removeFromParent();}};
}

return {PLANAR_NAMES,THEOREM_KINDS,makePlanarModel,makeFlatFigure};
})();

// hologram-projector.js
const projector=(()=>{
const {PLANAR_NAMES,makePlanarModel,makeFlatFigure,THEOREM_KINDS}=planar;
const {BODY_NAMES,POLYHEDRA,getNetModels,polyGeometry,foldNet}=nets;
const {V,ghost,decor,glow,mesh,ring,label,lightMat,studioMap,ghostCarry,hologramMaterial,coneMaterial,coneSparks,batchDecor}=visuals;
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
class HologramProjector{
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
  staticParts.add(mesh(new T.BoxGeometry(4.45,.13,1.97),oak,0,.88,0),mesh(new T.BoxGeometry(4.52,.05,1.97),dark,0,.79,0));
  for(const x of [-2.08,2.08])for(const zz of [-.78,.78]){
   staticParts.add(mesh(new T.BoxGeometry(.13,.76,.13),steel,x,.38,zz),mesh(new T.BoxGeometry(.24,.06,.24),dark,x,.035,zz),mesh(new T.CylinderGeometry(.029,.029,.025,12),brass,x,.952,zz));
  }
  for(const zz of [-.9,.9])staticParts.add(mesh(new T.BoxGeometry(4.39,.035,.055),brass,0,.952,zz));
  staticParts.add(mesh(new T.BoxGeometry(4.19,.08,.1),dark,0,.23,.72));
  const rack=label(g,4.35,.48,0,2.24,.856,['KÖRPER-SORTIMENT','Körper aufnehmen, in die Projektion legen, Netz zum Herausnehmen anklicken.']);rack.mesh.rotation.y=Math.PI;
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
 // Sieben ebene Figuren und drei Lehrsatz-Symbole auf einem eigenen Lesepult.
 // Die Pultgruppe ist wie der Projektor selbst nicht kollidierbar.
 makeTheoremCards(x,z){
  this.hasPlanarCards=true;
  const e=this.engine,g=ghost(new T.Group());g.name='Planimetrie · Flächen und Lehrsätze';g.position.set(x,0,z);e.add(g,{solid:false});
  const metal=new T.MeshStandardMaterial({color:0x344b58,metalness:.78,roughness:.29,envMap:this.env}),wood=new T.MeshStandardMaterial({color:0x846344,roughness:.48,envMap:this.env});
  const tray=decor(new T.Group());g.add(tray);tray.add(mesh(new T.CylinderGeometry(.47,.57,.075,48),metal,-1.65,.04,0),mesh(new T.CylinderGeometry(.065,.13,.97,32),metal,-1.65,.52,0),mesh(new T.CylinderGeometry(.47,.57,.075,48),metal,1.65,.04,0),mesh(new T.CylinderGeometry(.065,.13,.97,32),metal,1.65,.52,0),mesh(new T.BoxGeometry(4.85,.055,1.48),wood,0,1.02,0));
  batchDecor(tray);
  const title=label(g,4.6,.24,0,2.24,.611,['FLÄCHEN & LEHRSÄTZE · Figur in Lichtkegel legen']);title.mesh.rotation.y=Math.PI;
  Object.keys(PLANAR_NAMES).forEach((kind,i)=>{
   const body=ghost(new T.Group());body.name=PLANAR_NAMES[kind];
   const card=makeFlatFigure(kind,.77,.48);body.add(card);card.rotation.x=-Math.PI/2;card.rotation.z=Math.PI;
   const home=V(x+(i%5-2)*.91,1.057,z+(i<5?-.37:.37));body.position.copy(home);e.add(body,{solid:false});
   // Nur fest montierte Beschriftung der drei Lehrsatz-Symbole, keine Trägerplatten.
   if(THEOREM_KINDS.includes(kind)){const name=label(g,.87,.13,(i%5-2)*.91,1.053,.675,[PLANAR_NAMES[kind]]);name.mesh.rotation.x=-Math.PI/2;name.mesh.rotation.z=Math.PI;}
   const item={kind,body,home,homeQ:body.quaternion.clone(),carry:null};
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
   this.setLessonInfo(this.lessonMode?'ZAHLENPROJEKTION':'GEOMETRIE-HOLOGRAMM',this.lessonMode?'Löse die Aufgabe an der Glastafel.':this.standalone?'Würfelnetz an der Basis starten.':this.externalTutorial?'Nach der Zuordnung Körper oder Flächen hineinlegen.':this.hasPlanarCards?'Körper oder Fläche in den Lichtkegel legen.':'Körper vom Tisch in den Lichtkegel legen.');return;
  }
  if(PLANAR_NAMES[kind]){this.setLessonInfo(PLANAR_NAMES[kind],'Anklicken, um die Fläche herauszunehmen.');return;}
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
 dispose(){this.clearModel();this.shaderPrewarm.geometry.dispose();this.sparks.dispose();this.materials.forEach(m=>m.dispose());this.env.dispose();}
}

return {HologramProjector};
})();

// natural-spirals.js
const natural=(()=>{
const {V,decor,mesh}=visuals;

// Manuell an erkennbaren Schuppen im bereitgestellten Foto orientierte Stützpunkte.
// Bildkoordinaten im unveränderten 1024 × 572 Pixel grossen Original.
// Die Reihen sind interpretierende Nachzeichnungen, keine gemessenen idealen Spiralen.
const PHOTO_SIZE=Object.freeze([1024,572]);
const PHOTO_CROP=Object.freeze([248,24,528,504]);
const PHOTO_RECT=Object.freeze({x:100,y:206,w:795,h:759});
const REFERENCE_RECT=Object.freeze({x:56,y:206,w:1140,h:1140*736/1317});
const PHOTO_FAMILIES=Object.freeze({
 8:Object.freeze([
  [[498,216],[526,196],[568,153],[646,140]],
  [[559,239],[605,230],[655,250],[685,308],[678,396]],
  [[587,300],[610,334],[628,402],[636,464]],
  [[561,349],[572,385],[545,411],[533,455],[458,474]],
  [[533,358],[507,388],[449,392],[390,389],[310,347]],
  [[455,350],[400,337],[342,301],[311,250]],
  [[429,292],[414,238],[397,185],[452,102]],
  [[452,231],[450,184],[475,151],[523,112],[593,113]]
 ]),
 13:Object.freeze([
  [[498,216],[480,195],[450,184],[397,185],[337,196]],
  [[529,228],[526,196],[523,163],[523,112],[452,102]],
  [[559,239],[570,204],[568,153],[550,94]],
  [[587,300],[614,264],[646,212],[646,140]],
  [[574,327],[610,334],[636,300],[655,250],[675,190]],
  [[561,349],[597,372],[640,350],[685,308],[713,246]],
  [[533,358],[572,385],[628,402],[678,396]],
  [[506,367],[507,388],[545,411],[592,427],[636,464]],
  [[482,350],[482,390],[492,425],[533,455],[574,492]],
  [[455,350],[449,392],[449,433],[458,474]],
  [[429,292],[387,304],[355,337],[328,390]],
  [[437,263],[409,272],[361,256],[310,293]],
  [[452,231],[414,238],[377,215],[311,250]]
 ])
});
const NATURAL_ASSETS=Object.freeze({
 photo:new URL('../assets/holograms/pine-cone-photo.webp',import.meta.url).href,
 8:new URL('../assets/holograms/pine-cone-8.webp',import.meta.url).href,
 13:new URL('../assets/holograms/pine-cone-13.webp',import.meta.url).href,
 fibonacci:new URL('../assets/holograms/fibonacci-reference.webp',import.meta.url).href,
 schema:new URL('../assets/holograms/pine-cone-schema.webp',import.meta.url).href,
 cone:new URL('../assets/holograms/pine-cone.glb',import.meta.url).href,
 ammonite:new URL('../assets/holograms/ammonite.glb',import.meta.url).href
});
const NATURAL_DURATION=30;
function naturalFrame(time){
 // Ein Blick auf das unbezeichnete Foto, danach die beiden Schuppenrichtungen
 // separat (kein Linienknäuel); zuletzt der fossil erhaltene Ammonit.
 const t=Math.max(0,Math.min(NATURAL_DURATION,time));
 if(t<10)return {kind:'cone',family:8,count:Math.max(0,Math.min(8,(t-1.2)/7.2*8)),time:t};
 if(t<23)return {kind:'cone',family:13,count:Math.max(0,Math.min(13,(t-10.7)/10.4*13)),time:t};
 return {kind:'ammonite',family:0,count:0,time:t};
}
function photoPoint([x,y]){
 const [sx,sy,sw,sh]=PHOTO_CROP,r=PHOTO_RECT;
 return [r.x+(x-sx)*r.w/sw,r.y+(y-sy)*r.h/sh];
}
// Kurven durch (nicht nur in der Nähe von) den Stützpunkten. Catmull-Rom
// interpoliert die händische Spur statt einer idealen Logarithmusfunktion.
function sampledPhotoPath(points){
 const path=new T.CatmullRomCurve3(points.map(p=>{const [x,y]=photoPoint(p);return V(x,y,0);}),false,'centripetal');
 return path.getPoints((points.length-1)*20).map(p=>[p.x,p.y]);
}
// Four user-provided pictures, each shown in its original aspect ratio;
// no generated lines over the photos, no cropped numbers or captions.
function makePhotoPlane(board,onLoad){
 const geometry=new T.PlaneGeometry(1,1),entries={},rect=REFERENCE_RECT;
 const pose=r=>{const a=board.pos(r.x,r.y,.029),b=board.pos(r.x+r.w,r.y+r.h,.029);return {position:a.clone().add(b).multiplyScalar(.5),width:b.x-a.x,height:a.y-b.y};};
 const fib=pose({x:85,y:208,w:1030,h:1030*310/500}),single=pose(rect),diagram=pose({x:270,y:205,w:645,h:645}),pair=[0,1].map(i=>pose({x:56+i*990,y:235,w:960,h:960*736/1317}));
 for(const key of ['photo','8','13','schema','fibonacci']){
  const material=new T.MeshBasicMaterial({color:0xffffff,depthWrite:false,toneMapped:false,fog:false});
  const plane=decor(mesh(geometry,material));plane.renderOrder=10;plane.visible=false;board.root.add(plane);
  entries[key]={plane,material,status:typeof Image==='undefined'?'error':'loading',texture:null};
 }
 const result={entries,plane:entries.photo.plane,status:typeof Image==='undefined'?'error':'loading',disposed:false,
  show(value,frame){
   const keys=!value?[]:frame?.kind==='ammonite'?['fibonacci']:frame?.display==='schema'?['schema']:frame?.family==='both'?['8','13']:frame?.family&&frame.count>0?[String(frame.family)]:['photo'];
   for(const [key,entry] of Object.entries(entries)){
    const i=keys.indexOf(key),both=keys.length===2;
    // Side by side for comparison; never superimpose two independent photos.
    const p=both?pair[i]:key==='schema'?diagram:key==='fibonacci'?fib:single;
    entry.plane.visible=i>=0&&(entry.status==='ready'||this.status==='ready'&&typeof Image==='undefined');
    if(i<0)continue;
    entry.plane.position.copy(p.position);entry.plane.scale.set(p.width,p.height,1);
   }
   // Compatibility with the previous single-plane API.
   this.plane=entries[keys[0]||'photo'].plane;
  },
  dispose(){this.disposed=true;for(const {plane,material,texture} of Object.values(entries)){plane.removeFromParent();material.dispose();texture?.dispose();}geometry.dispose();}
 };
 if(typeof Image!=='undefined')for(const [key,entry] of Object.entries(entries)){
  const settled=()=>{result.status=Object.values(entries).some(e=>e.status==='loading')?'loading':Object.values(entries).every(e=>e.status==='ready')?'ready':'error';onLoad?.();};
  new T.TextureLoader().load(NATURAL_ASSETS[key],tex=>{
   if(result.disposed){tex.dispose();return;}tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
   entry.material.map=tex;entry.material.needsUpdate=true;entry.texture=tex;entry.status='ready';settled();
  },undefined,()=>{if(!result.disposed){entry.status='error';settled();}});
 }
 return result;
}

return {PHOTO_SIZE,PHOTO_CROP,PHOTO_RECT,REFERENCE_RECT,PHOTO_FAMILIES,NATURAL_ASSETS,NATURAL_DURATION,naturalFrame,photoPoint,sampledPhotoPath,makePhotoPlane};
})();

// local-glb.js
const glb=(()=>{
const {V,decor,mesh,batchDecor,glow}=visuals;

// Small offline GLB 2.0 triangle reader for the two supplied, uncompressed,
// self-contained models. No CDN, lights/cameras from the files, external URI,
// decoder or third-party dependency. Standard node transforms are retained.
const TYPES={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
const COUNTS={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
function parseLocalGLB(input){
 const bytes=input instanceof Uint8Array?input:new Uint8Array(input),view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(bytes.length<20||view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==bytes.length)throw new Error('Ungültige GLB-Datei');
 let json,bin;
 for(let offset=12;offset+8<=bytes.length;){const len=view.getUint32(offset,true),type=view.getUint32(offset+4,true);offset+=8;if(offset+len>bytes.length)throw new Error('GLB-Chunk unvollständig');
  if(type===0x4e4f534a)json=JSON.parse(new TextDecoder().decode(bytes.subarray(offset,offset+len)));
  if(type===0x004e4942)bin=bytes.subarray(offset,offset+len);offset+=len;
 }
 if(!json||!bin||json.buffers?.length!==1||json.buffers[0].uri||json.extensionsRequired?.length)throw new Error('Nicht unterstütztes GLB-Format');
 const bufferSlice=i=>{const b=json.bufferViews[i],offset=b.byteOffset||0;if(b.buffer!==0||offset+b.byteLength>bin.length)throw new Error('Ungültiger GLB-Puffer');return bin.subarray(offset,offset+b.byteLength);};
 function accessor(i){
  const a=json.accessors[i],Ctor=TYPES[a.componentType],size=COUNTS[a.type],bv=json.bufferViews[a.bufferView];
  if(!Ctor||!size||!bv||a.sparse)throw new Error('Nicht unterstützter GLB-Accessor');
  const source=bufferSlice(a.bufferView),off=a.byteOffset||0,step=bv.byteStride||size*Ctor.BYTES_PER_ELEMENT,width=size*Ctor.BYTES_PER_ELEMENT;
  if(off+(a.count-1)*step+width>source.byteLength)throw new Error('GLB-Accessor ausserhalb des Puffers');
  const out=new Ctor(a.count*size),dest=new Uint8Array(out.buffer);
  if(step===width)dest.set(source.subarray(off,off+dest.length));
  else for(let n=0;n<a.count;n++)dest.set(source.subarray(off+n*step,off+n*step+width),n*width);
  return new T.BufferAttribute(out,size,!!a.normalized);
 }
 const images=(json.images||[]).map(i=>{if(i.uri||!Number.isInteger(i.bufferView))throw new Error('Nur eingebettete GLB-Bilder');return {bytes:bufferSlice(i.bufferView),type:i.mimeType};});
 return {json,accessor,images};
}
function createNaturalModel(parsed,{color=0x6ce8ff,textures=[]}={}){
 const {json,accessor}=parsed,root=decor(new T.Group()),materials=new Map();
 const getMaterial=i=>{
  if(materials.has(i))return materials.get(i);
  const p=json.materials?.[i]?.pbrMetallicRoughness||{},idx=p.baseColorTexture?.index,source=json.textures?.[idx]?.source,map=textures[source]||null;
  const material=new T.ShaderMaterial({uniforms:{uMap:{value:map},uHasMap:{value:map?1:0},uTime:{value:0},uColor:{value:new T.Color(color)}},transparent:true,depthWrite:true,side:T.FrontSide,toneMapped:false,
   vertexShader:`varying vec2 vUv;varying vec3 vN;varying vec3 vEye;varying vec3 vWorld;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vEye=normalize(-mv.xyz);vWorld=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*mv;}`,
   fragmentShader:`uniform sampler2D uMap;uniform int uHasMap;uniform float uTime;uniform vec3 uColor;varying vec2 vUv;varying vec3 vN;varying vec3 vEye;varying vec3 vWorld;void main(){vec3 n=normalize(vN);float lambert=.57+.43*max(0.,dot(n,normalize(vec3(.4,.8,1.))));vec3 tex=uHasMap==1?texture2D(uMap,vUv).rgb:vec3(.68,.53,.35);float rim=pow(1.-clamp(dot(n,normalize(vEye)),0.,1.),2.4);float scan=pow(.5+.5*sin(vWorld.y*110.-uTime*5.),10.);vec3 rgb=mix(tex*lambert,uColor,.20)+uColor*(.34*rim+.10*scan);gl_FragColor=vec4(rgb,.91+.07*rim);
#include <colorspace_fragment>
}`});
  materials.set(i,material);return material;
 };
 function build(i){
  const n=json.nodes[i],g=decor(new T.Group());g.name=n.name||'GLB node';
  if(n.matrix){g.matrix.fromArray(n.matrix);g.matrixAutoUpdate=false;}else{if(n.translation)g.position.fromArray(n.translation);if(n.rotation)g.quaternion.fromArray(n.rotation);if(n.scale)g.scale.fromArray(n.scale);}
  if(n.mesh!==undefined)for(const p of json.meshes[n.mesh].primitives){
   if(p.mode!==undefined&&p.mode!==4)throw new Error('Nur Dreiecksflächen unterstützt');
   const geo=new T.BufferGeometry();
   for(const [semantic,name] of [['POSITION','position'],['NORMAL','normal'],['TEXCOORD_0','uv']])if(p.attributes[semantic]!==undefined)geo.setAttribute(name,accessor(p.attributes[semantic]));
   if(!geo.hasAttribute('position'))throw new Error('GLB ohne Positionen');if(p.indices!==undefined)geo.setIndex(accessor(p.indices));if(!geo.hasAttribute('normal'))geo.computeVertexNormals();
   geo.computeBoundingBox();g.add(decor(mesh(geo,getMaterial(p.material))));
  }
  for(const j of n.children||[])g.add(build(j));return g;
 }
 const content=decor(new T.Group());for(const i of json.scenes[json.scene||0].nodes)content.add(build(i));root.add(content);
 content.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(content,true),extent=bounds.getSize(V()),center=bounds.getCenter(V());
 if(bounds.isEmpty()||!Number.isFinite(extent.length())||extent.length()<=0)throw new Error('GLB ohne sichtbares Modell');
 const scale=2.26/Math.max(extent.x,extent.y,extent.z);
 content.scale.setScalar(scale);content.position.copy(center).multiplyScalar(-scale);
 root.name='Original-GLB · Naturspiralen';root.userData.noCollider=true;
 return {root,extent,materials:[...materials.values()],textures,
  update(t){for(const m of materials.values())m.uniforms.uTime.value=t;},
  dispose(){root.traverse(o=>o.geometry?.dispose());for(const m of materials.values())m.dispose();for(const tex of textures)tex?.dispose();root.removeFromParent();}
 };
}
async function decodeTexture(image){
 const url=URL.createObjectURL(new Blob([image.bytes],{type:image.type}));
 try{
  const tex=await new T.TextureLoader().loadAsync(url);tex.flipY=false;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;tex.needsUpdate=true;return tex;
 }finally{URL.revokeObjectURL(url);}
}
async function loadNaturalModel(url,{signal,color}={}){
 const response=await fetch(url,{signal});if(!response.ok)throw new Error('GLB HTTP '+response.status);
 const parsed=parseLocalGLB(await response.arrayBuffer()),textures=[];
 // The projection uses the original base-colour maps, not normal/metal maps.
 const sources=new Set((parsed.json.materials||[]).map(m=>parsed.json.textures?.[m.pbrMetallicRoughness?.baseColorTexture?.index]?.source).filter(Number.isInteger));
 try{
  for(const i of sources){if(signal?.aborted)throw new Error('Abgebrochen');textures[i]=await decodeTexture(parsed.images[i]);}
  if(signal?.aborted)throw new Error('Abgebrochen');
  return createNaturalModel(parsed,{color,textures});
 }catch(e){textures.forEach(t=>t?.dispose());throw e;}
}


// User's 8/13 spiral construction, fitted radially to the *actual* GLB.
// Each centreline follows the measured exterior from base to tip; it is an
// explanatory overlay, not a claim that an ideal curve follows each scale.
// Samples measured once at release from the supplied pine-cone.glb (SHA256
// f0157b6e51e665cb2c3aca34e1651d5ced5d5797d791bab222ea5af44ca6030b).
// Rays: 65 heights per spiral, t=.05… .95, radial intersection around the local cross-section centre plus .03 m.
// Quantisation 1/10000 of the 2.26-unit model. No 1,365 costly mesh raycasts
// on the pupils' browsers; this data belongs to this exact original model.
const CONE_SURFACE={"8":[[4967,-9662,-1830,5298,-9360,-2697,5161,-9058,-3232,5083,-8756,-3943,3987,-8454,-3879,4499,-8152,-5572,3439,-7850,-5530,2918,-7548,-6347,2368,-7246,-6715,1868,-6944,-7043,1157,-6642,-5728,279,-6340,-6740,-533,-6038,-6629,-1336,-5737,-5364,-2323,-5435,-5598,-3578,-5133,-6564,-4243,-4831,-6746,-5166,-4529,-6426,-5870,-4227,-5651,-6546,-3925,-5301,-7199,-3623,-4524,-7361,-3321,-3552,-5708,-3019,-2948,-7568,-2717,-2642,-7991,-2415,-1831,-6806,-2113,-865,-4386,-1812,-248,-5088,-1510,394,-5457,-1208,1557,-5876,-906,1819,-6868,-604,3071,-6820,-302,3886,-6324,0,4705,-5221,302,5248,-4765,604,6757,-4254,906,7169,-1513,1208,2848,-1107,1510,3494,-517,1812,3825,-302,2113,4348,140,2415,4637,32,2717,5154,477,3019,1807,36,3321,2003,346,3623,2148,773,3925,2288,2002,4227,685,2294,4529,676,2714,4831,355,3045,5133,328,3279,5435,671,3728,5737,474,3910,6038,115,3177,6340,-356,3468,6642,-681,1698,6944,-976,1683,7246,-2099,2188,7548,-1612,2138,7850,-1963,1301,8152,-2390,1197,8454,-1413,1736,8756,-1996,1604,9058,-2178,1624,9360,-2280,-1062,9662,-925],[5248,-9661,2441,5408,-9364,1890,6254,-9068,1601,6778,-8770,1194,6600,-8473,391,7151,-8174,-148,7751,-7878,-1196,6768,-7581,-1827,7243,-7284,-2865,7495,-6992,-4021,7190,-6687,-4596,6269,-6389,-5080,6273,-6095,-6358,5450,-5794,-7309,3477,-5508,-6177,2690,-5207,-6900,2034,-4902,-7893,1104,-4610,-6531,374,-4319,-7091,-287,-4013,-7908,-1411,-3710,-8338,-1887,-3434,-6389,-2310,-3126,-6164,-3087,-2828,-6385,-3730,-2528,-6087,-4276,-2224,-5537,-3920,-1946,-4277,-3946,-1638,-3705,-4667,-1331,-3372,-4212,-1053,-2631,-3680,-746,-1998,-3310,-445,-1299,-3267,-152,-783,-3804,148,-253,-4235,444,434,-5023,747,771,-6225,1043,1384,-6203,1339,2161,-4020,1634,2500,-1970,1929,2065,-1824,2231,2058,-2446,2525,2928,-1673,2788,2495,-3046,3114,5229,-2820,3454,4546,-1464,3706,2190,-1233,4013,2346,-888,4319,2555,-213,4607,3216,907,4899,3588,1388,5211,3159,1164,5489,1445,1548,5792,1744,1822,6092,1941,2276,6390,2123,2920,6685,2301,3603,6986,2497,4914,7275,2195,4828,7624,2163,1579,7870,-465,1038,8169,-1061,1369,8467,-1352,1487,8765,-1347,1425,9069,-1297,-773,9360,-700],[2078,-9661,5441,2812,-9360,5679,3361,-9058,5483,4274,-8756,5897,5381,-8454,5778,3497,-8152,3754,4228,-7850,3456,7386,-7548,4216,6889,-7246,3020,5119,-6944,1568,8420,-6642,1530,9301,-6340,644,3901,-6038,433,4081,-5737,-132,6587,-5435,-1661,7257,-5133,-2946,5800,-4831,-3530,5678,-4529,-4063,3575,-4227,-2937,4476,-3925,-4694,4908,-3623,-7131,4393,-3321,-8251,1688,-3019,-5227,1814,-2717,-7730,1295,-2415,-8857,291,-2113,-9101,-491,-1812,-8562,-460,-1510,-4767,-1687,-1208,-7697,-2599,-906,-7562,-3656,-604,-7545,-5249,-302,-7421,-4605,0,-5358,-6597,302,-5792,-7077,604,-5687,-2556,906,-2289,-2890,1208,-1876,-3173,1510,-1393,-2501,1812,207,-2604,2113,-142,-2544,2415,473,-2514,2717,743,-2806,3019,904,-3239,3321,1045,-3627,3623,1253,-3999,3925,1840,-4340,4227,627,-5265,4529,2556,-3783,4831,3134,-1360,5133,1133,-1512,5435,2753,-1382,5737,3617,-1284,6038,4279,-960,6340,5351,-326,6642,5616,-263,6944,119,-285,7246,27,-302,7548,30,1189,7850,1867,1554,8152,2222,3773,8454,2472,1291,8756,-1066,1150,9058,-910,482,9360,-941,1460,9662,-1374],[-2221,-9661,5338,-1718,-9360,5515,-1242,-9058,6381,-721,-8756,6892,-9,-8454,5830,635,-8152,7775,1637,-7850,8393,919,-7548,3978,2925,-7246,6715,4413,-6944,6977,5324,-6642,6663,2920,-6340,3268,3555,-6038,3421,6655,-5737,4959,7481,-5435,4415,7855,-5133,3499,4302,-4831,1137,5004,-4529,961,5366,-4227,610,5853,-3925,-101,3852,-3623,-497,3868,-3321,-959,7984,-3019,-4236,7709,-2717,-5080,3192,-2415,-2891,3173,-2113,-3523,5459,-1812,-6655,5102,-1510,-7294,4756,-1208,-7778,1455,-906,-3580,1031,-604,-3872,758,-302,-7010,-98,0,-3716,-479,302,-4016,-229,604,-4439,-957,906,-5790,-1492,1208,-4668,-1249,1510,-3095,-2400,1812,-3180,-2718,2113,-3397,-3735,2415,-3384,-5141,2717,-3214,-5984,3019,-3642,-6772,3321,-2903,-6955,3623,-2393,-6334,3925,-1544,-1345,4227,-2543,-3038,4529,-2179,-4012,4831,-1332,-4001,5133,-615,-2322,5435,-16,-2555,5737,420,-2893,6038,803,-3422,6340,1636,-4081,6642,2820,-4074,6944,3327,-4267,7246,3419,-3209,7548,3861,-483,7850,15,-870,8152,16,568,8454,1687,980,8756,-916,770,9058,-760,583,9360,-715,-643,9662,-4184],[-5218,-9662,2295,-5508,-9360,3110,-5071,-9058,3788,-5316,-8756,4988,-5113,-8454,5830,-3664,-8152,5282,-3415,-7850,5996,-3103,-7548,6840,-2290,-7246,7339,-1070,-6944,6617,29,-6642,5120,337,-6340,5690,910,-6038,6101,1318,-5737,6440,1019,-5435,4179,1614,-5133,4533,2480,-4831,4323,3077,-4529,4325,3721,-4227,4393,2832,-3925,2601,4421,-3623,3290,7162,-3321,4078,3907,-3019,843,4410,-2717,638,5323,-2415,305,7615,-2113,-132,8492,-1812,-989,8413,-1510,-1863,3684,-1208,-1011,3689,-906,-2025,4799,-604,-3158,3987,-302,-3485,3003,0,-3261,3283,302,-3776,3627,604,-4341,4410,906,-7310,1339,1208,-3354,1254,1510,-3566,1154,1812,-3847,614,2113,-4241,122,2415,-4419,-1002,2717,-4191,-954,3019,-4640,-2176,3321,-4524,-2874,3623,-4785,-3447,3925,-4702,-3591,4227,-6651,-4409,4529,-6382,-4723,4831,-5947,-1348,5133,-2643,-3460,5435,-2893,-4352,5737,-2737,-5678,6038,-2539,-6109,6340,-1871,-6096,6642,-1193,-1334,6944,-810,-1279,7246,-1612,-1399,7548,-615,-1434,7850,-539,-1610,8152,-845,-761,8454,-85,-545,8756,-58,-432,9058,-28,505,9360,-809,-1695,9662,126],[-4705,-9661,-1774,-5143,-9364,-1304,-6315,-9068,-784,-6364,-8770,130,-7108,-8472,743,-7582,-8178,1814,-7415,-7875,2513,-5539,-7584,2577,-4268,-7289,2706,-4182,-6982,3288,-5484,-6683,5418,-2800,-6429,3587,-2105,-6101,3755,-2052,-5799,4034,-2019,-5499,4286,-1789,-5197,4589,-1188,-4911,3891,-596,-4604,3701,-256,-4299,5497,666,-4009,8529,652,-3786,5361,875,-3417,3822,1753,-3113,4175,2840,-2820,4998,4625,-2539,6533,6124,-2228,6928,4197,-1964,3879,3231,-1643,1902,3864,-1338,1926,4494,-1041,1654,5298,-740,1186,4369,-467,666,3145,-159,46,3360,148,-67,3694,452,-213,3463,743,-832,3095,1033,-1458,3471,1334,-1913,3864,1638,-1941,5096,1953,-2717,6365,2223,-5199,4699,2514,-4721,1955,2818,-2554,1973,3172,-3193,1864,3410,-5473,1513,3708,-6847,922,4006,-7617,176,4308,-7608,-250,4626,-6719,28,4895,-4409,-383,5198,-4941,-961,5496,-4923,-1312,5804,-4533,-1479,6093,-3590,-2795,6388,-4668,-4330,6678,-5542,-4864,6978,-4901,-4817,7334,-4680,-1457,7572,-1387,-1451,7872,-1747,-1465,8171,-1811,-1429,8470,-1877,-1757,8766,-1600,-1944,9063,-1201,-1996,9360,-534],[-2126,-9661,-4938,-2902,-9360,-4955,-3955,-9058,-5181,-4392,-8756,-4195,-5630,-8454,-4542,-6443,-8152,-3721,-7362,-7850,-3436,-8231,-7548,-2914,-8193,-7246,-1979,-7180,-6944,-1076,-4382,-6642,199,-6055,-6340,716,-8354,-6038,1823,-3607,-5737,1597,-4315,-5435,2066,-5401,-5133,2977,-6059,-4831,3673,-7254,-4529,5852,-2527,-4227,2889,-2503,-3925,3588,-2655,-3623,4116,-2531,-3321,4926,-2654,-3019,5788,-2292,-2717,7265,-1203,-2415,6715,-508,-2113,6606,252,-1812,4365,1081,-1510,4446,1731,-1208,4466,2265,-906,4540,1723,-604,2531,1718,-302,2793,2262,0,2681,2779,302,3043,2580,604,1616,3786,906,1506,4720,1208,1623,7299,1510,2109,7339,1812,2351,2805,2113,435,3108,2415,462,2642,2717,172,3378,3019,-469,3633,3321,-1284,3612,3623,-2110,2557,3925,-2118,1406,4227,-3754,1576,4529,-3940,2482,4831,-4260,2506,5133,-4583,2545,5435,-4919,1241,5737,-2983,1340,6038,-5204,1045,6340,-6933,369,6642,-7355,-414,6944,-2636,-668,7246,-2301,-923,7548,-2205,-589,7850,-2590,-885,8152,-2376,-281,8454,-3507,-1303,8756,-4120,-1462,9058,-3385,-79,9360,-1368,-1349,9662,-3065],[2061,-9661,-4774,1525,-9360,-5261,1071,-9058,-6045,211,-8756,-5379,-392,-8454,-6000,-1363,-8152,-6340,-1688,-7850,-4691,-2411,-7548,-4946,-2967,-7246,-5021,-3449,-6944,-5192,-3936,-6642,-4746,-3744,-6340,-3334,-4315,-6038,-2846,-4944,-5737,-2382,-6158,-5435,-2275,-8249,-5133,-2339,-8902,-4831,-2088,-9078,-4529,-899,-5884,-4227,350,-8028,-3925,1085,-8583,-3623,1938,-8474,-3321,2881,-8713,-3019,3018,-3867,-2717,1519,-3756,-2415,2136,-3602,-2113,2596,-3290,-1812,3161,-2771,-1510,3740,-1861,-1208,4012,-1836,-906,4134,-1717,-604,5170,-1629,-302,5622,-1013,0,7907,-108,302,8483,1038,604,4691,2352,906,7381,3026,1208,7541,1325,1510,2065,1207,1812,2438,1923,2113,2354,2394,2415,2721,4924,2717,4846,5549,3019,3701,5391,3321,3103,1477,3623,690,3015,3925,766,4833,4227,-1710,5062,4529,-1970,5432,4831,-2112,3448,5133,-2053,2884,5435,-1621,4404,5737,-2581,3869,6038,-3028,3539,6340,-3372,1586,6642,-2271,1672,6944,-3086,1277,7246,-4307,1565,7548,-4591,1831,7850,-5367,939,8152,-5880,1983,8454,-5694,1108,8756,-2486,722,9058,-2571,383,9360,-2179,-818,9662,-4889]],"13":[[5115,-9661,1568,5397,-9360,2120,5250,-9058,2702,6004,-8756,3870,5405,-8454,3996,3563,-8152,3677,3146,-7850,3646,3297,-7548,4193,4567,-7246,5928,4935,-6944,6623,4864,-6642,7345,4366,-6340,7935,1615,-6038,3626,1803,-5737,5392,877,-5435,4202,698,-5133,4805,715,-4831,5691,419,-4529,6211,-13,-4227,6406,-75,-3925,4104,-702,-3623,4566,-1137,-3321,4996,-2221,-3019,6376,-3084,-2717,7106,-3715,-2415,7302,-4405,-2113,7075,-4793,-1812,6717,-2948,-1510,3656,-3144,-1208,3916,-4496,-906,3912,-5857,-604,4306,-6705,-302,4031,-7170,0,3784,-7430,302,3742,-3343,604,1545,-5077,906,1326,-7066,1208,1347,-7742,1510,1201,-7813,1812,1682,-2573,2113,259,-2598,2415,377,-2769,2717,274,-4449,3019,-578,-5081,3321,-1008,-6921,3623,-2202,-7162,3925,-2868,-3916,4227,-4221,-4158,4529,-4410,-1533,4831,-2989,-1419,5133,-2960,-1510,5435,-2673,-1572,5737,-3023,-1847,6038,-3490,-2135,6340,-4138,-2161,6642,-4704,-904,6944,-2098,-786,7246,-2273,-955,7548,-2179,-387,7850,-2802,-628,8152,-2898,775,8454,-6180,1011,8756,-2509,844,9058,-2601,812,9360,-2681,-552,9662,-699],[3958,-9661,3873,3851,-9360,4437,3877,-9058,5324,3292,-8756,5699,2720,-8454,5439,2825,-8152,7201,2602,-7850,7808,780,-7548,3992,760,-7246,4111,1063,-6944,5241,988,-6642,5720,443,-6340,5566,-52,-6038,8702,-992,-5737,9419,-743,-5435,3515,-1286,-5133,4403,-1882,-4831,5102,-2407,-4529,5799,-3230,-4227,6613,-2079,-3925,4042,-2761,-3623,3966,-3178,-3321,3925,-3117,-3019,2362,-3390,-2717,2261,-3683,-2415,2215,-4169,-2113,2092,-4627,-1812,2036,-5086,-1510,1956,-5488,-1208,2119,-5843,-906,1150,-6432,-604,777,-8513,-302,691,-8394,0,146,-4058,302,64,-4513,604,-436,-2861,906,-1038,-2990,1208,-1223,-3190,1510,-1307,-2978,1812,-431,-3893,2113,-1769,-4568,2415,-2203,-5688,2717,-2965,-4986,3019,-3741,-5352,3321,-4157,-2363,3623,-1846,-3492,3925,-3537,-3399,4227,-6699,-3341,4529,-7055,-2480,4831,-7154,-879,5133,-4495,-952,5435,-4852,-816,5737,-5545,-790,6038,-6142,-620,6340,-7176,-197,6642,-7360,-244,6944,-2721,-505,7246,-2343,-25,7548,-3640,1197,7850,-5643,1140,8152,-5996,1485,8454,-2154,1463,8756,-2246,1421,9058,-2368,1594,9360,-2323,-1246,9662,-1107],[1853,-9661,5481,1524,-9365,6092,1007,-9067,5937,469,-8770,6100,120,-8473,5685,-399,-8175,5560,-759,-7877,6002,-1050,-7579,5407,-1408,-7281,6207,-2064,-6990,7782,-2001,-6689,7020,-2067,-6403,5768,-2492,-6090,5747,-2198,-5798,4292,-2952,-5496,4283,-5079,-5215,6042,-6458,-4917,6246,-7150,-4604,6148,-3998,-4335,3420,-3729,-4013,2797,-4887,-3709,2848,-7136,-3420,3405,-9069,-3118,2703,-5577,-2908,860,-4044,-2525,199,-5396,-2212,70,-4945,-1939,-220,-4877,-1642,-647,-5972,-1341,-840,-6379,-1036,-1484,-4763,-766,-1866,-3902,-450,-1687,-4485,-146,-2045,-5122,150,-2479,-6577,473,-3757,-5236,670,-4045,-2470,1032,-2658,-2512,1339,-2814,-2711,1645,-2892,-2930,1924,-3089,-2477,2221,-3499,-2582,2528,-3627,-2464,2837,-3703,-1894,3114,-4142,-2296,3413,-4669,-2049,3713,-5214,-1448,4025,-5015,-491,4302,-3636,-311,4614,-3989,427,4897,-4329,736,5197,-4618,1073,5495,-4702,1339,5795,-4758,1391,6111,-4825,982,6382,-3140,1211,6687,-3319,1284,6985,-3737,1210,7280,-4308,1930,7575,-3898,2246,7874,-3559,2266,8184,-4003,1172,8466,-1388,1656,8764,-1833,1723,9068,-1859,-127,9360,-537],[-757,-9661,5318,-1299,-9360,5701,-1806,-9058,6143,-2452,-8756,6548,-2890,-8454,6478,-3015,-8152,5724,-3526,-7850,5728,-4178,-7548,5819,-4663,-7246,5902,-5141,-6944,5806,-5493,-6642,5779,-4594,-6340,4269,-6512,-6038,5097,-4661,-5737,3254,-4882,-5435,2706,-3622,-5133,1755,-4306,-4831,1203,-4824,-4529,1241,-6435,-4227,1263,-6743,-3925,712,-7070,-3623,93,-4363,-3321,-151,-5533,-3019,-1673,-7534,-2717,-2450,-8129,-2415,-3210,-8285,-2113,-3871,-4137,-1812,-2549,-4379,-1510,-3249,-4715,-1208,-3699,-5136,-906,-4940,-5946,-604,-6246,-5988,-302,-6420,-4245,0,-5286,-4240,302,-5615,-3920,604,-7476,-3399,906,-8290,-1605,1208,-4659,-743,1510,-3120,-831,1812,-3326,-515,2113,-3931,-288,2415,-4317,-555,2717,-4553,465,3019,-5458,200,3321,-5855,712,3623,-6933,1353,3925,-7372,1480,4227,-7444,1974,4529,-7278,1710,4831,-4291,2408,5133,-4613,3765,5435,-5365,4280,5737,-5333,4517,6038,-5270,1603,6340,-2198,1677,6642,-2092,1614,6944,-2089,1952,7246,-3081,2032,7548,-2000,2200,7850,-1904,1468,8152,-2008,1302,8454,-1416,1529,8756,-1452,1443,9058,-1321,-1084,9360,-912,1764,9662,-2190],[-3443,-9661,4943,-4097,-9365,4997,-4393,-9066,4832,-5206,-8770,5104,-6019,-8474,5115,-6624,-8173,5056,-5229,-7892,3613,-5443,-7581,3170,-5886,-7280,2976,-6822,-6986,2724,-7751,-6691,2624,-8181,-6395,2059,-8154,-6089,1548,-5434,-5797,921,-6266,-5500,332,-8160,-5208,-385,-9011,-4901,-1652,-5024,-4627,-1125,-5008,-4319,-1323,-5550,-4012,-2094,-6237,-3713,-3010,-7364,-3413,-4281,-5057,-3164,-3978,-4129,-2827,-4045,-4241,-2527,-4646,-4299,-2226,-5267,-4568,-1932,-6336,-4432,-1634,-7475,-3265,-1349,-6712,-2473,-1042,-6313,-2569,-728,-7823,-2036,-497,-5852,-1108,-158,-3449,-923,150,-3832,-348,444,-3950,372,732,-3682,416,1038,-3589,495,1343,-3696,991,1630,-3713,1355,1927,-3695,1606,2231,-3716,1874,2527,-3792,1877,2830,-3691,1833,3109,-2765,1704,3413,-3133,1955,3717,-3204,1957,4027,-3285,1240,4306,-3844,2323,4606,-3933,3461,4897,-3661,3865,5204,-3246,4408,5498,-2631,5678,5789,-2864,5667,6124,-2552,1753,6382,-1239,1711,6685,-1110,1739,6992,-1081,1910,7280,-1715,1845,7574,-685,2147,7880,-833,1068,8168,-1178,1369,8467,-1326,1428,8766,-1229,1272,9066,-1047,1434,9662,-1316],[-4788,-9661,2584,-5875,-9360,2600,-6442,-9058,2489,-5800,-8756,2035,-6655,-8454,1706,-7733,-8152,1618,-8462,-7850,994,-8405,-7548,346,-5300,-7246,92,-6506,-6944,-780,-4321,-6642,-590,-4666,-6340,-1053,-5126,-6038,-1517,-5408,-5737,-2076,-5493,-5435,-2634,-4790,-5133,-2735,-5376,-4831,-4381,-5895,-4529,-5446,-5747,-4227,-5996,-4118,-3925,-5277,-3028,-3623,-4258,-2995,-3321,-4985,-2705,-3019,-6401,-2632,-2717,-7237,-2135,-2415,-7660,-1781,-2113,-8044,-1048,-1812,-7672,-41,-1510,-4800,472,-1208,-5502,627,-906,-6244,846,-604,-5927,888,-302,-6482,994,0,-4830,2813,302,-8112,3995,604,-7688,4303,906,-7513,1781,1208,-3144,2668,1510,-3514,4652,1812,-4218,5862,2113,-5332,6688,2415,-4961,2817,2717,-1830,3209,3019,-1617,3393,3321,-1891,3738,3623,-1983,4254,3925,-1833,2542,4227,-3163,3075,4529,-2738,5246,4831,-2227,6459,5133,-1679,6783,5435,-615,3522,5737,-505,3792,6038,-251,4186,6340,216,4685,6642,727,5096,6944,1435,1604,7246,-608,4824,7548,2423,3143,7850,1135,3729,8152,1959,1322,8454,-1228,1299,8756,-1073,1091,9058,-851,622,9360,-787,699,9662,-786],[-5604,-9662,102,-5741,-9364,-288,-6266,-9067,-607,-6862,-8771,-940,-6670,-8476,-1480,-6437,-8172,-1566,-7501,-7878,-2685,-8201,-7584,-3803,-7543,-7279,-4295,-3732,-7014,-2481,-3600,-6693,-2999,-3643,-6390,-3473,-3760,-6090,-4117,-4157,-5804,-5153,-4146,-5502,-5858,-3870,-5201,-6427,-3149,-4906,-6857,-2357,-4607,-6484,-2067,-4312,-7208,-1461,-4025,-7992,-1015,-3717,-8321,-472,-3411,-8494,44,-3110,-6591,521,-2840,-7338,1292,-2538,-8620,1931,-2231,-8845,2565,-1925,-8661,2638,-1622,-6758,3792,-1335,-6988,3050,-1119,-5271,1980,-750,-3331,2203,-445,-3592,2590,-143,-3729,2667,149,-3052,2649,432,-2093,2888,738,-2017,3009,1043,-2247,3448,1345,-2165,3332,1638,-1104,2716,1923,-310,2843,2221,-491,2757,2519,-8,2900,2822,75,3135,3118,100,3329,3417,205,3554,3715,330,3898,4050,202,5563,4300,-951,5961,4600,16,5421,4903,471,4665,5209,797,3216,5491,838,3498,5795,1321,3608,6087,1877,3265,6387,2140,2843,6703,2234,1510,6978,1377,1835,7284,1771,886,7576,1550,1639,7873,2165,994,8177,1884,2706,8466,3294,2154,8776,3219,842,9062,-775,577,9360,-715],[-4536,-9662,-2259,-5123,-9360,-3015,-5124,-9058,-3375,-5058,-8756,-3583,-5447,-8454,-4776,-5692,-8152,-5414,-4572,-7850,-5062,-3112,-7548,-3779,-3032,-7246,-4849,-2817,-6944,-6443,-2231,-6642,-6957,-1867,-6340,-7253,-1290,-6038,-7270,-872,-5737,-6677,-602,-5435,-7750,-41,-5133,-8064,693,-4831,-8245,1084,-4529,-6105,1712,-4227,-6487,2976,-3925,-8139,3455,-3623,-8353,4220,-3321,-8400,2235,-3019,-4657,2688,-2717,-4677,2387,-2415,-3555,2927,-2113,-3808,4234,-1812,-4433,4807,-1510,-4125,5156,-1208,-3321,3954,-906,-2808,4567,-604,-2825,6950,-302,-3414,7923,0,-3025,8037,302,-1924,3767,604,-602,4249,906,-892,5201,1208,-615,7682,1510,145,7798,1812,1778,3143,2113,766,3509,2415,1421,4050,2717,2161,4540,3019,2225,5646,3321,3506,1530,3623,1313,562,3925,787,3466,4227,893,2353,4529,594,2473,4831,824,2360,5133,1176,1918,5435,1538,1788,5737,1739,1376,6038,1802,739,6340,1020,604,6642,1198,89,6944,1116,-345,7246,33,-496,7548,46,-17,7850,-29,-547,8152,42,641,8454,1765,901,8756,-895,589,9058,-758,509,9360,-753,-1397,9662,101],[-2923,-9661,-4132,-3007,-9360,-4894,-3067,-9058,-5832,-1796,-8756,-3387,-1565,-8454,-3992,-1779,-8152,-5489,-1416,-7850,-6644,-895,-7548,-7040,-113,-7246,-5295,660,-6944,-5500,1387,-6642,-5567,1705,-6340,-5679,2248,-6038,-5688,2572,-5737,-5918,2949,-5435,-6111,2508,-5133,-4392,2962,-4831,-4632,3610,-4529,-4438,4152,-4227,-4208,4294,-3925,-3609,6509,-3623,-5265,7424,-3321,-5166,7746,-3019,-5572,7942,-2717,-4822,3431,-2415,-2054,4698,-2113,-2212,5733,-1812,-2045,8195,-1510,-2020,9010,-1208,-1103,3970,-906,-783,4250,-604,-494,3151,-302,-62,3257,0,252,3171,302,981,3576,604,1015,4364,906,1120,4509,1208,1723,4296,1510,2201,1874,1812,1998,2434,2113,2023,2468,2415,2681,2208,2717,3465,4237,3019,5470,2580,3321,4849,569,3623,2108,502,3925,2349,1478,4227,2252,1188,4529,2828,1400,4831,3013,1194,5133,3602,833,5435,4375,457,5737,5197,-243,6038,5460,-798,6340,5401,-252,6642,429,-1299,6944,2536,-2531,7246,3569,-2609,7548,3683,-609,7850,7,-1268,8152,-152,1126,8454,-1345,527,8756,-824,-511,9058,-31,547,9360,-870,-1988,9662,-1049],[-608,-9661,-5232,-296,-9364,-5286,120,-9068,-5717,436,-8770,-5414,933,-8472,-5410,1118,-8173,-4709,1916,-7881,-5783,2666,-7581,-6352,3550,-7284,-6502,4073,-6985,-5904,5004,-6689,-5740,5901,-6394,-6116,6523,-6099,-5736,7040,-5792,-5537,4679,-5514,-3205,5053,-5205,-2987,5994,-4901,-3402,7808,-4616,-3631,8979,-4306,-3147,4958,-4111,-1158,3797,-3718,-621,3968,-3414,-365,4009,-3120,-822,4299,-2822,-789,5062,-2527,-321,5828,-2237,175,6158,-1937,699,6381,-1631,1192,5042,-1338,1374,4442,-1041,1424,6399,-737,2525,7423,-460,4163,7002,-148,4937,4621,150,4127,3057,436,2986,3649,746,3327,4251,1063,4645,3429,1320,4314,1319,1612,2260,1188,1925,2758,1154,2236,2733,830,2553,3596,577,2816,3931,172,3105,1770,-485,3410,1976,-677,3713,2126,-816,4009,2390,-975,4311,2544,-1185,4608,2707,-992,4897,3213,-1252,5198,3303,-1402,5502,3265,-1602,5802,2846,-1772,6089,2116,-2495,6392,2616,-3521,6683,3293,-4169,7006,2898,-1321,7273,-996,-1250,7573,-287,-1281,7880,-288,-1601,8171,-800,-1387,8467,-180,-1708,8765,-339,-1865,9063,-484,-1930,9360,-316],[1942,-9662,-4774,2416,-9360,-5002,2926,-9058,-4866,3762,-8756,-5241,4454,-8454,-5263,3928,-8152,-3770,4618,-7850,-3853,6112,-7548,-4487,6932,-7246,-4178,7576,-6944,-3825,7810,-6642,-2939,4001,-6340,-825,4105,-6038,-400,4535,-5737,-338,5054,-5435,-247,5364,-5133,15,6128,-4831,-93,5054,-4529,544,5607,-4227,1171,8415,-3925,1998,8523,-3623,2622,8575,-3321,3334,3822,-3019,981,3242,-2717,1176,5084,-2415,2647,5885,-2113,3886,3007,-1812,2080,3176,-1510,2377,3098,-1208,2918,3243,-906,3415,2918,-604,3822,1408,-302,3012,1438,0,3544,1137,302,4107,2286,604,6502,1948,906,6892,895,1208,5660,375,1510,3119,121,1812,3637,-190,2113,4267,-601,2415,5183,-1894,2717,6630,-1897,3019,6812,-3031,3321,6380,-1791,3623,2175,-2155,3925,2397,-3688,4227,2547,-4418,4529,3081,-4334,4831,3416,-4861,5133,3538,-4996,5435,3574,-2482,5737,1179,-2897,6038,913,-3197,6340,782,-3392,6642,562,-1344,6944,-521,-1288,7246,-1545,-1420,7548,-695,-1561,7850,-947,-1620,8152,-1443,-1701,8454,-1504,-1669,8756,-1694,-1690,9058,-1746,-1917,9360,-1540,363,9662,-2177],[3805,-9661,-3092,4676,-9360,-3317,5326,-9058,-3035,5717,-8756,-2537,6469,-8454,-2370,7215,-8152,-1833,7744,-7850,-1466,6928,-7548,-739,7091,-7246,-191,8337,-6944,103,8800,-6642,884,9103,-6340,1518,4608,-6038,1565,5133,-5737,2022,6265,-5435,2742,7900,-5133,3872,3635,-4831,1909,3264,-4529,2225,2913,-4227,2506,2892,-3925,2550,2789,-3623,2936,2887,-3321,3477,3879,-3019,4225,4829,-2717,6625,4555,-2415,7305,3249,-2113,6396,1637,-1812,3632,1705,-1510,4028,1579,-1208,4581,1249,-906,5761,802,-604,7672,-327,-302,8039,-819,0,8043,-954,302,4752,-140,604,2516,-549,906,2707,-1238,1208,3015,-1495,1510,3426,-1550,1812,3949,-2217,2113,3881,-2568,2415,4113,-1390,2717,1574,-1351,3019,1741,-2287,3321,1618,-3117,3623,1699,-3933,3925,1915,-3140,4227,-904,-3429,4529,-724,-3506,4831,-298,-3775,5133,-277,-3649,5435,-16,-4167,5737,-248,-4926,6038,-627,-5887,6340,-951,-6146,6642,-1405,-6275,6944,-1828,-2965,7246,-2295,-1485,7548,-1148,-1465,7850,-1694,-1353,8152,-1939,-1140,8454,-2716,-1276,8756,-2948,-1342,9058,-2947,-111,9360,-1498,-2128,9662,-4428],[5302,-9661,-1019,5446,-9360,-633,6223,-9058,-102,6724,-8756,595,6439,-8454,1013,7207,-8152,1933,7792,-7850,2515,8000,-7548,3148,7065,-7246,3392,3960,-6944,2234,3844,-6642,2559,3676,-6340,2878,3653,-6038,3382,3946,-5737,4222,3840,-5435,4770,3694,-5133,5223,2753,-4831,3997,2859,-4529,4919,3828,-4227,7808,3703,-3925,8446,2910,-3623,8772,885,-3321,3855,698,-3019,3314,537,-2717,5056,248,-2415,5703,-338,-2113,6501,-835,-1812,7521,-685,-1510,4867,-887,-1208,5211,-1621,-906,4869,-1736,-604,3685,-2790,-302,4162,-4093,0,5872,-4687,302,6274,-4965,604,6516,-5566,906,5739,-3019,1208,2272,-3334,1510,2477,-2616,1812,2656,-1766,2113,1253,-1667,2415,1337,-2053,2717,1140,-2515,3019,1082,-3349,3321,797,-3762,3623,382,-4012,3925,132,-1354,4227,-2397,-2878,4529,-2262,-3474,4831,-2195,-3785,5133,-2338,-4525,5435,-2264,-4506,5737,-2650,-4355,6038,-2965,-2731,6340,-2379,-3316,6642,-3008,-4770,6944,-4204,-1010,7246,-2107,-1352,7548,-1663,-975,7850,-2249,-998,8152,-2277,-139,8454,-3440,-283,8756,-3827,-592,9058,-4327,-923,9360,-5020,-946,9662,-5080]]};
function makeConeSpirals(model){
 const root=model.root,groups={};
 for(const [n,turn,color] of [[13,1.65,0x00f3ff],[8,-2.45,0xffaa00]]){
  const group=decor(new T.Group());group.name=n+' Spiralzüge';const mat=new T.MeshBasicMaterial({color,toneMapped:false});
  for(const row of CONE_SURFACE[n]){
   const points=[];for(let i=0;i<row.length;i+=3)points.push(V(row[i]*.0001,row[i+1]*.0001,row[i+2]*.0001));
   const curve=new T.CatmullRomCurve3(points,false,'centripetal');
   const line=glow(decor(mesh(new T.TubeGeometry(curve,64,.010,6,false),mat)));group.add(line);
  }
  batchDecor(group);group.visible=false;root.add(group);groups[n]=group;
  group.userData.spiralCount=n;group.userData.direction=turn;
 }
 const setMode=(family,count)=>{
  for(const n of [8,13]){
   const g=groups[n];g.visible=(family===n&&count>0)||family==='both';
   const tube=g.children[0],geo=tube.geometry,total=geo.attributes.position.count;
   // Each merged tube has an identical triangle count; reveal whole rows
   // in sequence, then retain all rows for the chosen review.
   const rows=family==='both'?n:Math.min(n,Math.max(0,Math.ceil(count)));
   geo.setDrawRange(0,rows*total/n);
  }
 };
 return {groups,setMode,dispose(){for(const g of Object.values(groups)){g.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});g.removeFromParent();}}};
}

return {parseLocalGLB,createNaturalModel,loadNaturalModel,makeConeSpirals};
})();

// ammonite-projection.js
const ammonite=(()=>{
const {FIB_TILES,arcPoint}=lessonMath;
const {decor,glow}=visuals;

// The supplied diagram: eight squares, reflected to the orientation of the
// original picture. All arcs remain exact tangent quarter circles in 2D.
const AMMONITE_COLORS=Object.freeze([0xffffff,0xf8fafc,0xe990ee,0x8295ff,0x22d3ee,0xa3e635,0xfbbf24,0xf87171]);
const AMMONITE_DEFAULTS=Object.freeze({scale:.90,rotation:-175,x:-.15,y:.115,boxes:true});
const AMMONITE_TILES=FIB_TILES.slice(0,8).map((tile,i)=>({...tile,color:AMMONITE_COLORS[i]}));
const WIDTH=34,GRID=64,TAU=2*Math.PI;
const normalized=(x,y)=>[(x+.35)/WIDTH,-(y-.25)/WIDTH];
function pathSquare(t){const p=[[t.x,t.y],[t.x,t.y+t.s],[t.x+t.s,t.y+t.s],[t.x+t.s,t.y],[t.x,t.y]],path=[];const n=Math.max(5,t.s*5);for(let e=0;e<4;e++)for(let j=0;j<n;j++){const f=j/n;path.push(normalized(p[e][0]*(1-f)+p[e+1][0]*f,p[e][1]*(1-f)+p[e+1][1]*f));}path.push(normalized(...p[4]));return path;}
const squarePaths=AMMONITE_TILES.map(pathSquare);
const spiralPath=AMMONITE_TILES.flatMap((t,i)=>{const n=Math.max(10,t.s*8);return Array.from({length:n+1},(_,j)=>normalized(...arcPoint(t,j/n))).slice(i?1:0);});

// Orthographic ray/triangle intersections in model space. A uniform grid
// indexes the real GLB triangles once, not a schematic ellipsoid. Subsequent
// adjustments intersect only the local bin. Rays with no hit return NaN.
function shellSurface(root){
 root.updateMatrixWorld(true);const meshes=[];let nv=0,ni=0;
 root.traverse(o=>{if(o.isMesh){meshes.push(o);nv+=o.geometry.attributes.position.count;ni+=o.geometry.index?.count??o.geometry.attributes.position.count;}});
 const xyz=new Float32Array(nv*3),idx=new Uint32Array(ni),v=new T.Vector3(),inv=new T.Matrix4().copy(root.matrixWorld).invert(),matrix=new T.Matrix4();
 let offset=0,cursor=0,minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
 for(const m of meshes){matrix.multiplyMatrices(inv,m.matrixWorld);const p=m.geometry.attributes.position,ix=m.geometry.index;
  for(let j=0;j<p.count;j++){v.fromBufferAttribute(p,j).applyMatrix4(matrix);const k=(offset+j)*3;xyz[k]=v.x;xyz[k+1]=v.y;xyz[k+2]=v.z;minX=Math.min(minX,v.x);maxX=Math.max(maxX,v.x);minY=Math.min(minY,v.y);maxY=Math.max(maxY,v.y);}
  for(let j=0;j<(ix?.count??p.count);j++)idx[cursor++]=(ix?ix.getX(j):j)+offset;offset+=p.count;
 }
 const w=maxX-minX,h=maxY-minY,bins=Array.from({length:GRID*GRID},()=>[]),bx=x=>Math.max(0,Math.min(GRID-1,Math.floor((x-minX)/w*GRID))),by=y=>Math.max(0,Math.min(GRID-1,Math.floor((y-minY)/h*GRID)));
 for(let i=0;i<idx.length;i+=3){const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
  const x0=bx(Math.min(xyz[a],xyz[b],xyz[c])),x1=bx(Math.max(xyz[a],xyz[b],xyz[c])),y0=by(Math.min(xyz[a+1],xyz[b+1],xyz[c+1])),y1=by(Math.max(xyz[a+1],xyz[b+1],xyz[c+1]));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)bins[y*GRID+x].push(i);
 }
 return {w,h,minX,maxX,minY,maxY,depth(x,y){
  if(x<minX||x>maxX||y<minY||y>maxY)return NaN;let z=-Infinity;
  for(const i of bins[by(y)*GRID+bx(x)]){const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3,ax=xyz[a],ay=xyz[a+1],ux=xyz[b]-ax,uy=xyz[b+1]-ay,vx=xyz[c]-ax,vy=xyz[c+1]-ay,det=ux*vy-uy*vx;
   if(det<=1e-12)continue; // only front-facing triangles, like the GLB material
   const dx=x-ax,dy=y-ay,u=(dx*vy-dy*vx)/det,t=(ux*dy-uy*dx)/det;
   if(u>=-1e-6&&t>=-1e-6&&u+t<=1.000001)z=Math.max(z,xyz[a+2]+u*(xyz[b+2]-xyz[a+2])+t*(xyz[c+2]-xyz[a+2]));
  }return Number.isFinite(z)?z:NaN;
 }};
}
function createAmmoniteOverlay(model){
 const surface=shellSurface(model.root),root=decor(new T.Group());root.name='Fibonacci-Quadrate auf der Ammonitenschale';model.root.add(root);
 const settings={...AMMONITE_DEFAULTS},tubeMat=new T.MeshBasicMaterial({color:0x54a8ff,toneMapped:false}),lineMat=new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.94,toneMapped:false,depthWrite:false});
 const spiral=glow(decor(new T.Mesh(new T.BufferGeometry(),tubeMat))),squares=glow(decor(new T.LineSegments(new T.BufferGeometry(),lineMat)));squares.renderOrder=5;root.add(spiral,squares);
 let total=0;
 function rebuild(){
  const a=settings.rotation*Math.PI/180,cos=Math.cos(a),sin=Math.sin(a),s=settings.scale*surface.w;
  const project=p=>{const x=(p[0]*cos-p[1]*sin)*s+settings.x*surface.w,y=(p[0]*sin+p[1]*cos)*s+settings.y*surface.h,z=surface.depth(x,y);return Number.isFinite(z)?[x,y,z+.013]:null;};
  // Never bridge a missing surface or a discontinuity in the fossil.
  const connected=(a,b)=>a&&b&&Math.abs(a[2]-b[2])<.115;
  const pts=spiralPath.map(project),positions=[],indices=[],radius=.009,radial=8;
  // Individual adjacent rings share vertices; the tube is a single draw call.
  const rings=new Map();
  function ring(i){if(rings.has(i))return rings.get(i);const p=pts[i],before=connected(pts[i-1],p)?pts[i-1]:p,after=connected(p,pts[i+1])?pts[i+1]:p,dx=after[0]-before[0],dy=after[1]-before[1],dz=after[2]-before[2],len=Math.hypot(dx,dy,dz)||1,xy=Math.hypot(dx,dy)||1,nx=-dy/xy,ny=dx/xy,bx=-dz*ny/len,by=dz*nx/len,bz=(dx*ny-dy*nx)/len,base=positions.length/3;
   for(let k=0;k<radial;k++){const q=k*TAU/radial,c=Math.cos(q)*radius,r=Math.sin(q)*radius;positions.push(p[0]+nx*c+bx*r,p[1]+ny*c+by*r,p[2]+bz*r);}rings.set(i,base);return base;
  }
  for(let i=1;i<pts.length;i++)if(connected(pts[i-1],pts[i])){const a=ring(i-1),b=ring(i);for(let k=0;k<radial;k++){const q=(k+1)%radial;indices.push(a+k,a+q,b+k,a+q,b+q,b+k);}}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeBoundingSphere();spiral.geometry.dispose();spiral.geometry=geo;total=indices.length;
  const lines=[],colors=[],color=new T.Color();
  for(let i=0;i<squarePaths.length;i++){const points=squarePaths[i].map(project);color.setHex(AMMONITE_COLORS[i]);for(let j=1;j<points.length;j++)if(connected(points[j-1],points[j])){lines.push(...points[j-1],...points[j]);colors.push(color.r,color.g,color.b,color.r,color.g,color.b);}}
  const wire=new T.BufferGeometry();wire.setAttribute('position',new T.Float32BufferAttribute(lines,3));wire.setAttribute('color',new T.Float32BufferAttribute(colors,3));wire.computeBoundingSphere();squares.geometry.dispose();squares.geometry=wire;
 }
 let fraction=1;
 function reveal(f){fraction=Math.max(0,Math.min(1,f));spiral.geometry.setDrawRange(0,Math.floor(total*fraction/(radialIndices()))*radialIndices());squares.visible=settings.boxes&&fraction>=.98;}
 function radialIndices(){return 8*6;}
 function set(next){const changed=['scale','rotation','x','y'].some(k=>next[k]!==undefined&&next[k]!==settings[k]);Object.assign(settings,next);if(changed)rebuild();reveal(fraction);}
 rebuild();reveal(1);
 return {root,surface,settings,spiral,squares,set,reveal,dispose(){root.removeFromParent();spiral.geometry.dispose();squares.geometry.dispose();tubeMat.dispose();lineMat.dispose();}};
}

return {AMMONITE_COLORS,AMMONITE_DEFAULTS,AMMONITE_TILES,shellSurface,createAmmoniteOverlay};
})();

// figurative-projection.js
const figProjection=(()=>{
const {V,decor,glow,mesh,label}=visuals;
const {FIB_TILES,FIB_DURATION,arcPoint,fibonacciFrame,fallFrame,ODD_SUM,ODD_TERMS,NUMBER_COLORS}=lessonMath;
const {naturalFrame,NATURAL_ASSETS}=natural;
const {loadNaturalModel,makeConeSpirals}=glb;
const {AMMONITE_DEFAULTS,createAmmoniteOverlay}=ammonite;
const colorMat=(n,opacity=.68)=>new T.MeshBasicMaterial({color:n,transparent:true,opacity,depthWrite:false,toneMapped:false,side:T.DoubleSide});
// Modellstrecke im Projektor: proportional zu s(t), bewusst räumlich
// verkleinert. Die Zeit wird synchron zur Glastafel stark gedehnt.
const FALL_TOP=1.23,FALL_HEIGHT=2.46,FALL_SCALE=FALL_HEIGHT/ODD_SUM;
const FALL_X=-.57,BALL_X=-.94;
const fallY=u=>FALL_TOP-u*FALL_SCALE;
const fmt=(n,d)=>n.toFixed(d).replace('.',',');
function fallLine(points,color,opacity=.85){
 return glow(decor(new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false,toneMapped:false}))));
}
function dispose(root){const gs=new Set(),ms=new Set(),ts=new Set();root.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material]){ms.add(m);if(m.map)ts.add(m.map);}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose());root.removeFromParent();}
function wireSquare(size,color){return glow(decor(new T.LineLoop(new T.BufferGeometry().setFromPoints([V(0,0,.012),V(size,0,.012),V(size,size,.012),V(0,size,.012)]),new T.LineBasicMaterial({color,transparent:true,opacity:.95,toneMapped:false,depthWrite:false}))));}
// Die Figur hängt im Lichtkegel; die rein dekorativen 3D-Flächen sind
// weder greifbare Rätselobjekte noch Kollisionskörper.
class FigurativeProjection {
 constructor(projector,kind){
  this.projector=projector;this.kind=kind;this.root=decor(new T.Group());this.root.name='Figurative Mathematik · '+kind;
  this.root.position.set(0,projector.projectionY,0);this.root.scale.setScalar(Math.min(1.72,projector.fitHeight/2.65));this.root.rotation.y=Math.PI;this.root.visible=false;projector.root.add(this.root);
  this.stage=decor(new T.Group());this.root.add(this.stage);
  this.fib=decor(new T.Group());this.odd=decor(new T.Group());this.nature=decor(new T.Group());this.stage.add(this.fib,this.odd,this.nature);
  this.fib.visible=this.odd.visible=this.nature.visible=false;
  if(kind==='fibonacci'){this.buildFib();this.buildNature();}else this.buildOdd();
 }
 buildFib(){
  this.squares=FIB_TILES.map(t=>{
   const root=decor(new T.Group());root.position.set(t.x,t.y,0);this.fib.add(root);
   const fill=glow(decor(mesh(new T.PlaneGeometry(t.s,t.s),colorMat(t.color,.48),t.s/2,t.s/2,0)));
   const edge=wireSquare(t.s,0xc7eef5);root.add(fill,edge);
   const txt=label(root,t.s*.62,t.s*.26,t.s/2,t.s*.53,.16,[String(t.s)],{dark:false});txt.mesh.material.depthWrite=false;
   // Exakter Viertelkreis: jede Bogenprobe aus dem berechneten Kreismittelpunkt.
   const pts=Array.from({length:81},(_,i)=>{const [x,y]=arcPoint(t,i/80);return V(x-t.x,y-t.y,.035);});
   const arc=glow(decor(new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0xfff8c7,transparent:true,opacity:1,depthWrite:false,toneMapped:false}))));root.add(arc);
   return {root,fill,arc,txt,t};
  });
 }
 buildOdd(){
  const group=this.odd;group.name='Freier Fall · vertikale Fallstrecken';
  // Lichtachse für den Fallkörper und griffige Start-/Endmarken der
  // Strecken. Rein optisch, kein Hindernis und keine neue Interaktion.
  const rail=fallLine([V(BALL_X,FALL_TOP,0),V(BALL_X,fallY(ODD_SUM),0)],0x65b8d2,.33);
  group.add(rail);
  const track=fallLine([V(FALL_X,FALL_TOP,0),V(FALL_X,fallY(ODD_SUM),0)],0x73c8dd,.22);
  group.add(track);
  const start=fallLine([V(FALL_X-.12,FALL_TOP,.025),V(FALL_X+.12,FALL_TOP,.025)],0xe1faff);
  group.add(start);
  // Kugel und zarter Leuchtring. Die Kugel befindet sich exakt auf
  // derselben Höhe wie die Spitze der bisher hinzugefügten Strecke.
  const ball=this.fallBall=decor(new T.Group());ball.name='Fallkörper';ball.position.set(BALL_X,FALL_TOP,0);
  const shell=decor(mesh(new T.SphereGeometry(.075,24,16),new T.MeshPhysicalMaterial({color:0xb4dfeb,metalness:.68,roughness:.20,envMap:this.projector.env,envMapIntensity:1.1,emissive:0x0b4254,emissiveIntensity:.8})));
  const halo=glow(decor(mesh(new T.SphereGeometry(.092,18,12),colorMat(0x72dfff,.18))));
  ball.add(shell,halo);group.add(ball);
  // Jeder farbige Abschnitt ist eine Strecke mit der Länge 2n−1.
  // Die Endmarken und Führungsstriche sind fest in absoluten
  // Koordinaten. Die Beschriftungen stehen mit Mindestabstand, damit
  // auch die sehr kurzen ersten Fallstrecken lesbar bleiben.
  let previousLabel=FALL_TOP+.30;
  this.fallSegments=ODD_TERMS.map((term,i)=>{
   const from=i*i,to=(i+1)**2,mid=(from+to)/2,color=NUMBER_COLORS[i];
   const bar=glow(decor(mesh(new T.CylinderGeometry(.047,.047,1,16),colorMat(color,.93))));
   bar.position.set(FALL_X,fallY(from),0);bar.visible=false;group.add(bar);
   const tick=fallLine([V(FALL_X-.13,fallY(to),.02),V(FALL_X+.13,fallY(to),.02)],color);tick.visible=false;group.add(tick);
   const y=Math.min(fallY(mid),previousLabel-.20);previousLabel=y;
   const leader=fallLine([V(FALL_X+.052,fallY(mid),.045),V(-.31,fallY(mid),.045),V(-.095,y,.045)],color,.66);
   leader.visible=false;group.add(leader);
   const tag=label(group,.28,.18,.065,y,.055,['+'+term],{dark:false});
   tag.mesh.material.color.setHex(color);tag.mesh.visible=false;
   return {bar,tick,leader,tag,from,to,term};
  });
  // Zwei kompakte Projektionsfelder statt einer zusätzlichen Tafel.
  this.fallStatic=label(group,1.33,.65,.92,.94,.06,['Δt = 0,10 s','s = ½ · g · t²','1 Einheit = 4,905 cm'],{dark:true});
  this.fallReadout=label(group,1.33,.67,.92,.18,.06,['t = 0,00 s','s = 0,00 m','Vollständig: 0² = 0'],{dark:true});
  this.fallScaleLabel=label(group,1.33,.35,.92,-.55,.06,['ZEITLUPE','Fallstrecke verkleinert'],{dark:false});
  this.fallResult=label(group,1.33,.36,.92,-1.04,.06,['1 + 3 + … + 17','9² = 81'],{dark:true});
  this.fallResult.mesh.visible=false;
  this.fallReadoutKey='';
 }
 updateFall(time){
  const f=fallFrame(time);this.lastFallFrame=f;this.odd.visible=true;
  this.fallBall.position.y=fallY(f.units);
  f.intervals.forEach((data,i)=>{
   const s=this.fallSegments[i],length=data.filled*FALL_SCALE;
   s.bar.visible=length>1e-6;s.bar.scale.y=Math.max(1e-6,length);
   s.bar.position.y=fallY(data.from)-length/2;
   s.tick.visible=data.complete;s.tag.mesh.visible=data.filled>0;
   s.leader.visible=data.filled>=data.term*.5;
  });
  const complete=f.intervals.filter(i=>i.complete).length;
  const lines=['t = '+fmt(f.seconds,2)+' s','s = '+fmt(f.distance,2)+' m','Vollständig: '+complete+'² = '+complete**2];
  const key=lines.join('|');if(key!==this.fallReadoutKey){this.fallReadoutKey=key;this.fallReadout.set(lines);}
  this.fallResult.mesh.visible=f.finished;
 }
 buildNature(){
  const status=typeof Image==='undefined'?'error':'loading';
  this.models={cone:{status,model:null},ammonite:{status,model:null}};
  this.ammoniteSettings={...AMMONITE_DEFAULTS};
  this.controller=new AbortController();
  if(typeof Image==='undefined')return; // headless tests construct models from local bytes
  for(const kind of ['cone','ammonite']){
   const entry=this.models[kind];
   loadNaturalModel(NATURAL_ASSETS[kind],{signal:this.controller.signal,color:kind==='cone'?0x73e5ff:0xffd49a}).then(model=>{
    if(this.disposed){model.dispose();return;}
    entry.model=model;if(kind==='cone')entry.spirals=makeConeSpirals(model);else {entry.overlay=createAmmoniteOverlay(model);entry.overlay.set(this.ammoniteSettings);}entry.status='ready';model.root.visible=false;this.nature.add(model.root);
   }).catch(err=>{if(!this.disposed){entry.status='error';console.warn('Hologramm '+kind+':',err.message);}});
  }
 }
 setAmmonite(next){Object.assign(this.ammoniteSettings,next);this.models.ammonite.overlay?.set(this.ammoniteSettings);}
 updateNature(frame){
  this.nature.visible=true;
  for(const [kind,entry] of Object.entries(this.models)){
   const model=entry.model;if(!model)continue;
   model.root.visible=kind===frame.kind;if(!model.root.visible)continue;
   model.update(frame.time);
   // Zapfen aus mehreren Blickrichtungen; die Ammonit-Schale in gut
   // erkennbarer Seitenansicht mit langsamem leichtem Drehen.
   if(kind==='cone'){model.root.rotation.set(.50+.63*Math.sin(frame.time*.23),frame.time*.21,0);entry.spirals?.setMode(frame.family,frame.count);}
   else {model.root.rotation.set(.06*Math.sin(frame.time*.4),.20*Math.sin(frame.time*.58),0);entry.overlay?.reveal(frame.review?1:Math.max(0,Math.min(1,(frame.time-23.5)/3.8)));}
  }
 }
 update(time,visible=true,review=null){
  this.root.visible=visible;
  if(!visible)return;
  if(this.kind==='fibonacci'){
   const isCone=time>=FIB_DURATION;this.fib.visible=!isCone;this.nature.visible=isCone;
   if(!isCone){
    const f=fibonacciFrame(time),b=f.bounds,w=b.maxX-b.minX,h=b.maxY-b.minY,scale=Math.min(2.95/w,2.12/h);
    this.fib.scale.setScalar(scale);this.fib.position.set(-(b.minX+b.maxX)*scale/2,-(b.minY+b.maxY)*scale/2,0);
    for(const item of this.squares){const i=item.t.i;item.root.visible=i<=f.idx;item.fill.material.opacity=i===f.idx?.48*Math.max(.035,f.fill):.48;item.arc.geometry.setDrawRange(0,i<f.idx?81:i===f.idx?Math.max(0,Math.floor(f.arc*80)+1):0);item.txt.mesh.visible=item.t.s*scale>.16;}
   }else{
    this.updateNature(review||naturalFrame(time-FIB_DURATION));
   }
  }else{
   this.updateFall(time);
  }
 }
 dispose(){this.disposed=true;this.controller?.abort();if(this.models)for(const entry of Object.values(this.models)){entry.spirals?.dispose();entry.overlay?.dispose();entry.model?.dispose();}dispose(this.root);}
}

return {FigurativeProjection};
})();

// figurative-board.js
const figBoard=(()=>{
const {FIBONACCI,FIB_TILES,FIB_DURATION,SPIRAL_TOTAL,FIBONACCI_ANSWERS,ODD_TERMS,ODD_SUM,ODD_DURATION,LESSONS,arcPoint,fibonacciFrame,oddFrame}=lessonMath;
const {FigurativeProjection}=figProjection;
const {REFERENCE_RECT,naturalFrame,makePhotoPlane}=natural;
const {AMMONITE_DEFAULTS}=ammonite;
const W=2048,H=1024;
const CYAN='#b6f5ff',WHITE='#e7fbff',MUTED='#b2d4dd',GOLD='#ffd994',GREEN='#a5ffc7',RED='#ffad9f';
const css=n=>'#'+n.toString(16).padStart(6,'0');
const text=(c,s,x,y,size=36,color=WHITE,align='left',bold=false)=>{c.font=(bold?'700 ':'500 ')+size+'px system-ui,sans-serif';c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);};
const line=(c,a,b,color=CYAN,width=3)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();};
function box(c,x,y,w,h,color,fill=null,width=3){if(fill){c.fillStyle=fill;c.fillRect(x,y,w,h);}c.strokeStyle=color;c.lineWidth=width;c.strokeRect(x,y,w,h);}
function circle(c,x,y,r,color){c.beginPath();c.fillStyle=color;c.arc(x,y,r,0,Math.PI*2);c.fill();}
function trace(c,pts,color,width=5){if(pts.length<2)return;c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();}
function chip(c,x,y,w,h,s,active=false){box(c,x,y,w,h,active?'#ffd994':'#629eae',active?'rgba(255,217,148,.12)':'rgba(55,113,132,.13)',3);text(c,s,x+w/2,y+h/2,32,active?GOLD:WHITE,'center',true);}
const inputRect=(kind,i)=>kind==='fibonacci'?{x:104+i*460,y:400,w:420,h:132}:{x:665,y:400,w:718,h:145};
function drawFib(c,time){
 const f=fibonacciFrame(time),b=f.bounds,region={x:70,y:208,w:1260,h:718},s=Math.min(region.w/(b.maxX-b.minX),region.h/(b.maxY-b.minY))*.94;
 const X=x=>region.x+region.w/2+(x-(b.minX+b.maxX)/2)*s,Y=y=>region.y+region.h/2-(y-(b.minY+b.maxY)/2)*s;
 c.save();c.beginPath();c.rect(region.x,region.y,region.w,region.h);c.clip();
 for(const t of FIB_TILES.slice(0,f.idx+1)){
  const x=X(t.x),y=Y(t.y+t.s),w=t.s*s,current=t.i===f.idx,color=css(t.color);
  c.globalAlpha=current?Math.max(.035,f.fill)*.66:.57;c.fillStyle=color;c.fillRect(x,y,w,w);c.globalAlpha=1;
  box(c,x,y,w,w,color,null,Math.max(1,Math.min(4,w*.024)));if(w>42)text(c,String(t.s),x+w/2,y+w/2,Math.min(52,w*.36),WHITE,'center',true);
  if(current&&f.fill>.35&&w>140){const h=Y(t.y);line(c,[x,h-3],[x+w,h-3],GOLD,5);text(c,'Seite '+t.s,x+w/2,h-28,Math.min(35,w*.15),GOLD,'center',true);}
 }
 for(const t of FIB_TILES.slice(0,f.idx+1)){
  const p=t.i<f.idx?1:f.arc;if(p<=0)continue;
  const pts=Array.from({length:Math.max(2,Math.ceil(p*84))},(_,i,a)=>{const [x,y]=arcPoint(t,(i/(Math.max(2,Math.ceil(p*84))-1))*p);return [X(x),Y(y)];});trace(c,pts,'#fff2be',7);
  if(t.i===f.idx&&f.arc>.05&&f.arc<1){const [x,y]=arcPoint(t,f.arc);circle(c,X(x),Y(y),8,'#fff2be');}
 }
 c.restore();line(c,[1350,220],[1350,920],'#47727f',2);
 const t=FIB_TILES[f.idx],prev=f.idx>1?FIBONACCI[f.idx-1]+' + '+FIBONACCI[f.idx-2]+' = '+t.s:'Start mit zwei Einsen';
 text(c,'SCHRITT '+t.n+' / 11',1400,245,30,CYAN,'left',true);text(c,'Quadrat '+t.s+' × '+t.s,1400,317,44,GOLD,'left',true);text(c,prev,1400,380,36,WHITE);
 text(c,'1  Quadrat anfügen',1400,475,35,f.fill<1?GOLD:MUTED);
 text(c,'2  Viertelkreis ziehen',1400,540,35,f.arc<1?GOLD:MUTED);
 text(c,'Radius = Seitenlänge',1400,624,31,WHITE);
 text(c,'90° pro Bogen',1400,678,31,WHITE);
 text(c,'Fibonacci-Spirale',1400,781,35,CYAN,'left',true);text(c,'aus Viertelkreisen',1400,833,31,MUTED);
 text(c,'Annäherung an die goldene Spirale',1400,885,24,MUTED);
}
const AMMONITE_ROWS=[['scale','Grösse',.05,.4,1.8],['rotation','Drehung',5,-180,180],['x','Versatz X',.025,-.5,.5],['y','Versatz Y',.025,-.5,.5]];
function drawNatural(c,f,photo,settings){
 const r=REFERENCE_RECT,x=1240,both=f.family==='both',schema=f.display==='schema';
 const n=f.family,asset=f.kind==='ammonite'?'fibonacci':schema?'schema':both?'8':n&&f.count>0?String(n):'photo';
 const ready=photo.entries[asset]?.status==='ready'||photo.status==='ready';
 if(!ready)text(c,photo.status==='error'?'Bild fehlt – Update-Dateien prüfen':'Bild wird geladen …',r.x+r.w/2,r.y+r.h/2,32,MUTED,'center');
 if(both){
  text(c,'8 · im Uhrzeigersinn',536,815,38,CYAN,'center',true);
  text(c,'13 · gegen den Uhrzeigersinn',1526,815,38,GOLD,'center',true);
  return;
 }
 if(f.kind==='ammonite'){
  text(c,'AMMONIT · Fibonacci-Spirale',x,234,36,GOLD,'left',true);
  text(c,'Discoscaphites conradi',x,282,29,WHITE);
  text(c,'Näherung an die natürliche Windung.',x,321,27,MUTED);
  AMMONITE_ROWS.forEach(([key,title],i)=>{
   const y=365+i*92,v=settings[key];
   text(c,title,x,y+38,31,WHITE);
   chip(c,1510,y,97,74,'−');chip(c,1890,y,97,74,'+');
   text(c,key==='rotation'?v+'°':v.toFixed(2).replace('.',','),1748,y+37,35,CYAN,'center',true);
  });
  chip(c,1240,749,360,76,settings.boxes?'Quadrate: an':'Quadrate: aus',settings.boxes);
  chip(c,1620,749,367,76,'Zurücksetzen');
  text(c,'Quadrate und Bögen: auf die Schale projiziert.',600,864,27,WHITE,'center');

 }else{
  const is8=n===8,col=is8?'#53fbff':'#ffd067',dir=is8?'↻':'↺';
  text(c,schema?'SCHUPPENSCHEMA':'FICHTENZAPFEN',x,263,42,CYAN,'left',true);
  text(c,dir+'  '+n+' Reihen',x,380,84,col,'left',true);
  text(c,is8?'Im Uhrzeigersinn':'Gegen den Uhrzeigersinn',x,475,35,WHITE);
  text(c,'8 und 13 sind benachbarte',x,565,33,GOLD);
  text(c,'Fibonacci-Zahlen.',x,608,33,GOLD);
  text(c,'Die Spuren folgen den Schuppen.',x,704,31,MUTED);
  text(c,'Keine idealisierten exakten Spiralen.',x,750,29,MUTED);
  text(c,'3D: 8 = Gold · 13 = Cyan',x,811,29,WHITE);
 }
}
function drawOdd(c,time){
 const f=oddFrame(time),u=63,ox=88,oy=330,unit=(cell,alpha=1)=>{
  const x=ox+cell.x*u,y=oy+cell.y*u,col=css(cell.color);
  c.globalAlpha=alpha;c.fillStyle=col;c.fillRect(x+2,y+2,u-4,u-4);c.strokeStyle='#def5ff';c.lineWidth=1.4;c.strokeRect(x+2,y+2,u-4,u-4);c.globalAlpha=1;
 };
 text(c,'Wachsende Quadratzahl',ox,252,35,CYAN,'left',true);
 text(c,'Neue ungerade Zahl',ox+11*u,252,35,GOLD,'left',true);
 for(const a of f.completed)unit(a,.84);
 for(const a of f.active)unit(a,.88);
 const k=f.k,term=2*k-1,done=f.phase>=.91;
 // Die Umrandung markiert nach dem Einfügen das vollständige Quadrat.
 if(done)box(c,ox,oy,k*u,k*u,'#fcf4c5',null,5);
 const words={rectangle:'Rechteck + ein Quadrat',angle:'Dieselben Quadrate zum Winkel umlegen',join:'Winkel an das alte Quadrat schieben',square:'Ein neues vollständiges Quadrat'};
 text(c,words[f.stage],88,186,42,GOLD,'left',true);
 const x=1425;
 text(c,'n = '+k,x,260,40,CYAN,'left',true);
 text(c,'2 · '+(k-1)+' + 1 = '+term,x,348,39,WHITE);
 text(c,'('+ (k-1) +')² + '+term,x,438,39,WHITE);
 if(done){text(c,k+'² = '+k*k,x,520,54,GOLD,'left',true);}
 else{text(c,'→ neues Quadrat',x,520,35,MUTED);}
 text(c,'Die Anzahl der kleinen',x,650,29,MUTED);text(c,'Quadrate bleibt gleich.',x,698,29,MUTED);
 text(c,'1 + 3 + 5 + … + (2n − 1) = n²',x,815,31,CYAN,'left',true);
}
// Eine eigene Eingabeschicht nur für die neuen Glastafel-Aufgaben. Keine
// Änderung an den Eingaben, Bewegungen, Raycasts oder Rätselhandlern der Engine.
class FigurativeBoardLesson{
 constructor(ctx,board,projector,kind){
  this.ctx=ctx;this.board=board;this.projector=projector;this.kind=kind;this.spec=LESSONS[kind];this.values=this.spec.answers.map(()=> '');this.focus=-1;this.time=0;this.started=false;this.complete=false;this.message='';this.group=[];
  this.projection=new FigurativeProjection(projector,kind);
  this.review=null;this.natureClock=0;this.waited={cone:0,ammonite:0};this.photo=kind==='fibonacci'?makePhotoPlane(board,()=>{board.dirty=true;this.refreshControls();}):null;
  this.addControls();
  this.key=e=>{
   if(this.focus<0||this.board.mode!=='lesson'||this.started||this.ctx.engine.dialogOpen||this.ctx.engine.state!=='playing')return;
   if(e.ctrlKey||e.altKey||e.metaKey)return;
   if(!/^\d$/.test(e.key)&&!['Backspace','Enter','Delete'].includes(e.key))return;
   if(!this.ctx.engine.locked||!this.ctx.engine.withinReach(this.fields[this.focus])){this.focus=-1;this.board.dirty=true;return;}
   e.preventDefault();
   if(/^\d$/.test(e.key))this.setValue(this.focus,(this.values[this.focus]+e.key).slice(0,4));
   else if(e.key==='Backspace')this.setValue(this.focus,this.values[this.focus].slice(0,-1));
   else if(e.key==='Delete')this.setValue(this.focus,'');
   else if(this.focus<this.values.length-1){this.focus++;this.board.dirty=true;}
   else this.submit();
  };
  globalThis.document?.addEventListener?.('keydown',this.key);
 }
 addControls(){
  const b=this.board;this.fields=this.values.map((_,i)=>{const r=inputRect(this.kind,i),hit=b.control(r.x,r.y,r.w,r.h,'Zahl eingeben',()=>{if(this.started)return;this.focus=i;this.board.dirty=true;});this.group.push(hit);return hit;});
  this.submitHit=b.control(745,656,558,105,'Eingabe bestätigen',()=>this.submit());this.group.push(this.submitHit);
  this.replayHit=b.control(1515,92,480,83,'Animation erneut starten',()=>this.replay());this.group.push(this.replayHit);
  this.reviewHits=this.kind==='fibonacci'?[
   [56,8,'8 Reihen'],[454,13,'13 Reihen'],[852,'both','Beide'],[1250,'schema','Schema'],[1648,0,'Ammonit']
  ].map(([x,family,name])=>{const hit=b.control(x,890,344,80,name+' ansehen',()=>{
    if(!this.complete)return;const n=family==='schema'?13:family;
    this.review={kind:n?'cone':'ammonite',family:n,count:n==='both'?13:n,display:family==='schema'?'schema':null,review:true,time:this.time-FIB_DURATION};
    this.board.dirty=true;this.refreshControls();
   });this.group.push(hit);return {hit,x,family,name};}):[];
  this.ammoniteHits=[];
  if(this.kind==='fibonacci'){
   const add=(x,y,w,h,hint,fn)=>{const hit=b.control(x,y,w,h,hint,()=>{if(!hit.visible)return;fn();this.board.dirty=true;});this.ammoniteHits.push(hit);this.group.push(hit);};
   AMMONITE_ROWS.forEach(([key,title,step,min,max],i)=>[-1,1].forEach(dir=>add(dir<0?1510:1890,365+i*92,97,74,title+(dir<0?' kleiner':' grösser'),()=>{
    const old=this.projection.ammoniteSettings[key];let v=Math.round((old+dir*step)*1000)/1000;
    if(key==='rotation'){if(v>180)v-=360;if(v< -180)v+=360;}else v=Math.max(min,Math.min(max,v));
    this.projection.setAmmonite({[key]:v});
   })));
   add(1240,749,360,76,'Fibonacci-Quadrate ein / aus',()=>this.projection.setAmmonite({boxes:!this.projection.ammoniteSettings.boxes}));
   add(1620,749,367,76,'Originalausrichtung wiederherstellen',()=>this.projection.setAmmonite(AMMONITE_DEFAULTS));
  }
  this.refreshControls();
 }
 currentNature(){return this.review||naturalFrame(this.time-FIB_DURATION);}
 refreshControls(){const active=this.board.mode==='lesson';this.fields.forEach(o=>o.visible=active&&!this.started);this.submitHit.visible=active&&!this.started;this.replayHit.visible=active&&this.started;this.reviewHits?.forEach(r=>r.hit.visible=active&&this.complete&&this.time>=FIB_DURATION);this.ammoniteHits?.forEach(hit=>hit.visible=active&&this.started&&this.time>=FIB_DURATION&&this.currentNature().kind==='ammonite');this.photo?.show(active&&this.started&&this.time>=FIB_DURATION,this.currentNature());}
 setValue(i,value){if(this.started||i<0||i>=this.values.length||!/^\d{0,4}$/.test(String(value)))return false;this.values[i]=String(value);this.message='';this.board.dirty=true;return true;}
 submit(){
  if(this.started)return false;
  if(!this.values.every(v=>v.length>0)){this.message='Fülle zuerst alle Felder aus.';this.board.dirty=true;return false;}
  if(!this.values.every((v,i)=>Number(v)===this.spec.answers[i])){this.message='Noch nicht richtig. Überprüfe deine Rechnung.';this.ctx.engine.audio.play('error');this.board.dirty=true;return false;}
  this.focus=-1;this.started=true;this.time=0;this.message='Richtig! Die Visualisierung startet.';this.ctx.engine.audio.play('confirm');this.ctx.feedback?.(this.message);this.refreshControls();this.board.dirty=true;return true;
 }
 replay(){if(!this.started)return;this.time=0;this.review=null;this.natureClock=0;this.refreshControls();this.board.dirty=true;}
 update(dt){
  this.refreshControls();
  if(this.focus>=0&&(!this.fields[this.focus].visible||!this.ctx.engine.withinReach(this.fields[this.focus])||this.ctx.engine.dialogOpen)){this.focus=-1;this.board.dirty=true;}
  if(!this.started)return;
  const prev=this.time;let next=Math.min(this.spec.duration,this.time+Math.max(0,dt));
  if(this.kind==='fibonacci'){
   // Bei langsamer Verbindung nicht einfach die Modellphase überspringen.
   // Nach begrenzter Wartezeit weiterlernen; ein fehlendes Asset sperrt den Code nicht.
   for(const [kind,start,waiting] of [
    ['cone',FIB_DURATION,this.photo.status==='loading'||this.projection.models.cone.status==='loading'],
    ['ammonite',FIB_DURATION+23,this.projection.models.ammonite.status==='loading']
   ])if(waiting&&prev<=start&&next>start&&this.waited[kind]<12){
    this.waited[kind]+=Math.max(0,dt);next=start;break;
   }
  }
  this.time=next;
  if(this.kind==='fibonacci'&&this.time>=FIB_DURATION){this.natureClock+=Math.max(0,dt);if(this.review)this.review.time=this.natureClock;}
  if(this.time!==prev)this.board.dirty=true;
  const projectionVisible=!this.projector.body;
  if(this.time!==prev||this.projection.root.visible!==projectionVisible||this.lastProjectionTime!==this.time||this.kind==='fibonacci'&&this.time>=FIB_DURATION){
   this.projection.update(this.time,projectionVisible,this.review);this.lastProjectionTime=this.time;
  }
  if(this.kind==='fibonacci'){
   if(this.time<FIB_DURATION)this.projector.setLessonInfo('FIBONACCI-SPIRALE','Quadrat und Viertelkreis · n = '+(fibonacciFrame(this.time).idx+1));
   else {const frame=this.currentNature(),status=this.projection.models[frame.kind].status;this.projector.setLessonInfo(frame.kind==='cone'?'FICHTENZAPFEN':'AMMONIT',status==='ready'?(frame.kind==='cone'?(frame.family==='both'?'8 Gold · 13 Cyan':frame.family===8?'8 Spiralzüge · Gold':'13 Spiralzüge · Cyan'):'Fibonacci-Quadrate und Spirale · Original-GLB'):status==='error'?'GLB-Datei fehlt oder konnte nicht gelesen werden':'3D-Modell wird geladen …');}
  }else this.projector.setLessonInfo('FREIER FALL AUS DER RUHE','g = 9,81 m/s² · ohne Luftwiderstand');
  if(this.time>=this.spec.duration&&!this.complete){this.complete=true;this.refreshControls();this.board.dirty=true;this.ctx.done(this.spec.id);}
 }
 render(c){
  c.clearRect(0,0,W,H);
  text(c,this.kind==='fibonacci'?'FIBONACCI · ZAHLEN WERDEN GEOMETRIE':'UNGERADE ZAHLEN · WACHSENDE QUADRATE',52,50,40,CYAN,'left',true);
  if(this.started){
   chip(c,1515,92,480,83,'↻ Animation wiederholen');
   if(this.kind==='fibonacci'){
    if(this.time<FIB_DURATION){text(c,'1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89',52,138,33,WHITE);drawFib(c,this.time);}
    else{text(c,'Spiralstrukturen in der Natur',52,138,38,WHITE);drawNatural(c,this.currentNature(),this.photo,this.projection.ammoniteSettings);if(this.complete)this.reviewHits.forEach(r=>chip(c,r.x,890,344,80,r.name,(this.currentNature().display||this.currentNature().family)===r.family));}
   }else{text(c,'1 + 3 + 5 + 7 + 9 + 11 + 13 + 15 + 17 = 81',52,138,34,WHITE);drawOdd(c,this.time);}
   return;
  }
  text(c,this.kind==='fibonacci'?'Setze die Zahlenfolge fort. Welche vier Zahlen fehlen?':'Addiere die ersten neun ungeraden Zahlen.',52,126,39,WHITE);
  text(c,this.kind==='fibonacci'?'1   ·   1   ·   2   ·   3   ·   5   ·   8   ·   13   ·   ?   ·   ?   ·   ?   ·   ?':'1 + 3 + 5 + 7 + 9 + 11 + 13 + 15 + 17 = ?',W/2,258,67,GOLD,'center',true);
  this.values.forEach((v,i)=>{
   const r=inputRect(this.kind,i),on=this.focus===i;
   text(c,this.kind==='fibonacci'?'F'+(8+i):'SUMME',r.x+r.w/2,r.y-31,31,MUTED,'center',true);
   box(c,r.x,r.y,r.w,r.h,on?GOLD:'#67acbd',on?'rgba(240,195,102,.15)':'rgba(66,154,173,.10)',on?6:3);
   text(c,v+(on?'▏':''),r.x+r.w/2,r.y+r.h/2,68,WHITE,'center',true);
  });
  text(c,'Klicke ein Feld an und tippe die Zahl. Enter springt weiter.',W/2,600,32,MUTED,'center');
  chip(c,745,656,558,105,'Eingabe bestätigen',true);
  text(c,this.message||'Die Animation wird nach der richtigen Eingabe freigeschaltet.',W/2,864,36,this.message?RED:CYAN,'center');
 }
 dispose(){globalThis.document?.removeEventListener?.('keydown',this.key);this.photo?.dispose();this.projection.dispose();}
}

return {FigurativeBoardLesson};
})();

// geometry-holograms.js
const geometry=(()=>{
const {V,SelectiveHologramBloom}=visuals;
const {HolographicGlassBoard}=glassBoard;
const {HologramProjector}=projector;
const {FigurativeBoardLesson}=figBoard;
// Fester Lernbereich in sämtlichen 33 Räumen (28 × 28 m).
// Die Projektionen flankieren die Beamerleinwand (+Z) und blicken zur Raummitte.
// Die Tür und Bauplatten bleiben auf −Z. Nur die Position/Ausrichtung der Werkzeuge ändert sich.
const MEDIA_X=5.15,MEDIA_Z=9.0,INWARD=Math.atan2(MEDIA_X,MEDIA_Z);
const GEOMETRY_LAYOUT=Object.freeze({
 board:Object.freeze([-MEDIA_X,2.12,MEDIA_Z]),projector:Object.freeze([MEDIA_X,0,MEDIA_Z]),
 tangram:Object.freeze([-5.2,-9.0]),soma:Object.freeze([5.2,-9.0]),
 boardScale:1.12,projectorScale:1.12,boardYaw:Math.PI-INWARD,projectorYaw:INWARD,
 tableX:7.6,tableZ:12.905
});
const TUTORIAL_LAYOUT=Object.freeze({
 numbers:Object.freeze([-13.0,5.8,Math.PI/2]),bodies:Object.freeze([-13.0,-5.8,Math.PI/2]),
 shapes:Object.freeze([13.0,-5.8,-Math.PI/2]),mental:Object.freeze([13.0,5.8,-Math.PI/2]),
 liquid:Object.freeze([-13.0,0,Math.PI/2]),tangram:GEOMETRY_LAYOUT.tangram,soma:GEOMETRY_LAYOUT.soma
});
function hologramLayout(roomHalf,{tutorial=false,module='geometry'}={}){
 return {...GEOMETRY_LAYOUT,table:!tutorial&&['geometry','volume'].includes(module)};
}
function installGeometryHolograms(ctx,{module='geometry',tutorialBodies=null,tutorialShapes=null,lessonKind=null}={}){
 const e=ctx.engine,tutorial=!!tutorialBodies,l=hologramLayout(e.roomHalf,{tutorial,module});
 const board=new HolographicGlassBoard(e,{position:V(...l.board),scale:l.boardScale,yaw:l.boardYaw});
 const projector=new HologramProjector(e,{position:V(...l.projector),tableZ:l.tableZ,tableX:l.tableX,yaw:l.projectorYaw,scale:l.projectorScale,table:l.table,standalone:!l.table&&!tutorial&&!lessonKind,lesson:!!lessonKind});
 if(tutorial){
  projector.externalTutorial=true;
  for(const body of tutorialBodies.bodies)projector.addExistingBody(body,body.userData.tutorialBody,()=>ctx.completed.has('bodies'));
  for(const card of tutorialShapes?.cards||[])projector.addExistingBody(card.root,card.id,()=>ctx.completed.has('shapes'));
  projector.setInfo();
 }
 if(!tutorial&&module==='geometry')projector.makeTheoremCards(-l.tableX,13.15);
 const lesson=lessonKind?new FigurativeBoardLesson(ctx,board,projector,lessonKind):null;
 if(lesson)board.setLesson(lesson);
 const bloom=new SelectiveHologramBloom(e);
 // Audio also fades when gameplay is paused or the room is completed.
 bloom.beforeRender=()=>board.syncAudio();
 ctx.updates.push(dt=>{lesson?.update(dt);board.update(dt);projector.update(dt);});
 const previous=e.levelCleanup;e.setCleanup(()=>{try{lesson?.dispose();bloom.dispose();board.dispose();projector.dispose();}finally{previous?.();}});
 return {board,projector,bloom,lesson,layout:l};
}

return {HolographicGlassBoard,HologramProjector,GEOMETRY_LAYOUT,TUTORIAL_LAYOUT,hologramLayout,installGeometryHolograms};
})();

export const {HolographicGlassBoard,HologramProjector,GEOMETRY_LAYOUT,TUTORIAL_LAYOUT,hologramLayout,installGeometryHolograms}=geometry;
export const {LESSONS,lessonFor}=lessonMath;
