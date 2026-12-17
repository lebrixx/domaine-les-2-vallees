/* Calendrier des périodes de vacances.
   Pour mettre à jour : ajoutez ou modifiez des lignes dans PERIODES (dates incluses, format AAAA-MM-JJ). */
(function () {
  'use strict';
  var TYPES = {
    basse: 'Basse saison',
    moyenne: 'Moyenne saison',
    mai: 'Mois de mai',
    haute: 'Haute saison',
    fevrier: 'Vacances de février',
    printemps: 'Vacances de printemps',
    toussaint: 'Vacances de la Toussaint',
    noel: 'Vacances de Noël'
  };

  // Reprise exacte du calendrier du site d'origine (mars 2026 → janvier 2027)
  var PERIODES = [
    ['2026-03-01', '2026-03-07', 'fevrier'],
    ['2026-03-08', '2026-04-03', 'basse'],
    ['2026-04-04', '2026-05-02', 'printemps'],
    ['2026-05-03', '2026-05-30', 'mai'],
    ['2026-05-31', '2026-07-04', 'moyenne'],
    ['2026-07-05', '2026-08-29', 'haute'],
    ['2026-08-30', '2026-09-26', 'moyenne'],
    ['2026-09-27', '2026-10-17', 'basse'],
    ['2026-10-18', '2026-10-31', 'toussaint'],
    ['2026-11-01', '2026-12-19', 'basse'],
    ['2026-12-20', '2027-01-02', 'noel'],
    ['2027-01-03', '2027-01-31', 'basse']
  ];

  var root = document.getElementById('calendar');
  if (!root) return;
  var legend = document.getElementById('legend');
  var prev = document.getElementById('cal-prev'), next = document.getElementById('cal-next'), label = document.getElementById('cal-label');

  function key(y, m, d) { return y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0'); }
  function typeOf(k) {
    for (var i = 0; i < PERIODES.length; i++) if (k >= PERIODES[i][0] && k <= PERIODES[i][1]) return PERIODES[i][2];
    return null;
  }

  var used = {};
  PERIODES.forEach(function (p) { used[p[2]] = true; });
  legend.innerHTML = Object.keys(TYPES).filter(function (t) { return used[t]; })
    .map(function (t) { return '<li><i class="day--' + t + '"></i>' + TYPES[t] + '</li>'; }).join('');

  var first = PERIODES[0][0], last = PERIODES[PERIODES.length - 1][1];
  var months = [];
  var y = +first.slice(0, 4), m = +first.slice(5, 7) - 1;
  var ly = +last.slice(0, 4), lm = +last.slice(5, 7) - 1;
  while (y < ly || (y === ly && m <= lm)) { months.push([y, m]); m++; if (m > 11) { m = 0; y++; } }

  var now = new Date(), todayKey = key(now.getFullYear(), now.getMonth(), now.getDate());
  var perPage = function () { return window.innerWidth >= 1140 ? 6 : window.innerWidth >= 720 ? 4 : 2; };
  // Commence au mois en cours s'il est couvert, sinon au premier mois disponible
  var curIdx = months.findIndex(function (mm) { return mm[0] === now.getFullYear() && mm[1] === now.getMonth(); });
  var start = Math.max(0, curIdx === -1 ? 0 : curIdx);
  if (start > months.length - perPage()) start = Math.max(0, months.length - perPage());

  var fmt = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });
  function render() {
    var n = perPage();
    start = Math.min(Math.max(0, start), Math.max(0, months.length - n));
    var html = '';
    months.slice(start, start + n).forEach(function (mm, i) {
      var y = mm[0], m = mm[1];
      var firstDay = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
      var past = y < now.getFullYear() || (y === now.getFullYear() && m < now.getMonth());
      html += '<div class="month' + (past ? ' is-past' : '') + '" style="--i:' + i + '"><h3>' + fmt.format(new Date(y, m, 1)) + (past ? '<small>Passé</small>' : '') + '</h3><div class="month__grid">';
      ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].forEach(function (w) { html += '<span class="month__wd">' + w + '</span>'; });
      for (var e = 0; e < firstDay; e++) html += '<span></span>';
      for (var d = 1; d <= days; d++) {
        var k = key(y, m, d), t = typeOf(k);
        html += '<span class="day day--' + (t || 'none') + (k === todayKey ? ' is-today' : '') + '" title="' + (t ? TYPES[t] : '') + '">' + d + '</span>';
      }
      html += '</div></div>';
    });
    root.innerHTML = html;
    prev.disabled = start === 0;
    next.disabled = start + n >= months.length;
    var a = months[start], b = months[Math.min(months.length, start + n) - 1];
    label.textContent = fmt.format(new Date(a[0], a[1], 1)) + ' — ' + fmt.format(new Date(b[0], b[1], 1));
  }
  prev.addEventListener('click', function () { start -= perPage(); render(); });
  next.addEventListener('click', function () { start += perPage(); render(); });
  var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(render, 150); });
  render();
})();
