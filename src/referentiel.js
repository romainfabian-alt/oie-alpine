(function (global) {
  // Inventaire du cabinet (source : ~/SuiviPatient/app/materiel_defaut.json),
  // réduit au matériel utilisable en autonomie et disponible en plusieurs
  // exemplaires ou réservé aux cases jouées par un seul joueur.
  var MATERIEL = {
    halteres: "Haltères",
    kettlebells: "Kettlebell",
    elastiques: "Élastique",
    medecine_ball: "Médecine-ball",
    swiss_ball: "Swiss ball",
    step: "Step",
    bosu: "Bosu",
    pliobox: "Pliobox",
    haies: "Haies",
    echelle_rythme: "Échelle de rythme",
    plots: "Plots",
    corde_saut: "Corde à sauter",
    sangles_suspension: "Sangles de suspension",
    rip_trainer: "Rip trainer",
    baton: "Bâton",
    barre_traction: "Barre de traction",
    tapis_sol: "Tapis",
    tabouret: "Tabouret",
    aucun: "Sans matériel"
  };

  var FILTRES = {
    sans_saut: "Sans saut ni impact",
    sans_overhead: "Sans bras au-dessus de la tête",
    sans_genoux_sol: "Sans appui sur les genoux",
    sans_flexion_profonde: "Sans flexion profonde du genou",
    sans_charge_dos: "Sans charge sur le dos"
  };

  var MI = ["squat", "fente", "charniere", "pont_ischios", "mollet_cheville", "adducteurs",
            "stabilite_hanche", "equilibre", "plio_verticale", "plio_horizontale", "agilite"];
  var TRONC = ["gainage_anterieur", "gainage_lateral", "gainage_posterieur", "anti_rotation",
               "rotation", "flexion_controlee"];
  var MS = ["poussee_horizontale", "poussee_verticale", "tirage_horizontal", "tirage_vertical",
            "coiffe_scapula", "passes"];
  var COMPLEXE = ["complexe"];

  var ZONES = {
    membre_inferieur: { libelle: "Membre inférieur", chaines: MI },
    tronc: { libelle: "Tronc", chaines: TRONC },
    membre_superieur: { libelle: "Membre supérieur", chaines: MS },
    full_body: { libelle: "Full body", chaines: [].concat(MI, TRONC, MS, COMPLEXE) },
    complexe: { libelle: "Complexe", chaines: COMPLEXE },
    // Sports (v11, 27/11/2026, repris de l'Oie Maison) : 2 chaînes propres
    // au sport, sur 40 % des cases, et 5 chaînes empruntées aux zones.
    ski_alpin: sport("Ski alpin", ["isometrie_skieur", "appuis_lateraux"],
      ["squat", "fente", "equilibre", "plio_horizontale", "gainage_lateral"]),
    trail: sport("Trail", ["excentrique_descente", "pied_cheville"],
      ["mollet_cheville", "fente", "equilibre", "plio_verticale", "stabilite_hanche"]),
    escalade: sport("Escalade", ["tension_corps", "epaules_appui"],
      ["tirage_vertical", "coiffe_scapula", "gainage_anterieur", "gainage_lateral", "stabilite_hanche"])
  };
  var SPORTS = ["ski_alpin", "trail", "escalade"];
  // Part des cases d'un plateau de sport prises par ses chaînes propres (Maison).
  var PART_PROPRES = 0.4;

  function sport(libelle, propres, empruntees) {
    return { libelle: libelle, sport: true, propres: propres, empruntees: empruntees,
      chaines: propres.concat(empruntees) };
  }

  // Les zones jouables (plateaux). « complexe » n'a pas de plateau propre.
  // Les sports viennent après les zones : l'ordre fixe les graines des
  // plateaux, ceux des zones restent donc les mêmes qu'en v10.
  var ZONES_PLATEAU = ["membre_inferieur", "membre_superieur", "tronc", "full_body"].concat(SPORTS);

  // Durées de partie au choix (décision de Romain du 26/11/2026), en minutes de
  // jeu en solo, sans l'échauffement : un plateau par zone, niveau et durée.
  // 30 min est proposé la toute première fois, puis l'iPad retient le dernier choix.
  var DUREES = [20, 30, 45, 55];
  var DUREE_DEFAUT = 30;

  // 20 niveaux depuis la v10 (décision de Romain du 26/11/2026, même échelle
  // que l'Oie Maison) : les anciens niveaux 1 à 10 sont devenus 1, 3, 5, 6, 8,
  // 10, 12, 15, 17 et 20. Aucun impact avant le niveau 6.
  var NIVEAU_MAX = 20;
  var PHASES = [
    { min: 1, max: 5, libelle: "Reprise" },
    { min: 6, max: 11, libelle: "Renforcement" },
    { min: 12, max: 16, libelle: "Réathlétisation" },
    { min: 17, max: 20, libelle: "Retour au sport" }
  ];

  // Interdits partout : aucun rebond de balle au sol ni au mur (demande de Romain).
  // Les passes de la main à la main entre joueurs restent autorisées.
  var MOTS_INTERDITS = [/rebond/i, /slam/i, /wall ?ball/i, /dribbl/i,
                        /(ball|balle|ballon)[^.]*contre le mur/i,
                        /(lancer|lance|jeter|jette|frapper|frappe|projeter)[^.]*(ball|balle|ballon)[^.]*(contre le mur|au mur|au sol|le sol|par terre)/i,
                        /(ball|balle|ballon)[^.]*(lancer|lance|jeter|jette|frapper|frappe|projeter)[^.]*(contre le mur|au mur|au sol|le sol|par terre)/i];

  // La zone « propriétaire » d'une chaîne : sa zone, ou son sport pour les
  // chaînes propres à un sport (jamais full_body ni un sport qui l'emprunte).
  // Barre de traction prise par un autre joueur (une seule au cabinet,
  // décision de Romain du 27/11/2026) : le tirage vertical, à la barre
  // presque à chaque niveau, passe au tirage horizontal (src/resolution.js).
  var RELAIS_RESSOURCE = { tirage_vertical: "tirage_horizontal" };

  function zoneDeChaine(id) {
    var zones = ["membre_inferieur", "tronc", "membre_superieur", "complexe"];
    for (var i = 0; i < zones.length; i++) {
      if (ZONES[zones[i]].chaines.indexOf(id) !== -1) return zones[i];
    }
    for (var j = 0; j < SPORTS.length; j++) {
      if (ZONES[SPORTS[j]].propres.indexOf(id) !== -1) return SPORTS[j];
    }
    return null;
  }

  function phaseDe(niveau) {
    for (var i = 0; i < PHASES.length; i++) {
      if (niveau >= PHASES[i].min && niveau <= PHASES[i].max) return PHASES[i];
    }
    return null;
  }

  var Referentiel = {
    MATERIEL: MATERIEL, FILTRES: FILTRES, ZONES: ZONES, ZONES_PLATEAU: ZONES_PLATEAU,
    PHASES: PHASES, MOTS_INTERDITS: MOTS_INTERDITS, zoneDeChaine: zoneDeChaine, phaseDe: phaseDe,
    DUREES: DUREES, DUREE_DEFAUT: DUREE_DEFAUT, NIVEAU_MAX: NIVEAU_MAX,
    SPORTS: SPORTS, PART_PROPRES: PART_PROPRES, RELAIS_RESSOURCE: RELAIS_RESSOURCE
  };
  if (typeof module !== "undefined" && module.exports) module.exports = Referentiel;
  else global.Referentiel = Referentiel;
})(typeof globalThis !== "undefined" ? globalThis : this);
