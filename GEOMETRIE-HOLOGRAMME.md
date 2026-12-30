# Escape the Maths · v0.9.0 — Holografische Lernwerkzeuge

Dieses Update über das vollständige Projekt v0.8.9 entpacken, Dateien ersetzen und Ordner zusammenführen. Keine zusätzlichen CDN-Abhängigkeiten.

## Raumaufbau und Bedienung

- Die Glastafel (vorne links) und der Projektor (vorne rechts) sind in allen 33 Räumen vorhanden. Die bestehenden Puzzle-Positionen, Aufgaben, Codes, Steuerung und Kollisionsphysik sind unverändert. Alle neuen Projektionsteile sind Geister; nur die Originalkörper aus dem Tutorial behalten ihre bisherigen physischen Eigenschaften.
- Glastafel: geschwungene Linie, Gerade, Strahl und Strecke am Diagramm greifen. Q/E, R/F, T/G drehen um feste Raumachsen. Links-/Rechtsklick oder X geben das Lichtobjekt frei; es flitzt zur Tafel zurück. Die Gerade endet erst an den Raumwänden und wird in beide Richtungen dargestellt; der Strahl hat nur einen Anfang, die Strecke zwei Endpunkte. Vier Funktionsfamilien lassen sich an der Tafel auswählen.
- Tutorial: Sobald alle sechs Originalkörper richtig zugeordnet worden sind, kann man diese am ursprünglichen Tisch aufnehmen und zum Lichtkegel tragen. Damit bleibt die ursprüngliche Station gelöst; es gibt keinen zweiten Sortimentstisch. Das Netz selbst anklicken, um den Körper aus der Projektion zu nehmen. Ausserhalb des Kegels ablegen, um ihn in seinen korrekt zugeordneten Stellplatz zurückzubringen.
- Planimetrie (Level 4) und Körperlabor (Level 8): acht Körper am eigenen Sortimentstisch. Einen Körper greifen, in den Lichtkegel tragen (blauer Ring) und ablegen. Das Netz faltet sich, schliesst sich, öffnet sich und wechselt selbstständig zum nächsten Netz. Leuchtendes Netz anklicken, um die Animation zu stoppen und den Körper wieder zu greifen.
- Würfel 11, Quader 54, Dreiecksprisma 25, quadratische Pyramide 11, Tetraeder 2 kongruenzbereinigte, nicht überlappende Netze. Für Zylinder und Kegel wird je ein Mantelnetz mit Grundfläche(n) gezeigt. Bei der Kugel ist das Streifenmodell nur eine Annäherung (kein exaktes planares Netz).
- In den übrigen Levels können die Geometriefunktionen und ein Würfelnetz am Projektor erkundet werden. Weitere themenspezifische Visualisierungen können später ergänzt werden.

## Grundlagen

### Level 1 · Fibonacci
Klicke die vier fehlenden Zahlenfelder an und tippe die Zahlen. Enter wechselt zum nächsten Feld. Bestätige alle vier Zahlen gemeinsam. Nach einer richtigen Eingabe werden die elf Fibonacci-Quadrate nacheinander aufgebaut und die Viertelkreise mit dem jeweiligen Radius der Quadratseite gezogen. Die Darstellung passt den Massstab dem wachsenden Rechteck an.

Anschliessend zeigt ein mathematisch konstruiertes Zapfenmodell die gegenläufigen Familien von 8 und 13 Spiralzügen. Der goldene Winkel steuert die Schuppenanordnung, und jede Familie enthält genau so viele Spiralzüge. Die hochgeladene Zapfenvorlage ist eine schematische Zeichnung; das Modell behauptet keine Auszählung eines echten Fotos. Die Zahlenfolge kann über die Tafel wiederholt werden.

### Level 2 · Ungerade Zahlen
Gib die Summe der ersten neun ungeraden Zahlen auf der Glastafel ein. Danach wird jede Zahl als zwei Reihen von n−1 Einheitsquadraten und einem farbigen Eckquadrat aufgebaut. Dieselben Quadrate werden animiert zu einem Winkel umgeordnet und an das vorhergehende Quadrat geschoben. Am Ende steht das 9×9-Quadrat.

Die beiden Lernstationen zählen nach richtiger Eingabe und vollständigem Animationsdurchlauf als gelöst. Die Glastafel kann auch auf die Geometrieansicht umgeschaltet werden. Die bestehenden Rätsel bleiben Pflicht.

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
