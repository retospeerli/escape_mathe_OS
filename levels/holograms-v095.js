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
function clipLine(origin,dir,bounds,ray=false){
 let lo=ray?0:-Infinity,hi=Infinity;
 for(const a of ['x','y','z']){if(Math.abs(dir[a])<1e-9){if(origin[a]<bounds.min[a]||origin[a]>bounds.max[a])return null;continue;}
  const a0=(bounds.min[a]-origin[a])/dir[a],a1=(bounds.max[a]-origin[a])/dir[a];lo=Math.max(lo,Math.min(a0,a1));hi=Math.min(hi,Math.max(a0,a1));if(lo>hi)return null;}
 return [origin.clone().addScaledVector(dir,lo),origin.clone().addScaledVector(dir,hi)];
}
function hologramMaterial(color=0x43dfff){
 return new T.ShaderMaterial({uniforms:{uTime:{value:0},uColor:{value:new T.Color(color)}},side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
 vertexShader:`varying vec3 vWorld; varying vec3 vNormal; void main(){vec4 w=modelMatrix*vec4(position,1.0);vWorld=w.xyz;vNormal=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`uniform float uTime; uniform vec3 uColor; varying vec3 vWorld; varying vec3 vNormal; void main(){vec3 eye=normalize(cameraPosition-vWorld);float fres=pow(1.0-abs(dot(normalize(vNormal),eye)),2.5);float scan=pow(0.5+0.5*sin(vWorld.y*115.0-uTime*5.4),9.0);float flicker=0.97+0.025*sin(uTime*28.0)+0.005*sin(uTime*91.0);float a=(0.095+0.32*fres+0.105*scan)*flicker;gl_FragColor=vec4(uColor*(0.9+0.5*fres+0.30*scan),a);}`});
}
function coneMaterial(){return new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false,
 uniforms:{uTime:{value:0}},vertexShader:`varying vec3 p;varying vec3 n;varying vec3 w;void main(){p=position;n=normalize(mat3(modelMatrix)*normal);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
 fragmentShader:`uniform float uTime;varying vec3 p;varying vec3 n;varying vec3 w;void main(){float h=clamp((p.y+1.45)/2.9,0.,1.);float rim=pow(1.-abs(dot(normalize(n),normalize(cameraPosition-w))),2.);float scan=.75+.25*sin(28.*h-uTime*2.);float a=(.025+.047*rim)*pow(1.-h,.85)*scan;gl_FragColor=vec4(.10,.67,.9,a);}`});}
// Selektiver Bloom: normaler Engine-Render bleibt unverändert; nur Layer 7
// wird separat auf halber Auflösung gerendert, weichgezeichnet und addiert.
// Kein globales Tone-Mapping, keine Änderungen an Licht/Rätseln anderer Levels.
class SelectiveHologramBloom {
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

return {V,GLOW_LAYER,ghost,decor,glow,mesh,lightMat,ring,studioMap,label,ghostCarry,clipLine,hologramMaterial,coneMaterial,SelectiveHologramBloom};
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
const {V,ghost,decor,glow,mesh,lightMat,studioMap,ghostCarry,clipLine}=visuals;
const W=2048,H=1024,BW=5.0,BH=2.50;
const KINDS=[
 {id:'curve',name:'Geschwungene Linie',detail:'Nicht geradlinig',color:0x77f5ff},
 {id:'line',name:'Gerade g',detail:'In beide Richtungen unbegrenzt',color:0x6befff},
 {id:'ray',name:'Strahl AB',detail:'Anfang A, kein Ende',color:0xffd286},
 {id:'segment',name:'Strecke AB',detail:'Anfang A und Ende B',color:0xb2f4bc}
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
 ...Object.entries(GRAPH_FUNCTIONS).map(([id,g])=>({id,type:'graph',name:g.label}))
];
const css=n=>'#'+n.toString(16).padStart(6,'0');
const ease=t=>t*t*(3-2*t);
function label(c,s,x,y,size=30,col='#e3fcff',align='left'){c.font='500 '+size+'px system-ui,sans-serif';c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);}
function path(c,points,color,width=5){c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.beginPath();for(let i=0;i<points.length;i++){const [x,y]=points[i];i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();}
function dot(c,x,y,col='#ffe0a0',r=9){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();}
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
  this.engine=engine;this.time=0;this.active='linear';this.function=GRAPH_FUNCTIONS.linear;this.progress=0;this.dirty=true;this.items=[];this.controls=[];this.mode='geometry';this.pageIndex=0;
  const root=this.root=ghost(new T.Group());root.name='Holografische Glaswandtafel';root.position.copy(position);root.rotation.y=yaw;root.scale.setScalar(scale);engine.add(root,{solid:false});
  this.env=studioMap();
  const glass=decor(mesh(new T.BoxGeometry(BW,BH,.048),new T.MeshPhysicalMaterial({color:0xc7eef5,transmission:.92,ior:1.52,roughness:.08,thickness:.15,envMap:this.env,envMapIntensity:1.5,attenuationColor:new T.Color(0xb3eaff),attenuationDistance:2.2,metalness:0,transparent:true,opacity:1,depthWrite:false})));root.add(glass);
  const edges=glow(decor(new T.LineSegments(new T.EdgesGeometry(glass.geometry),new T.LineBasicMaterial({color:0x69d9ee,toneMapped:false,transparent:true,opacity:.92}))));root.add(edges);
  for(const sx of [-1,1])for(const sy of [-1,1]){const corner=glow(decor(mesh(new T.SphereGeometry(.028,12,8),lightMat(0xd6ffff),sx*BW/2,sy*BH/2,.038)));root.add(corner);}
  // Scharfes transparentes Leuchtbild mit separater Alpha-Maske, keine
  // rechteckige Hintergrundtextur. Das Glas bleibt tatsächlich durchsehbar.
  this.canvas=document.createElement('canvas');this.canvas.width=W;this.canvas.height=H;this.c=this.canvas.getContext('2d');
  this.mask=document.createElement('canvas');this.mask.width=W;this.mask.height=H;this.mc=this.mask.getContext('2d');
  this.tex=new T.CanvasTexture(this.canvas);this.tex.colorSpace=T.SRGBColorSpace;this.tex.anisotropy=8;this.alpha=new T.CanvasTexture(this.mask);this.alpha.anisotropy=8;
  const ink=glow(decor(mesh(new T.PlaneGeometry(BW,BH),new T.MeshStandardMaterial({map:this.tex,emissive:0xffffff,emissiveMap:this.tex,emissiveIntensity:1.25,alphaMap:this.alpha,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,side:T.FrontSide,roughness:1}),0,0,.035)));ink.renderOrder=12;root.add(ink);
  KINDS.forEach((kind,i)=>this.makeItem(kind,i));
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
  const e=this.engine,home=this.pos(1024,500,.08),root=ghost(new T.Group());root.name='Hologramm · '+spec.name;root.visible=false;e.add(root,{solid:false});
  const handle=glow(mesh(new T.SphereGeometry(.045,16,10),lightMat(0xc7fcff,.85)));handle.visible=spec.id==='curve';root.add(handle);
  const halo=glow(decor(mesh(new T.TorusGeometry(.095,.008,8,32),lightMat(spec.color,.75))));root.add(halo);
  const proxy=decor(mesh(new T.SphereGeometry(.16,8,6),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false})));root.add(proxy);
  const visual=decor(new T.Group());visual.visible=false;e.add(visual,{solid:false});
  const mat=lightMat(spec.color,.90),soft=lightMat(spec.color,.12),core=glow(decor(mesh(new T.CylinderGeometry(.012,.012,1,12),mat))),outer=glow(decor(mesh(new T.CylinderGeometry(.045,.045,1,12),soft)));
  const start=glow(decor(mesh(new T.SphereGeometry(.037,16,12),lightMat(0xffdf9e)))),end=glow(decor(mesh(new T.SphereGeometry(.037,16,12),lightMat(0xffdf9e))));visual.add(core,outer,start,end);
  if(spec.id==='curve'){
   const pts=Array.from({length:65},(_,k)=>{const x=k/64*1.8-.9;return V(x,.25*Math.sin(x*3.5),0);});
   for(const [r,m] of [[.012,mat],[.038,soft]])root.add(glow(decor(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),64,r,8,false),m))));
  }
  const item={...spec,root,visual,core,outer,start,end,home,i,returning:false,active:false};
  const carry=ghostCarry(e,root,{boundsMesh:proxy,hint:spec.name+' greifen',release:()=>this.returnItem(item)});
  item.carry=carry;this.items.push(item);
  item.hit=this.control(230,235,1588,505,spec.name+' · greifen und drehen',()=>{
   if(item.active||item.returning)return;
   root.position.copy(this.root.localToWorld(home.clone()));root.quaternion.copy(this.root.quaternion);root.visible=true;root.scale.setScalar(1);visual.visible=spec.id!=='curve';item.active=true;item.beamFactor=1;this.dirty=true;
   carry.grab();if(e.held!==root){this.returnItem(item);return;}
   this.updateItem(item,0);
  });
 }
 returnItem(item){
  if(!item.active||item.returning)return;item.returning=true;item.elapsed=0;item.from=item.root.position.clone();item.fromQ=item.root.quaternion.clone();item.beamFactor=1;
 }
 updateItem(item,dt){
  const {root,visual}=item;item.carry.update(dt);
  if(item.active&&!item.returning&&this.engine.held!==root)this.returnItem(item);
  if(item.returning){
   item.elapsed+=dt;const p=Math.min(1,item.elapsed/.38),k=ease(p),target=this.root.localToWorld(item.home.clone());
   root.position.lerpVectors(item.from,target,k);root.quaternion.slerpQuaternions(item.fromQ,this.root.quaternion,k);root.scale.setScalar(1-.78*k);item.beamFactor=1-k;
   if(p===1){item.active=false;item.returning=false;root.visible=false;visual.visible=false;this.dirty=true;return;}
  }
  if(!item.active||item.id==='curve')return;
  const o=root.position.clone(),d=V(1,0,0).applyQuaternion(root.quaternion).normalize(),s=item.beamFactor??1;
  const bounds=this.engine.roomLimits();bounds.expandByScalar(.10);
  let ab=item.id==='segment'?[o.clone().addScaledVector(d,-.85),o.clone().addScaledVector(d,.85)]:clipLine(o,d,bounds,item.id==='ray');
  if(!ab){visual.visible=false;return;}visual.visible=true;
  const [a,b]=ab.map(p=>p.lerp(o,1-s)),diff=b.clone().sub(a),mid=a.clone().add(b).multiplyScalar(.5);
  for(const beam of [item.core,item.outer]){beam.position.copy(mid);beam.scale.set(1,Math.max(.0001,diff.length()),1);beam.quaternion.setFromUnitVectors(V(0,1,0),diff.clone().normalize());}
  item.start.visible=item.id!=='line';item.end.visible=item.id==='segment';item.start.position.copy(a);item.end.position.copy(b);
 }
 drawFunction(fn,{label:formula='y = f(x)',range={xmin:-5,xmax:5,ymin:-3,ymax:3}}={}){
  if(typeof fn!=='function'||!(range.xmax>range.xmin&&range.ymax>range.ymin))throw new TypeError('Funktion und Wertebereich angeben');
  this.function={fn,formula,range};this.active='custom';this.pageIndex=GLASS_PAGES.findIndex(p=>p.type==='graph');this.mode='geometry';this.refreshGeometryControls();this.lesson?.refreshControls();this.progress=0;this.dirty=true;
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
 get page(){return GLASS_PAGES[this.pageIndex];}
 setPage(id){
  const n=typeof id==='string'?GLASS_PAGES.findIndex(p=>p.id===id):id;
  if(!Number.isInteger(n)||typeof id==='string'&&n<0)return false;
  this.pageIndex=(n%GLASS_PAGES.length+GLASS_PAGES.length)%GLASS_PAGES.length;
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
   label(c,item.detail,66,218,35,'#b8dce3');
   const a=365,b=1683,y=500;
   if(item.active)label(c,'HOLOGRAMM IM RAUM',1024,y,45,'#89c6cd','center');
   else if(item.id==='curve')path(c,Array.from({length:100},(_,i)=>[a+(b-a)*i/99,y+125*Math.sin(i/99*2.8*Math.PI)]),col,10);
   else{
    path(c,[[a,y],[b,y]],col,10);
    if(item.id==='line'||item.id==='ray'){
     if(item.id==='line')path(c,[[a+35,y-20],[a,y],[a+35,y+20]],col,8);
     path(c,[[b-35,y-20],[b,y],[b-35,y+20]],col,8);
    }
    if(item.id!=='line'){dot(c,a,y,'#ffdf9e',15);label(c,'A',a,y-58,43,'#ffdf9e','center');}
    if(item.id==='segment'){dot(c,b,y,'#ffdf9e',15);label(c,'B',b,y-58,43,'#ffdf9e','center');}
   }
   label(c,'Anklicken, greifen und mit Q/E · R/F · T/G drehen.',1024,810,32,'#c6eaf0','center');
  }else if(p.type==='angle'){
   label(c,'Zwei Strahlen mit gemeinsamem Anfangspunkt S.',66,218,34,'#b8dce3');
   const O=[550,723],A=[1580,723],B=[1170,350];
   path(c,[A,O,B],'#ffde9d',9);dot(c,...O,'#ffe0a0',13);dot(c,...A,'#ffe0a0',10);dot(c,...B,'#ffe0a0',10);
   label(c,'S',O[0]-35,O[1]+40,39,'#ffe0a0');label(c,'A',A[0]+18,A[1]+35,39,'#ffe0a0');label(c,'B',B[0]+22,B[1]-22,39,'#ffe0a0');
   const angle=Math.atan2(B[1]-O[1],B[0]-O[0]);path(c,Array.from({length:48},(_,i)=>[O[0]+160*Math.cos(angle*i/47),O[1]+160*Math.sin(angle*i/47)]),'#ffde9d',6);label(c,'α',O[0]+196,O[1]-58,48,'#ffe0a0');
   label(c,'S ist der Scheitel des Winkels.',1024,830,30,'#b8dce3','center');
  }else{
   const range=p.type==='graph'?(this.function.range||{xmin:-5,xmax:5,ymin:-3,ymax:3}):{xmin:-5,xmax:5,ymin:-3,ymax:3};
   const aspect=(range.xmax-range.xmin)/(range.ymax-range.ymin),gw=Math.min(1530,630*aspect),gh=gw/aspect,rect={x:(W-gw)/2,y:230+(630-gh)/2,w:gw,h:gh},{px,py}=grid(c,rect,range);c.save();c.beginPath();c.rect(rect.x,rect.y,rect.w,rect.h);c.clip();
   if(p.type==='point'){dot(c,px(2),py(1),'#ffe0a0',13);label(c,'P (2 | 1)',px(2)+22,py(1)-24,32,'#ffe0a0');}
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
  // Nur zwei Navigationsflächen; kein Raster aus vielen parallelen Themen.
  c.strokeStyle='#74aab7';c.lineWidth=2;
  c.strokeRect(65,905,355,85);c.strokeRect(1628,905,355,85);
  label(c,'‹  Zurück',242,947,34,'#ddfbff','center');label(c,'Weiter  ›',1805,947,34,'#ddfbff','center');
  label(c,(this.pageIndex+1)+' / '+GLASS_PAGES.length,1024,947,31,'#afd3dd','center');
 }
 update(dt){this.time+=dt;for(const item of this.items)this.updateItem(item,dt);if(this.progress<1){this.progress=Math.min(1,this.progress+dt/.85);this.dirty=true;}if(this.dirty&&(this.time-(this.lastPaint||0)>.04||(!this.lesson&&this.progress===1))){this.render();this.lastPaint=this.time;}}
 dispose(){this.env.dispose();}
}

return {GRAPH_FUNCTIONS,GLASS_PAGES,HolographicGlassBoard};
})();

// hologram-projector.js
const projector=(()=>{
const {BODY_NAMES,POLYHEDRA,getNetModels,polyGeometry,foldNet}=nets;
const {V,ghost,decor,glow,mesh,ring,label,lightMat,studioMap,ghostCarry,hologramMaterial,coneMaterial}=visuals;
const TAU=2*Math.PI,PI=Math.PI,clamp=T.MathUtils.clamp,ease=t=>t*t*(3-2*t);
const COLORS=[0x48dffc,0x71f2de,0xf4c477,0x97adff,0x6cdfff,0xa2f4cc];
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
 const border=Array.from({length:2*(nu+nv)+1},()=>V()),edge=boundary(border,color,false);edge.frustumCulled=false;const root=new T.Group();root.add(m,edge);
 function update(fn){
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const p=fn(i/nu,j/nv);p.toArray(arr,(j*(nu+1)+i)*3);}
  g.attributes.position.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();let k=0;
  for(let i=0;i<=nu;i++)border[k++].copy(fn(i/nu,0));
  for(let j=1;j<=nv;j++)border[k++].copy(fn(1,j/nv));
  for(let i=nu-1;i>=0;i--)border[k++].copy(fn(i/nu,1));
  for(let j=nv-1;j>=0;j--)border[k++].copy(fn(0,j/nv));
  const a=edge.geometry.attributes.position;for(let i=0;i<border.length;i++)a.setXYZ(i,...border[i].toArray());a.needsUpdate=true;edge.geometry.computeBoundingBox();edge.geometry.computeBoundingSphere();
 }
 return {root,update};
}
function cylinderNet(materials){
 const root=new T.Group(),surf=paramSurface(64,8,materials[0],COLORS[0]);root.add(surf.root);
 const caps=[-1,1].map(sign=>{const pivot=new T.Group();pivot.position.y=sign*CYL_H/2;const face=disk(R,materials[sign===1?1:2],COLORS[sign===1?1:2]);face.position.y=sign*R;pivot.add(face);root.add(pivot);return {pivot,sign};});
 return {root,setProgress(p){const k=p/R;surf.update((u,v)=>{const s=(u-.5)*TAU*R,theta=s*k;return V(k<1e-7?s:Math.sin(theta)/k,(v-.5)*CYL_H,k<1e-7?0:(1-Math.cos(theta))/k);});for(const {pivot,sign} of caps)pivot.rotation.x=sign*p*PI/2;},extent:TAU*R};
}
function coneNet(materials){
 const root=new T.Group(),surf=paramSurface(64,20,materials[0],COLORS[0]);root.add(surf.root);
 const cap=new T.Group(),face=disk(R,materials[2],COLORS[2]);face.position.y=R;cap.add(face);root.add(cap);
 return {root,setProgress(p){
  const beta=T.MathUtils.lerp(PI/2,Math.asin(R/SLANT),p),rot=PI/2*(1-p),az=PI*R/SLANT,sin=Math.sin(beta),cos=Math.cos(beta);
  const point=(u,v)=>{const l=v*SLANT,theta=(2*u-1)*az/sin;return V(l*sin*Math.sin(theta),l*cos,-l*sin*Math.cos(theta)).applyAxisAngle(V(1,0,0),rot);};
  surf.update(point);cap.position.copy(point(.5,1));cap.rotation.x=T.MathUtils.lerp(-PI/2,PI/2,p)+rot;
 },extent:Math.max(2*SLANT,SLANT+2*R)};
}
function sphereNet(materials){
 const root=new T.Group(),n=8,r=1,step=TAU/n,gores=[];
 for(let i=0;i<n;i++){const item=paramSurface(8,40,materials[i%materials.length],COLORS[i%COLORS.length]);root.add(item.root);gores.push(item);}
 return {root,setProgress(p){gores.forEach((item,i)=>item.update((u,v)=>{
  const lat=(v-.5)*PI,offset=(u-.5)*step,lon=(i-(n-1)/2)*step+offset;
  // Flache Sinusstreifen: flächentreue Annäherung, KEIN exaktes Kugelnetz.
  const flat=V((i-(n-1)/2)*(step*r+.09)+r*offset*Math.cos(lat),r*lat,0);
  const folded=V(r*Math.cos(lat)*Math.sin(lon),r*Math.sin(lat),r*Math.cos(lat)*Math.cos(lon));return flat.lerp(folded,p);
 }));},extent:TAU+.7};
}
function disposeModel(root,shared){root.traverse(o=>{o.geometry?.dispose();if(o.material&&!shared.includes(o.material))o.material.dispose();});root.removeFromParent();}
class HologramProjector{
 constructor(engine,{position=V(5.35,0,4.7),tableZ=7.45,tableX=position.x,table=true,scale=1,yaw=0,standalone=false,lesson=false}={}){
  this.engine=engine;this.pos=position.clone();this.time=0;this.elapsed=0;this.index=0;this.body=null;this.model=null;this.bodyItems=[];this.progress=1;this.scale=scale;this.standalone=standalone;this.lessonMode=lesson;this.hasTable=table;this.demoKind=null;
  const root=this.root=ghost(new T.Group());root.position.copy(position);root.rotation.y=yaw;root.scale.setScalar(scale);root.name='Hologramm-Projektor · Geometrische Körper';engine.add(root,{solid:false});
  this.env=studioMap();
  const steel=new T.MeshStandardMaterial({color:0x627681,metalness:.9,roughness:.2,envMap:this.env,envMapIntensity:1.25}),dark=new T.MeshStandardMaterial({color:0x122b36,metalness:.83,roughness:.28,envMap:this.env}),brass=new T.MeshStandardMaterial({color:0xb5975d,metalness:.85,roughness:.22,envMap:this.env});
  const base=decor(new T.Group());root.add(base);
  base.add(mesh(new T.CylinderGeometry(.8,.88,.16,72),dark,0,.082,0),mesh(new T.CylinderGeometry(.76,.8,.08,72),steel,0,.20,0),mesh(new T.CylinderGeometry(.45,.54,.12,64),brass,0,.30,0),mesh(new T.CylinderGeometry(.42,.43,.033,64),new T.MeshPhysicalMaterial({color:0x7ac7d9,metalness:.23,roughness:.075,clearcoat:1,envMap:this.env,emissive:0x073242}),0,.376,0));
  for(let i=0;i<12;i++){const a=i*TAU/12;base.add(mesh(new T.CylinderGeometry(.035,.035,.021,12),steel,.65*Math.cos(a),.249,.65*Math.sin(a)));}
  for(const [r,y] of [[.48,.342],[.68,.245],[.84,.13]]){const r0=ring(r,0x7deeff,.009);r0.position.y=y;base.add(r0);}
  this.target=ring(1.24,0x4eafff,.022);this.target.position.y=.035;root.add(this.target);this.target.visible=false;
  const subtle=ring(1.12,0x467a90,.008);subtle.position.y=.033;root.add(subtle);
  const coneMat=this.coneMat=coneMaterial(),cone=decor(mesh(new T.CylinderGeometry(1.58,.34,2.9,72,1,true),coneMat,0,1.85,0));cone.renderOrder=2;root.add(cone);
  this.materials=COLORS.map(hologramMaterial);
  // Einmal beim Aufbau berechnen; beim Wechseln des Körpers kein Rechenstopp.
  for(const kind of Object.keys(POLYHEDRA))getNetModels(kind);
  this.display=ghost(new T.Group());this.display.name='Greifbares Körpernetz';this.display.position.set(0,2.05,0);this.display.rotation.y=Math.PI;root.add(this.display);
  engine.register(this.display,{solid:false,interactive:true,hoverHint:'Netz greifen · Körper aus der Projektion nehmen',onClick:()=>this.retrieve()});
  this.info=label(root,3.1,.48,0,3.67,-.02,['KÖRPERNETZE','Körper vom Tisch in den Lichtkegel legen.'],{dark:true});this.info.mesh.rotation.y=Math.PI;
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
 }
 // Existing models can be borrowed only after their original task is solved.
 addExistingBody(body,kind,available){
  const e=this.engine,o=e.objects.get(body);if(!o||!BODY_NAMES[kind])return null;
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
 clearModel(){if(this.model){disposeModel(this.model.root,this.materials);this.model=null;}}
 createModel(){
  this.clearModel();const kind=this.body?.kind||this.demoKind,models=getNetModels(kind);
  if(models.length){
   const def=models[this.index%models.length];const folded=foldNet(def,(poly,i)=>polygonMesh(poly,this.materials[i%COLORS.length],COLORS[i%COLORS.length]));
   this.model={...folded,extent:Math.max(...models.map(d=>d.extent))};this.total=models.length;
  }else{this.model=kind==='cylinder'?cylinderNet(this.materials):kind==='cone'?coneNet(this.materials):sphereNet(this.materials);this.total=1;}
  this.model.root.scale.setScalar(Math.min(.8,2.83/this.model.extent));this.display.add(this.model.root);
 }
 setInfo(){
  const kind=this.body?.kind||this.demoKind;
  if(!kind){
   this.setLessonInfo(this.lessonMode?'ZAHLENPROJEKTION':'KÖRPERNETZE',this.lessonMode?'Löse die Aufgabe an der Glastafel.':this.standalone?'Würfelnetz an der Basis starten.':this.externalTutorial?'Nach der Zuordnung Körper vom Originaltisch hineinlegen.':'Körper vom Tisch in den Lichtkegel legen.');return;
  }
  const desc=kind==='sphere'?'Kein exaktes ebenes Netz · Streifen-Annäherung':kind==='cone'?'Mantelsektor + Grundkreis':kind==='cylinder'?'Mantelrechteck + zwei Kreise':`Netz ${this.index+1} / ${this.total} · Anklicken zum Herausnehmen`;
  this.setLessonInfo(BODY_NAMES[kind],desc);
 }
 setLessonInfo(title,subtitle){const key=title+"|"+subtitle;if(this.infoKey!==key){this.infoKey=key;this.info.set([title,subtitle]);}}
 setFoldingProgress(p){
  if(!this.model)return;this.progress=clamp(p,0,1);this.model.setProgress(this.progress);
  // Geschlossen räumlich betrachten, offen frontal. Gleicher Massstab für sämtliche Netze eines Körpers.
  this.display.rotation.set(-.22*this.progress,Math.PI+.38*this.progress,0);this.display.updateWorldMatrix(true,false);
  // Das Netz bleibt während der Drehungen gut sichtbar im Projektionszentrum.
  const r=this.model.root;r.position.set(0,0,0);r.updateMatrixWorld(true);
  // Bounds im lokalen Koordinatensystem der Anzeige, nicht entlang der Weltachsen.
  const worldInv=this.display.matrixWorld.clone().invert(),b=new T.Box3();r.traverse(o=>{if(!o.geometry)return;o.geometry.computeBoundingBox();const q=o.geometry.boundingBox.clone().applyMatrix4(worldInv.clone().multiply(o.matrixWorld));b.union(q);});
  if(!b.isEmpty())r.position.copy(b.getCenter(V()).negate());
 }
 update(dt){
  this.time+=dt;this.coneMat.uniforms.uTime.value=this.time;for(const m of this.materials)m.uniforms.uTime.value=this.time;
  for(const b of this.bodyItems){if(b.external&&b.available()&&!b.home)b.remember();b.carry.update(dt);}
  const held=this.bodyItems.find(i=>i.body===this.engine.held);this.target.visible=!!held&&this.inProjector(held);
  if(!this.model)return;this.elapsed+=dt;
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
 dispose(){this.clearModel();this.materials.forEach(m=>m.dispose());this.env.dispose();}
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
function makePhotoPlane(board,onLoad){
 const r=PHOTO_RECT,[sx,sy,sw,sh]=PHOTO_CROP,[w,h]=PHOTO_SIZE;
 const p1=board.pos(r.x,r.y,.029),p2=board.pos(r.x+r.w,r.y+r.h,.029);
 const material=new T.MeshBasicMaterial({color:0xe1e5e8,depthWrite:false,toneMapped:false});
 const plane=decor(mesh(new T.PlaneGeometry(p2.x-p1.x,p1.y-p2.y),material));
 plane.position.copy(p1.clone().add(p2).multiplyScalar(.5));plane.renderOrder=10;plane.visible=false;board.root.add(plane);
 const result={plane,status:typeof Image==='undefined'?'error':'loading',texture:null,disposed:false,
  show(value){plane.visible=!!value&&this.status==='ready';},
  dispose(){this.disposed=true;plane.removeFromParent();plane.geometry.dispose();material.dispose();this.texture?.dispose();}
 };
 // The photograph retains its colours on a separate opaque plane; the
 // existing luminous canvas projects only annotation lines and typography.
 if(typeof Image!=='undefined'){
  new T.TextureLoader().load(NATURAL_ASSETS.photo,tex=>{
   if(result.disposed){tex.dispose();return;}
   tex.colorSpace=T.SRGBColorSpace;tex.offset.set(sx/w,1-(sy+sh)/h);tex.repeat.set(sw/w,sh/h);
   tex.anisotropy=8;material.map=tex;material.needsUpdate=true;result.texture=tex;result.status='ready';onLoad?.();
  },undefined,()=>{if(!result.disposed){result.status='error';onLoad?.();}});
 }
 return result;
}

return {PHOTO_SIZE,PHOTO_CROP,PHOTO_RECT,PHOTO_FAMILIES,NATURAL_ASSETS,NATURAL_DURATION,naturalFrame,photoPoint,sampledPhotoPath,makePhotoPlane};
})();

// local-glb.js
const glb=(()=>{
const {V,decor,mesh}=visuals;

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

return {parseLocalGLB,createNaturalModel,loadNaturalModel};
})();

// figurative-projection.js
const figProjection=(()=>{
const {V,decor,glow,mesh,label}=visuals;
const {FIB_TILES,FIB_DURATION,arcPoint,fibonacciFrame,fallFrame,ODD_SUM,ODD_TERMS,NUMBER_COLORS}=lessonMath;
const {naturalFrame,NATURAL_ASSETS}=natural;
const {loadNaturalModel}=glb;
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
  this.root.position.set(0,2.02,0);this.root.rotation.y=Math.PI;this.root.visible=false;projector.root.add(this.root);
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
  this.controller=new AbortController();
  if(typeof Image==='undefined')return; // headless tests construct models from local bytes
  for(const kind of ['cone','ammonite']){
   const entry=this.models[kind];
   loadNaturalModel(NATURAL_ASSETS[kind],{signal:this.controller.signal,color:kind==='cone'?0x73e5ff:0xffd49a}).then(model=>{
    if(this.disposed){model.dispose();return;}
    entry.model=model;entry.status='ready';model.root.visible=false;this.nature.add(model.root);
   }).catch(err=>{if(!this.disposed){entry.status='error';console.warn('Hologramm '+kind+':',err.message);}});
  }
 }
 updateNature(frame){
  this.nature.visible=true;
  for(const [kind,entry] of Object.entries(this.models)){
   const model=entry.model;if(!model)continue;
   model.root.visible=kind===frame.kind;if(!model.root.visible)continue;
   model.update(frame.time);
   // Zapfen aus mehreren Blickrichtungen; die Ammonit-Schale in gut
   // erkennbarer Seitenansicht mit langsamem leichtem Drehen.
   if(kind==='cone')model.root.rotation.set(.50+.63*Math.sin(frame.time*.23),frame.time*.21,0);
   else model.root.rotation.set(.10*Math.sin(frame.time*.4),.42*Math.sin(frame.time*.58),.02);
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
 dispose(){this.disposed=true;this.controller?.abort();if(this.models)for(const entry of Object.values(this.models))entry.model?.dispose();dispose(this.root);}
}

return {FigurativeProjection};
})();

// figurative-board.js
const figBoard=(()=>{
const {FIBONACCI,FIB_TILES,FIB_DURATION,SPIRAL_TOTAL,FIBONACCI_ANSWERS,ODD_TERMS,ODD_SUM,ODD_DURATION,LESSONS,arcPoint,fibonacciFrame,oddFrame}=lessonMath;
const {FigurativeProjection}=figProjection;
const {PHOTO_FAMILIES,PHOTO_RECT,sampledPhotoPath,naturalFrame,makePhotoPlane}=natural;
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
const PHOTO_PATHS=Object.fromEntries([8,13].map(n=>[n,PHOTO_FAMILIES[n].map(sampledPhotoPath)]));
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
function drawNatural(c,f,photo){
 const r=PHOTO_RECT;
 box(c,r.x-3,r.y-3,r.w+6,r.h+6,'#70d7e8',null,3);
 if(photo.status!=='ready'){
  text(c,photo.status==='error'?'Foto fehlt – Update-Dateien prüfen':'Foto wird geladen …',r.x+r.w/2,r.y+r.h/2,32,MUTED,'center');
 }else if(f.family){
  const col=f.family===8?'#53fbff':'#ffd067';
  PHOTO_PATHS[f.family].forEach((path,i)=>{
   const p=Math.min(1,Math.max(0,f.count-i));if(p<=0)return;
   const pts=path.slice(0,Math.max(2,Math.ceil(p*path.length)));
   trace(c,pts,col,6);const q=pts.at(-1);
   if(p>=1){circle(c,q[0],q[1],6,col);text(c,String(i+1),q[0]+13,q[1]-15,27,col,'center',true);}
   else circle(c,q[0],q[1],7,col);
  });
 }
 const x=975;
 if(f.kind==='ammonite'){
  text(c,'AMMONIT IM HOLOGRAMM',x,272,47,GOLD,'left',true);
  text(c,'Discoscaphites conradi',x,346,38,WHITE);
  text(c,'Betrachte die gewundene Schale.',x,447,35,CYAN);
  text(c,'Spiralformen kommen in der Natur',x,507,32,WHITE);
  text(c,'auch ausserhalb von Pflanzen vor.',x,555,32,WHITE);
  text(c,'Eine Spiralform allein beweist keine',x,665,31,MUTED);
  text(c,'exakte Fibonacci- oder goldene Spirale.',x,711,31,MUTED);
  text(c,'Links: das Zapfenfoto zum Vergleich.',x,817,29,MUTED);
 }else{
  const n=f.family,col=n===8?'#53fbff':'#ffd067',dir=n===8?'↻':'↺';
  text(c,'FICHTENZAPFEN · FOTO',x,268,42,CYAN,'left',true);
  text(c,dir+'  '+Math.min(n,Math.floor(f.count+1e-7))+' / '+n,x,378,90,col,'left',true);
  text(c,'nachgezeichnete Spiralzüge',x,460,37,col);
  text(c,n===8?'Erste Richtung: 8 Reihen':'Gegenrichtung: 13 Reihen',x,550,41,WHITE,'left',true);
  text(c,'8 und 13 sind benachbarte Fibonacci-Zahlen.',x,628,34,GOLD);
  text(c,'Wir folgen den sichtbaren Schuppen.',x,721,32,MUTED);
  text(c,'Die Spuren sind eine angenäherte Lesart',x,768,30,MUTED);
  text(c,'des Fotos, keine exakten mathematischen Kurven.',x,810,28,MUTED);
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
  this.review=null;this.waited={cone:0,ammonite:0};this.photo=kind==='fibonacci'?makePhotoPlane(board,()=>{board.dirty=true;this.refreshControls();}):null;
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
   [975,8,'8 Reihen'],[1310,13,'13 Reihen'],[1645,0,'Ammonit']
  ].map(([x,family,name])=>{const hit=b.control(x,890,315,80,name+' ansehen',()=>{
    if(!this.complete)return;this.review={kind:family?'cone':'ammonite',family,count:family,time:this.time-FIB_DURATION};this.board.dirty=true;this.refreshControls();
   });this.group.push(hit);return {hit,x,family,name};}):[];
  this.refreshControls();
 }
 currentNature(){return this.review||naturalFrame(this.time-FIB_DURATION);}
 refreshControls(){const active=this.board.mode==='lesson';this.fields.forEach(o=>o.visible=active&&!this.started);this.submitHit.visible=active&&!this.started;this.replayHit.visible=active&&this.started;this.reviewHits?.forEach(r=>r.hit.visible=active&&this.complete&&this.time>=FIB_DURATION);this.photo?.show(active&&this.started&&this.time>=FIB_DURATION);}
 setValue(i,value){if(this.started||i<0||i>=this.values.length||!/^\d{0,4}$/.test(String(value)))return false;this.values[i]=String(value);this.message='';this.board.dirty=true;return true;}
 submit(){
  if(this.started)return false;
  if(!this.values.every(v=>v.length>0)){this.message='Fülle zuerst alle Felder aus.';this.board.dirty=true;return false;}
  if(!this.values.every((v,i)=>Number(v)===this.spec.answers[i])){this.message='Noch nicht richtig. Überprüfe deine Rechnung.';this.ctx.engine.audio.play('error');this.board.dirty=true;return false;}
  this.focus=-1;this.started=true;this.time=0;this.message='Richtig! Die Visualisierung startet.';this.ctx.engine.audio.play('confirm');this.ctx.feedback?.(this.message);this.refreshControls();this.board.dirty=true;return true;
 }
 replay(){if(!this.started)return;this.time=0;this.review=null;this.refreshControls();this.board.dirty=true;}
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
  if(this.time!==prev)this.board.dirty=true;
  const projectionVisible=!this.projector.body;
  if(this.time!==prev||this.projection.root.visible!==projectionVisible||this.lastProjectionTime!==this.time||this.kind==='fibonacci'&&this.time>=FIB_DURATION){
   this.projection.update(this.time,projectionVisible,this.review);this.lastProjectionTime=this.time;
  }
  if(this.kind==='fibonacci'){
   if(this.time<FIB_DURATION)this.projector.setLessonInfo('FIBONACCI-SPIRALE','Quadrat und Viertelkreis · n = '+(fibonacciFrame(this.time).idx+1));
   else {const frame=this.currentNature(),status=this.projection.models[frame.kind].status;this.projector.setLessonInfo(frame.kind==='cone'?'FICHTENZAPFEN':'AMMONIT',status==='ready'?(frame.kind==='cone'?'Original-3D-Modell · Schuppenstruktur':'Original-3D-Modell · Discoscaphites conradi'):status==='error'?'GLB-Datei fehlt oder konnte nicht gelesen werden':'3D-Modell wird geladen …');}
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
    else{text(c,'Spiralstrukturen in der Natur',52,138,38,WHITE);drawNatural(c,this.currentNature(),this.photo);if(this.complete)this.reviewHits.forEach(r=>chip(c,r.x,890,315,80,r.name,this.currentNature().family===r.family));}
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
 tableX:7.6,tableZ:4.2
});
const TUTORIAL_LAYOUT=Object.freeze({
 numbers:Object.freeze([-11.75,5.8,Math.PI/2]),bodies:Object.freeze([-11.75,-5.8,Math.PI/2]),
 shapes:Object.freeze([11.75,-5.8,-Math.PI/2]),mental:Object.freeze([11.75,5.8,-Math.PI/2]),
 liquid:Object.freeze([-11.75,0,Math.PI/2]),tangram:GEOMETRY_LAYOUT.tangram,soma:GEOMETRY_LAYOUT.soma
});
function hologramLayout(roomHalf,{tutorial=false,module='geometry'}={}){
 return {...GEOMETRY_LAYOUT,table:!tutorial&&['geometry','volume'].includes(module)};
}
function installGeometryHolograms(ctx,{module='geometry',tutorialBodies=null,lessonKind=null}={}){
 const e=ctx.engine,tutorial=!!tutorialBodies,l=hologramLayout(e.roomHalf,{tutorial,module});
 const board=new HolographicGlassBoard(e,{position:V(...l.board),scale:l.boardScale,yaw:l.boardYaw});
 const projector=new HologramProjector(e,{position:V(...l.projector),tableZ:l.tableZ,tableX:l.tableX,yaw:l.projectorYaw,scale:l.projectorScale,table:l.table,standalone:!l.table&&!tutorial&&!lessonKind,lesson:!!lessonKind});
 if(tutorial){
  projector.externalTutorial=true;
  for(const body of tutorialBodies.bodies)projector.addExistingBody(body,body.userData.tutorialBody,()=>ctx.completed.has('bodies'));
  projector.setInfo();
 }
 const lesson=lessonKind?new FigurativeBoardLesson(ctx,board,projector,lessonKind):null;
 if(lesson)board.setLesson(lesson);
 const bloom=new SelectiveHologramBloom(e);
 ctx.updates.push(dt=>{lesson?.update(dt);board.update(dt);projector.update(dt);});
 const previous=e.levelCleanup;e.setCleanup(()=>{try{lesson?.dispose();bloom.dispose();board.dispose();projector.dispose();}finally{previous?.();}});
 return {board,projector,bloom,lesson,layout:l};
}

return {HolographicGlassBoard,HologramProjector,GEOMETRY_LAYOUT,TUTORIAL_LAYOUT,hologramLayout,installGeometryHolograms};
})();

export const {HolographicGlassBoard,HologramProjector,GEOMETRY_LAYOUT,TUTORIAL_LAYOUT,hologramLayout,installGeometryHolograms}=geometry;
export const {LESSONS,lessonFor}=lessonMath;
