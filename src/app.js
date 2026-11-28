(function (global) {
  // Point d'entrée : orchestre les écrans (accueil, joueurs, règles, partie) et
  // installe le filet de sécurité en cas d'erreur imprévue. Sur l'iPad ne sont
  // gardés que la préférence de son, la dernière durée choisie, l'affichage
  // (clair ou sombre) et, pour la
  // reprendre, la partie en cours (src/sauvegarde.js : effacée à la fin de la
  // partie, et plus proposée 2 h après la dernière action).
  var doc = global.document, racine = doc.getElementById("racine");

  function stockageSur() {
    try { var s = global.localStorage; s.getItem("oieAlpine.son"); return s; }
    catch (e) { return { getItem: function () { return null; }, setItem: function () {}, removeItem: function () {} }; }
  }

  var stockage = stockageSur();
  var bib = global.Bibliotheque.defaut();
  var son = global.SonOie.creer(stockage);
  var sauvegarde = global.Sauvegarde.creer(stockage);
  var veille = global.Veille.creer();
  var ecranPartieActif = null;   // handle { detruire } de l'écran de partie en cours, s'il y en a un
  var partieActive = null;       // la partie affichée, tant qu'elle n'est pas finie
  var masqueDepuis = null;       // heure du passage en arrière-plan pendant une partie
  var enErreur = false;          // évite qu'une erreur pendant l'affichage de l'écran d'erreur ne boucle

  // Démonte proprement l'écran de partie courant (minuteur, modale) avant
  // d'en afficher un autre : cf. EcranPartie.detruire, appelée sans passer
  // par surQuitter pour ne pas redéclencher la navigation qu'elle porte.
  function detruirePartieActive() {
    if (ecranPartieActif) { ecranPartieActif.detruire(); ecranPartieActif = null; }
    partieActive = null;
  }

  function trouverPlateau(id) {
    var l = global.PLATEAUX || [];
    for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
    return null;
  }

  function contexte() {
    return { bib: bib, ev: global.EVENEMENTS, alea: global.Aleatoire.creer(Date.now() % 4294967296) };
  }

  // La partie enregistrée, si on sait la reprendre : plateau connu, état de
  // la bonne forme, dans les 2 h. Sinon elle est effacée et on rend null.
  function reprisePossible() {
    var s = sauvegarde.lirePartie(Date.now()), pl, p;
    if (!s) return null;
    try {
      pl = trouverPlateau(s.plateau);
      p = global.Regles.restaurer(s.etat, pl, contexte());
      if (p.phase === "fini") throw new Error("Partie déjà finie");
    } catch (e) {
      sauvegarde.effacerPartie();
      return null;
    }
    return { s: s, p: p };
  }

  // Enregistrée après chaque action, et au passage en arrière-plan. Une
  // partie finie (sommet, Terminer) n'est plus « en cours » : on l'efface.
  function enregistrer(p) {
    if (p.phase === "fini") { sauvegarde.effacerPartie(); partieActive = null; return; }
    sauvegarde.ecrirePartie(p.plateau.id, global.Regles.exporter(p), Date.now());
  }

  // Affichage clair ou sombre : data-theme sur <html> (style.css redéfinit les
  // couleurs sous :root[data-theme="sombre"]) et couleur de la barre d'état.
  // index.html l'a déjà posé avant le premier dessin.
  var THEME_CLAIR = "#2F4639", THEME_SOMBRE = "#0E2A3B";
  function appliquerApparence(a) {
    try {
      doc.documentElement.setAttribute("data-theme", a === "sombre" ? "sombre" : "clair");
      var meta = doc.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", a === "sombre" ? THEME_SOMBRE : THEME_CLAIR);
    } catch (e) { /* sans gravité : l'affichage reste tel quel */ }
  }
  appliquerApparence(sauvegarde.lireApparence());

  function accueil() {
    detruirePartieActive();
    veille.relacher();
    var r = reprisePossible();
    global.EcranAccueil.afficher(racine, {
      plateaux: global.PLATEAUX, bib: bib, surChoix: joueurs, surRegles: regles,
      duree: sauvegarde.lireDuree(), surDuree: function (d) { sauvegarde.ecrireDuree(d); },
      apparence: sauvegarde.lireApparence(),
      surApparence: function (a) { sauvegarde.ecrireApparence(a); appliquerApparence(a); },
      reprise: r ? {
        texte: global.EcranAccueil.texteReprise(r.p, r.s, Date.now()),
        surReprendre: reprendre,
        surAbandonner: function () { sauvegarde.effacerPartie(); accueil(); }
      } : null
    });
  }

  // Règles consultées depuis l'accueil : pas de partie à enchaîner, seul le
  // retour est proposé.
  function regles() {
    detruirePartieActive();
    veille.relacher();
    global.EcranRegles.afficher(racine, { surRetour: accueil });
  }

  function joueurs(plateau) {
    detruirePartieActive();
    global.EcranJoueurs.afficher(racine, { plateau: plateau, bib: bib, surRetour: accueil,
      surCommencer: function (liste) { reglesAvantPartie(plateau, liste); } });
  }

  // Règles affichées juste avant l'échauffement (première phase de l'écran de
  // partie) : les deux boutons mènent à la partie, le retour n'a pas de sens
  // ici (revenir en arrière perdrait la saisie des joueurs).
  function reglesAvantPartie(plateau, liste) {
    detruirePartieActive();
    global.EcranRegles.afficher(racine, { surSuite: function () { partie(plateau, liste); } });
  }

  // Une nouvelle partie remplace la partie enregistrée, s'il y en avait une :
  // elle est enregistrée dès l'échauffement.
  function partie(plateau, liste) {
    afficherPartie(global.Regles.creerPartie(plateau, liste, contexte()));
  }

  function afficherPartie(p) {
    detruirePartieActive();
    partieActive = p;
    masqueDepuis = null;
    veille.prendre();
    ecranPartieActif = global.EcranPartie.afficher(racine, { partie: p, son: son, surChangement: enregistrer,
      // « Quitter » (sans podium) et retour du podium : la partie est effacée.
      surQuitter: function () { sauvegarde.effacerPartie(); accueil(); } });
    enregistrer(p);   // la prochaine absence se compte depuis maintenant
  }

  // « Reprendre » : relue au moment du toucher (l'accueil a pu rester ouvert
  // longtemps). Le temps passé app fermée ne compte pas dans le chrono ; un
  // minuteur en cours repart de zéro (les minuteurs ne sont pas enregistrés).
  function reprendre() {
    var r = reprisePossible();
    if (!r) { accueil(); return; }
    global.Sauvegarde.decalerChrono(r.p.chrono, global.Sauvegarde.absence(r.s, Date.now()));
    afficherPartie(r.p);
  }

  // Passage en arrière-plan (autre app, iPad verrouillé) : la partie est
  // enregistrée avec l'heure. Retour au premier plan sans fermeture : le temps
  // passé en arrière-plan est retiré du chrono. Si l'app a été fermée
  // entre-temps, c'est reprendre() qui s'en charge, depuis l'heure d'écriture.
  function surMasquage() {
    if (!partieActive || partieActive.phase === "fini") return;
    try { enregistrer(partieActive); } catch (e) { /* sans gravité */ }
    if (masqueDepuis === null) masqueDepuis = Date.now();
  }
  function surRetour() {
    var depuis = masqueDepuis, p = partieActive;
    masqueDepuis = null;
    if (depuis === null || !p || p.phase === "fini") return;
    try {
      global.Sauvegarde.decalerChrono(p.chrono, Date.now() > depuis ? Date.now() - depuis : 0);
      enregistrer(p);
    } catch (e) { /* sans gravité */ }
  }
  doc.addEventListener("visibilitychange", function () {
    if (doc.visibilityState === "hidden") surMasquage(); else surRetour();
  });
  global.addEventListener("pagehide", surMasquage);

  // Écran d'erreur minimal, construit avec du DOM brut uniquement (pas de
  // passage par UI.vider/UI.el/UI.bouton). C'est le filet de secours quand
  // l'écran d'erreur "riche" lui-même échoue à se construire : il ne doit
  // dépendre de rien qui puisse à son tour lever une exception.
  function afficherEcranErreurMinimal() {
    var cible = racine;
    try {
      if (!cible || !cible.appendChild) { cible = doc.body; }
    } catch (e) {
      cible = doc.body;
    }

    // On vide la cible avant d'y ajouter la boîte minimale : sinon, si
    // l'écran riche a échoué après avoir vidé (ou pas encore vidé) racine,
    // ou si un premier écran minimal est déjà là suite à une deuxième
    // erreur, on empilerait plusieurs écrans côte à côte. Best-effort :
    // une exception ici ne doit pas empêcher d'afficher la boîte.
    try {
      while (cible.firstChild) { cible.removeChild(cible.firstChild); }
    } catch (e) {
      // Sans gravité : on tente quand même d'ajouter la boîte minimale.
    }

    // Si la cible est document.body, une modale de partie (fond assombri)
    // peut être restée accrochée directement au body : on la retire pour
    // que la boîte minimale reste visible et cliquable.
    if (cible === doc.body) {
      try {
        var fonds = doc.body.getElementsByClassName("modal-fond");
        while (fonds.length) { doc.body.removeChild(fonds[0]); }
      } catch (e) {
        // Sans gravité.
      }
    }

    var section = doc.createElement("section");
    var titre = doc.createElement("h2");
    titre.textContent = "Oups, un problème est survenu";
    var texte = doc.createElement("p");
    texte.textContent = "Désolé ! Revenez à l'accueil pour continuer.";
    var bouton = doc.createElement("button");
    bouton.textContent = "Revenir à l'accueil";
    bouton.onclick = function () {
      global.location.reload();
    };
    section.appendChild(titre);
    section.appendChild(texte);
    section.appendChild(bouton);

    try {
      cible.appendChild(section);
    } catch (e) {
      // Dernier recours : racine était inutilisable, on tente document.body.
      doc.body.appendChild(section);
    }
  }

  // Une erreur imprévue ne doit jamais laisser un écran blanc en pleine
  // séance. L'écran de partie gère déjà ses propres exceptions moteur ; ce
  // filet ne sert que pour le reste (accueil, joueurs, ou tout autre cas).
  // La garde enErreur reste vraie pendant toute la construction de l'écran
  // d'erreur (riche ou minimal) pour qu'une exception synchrone à ce
  // moment-là ne puisse pas rouvrir ce même gestionnaire en boucle ; elle
  // est relâchée dès que l'utilisateur revient à l'accueil, ou si même
  // l'écran minimal échoue (pour laisser une chance à une erreur suivante).
  // La partie en cours, si elle est enregistrée, reste proposée à l'accueil.
  function texteErreur() {
    try { if (sauvegarde.lirePartie(Date.now())) return "La partie en cours est gardée : l'accueil propose de la reprendre."; }
    catch (e) { /* on retombe sur le message général */ }
    return "Désolé ! Revenez à l'accueil pour continuer.";
  }

  global.addEventListener("error", function () {
    if (enErreur) return;   // une erreur pendant le dessin de l'écran d'erreur ne doit jamais reboucler
    enErreur = true;

    try {
      detruirePartieActive();
      veille.relacher();
    } catch (e) {
      // Sans gravité : on tente quand même d'afficher un écran d'erreur.
    }

    try {
      global.UI.vider(racine);
      racine.appendChild(global.UI.el("section", { classe: "ecran erreur" }, [
        global.UI.el("h2", { texte: "Oups, un problème est survenu" }),
        global.UI.el("p", { texte: texteErreur() }),
        global.UI.bouton("Revenir à l'accueil", function () { enErreur = false; accueil(); }, "bouton-principal")
      ]));
    } catch (e) {
      // L'écran riche n'a pas pu être construit (UI.vider ou UI.el en
      // échec, par exemple) : on retombe sur l'écran minimal en DOM brut,
      // pour ne jamais laisser un écran blanc sans issue.
      try {
        afficherEcranErreurMinimal();
      } catch (e2) {
        // Rien de plus à tenter. On relâche quand même la garde pour
        // qu'une prochaine erreur globale ait sa chance, plutôt que d'être
        // ignorée indéfiniment.
        enErreur = false;
      }
    }
  });

  if (global.navigator && global.navigator.serviceWorker) {
    try {
      var enregistrement = global.navigator.serviceWorker.register("service-worker.js");
      if (enregistrement && enregistrement.catch) {
        enregistrement.catch(function () {
          // file:// ou navigateur sans support : l'app fonctionne quand même,
          // simplement sans mise en cache hors ligne.
        });
      }
    } catch (e) {
      // Certains navigateurs lèvent une erreur synchrone sur file:// plutôt
      // que de rejeter la promesse (violation de sécurité). Sans gravité.
    }
  }
  accueil();
})(typeof globalThis !== "undefined" ? globalThis : this);
