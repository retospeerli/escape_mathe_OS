// Videos/Schabi bleiben bei den neuen Prototypen leer und sind später ergänzbar.
// Bestehende Wörter bleiben beim bisherigen Raum; ältere Codes öffnen diesen unter seiner neuen Nummer.
export const VERSION='0.10.7';
const words=[
 ['BRUCHLABOR','PRIMZAHLEN','ZAHLENRAUM','MASSEINHEIT','WINKELRAUM','FLAECHEN','VERHAELTNIS','MUSTERWEG','DATENLABOR','BASISMISSION'],
 ['RATIONALE','POTENZWEG','TERMEN','GLEICHUNGEN','PROZENTWEG','GEOMETRIE','FUNKTIONEN','KOERPERBAU','BEWEGUNG','SEKMISSION'],
 ['GYMZAHLEN','GYMTERME','GYMGLEICH','GYMPROZENT','GYMWINKEL','GYMRAUM','GYMFUNK','GYMDATEN','GYMTRANSFER','GYMFINALE']
];
const sequence=[
 ['Bruchlabor','Rationale Zahlen','Bruchrechnung im Transfer','Brüche, Vorzeichen und Rechenregeln','fractions',8.5],
 ['Primzahlenlabor','Teilbarkeit und Potenzen','Zahlenstrukturen und Fahrpläne','Sieb, Primfaktoren, ggT, kgV, Transfer','primes',10.5],
 ['Gleichungswerkstatt','Terme und Gleichungen','Algebraische Modellierung','Terme, Balkenwaage, negative Zahlen, Gleichungen','algebra',8.5],
 ['Planimetrie · Flächenwerkstatt','Geometrische Beziehungen','Flächen und Pythagoras im Transfer','Umfang, Fläche, Löcher, Kreis, Dreieck, Pythagoras','geometry',11],
 ['Binomische Bauwerkstatt','Binomische Formeln','Faktorisieren und Flächenalgebra','Plattenmodelle, binomische Formeln, Faktorisieren','binomials',9.5],
 ['Winkel- und Spiegelkabinett','Winkel und Symmetrie','Geometrische Strahlengänge','Winkel messen, Winkelbeziehungen, Laser und Spiegel','angles',10.5],
 ['Koordinatenlabor','Koordinaten und Funktionen','Funktionen und Bewegungen','Koordinaten, Steigung, Weg-Zeit-Beziehungen','coordinates',11],
 ['Körperlabor','Körper und Netze','Raumgeometrie im Transfer','Volumen, Oberfläche, Netze, Masseinheiten','volume',10.5],
 ['Mischwerkstatt','Proportion und Prozent','Verhältnisse im Transfer','Proportionalität, Prozent, Massstab','proportions',9.5],
 ['Die grosse Grundlagenmission','Die grosse Sekundarmission','Gymivorbereitung: Transfermission','Daten, Zufall, Kombinatorik, vernetzte Wiederholung','mission',10.5]
];
const meta=[
 ['Grundlagenlabor','Übergang Primarschule → Sekundarschule','Repetition · handelnde Einführung und einfache Zahlen'],
 ['Sekundarlabor','1.–2. Sekundarschule','Vertiefung · wiederkehrende Grundlagen und algebraische Anwendung'],
 ['Gymilabor','2.–3. Sekundarschule · Aufnahmeprüfung','Gymivorbereitung · anspruchsvollere Zahlen und Transfer']
];
const accents=[0x3a907d,0x517fa8,0x9a805e,0x56949a,0x8e78ab,0x497ea7,0x6094a1,0x4f9d91,0xc58d54,0x876696];
export const CAMPAIGNS=meta.map(([name,age,focus],difficulty)=>({
 name,age,focus,difficulty,
 tutorial:{name:'Gameplay-Tutorial',topic:'Spielsteuerung, Recherche, Aufgabenformen, Tangram und SOMA-Würfel',module:'soma',available:true,schabi:'',video:'assets/videos/00-soma.mp4',accent:accents[0],roomHalf:14},
 levels:sequence.map((s,i)=>({name:s[difficulty],word:words[difficulty][i],topic:s[3],
  module:i===0&&difficulty>0?'rational':s[4],roomHalf:14,available:true,
  prototype:true,difficulty,legacyIndex:i,schabi:'',video:i===0&&difficulty===0?'assets/videos/01-brueche.mp4':i===1&&difficulty===0?'assets/videos/02-primzahlen.mp4':'',
  accent:accents[i],puzzles:[{id:'tangram'},{id:'soma'}]}))
}));

// New Level 3 in all three campaigns. No old room is replaced.
const sequenceWords=['ZAHLENREIHEN','SEKZAHLENREIHEN','GYMZAHLENREIHEN'];
for(const c of CAMPAIGNS)c.levels.splice(2,0,{
 name:'Zahlenreihen · Musterwerkstatt',word:sequenceWords[c.difficulty],
 topic:'Konstante und wachsende Abstände, wechselnde Operatoren, Quadrat- und Fibonacci-artige Folgen',
 module:'sequences',roomHalf:14,available:true,prototype:true,difficulty:c.difficulty,
 schabi:'',video:'',accent:0x507d87,puzzles:[{id:'tangram'},{id:'soma'}]
});

// Additional examination mission, without reindexing existing levels.
export const LEVEL_1A={name:'Prüfungsraum · Forschungshalle',word:'AUSSENMISSION',topic:'Bruchrechnung · 7. Schuljahr',module:'bridge-exam',available:true,exam:true,levelNumber:'1a'};
CAMPAIGNS[0].exams={'1a':LEVEL_1A};
