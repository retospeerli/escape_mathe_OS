# Escape the Maths · v0.9.5
**Autor: Reto Speerli** · 3D-Mathematik-Escape-Room für die Schweizer Oberstufe.

## Update
Dieses Update über die bestehende Version **v0.9.4** entpacken (Dateien ersetzen, Ordner zusammenführen). Unveränderte Dateien, insbesondere Three.js, bestehende Videos, SOMA und Tangram, bleiben im Repository. GitHub Pages wie bisher ausliefern. Browser-Cache neu laden.

## Neu in 0.9.5
- Glastafel und Hologramm flankieren die Beamerleinwand, beide zeigen exakt zur Raummitte. Alle übrigen Positionen, Aufgaben, Spielmechaniken und Projektionen bleiben unverändert.

## Seit 0.9.4
- Grundlagen Level 2: Parallel zur unveränderten Quadratanimation auf der Glastafel wächst im Hologramm eine vertikale Fallstrecke aus der Ruhe. Die neun gleich langen realen Zeitintervalle (je 0,10 s, in Zeitlupe) ergeben Teilstrecken im Verhältnis 1 : 3 : … : 17. Fallkörper, farbige Teilstrecken und Anzeigen folgen s = ½gt² mit g = 9,81 m/s², ohne Luftwiderstand. Die Gesamtstrecke nach 0,90 s beträgt rund 3,97 m (Projektion verkleinert).
- Alle übrigen Aufgaben und Modelle bleiben unverändert.

## Seit 0.9.3
- Alle Stationen sind Pflicht, einschliesslich beider Bauplatten in allen 33 Räumen. Das Tutorial hat keine vorgeschriebene Reihenfolge mehr; auch Beamer, PC, Wasserwerk und Waage können jederzeit gelöst werden.
- Grundlagen, Level 1: Originalfoto des Zapfens, nachgezeichnete sichtbare Schuppenreihen (8/13, als Annäherung) in zwei getrennten Animationen. Der Originalzapfen und der Ammonit erscheinen nacheinander als rotierende 3D-Hologramme.
- Die drei unveränderten Eingabedateien liegen in assets/holograms/; beim Hochladen alle drei mitnehmen. Der Offline-GLB-Reader verwendet die Originalgeometrie, Node-Transformationen, UVs und Basisfarbtexturen beider Modelle.

## Seit 0.9.2: Fester Lernbereich
- Alle 33 Räume: 28 × 28 m, Glastafel links und Hologramm rechts in jedem Raum an identischen Koordinaten, seit v0.9.5 näher an der Beamerleinwand. Werkbänke stehen am Rand.
- Glastafel: elf getrennte, einzeln durchblätterbare Geometrie- und Funktionsansichten; die themenspezifischen Zahlenvisualisierungen bleiben erhalten.
- Körperprojektion: Jeder Netzzyklus beginnt beim geschlossenen Körper, öffnet das Netz und schliesst es vollständig, bevor das nächste Netz folgt.
- SOMA und Tangram stehen beidseits der Ausgangstür. Beide sind in sämtlichen Levels Pflichtaufgaben, frei in der Reihenfolge.
- Steuerung, Physik, Modelle, Adminzugang, Zugangscodes und sonstige Rätsel bleiben unverändert.

## Startmenü / Admin (seit 0.9.1)
- Anmeldebildschirm und Adminzugang werden unabhängig von den 3D-Modulen initialisiert. Die 3D-Dateien werden erst bei Levelstart geladen.
- Die Hologramme werden als ein zusammenhängendes ES-Modul (levels/holograms-v095.js) ausgeliefert; keine Mischung unterschiedlicher Hologramm-Dateistände. Die modularen Quelldateien bleiben separat bearbeitbar. Nach einer späteren Änderung dort den Bundle mit `node scripts/build-holograms.mjs` neu erzeugen.
- Beim Hochladen die Unterordner `core/` und `levels/` unbedingt beibehalten; insbesondere die neue Datei levels/holograms-v095.js; core/game-dependencies-v093.js bleibt unverändert vorhanden. Nach GitHub-Pages-Deployment Ctrl+F5. Bei einer fehlenden Datei erscheint nun ein konkreter Startfehler statt eines leeren Menüs.
- Keine Änderung an Adminpasswort, Zugangscodes, sonstigen Rätselinhalten, Steuerung oder Physik.
- Neuer Startketten-Test: Beide Anmeldewege, alle drei Kampagnen und 33 tatsächliche Raumaufbauten sowie die Fehlerbehandlung bei fehlenden 3D-Dateien. Browser-DOM und GPU-Renderer werden im Test simuliert; kein Live-GitHub-/WebGL-Test.

## Neu in 0.9.0
- Glastafel und Hologramm-Projektor in allen drei Tutorials und allen 30 Mathematiklevels. Die sechs Originalkörper des Tutorials sind nach der Zuordnung für die Projektion ausleihbar.
- Grundlagen Level 1: Fibonacci-Folge vervollständigen; elf Quadrate mit Viertelkreisen und Zapfenfoto und zwei Original-GLB-Hologramme (v0.9.3). Level 2: Summe der ersten neun ungeraden Zahlen; animiertes Umlegen zu Quadraten. Beide sind zusätzliche Pflichtstationen.
- Planimetrie (Level 4) und Körperlabor (Level 8): eigenständige Körperwerkbank mit animierten Netzen. Andere Levels: Grundfunktionen als Vorbereitung auf weitere Lernvisualisierungen. Siehe GEOMETRIE-HOLOGRAMME.md.

## Verbindlicher Aufbau
- Drei Kampagnen mit je zehn Mathematikleveln und einem gemeinsamen Tutorial. Niveau und Werte variieren mit der Kampagne. Alle 33 Räume sind als Entwicklungsprototypen betretbar.
- Tutorial: ursprüngliche Werkbänke im grösseren Raum am Rand, Beamer, PC-Recherche, Zahlentafeln, Körper auf Stellplätze stellen, Flächennamen zuordnen, Balkenwaage mit Messinggewichten, 3-/5-Liter-Eimerrätsel an der tarierten Digitalwaage, Tangram-Quadrat und SOMA-Würfel, in freier Reihenfolge. Keine Quiz- oder Texteingabe-Aufgaben; PC-Recherche bleibt als Bedienungsübung.
- Keine Mathe-Tastenfelder, +/- Eingaben, Multiple-Choice-Tafeln, isolierten Textfragen oder Prüfknöpfe bei den bestehenden Stationen. Die neuen Zahlenaufgaben auf der Glastafel haben bewusst eine direkte Zahleneingabe. Mathematische Grössen, Namen, Einheiten und Formen sind direkt am Werkstück oder an der Apparatur sichtbar. Jede Station besitzt zusätzlich genau einen kurzen schriftlichen Arbeitsauftrag oberhalb der Apparatur; die Aufgaben der Flüssigkeitsstationen enthalten die tatsächlich generierten Brüche.
- Die Aufgabe wird durch den räumlichen Endzustand gelöst. Erst die korrekte vollständige Anordnung führt zum Aufgabenjingle und zur Freigabe. Die Tür öffnet sich automatisch nach allen Stationen einschliesslich SOMA und Tangram, in jedem Level. Die Statusleuchte der Apparatur wechselt von Bernstein zu Grün.
- Werkstücke können aus einer Fehlanordnung wieder herausgenommen werden. Die grüne Vorschau bezeichnet einen freien passenden Stellplatz, nicht die mathematische Richtigkeit. Werkstücktransporte benutzen die Kollisionsprüfung der bestehenden Engine.
- levels/soma-room.js, levels/tangram-room.js, core/soma-model.js, core/tangram-model.js, components/soma-geometry.js und core/lab-engine.js wurden nicht verändert. Die Steuerung der beiden Goldstandard-Module bleibt exakt erhalten.

## Steuerung
WASD / Pfeiltasten zum Gehen, Maus zum Blickwechsel. Linksklick auf ein Werkstück greift es. Mit dem nächsten Linksklick in eine markierte Halterung einsetzen. Rechtsklick legt freie Werkstücke ab. X löst ggf. den Griff. SOMA-/Tangram-Drehung unverändert mit Q/E, R/F, T/G; Mausrad verändert Greifentfernung. Getriebe: alle drei Zahnräder aufstecken, ein montiertes Zahnrad auswählen und mit E einen Zahn vorwärts bzw. Q einen Zahn zurück drehen; die miteinander gekoppelten Zahnräder drehen sich animiert. Spiegel, Regler und Gelenke am tatsächlichen Werkstück greifen und die Maus bewegen; erneut klicken, um die Position zu arretieren. Im Tutorial-Wasserwerk Eimer per Linksklick greifen. Unter den Hahn bewegen und auf der blau markierten Fläche abstellen: Der Eimer füllt sich. Das Zielgefäss (auch seine sichtbare Vorderseite) oder den Ausguss anvisieren: Der Rand leuchtet blau. Rechtsklick führt den getragenen Eimer auf einem kollisionsgeprüften Weg über das Ziel, kippt ihn und giesst um bzw. leert ihn. Ohne Ziel bleibt der Eimer in der Hand; mit Linksklick lässt er sich abstellen. In allen mathematischen Flüssigkeitsstationen: Messzylinder per Linksklick aufnehmen und selbst tragen. Wasserhahn, ein anderes Gefäss oder den Ausguss anvisieren; der Zielring leuchtet blau. Rechtsklick startet den jeweils passenden, animierten Wassertransfer. Linksklick stellt frei ab.

## Stationen
| Thema | Physische Apparaturen |
|---|---|
| Bruchlabor / rationale Zahlen | Kreis- und Rechteckmodelle, Rangierbahn, Kürzen/Erweitern mit Werkstücken, gleichwertige Brüche, Kreissegmente, Addieren und Subtrahieren durch Übergiessen, Eimerrätsel |
| Primzahlen | Sortiersieb, Faktorbaum, Packregal (ggT), montierbare Zahnräder (kgV), animierte Zugfahrplan-Uhr |
| Gleichungen / Terme | Gewichtsgleichgewicht, Termplatten, Temperaturregler, Bruchgleichwertigkeit |
| Geometrie | Umfangsrahmen, rechtwinklige Platten mit Aussparungen, zusammengesetzte Dreiecke, Kreisrad, Flächentransfer nach Pythagoras |
| Binomische Formeln | Flächenplatten für (a+b)² und (a−b)², Differenz der Quadrate, Faktorbaum und Waage |
| Winkel | Gegriffene Winkelzeiger, Spiegelreflexion und symmetrischer Strahlengang |
| Koordinaten | Fussbodenraster, Koordinaten-Steckfeld, Funktionsgraph, Verhältnisregal und Diagramm |
| Körper | Einheitswürfel, faltbares Würfelnetz, Messzylinder, Oberflächenplatten |
| Proportion | Flüssigkeitsmischung, proportionale Füllstände, Verhältniswerk, Bruchmodell, Diagramm |
| Transfer | Energie-Diagramm, Kugeln, kombinatorische Relais, Waage, Flächentransfer, Flüssigkeiten, Getriebe |

## Flüssigkeitsmechanik der Mathematiklevel
Alle Messzylinder haben denselben Innendurchmesser: real **80 mm**, Darstellung im Modellmassstab **3:1** (24 cm Innendurchmesser in der Spielwelt, ein Weltmeter entspricht einem Drittelmeter am realen Gefäss). Alle Volumina und Füllhöhen werden aus dieser Geometrie berechnet: V = πr²h. 1 Liter = 1000 ml = 1000 cm³. Das gemeinsame Ganze beträgt 1’200 ml: jede Kapazität ist ein exakt dargestellter Bruch dieses Ganzen. Dritteleinheiten, Sechstel, Achtel, Zwölftel und Fünftel haben dadurch ganzzahlige Millilitervolumina. Zylinderhöhen sind proportional zur Kapazität; jedes Gefäss ist bei Spielbeginn entweder randvoll oder leer. Auf jedem Glas ist ausschliesslich sein Bruchanteil einmal als transparenter, gekrümmter Aufdruck zu sehen; keine ml-/Literangaben, Skalen oder rechteckigen Etiketten. Der Bruchaufdruck dreht sich zum Spieler. Die Volumina werden weiterhin intern exakt berechnet. Die Additions-, Subtraktions-, Misch- und Proportionsaufgaben enthalten 9 bis 11 Gefässe, darunter Mehrfachstücke und nicht benötigte Distraktoren. Ein klassisches Eimerrätsel bleibt auf zwei leere Gefässe beschränkt, damit sein mathematisches Rätsel nicht trivialisiert wird. Das Gameplay-Tutorial ist vom Bruchlabor getrennt: Es verwendet zwei leere, frei tragbare 3- und 5-Liter-Eimer ohne Skalen. Der Behälter auf der digitalen Waage ist auf 0 kg tariert und muss mit genau 4 Litern Wasser (4 kg nach der schulischen Näherung 1 l = 1 kg) gefüllt werden. Bei Überfüllung kann der Behälter mit dem Ablassventil vollständig geleert werden. Gezieltes Füllen bis zur Randhöhe, vollständiges Entleeren, Umgiessen bis die Quelle leer oder das Ziel voll ist. Farben bleiben als getrennte Flüssigkeitsschichten erhalten.

Die Quellgefässe werden von Hand getragen. Nach Rechtsklick fahren sie kollisionsgeprüft in die Ausgiessposition, kippen und kehren an die zuletzt gehaltene Position zurück. Rund geformte Metallhähne mit Auslauf, Hebel und Dichtungen; ein synthetisch erzeugter, zeitlich begrenzter Wasserklang begleitet den Flüssigkeitsstrom. Erfolgreiches Umgiessen ist mengenbilanziert. Der Strahl verwendet ein dynamisches Netz mit veränderlichem Radius, Krümmung und Tropfen; die Oberflächen werden wellenförmig deformiert. Im geneigten Gefäss wird die freie Oberfläche näherungsweise horizontal aus dem Volumen berechnet. Die Bewegung hält an, wenn ein Festkörper oder die Spielerfigur den Weg blockiert. Wasserhahn und Ausguss haben blaue Zielkreise; die Gefässauswahl hat zielgerichtete Leuchtkreise.

Dies ist eine analytische, volumenbasierte Spielsimulation, keine CFD-Fluidsimulation. Die modellierten Apparaturen sind Entwicklungsprototypen; insbesondere die Verzahnung nutzt vereinfachte Kollisionskörper und die mathematische Feinausarbeitung aller Stationen, Animationen und Schwierigkeitsabstufungen bleibt Gegenstand weiterer Spieltests.

## Projektstandard v2.0
Die neue Direktive steht in AGENTS.md. Die aktuelle Revision überarbeitet die Flüssigkeitsstationen; im Tutorial wurden nur Wasserhahn, Geräusch und Beschriftungen angepasst. Alle anderen Stationen, SOMA, Tangram und die gemeinsame Engine bleiben unverändert.

## Technische Architektur
- core/spatial-station.js: räumliche Halterungen, Einrastvorschau, gemeinsame Zustandsauswertung, Schieber und Drehachsen.
- levels/spatial-machines.js: mathematische Werkstücke, Apparaturen und ihre direkte Interaktion.
- levels/liquid-lab.js: einheitliche Glasgeometrie, Skalierung, Zielkreise, Flüssigkeitsschichten, Weg und Animation.
- levels/spatial-room.js: zentrale Stationen-Registrierung sämtlicher Mathematiklevel und Verteilung im Raum.
- levels/tutorial-room.js und levels/tutorial-workbenches.js: Level 0 mit ursprünglichen, an den Rand versetzten Tischen und eigenen haptischen Stationen, kurze Aufträge an jeder Werkbank. levels/tutorial-water-v084.js: isolierte Wasserwerk-Mechanik mit tragbaren Eimern und Digitalwaage. Tutorialablauf, gemeinsame Physik und SOMA/Tangram bleiben für nachfolgende Änderungen geschützt.
- config.js: Kampagnen, Videos und Schabi-Adressen; die bestehenden Vigenère-Schlüsselwörter und ihre Reihenfolge bleiben unverändert.

## Testzugang und Arbeitsstand
Der separate Button **Adminzugang** auf der Startseite öffnet eine Passwortabfrage (Passwort: **tuulikki**). Danach lassen sich alle 33 Räume unabhängig vom Spielernamen direkt starten. Im Spiel bietet der Admin-Levelwechsel Neustart und Wechsel zwischen den Kampagnen. Die Sitzung gilt bis zur Abmeldung, dem Wechsel zum normalen Spielerzugang oder dem Neuladen der Seite. Der Spielername allein schaltet keine Levels frei. Für normale Spieler öffnet der Code immer das **nachfolgende** Level. Username und Code sind wie bisher zu notieren. Der Adminmodus ist ein clientseitiger Testzugang, kein abgesicherter Server-Adminzugang.

Beamer und PC sind in jedem Raum vorhanden. Vorhandene Videos bleiben erhalten, weitere Videos und Schabi-Seiten können in config.js ergänzt werden.

## Prüfstand
npm test führt automatisierte Tests der gemeinsamen Festkörperphysik, der unveränderten Goldstandard-Puzzles, der Vigenère-Fortschrittscodes, aller 33 Raumaufbauten, zufälliger Aufgabenvariationen, Gefässgeometrie und Mengenbilanz, kollisionsfreier Beispiel-Transferbewegungen, tatsächlicher Einrastvorgänge, Blickausrichtung der Bruchbeschriftungen, physisch kollisionsfreier Additions- und Subtraktionstransfers und des kgV-Getriebeantriebs per Q/E aus. Kein WebGL-Browser-End-to-End-Test in dieser Umgebung; ein vollständiges manuelles Durchspielen sämtlicher Varianten steht noch aus.

Lokal: python -m http.server 8000, dann im Browser http://localhost:8000. Keine externen JavaScript-CDNs und kein Build-Schritt.

## v0.8.7 · Zahnradstation in Level 2
Alle drei Level-2-Räume: realistisches, bereits montiertes Stirnradgetriebe mit gleichmässiger Teilung, Evolventen-Zahnflanken, alternierenden Drehrichtungen, metallischen Oberflächen, Bohrungen und Markierungen. Die Lernenden berechnen die kleinste positive Anzahl ganzer Umdrehungen von Rad A, stellen sie an der Maschine ein und starten den Antrieb. Die Maschine läuft tatsächlich bis zur eingegebenen Umdrehungszahl. Nur der erste gemeinsame Markentreffer gibt den Antrieb frei; falsche Versuche werden zurückgefahren. Level 0, sämtliche anderen Stationen und die bisherige Getriebestation in der Abschlussmission bleiben unverändert.
