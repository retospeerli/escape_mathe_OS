import * as T from '../vendor/three.module.min.js';
import {PIECES,normalize,dimensions,translated} from '../core/soma-model.js';
const P=Object.fromEntries(PIECES.map(p=>[p.id,p]));
export function disposeGroup(group){group.traverse(o=>{o.geometry?.dispose();if(o.material){o.material.map?.dispose();o.material.dispose()}});group.clear()}
// Kleine Schattenfugen zwischen Einheitswürfeln lassen die Form sichtbar.
export function pieceMesh(id,cells,size=1,opts={}){
 const group=new T.Group();group.userData.part=id;
 for(const c of cells){
  const geom=new T.BoxGeometry(size*.973,size*.973,size*.973);
  const m=new T.MeshStandardMaterial({color:opts.color??P[id].color,roughness:.66,metalness:.02,transparent:!!opts.ghost,opacity:opts.ghost?.42:1,depthWrite:!opts.ghost});
  const cube=new T.Mesh(geom,m);cube.position.set(c[0]*size,c[1]*size,c[2]*size);cube.castShadow=!opts.ghost;cube.receiveShadow=true;group.add(cube);
  const e=new T.LineSegments(new T.EdgesGeometry(geom),new T.LineBasicMaterial({color:opts.edge??(id==='black'?0x6f7f8b:0x15232a),transparent:true,opacity:opts.ghost?.94:.52,depthTest:!opts.ghost}));if(opts.ghost)e.renderOrder=12;cube.add(e)
 }
 return group
}
export function cage(size,color=0x81c7c3){
 const g=new T.Group(),points=[];
 // 3 × 3 × 3 Gitter, Kanten und innere Rasterebenen.
 for(let a=0;a<=3;a++)for(let b=0;b<=3;b++){
  const v=(a-1.5)*size,w=(b-1.5)*size;
  if(a===0||a===3||b===0||b===3){
   points.push(-1.5*size,a*size,w,1.5*size,a*size,w);
   points.push(v,0,w,v,3*size,w);
   points.push(v,a*size,-1.5*size,v,a*size,1.5*size);
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));const lines=new T.LineSegments(geo,new T.LineBasicMaterial({color,transparent:true,opacity:.52,depthWrite:false}));g.add(lines);return g
}
export const cubePosition=(anchor,size=1)=>[(anchor[0]-1)*size,(anchor[1]+.5)*size,(anchor[2]-1)*size];
// Das grosse Modell steht tatsächlich auf dem Arbeitstisch. Die Arbeitsansicht
// nutzt dieselben Platzierungsdaten, sodass die Darstellung im Raum synchron bleibt.
export function roomSoma(state,scale=.60){
 const root=new T.Group(),grid=cage(scale,0x327b82),parts=new T.Group();root.add(grid,parts);
 const positions=[[-2.75,0,1.75],[-2.75,0,0],[-2.75,0,-1.75],[2.75,0,1.75],[2.75,0,0],[2.75,0,-1.75],[0,0,-2.0]];
 function update(){
  disposeGroup(parts);
  PIECES.forEach((p,i)=>{
   const pos=state.placements[p.id];
   if(pos){const mesh=pieceMesh(p.id,pos.cells,scale);mesh.position.set(...cubePosition(pos.anchor,scale));parts.add(mesh)}
   else{const cells=normalize(p.cells);const d=dimensions(cells),s=scale,mesh=pieceMesh(p.id,cells,s);mesh.position.set(positions[i][0]-(d[0]-1)*s/2,s/2,positions[i][2]-(d[2]-1)*s/2);parts.add(mesh)}
  })
 }
 update();return {root,update};
}
