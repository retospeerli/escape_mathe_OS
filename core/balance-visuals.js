// Tutorial balance: render-only replacement, preserving every original mesh
// (including its raycast surface and collision geometry) and moving transform.
import * as T from '../vendor/three.module.min.js';
import {Batch,lock,mergeGeometries} from '../levels/exam-architecture.js';
const TAU=Math.PI*2,N=512,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const hash=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;};
const canvas=(w=N,h=N)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
const image=(data,n=N)=>{const c=canvas(n,n),p=c.getContext('2d'),im=p.createImageData(n,n);if(im?.data){im.data.set(data);p.putImageData(im,0,0);}return c;};
const texture=(c,srgb=false)=>{const t=new T.CanvasTexture(c);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=8;return t;};
const nonphysical=o=>{o.userData.noCollider=true;o.userData.ignoreRay=true;o.castShadow=false;return o;};
function root(parent,name){const g=nonphysical(new T.Group());g.name=name;parent.add(g);return lock(g);}
function part(g,geo,mat,name,x=0,y=0,z=0,rx=0,ry=0,rz=0){const o=nonphysical(new T.Mesh(geo,mat));o.name=name;o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.receiveShadow=!mat.transparent;g.add(o);return lock(o);}
function finish(b){const result=b.finish();result.forEach(nonphysical);return result;}
const lathe=(profile,segments=64)=>new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),segments);
const torus=(r,t)=>new T.TorusGeometry(r,t,10,40);
function heightMaps(height,albedo,rough,ao,s=1){
 const normal=new Uint8ClampedArray(N*N*4),at=(x,y)=>height[((y+N)%N)*N+(x+N)%N];
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const dx=(at(x+1,y-1)+2*at(x+1,y)+at(x+1,y+1)-at(x-1,y-1)-2*at(x-1,y)-at(x-1,y+1))*s;
  const dy=(at(x-1,y+1)+2*at(x,y+1)+at(x+1,y+1)-at(x-1,y-1)-2*at(x,y-1)-at(x+1,y-1))*s;
  const len=Math.hypot(dx,dy,1),i=(y*N+x)*4;
  normal[i]=127.5*(1-dx/len);normal[i+1]=127.5*(1+dy/len);normal[i+2]=127.5*(1+1/len);normal[i+3]=255;
 }
 return {map:image(albedo),normalMap:image(normal),roughnessMap:image(rough),aoMap:image(ao)};
}
let brassCanvases;
function brassMaps(){
 if(brassCanvases)return brassCanvases;
 const a=new Uint8ClampedArray(N*N*4),r=a.slice(),ao=a.slice(),h=new Float32Array(N*N);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  // Circumferential lathe marks and fine longitudinal, irregular brush marks.
  const n=hash(x,y),b=hash(Math.floor(x/22),y),fine=Math.sin(y*.82+hash(Math.floor(x/72),Math.floor(y/11))*1.7);
  const groove=.5+.5*Math.sin(y*TAU/7.5+.34*Math.sin(x*.036)),polish=.5+.5*Math.sin(x*TAU/N*2.0);
  h[y*N+x]=.035*n+.045*b+.032*fine+.025*groove;
  const i=(y*N+x)*4,brightness=clamp(.94+.045*fine+.035*b-.055*groove);
  for(let k=0;k<3;k++){a[i+k]=255*brightness;r[i+k]=255*(.18+.10*groove*(.63+.37*polish));ao[i+k]=255*(1-.19*groove);}
  a[i+3]=r[i+3]=ao[i+3]=255;
 }
 return brassCanvases=heightMaps(h,a,r,ao,1.1);
}
function mapSet(m,maps){for(const [k,c] of Object.entries(maps))m[k]=texture(c,k==='map');return m;}
function cavity(m,key){
 // The maps encode absolute surface roughness, not a double multiplier.
 // AO also darkens the turned recesses under direct illumination.
 m.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   #ifdef USE_ROUGHNESSMAP
   roughnessFactor = texture2D(roughnessMap,vRoughnessMapUv).g;
   #endif`);
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   #ifdef USE_AOMAP
   diffuseColor.rgb *= mix(0.68, 1.0, texture2D(aoMap,vAoMapUv).r);
   #endif`);
 };
 m.customProgramCacheKey=()=>key;return m;
}
export function balanceBrass(){return cavity(mapSet(new T.MeshPhysicalMaterial({color:0xd4af37,metalness:.88,roughness:.24,clearcoat:.15,clearcoatRoughness:.18,envMapIntensity:1.15,normalScale:new T.Vector2(.52,.52),aoMapIntensity:.7}),brassMaps()),'turned-brass-v1');}

// Preserve the original physical weight silhouette: ±.12 in x/z,
// bottom -.115, highest point .1365. Painted sand casting with a rounded knob.
export const WEIGHT_PROFILE=[[0,-.115],[.103,-.115],[.113,-.112],[.12,-.104],[.12,-.085],[.118,.044],[.115,.056],[.107,.066],[.083,.080],[.058,.086],[.043,.092],[.037,.098],[.039,.103],[.045,.108],[.044,.118],[.036,.129],[.022,.135],[0,.1365]];
const lengths=[0];
for(let i=1;i<WEIGHT_PROFILE.length;i++)lengths.push(lengths[i-1]+Math.hypot(WEIGHT_PROFILE[i][0]-WEIGHT_PROFILE[i-1][0],WEIGHT_PROFILE[i][1]-WEIGHT_PROFILE[i-1][1]));
const perimeter=lengths.at(-1);
function pathV(i,t=.5){return (lengths[i]+(lengths[i+1]-lengths[i])*t)/perimeter;}
const weightGeometry=()=>{const g=lathe(WEIGHT_PROFILE,64),uv=g.attributes.uv;
 for(let i=0;i<uv.count;i++){const row=Math.round(uv.getY(i)*(WEIGHT_PROFILE.length-1));uv.setY(i,lengths[row]/perimeter);}
 return g;};
const weightCanvases=new Map();
function weightMaps(value){
 if(weightCanvases.has(value))return weightCanvases.get(value);
 const mask=canvas(),p=mask.getContext('2d');p.fillStyle='#000';p.fillRect(0,0,N,N);p.fillStyle='#fff';p.textAlign='center';p.textBaseline='middle';
 // Repeated cast-in numerals: front, rear, both sides, and on the sloped
 // shoulder directly outside the knob. Seam copies keep UVs continuous.
 for(let i=0;i<=4;i++){
  const x=i*N/4;
  p.font='900 112px sans-serif';p.fillText(String(value),x,N*(1-pathV(4,.64)),68);
  p.font='900 62px sans-serif';p.fillText(String(value),x,N*(1-pathV(7,.58)),45);
 }
 const pixels=p.getImageData(0,0,N,N)?.data;
 const a=new Uint8ClampedArray(N*N*4),r=a.slice(),ao=a.slice(),h=new Float32Array(N*N);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const i=(y*N+x)*4,n=hash(x,y),grain=hash(Math.floor(x/2),Math.floor(y/2)),pit=hash(Math.floor(x/5),Math.floor(y/5)),digit=(pixels?.[i]||0)/255;
  h[y*N+x]=.09*n+.095*grain+.035*pit+digit*.24;
  const grainBrightness=.84+.20*grain+.13*n;
  for(let k=0;k<3;k++){a[i+k]=[23,25,29][k]*grainBrightness*(1-digit)+[249,240,215][k]*digit;r[i+k]=255*((.33+.09*grain)*(1-digit)+.30*digit);ao[i+k]=255*(.80+.20*pit);}
  a[i+3]=r[i+3]=ao[i+3]=255;
 }
 const result=heightMaps(h,a,r,ao,1.35);weightCanvases.set(value,result);return result;
}
export function castWeightMaterial(value){return cavity(mapSet(new T.MeshPhysicalMaterial({color:0xffffff,metalness:.45,roughness:.36,clearcoat:.32,clearcoatRoughness:.28,normalScale:new T.Vector2(.85,.85),envMapIntensity:.8,aoMapIntensity:.6}),weightMaps(value)),'black-sandcast-v1');}
function hide(node,hidden){node.traverse(o=>{if(o.isMesh||o.isLine||o.isPoints){o.material=hidden;o.castShadow=false;}});}
function skinWeight(container,value,hidden,mats,geo){hide(container,hidden);const g=root(container,'Gusseisen · '+value);const mesh=part(g,geo,mats.get(value),'Erhabene Gussziffern vorn und auf der Schulter');mesh.userData.weightValue=value;return mesh;}

function stand(parent,m,z){
 const g=root(parent,'Gedrehter Messingfuss und Präzisionslager'),b=new Batch(g);
 // Turned solid plinth, decorative beads, long fluted column and broad head.
 const col=lathe([[0,.80],[.36,.80],[.415,.813],[.43,.838],[.427,.861],[.37,.888],[.337,.891],[.337,.908],[.29,.93],[.245,.958],[.22,.982],[.16,.994],[.144,1.012],[.13,1.032],[.132,1.065],[.148,1.084],[.128,1.102],[.115,1.129],[.111,1.16],[.105,1.20],[.102,1.24],[.098,1.30],[.093,1.37],[.087,1.43],[.086,1.50],[.082,1.60],[.087,1.66],[.117,1.68],[.121,1.71],[.091,1.738],[.084,1.79],[.116,1.815],[.138,1.85],[.138,1.89],[.106,1.918],[.086,1.95],[0,1.95]],96),p=col.attributes.position;
 // Actual axial flutes cut into the continuous surface, no overlapping shell.
 for(let i=0;i<p.count;i++){const x=p.getX(i),zz=p.getZ(i),r=Math.hypot(x,zz),y=p.getY(i);if(r<.0001||y<=1.129||y>=1.66)continue;
  const a=Math.atan2(x,zz),fade=Math.sin(Math.PI*clamp((y-1.129)/.531)),nr=r-.007*fade*(.5+.5*Math.cos(12*a));p.setXYZ(i,x*nr/r,y,zz*nr/r);}
 col.computeVertexNormals();b.add(col,m,0,0,z);
 for(const [r,y,t] of [[.407,.849,.009],[.338,.901,.007],[.149,1.076,.007],[.116,1.694,.006],[.13,1.872,.008]])b.torus(m,r,t,0,y,z,Math.PI/2);
 b.add(new T.CylinderGeometry(.152,.152,.17,48),m,0,1.975,z,Math.PI/2);
 b.add(new T.CylinderGeometry(.076,.076,.023,32),m,0,1.975,z+.096,Math.PI/2);
 finish(b);
}
function outline(points,depth,bevel=.005){
 const s=new T.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();
 const g=new T.ExtrudeGeometry(s,{depth:depth-2*bevel,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1,steps:1,curveSegments:6});g.translate(0,0,-depth/2+bevel);return g;
}
function rocker(parent,m,span){
 const g=root(parent,'Verjüngter Präzisionsbalken'),b=new Batch(g),s=span;
 b.add(outline([[-s-.08,-.029],[-.28,-.051],[0,-.066],[.28,-.051],[s+.08,-.029],[s+.08,.029],[.28,.051],[0,.066],[-.28,.051],[-s-.08,.029]],.087,.008),m);
 b.add(new T.CylinderGeometry(.11,.11,.12,40),m,0,0,0,Math.PI/2);
 for(const side of [-1,1]){
  const x=side*s;
  b.add(new T.CylinderGeometry(.052,.059,.095,32),m,x,.005,0);
  // Knurled adjustment screw with machined ridges at either end.
  const screw=lathe([[0,-.055],[.027,-.055],[.027,-.025],[.044,-.025],[.044,.017],[.033,.025],[0,.025]],32);
  b.add(screw,m,x+side*.10,.002,0,0,0,-side*Math.PI/2);
  for(let n=0;n<16;n++){const a=n*TAU/16;b.add(new T.CylinderGeometry(.0017,.0017,.036,6),m,x+side*.10,Math.cos(a)*.044,.044*Math.sin(a),0,0,Math.PI/2);}
  // Closed beam hook / eye. The collector below is in the perpendicular plane.
  b.torus(m,.032,.006,x,-.064,0);
 }
 finish(b);
}
function dialTexture(){
 const c=canvas(1024,1024),p=c.getContext('2d'),C=512;
 p.fillStyle='#f7f4eb';p.fillRect(0,0,1024,1024);
 const gr=p.createRadialGradient(C,480,40,C,C,510);if(gr){gr.addColorStop(0,'#fffff8');gr.addColorStop(.83,'#f7f4eb');gr.addColorStop(1,'#d9d3c3');p.fillStyle=gr;p.fillRect(0,0,1024,1024);}
 p.strokeStyle='#7a725e';p.lineWidth=2;p.beginPath();p.arc(C,C,474,0,TAU);p.stroke();
 for(let i=-16;i<=16;i++){
  const a=i*.0375,large=i%4===0,outer=441,inner=outer-(i===0?70:large?48:23);p.strokeStyle=i===0?'#9a3026':'#252c2c';p.lineWidth=i===0?9:large?5:2.5;
  p.beginPath();p.moveTo(C+Math.sin(a)*inner,C-Math.cos(a)*inner);p.lineTo(C+Math.sin(a)*outer,C-Math.cos(a)*outer);p.stroke();
 }
 p.fillStyle='#263131';p.font='bold 86px sans-serif';p.textAlign='center';p.textBaseline='middle';p.fillText('0',C,183);
 p.font='500 40px sans-serif';p.fillStyle='#685c47';p.fillText('GLEICHGEWICHT',C,755);
 return texture(c,true);
}
function gaugeSkin(parent,needle,m,glass){
 const g=root(parent,'Emaille-Zifferblatt mit Messinglünette'),b=new Batch(g);
 b.add(lathe([[0,-.049],[.281,-.049],[.322,-.035],[.335,-.013],[.335,.020],[.319,.041],[.303,.048],[.298,.029],[.299,.006],[0,.006]]),m,0,0,0,Math.PI/2);
 b.torus(m,.319,.010,0,0,.031);b.torus(m,.301,.0035,0,0,.041);
 finish(b);
 const face=part(g,new T.CircleGeometry(.299,80),new T.MeshPhysicalMaterial({map:dialTexture(),color:0xffffff,roughness:.38,metalness:0,clearcoat:.28,emissive:0xfff5e2,emissiveIntensity:.055}),'Zifferblatt 1024 × 1024',0,0,.009);
 const w=root(needle,'Brünierter Präzisionszeiger mit roter Spitze'),dark=new T.MeshPhysicalMaterial({color:0x18212a,metalness:.65,roughness:.26,clearcoat:.16}),red=new T.MeshStandardMaterial({color:0xb52b21,roughness:.34,metalness:.20});
 part(w,outline([[-.012,-.047],[-.020,.005],[-.010,.157],[-.004,.221],[.004,.221],[.010,.157],[.020,.005],[.012,-.047]],.007,.0015),dark,'Zeiger');
 part(w,outline([[-.005,.217],[0,.258],[.005,.217]],.008,.001),red,'Rote Zeigerspitze');
 part(w,new T.SphereGeometry(.034,24,12).scale(1,1,.30),m,'Messingkappe',0,0,.011);
 part(g,new T.CircleGeometry(.299,80),glass,'Gewölbte Schutzglasscheibe · Single-Pass',0,0,.049).renderOrder=3;
 return face;
}
function dish(parent,m){
 const g=root(parent,'Gedrehte Messingschale mit Bördelrand'),b=new Batch(g);
 b.add(lathe([[0,-.037],[.45,-.037],[.49,-.026],[.51,-.014],[.534,.009],[.553,.037],[.567,.058],[.573,.073],[.57,.084],[.562,.088],[.554,.084],[.55,.073],[.535,.049],[.516,.027],[.49,.009],[.44,-.004],[0,-.004]],80),m);
 b.torus(m,.563,.009,0,.076,0,Math.PI/2);
 b.torus(m,.477,.0045,0,-.024,0,Math.PI/2);
 finish(b);
}
function linkGeometry(halfLong,halfWidth,wire){
 // Oval toroidal link with true wire thickness along the normal.
 const g=new T.TorusGeometry(.022,wire,8,24);g.scale(halfWidth/.022,halfLong/.022,1);return g;
}
export function makeChainAssembly(pan,brass,vertical){
 const g=root(pan,'3-Strang-Messingketten · eine Geometrie'),geos=[],links=[],eyelets=[],collector=V(0,vertical-.112,0),wire=.0043;
 function ring(r,t,position,q){const gg=torus(r,t);gg.applyQuaternion(q);gg.translate(position.x,position.y,position.z);geos.push(gg);}
 // Collector ring in the y/z plane interlocks with the x/y beam hook.
 ring(.034,.006,collector,new T.Quaternion().setFromAxisAngle(V(0,1,0),Math.PI/2));
 for(let j=0;j<3;j++){
  // Two forward strands, one rear: no strand runs across the central numeral.
  const a=Math.PI/6+j*TAU/3,radial=V(Math.cos(a),0,Math.sin(a)),eye=radial.clone().multiplyScalar(.55);eye.y=.095;
  const eyeYaw=Math.atan2(-radial.z,radial.x);
  ring(.021,.0053,eye,new T.Quaternion().setFromAxisAngle(V(0,1,0),eyeYaw));
  const start=collector.clone().addScaledVector(radial,.009);start.y-=.030;
  const axis=eye.clone().sub(start).normalize(),end=eye.clone().addScaledVector(axis,-.033);
  const length=end.distanceTo(start),tangent=V(-radial.z,0,radial.x),normal=tangent.clone().cross(axis).normalize();
  // Last oval lies perpendicular to its radial rim eye and goes through
  // the opening. Choose first-link parity to cross the common collector.
  let n=Math.ceil(length/.050)+1;const oddStart=Math.abs(tangent.x)<Math.abs(normal.x);
  if(((n-1)%2===1)!==oddStart)n++;
  const step=length/(n-1),halfLong=step*.5+.0056;
  const rotation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(tangent,axis,normal));
  const row=[];
  for(let i=0;i<n;i++){
   const pos=start.clone().lerp(end,i/(n-1)),q=rotation.clone().multiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),((n-1-i)%2)*Math.PI/2));
   const geo=linkGeometry(halfLong,.016,wire);geo.applyQuaternion(q);geo.translate(pos.x,pos.y,pos.z);geos.push(geo);
   row.push({center:pos.toArray(),q:q.toArray(),halfLong,wire});
  }
  links.push(row);eyelets.push(eye.toArray());
 }
 const geometry=mergeGeometries(geos);geos.forEach(x=>x.dispose());
 const mesh=part(g,geometry,brass,'Alle drei Kettenstränge und vier Ösen');
 mesh.userData.chainLinks=links;mesh.userData.eyelets=eyelets;mesh.userData.collector=collector.toArray();return mesh;
}
function signs(g,a,target,hidden){
 const title=g.children.find(o=>o.isMesh&&o.material?.map&&Math.abs(o.position.y-2.55)<1e-6);
 if(title)hide(title,hidden);hide(a.board.mesh,hidden);hide(a.board.frame,hidden);
 const banner=root(g,'Tief gesetzte, überlappungsfreie Waagenbeschriftung');
 const plate=(w,h,x,y,bg,draw,name)=>{
  const c=canvas(2048,512),p=c.getContext('2d');p.fillStyle=bg;p.fillRect(0,0,2048,512);draw(p,2048,512);
  const o=part(banner,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture(c,true),toneMapped:false}),name,x,y,-.52);return o;
 };
 // Both plates sit below the old header, with a clear gap. The proportions
 // of the virtual text match the physical plate, preventing squeezed glyphs.
 const line=(p,W,H,value,y,size,color,physicalAspect)=>{p.save();p.scale(W/(H*physicalAspect),1);p.font='600 '+size+'px system-ui, sans-serif';p.textAlign='center';p.textBaseline='middle';p.fillStyle=color;p.fillText(value,H*physicalAspect/2,y,H*physicalAspect*.95);p.restore();};
 const top=plate(4.64,.195,0,2.625,'#203743',(p,W,H)=>line(p,W,H,'BALKENWAAGE',H*.50,H*.66,'#f9f6eb',4.64/.195),'BALKENWAAGE · Titel');
 const task=plate(4.64,.310,0,2.349,'#f7f3e9',(p,W,H)=>{
  line(p,W,H,'Lege Gewichte rechts auf die Schale, bis der Zeiger auf 0 steht.',H*.28,H*.30,'#23383d',4.64/.310);
  line(p,W,H,'Gewicht links = '+target+' Einheiten',H*.73,H*.32,'#394e50',4.64/.310);
  p.fillStyle='#b79a66';p.fillRect(0,H-8,W,8);
 },'Waagenauftrag · vollständiger Originaltext');
 // Preserve the original solved-status light/material; position is visual only.
 const led=g.children.find(o=>o.isMesh&&o.geometry.type==='SphereGeometry'&&Math.abs(o.position.y-2.56)<.001);
 if(led)led.position.set(2.18,2.625,-.475);
 return {top,task};
}
export function skinBalance({g,a,base,beam,gauge,needle,panes,suspensions,fixed,pieces,target,cy,yPan,span}){
 const hidden=new T.MeshBasicMaterial({visible:false}),m=balanceBrass(),glass=new T.MeshPhysicalMaterial({color:0xffffff,transparent:true,opacity:.22,roughness:.05,metalness:0,clearcoat:.95,clearcoatRoughness:.05,depthWrite:false,transmission:0,forceSinglePass:true});
 const mats=new Map([...new Set([target,...pieces.map(p=>p.value)])].map(v=>[v,castWeightMaterial(v)])),geo=weightGeometry();
 // Hide only materials, not Object3D visibility: the engine still uses the
 // original physical and picking meshes at exactly the original coordinates.
 hide(base,hidden);stand(base,m,.07);for(const child of beam.children.slice())hide(child,hidden);rocker(beam,m,span);
 for(const child of gauge.children.slice())hide(child,hidden);gaugeSkin(gauge,needle,m,glass);
 const chains=[];for(let i=0;i<panes.length;i++){for(const o of panes[i].children.slice())if(o!==fixed)hide(o,hidden);hide(suspensions[i],hidden);dish(panes[i],m);chains.push(makeChainAssembly(panes[i],m,cy-yPan));}
 skinWeight(fixed,target,hidden,mats,geo);for(const p of pieces)skinWeight(p.obj,p.value,hidden,mats,geo);
 const boards=signs(g,a,target,hidden);
 // These references expose only the render model for regression/geometry tests.
 return {chains,boards,brass:m,glass};
}
