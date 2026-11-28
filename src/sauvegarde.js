(function (global) {
  // Ce que l'app garde sur l'iPad, et seulement là (décision de Romain du
  // 26/11/2026) : la dernière durée choisie, l'affichage (clair ou sombre),
  // et la partie en cours pour la
  // reprendre si l'app a été fermée ou l'iPad éteint. Rien n'est transmis.
  // La partie enregistrée (prénoms, niveaux et filtres compris) est effacée
  // dès que la partie se termine, qu'on la quitte ou qu'on l'abandonne, et
  // elle n'est plus proposée 2 h après la dernière action : l'iPad passe d'un
  // patient à l'autre. Toute lecture ou écriture est protégée : un stockage
  // absent, plein, bloqué ou abîmé ne bloque jamais le jeu (on repart de zéro).
  var R = (typeof require !== "undefined") ? require("./referentiel.js") : global.Referentiel;

  var CLES = { duree: "oieAlpine.duree", partie: "oieAlpine.partie", apparence: "oieAlpine.apparence" };
  var APPARENCES = ["clair", "sombre"];
  // Version de la partie enregistrée. À INCRÉMENTER quand contenu/plateaux.js
  // est régénéré après une publication (une partie enregistrée avec les
  // anciens plateaux ne correspondrait plus aux cases), ou quand la forme de
  // l'état d'une partie change. Une sauvegarde d'une autre version est ignorée
  // et effacée : on repart d'une partie neuve, sans blocage.
  var VERSION = 2;   // 2 : plateaux à 20 niveaux (v10, 27/11/2026)
  var DELAI_REPRISE_MS = 2 * 60 * 60 * 1000;   // 2 h après la dernière action

  function creer(stockage) {
    function lire(cle) {
      try { var t = stockage && stockage.getItem(cle); return t ? JSON.parse(t) : null; } catch (e) { return null; }
    }
    function ecrire(cle, valeur) {
      try { stockage.setItem(cle, JSON.stringify(valeur)); return true; } catch (e) { return false; }
    }
    function effacer(cle) {
      try { stockage.removeItem(cle); } catch (e) { /* stockage bloqué : sans gravité */ }
    }
    return {
      // La dernière durée choisie, 30 min la toute première fois (ou si la
      // valeur gardée n'est plus proposée).
      lireDuree: function () {
        var d = lire(CLES.duree);
        return R.DUREES.indexOf(d) !== -1 ? d : R.DUREE_DEFAUT;
      },
      ecrireDuree: function (d) { if (R.DUREES.indexOf(d) !== -1) ecrire(CLES.duree, d); },

      // Affichage : « clair » (par défaut, et si la valeur est absente ou
      // abîmée) ou « sombre ». index.html le relit avant le premier dessin.
      lireApparence: function () { var a = lire(CLES.apparence); return APPARENCES.indexOf(a) !== -1 ? a : "clair"; },
      ecrireApparence: function (a) { if (APPARENCES.indexOf(a) !== -1) ecrire(CLES.apparence, a); },

      // La partie seulement si elle a la forme d'une partie et qu'elle est
      // encore dans les 2 h : sinon elle est effacée et on rend null.
      // maintenant : l'heure en millisecondes (Date.now()).
      lirePartie: function (maintenant) {
        if (typeof maintenant !== "number") maintenant = Date.now();
        var s = lire(CLES.partie);
        var ok = s && s.version === VERSION && typeof s.plateau === "string" && typeof s.ecrit === "number" &&
          isFinite(s.ecrit) && s.etat && typeof s.etat === "object" && Array.isArray(s.etat.joueurs) &&
          s.etat.joueurs.length > 0 && typeof s.etat.tour === "number" &&
          Math.abs(maintenant - s.ecrit) <= DELAI_REPRISE_MS;
        if (!ok) { if (s !== null) effacer(CLES.partie); return null; }
        return s;
      },
      // ecritA : l'heure de l'écriture. À la reprise, l'app s'en sert pour ne
      // pas compter dans le chrono le temps où elle était fermée.
      ecrirePartie: function (plateauId, etat, ecritA) {
        return ecrire(CLES.partie, { version: VERSION, plateau: plateauId, etat: etat, ecrit: ecritA });
      },
      effacerPartie: function () { effacer(CLES.partie); }
    };
  }

  // Durée écoulée depuis la dernière écriture ; 0 si l'heure manque ou si
  // l'horloge a reculé.
  function absence(s, maintenant) {
    var ecrit = s && s.ecrit;
    if (typeof ecrit !== "number" || !isFinite(ecrit)) return 0;
    return maintenant > ecrit ? maintenant - ecrit : 0;
  }

  // Le chrono d'une partie est fait d'heures absolues (debut : ouverture de
  // l'échauffement, depart : premier lancer). Le temps où l'app était fermée
  // ou en arrière-plan ne doit pas compter : on les décale d'autant.
  function decalerChrono(chrono, ms) {
    if (!chrono || typeof chrono !== "object" || typeof ms !== "number" || !isFinite(ms) || ms <= 0) return chrono;
    ["debut", "depart"].forEach(function (k) { if (typeof chrono[k] === "number") chrono[k] += ms; });
    return chrono;
  }

  var Sauvegarde = { creer: creer, absence: absence, decalerChrono: decalerChrono, CLES: CLES, APPARENCES: APPARENCES,
    VERSION: VERSION, DELAI_REPRISE_MS: DELAI_REPRISE_MS };
  if (typeof module !== "undefined" && module.exports) module.exports = Sauvegarde;
  else global.Sauvegarde = Sauvegarde;
})(typeof globalThis !== "undefined" ? globalThis : this);
