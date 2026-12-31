# Escape the Maths · v0.9.5 — Holografische Lernwerkzeuge

Dieses Update über das vollständige Projekt v0.9.4 entpacken, Dateien ersetzen und Ordner zusammenführen. Keine zusätzlichen CDN-Abhängigkeiten.

## Raumaufbau und Bedienung

- Die Glastafel (links) und der Projektor (rechts) haben in allen 33 Räumen denselben Platz bei der Beamerleinwand des 28 × 28 m grossen Raums, links und rechts im Abstand von gut 5 m zur Mittelachse. Beide Werkzeuge sind direkt zur Raummitte ausgerichtet, sodass die Leinwand zwischen ihnen sichtbar bleibt. SOMA und Tangram stehen beidseits der Ausgangstür; beide sind in allen Levels Pflicht (Reihenfolge frei). Die bestehenden Modelle, übrigen Aufgaben, Codes, Steuerung und Kollisionsphysik bleiben unverändert. Alle neuen Projektionsteile sind Geister; nur die Originalkörper aus dem Tutorial behalten ihre bisherigen physischen Eigenschaften.
- Glastafel: geschwungene Linie, Gerade, Strahl und Strecke am Diagramm greifen. Q/E, R/F, T/G drehen um feste Raumachsen. Links-/Rechtsklick oder X geben das Lichtobjekt frei; es flitzt zur Tafel zurück. Die Gerade endet erst an den Raumwänden und wird in beide Richtungen dargestellt; der Strahl hat nur einen Anfang, die Strecke zwei Endpunkte. Elf einzelne Ansichten lassen sich über die beiden Pfeile durchblättern: vier Linienarten, Punkt, Winkel, Koordinatensystem und vier Funktionsfamilien. Immer nur eine Ansicht gleichzeitig.
- Tutorial: Sobald alle sechs Originalkörper richtig zugeordnet worden sind, kann man diese am ursprünglichen Tisch aufnehmen und zum Lichtkegel tragen. Damit bleibt die ursprüngliche Station gelöst; es gibt keinen zweiten Sortimentstisch. Das Netz selbst anklicken, um den Körper aus der Projektion zu nehmen. Ausserhalb des Kegels ablegen, um ihn in seinen korrekt zugeordneten Stellplatz zurückzubringen.
- Planimetrie (Level 4) und Körperlabor (Level 8): acht Körper am eigenen Sortimentstisch. Einen Körper greifen, in den Lichtkegel tragen (blauer Ring) und ablegen. Jeder Zyklus beginnt mit dem vollständigen Körper, entfaltet das Netz, hält es offen und faltet es vollständig zurück zum Körper. Erst dann wird das nächste Netz ausgewählt. Leuchtendes Netz anklicken, um die Animation zu stoppen und den Körper wieder zu greifen.
- Würfel 11, Quader 54, Dreiecksprisma 25, quadratische Pyramide 11, Tetraeder 2 kongruenzbereinigte, nicht überlappende Netze. Für Zylinder und Kegel wird je ein Mantelnetz mit Grundfläche(n) gezeigt. Bei der Kugel ist das Streifenmodell nur eine Annäherung (kein exaktes planares Netz).
- In den übrigen Levels können die Geometriefunktionen und ein Würfelnetz am Projektor erkundet werden. Weitere themenspezifische Visualisierungen können später ergänzt werden.

## Grundlagen

### Level 1 · Fibonacci
Klicke die vier fehlenden Zahlenfelder an und tippe die Zahlen. Enter wechselt zum nächsten Feld. Bestätige alle vier Zahlen gemeinsam. Nach einer richtigen Eingabe werden die elf Fibonacci-Quadrate nacheinander aufgebaut und die Viertelkreise mit dem jeweiligen Radius der Quadratseite gezogen. Die Darstellung passt den Massstab dem wachsenden Rechteck an.

Anschliessend wird das bereitgestellte echte Zapfenfoto angezeigt. Die Kurven verlaufen durch manuell ausgewählte Stützpunkte an sichtbaren Schuppen. Zuerst erscheinen acht cyanfarbene, danach dreizehn goldfarbene Spiralzüge in Gegenrichtung, jeweils einzeln und als angenäherte Lesart des Fotos (keine exakte mathematische Kurve oder gesicherte botanische Vermessung). Der Originalzapfen rotiert gleichzeitig im Hologramm. Danach erscheint der Ammonit Discoscaphites conradi als Original-GLB. Seine Spiralform wird nicht als Nachweis einer exakten goldenen Spirale ausgegeben. Die drei Ansichten lassen sich nach Abschluss einzeln erneut ansehen; die ganze Animation bleibt wiederholbar.

Die gelieferten Dateien unter assets/holograms/ bleiben unverändert. levels/local-glb.js lädt eingebettete Dreiecksgeometrien, die originalen Node-Transformationen, UVs und Basisfarbtexturen. Ein eigener Scanlinien-/Fresnel-Shader erzeugt die Projektion; keine neuen externen Bibliotheken oder Kollisionskörper. Die Anzeige meldet fehlende Dateien, ohne den Raumstart zu blockieren.

### Level 2 · Ungerade Zahlen
Gib die Summe der ersten neun ungeraden Zahlen auf der Glastafel ein. Danach wird jede Zahl als zwei Reihen von n−1 Einheitsquadraten und einem farbigen Eckquadrat aufgebaut. Dieselben Quadrate werden animiert zu einem Winkel umgeordnet und an das vorhergehende Quadrat geschoben. Am Ende steht das 9×9-Quadrat.

Gleichzeitig fällt im Hologramm eine Kugel (idealer freier Fall aus der Ruhe, ohne Luftwiderstand) von oben nach unten. Bei 9,81 m/s² und neun gleich langen Zeitabschnitten von je 0,10 s wachsen die neun verbundenen, farbig unterschiedenen Strecken nach s = ½gt². Eine Längeneinheit entspricht 4,905 cm; die Teilstrecken entsprechen 1, 3, 5, …, 17 Einheiten. Die Zeitlupe läuft synchron zu den neun Schritten der Quadratanimation; Strecken und Anzeigen sind proportional, das Modell ist verkleinert. Nach 0,90 s beträgt die Strecke 3,97305 m = 81 Einheiten. Beim Wiederholen beginnen Ball und alle Strecken wieder am Start.

Die beiden Lernstationen zählen nach richtiger Eingabe und vollständigem Animationsdurchlauf als gelöst. Die Glastafel kann auch auf die Geometrieansicht umgeschaltet werden. Die mathematischen Stationen und beide Bauplatten sind in allen Räumen Pflicht, ohne vorgeschriebene Reihenfolge.

## Schnittstellen
- levels/geometry-holograms.js: installGeometryHolograms(ctx,{module,tutorialBodies,lessonKind}) liefert {board,projector,bloom,lesson,layout}.
- board.drawFunction(fn,{label,range}), board.drawPoint(x,y,name), board.drawGeometry(kind,a,b,name), board.drawAngle(vertex,a,b,name), board.clearAnnotations()
- projector.setFoldingProgress(p) (0 = flach, 1 = gefaltet), projector.previewNet(kind), projector.update(dt)
- levels/figurative-maths.js: reine mathematische Modelle, die Canvas- und 3D-Projektionen synchron antreiben.
- Automatische Animation und Cleanup in der vorhandenen Level-Schleife.
- Glühen: eigener selektiver Renderpass mit halber Auflösung, horizontaler/vertikaler Gauß-Weichzeichnung und additiver Komposition. Three.js-Postprocessing-Addons sind im vorhandenen Offline-Vendor nicht enthalten, deshalb keine neuen externen Importe von EffectComposer/UnrealBloomPass. Nur der Hologramm-Layer glüht; beim Levelwechsel wird die Renderer-Methode wiederhergestellt.

Didaktische Anregung: [Figurierte Zahlen, Prof. Dr. Peter Berger](https://www.prof-dr-berger.de/_figurint-zahl.htm). Die Visualisierungen sind eigenständige mathematische Konstruktionen.

## Prüfung
npm test prüft die bestehenden Rätsel, Tutorial-Quellcode-Schutz, Raycasts, Kollisionsfreiheit, Falt- und Greiflogik sowie die neuen mathematischen Modelle und Eingaben. Ein echter WebGL-Render-/FPS-Test war mangels ausführbarer Browserinstallation nicht möglich.
