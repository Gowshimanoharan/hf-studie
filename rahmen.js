// rahmen.js
// Gemeinsamer Kopfbereich fuer alle Konzepte laut Designvorlage:
// Fortschrittsring "3/10", "Denkt nach ..." / "Pausiert" / "Fertig",
// Button "Unterbrechen" bzw. "Fortsetzen" und "Neu starten".
// Die Konzepte rufen Rahmen.init, Rahmen.schritt und Rahmen.zustand auf.

window.Rahmen = {
  init: function (skript) {
    this.anzahl = skript.schritte.length;
    this.aktuell = 0;
    this.z = "laeuft";
    this.zeichnen();
  },

  schritt: function (nr) {
    this.aktuell = nr;
    this.zeichnen();
  },

  zustand: function (z) {
    this.z = z;
    this.zeichnen();
  },

  zeichnen: function () {
    var kopf = document.getElementById("denk-kopf");
    if (!kopf) { return; }
    var fertig = this.z === "beendet";
    kopf.classList.toggle("fertig", fertig);

    // Ring bzw. Haken
    var ring = document.getElementById("denk-ring");
    if (fertig) {
      ring.innerHTML = '<div class="ring-fertig">✓</div>';
    } else {
      var umfang = 2 * Math.PI * 17;
      var anteil = Math.max(0, this.aktuell - 1) / this.anzahl; // abgeschlossene Schritte
      ring.innerHTML =
        '<div class="ring"><svg viewBox="0 0 42 42">' +
        '<circle cx="21" cy="21" r="17" fill="none" stroke="#cfd8e8" stroke-width="4"/>' +
        '<circle cx="21" cy="21" r="17" fill="none" stroke="#2f6fe4" stroke-width="4" stroke-linecap="round"' +
        ' stroke-dasharray="' + (umfang * anteil) + ' ' + umfang + '"/>' +
        '</svg><div class="ring-zahl">' + this.aktuell + "/" + this.anzahl + "</div></div>";
    }

    // Texte
    document.getElementById("denk-titel").textContent =
      fertig ? "Fertig" : (this.z === "pausiert" ? "Pausiert" : "Denkt nach …");
    document.getElementById("denk-sub").textContent = fertig
      ? "Gesamtfortschritt: alle " + this.anzahl + " Schritte abgeschlossen"
      : "Gesamtfortschritt: Schritt " + this.aktuell + " von " + this.anzahl;

    // Buttons
    var knopf = document.getElementById("denk-pause");
    knopf.hidden = fertig;
    if (this.z === "pausiert") {
      knopf.textContent = "▶ Fortsetzen";
      knopf.onclick = function () { Studie.fortsetzen(); };
    } else {
      knopf.textContent = "● Unterbrechen";
      knopf.onclick = function () { Studie.pausieren(); };
    }
    document.getElementById("denk-neu").onclick = function () { Studie.neustart(); };
  }
};
