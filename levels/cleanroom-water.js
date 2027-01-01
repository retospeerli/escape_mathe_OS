// Render-only vessel and instrumentation details for the tutorial water station.
import {T,V,text} from '../core/stations3d.js';
import {cleanMaterials,visualOnly,instrumentTag,INK} from '../core/cleanroom-visuals.js';
import {Batch} from './exam-architecture.js';

export function borosilicateShell(r,H,coating){
 // Closed double-wall profile: thickened base + rolled lip. No transmission.
 // Same envelope as the legacy cylindrical collider; no invisible wider carrier.
 const points=[
  [0,.006],[r-.032,.006],[r+.002,.013],[r+.013,.026],
  [r+.013,H-.023],[r+.020,H-.012],[r+.022,H-.004],
  [r+.011,H+.002],[r-.001,H-.010],[r-.004,H-.025],
  [r-.004,.032],[r-.022,.024],[0,.024]
 ].map(([x,y])=>new T.Vector2(x,y));
 const geo=new T.LatheGeometry(points,64);
 // Small formed pouring notch on front/back axis, within the original rim.
 const p=geo.attributes.position;for(let i=0;i<p.count;i++){
  const y=p.getY(i);if(y<H-.06)continue;
  const x=p.getX(i),z=p.getZ(i);if(z>=0)continue;
  const a=Math.atan2(x,-z),profile=Math.exp(-a*a/.028)*Math.max(0,(y-(H-.06))/.06);
  p.setY(i,y-.018*profile);
 }
 geo.computeVertexNormals();geo.computeBoundingBox();
 const shell=visualOnly(new T.Mesh(geo,coating));shell.renderOrder=4;return shell;
}
export function basinDetails(g,p){
 const M=cleanMaterials(),root=new T.Group();root.userData.noCollider=true;root.userData.ignoreRay=true;g.add(root);
 const b=new Batch(root);
 // Existing basin remains the solid. This shallow turned inset has a dark
 // drain opening, polished rim and twelve radial slits.
 b.torus(M.chrome,.272,.014,p.x,p.y+.008,p.z,Math.PI/2);
 b.cylinder(M.edge,.237,.009,p.x,p.y+.013,p.z,.237,0,0,64);
 b.cylinder(M.chrome,.067,.012,p.x,p.y+.021,p.z,.067,0,0,32);
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6,rad=.157;b.add(new T.BoxGeometry(.025,.011,.105),M.chrome,p.x+Math.sin(a)*rad,p.y+.020,p.z+Math.cos(a)*rad,0,a,0);
 }
 for(const m of b.finish())visualOnly(m);
}
export function waterTags(g,tap,drain){
 instrumentTag(g,'Wasserhahn',tap.p.x,.842,.70,.69,.13);
 instrumentTag(g,'Ausguss',drain.p.x,.842,.30,.59,.13);
 instrumentTag(g,'Tariert',1.63,.842,.71,.46,.115);
 instrumentTag(g,'Ablass',2.05,.842,.56,.39,.115);
}
