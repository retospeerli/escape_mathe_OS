# Escape the Maths · v0.8.2
**Autor: Reto Speerli** · 3D-Mathematik-Escape-Room für die Schweizer Oberstufe.

## Update
Dieses Update über die bestehende Version **v0.8.1** entpacken (Dateien ersetzen, Ordner zusammenführen). Unveränderte Dateien, insbesondere Three.js, bestehende Videos, SOMA und Tangram, bleiben im Repository. GitHub Pages wie bisher ausliefern. Browser-Cache neu laden.

## Verbindlicher Aufbau
- Drei Kampagnen mit je zehn Mathematikleveln und einem gemeinsamen Tutorial. Niveau und Werte variieren mit der Kampagne. Alle 33 Räume sind als Entwicklungsprototypen betretbar.
- Tutorial: Beamer, PC-Recherche, Zahlentafeln, geometrische Körper, Flächen, Balkenwaage, Wasserwerk, Tangram-Quadrat, zuletzt SOMA-Würfel.
- Keine Mathe-Tastenfelder, +/- Eingaben, Multiple-Choice-Tafeln, isolierten Textfragen oder Prüfknöpfe im Spiel. Mathematische Grössen, Namen, Einheiten und Formen sind direkt am Werkstück oder an der Apparatur sichtbar. Jede Station ausserhalb des Tutorials hat zusätzlich genau einen kurzen schriftlichen Arbeitsauftrag oberhalb der Apparatur; die Aufgaben der Flüssigkeitsstationen enthalten die tatsächlich generierten Brüche.
- Die Aufgabe wird durch den räumlichen Endzustand gelöst. Erst die korrekte vollständige Anordnung führt zum Aufgabenjingle und zur Freigabe. Die Tür öffnet sich automatisch nach allen Stationen und Bauplatten. Die Statusleuchte der Apparatur wechselt von Bernstein zu Grün.
- Werkstücke können aus einer Fehlanordnung wieder herausgenommen werden. Die grüne Vorschau bezeichnet einen freien passenden Stellplatz, nicht die mathematische Richtigkeit. Werkstücktransporte benutzen die Kollisionsprüfung der bestehenden Engine.
- levels/soma-room.js, levels/tangram-room.js, core/soma-model.js, core/tangram-model.js, components/soma-geometry.js und core/lab-engine.js wurden nicht verändert. Die Steuerung der beiden Goldstandard-Module bleibt exakt erhalten.

## Steuerung
WASD / Pfeiltasten zum Gehen, Maus zum Blickwechsel. Linksklick auf ein Werkstück greift es. Mit dem nächsten Linksklick in eine markierte Halterung einsetzen. Rechtsklick legt freie Werkstücke ab. X löst ggf. den Griff. SOMA-/Tangram-Drehung unverändert mit Q/E, R/F, T/G; Mausrad verändert Greifentfernung. Getriebe: alle drei Zahnräder aufstecken, ein montiertes Zahnrad auswählen und mit E einen Zahn vorwärts bzw. Q einen Zahn zurück drehen; die miteinander gekoppelten Zahnräder drehen sich animiert. Spiegel, Regler und Gelenke am tatsächlichen Werkstück greifen und die Maus bewegen; erneut klicken, um die Position zu arretieren. Im Wasserwerk ein Quellgefäss und dann das Zielgefäss, den Wasserhahn oder den Ausguss anvisieren und anklicken. Der Quell- und Zielkreis erscheint direkt an der Apparatur.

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
Alle Messzylinder haben denselben Innendurchmesser: real **80 mm**, Darstellung im Modellmassstab **3:1** (24 cm Innendurchmesser in der Spielwelt, ein Weltmeter entspricht einem Drittelmeter am realen Gefäss). Alle Volumina und Füllhöhen werden aus dieser Geometrie berechnet: V = πr²h. 1 Liter = 1000 ml = 1000 cm³. Das gemeinsame Ganze beträgt 1’200 ml: jede Kapazität ist ein exakt dargestellter Bruch dieses Ganzen. Dritteleinheiten, Sechstel, Achtel, Zwölftel und Fünftel haben dadurch ganzzahlige Millilitervolumina. Zylinderhöhen sind proportional zur Kapazität; jedes Gefäss ist bei Spielbeginn entweder randvoll oder leer. Die hochauflösende ml-Skala auf dem Glas dreht sich zum Spieler, und Bruch- und ml-Beschriftung sind stets zur Kamera ausgerichtet. Die Additions-, Subtraktions-, Misch- und Proportionsaufgaben enthalten 9 bis 11 Gefässe, darunter Mehrfachstücke und nicht benötigte Distraktoren. Ein klassisches Eimerrätsel bleibt auf zwei leere Gefässe beschränkt, damit sein mathematisches Rätsel nicht trivialisiert wird. Das Gameplay-Tutorial ist vom neuen Bruchlabor getrennt: Es verwendet unverändert das Wasserwerk von v0.8.0 mit zwei leeren Gefässen. Grüne horizontale Linie für Sollvolumen. Gezieltes Füllen bis zur Randhöhe, vollständiges Entleeren, Umgiessen bis die Quelle leer oder das Ziel voll ist. Farben bleiben als getrennte Flüssigkeitsschichten erhalten.

Die Quellgefässe fahren auf geglätteten Bahnen, bewegen sich in die Ausgiessposition, kippen und kehren zur Ablage zurück. Erfolgreiches Umgiessen ist mengenbilanziert. Der Strahl verwendet ein dynamisches Netz mit veränderlichem Radius, Krümmung und Tropfen; die Oberflächen werden wellenförmig deformiert. Im geneigten Gefäss wird die freie Oberfläche näherungsweise horizontal aus dem Volumen berechnet. Die Bewegung hält an, wenn ein Festkörper oder die Spielerfigur den Weg blockiert. Wasserhahn und Ausguss haben blaue Zielkreise; die Gefässauswahl hat zielgerichtete Leuchtkreise.

Dies ist eine analytische, volumenbasierte Spielsimulation, keine CFD-Fluidsimulation. Die modellierten Apparaturen sind Entwicklungsprototypen; insbesondere die Verzahnung nutzt vereinfachte Kollisionskörper und die mathematische Feinausarbeitung aller Stationen, Animationen und Schwierigkeitsabstufungen bleibt Gegenstand weiterer Spieltests.

## Technische Architektur
- core/spatial-station.js: räumliche Halterungen, Einrastvorschau, gemeinsame Zustandsauswertung, Schieber und Drehachsen.
- levels/spatial-machines.js: mathematische Werkstücke, Apparaturen und ihre direkte Interaktion.
- levels/liquid-lab.js: einheitliche Glasgeometrie, Skalierung, Zielkreise, Flüssigkeitsschichten, Weg und Animation.
- levels/spatial-room.js: zentrale Stationen-Registrierung sämtlicher Mathematiklevel und Verteilung im Raum.
- levels/tutorial-room.js: wiederhergestelltes Gameplay-Tutorial v0.8.0; eigene versionierte Kopien der damaligen Stations- und Flüssigkeitsmechaniken (*-tutorial-v080.js). Diese Dateien und die Tutorial-spezifische Logik in main.js sind für weitere Updates gesperrt. Keine neuen Anleitungen an den Tutorial-Apparaturen, stattdessen die originalen Tutorial-Hinweise.
- config.js: Kampagnen, Videos und Schabi-Adressen; die bestehenden Vigenère-Schlüsselwörter und ihre Reihenfolge bleiben unverändert.

## Testzugang und Arbeitsstand
Spielername **tuulikki** ermöglicht den direkten Zugriff auf alle 33 Räume, ohne Zugangscode. Im Spiel bietet der Admin-Levelwechsel Neustart und Wechsel zwischen den Kampagnen. Für gewöhnliche Spielernamen öffnet der Code immer das **nachfolgende** Level. Username und Code sind wie bisher zu notieren. Der Masteruser ist ein clientseitiger Testzugang, kein abgesicherter Server-Adminzugang.

Beamer und PC sind in jedem Raum vorhanden. Vorhandene Videos bleiben erhalten, weitere Videos und Schabi-Seiten können in config.js ergänzt werden.

## Prüfstand
npm test führt automatisierte Tests der gemeinsamen Festkörperphysik, der unveränderten Goldstandard-Puzzles, der Vigenère-Fortschrittscodes, aller 33 Raumaufbauten, zufälliger Aufgabenvariationen, Gefässgeometrie und Mengenbilanz, kollisionsfreier Beispiel-Transferbewegungen, tatsächlicher Einrastvorgänge, Blickausrichtung der Bruchbeschriftungen, physisch kollisionsfreier Additions- und Subtraktionstransfers und des kgV-Getriebeantriebs per Q/E aus. Kein WebGL-Browser-End-to-End-Test in dieser Umgebung; ein vollständiges manuelles Durchspielen sämtlicher Varianten steht noch aus.

Lokal: python -m http.server 8000, dann im Browser http://localhost:8000. Keine externen JavaScript-CDNs und kein Build-Schritt.
