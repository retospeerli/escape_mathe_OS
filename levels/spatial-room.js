import {apparatus} from '../core/spatial-station.js';
import {SEQUENCE_TYPES,sequenceStation} from './number-sequences.js';
import * as M from './spatial-machines.js';
import {liquidStation,makeFractionSpec} from './liquid-lab.js?v=0.10.6';
const TASKS={
 'Bruchmodelle':'Ordne jedem Kreismodell oder Balkenmodell die passende Bruchtafel zu.',
 'Bruchwert-Rangierbahn':'Ordne die Brüche von links nach rechts vom kleinsten bis zum grössten.',
 'Kürzungswerk':'Kürze jeden dargestellten Bruch vollständig und setze die passende Tafel darunter ein.',
 'Erweiterungswerk':'Erweitere jeden Bruch mit dem angegebenen Faktor und setze die passende Tafel ein.',
 'Bruchkreis':'Fülle alle markierten Kreissegmente mit den passenden Bruchstücken.',
 'Gleichwertige Brüche':'Setze zu jedem Bruch eine gleichwertige Bruchtafel in die Halterung.',
 'Primzahl-Sieb':'Sortiere alle Zahlentafeln in Primzahlen und zusammengesetzte Zahlen.',
 'Primfaktor-Baum':'Zerlege die angezeigte Zahl in Primfaktoren und setze diese in den Faktorbaum ein.',
 'Verpackungswerk · ggT':'Verteile alle roten und blauen Pakete auf möglichst viele gleich zusammengestellte Behälter.',
 'Zahnradgetriebe · kgV':'Stecke die Zahnräder auf ihre Achsen und drehe mit Q/E bis zum ersten gemeinsamen Markentreffer.',
 'Getriebewerk':'Stecke die Zahnräder auf ihre Achsen und drehe mit Q/E bis zum ersten gemeinsamen Markentreffer.',
 'Gleichlauf der Fahrpläne':'Drehe die Uhr bis zum ersten Zeitpunkt, an dem alle drei Züge wieder gleichzeitig abfahren.',
 'Temperaturkammer':'Bewege den Regler, bis die Temperatur den angegebenen Sollwert erreicht.',
 'Balkenwaage':'Lege so viele passende Gewichte auf die freie Waagschale, dass die Waage im Gleichgewicht ist.',
 'Gleichgewicht mit x-Körpern':'Gleiche die Masse der x-Körper und Gewichte mit Gewichten auf der freien Waagschale aus.',
 'Gleichgewichtsmaschine':'Bringe die Waagschalen mithilfe der verfügbaren Gewichte ins Gleichgewicht.',
 'Terme als Flächen':'Setze die vier Termplatten zu einem vollständigen Quadrat zusammen.',
 'Bruchgleichheit':'Ordne jedem Bruch eine gleichwertige Bruchtafel zu.',
 'Umfangsrahmen':'Lege die vier Seitenstücke passend um die Rechteckfläche.',
 'Fläche mit Aussparung':'Fülle die Fläche rund um die Aussparung lückenlos mit den Einheitsplatten.',
 'Plattenfläche':'Fülle die gesamte Rechteckfläche lückenlos mit den Einheitsplatten.',
 'Kreisring und Umfang':'Rolle das Kreisrad genau eine volle Umdrehung bis zur Umfangsmarke.',
 'Flächentransfer · Pythagoras':'Fülle das Hypotenusenquadrat mit allen Einheitsplatten der beiden Kathetenquadrate.',
 'Pythagoras-Transfer':'Fülle das Hypotenusenquadrat mit allen Einheitsplatten der beiden Kathetenquadrate.',
 'Flächentransfer':'Fülle das Hypotenusenquadrat mit allen Einheitsplatten der beiden Kathetenquadrate.',
 'Dreiecksfläche':'Setze die beiden Dreiecksplatten lückenlos zu einem Rechteck zusammen.',
 'Quadrat aus vier Termplatten':'Setze die vier Termplatten lückenlos zum Quadrat (a + b)² zusammen.',
 'Flächenalgebra':'Setze die vier Flächenplatten passend in die Felder des Quadrats ein.',
 'Differenz der Quadrate':'Fülle die L-förmige Fläche a² − b² mit den beiden passenden Rechtecken.',
 'Faktor-Baum':'Zerlege die angezeigte Zahl in Primfaktoren und setze diese in den Baum ein.',
 'Winkelmesser':'Drehe den beweglichen Zeiger genau auf die grüne Winkelmarke.',
 'Winkelbeziehungen':'Drehe den Zeiger auf den fehlenden Winkel α der angegebenen Winkelsumme.',
 'Spiegelkabinett':'Drehe den Spiegel so, dass der Laserstrahl den grünen Empfänger trifft.',
 'Symmetrie-Strahlengang':'Drehe den Spiegel so, dass der Strahl symmetrisch zur Achse auf den Empfänger fällt.',
 'Vier-Quadranten-Bodenraster':'Betritt die angegebenen Koordinatenfelder in der angezeigten Reihenfolge.',
 'Koordinaten-Steckfeld':'Setze alle beschrifteten Steckpunkte an ihre jeweiligen Koordinaten.',
 'Funktionsgraph':'Setze die Steckpunkte gemäss der Funktionsgleichung in das Koordinatensystem.',
 'Verhältnisrelais':'Baue das vorgegebene Farbverhältnis mit dem angegebenen Faktor nach.',
 'Verhältnisregal':'Baue das vorgegebene Farbverhältnis mit dem angegebenen Faktor nach.',
 'Energie-Diagramm':'Fülle die vier Säulen mit den zugehörigen Energie-Einheiten bis zur dargestellten Höhe.',
 'Datendiagramm':'Fülle die vier Säulen mit den zugehörigen Energie-Einheiten bis zur dargestellten Höhe.',
 'Quader aus Einheitswürfeln':'Bau den Quader mit den angegebenen Seitenlängen vollständig aus Einheitswürfeln.',
 'Körpernetz':'Falte alle fünf beweglichen Flächen zu einem geschlossenen Würfel.',
 'Oberflächenplatten':'Fülle das Rechteck vollständig mit den passenden Flächenplatten.',
 'Bruch- und Prozentanteile':'Ordne jedem Modell die Tafel mit dem gleichen Anteil zu.',
 'Kugellabor':'Verteile die farbigen Kugeln auf die Behälter entsprechend den angegebenen Anteilen.',
 'Kombinatorik-Relais':'Bilde alle sechs unterschiedlichen geordneten Farbpaare, ohne eine Farbe im Paar zu wiederholen.',
};
const station=(id,name,build)=>({id,name,build,instruction:TASKS[name]||null});
const simpleLiquid=(a,kind)=>{
 const make=()=>makeFractionSpec(kind,a.ctx.difficulty||0);
 const spec=a.ctx.fresh?.(a.id,make)||make();
 return liquidStation(a,{spec});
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
 sequences:SEQUENCE_TYPES.map(([kind,title],i)=>station('seq'+i,title,a=>sequenceStation(a,kind))),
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
 return [[-side,0,-offset,Math.PI/2],[side,0,-offset,-Math.PI/2],[-side,0,offset,Math.PI/2],[side,0,offset,-Math.PI/2],[-side,0,0,Math.PI/2],[side,0,0,-Math.PI/2],[-offset,0,h-1,Math.PI],[offset,0,h-1,Math.PI],[-(h>=13.5?h-3.2:offset),0,-h+1,0]];
}
export function buildSpatial(ctx,module){
 const defs=REGISTRY[module];if(!defs)throw new Error('Unbekanntes Raummodul '+module);
 const poses=stationPoses(ctx.engine.roomHalf);
 return defs.map((s,i)=>{const a=apparatus(ctx,s.id,s.name,poses[i]);if(s.instruction)a.instruct(s.instruction);const machine=s.build(a);if(!a.instruction)throw new Error('Auftrag fehlt: '+s.name);return {id:s.id,a,machine};});
}
