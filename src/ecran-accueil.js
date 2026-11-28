(function (global) {
  // Écran d'accueil : choix de la zone ou du sport (bascule Zones / Sports
  // depuis la v11), de la durée (20, 30, 45 ou 55 min, depuis la v8) puis du
  // plateau (20 niveaux depuis la v10, groupés par phase). Une partie
  // interrompue est proposée à l'ouverture (Reprendre / Abandonner). Reprend la mise en page de la maquette validée (tâche 11) ;
  // pas de sous-titre ni de phrase d'accroche explicative (écrans opérés par
  // les kinés, décision du 13/09/2026), seule l'accroche sous le titre reste.
  var R = global.Referentiel, UI = global.UI;

  // Ordre d'affichage des zones : celui validé sur la maquette (inférieur,
  // tronc, supérieur, full body), distinct de l'ordre de Referentiel.ZONES_PLATEAU.
  var ORDRE_ZONES = ["membre_inferieur", "tronc", "membre_superieur", "full_body"];

  var ICONES_ZONES = {
    membre_inferieur: '<circle cx="6" cy="1.9" r="1.1"/><path d="M6,3.4 L6,6.2"/><path d="M6,6.2 L4.2,8.4 L5.2,11"/>' +
      '<path d="M6,6.2 L7.9,8.6 L7.4,11"/><line x1="4" y1="11" x2="5.6" y2="11"/><line x1="7" y1="11" x2="8.6" y2="11"/>',
    tronc: '<path d="M3.2,1.6 C4.2,2.6 7.8,2.6 8.8,1.6"/><path d="M3.2,1.6 C3,5 4.2,7 4,10.4"/>' +
      '<path d="M8.8,1.6 C9,5 7.8,7 8,10.4"/><line x1="4" y1="10.4" x2="8" y2="10.4"/><line x1="6" y1="3.6" x2="6" y2="8.6"/>',
    membre_superieur: '<path d="M1.5,10.8 L1.5,7.8 C1.5,5.6 3,4.6 5,4.6 L6.8,4.6"/><path d="M6.8,4.6 L9.6,2"/>' +
      '<path d="M3.2,6.2 C4.4,5.4 6,5.6 6.8,6.6"/><circle cx="10.1" cy="1.6" r="0.9"/>',
    full_body: '<circle cx="6" cy="1.9" r="1.1"/><line x1="6" y1="3.4" x2="6" y2="7.2"/>' +
      '<polyline points="2.6,2.6 6,4.6 9.4,2.6"/><polyline points="3.8,11 6,7.2 8.2,11"/>',
    // Sports (v11) : skieur en position, coureur en montée, grimpeur aux prises.
    ski_alpin: '<circle cx="8.3" cy="2.6" r="1.1"/><path d="M7.4,3.9 L4.7,6.1 L7,7.3 L5.7,9.4"/>' +
      '<path d="M6.6,4.6 L8.4,6.2 L10.2,9.9"/><line x1="1" y1="8.4" x2="11" y2="10.8"/>',
    trail: '<circle cx="7.6" cy="1.8" r="1.1"/><path d="M7.2,3.2 L5.9,6.2 L7.9,7.6 L7.3,10"/>' +
      '<path d="M5.9,6.2 L4.4,8.2 L2.4,8.6"/><path d="M6.9,4 L8.8,5.3 L9.8,4.2"/><path d="M6.8,4 L4.7,4.8 L4,6.3"/>' +
      '<line x1="1.2" y1="11.2" x2="10.8" y2="9.6"/>',
    escalade: '<circle cx="6" cy="3.2" r="1"/><path d="M6,4.4 L5.9,7.2"/><path d="M5.7,4.8 L4.2,3.7 L3.6,1.7"/>' +
      '<path d="M6.3,4.8 L8.2,5.4 L9.2,3.8"/><path d="M5.9,7.2 L4.3,8.2 L4.5,10.5"/><path d="M5.9,7.2 L7.8,7.9 L8.3,9.5"/>' +
      '<line x1="2.8" y1="1.2" x2="4.2" y2="1.2"/><line x1="8.8" y1="3.3" x2="10.2" y2="3.3"/>' +
      '<line x1="7.7" y1="9.9" x2="9.1" y2="9.9"/><line x1="3.8" y1="11" x2="5.2" y2="11"/>'
  };

  // Convertit une chaîne de balisage SVG de confiance (icônes de l'app, pas
  // de texte utilisateur) en véritable nœud SVG : document.createElement ne
  // respecte pas l'espace de noms SVG, il faut passer par innerHTML.
  function depuisHTML(html) {
    var conteneur = global.document.createElement("div");
    conteneur.innerHTML = html;
    return conteneur.firstElementChild;
  }

  function pictoZone(id) {
    return depuisHTML('<svg class="picto" width="40" height="40" viewBox="0 0 12 12" aria-hidden="true">' +
      '<g fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">' +
      ICONES_ZONES[id] + "</g></svg>");
  }

  function icoRegles() {
    return depuisHTML('<svg class="picto" width="22" height="22" viewBox="0 0 12 12" aria-hidden="true">' +
      '<g fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">' +
      '<rect x="2.2" y="1.4" width="7.6" height="9.2" rx="1"/><line x1="4" y1="4" x2="8" y2="4"/>' +
      '<line x1="4" y1="6" x2="8" y2="6"/><line x1="4" y1="8" x2="6.6" y2="8"/></g></svg>');
  }

  // Lune (passer en sombre) et soleil (revenir au clair), au trait.
  var ICO_LUNE = '<path d="M9.8,7.7 A4.5,4.5 0 1 1 4.3,2.2 A3.7,3.7 0 0 0 9.8,7.7 Z"/>';
  var ICO_SOLEIL = '<circle cx="6" cy="6" r="2.3"/><line x1="6" y1="0.9" x2="6" y2="2.1"/><line x1="6" y1="9.9" x2="6" y2="11.1"/>' +
    '<line x1="0.9" y1="6" x2="2.1" y2="6"/><line x1="9.9" y1="6" x2="11.1" y2="6"/><line x1="2.4" y1="2.4" x2="3.2" y2="3.2"/>' +
    '<line x1="8.8" y1="8.8" x2="9.6" y2="9.6"/><line x1="2.4" y1="9.6" x2="3.2" y2="8.8"/><line x1="8.8" y1="3.2" x2="9.6" y2="2.4"/>';
  function icoApparence(sombre) {
    return depuisHTML('<svg class="picto" width="26" height="26" viewBox="0 0 12 12" aria-hidden="true">' +
      '<g fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">' +
      (sombre ? ICO_SOLEIL : ICO_LUNE) + "</g></svg>");
  }

  function crete() {
    return depuisHTML('<svg class="crete" viewBox="0 0 300 40" aria-hidden="true">' +
      '<polyline points="0,38 60,24 92,31 150,4 186,20 214,12 300,38"/><line x1="150" y1="4" x2="150" y2="-6"/></svg>');
  }

  // Profil de relief décoratif : plus le niveau est élevé, plus le sommet
  // dessiné est haut (même principe visuel que la maquette, sans reprendre
  // ses points au pixel près).
  function relief(niveau) {
    var base = [[22, 5.1], [38, 3.2], [62, 9.7], [80, 5.5], [98, 7.4]];
    var f = 1 + 0.163 * (niveau - 1);   // 20 niveaux : même sommet que l'ancien niveau 10
    var pts = base.map(function (p) { return p[0] + "," + (44 - p[1] * f).toFixed(1); });
    return depuisHTML('<svg class="tuile-relief" viewBox="0 0 120 44" preserveAspectRatio="none" aria-hidden="true">' +
      '<polyline points="0,44 ' + pts.join(" ") + ' 120,44"/></svg>');
  }

  // « il y a 12 min », « il y a 1 h 05 ».
  function depuis(ms) {
    var m = Math.max(0, Math.round(ms / 60000));
    if (m < 1) return "à l'instant";
    if (m < 60) return "il y a " + m + " min";
    return "il y a " + Math.floor(m / 60) + " h " + (m % 60 < 10 ? "0" : "") + (m % 60);
  }

  function listePrenoms(noms) {
    if (noms.length < 2) return noms.join("");
    return noms.slice(0, -1).join(", ") + " et " + noms[noms.length - 1];
  }

  // Texte de la fenêtre « Partie en cours » : où, avec qui, où on en était.
  // p : la partie restaurée ; s : la sauvegarde (heure d'écriture).
  function texteReprise(p, s, maintenant) {
    var pl = p.plateau, z = R.ZONES[pl.zone];
    var ou = (z ? z.libelle : pl.zone) + ", plateau " + pl.niveau + (pl.duree ? " (" + pl.duree + " min)" : "");
    var qui = listePrenoms(p.joueurs.map(function (j) { return j.prenom; }));
    var etat = p.phase === "echauffement" ? "pendant l'échauffement" : "au tour " + p.tour;
    var quand = typeof s.ecrit === "number" ? ", " + depuis(maintenant - s.ecrit) : "";
    return ou + " avec " + qui + " : arrêtée " + etat + quand + ".";
  }

  // Bouton nu (pas de classe .bouton) : les tuiles de la maquette ont leur
  // propre habillage complet, distinct des boutons tactiles génériques.
  function boutonNu(classe, action, enfants) {
    return UI.el("button", { type: "button", classe: classe, onclick: action }, enfants || []);
  }

  function afficher(racine, o) {
    // Une zone est toujours affichée par défaut (la première de la liste) :
    // la maquette valide ne montre jamais l'écran d'accueil sans plateau.
    // La bascule Zones / Sports (v11, maquette accueil-20-niveaux) change la
    // liste de gauche ; on revient sur les zones à chaque retour à l'accueil.
    function disponibles(liste) { return liste.filter(function (z) { return R.ZONES_PLATEAU.indexOf(z) !== -1; }); }
    var LISTES = { zones: disponibles(ORDRE_ZONES), sports: disponibles(R.SPORTS || []) };
    var vue = "zones";
    var zoneChoisie = LISTES.zones[0] || null;
    var dureeChoisie = R.DUREES.indexOf(o.duree) !== -1 ? o.duree : R.DUREE_DEFAUT;
    var apparence = o.apparence === "sombre" ? "sombre" : "clair";

    // Petit bouton clair / sombre (v8), carré, à côté des règles : la lune
    // en clair (passer en sombre), le soleil en sombre (revenir au clair).
    // Sans libellé : la colonne est trop étroite pour « Règles du jeu » et
    // un mot de plus. L'iPad retient le choix (o.surApparence).
    function boutonApparence() {
      var sombre = apparence === "sombre";
      return UI.el("button", { type: "button", classe: "bouton-apparence", "aria-pressed": sombre ? "true" : "false",
        "aria-label": sombre ? "Passer en affichage clair" : "Passer en affichage sombre",
        onclick: function () {
          apparence = sombre ? "clair" : "sombre";
          if (o.surApparence) o.surApparence(apparence);
          dessiner();
        } }, [icoApparence(sombre)]);
    }

    // Durée de la partie (v8) : quatre boutons au-dessus des plateaux. Le
    // choix est retenu par l'iPad (o.surDuree), pas les données des patients.
    function choixDuree() {
      return UI.el("div", { classe: "durees", role: "group", "aria-label": "Durée de jeu" }, [
        UI.el("span", { classe: "durees-titre", texte: "Durée" })
      ].concat(R.DUREES.map(function (d) {
        var choisie = d === dureeChoisie;
        return boutonNu("bouton-duree" + (choisie ? " choisie" : ""), function () {
          if (d === dureeChoisie) return;
          dureeChoisie = d;
          if (o.surDuree) o.surDuree(d);
          dessiner();
        }, [UI.el("b", { texte: String(d) }), global.document.createTextNode(" min")]);
      })));
    }

    function bascule() {
      return UI.el("div", { classe: "bascule", role: "group", "aria-label": "Zones ou sports" },
        [["zones", "Zones"], ["sports", "Sports"]].map(function (b) {
          var choisie = b[0] === vue;
          return UI.el("button", { type: "button", classe: choisie ? "choisie" : "", "aria-pressed": choisie ? "true" : "false",
            texte: b[1], onclick: function () {
              if (b[0] === vue) return;
              vue = b[0];
              zoneChoisie = LISTES[vue][0] || null;
              dessiner();
            } });
        }));
    }

    // Les deux listes n'ont pas la même longueur (4 zones, 3 sports) : une
    // tuile vide garde « Règles du jeu » à la même place d'une vue à l'autre.
    function tuilesGauche() {
      var tuiles = LISTES[vue].map(tuileZone);
      var n = Math.max(LISTES.zones.length, LISTES.sports.length);
      while (tuiles.length < n) tuiles.push(UI.el("span", { classe: "tuile-zone tuile-vide", "aria-hidden": "true" }));
      return tuiles;
    }

    function tuileZone(z) {
      return boutonNu("tuile-zone" + (z === zoneChoisie ? " choisie" : ""), function () { zoneChoisie = z; dessiner(); },
        [pictoZone(z), UI.el("span", { texte: R.ZONES[z].libelle })]);
    }

    // Ce qui aide le kiné à choisir (retour du 01/10) : la durée estimée,
    // seul et à quatre. Avec 20 plateaux (v10), le matériel à sortir est passé
    // sur l'écran des grimpeurs, et les pièges se voient sur le plateau.
    function tuilePlateau(p) {
      var E = global.Estimation, d = (global.DUREES || {})[p.id];
      var lignes = [];
      if (E && d) {
        lignes.push(UI.el("span", { classe: "tuile-duree" }, [
          UI.el("b", { texte: E.texteDuree(E.minutes(d[0], 1)) }), global.document.createTextNode(" seul"),
          global.document.createElement("br"),
          UI.el("b", { texte: E.texteDuree(E.minutes(d[3], 4)) }), global.document.createTextNode(" à 4")
        ]));
      }
      var meta = UI.el("span", { classe: "tuile-meta" }, lignes);
      return boutonNu("tuile-plateau", function () { o.surChoix(p); }, [
        UI.el("span", { classe: "tuile-num", texte: String(p.niveau) }), meta, relief(p.niveau)
      ]);
    }

    function sectionPhase(phase, plateaux) {
      var n = plateaux.length;
      var h3 = UI.el("h3", { classe: "phase-titre" });
      h3.appendChild(global.document.createTextNode(phase.libelle));
      h3.appendChild(UI.el("span", { texte: "niveaux " + phase.min + (n === 2 ? " et " : " à ") + phase.max }));
      return UI.el("section", { classe: "phase phase-" + n }, [h3].concat(plateaux.map(tuilePlateau)));
    }

    function dessiner() {
      UI.vider(racine);
      var ecran = UI.el("section", { classe: "ecran ecran-accueil" }, [
        UI.el("aside", { classe: "accueil-gauche" }, [
          UI.el("img", { classe: "logo-cabinet", src: "./assets/logo-cabinet.png", alt: "Kiné Sport Tignes" }),
          UI.el("p", { classe: "surtitre", texte: "Kiné Sport Tignes" }),
          UI.el("h1", { classe: "titre-jeu" }, [global.document.createTextNode("L'Oie"), global.document.createElement("br"),
            global.document.createTextNode("Alpine")]),
          crete(),
          UI.el("p", { classe: "accroche", texte: "De 2 100 m à la Grande Motte, 3 656 m. Un plateau, un dé, et chacun grimpe à son niveau." }),
          // Le bouton des règles vit dans la même colonne que les tuiles de
          // zone (et non après le <nav>) pour rester collé sous la dernière
          // tuile : les tuiles sont plafonnées en hauteur, et l'espace libre
          // de la colonne doit retomber sous le bouton, pas au-dessus.
          UI.el("nav", { classe: "zones" }, (LISTES.sports.length ? [bascule()] : []).concat(tuilesGauche(), [
            UI.el("div", { classe: "accueil-actions" }, [
              o.surRegles ? boutonNu("lien-regles", o.surRegles,
                [icoRegles(), global.document.createTextNode("Règles du jeu")]) : null,
              o.surApparence ? boutonApparence() : null
            ])
          ]))
        ])
      ]);
      if (zoneChoisie) {
        var parNiveau = {};
        o.plateaux.filter(function (p) { return p.zone === zoneChoisie && p.duree === dureeChoisie; })
          .forEach(function (p) { parNiveau[p.niveau] = p; });
        var phases = R.PHASES.map(function (phase) {
          var plateaux = [];
          for (var niv = phase.min; niv <= phase.max; niv++) if (parNiveau[niv]) plateaux.push(parNiveau[niv]);
          return sectionPhase(phase, plateaux);
        });
        ecran.appendChild(UI.el("main", { classe: "accueil-droite" }, [
          UI.el("div", { classe: "accueil-titre" }, [UI.el("h2", { classe: "titre-ecran", texte: R.ZONES[zoneChoisie].libelle }),
            choixDuree()]),
          UI.el("div", { classe: "phases" }, phases)
        ]));
      }
      racine.appendChild(ecran);
    }
    dessiner();

    // Partie interrompue (v8) : proposée tout de suite, avant de choisir quoi
    // que ce soit. Abandonner efface la partie de l'iPad, après confirmation.
    function proposerReprise() {
      var r = o.reprise;
      UI.modal("Partie en cours", r.texte, [
        { texte: "Abandonner", action: function () {
          UI.modal("Abandonner la partie ?", "Elle sera effacée de l'iPad.", [
            { texte: "Annuler", action: proposerReprise },
            { texte: "Abandonner", classe: "bouton-principal", action: r.surAbandonner }
          ]);
        } },
        { texte: "Reprendre", classe: "bouton-principal", action: r.surReprendre }
      ]);
    }
    if (o.reprise) proposerReprise();
  }

  global.EcranAccueil = { afficher: afficher, texteReprise: texteReprise };
})(typeof globalThis !== "undefined" ? globalThis : this);
