(function (global) {
  var F = (typeof require !== "undefined") ? require("./format.js") : global.Format;
  var R = (typeof require !== "undefined") ? require("./referentiel.js") : global.Referentiel;

  function compatible(v, joueur, typeDosage) {
    for (var i = 0; i < joueur.filtres.length; i++) {
      if (v.incompatible.indexOf(joueur.filtres[i]) !== -1) return false;
    }
    if (joueur.seul && v.balle === "passe") return false;
    if (typeDosage && v.dosage.type !== typeDosage) return false;
    return true;
  }

  function chaineEffective(bib, id, joueur) {
    var c = bib.chaine(id);
    var exclue = (c && c.exclueParFiltre) || {};
    for (var i = 0; i < joueur.filtres.length; i++) {
      if (exclue[joueur.filtres[i]]) return bib.chaine(exclue[joueur.filtres[i]]);
    }
    return c;
  }

  // Matériel en nombre limité au cabinet (« Matériel du cabinet.md ») : à une
  // même étape, les joueurs ne peuvent pas en prendre plus qu'il n'y en a.
  // Mur, tabouret et barre de traction : décisions de Romain du 27/11/2026 ;
  // le reste : accord de Romain du 28/11/2026 (« Oui, tout »). Le mur se
  // repère dans le texte de l'exercice (« main au mur », « contre le mur »…
  // mais pas « sans mur »), le reste dans son matériel. Les haltères réglables
  // ne sont qu'une paire : une seule ressource. Ce qui n'est pas listé
  // (élastiques et médecine-balls, un par couleur ou par poids ; kettlebells,
  // tapis, plots, haies) suffit pour 4 joueurs.
  var STOCK = { mur: 1, tabouret: 1, barre: 1, halteres: 1, bosu: 1, pliobox: 1, rip_trainer: 1, baton: 1,
    echelle: 1, step: 2, sangles: 2, corde: 2, swiss_ball: 3 };
  var PAR_MATERIEL = { tabouret: "tabouret", barre_traction: "barre", halteres: "halteres", bosu: "bosu",
    pliobox: "pliobox", rip_trainer: "rip_trainer", baton: "baton", echelle_rythme: "echelle", step: "step",
    sangles_suspension: "sangles", corde_saut: "corde", swiss_ball: "swiss_ball" };
  // Une ressource par exemplaire pris : « step haut » = les deux steps de
  // 15 cm empilés (Copenhague, pompes mains sur le step haut). Depuis le
  // 16/12/2026, les consignes peuvent le dire en clair : « deux steps empilés ».
  function ressources(v) {
    var texte = v.nom + " " + v.description, r = [];
    if (/\bmur\b/i.test(texte.replace(/sans mur/gi, ""))) r.push("mur");
    v.materiel.forEach(function (m) { if (PAR_MATERIEL[m]) r.push(PAR_MATERIEL[m]); });
    if (r.indexOf("step") !== -1 && /step (réglé )?haut|deux steps empilés/i.test(texte)) r.push("step");
    return r;
  }
  function compter(liste, r) { return liste.filter(function (x) { return x === r; }).length; }
  function libre(v, occupes) {
    var besoin = ressources(v);
    return besoin.every(function (r) { return compter(occupes, r) + compter(besoin, r) <= STOCK[r]; });
  }
  // Pour laisser le matériel à ceux qui l'ont déjà, on descend au plus de
  // 2 niveaux ; au-delà, on garde l'exercice (les joueurs se le
  // partageront) plutôt que de trop alléger la séance.
  var DESCENTE_RESSOURCE = 2;

  // Sûreté : on part du niveau du joueur et on ne fait que descendre.
  // options.occupes : ressources (ressources()) déjà prises par un autre joueur
  // pendant la même étape de l'effort.
  function resoudreChaine(bib, idChaine, joueur, options) {
    var c = chaineEffective(bib, idChaine, joueur);
    if (!c) return { recuperation: true };
    function candidatesA(n) {
      return c.niveaux[String(n)].filter(function (v) { return compatible(v, joueur, options.typeDosage); });
    }
    for (var n = Math.min(R.NIVEAU_MAX, joueur.niveau); n >= 1; n--) {
      var candidates = candidatesA(n);
      if (!candidates.length) continue;
      var occupes = options.occupes || [];
      if (occupes.length) {
        var trouve = false;
        for (var k = n; k >= Math.max(1, n - DESCENTE_RESSOURCE); k--) {
          var libres = candidatesA(k).filter(function (v) { return libre(v, occupes); });
          if (libres.length) { n = k; candidates = libres; trouve = true; break; }
        }
        // Rien de libre : au niveau du joueur, la variante à laquelle il
        // manque le moins de matériel (rotations debout au bâton plutôt
        // qu'assises quand le tabouret est pris).
        if (!trouve) {
          var moins = Math.min.apply(null, candidates.map(function (v) { return manque(v, occupes); }));
          candidates = candidates.filter(function (v) { return manque(v, occupes) === moins; });
        }
      }
      if (options.eviter && candidates.length > 1) {
        var autres = candidates.filter(function (v) { return v.nom !== options.eviter; });
        if (autres.length) candidates = autres;
      }
      return { recuperation: false, chaine: c.id, niveau: n, variante: options.alea.parmi(candidates) };
    }
    return { recuperation: true };
  }

  // Une chaîne qui demande la ressource presque partout (le tirage vertical,
  // à la barre de traction) passe le relais à une chaîne voisine
  // (Referentiel.RELAIS_RESSOURCE) quand la ressource est prise et qu'aucune
  // de ses variantes libres n'est à 2 niveaux près. Même niveau, mêmes filtres.
  // La barre ne se partage jamais (une seule, accord de Romain du 27/11) :
  // si elle manque, la chaîne voisine l'emporte même s'il y manque aussi du
  // matériel (cordée à 4 au tirage vertical : une barre, deux paires de
  // sangles, deux steps) ; sinon, quand il n'y en manque pas plus.
  function resoudre(bib, idChaine, joueur, options) {
    var r = resoudreChaine(bib, idChaine, joueur, options);
    var occupes = options.occupes || [];
    var relais = !r.recuperation && R.RELAIS_RESSOURCE[r.chaine];
    if (relais && occupes.length && !libre(r.variante, occupes) && bib.chaine(relais)) {
      var autre = resoudreChaine(bib, relais, joueur, options);
      var barrePrise = ressources(r.variante).indexOf("barre") !== -1 && compter(occupes, "barre") >= STOCK.barre;
      if (!autre.recuperation && (barrePrise || manque(autre.variante, occupes) <= manque(r.variante, occupes))) return autre;
    }
    return r;
  }
  // Exemplaires qui manqueraient si le joueur prenait v (0 : v est libre).
  function manque(v, occupes) {
    var besoin = ressources(v), vus = [], n = 0;
    besoin.forEach(function (x) {
      if (vus.indexOf(x) !== -1) return;
      vus.push(x);
      n += Math.max(0, compter(occupes, x) + compter(besoin, x) - STOCK[x]);
    });
    return n;
  }

  function carte(resultat, evenements, multiplicateur) {
    var m = multiplicateur || 1;
    if (resultat.recuperation) {
      var r = evenements.recuperation;
      return { titre: r.nom, description: r.description, materiel: "", dosage: F.dosage(r.dosage, false),
        charge: null, secondes: r.dosage.valeur, unilateral: false };
    }
    var v = resultat.variante;
    return {
      titre: v.nom, description: v.description, materiel: F.materiel(v.materiel),
      dosage: F.dosage(v.dosage, v.unilateral, m), charge: v.charge,
      secondes: v.dosage.type === "duree" ? Math.round(v.dosage.valeur * m) : null,
      unilateral: v.unilateral
    };
  }

  var Resolution = { resoudre: resoudre, carte: carte, ressources: ressources, libre: libre, STOCK: STOCK, DESCENTE_RESSOURCE: DESCENTE_RESSOURCE };
  if (typeof module !== "undefined" && module.exports) module.exports = Resolution;
  else global.Resolution = Resolution;
})(typeof globalThis !== "undefined" ? globalThis : this);
