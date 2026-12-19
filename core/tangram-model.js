// Klassisches Tangram: sieben konvexe Teile, Gesamtfläche 16 Rasterquadrate.
// Die Umrisse werden als Vereinigungsfläche modelliert. Die Zerlegung ist
// KEIN Lösungsschlüssel: jeder geometrisch passende Platz ist zulässig.
const signed=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0];},0)/2;
const ccw=p=>signed(p)<0?[...p].reverse():p;
export const area=p=>Math.abs(signed(p));
export const TANGRAM_PARTS=[
 {id:'large1',color:0xe85d45,poly:[[0,0],[4,0],[2,2]]},
 {id:'large2',color:0x408de1,poly:[[0,0],[2,2],[0,4]]},
 {id:'medium',color:0xf3c74d,poly:[[4,4],[2,4],[4,2]]},
 {id:'small1',color:0x36b87c,poly:[[4,0],[4,2],[3,1]]},
 {id:'square',color:0x9a6edc,poly:[[3,1],[4,2],[3,3],[2,2]]},
 {id:'small2',color:0xef993c,poly:[[2,2],[3,3],[1,3]]},
 {id:'parallelogram',color:0x39c0c9,poly:[[0,4],[2,4],[3,3],[1,3]]}
].map(p=>({...p,poly:ccw(p.poly)}));
const initial=TANGRAM_PARTS.map(p=>p.poly);
const copy=p=>p.map(q=>[...q]);
export const FIGURES={
 square:{name:'Quadrat',polys:initial.map(copy)},
 wing:{name:'Flügel',polys:initial.map((p,i)=>i===0?[[0,0],[0,4],[-2,2]]:copy(p)).map(ccw)},
 step:{name:'Stufenfigur',polys:initial.map((p,i)=>i===2?[[0,0],[2,0],[2,-2]]:copy(p)).map(ccw)},
 cat:{name:'Katze',polys:[[[2,7],[2,3],[0,5]],[[2,7],[4,5],[2,3]],[[4,7],[4,5],[2,7]],[[1,0],[1,2],[2,1]],[[1,2],[2,3],[3,2],[2,1]],[[2,1],[3,2],[3,0]],[[7,6],[5,6],[4,7],[6,7]]].map(ccw)},
 bird:{name:'Vogel',polys:[[[2,5],[2,9],[4,7]],[[4,9],[6,7],[4,5]],[[2,2],[2,0],[0,2]],[[4,7],[4,5],[3,6]],[[2,5],[3,6],[4,5],[3,4]],[[3,2],[2,1],[2,3]],[[3,2],[3,4],[2,5],[2,3]]].map(ccw)}
};
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
export function intersection(subject,clip){
 let out=ccw(subject);for(let i=0;i<clip.length&&out.length;i++){
  const a=clip[i],b=clip[(i+1)%clip.length],input=out;out=[];
  for(let j=0;j<input.length;j++){
   const p=input[j],q=input[(j+1)%input.length],d=cross(a,b,p),e=cross(a,b,q),inside=d>=-1e-9,next=e>=-1e-9;
   if(inside)out.push(p);
   if(inside!==next){const t=d/(d-e);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}
  }
 }return out;
}
export const overlap=(a,b)=>area(intersection(a,ccw(b)));
export function fits(poly,figure,placed=[]){
 return Math.abs(figure.reduce((sum,p)=>sum+overlap(poly,p),0)-area(poly))<1e-5&&placed.every(p=>overlap(poly,p)<1e-5);
}
export const shapeBounds=polys=>{const pts=polys.flat();return {minX:Math.min(...pts.map(p=>p[0])),maxX:Math.max(...pts.map(p=>p[0])),minZ:Math.min(...pts.map(p=>p[1])),maxZ:Math.max(...pts.map(p=>p[1]))};};
export function outline(polys){
 // Teilkanten an sämtlichen Eckpunkten auftrennen, gemeinsame Kanten entfernen.
 const points=polys.flat(),segments=new Map(),key=p=>p.map(x=>Math.round(x*1e6)).join(',');
 for(const poly of polys)for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],dx=b[0]-a[0],dz=b[1]-a[1],len=dx*dx+dz*dz;
  const t=[0,1,...points.filter(p=>Math.abs(cross(a,b,p))<1e-8).map(p=>((p[0]-a[0])*dx+(p[1]-a[1])*dz)/len).filter(t=>t>1e-8&&t<1-1e-8)].sort((a,b)=>a-b);
  for(let j=1;j<t.length;j++){if(t[j]-t[j-1]<1e-8)continue;const p=[a[0]+dx*t[j-1],a[1]+dz*t[j-1]],q=[a[0]+dx*t[j],a[1]+dz*t[j]],k=[key(p),key(q)].sort().join('|');if(segments.has(k))segments.delete(k);else segments.set(k,[p,q]);}
 }
 return [...segments.values()];
}

// Magnetischer Kantenfang, ausschliesslich an sichtbaren Rand-/Teil-Kanten.
// Eine Ecke darf auf einer beliebigen Stelle einer Kante liegen. Parallele
// Kanten können so auch ohne deckungsgleiche Eckpunkte einrasten.
export function magneticShifts(poly,edges,offset=[0,0],radius=.63){
 const unique=new Map(),pEdges=poly.map((p,i)=>[p,poly[(i+1)%poly.length]]);
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
 const project=(p,a,b)=>{
  const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy;
  const t=l?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l)):0;
  return [a[0]+t*dx,a[1]+t*dy];
 };
 // Bei geometrisch möglicher freier Belegung wird die nächstliegende
 // Kantenposition bevorzugt; Raster und freie Lage bleiben als Alternativen.
 const add=(v,kind)=>{
  const distance=Math.hypot(...v);if(distance>radius)return;
  const key=v.map(n=>Math.round(n*1e7)).join(',');
  const rank=kind==='vertex'?0:kind==='edge'?.08:kind==='grid'?.27:.45;
  const score=distance+rank;const old=unique.get(key);
  if(!old||score<old.score)unique.set(key,{shift:v,distance,score,kind});
 };
 add([0,0],'free');
 for(const a of poly){
  for(const [b,c] of edges){
   add(sub(b,a),'vertex');add(sub(c,a),'vertex');
   add(sub(project(a,b,c),a),'edge');
  }
  for(const step of [1,.5]){
   const snap=a.map((v,i)=>Math.round((v+offset[i])/step)*step-offset[i]-v);
   add(snap,'grid');add([snap[0],0],'grid');add([0,snap[1]],'grid');
  }
 }
 for(const [a,b] of edges)for(const q of [a,b])for(const [p,r] of pEdges)add(sub(q,project(q,p,r)),'edge');
 // Exakt passende Ausgangslagen nicht durch eine kleine zusätzliche
 // Rasterbewegung stören. Sonst wirkt der Magnet bis zum gewählten Radius.
 return [...unique.values()].sort((a,b)=>a.score-b.score||a.distance-b.distance);
}
