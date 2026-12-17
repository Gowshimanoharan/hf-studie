// rahmen.js
// Gemeinsamer Chat-Rahmen fuer alle Konzepte im Stil einer klassischen LLM-Oberflaeche:
// Seitenleiste links, Chatverlauf in der Mitte, Eingabefeld unten.
// Baut das Grundgeruest der Seite selbst auf. Ein Konzept braucht im <body> nur:
//   <div id="app" data-breite="860"></div>   (data-breite = Breite der Chatspalte in px)
// und muss rahmen.js VOR seinem eigenen Skript und VOR studie.js laden.
//
// Funktionen fuer studie.js: Rahmen.init, anfrageGesendet, schritt, zustand, nachUnten

(function () {
  "use strict";

  function h(tag, klasse, text) {
    var e = document.createElement(tag);
    if (klasse) { e.className = klasse; }
    if (text !== undefined) { e.textContent = text; }
    return e;
  }

  // ---------- Icons der Hauptschritte (in allen Konzepten gleich) ----------
  var PFADE = {
    chat: '<path d="M4 5h16v11H10l-5 4v-4H4z"/>',
    suche: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>',
    haus: '<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/><path d="M10 20v-5h4v5"/>',
    fazit: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.5M4 12h.5M4 18h.5"/>',
    passt: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    raus: '<path d="M7 7l10 10M17 7L7 17"/>'
  };
  // phase: "aktiv" | "fertig". Wohnungspruefungen werden nach Abschluss zu Haken bzw. Kreuz,
  // alle anderen Schritte behalten ihr Icon.
  function schrittIcon(s, phase) {
    var ergebnis = phase === "fertig" && (s.symbol === "passt" || s.symbol === "raus");
    var e = h("span", "ic " + (ergebnis ? "ic-" + s.symbol : (phase === "fertig" ? "ic-ruhig" : "ic-laeuft")));
    e.setAttribute("aria-label", ergebnis ? (s.symbol === "passt" ? "erfüllt" : "nicht erfüllt") : "");
    e.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + PFADE[ergebnis ? s.symbol : s.icon] + "</svg>";
    return e;
  }

  // ---------- Seitengeruest aufbauen ----------
  var app = document.getElementById("app");
  var breite = (app && app.dataset.breite) || "860";
  document.documentElement.style.setProperty("--chat-breite", breite + "px");

  app.innerHTML =
    '<aside class="seitenleiste">' +
    '  <div class="logo">KI-Assistent</div>' +
    '  <button type="button" class="neuer-chat" disabled>＋ Neuer Chat</button>' +
    '  <div class="verlauf-titel">Heute</div>' +
    '  <div class="verlauf-eintrag aktiv">Wohnungssuche</div>' +
    '  <div class="verlauf-titel">Letzte 7 Tage</div>' +
    '  <div class="verlauf-eintrag platzhalter"></div>' +
    '  <div class="verlauf-eintrag platzhalter kurz"></div>' +
    '  <div class="verlauf-eintrag platzhalter"></div>' +
    '  <div class="nutzer"><span class="avatar">Du</span></div>' +
    '</aside>' +
    '<div class="haupt">' +
    '  <div class="verlauf" id="verlauf">' +
    '    <div class="chat-spalte">' +
    '      <div class="willkommen" id="willkommen">Wobei kann ich dir helfen?</div>' +
    '      <div class="nachricht-nutzer" id="nutzer-nachricht" hidden><div class="anfrage-blase" id="anfrage"></div></div>' +
    '      <div class="nachricht-ki" id="ki-nachricht" hidden>' +
    '        <div class="ki-avatar">KI</div>' +
    '        <div class="denk-box">' +
    '          <div class="denk-kopf" id="denk-kopf">' +
    '            <div id="denk-ring" aria-hidden="true"></div>' +
    '            <div class="denk-text"><div class="denk-titel" id="denk-titel"></div><div class="denk-sub" id="denk-sub"></div></div>' +
    '            <button type="button" class="knopf-rund" id="denk-pause"></button>' +
    '          </div>' +
    '          <div class="denk-inhalt" id="denkprozess"></div>' +
    '        </div>' +
    '      </div>' +
    '      <div id="hinweis" class="hinweis" hidden></div>' +
    '    </div>' +
    '  </div>' +
    '  <div class="unten">' +
    '    <div class="chat-spalte">' +
    '      <div class="eingabe" id="eingabe">' +
    '        <textarea id="prompt" rows="2" readonly></textarea>' +
    '        <button type="button" class="senden" id="senden" title="Senden" disabled>↑</button>' +
    '      </div>' +
    '      <div class="eingabe-hinweis" id="eingabe-hinweis">Ihre Anfrage ist bereits eingetragen. Klicken Sie auf den Pfeil, um sie abzuschicken.</div>' +
    '      <div id="entscheidung" class="entscheidung" hidden></div>' +
    '      <div class="ki-hinweis">Der KI-Assistent kann Fehler machen. Prüfe wichtige Infos.</div>' +
    '    </div>' +
    '  </div>' +
    '</div>';

  var verlauf = document.getElementById("verlauf");

  // ---------- Kopf der Denk-Box: Laufzeit ohne Pausen ----------
  var bisherMs = 0;     // Laufzeit bis zur letzten Pause
  var seit = null;      // Beginn der laufenden Phase
  var uhr = null;

  function sekunden() {
    var ms = bisherMs + (seit === null ? 0 : Date.now() - seit);
    var n = Math.max(1, Math.round(ms / 1000));
    return n + (n === 1 ? " Sekunde" : " Sekunden");
  }

  // Zeichen als Grafik statt als Schriftzeichen: so sitzen sie exakt mittig neben dem Text
  var ZEICHEN_PAUSE = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 1h3v10H2zM7 1h3v10H7z"/></svg>';
  var ZEICHEN_WEITER = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 1l8 5-8 5z"/></svg>';

  window.Rahmen = {
    symbol: schrittIcon,

    // Skript ist geladen: Anfrage ins Eingabefeld, Senden-Knopf aktivieren
    init: function (skript, beimAbschicken) {
      this.fertigNr = null;
      this.z = "bereit";
      document.getElementById("prompt").value = skript.anfrage;
      var senden = document.getElementById("senden");
      senden.disabled = false;
      senden.onclick = beimAbschicken;
      this.zeichnen();
    },

    // Anfrage wurde abgeschickt: als Nachricht anzeigen, Eingabefeld leeren
    anfrageGesendet: function (text) {
      document.getElementById("willkommen").hidden = true;
      document.getElementById("anfrage").textContent = text;
      document.getElementById("nutzer-nachricht").hidden = false;
      document.getElementById("ki-nachricht").hidden = false;
      var prompt = document.getElementById("prompt");
      prompt.value = "";
      prompt.placeholder = "Die KI arbeitet an deiner Anfrage …";
      document.getElementById("senden").disabled = true;
      document.getElementById("eingabe-hinweis").hidden = true;
    },

    // ein neuer Schritt beginnt bzw. ein Schritt ist fertig
    schritt: function () { this.fertigNr = null; this.zeichnen(); },
    schrittFertig: function (nr) { this.fertigNr = nr; this.zeichnen(); },

    zustand: function (z) {
      var self = this;
      this.z = z;
      if (z === "laeuft") {
        seit = Date.now();
        uhr = window.setInterval(function () { self.zeitZeigen(); }, 250);
      } else {
        if (seit !== null) { bisherMs += Date.now() - seit; seit = null; }
        window.clearInterval(uhr);
      }
      this.zeichnen();
    },

    // Chatverlauf nach unten mitlaufen lassen, ausser die Person hat selbst hochgescrollt
    nachUnten: function (immer) {
      var abstand = verlauf.scrollHeight - verlauf.scrollTop - verlauf.clientHeight;
      if (immer || abstand < 160) { verlauf.scrollTop = verlauf.scrollHeight; }
    },

    zeitZeigen: function () {
      var nach = this.z === "pausiert" || this.z === "beendet" ? "nach " : "";
      document.getElementById("denk-sub").textContent = nach + sekunden();
    },

    // Kopf der Denk-Box: Ladekreis, Status, Laufzeit, Pause-Knopf
    zeichnen: function () {
      var fertig = this.z === "beendet";
      var pausiert = this.z === "pausiert";
      var schrittFertig = !fertig && !pausiert && this.fertigNr !== null;
      document.getElementById("denk-kopf").classList.toggle("fertig", fertig);

      var ring = document.getElementById("denk-ring");
      var art = fertig ? "aus" : (pausiert ? "pause" : "lade");
      if (ring.dataset.art !== art) {   // nur bei Wechsel neu, sonst springt die Drehung
        ring.dataset.art = art;
        ring.className = "ring-" + art;
        ring.innerHTML = pausiert ? ZEICHEN_PAUSE : "";
      }

      var titel = document.getElementById("denk-titel");
      titel.textContent = fertig ? "✓ Fertig"
        : pausiert ? "Pausiert"
        : schrittFertig ? "✓ Schritt " + this.fertigNr + " fertig"
        : "Denke nach …";
      titel.classList.toggle("ist-fertig", fertig || schrittFertig);
      this.zeitZeigen();

      var knopf = document.getElementById("denk-pause");
      knopf.hidden = fertig;
      var knopfArt = pausiert ? "weiter" : "pause";
      if (knopf.dataset.art !== knopfArt) {   // nur bei Wechsel neu aufbauen
        knopf.dataset.art = knopfArt;
        knopf.innerHTML = (pausiert ? ZEICHEN_WEITER : ZEICHEN_PAUSE) +
          "<span>" + (pausiert ? "Fortsetzen" : "Pausieren") + "</span>";
      }
      knopf.onclick = pausiert
        ? function () { Studie.fortsetzen(); }
        : function () { Studie.pausieren(); };
    }
  };
})();
