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
export function litreGraduations(capacity,H){return Array.from({length:capacity/200+1},(_,j)=>({ml:j*200,height:.014+(H-.014)*j*200/capacity,major:j%5===0}));}
export function litrePrint(r,H,capacity,caption){
 const c=document.createElement('canvas');c.width=2048;c.height=Math.round(c.width*H/(2.5*(r+.019)));const p=c.getContext('2d'),W=c.width,Y=c.height;
 p.clearRect(0,0,W,Y);
 const litres=capacity/1000,axis=.79*W,fs=Math.min(W*.045,Y/litres*.45);
 p.font='bold '+Math.round(fs)+'px Arial, sans-serif';p.textAlign='right';p.textBaseline='middle';
 // Markings sit at the exact animated fill heights; 0.2-l subdivisions.
 for(const mark of litreGraduations(capacity,H).slice(0,-1)){
  const {ml,major}=mark,y=(1-mark.height/H)*Y;
  p.fillStyle=major?'#164c61':'#376a79';const length=W*(major?.109:.054);
  p.fillRect(axis-length,y-(major?3:2),length,major?6:4);
  if(major&&ml>0){p.fillStyle='#123d50';p.fillText(String(ml/1000),axis-W*.128,y);}
 }
 p.fillStyle='#164c61';p.fillRect(axis-W*.109,5,W*.109,6);
 p.fillStyle='#123d50';p.textBaseline='top';p.fillText(String(litres),axis-W*.128,8);
 // Capacity badge on the same glass arc, clearly separated from the ruler.
 p.save();p.translate(W*.265,Y*.54);
 const bw=W*.31,bh=Math.min(Y*.26,W*.13);
 p.fillStyle='#e7faff';p.strokeStyle='#07889c';p.lineWidth=7;p.beginPath();
 if(p.roundRect)p.roundRect(-bw/2,-bh/2,bw,bh,bh*.18);else p.rect(-bw/2,-bh/2,bw,bh);
 p.fill();p.stroke();p.fillStyle='#075269';p.textAlign='center';p.textBaseline='middle';p.font='bold '+Math.round(bh*.64)+'px Arial, sans-serif';p.fillText(caption,0,0,bw*.86);p.restore();
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
 const mesh=visualOnly(new T.Mesh(new T.CylinderGeometry(r+.019,r+.019,H,64,1,true,-1.25,2.5),new T.MeshBasicMaterial({map:tex,transparent:true,side:T.FrontSide,depthWrite:false,toneMapped:false,forceSinglePass:true})));
 mesh.position.y=H/2;mesh.renderOrder=6;mesh.name='Kalibrierte Liter-Skala '+caption;mesh.userData.litres=litres;return mesh;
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
