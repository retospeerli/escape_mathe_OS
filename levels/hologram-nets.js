// Geometrische Netze: jede Fläche behält ihre exakte Grösse beim Falten.
// Aus den Kanten des konvexen Körpers werden alle nicht überlappenden
// Spannbäume erzeugt und bis auf ebene Kongruenz (auch Spiegelung) dedupliziert.
import * as T from '../vendor/three.module.min.js';
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const EPS=1e-6;
export const BODY_NAMES={cube:'Würfel',cuboid:'Quader',prism:'Dreiecksprisma',pyramid:'Quadratische Pyramide',tetra:'Tetraeder',cylinder:'Zylinder',cone:'Kegel',sphere:'Kugel'};
export const POLYHEDRA={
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
export function getNetModels(kind){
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
export function polyGeometry(kind){
 const d=POLYHEDRA[kind],pos=[];
 for(const face of frames(d).faces)for(let i=1;i<face.indices.length-1;i++)for(const j of [face.indices[0],face.indices[i],face.indices[i+1]])pos.push(...d.vertices[j]);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();return g;
}
export function foldNet(model,faceFactory){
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
