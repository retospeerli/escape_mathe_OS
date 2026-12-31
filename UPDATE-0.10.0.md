# Escape the Maths v0.10.0

Update-Patch auf Basis v0.9.5. Im Wurzelordner des bestehenden GitHub-Pages-Projekts entpacken; Ordnerstruktur beibehalten.

## A · Bestand
- Zentrale mathematische Bruchdarstellung (auch Vorzeichen und Doppelbrüche) auf Canvas-Texturen und in Textabsätzen. Das Adapterverfahren lässt die Originalaufgaben unverändert.
- Prozedurale Normal-, Roughness- und AO-Maps, PMREM, Single-Pass-Glas, schwach emissive Flüssigkeiten, DPR 1.25 und selteneres Schattenupdate.
- Originaldateien für SOMA, Tangram, Tutorial, Physik und Aufgaben sind unverändert. Bestehende Zugangscodes und Übergänge bleiben gültig.

## B · Neuer Prüfungsraum
- Level 1a im Grundlagenlabor, erreichbar über Admin-Levelauswahl oder den zusätzlichen persönlichen Prüfungsraumcode nach Level 1. Der bisherige Zugang zu Level 2 bleibt gültig. Nach 1a wird ebenfalls der Level-2-Code ausgegeben.
- Die fünf Prüfungsstationen werden nacheinander bearbeitet. Freigeschaltete Brückenabschnitte werden türkis; Sperren fahren hoch. Danach öffnet sich die Zielschleuse.
- Steuerung: WASD/Pfeile, Maus, Linksklick auf die Bedienelemente; bei der Waage Q/E am anvisierten Stellrad. ESC gibt den Mauszeiger frei.
- Unabhängige Prüfungslogik, lokale Three.js-Datei, keine Build-Tools für den Betrieb.

## Prüfung
Node-Tests prüfen Zugang, falsche und korrekte Eingaben, Brückenfreigaben, Raycasts an Ventilen und Tastenfeldern, Bruchdarstellung und unveränderte geschützte Originalquellen. Die GPU-spezifische Kompilierung, tatsächliche Darstellung und FPS müssen auf einem echten WebGL-Gerät zusätzlich geprüft werden; im verfügbaren Testsystem fehlt die ausführbare Chromium-Binärdatei. Die alte Innenraum-Engine bleibt geschützt, deshalb wurden deren interne Draw-Call-Struktur und Physikschleifen nicht umgebaut.
