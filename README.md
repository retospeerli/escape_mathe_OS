# Escape the Maths · v0.2.0
**Autor: Reto Speerli** · Originales 3D-Lernspiel für die Schweizer Oberstufe.

## Start
1. ZIP entpacken.
2. Inhalt des entpackten Ordners (insbesondere `index.html`, alle Unterordner und JS-Dateien) ins Hauptverzeichnis eines GitHub-Repositories hochladen.
3. GitHub Pages einschalten: Settings → Pages → Deploy from a branch → main / root.
4. Die Pages-Adresse öffnen. Kein Backend, kein Build-Schritt, keine externen JavaScript-CDNs. Drei.js liegt samt Lizenz im Projekt.
Für lokale Tests ist ein HTTP-Server nötig, da der Browser JavaScript-Module verwendet: `python -m http.server 8000` und dann `http://localhost:8000` öffnen.

## Entwicklungsstand
- Escaperoom 1, Level 1 und 2: spielbar, je sechs Pflichtstationen.
- **Alle drei Escaperooms beginnen mit dem vollständig spielbaren SOMA-Tutorial (Level 0).** Dieses Tutorial zählt nicht zu den zehn Mathematiklevels.
- Die übrigen Mathematiklevels sind als Planung gekennzeichnet. Nach erfolgreichem Tutorial erhält der Spieler den individuellen Code für Level 1 seiner Kampagne; bei den noch nicht entwickelten Leveln gilt er für ein späteres Update.
- Jedes Level besitzt eine PC-Station und eine Projektionswand mit einem lokalen Lernvideo. Die enthaltenen Lernvideos sind von uns erstellte, stumme Erklärfolien mit Text und Formeln.
- Das Spiel speichert keine persönlichen Daten auf einem Server. Individuelle Codes sind mit Vigenère verschlüsselt (das Verfahren aus «Die sechs Schlüssel»); GitHub Pages bleibt eine clientseitige Anwendung, daher ist die Codierung keine echte Sicherheitsbarriere.
- Beim Verlassen eines unvollständigen Levels beginnt dieses beim nächsten Start neu. Die Zugangscodes gelten für spätere Versionen weiter, solange die Schlüsselwörter unverändert bleiben.

## Bedienung
WASD oder Pfeiltasten: gehen/seitwärts; Maus: drehen; Leertaste: springen; E oder Klick: eine Station in Reichweite öffnen. ESC gibt den Mauszeiger frei. Über die Stationsliste kann eine Station direkt erreicht werden. Mit Touch: Pfeiltasten rechts unten und Ziehen für die Blickrichtung.
Nach jeder vollständig gelösten Station wird der Arbeitsfortschritt aktualisiert. Ausgang erst nach allen Pflichtstationen: im Tutorial nach dem vollständig gelösten SOMA-Würfel, in den beiden Mathematiklevels nach allen sechs Stationen. Lernvideos und PC sind Hilfsmittel, keine automatisch als gelöst gewerteten Stationen.
Beim SOMA-Tisch: Freies Teil anklicken, mit X/Y/Z um 90° drehen (Shift: Gegenrichtung), mit A/D, R/F, W/S auf den Achsen verschieben. Die grüne Vorschau kennzeichnet eine gültige Rasterposition, die rote einen Konflikt. Mit Enter bei Fokus auf die Werkbank oder der Schaltfläche einrasten; mit Rücktaste oder Schaltfläche zurücklegen. Maus ziehen: Ansicht drehen; Mausrad: zoomen. Zwei Teile bleiben fixiert. Beim erneuten Start werden zwei andere Teile oder Positionen aus einer zufällig berechneten, gültigen Gesamtlösung ausgewählt. Es zählt jede vollständige, überschneidungsfreie Lösung.

Brüche als Zähler/Nenner eingeben (z. B. 2/3). Bei entsprechenden Anweisungen müssen sie vollständig gekürzt sein. Rückmeldung und Tipp erlauben Lernen aus Fehlern.

## Anpassung durch die Lehrperson
In `config.js` sind alle 30 Mathematiklevels und das gemeinsame Tutorial angelegt. Die Tutorial-Konfiguration wird für jede Kampagne als eigenes Objekt erzeugt. Pro verfügbarer Ebene:
- `schabi: ''` durch die gewünschte vollständige HTTPS-Adresse ersetzen. Falls Schabi die Einbettung blockiert, gibt es einen Link zum Browser-Tab.
- `video: 'assets/videos/01-brueche.mp4'`: MP4-Datei (H.264) später durch eigene Videos ersetzen; Dateinamen in der Konfiguration anpassen. Für eine unverzerrte Projektion möglichst 16:9.
- Schlüsselwörter (`word`) nicht ändern, wenn bereits Codes ausgegeben wurden.
- Neue Level erhalten ein eigenes Modul in `levels/` und verwenden die gemeinsame Engine sowie die Komponenten.

## Geplanter zirkulärer Aufbau

| Level | Escaperoom 1 – Primarschulrepetition | Escaperoom 2 – Sek 1–2 | Escaperoom 3 – Gymivorbereitung |
|---|---|---|---|
| 0 | SOMA-Würfel (Tutorial) | SOMA-Würfel (Tutorial) | SOMA-Würfel (Tutorial) |
| 1 | Bruchlabor (spielbar) | Rationale Zahlen | Brüche und Zahlen im Transfer |
| 2 | Primzahlenlabor (spielbar) | Potenzen und Zahlenstrukturen | Terme und Potenzen |
| 3 | Dezimalzahlen, Rechengesetze | Terme und Variablen | Gleichungen, Textprobleme |
| 4 | Masseinheiten | Gleichungen | Prozente, Verhältnisse |
| 5 | Winkel, Formen | Proportion und Prozent | Geometrie der Ebene |
| 6 | Flächen, Umfang | Geometrische Beziehungen | Pythagoras, Raumgeometrie |
| 7 | Dreisatz, Verhältnisse | Koordinaten und Funktionen | Funktionen und Bewegung |
| 8 | Muster, Unbekannte | Körper und Netze | Kombinatorik, Statistik |
| 9 | Daten und Zufall | Bewegung, Daten, Zufall | Vernetzte Transfermission |
| 10 | Grundlagenmission | Sekundarmission | Prüfungssimulation |

Der Lehrplan 21 benennt die Kompetenzen des dritten Zyklus, nicht eine schweizweit verbindliche Reihenfolge nach einzelnen Jahren. Diese Zuordnung ist eine didaktische Planung. Die Gymivorbereitung muss bei der späteren Entwicklung mit den konkreten kantonalen Prüfungsanforderungen (z. B. ZAP Zürich) abgeglichen werden. Die exakten Inhalte der noch nicht entwickelten Levels können sich entsprechend ändern.

## Tests
`npm test` benötigt Node.js ab Version 18, keine zusätzlichen npm-Pakete.
Testcode für die Lehrperson: Spielername **Mathetest**, Level 2, Code **siehe Ausgabe des folgenden Befehls**:
`node --input-type=module -e "import {token} from './core/crypto.js'; import {CAMPAIGNS} from './config.js'; console.log(token(CAMPAIGNS[0].levels[1],'Mathetest'))"`
Dieser Testzugang dient der Erprobung, nicht der Weitergabe an Lernende.

## Verifizierter Stand v0.1.0
- Automatisierter Chromium-Test: kompletter Durchlauf Level 1 (alle sechs Stationen), korrekte Codefreigabe und Übergang zu Level 2.
- Level 2: falscher Zugangscode abgewiesen; richtiger Code akzeptiert; Primzahlentafel, Primfaktorbaum, Zahnradgetriebe und Verpackungsmaschine erfolgreich gelöst; Rechen- und Transferstation geöffnet.
- Beide lokalen Videos in der 3D-Wandprojektion wiedergegeben.
- Noch kein Test auf einem realen Mobilgerät oder über dein GitHub-Repository.

## SOMA-Farbvorlage
Die drei ebenen Vierlinge (grünes T, gelbes L, oranges Z), der rote Dreiling, die zwei räumlich chiralen Vierlinge (Blau und Weiss) sowie der schwarze Eckvierling entsprechen dem Farbschema der Vorlage von Kallmeyer/Friedrich. Geometrien werden ausschliesslich durch echte Drehungen geändert, nie gespiegelt. Referenzfoto aller sieben Einzelteile: https://www.friedrich-verlag.de/shop/media/catalog/product/1/2/12062-4.jpg (Produkt 12062 / EAN 4250344920625).
Alle Farben sind im Modul `core/soma-model.js` fest definiert. Es werden keine Produktfotos im Spiel verwendet.

## Verifizierter Stand v0.2.0
- 200 zufällig erzeugte SOMA-Startstellungen auf Lösbarkeit getestet.
- 90°-Drehungen, exakte 27-Zellen-Überdeckung, sieben unterschiedliche Formen, fixierte Teile und Kollisionsprüfung automatisiert getestet.
- Alle früheren mathematischen Unit-Tests bestehen unverändert.
- Browser-Test: vollständiger SOMA-Durchlauf in allen drei Kampagnen, jeweils eigener Level-1-Code; Kampagne 1 wechselt direkt ins Bruchlabor.
- Zusätzlicher Browser-Test: Steuerung über Tastatur und Wiedergabe des lokalen Tutorialvideos auf der Projektionswand. Kein JavaScript-Fehler beobachtet.
