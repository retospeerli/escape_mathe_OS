// Exakte Konvexprismen-Kollision (SAT). Alle übrigen Körper behalten ihre
// bisherige konservative Box-/Voxelphysik. Auch der Verschiebeweg wird geprüft.
import * as T from '../vendor/three.module.min.js';
const EPS=1e-6,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export function prismFor(node,polygon,height){
 const n=polygon.length,vertices=[...polygon.map(([x,z])=>V(x,-height/2,z)),...polygon.map(([x,z])=>V(x,height/2,z))].map(p=>p.applyMatrix4(node.matrixWorld));
 const edges=[vertices[n].clone().sub(vertices[0]).normalize()],normals=[edges[0].clone()];
 for(let i=0;i<n;i++){const e=vertices[(i+1)%n].clone().sub(vertices[i]).normalize();edges.push(e);normals.push(e.clone().cross(edges[0]).normalize());}
 return {vertices,edges,normals};
}
function shape(b){
 if(b.convex)return b.convex;
 const vertices=[];for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])vertices.push(V(x,y,z));
 const axes=[V(1,0,0),V(0,1,0),V(0,0,1)];return {vertices,edges:axes,normals:axes};
}
function axes(a,b){
 const out=[...a.normals,...b.normals];
 for(const x of a.edges)for(const y of b.edges){const n=x.clone().cross(y);if(n.lengthSq()>1e-12)out.push(n.normalize());}
 return out;
}
function project(vertices,n){let low=Infinity,high=-Infinity;for(const p of vertices){const d=p.dot(n);low=Math.min(low,d);high=Math.max(high,d);}return [low,high];}
export function copyBounds(b,delta=V()){
 const c=b.clone().translate(delta);if(b.convex)c.convex={...b.convex,vertices:b.convex.vertices.map(v=>v.clone().add(delta))};return c;
}
export function translateBounds(b,delta){b.translate(delta);if(b.convex)b.convex.vertices.forEach(v=>v.add(delta));return b;}
export function convexOverlap(aa,bb){
 const a=shape(aa),b=shape(bb);return axes(a,b).every(n=>{const [al,ah]=project(a.vertices,n),[bl,bh]=project(b.vertices,n);return ah>bl+EPS&&bh>al+EPS;});
}
// Erster Kollisionspunkt einer achsenparallelen Translation, falls vorhanden.
// Projektionen sind linear in t: Schnitt der offenen Überlappungsintervalle.
export function convexSweep(aa,bb,axis,amount){
 if(!amount)return amount;
 const a=shape(aa),b=shape(bb),delta=V();delta[axis]=amount;
 let enter=-Infinity,exit=Infinity;
 for(const n of axes(a,b)){
  const [al,ah]=project(a.vertices,n),[bl,bh]=project(b.vertices,n),s=delta.dot(n);
  if(Math.abs(s)<EPS){if(ah<=bl+EPS||bh<=al+EPS)return amount;continue;}
  const lo=(bl-ah+EPS)/s,hi=(bh-al-EPS)/s;
  enter=Math.max(enter,Math.min(lo,hi));exit=Math.min(exit,Math.max(lo,hi));
  if(enter>=exit)return amount;
 }
 if(exit<=0||enter>=1)return amount;
 if(enter<0&&exit>0)return 0; // bereits ineinander: nicht weiter hineinfahren
 return amount*Math.max(0,enter);
}
