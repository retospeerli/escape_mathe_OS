import {apparatus} from '../core/spatial-station.js';
import * as M from './spatial-machines.js';
import {liquidStation} from './liquid-lab.js';
import {rand,pick} from '../core/run-variation.js';
const station=(id,name,build)=>({id,name,build});
const simpleLiquid=(a,kind)=>{
 const d=a.ctx.difficulty||0,make=()=>{const unit=pick(d?[100,125,150,200]:[125,150,200]),x=rand(1,3),y=rand(1,3);
  if(kind==='subtract')return {capacities:[(x+y)*unit,y*unit,6*unit],initial:[(x+y)*unit,0,0],goals:[x*unit,y*unit,null],captions:[(x+y)+'/6 l',y+'/6 l','Rest'],mode:kind};
  if(kind==='mix')return {capacities:[4*unit,4*unit,8*unit],initial:[x*unit,y*unit,0],goals:[0,0,(x+y)*unit],mode:kind};
  if(kind==='ratio')return {capacities:[4*unit,6*unit,10*unit],initial:[0,0,0],goals:[2*unit,3*unit,null],mode:kind};
  if(kind==='tank')return {capacities:[3*unit,5*unit,7*unit],initial:[0,0,0],goals:[null,null,4*unit],mode:kind};
  return {capacities:[3*unit,5*unit],initial:[0,0],goals:[null,4*unit],mode:'jug'};};
 const spec=a.ctx.fresh?.(a.id,make)||make();
 // Capacity markings are in ml directly on glass. Avoid dimensionally wrong
 // literal "x/6 l" if the generated unit is not one sixth of a litre.
 delete spec.captions;return liquidStation(a,{spec});
};
const F=[
 station('f0','Bruchmodelle',a=>M.fractionMatch(a,'model')),
 station('f1','Bruchwert-Rangierbahn',a=>M.fractionOrder(a)),
 station('f2','Kürzungswerk',a=>M.fractionMatch(a,'reduce')),
 station('f3','Erweiterungswerk',a=>M.fractionMatch(a,'expand')),
 station('f4','Bruchkreis',M.fractionCake),
 station('f5','Wasserwerk',a=>simpleLiquid(a,'jug')),
 station('f6','Gleichwertige Brüche',a=>M.fractionMatch(a,'equiv')),
 station('f7','Additionslabor',a=>simpleLiquid(a,'mix')),
 station('f8','Restmengenlabor',a=>simpleLiquid(a,'subtract')),
];
const P=[
 station('p0','Primzahl-Sieb',M.sieve),
 station('p1','Primfaktor-Baum',M.factorTree),
 station('p2','Verpackungswerk · ggT',M.packaging),
 station('p3','Zahnradgetriebe · kgV',M.gearTrain),
 station('p4','Gleichlauf der Fahrpläne',M.trainTimetable),
];
export const REGISTRY={
 fractions:F,
 rational:[...F.slice(0,4),station('f4','Temperaturkammer',M.temperature),F[5],F[6],F[7],F[8]],
 primes:P,
 algebra:[station('n0','Balkenwaage',M.balance),station('n1','Gleichgewicht mit x-Körpern',a=>M.balance(a,'combine')),station('n2','Temperaturkammer',M.temperature),station('n3','Terme als Flächen',M.binomial),station('n4','Bruchgleichheit',a=>M.fractionMatch(a,'equiv'))],
 geometry:[station('n0','Umfangsrahmen',M.perimeter),station('n1','Fläche mit Aussparung',a=>M.areaTiles(a,'hole')),station('n2','Plattenfläche',a=>M.areaTiles(a,'rectangle')),station('n3','Kreisring und Umfang',M.circleWheel),station('n4','Flächentransfer · Pythagoras',M.pythagoras),station('n5','Dreiecksfläche',M.triangleArea)],
 binomials:[station('n0','Quadrat aus vier Termplatten',M.binomial),station('n1','Flächenalgebra',a=>M.binomialCut(a,'minus')),station('n2','Differenz der Quadrate',a=>M.binomialCut(a,'difference')),station('n3','Faktor-Baum',M.factorTree),station('n4','Balkenwaage',M.balance)],
 angles:[station('n0','Winkelmesser',M.angleGauge),station('n1','Winkelbeziehungen',a=>M.angleGauge(a,true)),station('n2','Spiegelkabinett',M.laser),station('n3','Symmetrie-Strahlengang',a=>M.laser(a,'symmetry')),station('n4','Flächentransfer',M.pythagoras)],
 coordinates:[station('n0','Vier-Quadranten-Bodenraster',a=>M.coordinates(a,'walk')),station('n1','Koordinaten-Steckfeld',M.coordinates),station('n2','Funktionsgraph',a=>M.coordinates(a,'linear')),station('n3','Verhältnisrelais',M.ratioBars),station('n4','Energie-Diagramm',M.dataGraph)],
 volume:[station('n0','Messzylinder und Tank',a=>simpleLiquid(a,'tank')),station('n1','Quader aus Einheitswürfeln',M.volumeBlocks),station('n2','Körpernetz',M.cubeNet),station('n3','Oberflächenplatten',a=>M.areaTiles(a,'rectangle')),station('n4','Masseinheiten',a=>simpleLiquid(a,'subtract'))],
 proportions:[station('n0','Mischgefässe',a=>simpleLiquid(a,'mix')),station('n1','Verhältnisregal',M.ratioBars),station('n2','Proportionale Füllstände',a=>simpleLiquid(a,'ratio')),station('n3','Bruch- und Prozentanteile',a=>M.fractionMatch(a,'model')),station('n4','Datendiagramm',M.dataGraph)],
 mission:[station('n0','Energie-Diagramm',M.dataGraph),station('n1','Kugellabor',M.probability),station('n2','Kombinatorik-Relais',M.combination),station('n3','Gleichgewichtsmaschine',M.balance),station('n4','Pythagoras-Transfer',M.pythagoras),station('n5','Mischlabor',a=>simpleLiquid(a,'mix')),station('n6','Getriebewerk',M.gearTrain)]
};
export function stationInfo(module){return (REGISTRY[module]||[]).map(({id,name})=>({id,name}));}
export function stationPoses(h){
 const side=h-1.02,offset=h*.54;
 return [[-side,0,-offset,Math.PI/2],[side,0,-offset,-Math.PI/2],[-side,0,offset,Math.PI/2],[side,0,offset,-Math.PI/2],[-side,0,0,Math.PI/2],[side,0,0,-Math.PI/2],[-offset,0,h-1,Math.PI],[offset,0,h-1,Math.PI],[-offset,0,-h+1,0]];
}
export function buildSpatial(ctx,module){
 const defs=REGISTRY[module];if(!defs)throw new Error('Unbekanntes Raummodul '+module);
 const poses=stationPoses(ctx.engine.roomHalf);
 return defs.map((s,i)=>{const a=apparatus(ctx,s.id,s.name,poses[i]);return {id:s.id,a,machine:s.build(a)};});
}
