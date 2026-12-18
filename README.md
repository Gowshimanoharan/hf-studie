# HF-Projekt Birkle – Visualisierung des KI-Denkprozesses

Webseiten für die Hauptstudie. Ablauf für Probanden:

Tally-Formular 1 → `start.html` (lost das Konzept aus) → `konzept1.html`, `konzept2.html` oder `konzept3.html` → `wat.html` (DLR-WAT) → Tally-Formular 2

Auf der Konzeptseite: Anfrage steht im Eingabefeld → Person schickt sie ab → Denkprozess läuft (ca. 90 s, pausierbar) → danach erscheint die Auswahl der drei empfohlenen Wohnungen → „Weiter“ leitet zur DLR-WAT-Seite, von dort geht es zu Formular 2.

## Dateien

| Datei | Aufgabe | Wer ändert sie? |
| --- | --- | --- |
| `skript.json` | Alle Texte des Denkprozesses inkl. Statusupdates, Zeiten, Antwortoptionen | nur gemeinsam abgestimmt |
| `studie.js` | Ablauf: Start beim Abschicken, Abspielen nach Zeiten, Pausieren/Fortsetzen, Entscheidung am Ende, Zeitmessung, Weiterleitung zu `wat.html` | normalerweise niemand |
| `studie.css` | Grundschrift und Entscheidungs-Kasten (muss überall gleich sein) | normalerweise niemand |
| `rahmen.js`, `rahmen.css` | Chat-Oberfläche wie bei einem LLM: Seitenleiste, Nachrichten, Eingabefeld, Kopf der Denk-Box (Ladekreis, Laufzeit, Pause-Knopf), Icons der Hauptschritte, KI-Hinweis | nur wenn sich der gemeinsame Rahmen ändert |
| `start.html` | Lost das Konzept aus (Gewichte aus `zuteilung.json`) und leitet weiter | normalerweise niemand |
| `zuteilung.json` | Welche Konzepte verlost werden und wie wahrscheinlich (zum Nachsteuern der Gruppengrößen) | bei ungleichen Gruppen während der Erhebung |
| `konzept1.html` | Designkonzept 1: Flussdiagramm (seitlich scrollbar) | Konzept-Team 1 |
| `konzept2.html` | Designkonzept 2: Karussell | Konzept-Team 2 |
| `konzept3.html` | Designkonzept 3: Lückentext | Konzept-Team 3 |
| `wat.html` | DLR-WAT-Fragebogen (8 Skalen, alle Pflicht); reicht die Werte der Konzeptseite durch und hängt die 8 WAT-Werte an, leitet zu Formular 2 | nur gemeinsam abgestimmt |
| `konzept-vorlage.html` | Minimale Vorlage für ein neues Konzept | – |

## Ein neues Konzept einbauen

1. `konzept-vorlage.html` kopieren, z. B. als `konzept4.html`.
2. Im `<style>`-Block die Gestaltung anpassen. Breite der Chatspalte: `data-breite` im `<div id="app">`.
3. Im Objekt `window.Darstellung` festlegen, wie die Schritte aussehen. `studie.js` ruft diese Funktionen auf:

| Funktion | Wann | Was das Konzept tut |
| --- | --- | --- |
| `vorbereiten(skript, bereich)` | einmal nach dem Laden | Skript und Zeichenbereich merken, alle Schritte als „wartet“ zeichnen |
| `schrittStart(schritt)` | ein Schritt beginnt | Schritt als aktiv zeigen, `schritt.startStatus` als Statusupdate |
| `statusZeigen(schritt, text)` | neues Statusupdate | Statuszeile des aktiven Schritts ersetzen |
| `detailZeigen(schritt, index)` | eine Detailzeile erscheint | `schritt.details[index].text` verfügbar machen (z. B. im aufklappbaren Bereich) |
| `schrittEnde(schritt)` | Schritt abgeschlossen | Hauptsatz (`schritt.hauptsatz`) und Icon zeigen (`Rahmen.symbol(schritt, "fertig")`) |
| `zustand(z)` (optional) | Zustand ändert sich | `"laeuft"`, `"pausiert"`, `"beendet"` |

4. In `zuteilung.json` das Konzept unter `konzepte` und `gewichte` ergänzen: `"4": "konzept4.html"` und `"4": 1`.

**Regeln:** Texte nie direkt ins Konzept schreiben, immer aus `skript` lesen. Zeit nie selbst steuern, das macht `studie.js`. Kopf, Eingabefeld und Entscheidung kommen automatisch aus `rahmen.js` und `studie.js`.

## Daten, die an Tally-Formular 2 gehen

| Feld | Inhalt |
| --- | --- |
| `pid` | Response ID aus Formular 1 (Schlüssel zum Zusammenführen) |
| `cond` | gezeigtes Konzept |
| `choice` | gewählte Wohnung (`lindenstrasse`, `ahornweg`, `eichenweg`, `keine`) |
| `t` | Sekunden vom Abschicken der Anfrage bis „Weiter“ |
| `pausen` | Anzahl Klicks auf „Pausieren“ |
| `klicks` | Anzahl Klicks auf „Details ansehen“/„Details schließen“ (Auf- und Zuklappen zählt je einmal) |

Dazu kommen von `wat.html` acht ganze Zahlen (DLR-WAT-Rohwerte):

| Feld | Wertebereich |
| --- | --- |
| `wat_informationsaufnahme`, `wat_wissensabruf`, `wat_entscheidungsfindung`, `wat_motorische_und_koerperliche_beanspruchung`, `wat_zeitliche_beanspruchung`, `wat_anstrengung` | 0–200 (100 = optimal) |
| `wat_frustration` | 100–200 (100 = nicht frustriert, optimal) |
| `wat_aufgabenbewaeltigung` | 0–100 (100 = sehr gut, optimal) |

`t` misst nur die Zeit auf der Konzeptseite, nicht die Zeit für den DLR-WAT.


## Gruppengrößen nachsteuern

In `zuteilung.json` die `gewichte` ändern, z. B. `"1": 2, "2": 1`, wenn Konzept 1 zurückliegt. Sobald die Gruppen gleich groß sind, wieder auf `1` und `1` setzen.

## Geschwindigkeit ändern

In `skript.json` unter `meta.zeiten` (Millisekunden): `schrittStartMs`, `statusMs`, `detailMs`, `schrittEndeMs`. Einzelne Schritte lassen sich mit `extraMs` verlängern.

## Testen

Online: `https://gowshimanoharan.github.io/hf-studie/konzept1.html?pid=test&cond=1`

Lokal: im Ordner `python3 -m http.server` ausführen und `http://localhost:8000/konzept1.html?pid=test&cond=1` öffnen (nicht per Doppelklick, sonst kann `skript.json` nicht geladen werden).

Ein Konzept meldet das Auf- und Zuklappen von Details mit `Studie.klick()`.
