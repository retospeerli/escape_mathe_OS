# Verbindliche System-Direktive v2.0 – Qualitätsstandard

Die früheren Verbote von Tischen und Tafeln sind aufgehoben. Die folgenden Anforderungen gelten für alle neu erstellten bzw. überarbeiteten Stationen. Bestehende reguläre Levels müssen bei ihrer Überarbeitung daran angepasst werden; Level 0 ist ab v0.8.3 geschützt.

## Architektur und Aufgabenstellung
- Seit v0.9.2: einheitliche Raumgrösse 28 × 28 m. Glastafel links und Hologramm rechts seit v0.9.5 nahe der Beamerleinwand (+Z), beide zur Raummitte ausgerichtet, auf festen Koordinaten (GEOMETRY_LAYOUT), ohne Kollision. SOMA und Tangram beidseits der Ausgangstür, seit v0.9.3 in allen Räumen Pflicht. Alle Aufgaben können in beliebiger Reihenfolge gelöst werden, auch im Tutorial.
- Labor-, Mess-, Waage- und Geometrieaufgaben auf hochwertigen, unterschiedlich gestalteten Werkbänken, Labortischen oder Podesten.
- Jede Station hat eine integrierte Schiefertafel, ein Messing-Schild oder ein Labor-Display mit einem bis zwei prägnanten Sätzen sowie relevanten Zielwerten/Formeln.
- Physische Interaktion und automatische Zustandsprüfung; keine blossen Quiz-Menüs oder Prüfknöpfe im Level 0.

## 3D-Qualität
- Keine lieblosen grauen Standardregale oder untexturierten Primitive als fertige Modelle. Detaillierte Komponenten, passende Holz-, Glas-, Metall- und Messingmaterialien, Gravuren, Masslinien und Rahmen.
- Waage: Standfuss, Mittelsäule, beweglicher Zeiger mit Nullpunkt, Balken, Aufhängungen/Ketten und zwei Schalen; gedämpftes Kippen mit Nachschwingen.
- Messzylinder: gleiches Innenmass, 1’200 ml = 1 Ganzes (intern), exakte Füllhöhen, ausschliesslich auf das Glas aufgebrachte, zum Spieler ausgerichtete Bruchanteile ohne ml-Angaben/Etiketten, flüssige Ausgiessanimation und getrennte Farben.
- Geometrie und Binomik: hochwertige Platten mit gravierten Masslinien und algebraischen Beschriftungen.

## Mathematik statt blindem Ausprobieren
- Binomik (Level 5): Materialsortiment mit Distraktoren, passende Flächen selbst auswählen und anordnen; anschliessend algebraischen Term mit magnetischen Termkarten zusammensetzen; Umkehraufgabe aus einem ausmultiplizierten Term konstruieren. Bei der zweiten binomischen Formel Streifen subtrahieren/abdecken.
- Gleichungen (Level 3): auf beiden Schalen x- und Einergewichte; beidseitiges Wegnehmen als Äquivalenzumformung, bis x isoliert ist; exakten Wert bestimmen.
- Geometrie (Level 4): Kanten und Aussparungen mit virtuellem Massband/Messschieber messen, Nettofläche oder Verschnitt berechnen; korrekten Wert an einer CNC-Maschine einstellen, die das Bauteil fertigt.
- Rechnen, Begründen, Strukturieren und algebraisch Umformen müssen zentral sein; kein blosses Einsetzen vorgegebener Teile.

## Bestandsschutz
Level 0 (v0.8.6): ursprüngliche Tische (ab v0.9.2 im grösseren Raum am Rand), Beamer, PC-Recherche, Zahlen, Körper, Flächen, handelnde Waage und Wasserwerk (3-/5-Liter-Eimer, 4 kg Nettogewicht); Tangram stets Quadrat, SOMA stets 3×3×3-Würfel, beide in freier Reihenfolge. Keine Quizaufgaben. Nicht ohne ausdrücklichen Auftrag von Reto verändern.
- levels/tutorial-room.js, levels/tutorial-workbenches.js, levels/liquid-lab-tutorial-v083.js, levels/tutorial-water-v084.js
- Tutorial-spezifischer Ablauf, HUD, Hilfetext und Medien-Interaktionen in main.js
- SOMA und Tangram, ihre Modelle und die gemeinsame Steuerung/Physik unverändert lassen.
- Die Prüfsummen in tests/tutorial-lock.test.js nicht aktualisieren, um unbeabsichtigte Änderungen zu akzeptieren.
