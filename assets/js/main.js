/* Usman Aziz — portfolio interactions ("Figma in. Code out." design) */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(pointer: fine)').matches;
  var clamp = function (lo, hi, v) { return Math.max(lo, Math.min(hi, v)); };

  /* ---------- theme ---------- */
  var themeBtn = $('#theme-toggle');
  function syncThemeBtn() {
    var dark = root.getAttribute('data-theme') === 'dark';
    if (themeBtn) themeBtn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0B0D12' : '#F5F6F8');
  }
  syncThemeBtn();
  if (themeBtn) themeBtn.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
    syncThemeBtn();
  });

  /* ---------- mobile menu ---------- */
  var menuBtn = $('#menu-btn'), menu = $('#mobile-menu');
  function setMenu(open) {
    if (!menu) return;
    menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  if (menuBtn) {
    menuBtn.addEventListener('click', function () { setMenu(menu.hidden); });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 860) setMenu(false); });
  }

  /* ---------- hero split (design ↔ code) ---------- */
  var hero = $('#split-hero'), portrait = $('#split-portrait');
  var left = $('#split-left'), right = $('#split-right');
  var layers = portrait ? $$('.designer-layer', portrait) : [];
  var line = portrait ? $('.split-line', portrait) : null;
  function setSplit(split) {
    split = clamp(8, 92, Math.round(split));
    var inset = 100 - split;
    layers.forEach(function (el) { el.style.clipPath = 'inset(0 ' + inset + '% 0 0)'; });
    if (line) line.style.left = split + '%';
    var shift = Math.round((split - 50) * 0.3);
    if (left) { left.style.opacity = (0.35 + 0.65 * Math.min(1, split / 50)).toFixed(2); left.style.transform = 'translateX(' + shift + 'px)'; }
    if (right) { right.style.opacity = (0.35 + 0.65 * Math.min(1, (100 - split) / 50)).toFixed(2); right.style.transform = 'translateX(' + shift + 'px)'; }
  }
  var userMoved = false;
  function fromPointer(e) {
    var r = portrait.getBoundingClientRect();
    var x = clamp(0, 1, (e.clientX - r.left) / r.width);
    return (1 - x) * 100; // same mapping as the design: cursor left = more designer
  }
  if (hero && portrait) {
    hero.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'mouse' || e.buttons) { userMoved = true; setSplit(fromPointer(e)); }
    });
    hero.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') setSplit(50); });
    portrait.addEventListener('pointerdown', function (e) { userMoved = true; setSplit(fromPointer(e)); });
    portrait.addEventListener('touchmove', function (e) {
      var t = e.touches[0]; if (!t) return;
      userMoved = true; setSplit(fromPointer(t));
    }, { passive: true });
  }
  function sweep() {
    if (reduce || !portrait) return;
    [[700, 82], [1500, 18], [2300, 50]].forEach(function (s) {
      setTimeout(function () { if (!userMoved) setSplit(s[1]); }, s[0]);
    });
  }

  /* ---------- loader ---------- */
  var loader = $('#loader'), pct = $('#load-pct');
  function afterLoad() {
    if (loader) loader.classList.add('done');
    $$('.wm .ch').forEach(function (c) { c.classList.add('in'); });
    sweep();
  }
  if (loader && !reduce) {
    var t0 = performance.now();
    (function tick(now) {
      var p = Math.min(1, (now - t0) / 1100);
      if (pct) pct.textContent = Math.round(p * 100);
      if (p < 1) requestAnimationFrame(tick); else setTimeout(afterLoad, 120);
    })(t0);
  } else afterLoad();

  /* ---------- custom cursor + magnetic buttons (mouse only) ---------- */
  var ring = $('#cur-ring'), dot = $('#cur-dot');
  if (finePointer && !reduce && ring && dot) {
    ring.style.display = 'flex'; dot.style.display = 'block';
    var mx = -100, my = -100, rx = -100, ry = -100;
    window.addEventListener('pointermove', function (e) {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
      var t = e.target;
      var view = t.closest && t.closest('.row, a.card');
      var hov = !view && t.closest && t.closest('a, button, input, textarea, select, label');
      ring.classList.toggle('view', !!view);
      ring.classList.toggle('hov', !!hov);
    });
    (function loop() {
      rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
      ring.style.transform = 'translate(' + rx + 'px,' + ry + 'px)';
      requestAnimationFrame(loop);
    })();
    document.addEventListener('mouseleave', function () { mx = my = -100; });
    $$('.btn').forEach(function (b) {
      b.addEventListener('mousemove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.transform = 'translate(' + (e.clientX - r.left - r.width / 2) * 0.25 + 'px,' + (e.clientY - r.top - r.height / 2) * 0.35 + 'px)';
      });
      b.addEventListener('mouseleave', function () { b.style.transform = ''; });
    });
  }

  /* ---------- counters ---------- */
  var counters = $$('[data-count]');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        var el = en.target, end = +el.getAttribute('data-count'), s = performance.now();
        (function step(now) {
          var p = Math.min(1, (now - s) / 1200);
          el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(step);
        })(s);
      });
    }, { threshold: 0.4 });
    counters.forEach(function (c) { c.textContent = '0'; io.observe(c); });
  }

  /* ---------- clock (Lahore) ---------- */
  var clocks = $$('.clock');
  function tickClock() {
    var s;
    try { s = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Karachi', hour: '2-digit', minute: '2-digit' }); }
    catch (e) { s = new Date().toTimeString().slice(0, 5); }
    clocks.forEach(function (c) { c.textContent = s; });
  }
  tickClock(); setInterval(tickClock, 20000);

  /* ---------- compare slider ---------- */
  var cmp = $('#cmp-range'), cmpFig = $('#cmp-figma'), cmpLine = $('#cmp-line');
  function setCmp() {
    var v = +cmp.value;
    cmpFig.style.clipPath = 'inset(0 ' + (100 - v) + '% 0 0)';
    cmpLine.style.left = v + '%';
  }
  if (cmp && cmpFig && cmpLine) { cmp.addEventListener('input', setCmp); setCmp(); }

  /* ---------- work: index / grid + filter ---------- */
  var idx = $('#view-index'), grid = $('#view-grid');
  var viewBtns = $$('.vt[data-view]');
  viewBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var v = b.getAttribute('data-view');
      viewBtns.forEach(function (o) { var on = o === b; o.classList.toggle('on', on); o.setAttribute('aria-pressed', String(on)); });
      if (idx) idx.hidden = v !== 'index';
      if (grid) grid.hidden = v !== 'grid';
    });
  });
  if (idx) idx.addEventListener('mousemove', function (e) {
    var r = idx.getBoundingClientRect();
    idx.style.setProperty('--px', clamp(170, r.width - 170, e.clientX - r.left) + 'px');
  });
  var tabs = $$('.tab[data-filter]');
  function applyFilter(f) {
    var n = 0;
    $$('.row[data-cat]').forEach(function (r) {
      var show = f === 'All' || r.getAttribute('data-cat') === f;
      r.classList.toggle('is-hidden', !show);
      if (show) { n++; var num = r.querySelector('.n, .num'); if (num) num.textContent = (n < 10 ? '0' : '') + n; }
    });
    $$('.card[data-cat]').forEach(function (c) {
      var show = f === 'All' || c.getAttribute('data-cat') === f;
      c.classList.toggle('is-hidden', !show);
      c.classList.toggle('wide', show && f === 'All' && c.getAttribute('data-wide') === '1');
    });
    if (grid) grid.scrollLeft = 0;
  }
  tabs.forEach(function (t) {
    t.addEventListener('click', function () {
      tabs.forEach(function (o) { var on = o === t; o.classList.toggle('on', on); o.setAttribute('aria-pressed', String(on)); });
      applyFilter(t.getAttribute('data-filter'));
    });
  });

  /* ---------- contact ---------- */
  var EMAIL = 'usmanaziz.designer@gmail.com';
  var copyBtn = $('#copy-btn');
  if (copyBtn) copyBtn.addEventListener('click', function () {
    var label = copyBtn.innerHTML;
    var done = function () {
      copyBtn.classList.add('done'); copyBtn.textContent = 'Copied ✓';
      setTimeout(function () { copyBtn.classList.remove('done'); copyBtn.innerHTML = label; }, 1800);
    };
    if (navigator.clipboard) navigator.clipboard.writeText(EMAIL).then(done, function () { location.href = 'mailto:' + EMAIL; });
    else location.href = 'mailto:' + EMAIL;
  });
  var form = $('#contact-form'), sent = $('#sent-box'), resetBtn = $('#reset-btn');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = function (id) { var el = $('#' + id); return el ? el.value.trim() : ''; };
    var subject = (v('c-topic') || 'Project enquiry') + ' — from ' + (v('c-name') || 'your portfolio');
    var bodyTxt = v('c-msg') + '\n\n' + v('c-name') + (v('c-email') ? ' <' + v('c-email') + '>' : '');
    location.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(bodyTxt);
    form.hidden = true; if (sent) sent.hidden = false;
  });
  if (resetBtn) resetBtn.addEventListener('click', function () { form.reset(); form.hidden = false; sent.hidden = true; });

  /* ---------- reel autoplay when visible ---------- */
  var reel = $('#reel');
  if (reel && 'IntersectionObserver' in window) {
    reel.muted = true;
    new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting && !reduce) { var p = reel.play(); if (p && p.catch) p.catch(function () {}); } else reel.pause(); });
    }, { threshold: 0.3 }).observe(reel);
  }
  /* ---------- idea → reality prompt (types an idea, lights the steps, shows the shipped product) ---------- */
  var IDEAS = [
    { t: 'An online store for my fertilizer & pesticide business, in Urdu & English', name: 'Growtica Agri Care', pre: 'Shipped as ', post: ' on Multistores', url: 'https://growticaagricare.com/' },
    { t: 'A 3D jersey customizer my team can order from', name: 'Custimoo Customizer', pre: 'Shipped as ', post: ' · 1,000+ users', url: 'https://custimoo.com/' },
    { t: 'A chatbot that answers my customers’ tax questions', name: 'Hive', pre: 'Shipped as ', post: ' · LLM tax platform', url: 'https://hivetax.ai/' },
    { t: 'One system for my shop, POS, khata and invoices', name: 'Multistores', pre: 'Shipped as ', post: ' · commerce SaaS', url: 'https://multistores.org' }
  ];
  var typed = $('#idea-typed'), steps = $$('#idea-steps li'), result = $('#idea-result');
  var ideaName = $('#idea-name');
  if (typed && steps.length && result && !reduce) {
    var ideaI = 0, ideaVisible = true;
    var setResult = function (d) {
      ideaName.textContent = d.name;
      ideaName.previousSibling && (ideaName.previousSibling.textContent = d.pre);
      ideaName.nextSibling && (ideaName.nextSibling.textContent = d.post);
      result.href = d.url;
    };
    var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    var run = function () {
      var d = IDEAS[ideaI % IDEAS.length]; ideaI++;
      steps.forEach(function (s) { s.classList.remove('on'); });
      result.classList.add('wait');
      typed.textContent = '';
      var k = 0;
      (function type() {
        typed.textContent = d.t.slice(0, ++k);
        if (k < d.t.length) return setTimeout(type, 34);
        var chain = Promise.resolve();
        steps.forEach(function (s, i) { chain = chain.then(function () { return wait(i ? 420 : 300); }).then(function () { s.classList.add('on'); }); });
        chain.then(function () { setResult(d); result.classList.remove('wait'); return wait(3600); })
             .then(function () { if (ideaVisible) run(); else setTimeout(function check() { ideaVisible ? run() : setTimeout(check, 800); }, 800); });
      })();
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { ideaVisible = en[0].isIntersecting; }).observe($('#idea'));
    }
    setTimeout(run, 1600);
  }

  /* ---------- AI chat demo plays when scrolled into view ---------- */
  var msgs = $('#ai-msgs');
  if (msgs && 'IntersectionObserver' in window && !reduce) {
    var mio = new IntersectionObserver(function (en) {
      if (en[0].isIntersecting) { msgs.classList.remove('play'); void msgs.offsetWidth; msgs.classList.add('play'); mio.disconnect(); }
    }, { threshold: 0.45 });
    mio.observe(msgs);
  }
  /* ---------- toolbox cards: cursor spotlight ---------- */
  if (finePointer) $$('.tb-card').forEach(function (c) {
    c.addEventListener('mousemove', function (e) {
      var r = c.getBoundingClientRect();
      c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      c.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });
  /* ---------- toolbox: hovering a tile lights up its card + chip ---------- */
  $$('.tile').forEach(function (t) {
    var card = $('.tb-card[data-name="' + t.getAttribute('data-card') + '"]');
    var name = t.getAttribute('data-skill').toLowerCase();
    var chip = card && $$('.tb-chip', card).filter(function (c) { return c.textContent.toLowerCase().indexOf(name.split(' ')[0]) === 0; })[0];
    t.addEventListener('mouseenter', function () { if (card) card.classList.add('is-lit'); if (chip) chip.classList.add('is-lit'); });
    t.addEventListener('mouseleave', function () { if (card) card.classList.remove('is-lit'); if (chip) chip.classList.remove('is-lit'); });
  });
})();
