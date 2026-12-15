# HF-Projekt Birkle – Visualisierung des KI-Denkprozesses

Webseiten für die Hauptstudie. Ablauf für Probanden:

Tally-Formular 1 → `start.html` → `konzept1.html` oder `konzept2.html` → Tally-Formular 2

## Dateien

| Datei | Aufgabe | Wer ändert sie? |
| --- | --- | --- |
| `skript.json` | Alle Texte des Denkprozesses, Takt, Entscheidungsoptionen | nur bei inhaltlichen Änderungen, gemeinsam abgestimmt |
| `studie.js` | Gemeinsames Grundgerüst: Abspielen im Takt, Pausieren/Fortsetzen/Neustart, Entscheidungsleiste, Zeitmessung, Weiterleitung zu Formular 2 | normalerweise niemand |
| `studie.css` | Gemeinsame Gestaltung, v. a. die Entscheidungsleiste (muss überall gleich sein) | normalerweise niemand |
| `rahmen.css`, `rahmen.js` | Gemeinsamer Chat-Rahmen der Konzepte 1 und 2: Fortschrittsring, „Denkt nach …“, Unterbrechen/Fortsetzen, Neu starten, Karte „Meine Empfehlung“ | normalerweise niemand |
| `rahmen.css`, `rahmen.js` | Gemeinsamer Chat-Rahmen laut Designvorlage: Anfrage-Blase, Kopf mit Fortschrittsring, "Unterbrechen"/"Fortsetzen", "Neu starten" | nur wenn sich der gemeinsame Rahmen ändert |
| `start.html` | Lost das Konzept aus und leitet weiter | nur wenn ein Konzept dazukommt |
| `konzept-vorlage.html` | Schlichte Platzhalter-Darstellung, Ausgangspunkt für jedes Konzept | – |
| `konzept1.html` | Designkonzept 1: Flussdiagramm | Konzept-Team 1 |
| `konzept2.html` | Designkonzept 2: Liste mit hüpfendem Ball | Konzept-Team 2 |

## Ein Konzept umsetzen

In `konzeptX.html` wird nur zweierlei angepasst:

1. **Gestaltung** im `<style>`-Block und das HTML-Gerüst (wo Anfrage, Fortschritt und Steuerung sitzen).
2. **Das Objekt `window.Darstellung`** mit fünf Funktionen, die `studie.js` im richtigen Moment aufruft:

| Funktion | Wann | Was das Konzept tut |
| --- | --- | --- |
| `vorbereiten(skript, bereich)` | einmal zu Beginn | Skript und Zeichenbereich merken |
| `schrittStart(schritt)` | ein Schritt beginnt | Titel anzeigen, Ladeindikator |
| `detailZeigen(schritt, index)` | alle 4 s | eine Detailzeile anzeigen (`schritt.details[index].text`) |
| `schrittEnde(schritt)` | Schritt abgeschlossen | Hauptsatz + Symbol anzeigen |
| `zuruecksetzen()` | Neustart | Anzeige leeren |
| `zustand(z)` (optional) | Zustand ändert sich | Buttons/Status anpassen: `"laeuft"`, `"pausiert"`, `"beendet"` |

Diese Elemente-IDs füllt `studie.js` automatisch, wenn es sie gibt:
`anfrage`, `fortschritt`, `denkprozess`, `entscheidung`, `hinweis`.

Buttons für die Steuerung rufen auf: `Studie.pausieren()`, `Studie.fortsetzen()`, `Studie.neustart()`.

**Wichtig:** Texte nie direkt ins Konzept schreiben, immer aus `skript` lesen. Zeit nie selbst steuern, das macht `studie.js`.

## Testen

Die Seiten müssen über einen Webserver laufen, nicht per Doppelklick (sonst kann `skript.json` nicht geladen werden).

- Online: `https://<github-name>.github.io/<repository>/konzept1.html?pid=test&cond=1`
- Lokal: im Ordner `python3 -m http.server` ausführen und `http://localhost:8000/konzept1.html?pid=test&cond=1` öffnen, oder in VS Code die Erweiterung „Live Server“ nutzen.

Ohne `?pid=...&cond=...` zeigt die Seite nur den Hinweis „Bitte starten Sie die Studie über den Link in der Einladung.“
