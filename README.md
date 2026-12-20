# Escape the Maths · v0.7.0
**Autor: Reto Speerli** · Originales 3D-Lernspiel für die Schweizer Oberstufe.

## Start
1. ZIP entpacken.
2. Inhalt des entpackten Ordners (insbesondere `index.html`, alle Unterordner und JS-Dateien) ins Hauptverzeichnis eines GitHub-Repositories hochladen.
3. GitHub Pages einschalten: Settings → Pages → Deploy from a branch → main / root.
4. Die Pages-Adresse öffnen. Kein Backend, kein Build-Schritt, keine externen JavaScript-CDNs. Drei.js liegt samt Lizenz im Projekt.
Für lokale Tests ist ein HTTP-Server nötig, da der Browser JavaScript-Module verwendet: `python -m http.server 8000` und dann `http://localhost:8000` öffnen.

## Entwicklungsstand v0.7.0
- **3 Escaperooms × 10 Mathematiklevel plus je ein vollständiges Tutorial (33 betretbare Räume).** Die neuen Levels sind spielbare Entwicklungsprototypen, noch keine abschliessend didaktisch und grafisch ausgearbeiteten Releases.
- Testzugang: Spielername `tuulikki` (Gross-/Kleinschreibung unerheblich), gewünschten Escaperoom und Level wählen; das Codefeld ist deaktiviert. Im Spiel erscheint nur für diesen Namen die Schaltfläche **Levelwechsel**, um jeden Raum direkt zu starten oder neu zu starten.
- Für alle anderen Namen bleibt das Username-/Vigenère-System verbindlich: Der ausgegebene Code gehört immer zum nächsten Level derselben Kampagne. Alle 30 bisherigen Schlüsselwörter bleiben an ihrer Position erhalten.
- Alle Tutorials beginnen mit Beamer und Offline-Recherche und enden mit dem Tangram-Quadrat und dem 3×3×3-SOMA-Würfel. In den Mathematiklevels wechseln die anderen SOMA- und Tangramfiguren.
- PC und Beamer sind in jedem Raum vorhanden. Neue Videos/Schabi-Adressen werden später in `config.js` ergänzt. Leere Felder blockieren das Spiel nicht; der Beamer schaltet auf eine Testprojektion, der PC zeigt den Platzhalter. Die bisherigen drei Videos bleiben erhalten.
- GitHub Pages ist rein clientseitig. Der Mastername ist ein lokaler Test-Bypass, **kein** geheimer oder sicherer Administrator-Login. Es gibt keine serverseitigen Benutzerkonten oder persönlichen Daten.
- Beim Verlassen eines unvollständigen Levels beginnt dieses beim nächsten Start neu. Fortschritt wird mit dem notierten Namen und dem Code für den nächsten Raum gesichert.

## Bedienung – Engine des Optik-Labors
Die 3D-Engine stammt aus Reto Speerlis eigenem Projekt **Escape the Lab / Optik-Labor**, übernommen mit lokalen Anpassungen für mathematische Karten, SOMA-Raster und Wassergefässe.
- WASD oder Pfeiltasten: gehen und seitwärts bewegen (4 m/s).
- Maus: umsehen, erster Klick ins Labor aktiviert die Maussteuerung. ESC gibt den Zeiger frei.
- Linksklick: Gegenstand greifen, bedienen oder einsetzen. Rechtsklick: SOMA-Teil oder Tutorial-Gegenstand an der aktuellen Position frei ablegen; Bruchkarten werden zur Ablage zurückgelegt.
- Q/E, R/F, T/G: um die drei Raumachsen in 90°-Schritten drehen; Leertaste und Ctrl sind zusätzliche Drehbefehle.
- Mausrad: Entfernung eines gehaltenen Teils ändern.
- Aufgaben bleiben im 3D-Raum. Die Stationsliste zeigt nur den Fortschritt; kein Teleportieren.
- Erst nach einer vollständig gelösten Teilaufgabe ertönt ein Pling; nach der letzten Teilaufgabe der Station ein kurzer Jingle; für das erfolgreiche Level gibt es eine eigene Fanfare. Drehung, Ablage und Aufprall haben passende Geräusche. Die nächste Teilaufgabe folgt automatisch. Sobald alle Stationen gelöst sind öffnet sich die echte Ausgangstür. Sobald alle Stationen gelöst sind, kann der Spieler den Zugangscode für das nächste Level bereits sichern. Nach dem Gang durch die Tür erscheint derselbe Code nochmals.
- SOMA direkt auf dem Boden in der Raummitte: zwei durch den exakten Solver erzeugte feste Teile; fünf freie Teile aufnehmen, drehen, mit Maus und Mausrad zum Raster bewegen. Ein neutraler Umriss zeigt eine geometrisch passende Einrastposition. Linksklick rastet nur bei freiem Einführweg und freier Zielposition ein, Rechtsklick legt das Teil physisch an der aktuellen Position ab; die Drehung bleibt erhalten, kein Zurückspringen. Zum Drehen das Teil frei anheben.
- Lernvideo: an der Wand starten, pausieren, ±10 Sekunden und ausschalten. Im Tutorial übst du die PC-Recherche mit dem integrierten Offline-Mathe-Lexikon; in den Mathematiklevels öffnet der Schabi-PC die definierte Webseite.
- Für diese Desktop-Steuerung wird ein PC oder Laptop mit Maus, Tastatur und WebGL empfohlen (wie beim Optik-Labor).

## Gameplay-Tutorial – Level 0
1. Beamer einschalten und das lokale Anleitungsvideo starten.
2. PC bedienen und im Mathe-Lexikon nach «Würfel» suchen.
3. Fünf Zahlen im Millionenraum aufsteigend ordnen.
4. Sechs farbige, semitransparente geometrische Körper den Namen zuordnen.
5. Sieben ebene Formen mit physischen Namenstafeln beschriften.
6. Kopfrechnung auf der Kreidetafel durch Texteingabe lösen; das Ergebnis erscheint auf der Tafel.
7. Multiple Choice mit räumlichen Antwortknöpfen lösen.
8. Sieben Tangramteile in den vollständigen Umriss der Bauplatte legen.
9. Den SOMA-Würfel in der Raummitte (ohne Tisch) zusammensetzen.
Die gut lesbare Aufgabenanweisung und die Fortschrittsanzeige zeigen jederzeit den nächsten Schritt. Die Reihenfolge ist in allen drei Kampagnen identisch.

## Bruchlabor – Level 1
1. Zehn verschiedene Brüche gemischt mit Kreis- und Rechteckmodellen zuordnen: Bruchkarte greifen und in den Steckplatz einsetzen.
2. Brüche ordnen: drei Runden mit je fünf Karten; links kleinster Bruch, rechts grösster Bruch.
3. Brüche kürzen: sechs Aufgaben über das 3D-Tastenfeld; vollständig kürzen.
4. Brüche erweitern: sechs Aufgaben am Tastenfeld mit vorgegebenem Faktor oder Nenner.
5. Bruchrechnen: sechs Additions- und Subtraktionsaufgaben.
6. Eimerlabor: drei Bruchmengen exakt abmessen. Eimer greifen und auf der Werkbank unter dem Wasserhahn abstellen. Mit R/F oder T/G über dem Ausguss beziehungsweise einem aufrechten Gefäss kippen. Wasser fliesst bis der Eimer leer beziehungsweise das Zielgefäss voll ist. Nur die Fassungsvermögen sind in Literbrüchen beschriftet, keine Skala oder momentane Mengenanzeige. Die Kontrolle erfolgt erst mit «Prüfen» beim Prüfgefäss; dieses kann selbst zum Ausguss getragen und entleert werden.

## Primzahlenlabor – Level 2
Primzahlentafeln bis 100, das physische Sieb des Eratosthenes, Primfaktorzerlegung mit sichtbaren Faktorbausteinen, Teilbarkeit, ggT mit Verpackungsmodell, kgV am animierten Dreifach-Zahnradgetriebe, Zugfahrpläne und Anwendungsaufgaben mit Bruchrepetition. Alle Antworten im Raum über bedienbare Knöpfe und Tasten. Die mathematischen Inhalte bauen auf den Grundlagen des Bruchlabors auf. Die Primzahlenauswahl, Zerlegung und Zahnradstellung werden erst nach «Prüfen» bewertet; alle bestehenden Runden bleiben bestehen.

## Zentrale Knobelaufgaben
- Level 0: Tangram-Quadrat und SOMA-Würfel (beide erforderlich, SOMA zuletzt).
- Level 1: wechselnde Tangramfigur.
- Level 2: wechselnde Tangramfigur und SOMA-Figur.
- Level 3–10: je nach Raum wechselnde SOMA- oder Tangramfigur.
- Tangram: Q/E, R/F, T/G in 45°-Schritten; nur flache Teile rasten in der Bauplatte ein. Geometrische Flächenprüfung statt vorgegebener Einzelteilpositionen, konvexe 3D-Kollision auch an schrägen Kanten. Alle sieben Teile müssen den gesamten Umriss ohne Überschneidung bedecken. Teile ausserhalb des Umrisses können frei abgelegt werden.
- SOMA: Zielfiguren aus 27 Rasterzellen, zwei fest vorgegebene, physisch gestützte Teile mit garantierter Einführfolge; jede gültige Belegung des Zielrasters wird akzeptiert.
- Die zusätzlichen Umrisse sind eigene vorläufige Aufgaben. Weitere Vorlagen können nach dem Upload in `core/tangram-model.js` / `core/soma-model.js` ergänzt und über `config.js` je Level ausgewählt werden.

## Anpassung durch die Lehrperson
In `config.js` sind alle 30 Mathematiklevels und das gemeinsame Tutorial angelegt. Die Tutorial-Konfiguration wird für jede Kampagne als eigenes Objekt erzeugt. Pro verfügbarer Ebene:
- `schabi: ''` durch die gewünschte vollständige HTTPS-Adresse ersetzen. Falls Schabi die Einbettung blockiert, gibt es einen Link zum Browser-Tab.
- `video: 'assets/videos/01-brueche.mp4'`: MP4-Datei (H.264) später durch eigene Videos ersetzen; Dateinamen in der Konfiguration anpassen. Für eine unverzerrte Projektion möglichst 16:9.
- Schlüsselwörter (`word`) nicht ändern, wenn bereits Codes ausgegeben wurden.
- Neue Level erhalten ein eigenes Modul in `levels/` und verwenden die gemeinsame Engine sowie die Komponenten.

## Zirkulärer Aufbau – spielbare Prototypen

| Level | Grundlagenlabor | Sekundarlabor | Gymilabor |
|---|---|---|---|
| 0 | Gameplay-Tutorial | Gameplay-Tutorial | Gameplay-Tutorial |
| 1 | Bruchlabor | Rationale Zahlen | Bruchrechnung im Transfer |
| 2 | Primzahlenlabor | Teilbarkeit und Potenzen | Zahlenstrukturen und Fahrpläne |
| 3 | Gleichungswerkstatt | Terme und Gleichungen | Algebraische Modellierung |
| 4 | Flächenwerkstatt | Geometrische Beziehungen | Flächen und Pythagoras im Transfer |
| 5 | Binomische Bauwerkstatt | Binomische Formeln | Faktorisieren und Flächenalgebra |
| 6 | Winkel- und Spiegelkabinett | Winkel und Symmetrie | Geometrische Strahlengänge |
| 7 | Koordinatenlabor | Koordinaten und Funktionen | Funktionen und Bewegungen |
| 8 | Körperlabor | Körper und Netze | Raumgeometrie im Transfer |
| 9 | Mischwerkstatt | Proportion und Prozent | Verhältnisse im Transfer |
| 10 | Grundlagenmission | Sekundarmission | Gymi-Transfermission |

Die Werkstätten verwenden wiederverwendbare Stationen: Balkenwaage mit beidseitigem Entfernen von Gewichten, Term-/Gruppenmaschinen, Kühlanlage, tatsächliche Flächenmodelle und Lochplatten, vier greifbare binomische Flächenstücke, Kreisabrollen, Pythagoras-Quadrate, Laserstrahlen mit drehbaren Spiegeln (Gymi: zwei Spiegel), begehbares Koordinatenfeld, Roboter, Funktionsgenerator, Wasserbehälter mit Füllstand, Würfelnetz-Faltmaschine, Mischanlage, Preis-/Massstab-Rechner, Diagramme, Kugeltrommel und Kombinationsschloss. Eingaben über räumliche Tasten, Regler und physische Gegenstände; vollständige Aufgabenprüfung mit Animation und Stationsjingle. Aufgaben werden beim erneuten Raumstart neu zusammengestellt. Die Geometrie- und Koordinatenräume sind grösser als die Basisräume.

Der Lehrplan 21 benennt die Kompetenzen des dritten Zyklus, nicht eine schweizweit verbindliche Reihenfolge nach einzelnen Jahren. Diese Zuordnung ist eine didaktische Planung. Die Gymivorbereitung muss bei der späteren Entwicklung mit den konkreten kantonalen Prüfungsanforderungen (z. B. ZAP Zürich) abgeglichen werden. Die Prototypen werden bei der weiteren Ausarbeitung entsprechend abgestimmt; Pythagoras und binomische Formeln sind im Grundlagenlabor handelnde Einführungen, nicht vorausgesetzter Primarschulstoff.

## Tests
`npm test` benötigt Node.js ab Version 18, keine zusätzlichen npm-Pakete.
Testcode für die Lehrperson: Spielername **Mathetest**, Level 2, Code **siehe Ausgabe des folgenden Befehls**:
`node --input-type=module -e "import {token} from './core/crypto.js'; import {CAMPAIGNS} from './config.js'; console.log(token(CAMPAIGNS[0].levels[1],'Mathetest'))"`
Dieser Testzugang dient der Erprobung, nicht der Weitergabe an Lernende.

## Historische Tests v0.1.0 (vor Engine-Wechsel)
- Automatisierter Chromium-Test: kompletter Durchlauf Level 1 (alle sechs Stationen), korrekte Codefreigabe und Übergang zu Level 2.
- Level 2: falscher Zugangscode abgewiesen; richtiger Code akzeptiert; Primzahlentafel, Primfaktorbaum, Zahnradgetriebe und Verpackungsmaschine erfolgreich gelöst; Rechen- und Transferstation geöffnet.
- Beide lokalen Videos in der 3D-Wandprojektion wiedergegeben.
- Noch kein Test auf einem realen Mobilgerät oder über dein GitHub-Repository.

## SOMA-Farbvorlage
Die drei ebenen Vierlinge (grünes T, gelbes L, oranges Z), der weisse Dreiling, die zwei räumlich chiralen Vierlinge (Blau und Rot) sowie der schwarze Eckvierling entsprechen der vom Nutzer korrigierten Farbzuordnung. Geometrien werden ausschliesslich durch echte Drehungen geändert, nie gespiegelt. Referenzfoto aller sieben Einzelteile: https://www.friedrich-verlag.de/shop/media/catalog/product/1/2/12062-4.jpg (Produkt 12062 / EAN 4250344920625).
Alle Farben sind im Modul `core/soma-model.js` fest definiert. Es werden keine Produktfotos im Spiel verwendet.

## Historische Tests v0.2.0 (vor Engine-Wechsel)
- 200 zufällig erzeugte SOMA-Startstellungen auf Lösbarkeit getestet.
- 90°-Drehungen, exakte 27-Zellen-Überdeckung, sieben unterschiedliche Formen, fixierte Teile und Kollisionsprüfung automatisiert getestet.
- Alle früheren mathematischen Unit-Tests bestehen unverändert.
- Browser-Test: vollständiger SOMA-Durchlauf in allen drei Kampagnen, jeweils eigener Level-1-Code; Kampagne 1 wechselt direkt ins Bruchlabor.
- Zusätzlicher Browser-Test: Steuerung über Tastatur und Wiedergabe des lokalen Tutorialvideos auf der Projektionswand. Kein JavaScript-Fehler beobachtet.

## v0.3.0
- Originalsteuerung des Optik-Labors, direkte 3D-Aufgaben statt Stationsdialoge.
- Exakte mathematische Tests inklusive Erreichbarkeit aller Bruch-Eimerziele und Mengenerhaltung beim Umfüllen.
- Die noch geplanten 28 Mathematiklevels bleiben unverändert.
- Browser-Praxistests: alle zehn Zuordnungen, drei Sortierrunden, sechs Kürzungs-, sechs Erweiterungs- und sechs Rechenaufgaben sowie alle drei Eimerrätsel über die 3D-Interaktionen abgeschlossen. Beim SOMA wurden alle fünf freien Teile mit den Greif-/Dreh-/Einrastbefehlen platziert und die Ausgangstür entriegelt. Die Kameraposition wurde im automatisierten Test gesetzt; die Spielersteuerung und das neue Spielgefühl sollten zusätzlich auf dem eigenen Schulgerät erprobt werden.
- Separater Browser-Test: alle sechs Stationen des Primzahlenlabors über die tatsächlichen 3D-Tasten und Modelle gelöst, durch die geöffnete Tür gegangen und die Codeanzeige erreicht; keine JavaScript-Fehler im Test.
- Der lokale MP4-Beamer wurde in Chromium gestartet; das Video lief auf der 3D-Projektionsfläche ohne Fehler.


## v0.3.1 – Physik- und Farbkorrektur
- Rot und Weiss sind in der SOMA-Geometrie vertauscht: der Dreiling ist weiss, der zweite chirale Vierling rot.
- Alle physischen Teile sind Festkörper, auch beim Greifen, bei schneller Bewegung, beim Drehen und beim Fallen. Auch die Spielerfigur kollidiert mit physischen Gegenständen. Beschriftungen, Wasseranimationen und die transparente SOMA-Vorschau sind reine Darstellung, keine Festkörper.
- Die Kollision prüft beim SOMA jedes einzelne Voxel, nicht den gesamten umgebenden Quader. Damit bleiben Aussparungen benutzbar.
- Die zwei Startteile und alle korrekt eingerasteten Teile sind fixiert und fallen nicht herunter. Beim erneuten Greifen wird die Fixierung aufgehoben.
- Die Startstellung wird auf eine physisch montierbare Lösung mit freiem Einführweg geprüft. Eingesetzte Teile werden nur bei gültiger Belegung und kollisionsfreiem Einführweg eingerastet.
- Karten bleiben ebenfalls Festkörper und rasten nur auf einem freien, kollisionsgeprüften Weg ein. Blockierte Rückgabeziele werden abgewiesen.
- Physikregressionen: Stapeln unter Schwerkraft, grosse Bewegungen gegen dünne Hindernisse, Zwischenstellungen bei Drehungen, hohle Teilformen, Kollisionsprüfung unregistrierter Festkörper, Kartenmontage und vollständiger SOMA-Aufbau.
- Im Browser wurden sieben kollisionsfreie SOMA-Startteile, der blockierte Versuch eines Überschneidens und die stabilen fixierten Teile geprüft. Die zehn Zuordnungen und alle drei Sortierrunden des Bruchlabors wurden mit der neuen Kollisionslogik gelöst. Alle 19 automatisierten Tests bestanden.

## v0.4.0 – Gameplay-Tutorial
- Geführtes Tutorial mit acht Stationen, SOMA zuletzt; freie physische Ablage ohne Rücksetzen der Orientierung.
- Lokales Tutorialvideo und Offline-PC-Recherche; konfigurierbarer Schabi-Link bleibt erhalten.
- Unterschiedliche Dreh-, Ablage-, Aufprall-, Stations- und Levelgeräusche.
- Zusätzliche automatisierte Tests für freie Ablage, kollisionsfreie Tutorialstationen und geometrische Zuordnungen.
- Browser-Test in Chromium/WebGL: acht Stationen abgeschlossen, acht Stationsjingles, eine Level-Fanfare, 12 Drehgeräusche, Ausgangstür und personalisierte Codefreigabe; keine JavaScript-Fehler. Für den automatisierten Test wurden Blickposition, Kamera und Mausbindung kontrolliert gesetzt. Das Spielgefühl mit echter Maus auf dem Schulgerät bleibt separat zu erproben.
- Alle 22 automatisierten Tests bestanden.

## v0.5.0 – Stationslogik und Bauplatten
- Update-ZIP enthält ausschliesslich neue oder geänderte Dateien gegenüber v0.4.0. Im bestehenden Repository entpacken, vorhandene Dateien ersetzen, neue Unterordner beziehungsweise Dateien übernehmen. Keine anderen Dateien löschen.
- Körper und Flächen lassen sich auch falsch zuordnen, ohne vorzeitige Korrektheitssignale. Die vollständige Belegung wird gemeinsam geprüft. Eingaben am Mathe-Tastenfeld werden mit ✓ bestätigt.
- Zentrale Bauplatten für beide Knobelmechaniken; die vorhandenen Mathematikaufgaben und Rundenzahlen bleiben bestehen.
- Tragbare Eimer, Wasserhahn, Ausguss, Kippen, sichtbarer Wasserstrahl und exakte ganzzahlige Bruchmengen im Modell.
- 29 automatisierte Tests bestanden: 3 Tangram-Umrisse mit realen Festkörpern, austauschbare gleich grosse Dreiecke, SOMA-Würfel und -Treppe, vollständige statt einzelner Körper-/Flächenbewertung, exakte Eimer-Zustände bei tatsächlicher räumlicher Platzierung und Kippen.
- Chromium/WebGL: Level 0, 1 und 2 geladen; Tutorialvideo tatsächlich abgespielt; zentrale Bauplatten und Wasserlabor gerendert, drei Eimer als greifbare, drehbare Festkörper geprüft; keine JavaScript-Fehler. Der vollständige manuelle Durchgang mit Maus wurde in dieser Version nicht auf dem Schulgerät geprüft.

## v0.6.0 – Variable Aufgaben und experimentelles Bruchlabor

Update-ZIP über v0.5.0 entpacken; die vorhandenen Video- und Three.js-Dateien bleiben unverändert. Username-/Vigenère-Codes unverändert.

- Bei jedem neuen Spielstart werden sämtliche verfügbaren Mathematikstationen neu generiert. Die letzten Aufgabensätze pro Station und Raum werden lokal gespeichert, nicht mit dem Spielernamen verknüpft. Kleine Figurenpools wiederholen sich erst nach Ausschöpfung; einzelne Werte dürfen innerhalb neuer Aufgabenkombinationen wieder vorkommen.
- Tutorial weiterhin für alle drei Escaperooms mit SOMA-Würfel (zwei wechselnde feste Teile), variablem Tangram, veränderlichen Zahlentafeln, Körper- und Flächenreihenfolgen, Kopfrechnung und MC.
- SOMA-Ziele: Würfel, Treppe, Stuhl, Badewanne, Diamant. Jedes Ziel enthält genau 27 Rasterzellen. Aus den Nutzervorlagen sind Stuhl, Badewanne und Diamant als neutrale, geprüfte 3D-Umrisse aufgenommen; die SOMA-Farben bleiben unverändert. Tangram-Pool: Quadrat, Flügel, Stufenfigur, Katze und Vogel (die letzten zwei nach den hochgeladenen Tierfiguren). Weitere Figuren sind noch nicht modelliert.
- Bruchlabor: zehn gemischte Kreis-/Rechteckmodelle, drei Sortierrunden, sechs Kürzungsaufgaben mit Flächen auf der Wandtafel, sechs Erweiterungen, sechs Kreisadditionsexperimente, drei Eimerrätsel, drei Sätze mit gleichwertigen Bruchkarten und vier Reagenzglasexperimente.
- Gleichwertige Brüche: drei der sechs physischen Karten auswählen; erst wenn alle Plätze besetzt sind, wird ausgewertet. Falsche Karten können wieder herausgenommen werden. Drei bleiben übrig.
- Kuchenblech: zwei beschriftete Kreissegmente aufnehmen, Q/E drehen und in beliebiger freier Rasterlage einrasten lassen; erst danach Bruchsumme vollständig gekürzt auf der Tafel eingeben.
- Reagenzglas: Gefässe aufnehmen, mit Mausrad Abstand anpassen, R/F oder T/G zum Kippen. Giesse oberhalb der Öffnung. Die Skala zeigt den Anteil des Ganzen, farbige Volumenschichten steigen getrennt an. Bei Subtraktion das kleine Glas genau bis zum Rand füllen und den Rest eingeben. Die Animation visualisiert Volumen diskret anhand exakter Bruchwerte; kein vollwertiger Flüssigkeitsphysik-Simulator.
- Das Eimerlabor bleibt ein unskaliertes Abmessrätsel mit Wasserhahn, Ausguss und Prüfgefäss.
- Level 2: wechselnde Primzahlgruppen, Primfaktorzerlegungen, Teilbarkeit, ggT-Verpackung, kgV-Zahnradpaare und Transferaufgaben.
- Noch spielbar: die drei Tutorials und die ersten zwei Mathematiklevels des Grundlagenlabors; weitere 28 Mathematiklevels bleiben geplant.

## v0.6.1 – Tangram: freies Gehen und magnetische Einrastvorschau

- Nur Tangramteile und die flache Tangram-Bauplatte blockieren die Spielfigur nicht mehr. Die Teile bleiben gegeneinander, gegenüber der Bauplatte und anderen Körpern solide. Alle SOMA-Teile und SOMA-Kollisionen bleiben unverändert.
- Tangramteile können jederzeit wieder aufgenommen werden, auch wenn mehrere lose Teile aufeinanderliegen. Ein blockierender loser Stapel wird beim Greifen von oben nach unten angehoben; danach wirkt die normale Schwerkraft. Bereits vorhandene Überschneidungen zwischen Tangramteilen können beim Greifen in eine freie Position aufgelöst werden.
- Magnetischer Kantenfang an sämtlichen sichtbaren Umrisskanten sowie an eingerasteten oder frei auf dem Feld liegenden Tangramteilen. Eckpunkte müssen nicht übereinstimmen; man kann ein Teil entlang einer Kante verschieben.
- Ein grüner Umriss zeigt die geometrisch mögliche Einrastposition vor dem Klick (keine Lösungshilfe anhand eines festen Lösungsschlüssels). Er verschwindet beim Drehen, Ablegen oder ausserhalb der gültigen Positionen.
- Auch nach vollständigem Tangramabschluss bleiben die Teile beweglich; das bereits gelöste Rätsel wird nicht zurückgesetzt und der Abschlussjingle wird nicht wiederholt. Im Tutorial zählt der Abschluss erst, wenn die Tangram-Aufgabe an der Reihe ist.


## v0.6.2 – Tutorial, Steuerung und Fortschrittscodes

- In allen drei Tutorials immer das Tangram-Quadrat und der 3×3×3-SOMA-Würfel; Startanordnung, die zwei vorgegebenen SOMA-Teile und Mathematikaufgaben variieren wie bisher. Andere Figuren erst ab Level 1.
- Festkörper bleiben solide. Beim Gehen kann man sich aus bereits vorhandenen Kontaktfehlern herausbewegen; Tangram bleibt begehbar, SOMA blockiert weiterhin. Gezielte, kollisionsgeprüfte Lösebewegungen beim Tragen; Einrastvorschau mit begrenzter Prüfungsfrequenz und Breitphasenfilter für Kollisionsprüfungen.
- Ablagebefehle während einer Drehung werden nach der Drehung ausgeführt. Mit X lässt sich ein gehaltenes Tangram-/SOMA-Teil jederzeit loslassen, auch wenn die Maussteuerung vorübergehend deaktiviert ist. Keine Rückkehr zur Startposition.
- Der Zugangscode wird anhand der **nächsten** sichtbaren Levelnummer ermittelt: Level 0 → 1, Level 1 → 2 usw. Nach erfolgreichem Lösen aller Aufgaben kann der Code bereits gesichert werden; nach dem Ausgang nochmals. Username und Vigenère-Schlüsselwörter bleiben unverändert. Mit demselben Namen, Escaperoom und Code beim entsprechenden nächsten Level einsteigen.
- Update-ZIP über v0.6.1 entpacken.


## v0.7.0 – Alle drei Kampagnen spielbar
- Masteruser `tuulikki`: Zugang ohne Code zu allen 33 Räumen; unmittelbarer Wechsel und Neustart über das HUD.
- Alle 30 Mathematiklevels verfügbar, je ein Tutorial pro Kampagne. Levels 2–10 thematisch spiralig; höhere Schwierigkeiten mit komplexeren Zahlen, mehr Variablen, mehreren Zutaten und Strahlen.
- Beamer/Schabi-Platzhalter bei fehlender Konfiguration. Kein Video-Download nötig, um neue Räume zu testen.
- Anpassbare Raumgrössen mit unverändertem Türdurchgang, freier Spielfigur-Startposition und zentraler SOMA-/Tangram-Bauplatte.
- Module: `core/prototype-tasks.js` (Aufgaben), `levels/prototype-room.js` (Interaktion), `levels/prototype-models.js` (Modelle), `levels/prime-machines.js` (Sieb, Züge).
- Automatisierte Tests prüfen Mathematik, Bedien-Callbacks, physische Montage, Zugriff auf alle Level, Aufbau mit Baupuzzles, Kollisionsfreiheit bei Spielstart und echtes 3D-Raypicking der neuen Bedienelemente. Kein vollständiger Live-WebGL-Durchlauf auf einem Schulgerät; Grafik und Spielgefühl sind weiterhin zu testen und zu verfeinern.
- Dieses Update über v0.6.2 entpacken. Es enthält nur geänderte und hinzugekommene Dateien.
