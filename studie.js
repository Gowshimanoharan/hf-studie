// studie.js
// Gemeinsames Grundgeruest fuer ALLE Konzepte. Es regelt, WANN etwas passiert:
//   - skript.json laden, Anfrage ins Eingabefeld schreiben
//   - Start erst, wenn die Person die Anfrage aktiv abschickt
//   - Denkprozess nach den Zeiten in skript.json abspielen (Pausieren/Fortsetzen)
//   - Entscheidung erst nach dem Ende des Denkprozesses anzeigen
//   - Zeit messen und zu Tally-Formular 2 weiterleiten
//
// Ein Konzept stellt nur "window.Darstellung" bereit und legt damit fest, WIE es aussieht.
// Der Chat-Rahmen (Seitenleiste, Nachrichten, Eingabefeld) kommt aus rahmen.js.

(function () {
  "use strict";

  // ===================== Einstellungen =====================
  var EINSTELLUNGEN = {
    // nach der Entscheidung geht es zur DLR-WAT-Seite; diese leitet danach zu Tally-Formular 2 weiter
    weiterUrl: "wat.html",
    skriptUrl: "skript.json"
  };
  // =========================================================

  var params = new URLSearchParams(window.location.search);
  var pid = params.get("pid");
  var cond = params.get("cond");

  var skript = null;
  var ereignisse = [];   // Ablaufliste mit Wartezeiten
  var position = 0;
  var timer = null;
  var faelligAm = 0;
  var restMs = 0;
  var zustand = "bereit"; // "bereit" | "laeuft" | "pausiert" | "beendet"
  var startZeit = null;   // Zeitpunkt des Abschickens der Anfrage
  var wahl = "";
  var pausen = 0;         // Anzahl Klicks auf "Pausieren"
  var klicks = 0;         // Anzahl Klicks auf Details auf- oder zuklappen (Konzepte melden ueber Studie.klick())

  function el(id) { return document.getElementById(id); }

  function hinweisZeigen(text) {
    var h = el("hinweis");
    if (h) { h.textContent = text; h.hidden = false; }
  }

  // ---------- Ablaufliste bauen ----------
  // Jedes Ereignis hat "warte": Millisekunden nach dem vorherigen Ereignis.
  function ereignisseBauen() {
    var Z = skript.meta.zeiten;
    var liste = [];
    skript.schritte.forEach(function (s, si) {
      liste.push({ art: "start", schritt: s, warte: si === 0 ? 0 : Z.schrittEndeMs });
      s.details.forEach(function (d, i) {
        var w = (i === 0) ? Z.schrittStartMs : Z.detailMs;
        if (d.status) {
          liste.push({ art: "status", schritt: s, text: d.status, warte: w });
          w = Z.statusMs;
        }
        liste.push({ art: "detail", schritt: s, index: i, warte: w });
      });
      liste.push({
        art: "ende", schritt: s,
        warte: (s.details.length ? Z.detailMs : Z.schrittStartMs + Z.statusMs) + (s.extraMs || 0)
      });
    });
    return liste;
  }

  // ---------- Abspielen ----------
  function naechstes() {
    var e = ereignisse[position];
    position += 1;
    ausfuehren(e);
    if (position >= ereignisse.length) {
      beenden();
      return;
    }
    planen(ereignisse[position].warte);
  }

  function planen(ms) {
    restMs = ms;
    faelligAm = Date.now() + ms;
    timer = window.setTimeout(naechstes, ms);
  }

  function ausfuehren(e) {
    var D = window.Darstellung;
    if (e.art === "start") {
      D.schrittStart(e.schritt);
      if (window.Rahmen) { Rahmen.schritt(e.schritt.nr); }
    } else if (e.art === "status") {
      if (typeof D.statusZeigen === "function") { D.statusZeigen(e.schritt, e.text); }
    } else if (e.art === "detail") {
      D.detailZeigen(e.schritt, e.index);
    } else {
      D.schrittEnde(e.schritt);
      if (window.Rahmen) { Rahmen.schrittFertig(e.schritt.nr); }
    }
    if (window.Rahmen) { Rahmen.nachUnten(); }
  }

  function zustandSetzen(neu) {
    zustand = neu;
    if (window.Rahmen) { Rahmen.zustand(neu); }
    if (typeof window.Darstellung.zustand === "function") { window.Darstellung.zustand(neu); }
  }

  function beenden() {
    zustandSetzen("beendet");
    var eingabe = el("eingabe");
    if (eingabe) { eingabe.hidden = true; }
    var ent = el("entscheidung");
    if (ent) { ent.hidden = false; }
    if (window.Rahmen) { Rahmen.nachUnten(true); }
  }

  // ---------- Steuerung ----------
  function pausieren() {
    if (zustand !== "laeuft") { return; }
    window.clearTimeout(timer);
    restMs = Math.max(0, faelligAm - Date.now());
    pausen += 1;
    zustandSetzen("pausiert");
  }

  function fortsetzen() {
    if (zustand !== "pausiert") { return; }
    zustandSetzen("laeuft");
    planen(restMs);
  }

  // ---------- Anfrage abschicken = Start ----------
  function abschicken() {
    if (zustand !== "bereit") { return; }
    startZeit = Date.now();
    if (window.Rahmen) { Rahmen.anfrageGesendet(skript.anfrage); }
    zustandSetzen("laeuft");
    planen(ereignisse[0].warte);
  }

  // ---------- Entscheidung (in allen Konzepten identisch) ----------
  function entscheidungBauen() {
    var bereich = el("entscheidung");
    if (!bereich) { return; }
    var e = skript.entscheidung;
    bereich.innerHTML = "";
    bereich.hidden = true; // erst nach dem Ende des Denkprozesses sichtbar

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
    knopf.disabled = true;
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
    // t = Sekunden vom Abschicken der Anfrage bis zum Klick auf "Weiter"
    var t = Math.round((Date.now() - startZeit) / 1000);
    var ziel = EINSTELLUNGEN.weiterUrl +
      "?pid=" + encodeURIComponent(pid) +
      "&cond=" + encodeURIComponent(cond) +
      "&choice=" + encodeURIComponent(wahl) +
      "&t=" + t +
      "&pausen=" + pausen +
      "&klicks=" + klicks;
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
        ereignisse = ereignisseBauen();
        entscheidungBauen();
        window.Darstellung.vorbereiten(skript, el("denkprozess"));
        if (window.Rahmen) { Rahmen.init(skript, abschicken); }
      })
      .catch(function () {
        hinweisZeigen("Fehler: skript.json konnte nicht geladen werden. " +
          "Die Seite muss über einen Webserver geöffnet werden, nicht per Doppelklick.");
      });
  }

  window.Studie = {
    // Konzepte rufen das bei jedem Auf- oder Zuklappen von Details auf
    klick: function () { klicks += 1; },
    pausieren: pausieren,
    fortsetzen: fortsetzen,
    zustand: function () { return zustand; }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", starten);
  } else {
    starten();
  }
})();
