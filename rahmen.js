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
    '            <div id="denk-ring"></div>' +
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
    '    </div>' +
    '  </div>' +
    '</div>';

  var verlauf = document.getElementById("verlauf");

  window.Rahmen = {
    // Skript ist geladen: Anfrage ins Eingabefeld, Senden-Knopf aktivieren
    init: function (skript, beimAbschicken) {
      this.anzahl = skript.schritte.length;
      this.aktuell = 0;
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

    schritt: function (nr) { this.aktuell = nr; this.zeichnen(); },

    zustand: function (z) { this.z = z; this.zeichnen(); },

    // Chatverlauf nach unten mitlaufen lassen, ausser die Person hat selbst hochgescrollt
    nachUnten: function (immer) {
      var abstand = verlauf.scrollHeight - verlauf.scrollTop - verlauf.clientHeight;
      if (immer || abstand < 160) { verlauf.scrollTop = verlauf.scrollHeight; }
    },

    // Kopf der Denk-Box: Ring, Status, Pause-Knopf
    zeichnen: function () {
      var fertig = this.z === "beendet";
      document.getElementById("denk-kopf").classList.toggle("fertig", fertig);

      var ring = document.getElementById("denk-ring");
      if (fertig) {
        ring.innerHTML = '<div class="ring-fertig">✓</div>';
      } else {
        var umfang = 2 * Math.PI * 15;
        var anteil = Math.max(0, this.aktuell - 1) / (this.anzahl || 1);
        ring.innerHTML =
          '<div class="ring"><svg viewBox="0 0 38 38">' +
          '<circle cx="19" cy="19" r="15" fill="none" stroke="#d6deea" stroke-width="3.5"/>' +
          '<circle cx="19" cy="19" r="15" fill="none" stroke="#2f6fe4" stroke-width="3.5" stroke-linecap="round"' +
          ' stroke-dasharray="' + (umfang * anteil) + " " + umfang + '"/>' +
          '</svg><div class="ring-zahl">' + this.aktuell + "/" + this.anzahl + "</div></div>";
      }

      document.getElementById("denk-titel").textContent =
        fertig ? "Fertig" : (this.z === "pausiert" ? "Pausiert" : "Denkt nach …");
      document.getElementById("denk-sub").textContent = fertig
        ? "Alle " + this.anzahl + " Schritte abgeschlossen"
        : "Schritt " + this.aktuell + " von " + this.anzahl;

      var knopf = document.getElementById("denk-pause");
      knopf.hidden = fertig;
      if (this.z === "pausiert") {
        knopf.textContent = "▶ Fortsetzen";
        knopf.onclick = function () { Studie.fortsetzen(); };
      } else {
        knopf.textContent = "❚❚ Pausieren";
        knopf.onclick = function () { Studie.pausieren(); };
      }
    }
  };
})();
