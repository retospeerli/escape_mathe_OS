import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.min.js';
import {makeFlatFigure,circleRollSegments,ROLL_DIAMETER_COLORS,ROLL_REMAINDER_COLOR,POLYGONS,PLANAR_NAMES,polygonMetrics,circleRoll,pythagoreanCells,altitudeGeometry,thalesPoint,drawPlanarFrame} from '../levels/planar-holograms.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' ≠ '+b);
test('Gleich lange Seiten haben dieselbe Farbgruppe, gleich grosse Winkel dieselbe Winkelgruppe',()=>{
 for(const [kind,pts] of Object.entries(POLYGONS)){
  const m=polygonMetrics(pts);near(m.angles.reduce((a,b)=>a+b,0),(pts.length-2)*Math.PI);assert.ok(m.area>0);
  for(let i=0;i<pts.length;i++)for(let j=0;j<pts.length;j++){
   assert.equal(m.edgeGroups[i]===m.edgeGroups[j],Math.abs(m.lengths[i]-m.lengths[j])<1e-6);
   assert.equal(m.angleGroups[i]===m.angleGroups[j],Math.abs(m.angles[i]-m.angles[j])<1e-6);
  }
 }
 assert.equal(new Set(polygonMetrics(POLYGONS.square).edgeGroups).size,1);
 assert.equal(new Set(polygonMetrics(POLYGONS.rectangle).edgeGroups).size,2);
 assert.equal(new Set(polygonMetrics(POLYGONS.equilateral).angleGroups).size,1);
 assert.equal(new Set(polygonMetrics(POLYGONS.quadrilateral).edgeGroups).size,4);
});
test('Kreis rollt schlupffrei, Umfang entspricht π Durchmessern',()=>{
 for(let i=0;i<=100;i++){const theta=2*Math.PI*i/100;near(circleRoll(3,theta).distance,3*theta);}
 near(circleRoll(3,2*Math.PI).distance/6,Math.PI);
});
test('Pythagoras: 3²+4² = 5² und alle Einheitsquadrate bleiben gleich gross',()=>{
 const sets=pythagoreanCells();assert.deepEqual(sets.map(s=>s.cells.length),[9,16,25]);
 const area=pts=>Math.abs(pts.reduce((s,p,i)=>s+p[0]*pts[(i+1)%pts.length][1]-p[1]*pts[(i+1)%pts.length][0],0))/2;
 for(const s of sets)for(const cell of s.cells)near(area(cell),1);
});
test('Höhensatz h²=pq; rechter Winkel an der Spitze; Thales gilt auf allen Zwischenpositionen',()=>{
 const {p,q,h,triangle:[a,b,c]}=altitudeGeometry();near(h*h,p*q);near((a[0]-c[0])*(b[0]-c[0])+(a[1]-c[1])*(b[1]-c[1]),0);
 for(let i=1;i<100;i++){const [x,y]=thalesPoint(i*Math.PI/100,4);near((x+4)*(x-4)+y*y,0);}
});
test('Alle zehn Animationen durchlaufen sämtliche Phasen mit endlichen geometrischen Koordinaten',()=>{
 const c=new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:(...args)=>{for(const v of args)if(typeof v==='number')assert.ok(Number.isFinite(v),String(k));}});
 for(const kind of Object.keys(PLANAR_NAMES))for(let t=0;t<=22;t+=.25)drawPlanarFrame(c,1600,1000,kind,t);
});

test('Alle zehn Greiffiguren sind echte konturgenaue 2D-Meshes ohne Dicke, Rechteckträger oder Texturebene',()=>{
 for(const kind of Object.keys(PLANAR_NAMES)){
  const face=makeFlatFigure(kind),g=face.geometry,vertices=g.getAttribute('position');
  assert.equal(g.type,'ShapeGeometry');assert.equal(face.children.length,0);
  assert.equal(face.material.map,null);assert.equal(face.material.side,T.DoubleSide);
  assert.equal(g.boundingBox.min.z,0);assert.equal(g.boundingBox.max.z,0);
  for(let i=0;i<vertices.count;i++)assert.equal(vertices.getZ(i),0);
  if(POLYGONS[kind])assert.equal(vertices.count,POLYGONS[kind].length);
  if(['pythagoras','altitude'].includes(kind))assert.equal(vertices.count,3);
  // Von vorne UND hinten nur die tatsächliche Fläche treffen.
  for(const z of [-1,1]){
   const hit=(x,y)=>new T.Raycaster(new T.Vector3(x,y,z),new T.Vector3(0,0,-z)).intersectObject(face,false);
   const bb=g.boundingBox;
   const x=bb.max.x*.94,y=bb.max.y*.94;
   assert.ok(hit(0,0).length,kind+' Mittelpunkt');
   if(['circle','semicircle','equilateral','isosceles','thales'].includes(kind))assert.equal(hit(x,y).length,0,kind+' obere Aussenecke muss leer sein');
  }
  if(kind==='circle'){const size=g.boundingBox.getSize(new T.Vector3());near(size.x,size.y);}
  if(['semicircle','thales'].includes(kind)){const size=g.boundingBox.getSize(new T.Vector3());near(size.x,size.y*2);}
 }
});

test('Abrollung: vier unterschiedliche Massstabsfarben, drei volle Durchmesser und ein separat gefärbter π−3-Rest',()=>{
 assert.equal(new Set([...ROLL_DIAMETER_COLORS,ROLL_REMAINDER_COLOR]).size,5);
 const r=3,d=2*r;
 for(let i=0;i<=100;i++){
  const theta=2*Math.PI*i/100,parts=circleRollSegments(r,theta);
  near(parts.reduce((sum,s)=>sum+s.travelled,0),r*theta);
  assert.ok(parts.every(s=>s.travelled>=0&&s.travelled<=s.end-s.start+1e-8));
 }
 for(let n=0;n<=3;n++){
  const parts=circleRollSegments(r,2*n);
  for(let j=0;j<3;j++)near(parts[j].travelled,j<n?d:0);
  near(parts[3].travelled,0);
 }
 const full=circleRollSegments(r,2*Math.PI);
 full.slice(0,3).forEach((p,i)=>{near(p.travelled,d);assert.equal(p.color,ROLL_DIAMETER_COLORS[i]);});
 near(full[3].travelled,(Math.PI-3)*d);assert.equal(full[3].color,ROLL_REMAINDER_COLOR);
});
