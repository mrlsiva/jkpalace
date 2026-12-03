/* JK Palace – shared site script (no dependencies) */
(function () {
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };
  var hasIO = 'IntersectionObserver' in window;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Mobile menu
  var menuBtn = $('.menu'), nav = $('#nav');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () { var o = nav.classList.toggle('open'); menuBtn.setAttribute('aria-expanded', o); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); } });
  }
  var yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();
  var fdate = $('#f-date'); if (fdate) fdate.min = new Date().toISOString().slice(0, 10);

  // Gallery tabs (gallery page). Opening with #videos selects the Videos tab.
  var tabs = $$('[role="tab"]');
  function selectTab(tab) {
    tabs.forEach(function (t) {
      var on = t === tab, p = document.getElementById(t.getAttribute('aria-controls'));
      t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
      if (p) p.hidden = !on;
    });
    $$('video').forEach(function (v) { v.pause(); });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { selectTab(t); });
    t.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { var n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); selectTab(n); }
    });
  });
  if (tabs.length && location.hash) {
    var want = $$('[role="tab"]').filter(function (t) { return t.getAttribute('aria-controls') === location.hash.slice(1); })[0];
    if (want) selectTab(want);
  }

  // Videos: custom play button, load only on demand, one at a time
  $$('.vwrap').forEach(function (w) {
    var v = $('video', w), b = $('.play', w);
    if (!v || !b) return;
    b.addEventListener('click', function () { v.controls = true; w.classList.add('on'); v.play(); });
    v.addEventListener('play', function () {
      w.classList.add('on');
      $$('video').forEach(function (o) { if (o !== v) o.pause(); });
    });
  });

  // Photo lightbox
  var lb = $('#lb');
  if (lb) {
    var lbImg = $('img', lb), lbCap = $('figcaption', lb), shots = $$('[data-lb]'), cur = 0;
    var show = function (i) {
      cur = (i + shots.length) % shots.length;
      var s = shots[cur], im = $('img', s);
      lbImg.src = s.getAttribute('href'); lbImg.alt = im ? im.alt : ''; lbCap.textContent = s.dataset.cap || '';
    };
    shots.forEach(function (s, i) { s.addEventListener('click', function (e) { if (!lb.showModal) return; e.preventDefault(); show(i); lb.showModal(); }); });
    $('.lb-prev', lb).onclick = function () { show(cur - 1); };
    $('.lb-next', lb).onclick = function () { show(cur + 1); };
    if (shots.length < 2) $$('.lb-nav', lb).forEach(function (b) { b.hidden = true; });
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target.tagName === 'FIGURE' || e.target.closest('[data-close]')) lb.close(); });
    lb.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1); });
    var sx = 0;
    lb.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) { var d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 50) show(cur + (d < 0 ? 1 : -1)); });
  }

  // Enquiry popup + in-page links (smooth scroll, no #section in the address bar)
  var dlg = $('#enq-dlg');
  if (dlg) dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });
  var clean = location.pathname.replace(/index\.html$/, '') + location.search;
  document.addEventListener('click', function (e) {
    if (dlg && e.target.closest('[data-enquire]')) {
      e.preventDefault();
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
      return;
    }
    var a = e.target.closest('a[href^="#"]'); if (!a) return;
    var id = a.getAttribute('href').slice(1), t = id === 'top' ? document.body : document.getElementById(id);
    if (!t) return;
    e.preventDefault();
    if (id === 'top') window.scrollTo({ top: 0, behavior: 'smooth' }); else t.scrollIntoView({ behavior: 'smooth' });
    history.replaceState(null, '', clean);
  });
  if (location.hash || /index\.html$/.test(location.pathname)) {
    var h = location.hash.slice(1), el = h && document.getElementById(h);
    history.replaceState(null, '', clean);
    if (el && el.getAttribute('role') !== 'tabpanel') setTimeout(function () { el.scrollIntoView(); }, 0);
  }

  // Enquiry form -> WhatsApp
  var form = $('#enquiry');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = this.elements, name = f['name'].value.trim(), phone = f.phone.value.trim();
    if (!name) { f['name'].focus(); return; }
    if (!/^[+\d][\d\s-]{7,}$/.test(phone)) { f.phone.focus(); return; }
    var t = 'Hi JK Palace, I would like to enquire about a booking.%0A' +
      '%0AName: ' + encodeURIComponent(name) +
      '%0APhone: ' + encodeURIComponent(phone) +
      '%0AEvent: ' + encodeURIComponent(f.type.value) +
      (f.date.value ? '%0ADate: ' + encodeURIComponent(f.date.value) : '') +
      (f.guests.value ? '%0AGuests: ' + encodeURIComponent(f.guests.value) : '') +
      (f.message.value.trim() ? '%0AMessage: ' + encodeURIComponent(f.message.value.trim()) : '');
    window.open('https://wa.me/919443084097?text=' + t, '_blank', 'noopener');
    if (dlg) dlg.close();
  });

  // Staggered groups + scroll reveal
  $$('.stg').forEach(function (g) { [].forEach.call(g.children, function (c, i) { c.style.setProperty('--i', i); }); });
  var els = $$('.rv');
  if (hasIO) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (el) { io.observe(el); });
  } else els.forEach(function (el) { el.classList.add('in'); });

  // Count-up numbers
  function count(el) {
    var end = +el.dataset.count, t0 = null, dur = 1600;
    if (still || end < 5) { el.textContent = end; return; }
    (function step(t) {
      t0 = t0 || t; var p = Math.min((t - t0) / dur, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    })(performance.now());
  }
  var nums = $$('[data-count]');
  if (hasIO && nums.length) {
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { count(e.target); cio.unobserve(e.target); } });
    }, { threshold: .6 });
    nums.forEach(function (n) { cio.observe(n); });
  }

  // Highlight the nav link of the section in view
  var spy = $$('.nav a[href^="#"]').map(function (a) { return { a: a, s: document.getElementById(a.getAttribute('href').slice(1)) }; })
    .filter(function (x) { return x.s; });
  if (hasIO && spy.length) {
    var sio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        spy.forEach(function (x) { x.a.classList.toggle('is-active', x.s === e.target); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    // observe every section, so ones without a nav link (hero, gallery, events) clear the highlight
    $$('main section').forEach(function (s) { sio.observe(s); });
  }

  // Header shadow / shrink on scroll
  var hdr = $('.hdr'), ticking = false;
  if (hdr) window.addEventListener('scroll', function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { hdr.classList.toggle('sc', scrollY > 40); ticking = false; });
  }, { passive: true });
})();
