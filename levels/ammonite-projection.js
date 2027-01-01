import * as T from '../vendor/three.module.min.js';
import {FIB_TILES,arcPoint} from './figurative-maths.js';
import {decor,glow} from './hologram-visuals.js';

// The supplied diagram: eight squares, reflected to the orientation of the
// original picture. All arcs remain exact tangent quarter circles in 2D.
export const AMMONITE_COLORS=Object.freeze([0xffffff,0xf8fafc,0xe990ee,0x8295ff,0x22d3ee,0xa3e635,0xfbbf24,0xf87171]);
export const AMMONITE_DEFAULTS=Object.freeze({scale:.90,rotation:-175,x:-.15,y:.115,boxes:true});
export const AMMONITE_TILES=FIB_TILES.slice(0,8).map((tile,i)=>({...tile,color:AMMONITE_COLORS[i]}));
const WIDTH=34,GRID=64,TAU=2*Math.PI;
const normalized=(x,y)=>[(x+.35)/WIDTH,-(y-.25)/WIDTH];
function pathSquare(t){const p=[[t.x,t.y],[t.x,t.y+t.s],[t.x+t.s,t.y+t.s],[t.x+t.s,t.y],[t.x,t.y]],path=[];const n=Math.max(5,t.s*5);for(let e=0;e<4;e++)for(let j=0;j<n;j++){const f=j/n;path.push(normalized(p[e][0]*(1-f)+p[e+1][0]*f,p[e][1]*(1-f)+p[e+1][1]*f));}path.push(normalized(...p[4]));return path;}
const squarePaths=AMMONITE_TILES.map(pathSquare);
const spiralPath=AMMONITE_TILES.flatMap((t,i)=>{const n=Math.max(10,t.s*8);return Array.from({length:n+1},(_,j)=>normalized(...arcPoint(t,j/n))).slice(i?1:0);});

// Orthographic ray/triangle intersections in model space. A uniform grid
// indexes the real GLB triangles once, not a schematic ellipsoid. Subsequent
// adjustments intersect only the local bin. Rays with no hit return NaN.
export function shellSurface(root){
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
export function createAmmoniteOverlay(model){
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
