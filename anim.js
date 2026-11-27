/* Hazel concept animation layer: GSAP + ScrollTrigger + Lenis. Transform and opacity only (one clip-path wipe in the pinned story). */
(function () {
  var root = document.documentElement;
  if (!window.gsap || !window.ScrollTrigger || !root.classList.contains('anim')) return;
  gsap.registerPlugin(ScrollTrigger);
  /* optional sections: skip tweens whose target selector is absent */
  ['to', 'from', 'fromTo'].forEach(function (m) { var o = gsap[m]; gsap[m] = function (t) { if (typeof t === 'string' && !document.querySelector(t)) return { kill: function () {} }; return o.apply(gsap, arguments); }; });
  ScrollTrigger.config({ ignoreMobileResize: true });
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var fine = matchMedia('(hover:hover) and (pointer:fine)').matches;

  /* one shared rAF loop for Lenis and GSAP (touch keeps native scrolling) */
  var lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href'), el = id.length > 1 && $(id); if (!el) return;
        e.preventDefault(); lenis.scrollTo(el, { offset: 0, duration: 1.6 });
      });
    });
  }
  root.style.scrollBehavior = 'auto';

  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: function (s) { gsap.set('.progress i', { scaleX: s.progress }); } });

  /* split headlines into masked words (keeps <em>) */
  function split(el) {
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var f = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { f.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'); w.className = 'w'; var i = document.createElement('span'); i.textContent = p; w.appendChild(i); f.appendChild(w);
          });
          n.parentNode.replaceChild(f, n);
        } else if (n.nodeType === 1) walk(n);
      });
    })(el);
    el.setAttribute('aria-label', el.textContent);
    return $$('.w>span', el);
  }

  /* hero entrance */
  var h1w = split($('.hero h1'));
  gsap.set(h1w, { yPercent: 115 });
  gsap.set(['.hero .eyebrow', '.hero-sub', '.hero-cta'], { opacity: 0, y: 24 });
  gsap.set('.hero-float', { opacity: 0, y: 40, scale: .9 });
  gsap.set('.badge', { opacity: 0, scale: .6 });
  gsap.timeline({ defaults: { ease: 'power3.out' }, delay: .15 })
    .to('.hero-bg img', { scale: 1, duration: 2.2, ease: 'power2.out' }, 0)
    .to('.hero .eyebrow', { opacity: 1, y: 0, duration: .8 }, .2)
    .to(h1w, { yPercent: 0, duration: 1.1, stagger: .09 }, .3)
    .to('.hero-sub', { opacity: 1, y: 0, duration: .9 }, .95)
    .to('.hero-cta', { opacity: 1, y: 0, duration: .9 }, 1.1)
    .to('.hero-float', { opacity: 1, y: 0, scale: 1, duration: 1.1, stagger: .15 }, 1.1)
    .to('.badge', { opacity: 1, scale: 1, duration: .9, ease: 'back.out(1.6)' }, 1.4);

  /* hero parallax on scroll */
  gsap.to('.hero-bg img', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero-in', { yPercent: -10, opacity: .2, ease: 'none', scrollTrigger: { trigger: '.hero', start: '30% top', end: 'bottom top', scrub: true } });
  gsap.to('.f1', { yPercent: -40, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.f2', { yPercent: -22, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  /* headline word reveals */
  $$('.split').forEach(function (h) {
    if (h.closest('.hero')) return;
    var w = split(h); gsap.set(w, { yPercent: 115 });
    ScrollTrigger.create({ trigger: h, start: 'top 88%', once: true, onEnter: function () { gsap.to(w, { yPercent: 0, duration: 1, stagger: .07, ease: 'power3.out' }); } });
  });

  /* generic rise-in */
  gsap.set('.rv', { opacity: 0, y: 40 });
  ScrollTrigger.batch('.rv', { start: 'top 90%', once: true, onEnter: function (b) { gsap.to(b, { opacity: 1, y: 0, duration: .9, stagger: .12, ease: 'power3.out', overwrite: true }); } });

  /* ---- A DAY AT HAZEL: one pinned, scrubbed timeline ---- */
  var imgs = $$('.di'), texts = $$('.dt'), times = $$('.day-time span'), bgs = $$('.day-bg i'), dots = $$('.day-dots li');
  var CLIP = function (t) { return 'inset(' + t + '% 0% 0% 0% round 260px 260px 22px 22px)'; };
  gsap.set(imgs.slice(1), { clipPath: CLIP(100) });
  gsap.set(texts.slice(1), { opacity: 0, y: 30 }); gsap.set(times.slice(1), { opacity: 0, y: 40 });
  var day = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
    trigger: '.day-pin', start: 'top top', end: function () { return '+=' + Math.round(innerHeight * 3.4); },
    pin: true, scrub: .6, anticipatePin: 1, invalidateOnRefresh: true,
    onUpdate: function (s) { var k = Math.min(3, Math.round(s.progress * 3)); dots.forEach(function (d, i) { d.classList.toggle('on', i <= k); }); }
  } });
  dots[0].classList.add('on');
  for (var i = 1; i < 4; i++) {
    (function (i) {
      var t = (i - 1) + .55;
      day.to(imgs[i], { clipPath: CLIP(0), duration: .45 }, t)
         .to(imgs[i - 1], { scale: 1.08, duration: .45 }, t)
         .to(bgs[i], { opacity: 1, duration: .45 }, t)
         .to(texts[i - 1], { opacity: 0, y: -26, duration: .25 }, t)
         .to(texts[i], { opacity: 1, y: 0, duration: .3 }, t + .2)
         .to(times[i - 1], { opacity: 0, y: -40, duration: .25 }, t)
         .to(times[i], { opacity: 1, y: 0, duration: .3 }, t + .15);
    })(i);
  }
  day.to({}, { duration: .4 });

  /* ---- layout-dependent: horizontal heritage pin on desktop only ---- */
  var mm = gsap.matchMedia();
  mm.add('(min-width: 901px)', function () {
    root.classList.add('anim-hz');
    var track = $('.hz-track');
    var amount = function () { return Math.max(0, track.scrollWidth - innerWidth); };
    gsap.to(track, { x: function () { return -amount(); }, ease: 'none', scrollTrigger: {
      trigger: '.hz-pin', start: 'top top', end: function () { return '+=' + amount(); }, pin: true, scrub: .5, anticipatePin: 1, invalidateOnRefresh: true
    } });
    return function () { root.classList.remove('anim-hz'); };
  });

  /* bar 2.0 parallax */
  gsap.to('.bar2-bg img', { yPercent: -12, ease: 'none', scrollTrigger: { trigger: '.bar2', start: 'top bottom', end: 'bottom top', scrub: true } });

  /* menu cards: rise on first view and on every tab change; 3D tilt on pointer devices */
  var grid = $('#mGrid');
  function rise(cards) { gsap.fromTo(cards, { opacity: 0, y: 46, rotationX: -8, transformPerspective: 900 }, { opacity: 1, y: 0, rotationX: 0, duration: .8, stagger: .07, ease: 'power3.out', overwrite: true, clearProps: 'transform' }); }
  gsap.set('.m-card', { opacity: 0 });
  ScrollTrigger.create({ trigger: grid, start: 'top 85%', once: true, onEnter: function () { rise($$('.m-card', grid)); } });
  document.addEventListener('menu:render', function () { if (grid.getBoundingClientRect().top < innerHeight) rise($$('.m-card', grid)); else gsap.set('.m-card', { opacity: 1 }); });
  if (fine) {
    grid.addEventListener('pointermove', function (e) {
      var c = e.target.closest('.m-card'); if (!c) return; var r = c.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
      gsap.to(c, { rotationY: px * 9, rotationX: -py * 9, transformPerspective: 900, duration: .4, ease: 'power2.out', overwrite: 'auto' });
    });
    grid.addEventListener('pointerout', function (e) { var c = e.target.closest('.m-card'); if (c && !c.contains(e.relatedTarget)) gsap.to(c, { rotationX: 0, rotationY: 0, duration: .6, ease: 'power3.out' }); });
    $$('.btn').forEach(function (b) {
      var qx = gsap.quickTo(b, 'x', { duration: .4, ease: 'power3.out' }), qy = gsap.quickTo(b, 'y', { duration: .4, ease: 'power3.out' });
      b.addEventListener('pointermove', function (e) { var r = b.getBoundingClientRect(); qx((e.clientX - r.left - r.width / 2) * .25); qy((e.clientY - r.top - r.height / 2) * .35); });
      b.addEventListener('pointerleave', function () { qx(0); qy(0); });
    });
  }

  /* gallery + visit */
  gsap.set('.masonry button', { opacity: 0, y: 50 });
  ScrollTrigger.batch('.masonry button', { start: 'top 94%', once: true, onEnter: function (b) { gsap.to(b, { opacity: 1, y: 0, duration: .8, stagger: .07, ease: 'power3.out', overwrite: true }); } });
  gsap.from('.e-card', { opacity: 0, y: 40, duration: .8, stagger: .12, ease: 'power3.out', scrollTrigger: { trigger: '.e-grid', start: 'top 88%', once: true } });
  gsap.from('.v1', { yPercent: 14, rotate: -9, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: '.visit-media', start: 'top 85%', once: true } });
  gsap.from('.v2', { yPercent: 22, rotate: 10, opacity: 0, duration: 1.1, delay: .15, ease: 'power3.out', scrollTrigger: { trigger: '.visit-media', start: 'top 85%', once: true } });

  /* ---- v2: counters, scroll-filled intro, pour parallax, review stars, gallery filter ---- */
  $$('.cnt').forEach(function (el) {
    var to = parseFloat(el.dataset.to), dec = +el.dataset.dec || 0, o = { v: 0 };
    el.textContent = dec ? (0).toFixed(dec) : '0';
    ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true, onEnter: function () {
      gsap.to(o, { v: to, duration: 1.8, ease: 'power2.out', onUpdate: function () { el.textContent = dec ? o.v.toFixed(dec) : Math.round(o.v).toLocaleString('en-US'); } });
    } });
  });

  $$('.fill').forEach(function (h) {
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var f = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(function (p) { if (!p) return; if (/^\s+$/.test(p)) { f.appendChild(document.createTextNode(' ')); return; } var s = document.createElement('span'); s.className = 'fw'; s.textContent = p; f.appendChild(s); });
          c.parentNode.replaceChild(f, c);
        } else if (c.nodeType === 1) walk(c);
      });
    })(h);
    gsap.to($$('.fw', h), { opacity: 1, stagger: .12, ease: 'none', scrollTrigger: { trigger: h, start: 'top 82%', end: 'bottom 48%', scrub: true } });
  });

  gsap.fromTo('.pour-frame', { yPercent: 7 }, { yPercent: -7, ease: 'none', scrollTrigger: { trigger: '.pour', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.fromTo('.pour-glow', { scale: .8, opacity: .4 }, { scale: 1.15, opacity: 1, ease: 'none', scrollTrigger: { trigger: '.pour', start: 'top bottom', end: 'bottom top', scrub: true } });

  gsap.from('.stars i', { scale: 0, rotate: -40, duration: .6, stagger: .09, ease: 'back.out(2)', scrollTrigger: { trigger: '.stars', start: 'top 90%', once: true } });
  gsap.from('.rev-num', { yPercent: 30, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.rev-num', start: 'top 92%', once: true } });
  gsap.from('.know-grid svg', { scale: .4, opacity: 0, duration: .7, stagger: .12, ease: 'back.out(1.8)', scrollTrigger: { trigger: '.know-grid', start: 'top 88%', once: true } });

  document.addEventListener('gallery:filter', function () {
    var vis = $$('.masonry button').filter(function (b) { return !b.hidden; });
    gsap.fromTo(vis, { opacity: 0, y: 36 }, { opacity: 1, y: 0, duration: .7, stagger: .05, ease: 'power3.out', overwrite: true });
    ScrollTrigger.refresh();
  });

  /* ---- v3: cinematic photo-reel hero (crossfade + slow push-in, like a video) ---- */
  (function () {
    var hr = $$('.hero-bg .hr'), tk = $$('.hero-ticks i'), cap = $('.hero-cap'), D = 4.8, cur = 0;
    if (hr.length < 2) return;
    tk.forEach(function (t) { t.innerHTML = '<b></b>'; });
    var bars = tk.map(function (t) { return t.firstChild; });
    function kb(el, i) { gsap.fromTo(el, { scale: 1.14, x: i % 2 ? 26 : -26 }, { scale: 1, x: 0, duration: D + 1.6, ease: 'none', overwrite: 'auto' }); }
    function fill(i) { gsap.fromTo(bars[i], { scaleX: 0 }, { scaleX: 1, duration: D, ease: 'none', overwrite: true }); }
    kb(hr[0], 0); fill(0);
    function step() {
      var prev = hr[cur]; cur = (cur + 1) % hr.length; var el = hr[cur];
      if (cur === 0) bars.forEach(function (b) { gsap.set(b, { scaleX: 0 }); });
      gsap.set(el, { zIndex: 2 }); gsap.set(prev, { zIndex: 1 });
      gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 1.2, ease: 'power1.inOut', onComplete: function () { gsap.set(prev, { opacity: 0 }); } });
      kb(el, cur); fill(cur);
      gsap.to(cap, { y: -18 * cur, duration: .7, ease: 'power3.inOut' }, 0);
      gsap.to(cap.children, { opacity: function (k) { return k === cur ? 1 : .0; }, duration: .5 });
    }
    var heroOn = true;   /* plain timer: cannot get stuck paused on iOS / in-app browsers */
    (function loop() { setTimeout(function () { if (heroOn && !document.hidden) step(); loop(); }, D * 1000); })();
    gsap.set(cap.children, { opacity: function (k) { return k === 0 ? 1 : 0; } });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { heroOn = e[0].isIntersecting; }, { threshold: 0 }).observe($('.hero'));
    if (fine) {      /* pointer parallax with a little 3D tilt */
      var hero = $('.hero'), bg = $('.hero-bg');
      var bx = gsap.quickTo(bg, 'x', { duration: .9, ease: 'power3.out' }), by = gsap.quickTo(bg, 'y', { duration: .9, ease: 'power3.out' });
      var fl = $$('.hero-float').map(function (f, k) { return { x: gsap.quickTo(f, 'x', { duration: .8, ease: 'power3.out' }), y: gsap.quickTo(f, 'y', { duration: .8, ease: 'power3.out' }), r: gsap.quickTo(f, 'rotationY', { duration: .8, ease: 'power3.out' }), k: k + 1 }; });
      gsap.set('.hero-float', { transformPerspective: 800 });
      hero.addEventListener('pointermove', function (e) {
        var px = e.clientX / innerWidth - .5, py = e.clientY / innerHeight - .5;
        bx(-px * 22); by(-py * 14);
        fl.forEach(function (f) { f.x(px * 34 * f.k); f.y(py * 22 * f.k); f.r(px * 16); });
      });
    }
  })();

  /* ---- v3: 3D fly-through (cards travel along Z; transform + opacity only) ---- */
  (function () {
    var tz = $$('.tz'); if (!tz.length) return;
    var N = tz.length, GAP = 480, cap = $('.tn-cap'), ttl = $('.tn-title'), stage = $('.tn-stage'), pin = $('.tn-pin');
    var cfg = tz.map(function (el) { return { el: el, x: +el.dataset.x, y: +el.dataset.y }; });
    gsap.set(ttl, { xPercent: -50, yPercent: -50 });
    /* depth cues: thin frames that fly past, and a progress line */
    var rings = [], R = 6;
    for (var r = 0; r < R; r++) { var d = document.createElement('i'); d.className = 'tn-ring'; d.setAttribute('aria-hidden', 'true'); stage.insertBefore(d, stage.firstChild); rings.push(d); }
    var bar = document.createElement('div'); bar.className = 'tn-bar'; bar.setAttribute('aria-hidden', 'true'); bar.innerHTML = '<b></b>'; pin.appendChild(bar);
    var barb = bar.firstChild, num = document.createElement('div'); num.className = 'tn-num'; num.setAttribute('aria-hidden', 'true'); pin.appendChild(num);
    function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function place(p) {
      var W = innerWidth, H = innerHeight, mob = W < 700, sx = W * (mob ? .5 : .66), sy = H * (mob ? .4 : .46), z0 = p * ((N - 1) * GAP + 550), best = 0, bd = 1e9;
      cfg.forEach(function (c, i) {
        var z = -(i * GAP + 800) + z0;
        var o = clamp((z + 2300) / 700) * clamp(1 - (z - 40) / 360) * clamp((p - .015) / .08);
        var side = c.x < 0 ? -1 : 1;
        c.el.style.opacity = o.toFixed(3);
        c.el.style.visibility = o < .01 ? 'hidden' : 'visible';
        c.el.style.transform = 'translate3d(' + (c.x * sx).toFixed(1) + 'px,' + (c.y * sy).toFixed(1) + 'px,' + z.toFixed(0) + 'px) rotateY(' + (-side * (mob ? 10 : 16)) + 'deg) translate(-50%,-50%)';
        var dd = Math.abs(z + 420); if (dd < bd) { bd = dd; best = i; }
      });
      rings.forEach(function (el, k) {
        var z = ((k * 560 + z0 * 1.15) % (R * 560)) - 2800;
        var o = clamp((z + 2800) / 700) * clamp(1 - (z - 100) / 300) * .55;
        el.style.opacity = o.toFixed(3);
        el.style.transform = 'translate3d(-50%,-50%,' + z.toFixed(0) + 'px)';
      });
      Array.prototype.forEach.call(cap.children, function (s) { s.style.transform = 'translateY(' + (-30 * best) + 'px)'; });
      barb.style.transform = 'scaleX(' + p.toFixed(3) + ')';
      num.textContent = ('0' + (best + 1)).slice(-2) + ' / ' + ('0' + N).slice(-2);
      var k2 = clamp(p / .1); gsap.set(ttl, { opacity: 1 - k2, scale: 1 + k2 * .35 });
    }
    place(0);
    ScrollTrigger.create({ trigger: '.tn-pin', start: 'top top', end: function () { return '+=' + Math.round(innerHeight * 3.2); }, pin: true, scrub: true, anticipatePin: 1, invalidateOnRefresh: true,
      onUpdate: function (s) { place(s.progress); }, onRefresh: function (s) { place(s.progress); } });
  })();

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
