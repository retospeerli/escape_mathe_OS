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
 ghost(obj);obj.userData.walkThrough=true;let turn=null;
 function drop(){turn=null;engine.falling.delete(obj);release?.(obj);return true;}
 engine.register(obj,{solid:false,interactive:true,rotatable:true,rotateOnlyHeld:true,carryAssist:true,rotationStep:step,boundsMesh,hoverHint:hint,
  onClick(){if(grab?.(obj)===false)return;engine.select(obj);engine.grab(obj);},
  carryTarget(_o,e){const p=e.ray.ray.at(T.MathUtils.clamp(e.carryDistance,.85,1.65),V());const b=e.roomHalf-.32;p.x=T.MathUtils.clamp(p.x,-b,b);p.z=T.MathUtils.clamp(p.z,-b,b);p.y=T.MathUtils.clamp(p.y,.32,7.14);return p;},
  onMove(){move?.(obj);},onHeldPlace:drop,onCancelCarry:drop,onCarryLost:drop,onDrop:drop,
  onTurnCommand(mode){const a=AXES[mode];if(!a)return false;const from=obj.quaternion.clone(),to=new T.Quaternion().setFromAxisAngle(V(...a.slice(0,3)),a[3]*step*Math.PI/180).multiply(turn?.to||from);turn={from,to,t:0};engine.audio.play('rotate');return true;}
 });
 return {grab(){engine.select(obj);engine.grab(obj);},update(dt){if(turn){turn.t=Math.min(1,turn.t+dt/.18);obj.quaternion.slerpQuaternions(turn.from,turn.to,turn.t*turn.t*(3-2*turn.t));if(turn.t===1)turn=null;}}};
}
// Slab-Schnitt mit den Innenwänden. Eine Gerade reicht in BEIDE Richtungen,
// ein Strahl nur ab A. Enden an der Wand sind keine mathematischen Endpunkte.
export function clipLine(origin,dir,bounds,ray=false){
 let lo=ray?0:-Infinity,hi=Infinity;
 for(const a of ['x','y','z']){if(Math.abs(dir[a])<1e-9){if(origin[a]<bounds.min[a]||origin[a]>bounds.max[a])return null;continue;}
  const a0=(bounds.min[a]-origin[a])/dir[a],a1=(bounds.max[a]-origin[a])/dir[a];lo=Math.max(lo,Math.min(a0,a1));hi=Math.min(hi,Math.max(a0,a1));if(lo>hi)return null;}
 return [origin.clone().addScaledVector(dir,lo),origin.clone().addScaledVector(dir,hi)];
}
export function hologramMaterial(color=0x43dfff){
 return new T.ShaderMaterial({uniforms:{uTime:{value:0},uColor:{value:new T.Color(color)}},side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
 vertexShader:`varying vec3 vWorld; varying vec3 vNormal; void main(){vec4 w=modelMatrix*vec4(position,1.0);vWorld=w.xyz;vNormal=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`uniform float uTime; uniform vec3 uColor; varying vec3 vWorld; varying vec3 vNormal; void main(){vec3 eye=normalize(cameraPosition-vWorld);float fres=pow(1.0-abs(dot(normalize(vNormal),eye)),2.5);float scan=pow(0.5+0.5*sin(vWorld.y*115.0-uTime*5.4),9.0);float flicker=0.97+0.025*sin(uTime*28.0)+0.005*sin(uTime*91.0);float a=(0.095+0.32*fres+0.105*scan)*flicker;gl_FragColor=vec4(uColor*(0.9+0.5*fres+0.30*scan),a);}`});
}
export function coneMaterial(){return new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false,
 uniforms:{uTime:{value:0}},vertexShader:`varying vec3 p;varying vec3 n;varying vec3 w;void main(){p=position;n=normalize(mat3(modelMatrix)*normal);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
 fragmentShader:`uniform float uTime;varying vec3 p;varying vec3 n;varying vec3 w;void main(){float h=clamp((p.y+1.45)/2.9,0.,1.);float rim=pow(1.-abs(dot(normalize(n),normalize(cameraPosition-w))),2.);float scan=.75+.25*sin(28.*h-uTime*2.);float a=(.025+.047*rim)*pow(1.-h,.85)*scan;gl_FragColor=vec4(.10,.67,.9,a);}`});}
// Selektiver Bloom: normaler Engine-Render bleibt unverändert; nur Layer 7
// wird separat auf halber Auflösung gerendert, weichgezeichnet und addiert.
// Kein globales Tone-Mapping, keine Änderungen an Licht/Rätseln anderer Levels.
export class SelectiveHologramBloom {
 constructor(engine){
  this.engine=engine;const r=engine.renderer;this.renderer=r;this.original=r.render;this.active=true;
  const target=()=>new T.WebGLRenderTarget(1,1,{depthBuffer:true,type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
  this.a=target();this.b=target();this.c=target();
  this.scene=new T.Scene();this.camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const vertexShader='varying vec2 uvv;void main(){uvv=uv;gl_Position=vec4(position.xy,0.,1.);}';
  this.blur=new T.ShaderMaterial({vertexShader,uniforms:{image:{value:null},uStep:{value:new T.Vector2()}},fragmentShader:`varying vec2 uvv;uniform sampler2D image;uniform vec2 uStep;void main(){vec3 c=texture2D(image,uvv).rgb*.227027;for(int i=1;i<=4;i++){float f=float(i);float k=i==1?.1945946:i==2?.1216216:i==3?.054054:.016216;c+=(texture2D(image,uvv+uStep*f).rgb+texture2D(image,uvv-uStep*f).rgb)*k;}gl_FragColor=vec4(c,1.);}`,depthTest:false,depthWrite:false,toneMapped:false});
  this.composite=new T.ShaderMaterial({vertexShader,uniforms:{image:{value:null}},fragmentShader:'varying vec2 uvv;uniform sampler2D image;void main(){gl_FragColor=vec4(texture2D(image,uvv).rgb*.38,1.);}',depthTest:false,depthWrite:false,transparent:true,blending:T.AdditiveBlending,toneMapped:false});
  this.quad=mesh(new T.PlaneGeometry(2,2),this.blur);this.quad.frustumCulled=false;this.scene.add(this.quad);
  const self=this;r.render=function(scene,camera){self.original.call(r,scene,camera);if(self.active&&scene===engine.scene&&camera===engine.camera&&r.getRenderTarget()===null)self.render(scene,camera);};
 }
 render(scene,camera){
  const r=this.renderer,draw=(s,c)=>this.original.call(r,s,c),size=r.getDrawingBufferSize(new T.Vector2()),w=Math.max(1,Math.round(size.x*.5)),h=Math.max(1,Math.round(size.y*.5));
  if(this.a.width!==w||this.a.height!==h)for(const t of [this.a,this.b,this.c])t.setSize(w,h);
  const mask=camera.layers.mask,bg=scene.background,ac=r.autoClear,col=r.getClearColor(new T.Color()),alpha=r.getClearAlpha(),shadowUpdate=r.shadowMap.autoUpdate;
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
