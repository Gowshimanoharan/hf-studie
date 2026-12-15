# HF-Projekt Birkle – Visualisierung des KI-Denkprozesses

Webseiten für die Hauptstudie. Ablauf für Probanden:

Tally-Formular 1 → `start.html` (lost das Konzept aus) → `konzept1.html` oder `konzept2.html` → Tally-Formular 2

Auf der Konzeptseite: Anfrage steht im Eingabefeld → Person schickt sie ab → Denkprozess läuft (ca. 45 s, pausierbar) → danach erscheint die Auswahl der drei empfohlenen Wohnungen → „Weiter“ leitet zu Formular 2.

## Dateien

| Datei | Aufgabe | Wer ändert sie? |
| --- | --- | --- |
| `skript.json` | Alle Texte des Denkprozesses inkl. Statusupdates, Zeiten, Antwortoptionen | nur gemeinsam abgestimmt |
| `studie.js` | Ablauf: Start beim Abschicken, Abspielen nach Zeiten, Pausieren/Fortsetzen, Entscheidung am Ende, Zeitmessung, Weiterleitung zu Formular 2 | normalerweise niemand |
| `studie.css` | Grundschrift und Entscheidungs-Kasten (muss überall gleich sein) | normalerweise niemand |
| `rahmen.js`, `rahmen.css` | Chat-Oberfläche wie bei einem LLM: Seitenleiste, Nachrichten, Eingabefeld, Kopf der Denk-Box mit Fortschrittsring und Pause-Knopf | nur wenn sich der gemeinsame Rahmen ändert |
| `start.html` | Lost das Konzept aus und leitet weiter | nur wenn ein Konzept dazukommt |
| `konzept1.html` | Designkonzept 1: Flussdiagramm (zoom- und verschiebbar) | Konzept-Team 1 |
| `konzept2.html` | Designkonzept 2: Liste mit hüpfendem Ball | Konzept-Team 2 |
| `konzept-vorlage.html` | Minimale Vorlage für ein neues Konzept | – |

## Ein neues Konzept einbauen

1. `konzept-vorlage.html` kopieren, z. B. als `konzept3.html`.
2. Im `<style>`-Block die Gestaltung anpassen. Breite der Chatspalte: `data-breite` im `<div id="app">`.
3. Im Objekt `window.Darstellung` festlegen, wie die Schritte aussehen. `studie.js` ruft diese Funktionen auf:

| Funktion | Wann | Was das Konzept tut |
| --- | --- | --- |
| `vorbereiten(skript, bereich)` | einmal nach dem Laden | Skript und Zeichenbereich merken, alle Schritte als „wartet“ zeichnen |
| `schrittStart(schritt)` | ein Schritt beginnt | Schritt als aktiv zeigen, `schritt.startStatus` als Statusupdate |
| `statusZeigen(schritt, text)` | neues Statusupdate | Statuszeile des aktiven Schritts ersetzen |
| `detailZeigen(schritt, index)` | eine Detailzeile erscheint | `schritt.details[index].text` verfügbar machen (z. B. im aufklappbaren Bereich) |
| `schrittEnde(schritt)` | Schritt abgeschlossen | Hauptsatz (`schritt.hauptsatz`) und Symbol (`schritt.symbol`) zeigen |
| `zustand(z)` (optional) | Zustand ändert sich | `"laeuft"`, `"pausiert"`, `"beendet"` |

4. In `start.html` eine Zeile ergänzen: `3: "konzept3.html"`.

**Regeln:** Texte nie direkt ins Konzept schreiben, immer aus `skript` lesen. Zeit nie selbst steuern, das macht `studie.js`. Kopf, Eingabefeld und Entscheidung kommen automatisch aus `rahmen.js` und `studie.js`.

## Geschwindigkeit ändern

In `skript.json` unter `meta.zeiten` (Millisekunden): `schrittStartMs`, `statusMs`, `detailMs`, `schrittEndeMs`.

## Testen

Online: `https://gowshimanoharan.github.io/hf-studie/konzept1.html?pid=test&cond=1`

Lokal: im Ordner `python3 -m http.server` ausführen und `http://localhost:8000/konzept1.html?pid=test&cond=1` öffnen (nicht per Doppelklick, sonst kann `skript.json` nicht geladen werden).
