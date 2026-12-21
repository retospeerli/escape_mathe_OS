# Verbindlicher Bestandsschutz

Das Gameplay-Tutorial (Level 0 aller drei Kampagnen) ist auf Stand v0.8.0 eingefroren. Nicht verändern, auch nicht indirekt durch Anpassung gemeinsam verwendeter Mechaniken, ausser auf ausdrücklichen Auftrag von Reto.

- levels/tutorial-room.js
- levels/spatial-machines-tutorial-v080.js
- levels/liquid-lab-tutorial-v080.js
- core/spatial-station-tutorial-v080.js
- Tutorial-spezifischer Ablauf, HUD, Hilfetext und Medien-Interaktionen in main.js
- SOMA und Tangram sowie deren Modelldateien und gemeinsame Steuerung/Physik bleiben geschützt.

Neue Anforderungen an Mathematikstationen ausschliesslich in den regulären Levels umsetzen. Keine Änderungen am Tutorial als Nebenwirkung. Die Prüfsummen in tests/tutorial-lock.test.js nicht aktualisieren, um unbeabsichtigte Änderungen zu akzeptieren.
