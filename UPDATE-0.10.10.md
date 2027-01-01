# Escape the Maths v0.10.10 — freie Spielansicht & Ammonit

Dieses **inkrementelle Update setzt v0.10.9 voraus**. Inhalt des ZIPs direkt in `escape_mathe_OS-main` entpacken und auf GitHub Pages die vorhandenen Dateien ersetzen. Verzeichnisse beibehalten. Anschliessend Strg+F5. Die bisherige Datei `core/game-dependencies-v0109.js` bleibt weiterhin erforderlich; sie wurde nicht geändert. Die neue `levels/holograms-v01010.js` muss mit hochgeladen werden. Keine neuen externen CDN-Abhängigkeiten.

## Spielansicht
- Der 3D-Raum nutzt die komplette Browserfläche. Oberer und unterer Balken sowie die Stations-Seitenleiste sind entfernt.
- Ein kleiner Hinweis oben mittig zeigt die nächstgelegene **noch offene** Pflichtaufgabe (Luftlinie auf Bodenebene) und den Fortschritt. Sobald eine Aufgabe gelöst ist oder der Spieler sich einer anderen offenen Station nähert, wechselt der Hinweis. Die Auswahl steuert niemals die Aufgabenfreigabe.
- Escape gibt die Maus frei und macht das kompakte Menü mit Weiterspielen, Steuerung, Menü, Admin-Levelwechsel und Code sichern zugänglich. Keine Leiste während der Bewegung.
- Level 1a behält seinen bestehenden Prüfungsablauf, das passive Prüfungs-HUD erscheint oben mittig; interaktive Bruch-/Zifferneingaben bleiben in der Mitte.

## Fibonacci / Ammonit
- Das unveränderte hochgeladene Fibonacci-Referenzbild befindet sich unter `assets/holograms/fibonacci-reference.webp`.
- Der bereits vorhandene `assets/holograms/ammonite.glb` ist bytegleich mit dem erneut hochgeladenen Modell. Es wird nicht dupliziert.
- Acht Quadrate (1, 1, 2, 3, 5, 8, 13, 21) und der blaue Viertelkreiszug werden auf die wirkliche Oberseite des GLB projiziert. Die Standardpose ist an der sichtbaren Windung ausgerichtet. Ausserhalb der Schale werden Kurven abgeschnitten, niemals frei im Raum fortgesetzt.
- An der Glastafel lassen sich Grösse, Drehung, Versatz X/Y und die Quadrate einstellen. Zurücksetzen stellt die kalibrierte Ausgangspose wieder her.
- Die geometrische Fibonacci-Spirale ist eine Näherung an die natürliche Schalenform, kein Beweis für eine exakte biologische Fibonacci-Windung.
- Die vorhandene Aufgabenstellung, Lösung, Animationsdauer, Fortschrittsprüfung, Physik, Kollisionen, Levels, Codes und alle anderen Stationen bleiben gleich.
