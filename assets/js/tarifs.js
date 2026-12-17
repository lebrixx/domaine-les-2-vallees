/* Moteur de tarifs — reprend à l'identique les règles de calcul du site d'origine.
   Utilisable dans le navigateur (window.Tarifs) et sous Node (module.exports) pour les tests. */
(function (global) {
  'use strict';

  var GITES = {
    domaine: {
      cle: 'domaine', nom: 'Le domaine entier', valeur: 'Domaine',
      min: 1, max: 26, base: 16, menage: 120,
      image: 'assets/img/z-ailleurs1.webp',
      resume: 'Aux Plaisirs + Aimée + Zélie · jusqu’à 26 personnes',
      aPartir: 750
    },
    plaisirs: {
      cle: 'plaisirs', nom: 'Gîte Aux Plaisirs', valeur: 'Gîte Aux Plaisirs',
      min: 1, max: 18, base: 9, menage: 90,
      image: 'assets/img/p-ext-plaisir_1.webp',
      resume: '170 m² · 5 chambres · jusqu’à 18 personnes',
      aPartir: 350
    },
    aimee: {
      cle: 'aimee', nom: 'Gîte Aimée', valeur: 'Gîte Aimée',
      min: 2, max: 4, menage: 30,
      image: 'assets/img/a-aimee2_copie.webp',
      resume: 'Cottage de 47 m² · spa privatif · 2 à 4 personnes',
      aPartir: 100
    },
    zelie: {
      cle: 'zelie', nom: 'Gîte Zélie', valeur: 'Gîte Zélie',
      min: 2, max: 4, menage: 30,
      image: 'assets/img/z-zelie.webp',
      resume: 'Cottage de 47 m² · spa privatif · 2 à 4 personnes',
      aPartir: 100
    }
  };

  var SUPPLEMENT_PERSONNE = 50;
  var SUPPLEMENT_ANIMAL_NUIT = 15;

  var TARIFS_COTTAGE = {
    'Haute saison': { semaine: { 2: 110, 3: 160, 4: 210 }, weekend: { 2: 150, 3: 200, 4: 250 } },
    'Basse saison': { semaine: { 2: 100, 3: 150, 4: 200 }, weekend: { 2: 110, 3: 160, 4: 210 } }
  };

  function euros(n) {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n);
  }

  // Format identique au site d'origine pour les champs transmis au serveur (ex. « 1 250,00 € »)
  function eurosForm(n) { return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n); }

  function parseDate(str) {
    if (!str || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return null;
    var d = new Date(str + 'T12:00:00');
    return isNaN(d) ? null : d;
  }

  function getSaison(d) {
    var m = d.getMonth() + 1, j = d.getDate();
    if ((m === 3 && j >= 23) || (m >= 4 && m <= 8) || (m === 9 && j <= 21)) return 'Haute saison';
    return 'Basse saison';
  }

  function nombreDeNuits(a, b) { return Math.round((b - a) / 86400000); }

  /**
   * Calcule le tarif d'un séjour.
   * @param {string} cle  domaine | plaisirs | aimee | zelie
   * @param {{arrivee:string, depart:string, personnes:number, animaux:number}} s
   * @returns {{ok:true, ...} | {ok:false, erreur:string}}
   */
  function calculer(cle, s) {
    var g = GITES[cle];
    if (!g) return { ok: false, erreur: 'Choisissez un hébergement.' };
    var arrivee = parseDate(s.arrivee), depart = parseDate(s.depart);
    var personnes = parseInt(s.personnes, 10);
    var animaux = Math.max(0, parseInt(s.animaux || 0, 10) || 0);

    if (!arrivee || !depart || !personnes) return { ok: false, erreur: 'Renseignez les dates et le nombre de personnes.' };
    if (depart <= arrivee) return { ok: false, erreur: 'La date de départ doit être après la date d’arrivée.' };
    if (personnes < g.min || personnes > g.max) return { ok: false, erreur: 'Ce logement accueille de ' + g.min + ' à ' + g.max + ' personnes.' };

    var nuits = nombreDeNuits(arrivee, depart);
    if (nuits < 1) return { ok: false, erreur: 'Une nuit minimum est obligatoire.' };

    var saison = getSaison(arrivee);
    var jA = arrivee.getDay(), jD = depart.getDay();
    var samSam = jA === 6 && jD === 6 && nuits === 7;
    var dimSam = jA === 0 && jD === 6 && nuits === 6;
    var weekend = jA === 6 && jD === 0 && nuits === 1;
    var juilletAout = arrivee.getMonth() === 6 || arrivee.getMonth() === 7;

    var base = 0, formule = '', detail = '', reduction = false;
    var supplementPersonnes = 0, personnesSupp = 0;

    if (cle === 'domaine') {
      var haute = saison === 'Haute saison';
      if (samSam) { base = haute ? 6000 : 5250; formule = 'location du samedi au samedi'; detail = '7 nuits, forfait ' + base + ' € pour 16 personnes.'; }
      else if (dimSam) { base = 4000; formule = 'location du dimanche soir au samedi matin'; detail = '6 nuits, forfait 4000 € pour 16 personnes.'; }
      else if (weekend) { base = haute ? 1000 : 900; formule = 'week-end'; detail = '1 nuit à ' + base + ' € pour 16 personnes.'; }
      else {
        base = 750 * nuits; formule = 'semaine à la nuit'; detail = nuits + ' nuit(s) à 750 € pour 16 personnes.';
        if (!haute && nuits >= 2) { base *= 0.85; reduction = true; formule += ' avec réduction de 15 %'; detail += ' Réduction de 15 % appliquée pour deux nuits et plus.'; }
      }
      formule = saison + ' - ' + formule;
      base = Math.round(base);
      personnesSupp = Math.max(0, personnes - g.base);
      supplementPersonnes = personnesSupp * SUPPLEMENT_PERSONNE;
    }

    else if (cle === 'plaisirs') {
      var h = saison === 'Haute saison';
      if (samSam) { base = h ? 3500 : 2450; formule = 'Location semaine du samedi au samedi'; }
      else if (dimSam) { base = h ? 2500 : 1800; formule = 'Location du dimanche soir au samedi matin'; }
      else if (nuits <= 2) { base = (h ? 550 : 450) * nuits; formule = 'Tarif week-end à la nuit'; }
      else { base = (h ? 420 : 350) * nuits; formule = 'Tarif semaine à la nuit'; }
      if (!h && nuits >= 2) { base *= 0.85; reduction = true; }
      base = Math.round(base);
      personnesSupp = Math.max(0, personnes - g.base);
      supplementPersonnes = personnesSupp * SUPPLEMENT_PERSONNE;
    }

    else { // aimee / zelie
      var t = TARIFS_COTTAGE[saison];
      if (weekend) {
        base = t.weekend[personnes] * nuits; formule = saison + ' - week-end';
        detail = '1 nuit au tarif week-end pour ' + personnes + ' personne(s).';
      } else {
        base = t.semaine[personnes] * nuits; formule = saison + ' - tarif semaine à la nuit';
        detail = nuits + ' nuit(s) au tarif semaine pour ' + personnes + ' personne(s).';
        if (saison === 'Basse saison' && nuits >= 2) { base *= 0.85; reduction = true; formule += ' avec réduction de 15 %'; detail += ' Réduction de 15 % appliquée pour deux nuits et plus.'; }
      }
      base = Math.round(base);
    }

    var hebergement = base + supplementPersonnes;
    var supplementAnimaux = animaux * SUPPLEMENT_ANIMAL_NUIT * nuits;
    var total = Math.round(hebergement + supplementAnimaux + g.menage);
    var acompte = Math.round(total * 0.5);
    if (cle === 'plaisirs') {
      detail = nuits + ' nuit(s), ' + personnes + ' personne(s), hébergement ' + eurosForm(base) + ', supplément personnes ' + eurosForm(supplementPersonnes) + ', animaux ' + eurosForm(supplementAnimaux) + ', ménage ' + eurosForm(g.menage) + '.';
    }

    var avertissement = '';
    if (saison === 'Haute saison' && juilletAout && nuits < 2) {
      avertissement = 'En juillet / août, le séjour est normalement de deux nuits minimum. Cette demande peut être envoyée pour une étude en dernière minute.';
    }

    return {
      ok: true, gite: g, saison: saison, formule: formule, detail: detail, nuits: nuits,
      personnes: personnes, animaux: animaux, personnesSupp: personnesSupp,
      base: base, supplementPersonnes: supplementPersonnes, hebergement: hebergement,
      supplementAnimaux: supplementAnimaux, menage: g.menage, total: total,
      acompte: acompte, solde: total - acompte, reduction: reduction, avertissement: avertissement
    };
  }

  var api = { GITES: GITES, calculer: calculer, euros: euros, eurosForm: eurosForm, getSaison: getSaison, parseDate: parseDate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.Tarifs = api;
})(typeof window !== "undefined" ? window : globalThis);
