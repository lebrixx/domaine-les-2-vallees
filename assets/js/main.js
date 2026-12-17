/* Domaine Les 2 Vallées — interactions et animations */
(function () {
  'use strict';
  var d = document, html = d.documentElement, body = d.body;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };

  /* ---------- Lettres (titre héros) ---------- */
  $$('[data-chars]').forEach(function (el) {
    var txt = el.textContent.trim(), c = 0;
    el.setAttribute('aria-label', txt);
    el.innerHTML = '';
    txt.split(' ').forEach(function (word, wi) {
      if (wi) el.appendChild(d.createTextNode(' '));
      var w = d.createElement('span'); w.className = 'ch-w'; w.setAttribute('aria-hidden', 'true');
      word.split('').forEach(function (ch) {
        var s = d.createElement('span'); s.className = 'ch'; s.textContent = ch; s.style.setProperty('--c', c++); w.appendChild(s);
      });
      el.appendChild(w);
    });
  });

  /* ---------- Intro (première visite de la session, accueil uniquement) ---------- */
  var hero = $('.hero');
  var firstVisit = false;
  try { firstVisit = hero && !sessionStorage.getItem('l2v-intro'); sessionStorage.setItem('l2v-intro', '1'); } catch (e) {}
  if (firstVisit && !reduce) {
    body.classList.add('is-intro');
    var heroImg = $('.hero__slide img'), lc = $('[data-loader-count]'), lbar = $('.loader__bar'), t0 = performance.now(), ready = false, finished = false;
    if (heroImg) { if (heroImg.complete) ready = true; else { heroImg.addEventListener('load', function () { ready = true; }, { once: true }); heroImg.addEventListener('error', function () { ready = true; }, { once: true }); } }
    setTimeout(function () { ready = true; }, 3500);
    (function tick(t) {
      var p = Math.min(1, (t - t0) / 2000);
      if (!ready) p = Math.min(p, .86);
      var e = 1 - Math.pow(1 - p, 3);
      if (lc) lc.textContent = Math.round(e * 100);
      if (lbar) lbar.style.setProperty('--lp', e);
      if (p < 1 || !ready) return requestAnimationFrame(tick);
      if (finished) return; finished = true;
      setTimeout(function () {
        body.classList.add('is-loaded');
        setTimeout(start, 450);
        setTimeout(function () { body.classList.add('is-done'); }, 1800);
      }, 250);
    })(t0);
  } else {
    body.classList.add('is-done');
    start();
  }

  var started = false;
  function start() {
    if (started) return; started = true;
    initHeroSlider();
    // Entrée du héros : lettres, puis le reste en cascade
    var big = $('.hero__big');
    if (big) big.classList.add('is-in');
    $$('[data-hero-in]').forEach(function (el, i) {
      el.style.setProperty('--d', (0.55 + i * 0.12) + 's');
      requestAnimationFrame(function () { el.classList.add('is-in'); });
    });
    requestAnimationFrame(function () { body.classList.add('is-ready'); });
  }

  /* ---------- Défilement fluide ---------- */
  var lenis = null;
  if (!reduce && window.Lenis && finePointer) {
    lenis = new window.Lenis({ duration: 1.25, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true });
    (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
    $$('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href');
        if (id.length < 2) return;
        var t = d.querySelector(id);
        if (!t) return;
        e.preventDefault();
        lenis.scrollTo(t, { offset: -90, duration: 1.6 });
      });
    });
  }
  function lockScroll(on) {
    body.style.overflow = on ? 'hidden' : '';
    if (lenis) { if (on) lenis.stop(); else lenis.start(); }
  }

  /* ---------- Curseur ---------- */
  var cur = $('.cursor');
  if (cur && finePointer && !reduce) {
    body.classList.add('has-cursor');
    var ring = $('.cursor__ring', cur), dot = $('.cursor__dot', cur), lbl = $('.cursor__label', cur);
    var mx = -100, my = -100, rx = -100, ry = -100;
    d.addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; cur.classList.remove('is-hidden'); }, { passive: true });
    d.addEventListener('mouseleave', function () { cur.classList.add('is-hidden'); });
    d.addEventListener('mousedown', function () { cur.classList.add('is-down'); });
    d.addEventListener('mouseup', function () { cur.classList.remove('is-down'); });
    d.addEventListener('mouseover', function (e) {
      var t = e.target.closest ? e.target : null; if (!t) return;
      var lab = t.closest('[data-cursor]');
      var link = t.closest('a, button, [role="button"], label, select, summary');
      var field = t.closest('input, textarea, select');
      if (lab) { lbl.textContent = lab.getAttribute('data-cursor'); cur.classList.add('is-label'); cur.classList.remove('is-link'); }
      else { cur.classList.remove('is-label'); cur.classList.toggle('is-link', !!link); }
      cur.classList.toggle('is-hidden', !!field);
    });
    (function loop() {
      rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
      ring.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0)';
      dot.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
      requestAnimationFrame(loop);
    })();
  }

  /* ---------- Effets pilotés par le défilement ---------- */
  var prog = $('.progress i');
  var heroEl = $('[data-hero]'), expand = $('[data-expand]'), phero = $('.phero');
  var stackCards = $$('.stack__card');
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  var plxImgs = reduce ? [] : $$('[data-reveal="img"] img');
  function scrollFx() {
    var y = window.scrollY, vh = window.innerHeight;
    for (var j = 0; j < plxImgs.length; j++) {
      var im = plxImgs[j], ir = im.parentElement.getBoundingClientRect();
      if (ir.bottom < -50 || ir.top > vh + 50) continue;
      var off = ((ir.top + ir.height / 2) - vh / 2) / vh; // -1 … 1
      im.style.translate = '0 ' + (off * -4).toFixed(2) + '%';
    }
    if (prog) prog.style.transform = 'scaleX(' + clamp01(y / (html.scrollHeight - vh)) + ')';
    if (reduce) return;
    if (heroEl) heroEl.style.setProperty('--hp', clamp01(y / vh).toFixed(4));
    if (phero) phero.style.setProperty('--pp', clamp01(y / phero.offsetHeight).toFixed(4));
    if (expand) {
      var r = expand.getBoundingClientRect();
      var p = clamp01((-r.top + vh * 0.25) / (expand.offsetHeight - vh * 0.6));
      expand.style.setProperty('--ep', (p * p * (3 - 2 * p)).toFixed(4));
    }
    if (stackCards.length && window.innerWidth >= 980) {
      for (var i = 0; i < stackCards.length; i++) {
        var c = stackCards[i], inner = c.firstElementChild, next = stackCards[i + 1];
        var cr = c.getBoundingClientRect();
        // Zoom d'image à l'arrivée
        inner.style.setProperty('--si', (1 + clamp01(cr.top / vh) * 0.15).toFixed(4));
        if (!next) { inner.style.setProperty('--ss', 1); inner.style.setProperty('--sd', 0); continue; }
        var nr = next.getBoundingClientRect();
        var k = clamp01(1 - (nr.top - cr.top) / vh);
        inner.style.setProperty('--ss', (1 - k * 0.06).toFixed(4));
        inner.style.setProperty('--sd', (k * 0.55).toFixed(4));
      }
    } else stackCards.forEach(function (c) { var inner = c.firstElementChild; inner.style.removeProperty('--ss'); inner.style.removeProperty('--sb'); var cr = c.getBoundingClientRect(); inner.style.setProperty('--si', (1 + clamp01(cr.top / vh) * 0.12).toFixed(4)); });
  }

  /* ---------- Année ---------- */
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- En-tête ---------- */
  var hdr = $('[data-hdr]');
  var mbar = $('[data-mbar]');
  var lastY = window.scrollY, ticking = false;
  function onScroll() {
    var y = window.scrollY;
    if (hdr) {
      hdr.classList.toggle('is-solid', y > 40);
      if (!hdr.classList.contains('is-menu')) hdr.classList.toggle('is-hidden', y > lastY && y > 400);
    }
    if (mbar) {
      var nearEnd = (window.innerHeight + y) > (d.documentElement.scrollHeight - 260);
      mbar.classList.toggle('is-on', y > window.innerHeight * 0.6 && !nearEnd);
    }
    lastY = y;
    parallax();
    hscroll();
    wordsProgress();
    scrollFx();
    ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

  /* ---------- Menu mobile ---------- */
  var burger = $('.burger'), menu = $('#menu');
  if (menu) menu.inert = true;
  function setMenu(open) {
    if (!menu) return;
    menu.classList.toggle('is-open', open);
    menu.inert = !open;
    menu.setAttribute('aria-hidden', String(!open));
    hdr.classList.toggle('is-menu', open);
    hdr.classList.remove('is-hidden');
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    lockScroll(open);
  }
  if (burger) burger.addEventListener('click', function () { setMenu(!menu.classList.contains('is-open')); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu && menu.classList.contains('is-open')) setMenu(false); });
  if (menu) {
    var here = location.pathname.split('/').pop() || 'index.html';
    $$('.menu__nav a', menu).forEach(function (a) { if (a.getAttribute('href') === here) a.setAttribute('aria-current', 'page'); });
  }

  /* ---------- Découpage des titres en mots ---------- */
  $$('[data-split]').forEach(function (el) {
    var i = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = d.createDocumentFragment();
          n.textContent.split(/([ \t\n\r]+)/).forEach(function (part) {
            if (!part) return;
            if (/^[ \t\n\r]+$/.test(part)) { frag.appendChild(d.createTextNode(' ')); return; }
            var w = d.createElement('span'); w.className = 'split-w';
            var inner = d.createElement('span'); inner.textContent = part; inner.style.setProperty('--w', i++);
            w.appendChild(inner); frag.appendChild(w);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    })(el);
    el.setAttribute('data-reveal-split', '');
  });

  /* ---------- Mots qui s'allument au défilement ---------- */
  var wordBlocks = $$('[data-words]').map(function (el) {
    var words = [];
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = d.createDocumentFragment();
          n.textContent.split(/([ \t\n\r]+)/).forEach(function (part) {
            if (!part) return;
            if (/^[ \t\n\r]+$/.test(part)) { frag.appendChild(d.createTextNode(part)); return; }
            var s = d.createElement('span'); s.className = 'wd'; s.textContent = part; words.push(s); frag.appendChild(s);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1) walk(n);
      });
    })(el);
    el.classList.add('words');
    return { el: el, words: words };
  });
  function wordsProgress() {
    if (reduce) return;
    var vh = window.innerHeight;
    wordBlocks.forEach(function (b) {
      var r = b.el.getBoundingClientRect();
      var p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.35)));
      var n = p * (b.words.length + 6);
      b.words.forEach(function (w, i) {
        var k = Math.min(1, Math.max(0, (n - i) / 6));
        w.style.setProperty('--o', (0.16 + 0.84 * k).toFixed(3));
      });
    });
  }

  /* ---------- Révélations ---------- */
  // Les éléments masqués par clip-path ne sont pas « visibles » pour l'observateur :
  // on observe alors leur parent, qui déclenche la révélation.
  var proxies = new Map();
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      (proxies.get(en.target) || [en.target]).forEach(function (t) { t.classList.add('is-in'); });
      io.unobserve(en.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });
  function observe(el) {
    var mode = el.getAttribute('data-reveal');
    if (mode === 'img' || mode === 'side') {
      var p = el.parentElement;
      if (!proxies.has(p)) { proxies.set(p, []); io.observe(p); }
      proxies.get(p).push(el);
    } else io.observe(el);
  }
  $$('[data-reveal], [data-reveal-split]').forEach(function (el) {
    if (reduce) { el.classList.add('is-in'); return; }
    // Délais en cascade pour les groupes
    if (el.parentElement && el.parentElement.hasAttribute('data-stagger')) {
      var sib = $$(':scope > [data-reveal]', el.parentElement);
      el.style.setProperty('--d', (sib.indexOf(el) * 0.12) + 's');
    }
    observe(el);
  });

  /* ---------- Compteurs ---------- */
  var cio = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      cio.unobserve(en.target);
      var el = en.target, to = parseFloat(el.getAttribute('data-count')), t0 = null, dur = 2000;
      if (reduce) { el.textContent = to; return; }
      (function tick(t) {
        if (!t0) t0 = t;
        var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4);
        el.textContent = Math.round(to * e);
        if (p < 1) requestAnimationFrame(tick);
      })(performance.now());
    });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach(function (el) { el.textContent = '0'; cio.observe(el); });

  /* ---------- Parallaxe ---------- */
  var plx = reduce ? [] : $$('[data-parallax]');
  function parallax() {
    var vh = window.innerHeight;
    for (var i = 0; i < plx.length; i++) {
      var el = plx[i], r = el.parentElement.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) continue;
      var k = parseFloat(el.getAttribute('data-parallax')) || 0.15;
      var off = (r.top + r.height / 2 - vh / 2) * -k;
      el.style.transform = 'translate3d(0,' + off.toFixed(1) + 'px,0)';
    }
  }

  /* ---------- Slider du héros ---------- */
  function initHeroSlider() {
    var slides = $$('.hero__slide');
    if (slides.length < 2) return;
    var cur = 0, timer, bar = $('.hero__bar i'), count = $('.hero__count b'), dots = $$('.hero__dots button');
    function show(n) {
      slides.forEach(function (x) { x.classList.remove('is-prev', 'is-first'); });
      slides[cur].classList.remove('is-active');
      slides[cur].classList.add('is-prev');
      cur = (n + slides.length) % slides.length;
      var s = slides[cur], img = s.querySelector('img');
      if (img && img.loading === 'lazy') img.loading = 'eager';
      // relance l'animation Ken Burns
      if (img) { img.style.animation = 'none'; void img.offsetWidth; img.style.animation = ''; }
      s.classList.add('is-active');
      if (count) count.textContent = String(cur + 1).padStart(2, '0');
      dots.forEach(function (b, i) { b.setAttribute('aria-current', String(i === cur)); });
      if (bar) { bar.classList.remove('is-run'); void bar.offsetWidth; bar.classList.add('is-run'); }
      clearTimeout(timer);
      if (!reduce) timer = setTimeout(function () { show(cur + 1); }, 7000);
    }
    dots.forEach(function (b, i) { b.addEventListener('click', function () { show(i); }); });
    // précharge les suivantes
    setTimeout(function () { slides.forEach(function (s) { var im = s.querySelector('img'); if (im) im.loading = 'eager'; }); }, 1500);
    if (bar) bar.classList.add('is-run');
    if (!reduce) timer = setTimeout(function () { show(1); }, 7000);
    d.addEventListener('visibilitychange', function () { if (d.hidden) clearTimeout(timer); else timer = setTimeout(function () { show(cur + 1); }, 4000); });
  }

  /* ---------- Réservation rapide (héros) ---------- */
  var qb = $('[data-qbook]');
  if (qb) {
    var today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    var iso = today.toISOString().slice(0, 10);
    var qa = $('[name="arrivee"]', qb), qd = $('[name="depart"]', qb);
    qa.min = iso; qd.min = iso;
    qa.addEventListener('change', function () {
      if (!qa.value) return;
      var n = new Date(qa.value + 'T12:00:00'); n.setDate(n.getDate() + 1);
      var nIso = n.toISOString().slice(0, 10);
      qd.min = nIso;
      if (!qd.value || qd.value <= qa.value) qd.value = nIso;
    });
  }

  /* ---------- Galerie horizontale épinglée ---------- */
  var hs = $('.hscroll'), hsTrack = hs && $('.hscroll__track', hs), hsBar = hs && $('.hscroll__progress i', hs);
  var hsDist = 0, hsImgs = hs && !reduce ? $$('.ph img', hs) : [];
  function hsMeasure() {
    if (!hs) return;
    var desktop = window.innerWidth >= 900 && !reduce;
    hs.classList.toggle('is-pinned', desktop);
    if (!desktop) { hsTrack.style.transform = ''; hs.style.removeProperty('--h'); return; }
    hsDist = Math.max(0, hsTrack.scrollWidth - window.innerWidth);
    hs.style.setProperty('--h', (window.innerHeight + hsDist) + 'px');
    hscroll();
  }
  function hscroll() {
    if (!hs || !hs.classList.contains('is-pinned')) {
      if (hs && hsBar) { var m = hsTrack.scrollWidth - hsTrack.clientWidth; hsBar.style.transform = 'scaleX(' + (m > 0 ? hsTrack.scrollLeft / m : 0) + ')'; }
      return;
    }
    var r = hs.getBoundingClientRect();
    var p = Math.min(1, Math.max(0, -r.top / (hs.offsetHeight - window.innerHeight)));
    hsTrack.style.transform = 'translate3d(' + (-hsDist * p).toFixed(1) + 'px,0,0)';
    for (var q = 0; q < hsImgs.length; q++) {
      var ir = hsImgs[q].parentElement.getBoundingClientRect();
      var c = ((ir.left + ir.width / 2) - window.innerWidth / 2) / window.innerWidth;
      hsImgs[q].style.translate = (c * -12).toFixed(2) + '% 0';
    }
    if (hsBar) hsBar.style.transform = 'scaleX(' + p + ')';
  }
  if (hs) {
    hsTrack.addEventListener('scroll', hscroll, { passive: true });
    window.addEventListener('load', hsMeasure);
    hsMeasure();
  }

  /* ---------- Liste destinations : image qui suit la souris ---------- */
  var df = $('.dest__float');
  if (df && finePointer && !reduce) {
    var imgs = $$('img', df), tx = 0, ty = 0, cx = 0, cy = 0, raf = null;
    var loop = function () {
      cx += (tx - cx) * 0.14; cy += (ty - cy) * 0.14;
      df.style.left = cx + 'px'; df.style.top = cy + 'px';
      raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.5 ? requestAnimationFrame(loop) : null;
    };
    $$('.dest__row').forEach(function (row, i) {
      row.addEventListener('mouseenter', function (e) {
        if (!df.classList.contains('on')) { cx = tx = e.clientX; cy = ty = e.clientY; }
        df.classList.add('on');
        imgs.forEach(function (im, j) { im.classList.toggle('on', j === i); });
      });
      row.addEventListener('mousemove', function (e) { tx = e.clientX; ty = e.clientY; if (!raf) raf = requestAnimationFrame(loop); });
      row.addEventListener('mouseleave', function () { df.classList.remove('on'); });
    });
  }

  /* ---------- Onglets de galerie ---------- */
  $$('[data-tabs]').forEach(function (wrap) {
    var tabs = $$('[role="tab"]', wrap), target = $(wrap.getAttribute('data-tabs'));
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        tabs.forEach(function (x) { x.setAttribute('aria-selected', String(x === t)); });
        var f = t.getAttribute('data-filter');
        $$('.gallery__item', target).forEach(function (it) {
          var show = f === 'all' || it.getAttribute('data-cat') === f;
          it.classList.toggle('is-hidden', !show);
          if (show && !reduce) { it.animate([{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.22,1,.36,1)' }); }
        });
      });
    });
  });

  /* ---------- Textes longs : « Lire la suite » sur téléphone ---------- */
  $$('.prose').forEach(function (pr) {
    if ($$(':scope > p', pr).length < 2) return;
    pr.classList.add('is-clamped');
    var b = d.createElement('button');
    b.type = 'button'; b.className = 'link more-btn'; b.textContent = 'Lire la suite';
    b.addEventListener('click', function () { pr.classList.remove('is-clamped'); b.hidden = true; });
    pr.appendChild(b);
  });

  /* ---------- Galeries : limitées à 9 photos sur téléphone ---------- */
  $$('.gallery').forEach(function (g) {
    var items = $$('.gallery__item', g);
    if (items.length <= 9) return;
    g.classList.add('is-capped');
    function cap() {
      var vis = items.filter(function (x) { return !x.classList.contains('is-hidden'); });
      items.forEach(function (x) { x.classList.remove('is-extra'); });
      vis.slice(9).forEach(function (x) { x.classList.add('is-extra'); });
      btn.hidden = vis.length <= 9;
      btn.querySelector('span').textContent = 'Voir les ' + vis.length + ' photos';
    }
    var btn = d.createElement('button');
    btn.type = 'button'; btn.className = 'btn gallery-more';
    btn.innerHTML = '<span></span><svg class="ico"><use href="#i-expand"/></svg>';
    btn.addEventListener('click', function () {
      var first = items.filter(function (x) { return !x.classList.contains('is-hidden'); })[0];
      if (first) first.click();
    });
    g.parentNode.insertBefore(btn, g.nextSibling);
    $$('[role="tab"]').forEach(function (t) { t.addEventListener('click', function () { setTimeout(cap, 0); }); });
    cap();
  });

  /* ---------- Vignettes d'événements ---------- */
  $$('[data-swap]').forEach(function (block) {
    var main = $('.main img', block);
    $$('.ev-block__thumbs button', block).forEach(function (b, i, all) {
      b.addEventListener('click', function () {
        all.forEach(function (x) { x.setAttribute('aria-current', String(x === b)); });
        var src = $('img', b).getAttribute('src');
        if (reduce) { main.src = src; return; }
        main.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' }).onfinish = function () {
          main.src = src;
          main.animate([{ opacity: 0, transform: 'scale(1.04)' }, { opacity: 1, transform: 'none' }], { duration: 800, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' });
        };
      });
    });
  });

  /* ---------- Visionneuse ---------- */
  var lb, lbImg, lbCount, lbCap, lbList = [], lbIdx = 0, lbLast;
  function buildLb() {
    lb = d.createElement('div');
    lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Galerie photo'); lb.inert = true;
    lb.innerHTML = '<div class="lb__top"><span class="lb__count"></span><button class="lb__close" type="button" aria-label="Fermer"><svg class="ico"><use href="#i-close"/></svg></button></div>' +
      '<div class="lb__stage"><img alt=""></div>' +
      '<div class="lb__bottom"><span class="lb__cap"></span><div class="lb__navs"><button class="lb__nav" data-dir="-1" type="button" aria-label="Photo précédente"><svg class="ico"><use href="#i-arrow-l"/></svg></button><button class="lb__nav" data-dir="1" type="button" aria-label="Photo suivante"><svg class="ico"><use href="#i-arrow"/></svg></button></div></div>';
    body.appendChild(lb);
    lbImg = $('.lb__stage img', lb); lbCount = $('.lb__count', lb); lbCap = $('.lb__cap', lb);
    $('.lb__close', lb).addEventListener('click', closeLb);
    $$('.lb__nav', lb).forEach(function (b) { b.addEventListener('click', function () { stepLb(+b.getAttribute('data-dir')); }); });
    $('.lb__stage', lb).addEventListener('click', function (e) { if (e.target === e.currentTarget) closeLb(); });
    var sx = null;
    lb.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) stepLb(dx < 0 ? 1 : -1); sx = null; });
    d.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeLb();
      if (e.key === 'ArrowRight') stepLb(1);
      if (e.key === 'ArrowLeft') stepLb(-1);
    });
  }
  function renderLb() {
    var it = lbList[lbIdx];
    lbImg.classList.remove('on');
    var pre = new Image();
    pre.onload = pre.onerror = function () { lbImg.src = it.src; lbImg.alt = it.alt; requestAnimationFrame(function () { lbImg.classList.add('on'); }); };
    pre.src = it.src;
    lbCount.textContent = String(lbIdx + 1).padStart(2, '0') + ' / ' + String(lbList.length).padStart(2, '0');
    lbCap.textContent = it.alt || '';
  }
  function stepLb(n) { lbIdx = (lbIdx + n + lbList.length) % lbList.length; renderLb(); }
  function openLb(group, el) {
    if (!lb) buildLb();
    var items = $$('[data-lb="' + group + '"]').filter(function (x) { return !x.classList.contains('is-hidden'); });
    lbList = items.map(function (x) { var im = $('img', x) || x; return { src: x.getAttribute('data-src') || im.currentSrc || im.src, alt: im.alt }; });
    lbIdx = Math.max(0, items.indexOf(el));
    lbLast = d.activeElement;
    lb.inert = false; lb.classList.add('is-open'); lockScroll(true);
    renderLb();
    $('.lb__close', lb).focus();
  }
  function closeLb() { lb.classList.remove('is-open'); lb.inert = true; lockScroll(false); if (lbLast) lbLast.focus(); }
  $$('[data-lb]').forEach(function (el) {
    if (!el.hasAttribute('tabindex') && el.tagName !== 'BUTTON' && el.tagName !== 'A') { el.setAttribute('tabindex', '0'); el.setAttribute('role', 'button'); }
    el.addEventListener('click', function (e) { e.preventDefault(); openLb(el.getAttribute('data-lb'), el); });
    el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLb(el.getAttribute('data-lb'), el); } });
  });

  /* ---------- Boutons magnétiques ---------- */
  if (finePointer && !reduce) {
    $$('[data-magnet]').forEach(function (el) {
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.25) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.35) + 'px)';
      });
      el.addEventListener('mouseleave', function () { el.style.transform = ''; });
    });
  }

  window.addEventListener('resize', function () { hsMeasure(); onScroll(); });
  onScroll();
})();
