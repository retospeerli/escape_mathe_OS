// Hier lassen sich Schabi-Adressen und lokale Videos pro Raum eintragen.
export const VERSION='0.5.0';
const room=(name,word,topic)=>({name,word,topic,available:false});
export const CAMPAIGNS=[
 {name:'Grundlagenlabor',age:'Übergang Primarschule → Sekundarschule',focus:'Repetition Primarschulstoff · sichere Grundlagen',levels:[
 {...room('Bruchlabor','BRUCHLABOR','Brüche, Kürzen, Erweitern'),available:true,schabi:'',video:'assets/videos/01-brueche.mp4',module:'fractions',puzzles:[{id:'tangram',figure:'wing',label:'Flügel'}],accent:0x3a907d},
 {...room('Primzahlenlabor','PRIMZAHLEN','Teilbarkeit, Primfaktoren, ggT, kgV'),available:true,schabi:'',video:'assets/videos/02-primzahlen.mp4',module:'primes',puzzles:[{id:'tangram',figure:'step',label:'Stufenfigur'},{id:'soma',figure:'stairs',label:'Treppe'}],accent:0x517fa8},
 room('Zahlen und Rechengesetze','ZAHLENRAUM','Dezimalzahlen, Rechenreihenfolge'),
 room('Masseinheiten','MASSEINHEIT','Längen, Massen, Zeit, Volumen'),
 room('Winkel und Formen','WINKELRAUM','Winkel messen, Dreiecke, Symmetrie'),
 room('Flächen und Umfang','FLAECHEN','Rechtecke, Dreiecke, zusammengesetzte Figuren'),
 room('Dreisatz und Verhältnisse','VERHAELTNIS','Proportionalität, Brüche und Dezimalzahlen'),
 room('Muster und Unbekannte','MUSTERWEG','Muster, Zahlenrätsel, einfache Gleichungen'),
 room('Daten und Zufall','DATENLABOR','Tabellen, Diagramme, einfache Wahrscheinlichkeit'),
 room('Die grosse Grundlagenmission','BASISMISSION','Vernetzte Repetition und Transfer')]},
 {name:'Sekundarlabor',age:'1.–2. Sekundarschule',focus:'Vertiefung · Sekundarschulstoff · wiederkehrende Grundlagen',levels:[
 room('Rationale Zahlen','RATIONALE','Brüche, Vorzeichen, Rechenregeln'),
 room('Potenzen und Zahlenstrukturen','POTENZWEG','Primfaktoren, ggT, kgV, Potenzen, Wurzeln'),
 room('Terme und Variablen','TERMEN','Klammern, Ausmultiplizieren'),
 room('Gleichungen','GLEICHUNGEN','Umformungen, Textaufgaben'),
 room('Proportion und Prozent','PROZENTWEG','Dreisatz, Rabatte, Massstab'),
 room('Geometrische Beziehungen','GEOMETRIE','Winkel, Ähnlichkeit, Flächen'),
 room('Koordinaten und Funktionen','FUNKTIONEN','Koordinaten, Tabellen, Graphen'),
 room('Körper und Netze','KOERPERBAU','Volumen, Oberflächen'),
 room('Bewegung, Daten und Zufall','BEWEGUNG','Geschwindigkeit, Statistik, Wahrscheinlichkeit'),
 room('Die grosse Sekundarmission','SEKMISSION','Verknüpfte Aufgaben')]},
 {name:'Gymilabor',age:'2.–3. Sekundarschule · Aufnahmeprüfung',focus:'Gymivorbereitung · Transfer · prüfungsnahe Aufgaben',levels:[
 room('Zahlen und Brüche im Transfer','GYMZAHLEN','Mehrschrittige Bruch- und Teilbarkeitsaufgaben'),
 room('Terme und Potenzen','GYMTERME','Rechengesetze, Klammern, Faktorisieren'),
 room('Gleichungen und Textprobleme','GYMGLEICH','Gleichungen, Modellieren'),
 room('Prozente und Verhältnisse','GYMPROZENT','Verkettete Prozentänderungen, Massstab'),
 room('Geometrie der Ebene','GYMWINKEL','Winkel, Ähnlichkeit, Flächen'),
 room('Pythagoras und Raum','GYMRAUM','Längen, Volumen, Oberflächen'),
 room('Funktionen und Bewegungen','GYMFUNK','Graphen, Weg-Zeit-Aufgaben'),
 room('Kombinatorik und Statistik','GYMDATEN','Zählstrategien, Diagramme, Zufall'),
 room('Vernetzte Transfermission','GYMTRANSFER','Mehrschrittige Problemlösung'),
 room('Prüfungssimulation','GYMFINALE','Prüfungsnahe Mathematik mit Auswertung')]}
];

// Level 0 zählt bewusst nicht zu den zehn Mathematiklevels.
for(const c of CAMPAIGNS)c.tutorial={name:"Gameplay-Tutorial",topic:"Spielsteuerung, Recherche, Aufgabenformen, Tangram und SOMA-Würfel",module:"soma",available:true,schabi:"",video:"assets/videos/00-soma.mp4",accent:0x3a907d};
