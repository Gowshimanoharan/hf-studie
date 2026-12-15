// studie.js
// Gemeinsames Grundgeruest fuer ALLE Konzepte.
// Diese Datei kuemmert sich um alles, was in jedem Konzept gleich sein muss:
//   - skript.json laden
//   - den Denkprozess im festen Takt abspielen (inkl. Pausieren, Fortsetzen, Neustart)
//   - Anfrage und "Schritt X von 10" anzeigen
//   - die Entscheidungsleiste unten bauen
//   - die Zeit messen und zu Tally-Formular 2 weiterleiten
//
// Was ein Konzept selbst machen muss: ein Objekt "window.Darstellung" bereitstellen,
// das festlegt, WIE ein Schritt aussieht (siehe konzept-vorlage.html).
// An dieser Datei muss fuer ein neues Konzept nichts geaendert werden.

(function () {
  "use strict";

  // ===================== Einstellungen =====================
  var EINSTELLUNGEN = {
    // Adresse von Tally-Formular 2 (nach dem Veroeffentlichen aus dem Teilen-Tab)
    formular2Url: "https://tally.so/r/q5BZ5g",
    // Pfad zur Skript-Datei (liegt im selben Ordner)
    skriptUrl: "skript.json"
  };
  // =========================================================

  var params = new URLSearchParams(window.location.search);
  var pid = params.get("pid");     // ID der Person (Response ID aus Formular 1)
  var cond = params.get("cond");   // ausgelostes Konzept
  var startZeit = Date.now();      // Zeitpunkt, an dem die Seite geladen wurde

  var skript = null;        // Inhalt von skript.json
  var ereignisse = [];      // Ablaufliste: jedes Erscheinen von Titel, Detailzeile, Hauptsatz
  var position = 0;         // naechstes Ereignis in der Liste
  var takt = 4000;          // Millisekunden zwischen zwei Zeilen (wird aus skript.json gelesen)
  var timer = null;
  var faelligAm = 0;        // wann das naechste Ereignis faellig ist
  var restMs = 0;           // verbleibende Wartezeit beim Pausieren
  var zustand = "bereit";   // "laeuft" | "pausiert" | "beendet"
  var wahl = "";            // gewaehlte Wohnung (id aus skript.json)

  function el(id) { return document.getElementById(id); }

  function hinweisZeigen(text) {
    var h = el("hinweis");
    if (h) { h.textContent = text; h.hidden = false; }
  }

  // ---------- Ablaufliste aus dem Skript bauen ----------
  // Pro Schritt: "start" (Titel) -> je Detailzeile ein "detail" -> "ende" (Hauptsatz + Symbol)
  function ereignisseBauen() {
    var liste = [];
    skript.schritte.forEach(function (s) {
      liste.push({ art: "start", schritt: s });
      s.details.forEach(function (d, i) {
        liste.push({ art: "detail", schritt: s, index: i });
      });
      liste.push({ art: "ende", schritt: s });
    });
    return liste;
  }

  // Wie lange nach einem Ereignis bis zum naechsten gewartet wird:
  // nach "ende" startet der naechste Schritt sofort, sonst ein Takt.
  function warteNach(ereignis) {
    return ereignis.art === "ende" ? 0 : takt;
  }

  // ---------- Abspielen ----------
  function naechstes() {
    var e = ereignisse[position];
    position += 1;
    ausfuehren(e);
    if (position >= ereignisse.length) {
      zustandSetzen("beendet");
      return;
    }
    planen(warteNach(e));
  }

  function planen(ms) {
    restMs = ms;
    faelligAm = Date.now() + ms;
    timer = window.setTimeout(naechstes, ms);
  }

  function ausfuehren(e) {
    var D = window.Darstellung;
    if (e.art === "start") {
      fortschrittZeigen(e.schritt.nr);
      D.schrittStart(e.schritt);
    } else if (e.art === "detail") {
      D.detailZeigen(e.schritt, e.index);
    } else {
      D.schrittEnde(e.schritt);
    }
  }

  function zustandSetzen(neu) {
    zustand = neu;
    if (typeof window.Darstellung.zustand === "function") {
      window.Darstellung.zustand(neu);
    }
  }

  function fortschrittZeigen(nr) {
    var f = el("fortschritt");
    if (f) { f.textContent = "Schritt " + nr + " von " + skript.schritte.length; }
  }

  // ---------- Steuerung (wird von den Buttons der Konzepte aufgerufen) ----------
  function pausieren() {
    if (zustand !== "laeuft") { return; }
    window.clearTimeout(timer);
    restMs = Math.max(0, faelligAm - Date.now()); // angefangene Wartezeit merken
    zustandSetzen("pausiert");
  }

  function fortsetzen() {
    if (zustand !== "pausiert") { return; }
    zustandSetzen("laeuft");
    planen(restMs); // genau an der Stelle weiter, an der pausiert wurde
  }

  function neustart() {
    window.clearTimeout(timer);
    position = 0;
    window.Darstellung.zuruecksetzen();
    zustandSetzen("laeuft");
    naechstes();
  }

  // ---------- Entscheidungsleiste (in allen Konzepten identisch) ----------
  function entscheidungBauen() {
    var bereich = el("entscheidung");
    if (!bereich) { return; }
    var e = skript.entscheidung;
    bereich.innerHTML = "";

    var frage = document.createElement("p");
    frage.className = "entscheidung-frage";
    frage.textContent = e.frage;

    var optionen = document.createElement("div");
    optionen.className = "entscheidung-optionen";
    optionen.setAttribute("role", "radiogroup");

    var knopf = document.createElement("button");
    knopf.type = "button";
    knopf.className = "entscheidung-weiter";
    knopf.textContent = e.button;
    knopf.disabled = true; // erst aktiv, wenn eine Wohnung gewaehlt ist
    knopf.addEventListener("click", weiter);

    e.optionen.forEach(function (o) {
      var label = document.createElement("label");
      label.className = "entscheidung-option";
      var input = document.createElement("input");
      input.type = "radio";
      input.name = "wohnung";
      input.value = o.id;
      input.addEventListener("change", function () {
        wahl = o.id;
        knopf.disabled = false;
      });
      label.appendChild(input);
      label.appendChild(document.createTextNode(o.label));
      optionen.appendChild(label);
    });

    bereich.appendChild(frage);
    bereich.appendChild(optionen);
    bereich.appendChild(knopf);
  }

  // ---------- Weiterleitung zu Formular 2 ----------
  function weiter() {
    if (!wahl) { return; }
    var t = Math.round((Date.now() - startZeit) / 1000); // Sekunden seit dem Laden
    var ziel = EINSTELLUNGEN.formular2Url +
      "?pid=" + encodeURIComponent(pid) +
      "&cond=" + encodeURIComponent(cond) +
      "&choice=" + encodeURIComponent(wahl) +
      "&t=" + t;
    // replace: Mit "Zurueck" kommt man nicht wieder auf die Visualisierung
    window.location.replace(ziel);
  }

  // ---------- Start ----------
  function starten() {
    if (!pid || !cond) {
      hinweisZeigen("Bitte starten Sie die Studie über den Link in der Einladung.");
      return;
    }
    if (!window.Darstellung) {
      hinweisZeigen("Fehler: Dieses Konzept stellt kein Objekt 'Darstellung' bereit.");
      return;
    }

    window.fetch(EINSTELLUNGEN.skriptUrl)
      .then(function (antwort) { return antwort.json(); })
      .then(function (daten) {
        skript = daten;
        takt = skript.meta.taktSekunden * 1000;
        ereignisse = ereignisseBauen();

        var anfrage = el("anfrage");
        if (anfrage) { anfrage.textContent = skript.anfrage; }

        entscheidungBauen();
        window.Darstellung.vorbereiten(skript, el("denkprozess"));

        zustandSetzen("laeuft");
        naechstes();
      })
      .catch(function () {
        hinweisZeigen("Fehler: skript.json konnte nicht geladen werden. " +
          "Die Seite muss über einen Webserver geöffnet werden, nicht per Doppelklick.");
      });
  }

  // Funktionen, die die Konzepte fuer ihre Buttons nutzen koennen
  window.Studie = {
    pausieren: pausieren,
    fortsetzen: fortsetzen,
    neustart: neustart,
    zustand: function () { return zustand; }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", starten);
  } else {
    starten();
  }
})();
