# Escape the Maths · v0.8.8 — Geometrie-Hologramme
Update für ein bestehendes vollständiges Projekt v0.8.6 oder v0.8.7. Dateien aus dem ZIP unter Beibehaltung der Ordnerstruktur ersetzen/ergänzen. Nicht das vollständige Projekt; die unveränderten Basisdateien bleiben im Repository. Keine zusätzlichen CDN-Abhängigkeiten.

## Level 4 in allen drei Escaperooms
- Die sechs bisherigen Geometriestationen, Tangram und bestehende Levelcodes bleiben unverändert. In der bereitgestellten Version war hier kein SOMA vorhanden. Ein zweites, freiwilliges SOMA-Puzzle steht deshalb im hinteren linken Viertel; Tangram bleibt exakt am ursprünglichen Ort (0,0). Die beiden neuen Lernwerkzeuge sind freiwillig und ändern weder die Anzahl der Pflichtaufgaben noch die Lösungskontrolle.
- Glastafel (links vorne): Linie, Gerade, Strahl und Strecke am Diagramm greifen. Q/E, R/F, T/G drehen um feste Raumachsen. Links-/Rechtsklick oder X geben das Lichtobjekt frei; es flitzt zur Tafel zurück. Die Gerade hat keine Endpunkte und wird in beide Richtungen am Raum abgeschnitten; der Strahl hat nur einen Anfang, die Strecke zwei Endpunkte. Vier Funktionsfamilien lassen sich direkt auf der Tafel wählen.
- Projektor (rechts vorne): Einen der acht Körper am Tisch greifen, zum Lichtkegel tragen (blauer Ring) und ablegen. Das Netz faltet sich, schliesst sich, öffnet sich und wechselt zum nächsten Netz. Das leuchtende Netz selbst anklicken, um die Animation zu stoppen und den Körper wieder zu greifen. Ausserhalb des Kegels ablegen, um ihn auf seinen beschrifteten Platz zurückzulegen. Beim Austausch wird der vorherige Körper ebenfalls zurückgelegt.
- Würfel 11, Quader 54, Dreiecksprisma 25, quadratische Pyramide 11, Tetraeder 2 kongruenzbereinigte, nicht überlappende Netze. Bei Zylinder/Kegel wird je ein korrektes Mantelnetz mit Grundflächen gezeigt. Bei der Kugel ist das Streifenmodell ausdrücklich nur eine Annäherung (kein exaktes planares Netz).
- Alle neuen Bestandteile sind Geister und nutzen die vorhandene Zeige-/Tragsteuerung. Physische SOMA-/Tangram-Teile und ihre bestehenden Kollisionen bleiben unverändert.

## Schnittstellen
levels/geometry-holograms.js: installGeometryHolograms(ctx) liefert {board,projector,bloom}.
- board.drawFunction(fn,{label,range}), board.drawPoint(x,y,name), board.drawGeometry(kind,a,b,name), board.drawAngle(vertex,a,b,name), board.clearAnnotations()
- projector.setFoldingProgress(p) (0 = flach, 1 = gefaltet), projector.update(dt)
- Automatische Animationen und Cleanup werden durch die vorhandene Level-Schleife gesteuert.
- Glühen: eigener selektiver Renderpass mit halber Auflösung, horizontaler/vertikaler Gauß-Weichzeichnung und additiver Komposition. Three.js-Postprocessing-Addons sind im vorhandenen Offline-Vendor nicht enthalten, deshalb keine externen Importe von EffectComposer/UnrealBloomPass. Nur der Hologramm-Layer glüht. Die Renderer-Methode wird beim Levelwechsel wiederhergestellt.

## Prüfung
npm test prüft die bestehenden Rätsel, den Tutorial-Quellcode-Schutz und die neuen Falt-, Kollisions-, Raycast-, Aufnahme- und Freigabelogiken. Ein echter WebGL-Render-/FPS-Test konnte mangels ausführbarer Browserinstallation nicht durchgeführt werden; die GPU-Darstellung bitte im Zielbrowser prüfen.
