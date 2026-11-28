(function (global) {
  // Chaîne de progression complexe (mouvements globaux, corps entier).
  // Contenu validé par Romain : ne jamais modifier une variante sans son accord.
  // Niveaux : 1-5 reprise (aucun impact), 6-11 renforcement, 12-16 réathlétisation,
  // 17-20 retour au sport.
  // 20 niveaux depuis la v10 (27/11/2026) : les niveaux 1, 3, 5, 6, 8, 10, 12, 15,
  // 17 et 20 sont les anciens niveaux 1 à 10 validés ; les autres ont été écrits
  // le 27/11/2026 (pages relecture/niveaux-20-*.html). Écrit par
  // outils/ecrire-chaines-20.js : corriger une variante ici, puis dans son brouillon.
  function reps(n) { return { type: "reps", valeur: n }; }
  function sec(n) { return { type: "duree", valeur: n }; }
  function v(nom, description, materiel, dosage, o) {
    o = o || {};
    return { nom: nom, description: description, materiel: materiel, dosage: dosage,
      unilateral: !!o.unilateral, charge: o.charge || null, incompatible: o.incompatible || [],
      balle: o.balle || "aucune" };
  }
  var RIR45 = "Charge légère : 4-5 répétitions en réserve";
  var RIR23 = "2-3 répétitions en réserve";
  var RIR12 = "1-2 répétitions en réserve";
  var SWING = "Charge moyenne, hanches explosives";
  var PORTE_MOYEN = "Charge modérée, buste droit du début à la fin";
  var PORTE_LOURD = "Charge lourde, épaules basses et buste droit";
  var SGS = ["sans_genoux_sol"];
  var SOH = ["sans_overhead"];

  var CHAINES = [
    {
      id: "complexe", nom: "Complexe", zone: "complexe", exclueParFiltre: {},
      niveaux: {
        "1": [v("Porté fermier", "Une kettlebell dans chaque main, marcher droit à pas réguliers, buste grand, épaules basses, sans pencher le tronc.", ["kettlebells"], sec(40), { charge: PORTE_MOYEN }),
              v("Relevé de sol contrôlé", "Assis au sol, se relever en passant par un genou au sol puis se rasseoir, mouvement lent et sans à-coup.", ["tapis_sol"], reps(8), { incompatible: SGS })],
        "2": [v("Demi-squat, montée des bras", "Descendre à mi-hauteur en 3 s, remonter debout, puis monter les bras tendus au-dessus de la tête et les baisser, ventre gainé, sans cambrer le bas du dos.", ["aucun"], reps(10), { incompatible: SOH }),
              v("Fente à mi-hauteur, puis rotation", "Pieds écartés d'un grand pas, descendre à mi-hauteur en 3 s, remonter, puis tourner le buste vers la jambe avant, mains jointes contre la poitrine, bassin face à l'avant.", ["aucun"], reps(6), { unilateral: true })],
        "3": [v("Porté fermier lourd", "Une kettlebell lourde dans chaque main, marcher à pas réguliers, buste grand, sans que les épaules tombent en avant.", ["kettlebells"], sec(40), { charge: PORTE_LOURD }),
              v("Relevé de sol sans les mains", "Assis au sol, se relever et se rasseoir sans poser les mains, en passant par un genou au sol, mouvement lent.", ["tapis_sol"], reps(6), { incompatible: SGS })],
        "4": [v("Squat tempo, montée des bras", "Descendre en 3 s aux cuisses parallèles, marquer 1 s, remonter, puis monter les bras tendus au-dessus de la tête, ventre gainé, sans cambrer.", ["aucun"], reps(8), { incompatible: SOH }),
              v("Fente arrière, rotation", "Reculer une jambe d'un grand pas, descendre le genou arrière près du sol, tourner le buste vers la jambe avant, revenir face, puis revenir pieds joints.", ["aucun"], reps(6), { unilateral: true })],
        "5": [v("Porté valise alterné", "Une kettlebell dans une main, marcher droit, poser, changer de main et repartir, épaules horizontales tout du long.", ["kettlebells"], sec(40), { unilateral: true, charge: PORTE_LOURD }),
              v("Relevé de sol et marche", "Assis au sol, se relever, marcher trois pas, revenir et se rasseoir en contrôle, sans s'aider des mains.", ["tapis_sol"], reps(6))],
        "6": [v("Kettlebell swing", "Balancer la kettlebell entre les cuisses puis la monter à hauteur de poitrine par une extension vive des hanches, dos plat.", ["kettlebells"], reps(15), { charge: SWING }),
              v("Thruster haltères léger", "Haltères au niveau des oreilles, squat à mi-course puis remontée qui prolonge la poussée au-dessus de la tête.", ["halteres"], reps(10), { charge: RIR45, incompatible: SOH })],
        "7": [v("Squat-planche marché, tempo", "Poser les mains au sol en 2 s, fesses plus hautes que les genoux, reculer un pied puis l'autre, tenir la planche 2 s, revenir pied après pied, puis se redresser en 2 s.", ["tapis_sol"], reps(6)),
              v("Thruster léger, cuisses parallèles", "Haltères au niveau des oreilles, squat jusqu'aux cuisses parallèles puis extension qui pousse les haltères au-dessus de la tête, sans cambrer.", ["halteres"], reps(10), { charge: RIR45, incompatible: SOH })],
        "8": [v("Kettlebell swing enchaîné", "Enchaîner les balancements sans pause, hanches explosives, bras relâchés, dos plat, respiration rythmée.", ["kettlebells"], reps(20), { charge: SWING }),
              v("Thruster haltères", "Haltères au niveau des oreilles, squat cuisses parallèles puis extension qui pousse les haltères au-dessus de la tête.", ["halteres"], reps(10), { charge: RIR23, incompatible: SOH })],
        "9": [v("Squat-planche marché, pompe", "Mains au sol, fesses plus hautes que les genoux, reculer un pied puis l'autre en planche, faire 1 pompe, revenir pied après pied, puis se redresser, corps aligné pendant la pompe.", ["tapis_sol"], reps(6)),
              v("Squat gobelet et porté", "Alterner 5 squats gobelet et 10 pas de marche en gardant la kettlebell contre la poitrine, sans la poser, buste droit.", ["kettlebells"], sec(40), { charge: "Charge moyenne, buste droit du début à la fin" })],
        "10": [v("Swing et squat gobelet", "Cinq balancements puis cinq squats gobelet avec la même kettlebell, sans poser la charge entre les deux.", ["kettlebells"], reps(10), { charge: SWING }),
               v("Thruster kettlebell", "Kettlebells calées contre les avant-bras, squat cuisses parallèles puis extension qui les pousse au-dessus de la tête.", ["kettlebells"], reps(8), { charge: RIR23, incompatible: SOH })],
        "11": [v("Squat-planche marché, série", "Enchaîner sans pause : mains au sol, fesses plus hautes que les genoux, pieds reculés un par un en planche, ramenés un par un, puis se redresser, rythme régulier, dos plat en planche.", ["tapis_sol"], sec(30)),
               v("Swing, gobelet et porté enchaînés", "5 balancements de kettlebell, 5 squats gobelet, puis 10 pas en la gardant contre la poitrine, sans la poser, dos plat.", ["kettlebells"], sec(45), { charge: SWING })],
        "12": [v("Sprawl", "Debout, poser les mains au sol et projeter les pieds en arrière jusqu'à la planche sans saut, puis se relever vite.", ["tapis_sol"], reps(10)),
               v("Bear crawl", "À quatre appuis, genoux décollés de quelques centimètres, avancer main et pied opposés, bassin bas et stable.", ["tapis_sol"], sec(30))],
        "13": [v("Squat-planche marché, pompe, rythmé", "Enchaîner vite : mains au sol, fesses plus hautes que les genoux, pieds reculés un par un, 1 pompe, pieds ramenés un par un, puis se redresser, sans sauter, dos plat en planche.", ["tapis_sol"], reps(8)),
               v("Bear crawl latéral", "À quatre appuis, genoux décollés de quelques centimètres, se déplacer de côté sur trois appuis puis revenir, bassin bas et immobile.", ["tapis_sol"], sec(30))],
        "14": [v("Squat puis fentes arrière, rythmés", "Enchaîner à rythme vif 1 squat aux cuisses parallèles puis 1 fente arrière à droite et 1 à gauche, revenir pieds joints à chaque fois, genoux dans l'axe.", ["aucun"], sec(30)),
               v("Sprawl avec arrêt en planche", "Debout, poser les mains au sol et projeter les pieds en arrière sans saut, tenir 2 s en planche, puis se relever vite.", ["tapis_sol"], reps(10))],
        "15": [v("Sprawl enchaîné", "Enchaîner les descentes en planche et les relevés sans pause et sans saut, dos plat, rythme régulier.", ["tapis_sol"], reps(12)),
               v("Bear crawl avant-arrière", "À quatre appuis genoux décollés, avancer de trois appuis puis reculer de trois, bassin bas et immobile.", ["tapis_sol"], sec(40))],
        "16": [v("Squat, fente et rotation enchaînés", "Enchaîner 1 squat jusqu'aux cuisses parallèles, puis 1 fente arrière avec rotation du buste vers la jambe avant, puis la même fente de l'autre côté, à rythme vif, sur place, genoux dans l'axe.", ["aucun"], sec(30)),
               v("Sprawl, pompe et extension", "Mains au sol, pieds projetés en arrière sans saut, 1 pompe complète, pieds ramenés sous les hanches, se redresser et monter sur la pointe des pieds.", ["tapis_sol"], reps(10))],
        "17": [v("Burpee complet", "Descente en planche, pompe complète, retour des pieds sous les hanches puis saut vertical, réception souple.", ["tapis_sol"], reps(10), { incompatible: ["sans_saut"] }),
               v("Man maker haltères", "En planche haltères en main, un rowing par bras, une pompe, puis se relever et pousser les haltères au-dessus de la tête.", ["halteres"], reps(8), { charge: RIR23, incompatible: SOH }),
               v("Sprawl et bear crawl", "Un sprawl sans saut puis trois appuis de bear crawl en avant, enchaîner sans pause, bassin bas et dos plat.", ["tapis_sol"], sec(40))],
        "18": [v("Squat sauté et pompe enchaînés", "Enchaîner sans pause : 1 squat sauté, élan des bras jusqu'à hauteur d'épaules, réception silencieuse, mains au sol, pieds reculés d'un saut, 1 pompe, pieds ramenés d'un saut, puis se redresser.", ["tapis_sol"], reps(8), { incompatible: ["sans_saut", "sans_flexion_profonde"] }),
               v("Squat unipodal, rotation", "Sur une jambe, descendre au quart de la hauteur, tourner le buste vers la jambe d'appui, revenir face, puis remonter, genou dans l'axe, bassin horizontal.", ["aucun"], reps(6), { unilateral: true })],
        "19": [v("Deux squats sautés, deux pompes", "Faire 2 squats sautés, élan des bras jusqu'à hauteur d'épaules, réceptions silencieuses, poser les mains au sol, reculer les pieds d'un saut, faire 2 pompes, ramener les pieds d'un saut, puis se redresser.", ["tapis_sol"], reps(5), { incompatible: ["sans_saut", "sans_flexion_profonde"] }),
               v("Enchaînement complet, sans impact", "Enchaîner 1 squat jusqu'aux cuisses parallèles bras devant, fentes arrière, rotation alternée, puis mains au sol, fesses plus hautes que les genoux, pieds marchés en planche, 1 pompe, retour debout, sur place.", ["tapis_sol"], sec(45))],
        "20": [v("Burpee enchaîné", "Enchaîner les burpees complets sans pause, pompe complète à chaque descente, réception souple et silencieuse.", ["tapis_sol"], reps(12), { incompatible: ["sans_saut"] }),
               v("Man maker lourd", "Haltères lourds, un rowing par bras en planche, une pompe, puis relevé et poussée des haltères au-dessus de la tête.", ["halteres"], reps(6), { charge: RIR12, incompatible: SOH }),
               v("Swing et sprawl", "Dix balancements de kettlebell puis cinq sprawls sans saut, sans pause entre les deux, dos plat tout du long.", ["kettlebells", "tapis_sol"], reps(10), { charge: SWING })]
      }
    }
  ];

  if (typeof module !== "undefined" && module.exports) module.exports = CHAINES;
  else global.CHAINES_COMPLEXE = CHAINES;
})(typeof globalThis !== "undefined" ? globalThis : this);
