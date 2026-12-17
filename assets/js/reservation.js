/* Page Réserver : choix du gîte, calcul du tarif en direct, envoi de la demande */
(function () {
  'use strict';
  var T = window.Tarifs, d = document;
  var form = d.getElementById('reservationForm');
  if (!form || !T) return;

  var $ = function (id) { return d.getElementById(id); };
  var picks = Array.prototype.slice.call(form.querySelectorAll('input[name="choix_gite"]'));
  var fGite = $('f-gite'), arr = $('arrivee'), dep = $('depart'), pers = $('personnes'), anim = $('animaux');
  var sumImg = $('sum-img'), sumTitle = $('sum-title'), sumSub = $('sum-sub'), sumBody = $('sum-body'), summary = $('summary');
  var errBox = $('form-error'), btn = $('submitBtn');
  var cle = null, lastTotal = null;

  // Les boutons radio servent au choix mais ne sont pas transmis : seul le champ « gite » d'origine l'est.
  picks.forEach(function (p) { p.setAttribute('form', 'choix-local'); });

  /* ---------- Dates ---------- */
  function isoLocal(dt) { var x = new Date(dt); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 10); }
  var todayIso = isoLocal(new Date());
  arr.min = todayIso; dep.min = todayIso;
  arr.addEventListener('change', function () {
    if (!arr.value) return;
    var n = new Date(arr.value + 'T12:00:00'); n.setDate(n.getDate() + 1);
    dep.min = isoLocal(n);
    if (!dep.value || dep.value <= arr.value) dep.value = isoLocal(n);
    update();
  });

  /* ---------- Animaux (stepper) ---------- */
  form.querySelectorAll('[data-step]').forEach(function (b) {
    b.addEventListener('click', function () {
      anim.value = Math.min(10, Math.max(0, (parseInt(anim.value, 10) || 0) + parseInt(b.getAttribute('data-step'), 10)));
      update();
    });
  });

  /* ---------- Choix du gîte ---------- */
  function fillPersons(g) {
    var cur = parseInt(pers.value, 10);
    pers.innerHTML = '<option value="">Choisir</option>';
    for (var i = g.min; i <= g.max; i++) {
      var o = d.createElement('option'); o.value = i; o.textContent = i + (i > 1 ? ' personnes' : ' personne'); pers.appendChild(o);
    }
    if (cur) pers.value = String(Math.min(g.max, Math.max(g.min, cur)));
  }

  function selectGite(k, fromUser) {
    var g = T.GITES[k]; if (!g) return;
    cle = k;
    picks.forEach(function (p) { p.checked = p.value === k; });
    fGite.value = g.valeur;
    fillPersons(g);
    sumTitle.textContent = g.nom;
    sumSub.textContent = g.resume;
    if (sumImg.getAttribute('src') !== g.image) {
      sumImg.style.opacity = 0;
      setTimeout(function () { sumImg.src = g.image; sumImg.onload = function () { sumImg.style.opacity = 1; }; }, 250);
    }
    showRates(k);
    errBox.hidden = true;
    update();
    if (fromUser && window.innerWidth < 1040) {
      var target = $('arrivee');
      if (!arr.value) setTimeout(function () { target.closest('.form').scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 200);
    }
  }
  picks.forEach(function (p) { p.addEventListener('change', function () { selectGite(p.value, true); }); });

  /* ---------- Calcul et récapitulatif ---------- */
  var hidden = ['saison_calculee', 'formule_calculee', 'detail_calcule', 'nb_nuits', 'tarif_base', 'supplement_personnes', 'tarif_hebergement', 'forfait_menage', 'supplement_animaux', 'tarif_total', 'acompte_reservation', 'solde_restant'];
  function clearHidden() { hidden.forEach(function (id) { $(id).value = ''; }); }

  function line(label, value) { return '<div><dt>' + label + '</dt><dd>' + value + '</dd></div>'; }

  function update() {
    if (!cle) return null;
    var r = T.calculer(cle, { arrivee: arr.value, depart: dep.value, personnes: pers.value, animaux: anim.value });
    if (!r.ok) {
      clearHidden();
      var empty = !arr.value || !dep.value || !pers.value;
      sumBody.innerHTML = '<div class="summary__empty">' + (empty ? 'Renseignez vos dates et le nombre de personnes pour voir le tarif.' : r.erreur) + '</div>';
      lastTotal = null;
      return r;
    }
    var F = T.eurosForm, E = T.euros;
    $('saison_calculee').value = r.saison;
    $('formule_calculee').value = r.formule;
    $('detail_calcule').value = r.detail;
    $('nb_nuits').value = r.nuits;
    $('tarif_base').value = F(r.base);
    $('supplement_personnes').value = F(r.supplementPersonnes);
    $('tarif_hebergement').value = F(r.hebergement);
    $('forfait_menage').value = F(r.menage);
    $('supplement_animaux').value = F(r.supplementAnimaux);
    $('tarif_total').value = F(r.total);
    $('acompte_reservation').value = F(r.acompte);
    $('solde_restant').value = F(r.solde);

    var lines = '';
    lines += line('Saison', r.saison);
    lines += line('Formule', r.formule.replace(/^(Haute|Basse) saison - /, ''));
    lines += line('Séjour', r.nuits + (r.nuits > 1 ? ' nuits' : ' nuit') + ' · ' + r.personnes + ' pers.');
    lines += line('Hébergement', E(r.base));
    if (r.supplementPersonnes) lines += line(r.personnesSupp + ' pers. supplémentaire' + (r.personnesSupp > 1 ? 's' : ''), '+ ' + E(r.supplementPersonnes));
    if (r.animaux) lines += line(r.animaux + ' animal' + (r.animaux > 1 ? 'aux' : ''), '+ ' + E(r.supplementAnimaux));
    lines += line('Ménage', '+ ' + E(r.menage));

    sumBody.innerHTML =
      '<div class="summary__total"><small>Tarif estimatif total</small><b>' + E(r.total) + '</b></div>' +
      '<dl class="summary__lines">' + lines + '</dl>' +
      (r.reduction ? '<p class="summary__note">Réduction de 15 % appliquée en basse saison.</p>' : '') +
      (r.avertissement ? '<p class="summary__note summary__note--warn">' + r.avertissement + '</p>' : '') +
      '<div class="summary__pay"><div><small>Acompte 50 %</small><b>' + E(r.acompte) + '</b></div><div><small>Solde restant</small><b>' + E(r.solde) + '</b></div></div>';

    if (lastTotal !== null && lastTotal !== r.total) { summary.classList.remove('is-pulse'); void summary.offsetWidth; summary.classList.add('is-pulse'); }
    lastTotal = r.total;
    return r;
  }
  [dep, pers].forEach(function (el) { el.addEventListener('change', update); });
  anim.addEventListener('input', update);

  /* ---------- Envoi ---------- */
  form.addEventListener('submit', function (e) {
    form.querySelectorAll('.fld.is-err').forEach(function (f) { f.classList.remove('is-err'); });
    var msg = '';
    if (!cle) msg = 'Choisissez d’abord un hébergement.';
    var invalid = Array.prototype.slice.call(form.querySelectorAll('[required]')).filter(function (el) { return !el.checkValidity(); });
    invalid.forEach(function (el) { var f = el.closest('.fld'); if (f) f.classList.add('is-err'); });
    if (!msg && invalid.length) msg = invalid.some(function (el) { return el.type === 'email' && el.value; }) && invalid.length === 1 ? 'L’adresse e-mail ne semble pas valide.' : 'Merci de compléter les champs indiqués.';
    var r = !msg ? update() : null;
    if (!msg && (!r || !r.ok)) msg = r ? r.erreur : 'Merci de vérifier vos dates.';
    if (msg) {
      e.preventDefault();
      errBox.textContent = msg; errBox.hidden = false;
      var first = !cle ? picks[0] : invalid[0];
      if (first) { first.focus({ preventScroll: true }); (first.closest('.fld') || first.closest('.picker')).scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      return;
    }
    errBox.hidden = true;
    btn.setAttribute('disabled', ''); btn.querySelector('span').textContent = 'Envoi en cours…';
  });
  // Retour arrière du navigateur : réactive le bouton
  window.addEventListener('pageshow', function () { btn.removeAttribute('disabled'); btn.querySelector('span').textContent = 'Envoyer la demande'; });

  /* ---------- Tarifs et conditions ---------- */
  var RATES = {
    domaine: {
      haute: [['Week-end, la nuit', '1 000 €'], ['Semaine, la nuit', '750 €'], ['Du samedi au samedi', '6 000 €'], ['Du dimanche soir au samedi matin', '4 000 €']],
      basse: [['Week-end, la nuit', '900 €'], ['Semaine, la nuit', '750 €'], ['Du samedi au samedi', '5 250 €'], ['Du dimanche soir au samedi matin', '4 000 €']],
      noteH: 'Base 16 personnes · 50 € par personne supplémentaire · juillet / août : deux nuits minimum.',
      noteB: 'Base 16 personnes · une nuit minimum · −15 % dès deux nuits.'
    },
    plaisirs: {
      haute: [['Week-end, la nuit', '550 €'], ['Semaine, la nuit', '420 €'], ['Du samedi au samedi', '3 500 €'], ['Du dimanche soir au samedi matin', '2 500 €']],
      basse: [['Week-end, la nuit', '450 €'], ['Semaine, la nuit', '350 €'], ['Du samedi au samedi', '2 450 €'], ['Du dimanche soir au samedi matin', '1 800 €']],
      noteH: 'Base 9 personnes · 50 € par personne supplémentaire · juillet / août : deux nuits minimum.',
      noteB: 'Base 9 personnes · une nuit minimum · −15 % dès deux nuits.'
    },
    cottage: {
      haute: [['Week-end · 2 / 3 / 4 pers.', '150 / 200 / 250 €'], ['Semaine · 2 / 3 / 4 pers.', '110 / 160 / 210 €']],
      basse: [['Week-end · 2 / 3 / 4 pers.', '110 / 160 / 210 €'], ['Semaine · 2 / 3 / 4 pers.', '100 / 150 / 200 €']],
      noteH: 'Tarifs par nuit · juillet / août : deux nuits minimum.',
      noteB: 'Tarifs par nuit · une nuit minimum · −15 % dès deux nuits.'
    }
  };
  function rateCard(title, period, rows, note, hi) {
    return '<div class="rate' + (hi ? ' rate--hi' : '') + '"><div class="rate__h"><h3>' + title + '</h3><span>' + period + '</span></div><dl>' +
      rows.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('') + '</dl><p class="rate__note">' + note + '</p></div>';
  }
  function conds(menage) {
    var c = [
      ['i-check', '<b>Annulation gratuite</b> jusqu’à 7 jours avant la date d’arrivée'],
      ['i-card', '<b>Acompte de 50 %</b> demandé (chèque non encaissé ou virement remboursé si annulation)'],
      ['i-bed', 'Couettes, oreillers et kit de toilette inclus · lits faits à votre arrivée'],
      ['i-sheet', 'Supplément draps : 15 €'],
      ['i-broom', 'Ménage : ' + menage + ' €'],
      ['i-paw', 'Animaux acceptés : 15 € / jour / animal'],
      ['i-bike', 'Location de vélos : 20 € / jour'],
      ['i-car', 'Parking privé gratuit · Wi-Fi gratuit'],
      ['i-clock', 'Arrivée à 11 h · Départ à 15 h'],
      ['i-mail', 'Réservation par e-mail ou par téléphone au 06 72 91 40 57']
    ];
    return '<ul class="conds" style="margin-top:56px">' + c.map(function (x) { return '<li><svg class="ico"><use href="#' + x[0] + '"/></svg><span>' + x[1] + '</span></li>'; }).join('') + '</ul>';
  }
  var rateInfo = $('rateInfo'), rateTabs = Array.prototype.slice.call(d.querySelectorAll('#rateTabs [data-rate]'));
  function showRates(k) {
    var R = RATES[k === 'aimee' || k === 'zelie' ? 'cottage' : k];
    rateTabs.forEach(function (t) { t.setAttribute('aria-selected', String(t.getAttribute('data-rate') === k)); });
    rateInfo.innerHTML = '<div class="rates">' +
      rateCard('Haute saison', 'du 23 mars au 21 septembre', R.haute, R.noteH, true) +
      rateCard('Basse saison', 'du 21 septembre au 22 mars', R.basse, R.noteB, false) + '</div>' + conds(T.GITES[k].menage);
  }
  rateTabs.forEach(function (t) { t.addEventListener('click', function () { showRates(t.getAttribute('data-rate')); }); });

  /* ---------- Préremplissage depuis l'URL (?gite=aimee&arrivee=…) ---------- */
  var q = new URLSearchParams(location.search);
  var qg = q.get('gite') || (location.hash || '').slice(1);
  if (q.get('arrivee') && q.get('arrivee') >= todayIso) arr.value = q.get('arrivee');
  if (q.get('depart') && q.get('depart') > (arr.value || todayIso)) dep.value = q.get('depart');
  if (arr.value) { var nx = new Date(arr.value + 'T12:00:00'); nx.setDate(nx.getDate() + 1); dep.min = isoLocal(nx); }
  if (q.get('personnes')) { var o = d.createElement('option'); o.value = q.get('personnes'); pers.appendChild(o); pers.value = q.get('personnes'); }
  if (T.GITES[qg]) selectGite(qg, false);
  else showRates('plaisirs');
})();
