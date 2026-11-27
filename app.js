/* Cafe kit: content + interaction. All shop-specific data comes from window.SITE (generated from config.yaml). */
(function () {
  var S = window.SITE || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var SZ = S.sizes || {};
  function img(slug, alt, lazy) {
    var s = SZ[slug] || [1000, 1000];
    return '<img src="img/' + slug + '.webp" alt="' + alt + '" width="' + s[0] + '" height="' + s[1] + '"' + (lazy === false ? '' : ' loading="lazy"') + ' decoding="async">';
  }

  /* ---- menu ---- */
  var grid = $('#mGrid');
  if (grid && S.menu) {
    var renderMenu = function (key) {
      var items = S.menu[key] || [];
      grid.innerHTML = items.map(function (m, i) {
        return '<article class="m-card"><span class="tag">' + m.tag + '</span>' + img(m.photo, m.alt, i === 0 ? false : true) + '<div><h3>' + m.name + '</h3><p>' + m.desc + '</p></div></article>';
      }).join('');
      document.dispatchEvent(new CustomEvent('menu:render'));
    };
    renderMenu((S.menuKeys || [])[0]);
    $$('.tab').forEach(function (t) {
      t.addEventListener('click', function () {
        $$('.tab').forEach(function (x) { x.classList.remove('on'); x.setAttribute('aria-selected', 'false'); });
        t.classList.add('on'); t.setAttribute('aria-selected', 'true'); renderMenu(t.dataset.tab);
      });
    });
  }

  /* ---- gallery + lightbox ---- */
  var mas = $('#masonry'), lb = $('#lb'), lbImg = $('#lbImg');
  if (mas) {
    mas.innerHTML = (S.gallery || []).map(function (g) {
      var s = SZ[g.photo] || [1000, 1000];
      return '<button type="button" data-cat="' + g.cat + '" data-src="img/' + g.photo + '.webp" data-alt="' + g.alt + '" aria-label="Open photo: ' + g.alt + '"><img src="img/' + g.photo + '.webp" alt="' + g.alt + '" width="' + s[0] + '" height="' + s[1] + '" loading="lazy" decoding="async"></button>';
    }).join('');
    $$('.gf').forEach(function (f) {
      f.addEventListener('click', function () {
        $$('.gf').forEach(function (x) { x.classList.remove('on'); }); f.classList.add('on');
        var c = f.dataset.cat;
        $$('#masonry button').forEach(function (b) { b.hidden = !(c === 'all' || b.dataset.cat === c); });
        document.dispatchEvent(new CustomEvent('gallery:filter'));
      });
    });
    mas.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      lbImg.src = b.dataset.src; lbImg.alt = b.dataset.alt;
      if (lb.showModal) lb.showModal(); else lb.setAttribute('open', '');
    });
    lb.addEventListener('click', function (e) { if (e.target !== lbImg) lb.close(); });
    $('.lb-x').addEventListener('click', function () { lb.close(); });
  }

  /* ---- instagram strip ---- */
  function strip(id, list) {
    var el = $('#' + id); if (!el) return;
    var html = (list || []).map(function (n) { var s = SZ[n] || [1000, 1000]; return '<img src="img/' + n + '.webp" alt="" width="' + s[0] + '" height="' + s[1] + '" loading="lazy" decoding="async">'; }).join('');
    el.innerHTML = html + html;
  }
  strip('igA', (S.strips || {}).a); strip('igB', (S.strips || {}).b);

  /* ---- header + mobile nav ---- */
  var hdr = $('#hdr'), burger = $('#burger'), nav = $('#nav');
  function solid() { hdr.classList.toggle('solid', window.scrollY > 60); }
  window.addEventListener('scroll', solid, { passive: true }); solid();
  burger.addEventListener('click', function () { var open = nav.classList.toggle('open'); burger.setAttribute('aria-expanded', open); });
  $$('.nav a').forEach(function (a) { a.addEventListener('click', function () { nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }); });

  /* ---- live "open now": S.hours = 7 entries (Sun..Sat) of [openMin, closeMin] or null ---- */
  (function () {
    var H = S.hours || [], tz = S.timezone || 'UTC';
    function fmt(m) { var h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? 'pm' : 'am'; h = h % 12 || 12; return h + ':' + (mm < 10 ? '0' : '') + mm + ' ' + ap; }
    function now() {
      var p = new Intl.DateTimeFormat('en-GB', { timeZone: tz, weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date());
      var o = {}; p.forEach(function (x) { o[x.type] = x.value; });
      return { d: { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[o.weekday], m: ((+o.hour) % 24) * 60 + (+o.minute) };
    }
    function nextOpen(d) { for (var i = 1; i <= 7; i++) { var h = H[(d + i) % 7]; if (h) return (i === 1 ? 'tomorrow ' : 'on ' + ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][(d + i) % 7] + ' ') + fmt(h[0]); } return ''; }
    function paint() {
      if (!H.length) return;
      var t = now(), h = H[t.d], open = h && t.m >= h[0] && t.m < h[1], msg;
      if (open) msg = 'Open now · until ' + fmt(h[1]);
      else if (h && t.m < h[0]) msg = 'Closed · opens ' + fmt(h[0]);
      else msg = 'Closed · opens ' + nextOpen(t.d);
      $$('#openNow,#openNow2').forEach(function (el) { el.dataset.s = open ? 'open' : 'closed'; el.lastElementChild.textContent = msg; });
      $$('#hours li').forEach(function (li) { li.classList.toggle('today', +li.dataset.d === t.d); });
    }
    paint(); setInterval(paint, 60000);
  })();

  /* ---- reels (optional): loads only near the screen, pauses off screen, sound is opt-in ---- */
  var REELS = S.reels || [];
  var vid = $('#pourVid'), frame = $('.pour-frame'), snd = $('#soundBtn'), pbtn = $('#pourPlay'), chipsEl = $('#reelChips');
  if (vid && REELS.length) {
    var chips = function (i) { chipsEl.innerHTML = (REELS[i].chips || []).map(function (c) { return '<li>' + c + '</li>'; }).join(''); };
    chips(0);
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, wanted = !reduce, ready = false, cur = 0;
    var load = function () { if (!ready) { vid.src = REELS[cur].src; ready = true; } };
    var play = function () { load(); var p = vid.play(); if (p && p.catch) p.catch(function () {}); };
    vid.addEventListener('playing', function () { frame.classList.add('playing'); });
    vid.addEventListener('pause', function () { if (!vid.ended) frame.classList.remove('playing'); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { load(); if (wanted) play(); } else vid.pause(); });
      }, { rootMargin: '200px', threshold: .35 }).observe(frame);
    }
    pbtn.addEventListener('click', function () { wanted = true; play(); });
    vid.addEventListener('click', function () { if (vid.paused) { wanted = true; play(); } else { wanted = false; vid.pause(); } });
    snd.addEventListener('click', function () {
      var on = snd.getAttribute('aria-pressed') !== 'true';
      snd.setAttribute('aria-pressed', on); vid.muted = !on; snd.lastElementChild.textContent = on ? 'Sound on' : 'Sound off';
      if (on) { wanted = true; play(); }
    });
    $$('.rt').forEach(function (t) {
      t.addEventListener('click', function () {
        var i = +t.dataset.i; if (i === cur && ready) return;
        $$('.rt').forEach(function (x) { x.classList.remove('on'); x.setAttribute('aria-selected', 'false'); });
        t.classList.add('on'); t.setAttribute('aria-selected', 'true');
        cur = i; vid.pause(); frame.classList.remove('playing'); vid.poster = REELS[i].poster; vid.setAttribute('aria-label', REELS[i].label);
        vid.src = REELS[i].src; ready = true; chips(i); wanted = true; play();
      });
    });
  }

  /* ---- mobile quick-action dock appears after the hero ---- */
  var dock = $('.dock');
  if (dock) window.addEventListener('scroll', function () { dock.classList.toggle('show', window.scrollY > innerHeight * .8); }, { passive: true });
})();
