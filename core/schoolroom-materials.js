// Shared warm classroom surfaces, generated once, no external assets/build step.
import * as T from '../vendor/three.module.min.js';
const cache=new Map(),envs=new WeakMap(),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const hash=(x,y)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;};
function noise(x,y,p){let i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);const f=(x,y)=>hash((x%p+p)%p,(y%p+p)%p);return (f(i,j)*(1-a)+f(i+1,j)*a)*(1-b)+(f(i,j+1)*(1-a)+f(i+1,j+1)*a)*b;}
function texture(size,data,srgb=false){const c=document.createElement('canvas');c.width=c.height=size;const p=c.getContext('2d'),im=p.createImageData(size,size);if(im){im.data.set(data);p.putImageData(im,0,0);}const t=new T.CanvasTexture(c);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t;}
const PALETTE={floor:[181,137,88,.38],wall:[236,231,221,.86],work:[70,76,84,.34],beech:[176,127,79,.48],door:[161,110,65,.42],ceiling:[227,224,216,.90],steel:[167,165,158,.22],dark:[64,57,50,.55]};
export function schoolMaps(kind,size=512){
 const key=kind+size;if(cache.has(key))return cache.get(key);const [R,G,B,roughness]=PALETTE[kind];
 const h=new Float32Array(size*size),col=new Uint8ClampedArray(size*size*4),norm=new Uint8ClampedArray(col.length),rough=new Uint8ClampedArray(col.length),ao=new Uint8ClampedArray(col.length);
 const wood=['floor','beech','door'].includes(kind);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size,n=noise(u*8,v*8,8)*.36+noise(u*32,v*32,32)*.29+noise(u*128,v*128,128)*.20+hash(x,y)*.15;
  let shade=.96+(n-.5)*.10,relief=n*.16,seam=0;
  if(wood){
   // Staggered longitudinal hardwood staves, continuous fine fibre structure.
   const row=kind==='floor'?Math.floor(v*9):0,vy=kind==='floor'?v*9-row:v,offset=kind==='floor'?hash(row,19):0,ux=u*2+offset,plank=Math.floor(ux),px=ux-plank;
   const long=noise(u*3,v*96,128),grain=Math.sin(v*TAU*210+long*9+Math.sin(u*TAU*2.2)*2.4),grain2=Math.sin(v*TAU*65+noise(u*4,v*14,16)*9);
   seam=kind==='floor'?Math.max(1-clamp(Math.min(vy,1-vy)*size/9/2.1),1-clamp(Math.min(px,1-px)*size/2/2.0)):0;
   shade=.97+(hash(row,plank)-.5)*(kind==='floor'?.16:.045)+grain*.034+grain2*.035+(long-.5)*.12-seam*.25;
   relief=.11*n+.035*grain+.025*grain2-seam*.24;
  }else if(kind==='ceiling'){const f=Math.min(x,size-x,y,size-y);seam=1-clamp(f/2);shade-=seam*.19;relief-=seam*.18;}
  else if(kind==='steel'){relief+=Math.sin(v*TAU*135)*.022;shade+=.018*Math.sin(v*TAU*135);}
  const i=(y*size+x)*4;h[y*size+x]=relief;
  col[i]=R*shade;col[i+1]=G*shade;col[i+2]=B*shade;for(let k=0;k<3;k++){rough[i+k]=255*clamp(roughness+(n-.5)*.065+seam*.13);ao[i+k]=255*(1-seam*.48);}col[i+3]=rough[i+3]=ao[i+3]=255;
 }
 const at=(x,y)=>h[((y+size)%size)*size+(x+size)%size];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const dx=at(x+1,y-1)+2*at(x+1,y)+at(x+1,y+1)-at(x-1,y-1)-2*at(x-1,y)-at(x-1,y+1),dy=at(x-1,y+1)+2*at(x,y+1)+at(x+1,y+1)-at(x-1,y-1)-2*at(x,y-1)-at(x+1,y-1);const strength=wood?.75:kind==='work'?.28:.48,l=Math.hypot(dx*strength,dy*strength,1),i=(y*size+x)*4;norm[i]=127.5*(1-dx*strength/l);norm[i+1]=127.5*(1-dy*strength/l);norm[i+2]=127.5*(1+1/l);norm[i+3]=255;}
 const result={map:texture(size,col,true),normalMap:texture(size,norm),roughnessMap:texture(size,rough),aoMap:texture(size,ao)};cache.set(key,result);return result;
}
const TAU=Math.PI*2;
export function schoolMaterial(kind,size=512,repeat=[1,1]){
 const params={color:0xffffff,metalness:kind==='steel'?.88:kind==='work'?.055:0,roughness:1,aoMapIntensity:.8,normalScale:new T.Vector2(.65,.65),envMapIntensity:kind==='steel'?1:kind==='floor'?.7:.38};
 const m=kind==='work'?new T.MeshPhysicalMaterial({...params,clearcoat:.25,clearcoatRoughness:.34}):new T.MeshStandardMaterial(params);
 for(const [k,t] of Object.entries(schoolMaps(kind,size))){m[k]=t.clone();m[k].repeat.set(...repeat);if(kind==='door'){m[k].center.set(.5,.5);m[k].rotation=Math.PI/2;}m[k].needsUpdate=true;}return m;
}
export function schoolEnvironment(renderer){
 if(!renderer?.isWebGLRenderer)return null;if(envs.has(renderer))return envs.get(renderer);
 const c=document.createElement('canvas');c.width=1024;c.height=512;const p=c.getContext('2d'),g=p.createLinearGradient(0,0,0,512);
 g.addColorStop(0,'#dad6c9');g.addColorStop(.24,'#e3ded2');g.addColorStop(.49,'#c2b8a5');g.addColorStop(.73,'#897254');g.addColorStop(1,'#6d563d');p.fillStyle=g;p.fillRect(0,0,1024,512);
 for(let i=0;i<3;i++){p.fillStyle='#f7ebd4';p.fillRect(35+i*325,55,208,31);}for(let i=0;i<5;i++){p.fillStyle='#e9f6ff';p.fillRect(185+i*54,145,48,81);p.fillStyle='#afc6cf';p.fillRect(185+i*54,208,48,18);}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.mapping=T.EquirectangularReflectionMapping;const gen=new T.PMREMGenerator(renderer);gen.compileEquirectangularShader();const result=gen.fromEquirectangular(t);gen.dispose();t.dispose();envs.set(renderer,result);return result;
}
// Original user photograph, no tint, tone mapping or fog. Loaded once.
export const WINDOW_PANORAMA_URL='./assets/window-panorama.jpg';
let exterior,panoramaReady;
export function windowView(){
 if(exterior)return exterior;
 const c=document.createElement('canvas');c.width=2;c.height=2;
 const p=c.getContext('2d');p.fillStyle='#b6cfe1';p.fillRect(0,0,2,2);
 exterior=new T.CanvasTexture(c);exterior.colorSpace=T.SRGBColorSpace;exterior.anisotropy=8;
 // Browser only. Mock/headless DOM still constructs all geometry offline.
 if(typeof document.createElementNS==='function'&&typeof Image!=='undefined'){
  panoramaReady=new Promise(resolve=>{
   new T.TextureLoader().load(WINDOW_PANORAMA_URL,t=>{
    exterior.image=t.image;exterior.needsUpdate=true;t.dispose();resolve(true);
   },undefined,()=>{console.warn('Fensterpanorama konnte nicht geladen werden',WINDOW_PANORAMA_URL);resolve(false);});
  });
 }
 return exterior;
}
export function preloadWindowPanorama(){windowView();return panoramaReady||Promise.resolve(false);}
export function panoramaBackdrop(xWall,span,zCenter=0){
 // Near edge 8 m outside the wall, slightly curved at the edges. Native
 // 1920:1152 aspect and identical UVs over the entire photograph.
 const width=span+34,height=width*1152/1920,depth=8,curve=.65,segments=32;
 const coords=[],uv=[],indices=[];
 for(let i=0;i<=segments;i++){
  const u=i/segments,zz=zCenter+width*(.5-u),xx=xWall-depth-curve*(2*u-1)**2;
  for(let v=0;v<=1;v++){coords.push(xx,3.0+(v-.5)*height,zz);uv.push(u,v);}
  if(i<segments){const j=i*2;indices.push(j,j+2,j+1,j+2,j+3,j+1);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(coords,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
 const m=new T.MeshBasicMaterial({map:windowView(),color:0xffffff,toneMapped:false,fog:false,side:T.DoubleSide});
 const o=new T.Mesh(g,m);o.name='Ägerisee · Originalfoto 8 m hinter Fensterfront';o.castShadow=false;o.userData.noCollider=true;o.userData.ignoreRay=true;o.updateMatrix();o.matrixAutoUpdate=false;return o;
}
