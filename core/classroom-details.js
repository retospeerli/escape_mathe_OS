// Architectural render geometry. Original physical tabletop/door/wall
// meshes remain intact and are not moved; new detail is non-interactive.
import * as T from '../vendor/three.module.min.js';
const pi=Math.PI;
export function profile(w,h,d,r=.012){
 r=Math.max(.001,Math.min(r,w/5,h/5));const x=-w/2,y=-h/2,s=new T.Shape();
 s.moveTo(x+r,y);s.lineTo(-x-r,y);s.quadraticCurveTo(-x,y,-x,y+r);
 s.lineTo(-x,-y-r);s.quadraticCurveTo(-x,-y,-x-r,-y);s.lineTo(x+r,-y);
 s.quadraticCurveTo(x,-y,x,-y-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
 const bevel=Math.min(.004,d*.15,r*.45);
 const g=new T.ExtrudeGeometry(s,{depth:d-2*bevel,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1,steps:1,curveSegments:4});
 g.translate(0,0,-d/2+bevel);
 // Face UV in normalized physical dimensions; edge UVs can repeat.
 const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;
 for(let i=0;i<p.count;i++)if(Math.abs(n.getZ(i))>.85)u.setXY(i,p.getX(i)/w+.5,p.getY(i)/h+.5);
 return g;
}
export function trim(b,m,w,h,d,x,y,z,rx=0,ry=0,rz=0,r=.011){
 return b.add(profile(w,h,d,r),m,x,y,z,rx,ry,rz);
}
export function steelBench(b,M,w,d,top,z=0){
 // 25 mm HPL slab including a soft black ABS edge, bolted round steel frame.
 trim(b,M.edge,w,d,.0245,0,top-.013,z,-pi/2,0,0,.024);
 trim(b,M.work??M.schoolTop,w-.012,d-.012,.018,0,top-.009,z,-pi/2,0,0,.022);
 const foot=M.edge??M.schoolEdge,steel=M.steel??M.chrome,chrome=M.chrome,xx=w/2-.17,zz=d/2-.13;
 for(const side of [-1,1]){
  const x=side*xx;
  // Continuous U-frame; path bends rather than using squared timber posts.
  b.pipe(steel,[[x,.034,z-zz],[x,top-.14,z-zz],[x,top-.055,z-zz+.065],[x,top-.055,z+zz-.065],[x,top-.14,z+zz],[x,.034,z+zz]],.025);
  for(const k of [-1,1]){
   b.cylinder(foot,.042,.026,x,.014,z+k*zz,.044,0,0,20);
   b.cylinder(chrome,.015,.014,x,top-.038,z+k*zz, .015,0,0,12);
   b.cylinder(steel,.048,.012,x,top-.048,z+k*zz,.048);
  }
 }
 b.pipe(steel,[[-xx,top-.24,z-zz],[-xx+.07,top-.28,z-zz],[xx-.07,top-.28,z-zz],[xx,top-.24,z-zz]],.020);
}
export function aluminiumHandle(b,M,x,y,z,turn=0){
 const steel=M.chrome??M.steel;
 b.cylinder(steel,.042,.017,x,y,z,.042,pi/2);
 b.pipe(steel,[[x,y,z+.009],[x,y,z+.080],[x+.025*Math.cos(turn),y+.025*Math.sin(turn),z+.093],[x+.155*Math.cos(turn),y+.155*Math.sin(turn),z+.093],[x+.16*Math.cos(turn),y+.16*Math.sin(turn),z+.08]],.014);
}
export function doorDetails(b,M,w,h,center,ledMaterial){
 const c=center,steel=M.chrome,edge=M.edge;
 trim(b,M.door,w,h,.205,c,h/2,0,0,0,0,.024);
 trim(b,M.door,w-.025,h-.025,.018,c,h/2,.104,0,0,0,.018);
 for(const y of [.56,h*.5,h-.57]){
  b.cylinder(steel,.043,.21,.075,y,.119,.043,0,0,24);
  for(const off of [-.065,.065])b.torus(edge,.043,.003,.075,y+off,.119,pi/2);
  trim(b,steel,.07,.13,.013,.125,y,.116,0,0,0,.006);
 }
 const x=w-.27,y=1.63;
 aluminiumHandle(b,M,x,y,.127,pi);
 b.cylinder(steel,.041,.012,x,y-.19,.136,.041,pi/2);
 trim(b,edge,.015,.045,.007,x,y-.19,.145,0,0,0,.004);
 b.cylinder(steel,.025,.012,x,y+.22,.134,.025,pi/2);
 b.cylinder(ledMaterial,.014,.008,x,y+.22,.144,.014,pi/2);
}
