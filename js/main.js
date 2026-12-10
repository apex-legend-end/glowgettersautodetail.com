(function () {
  'use strict';
  var doc = document;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Footer year stays current by itself
  doc.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // ---- Mobile menu: grows out of the button, links arrive one after another
  var btn = doc.getElementById('menu-btn');
  var nav = doc.getElementById('site-nav');
  function setMenu(open) {
    if (!btn || !nav) return;
    if (open) {
      var r = btn.getBoundingClientRect();
      nav.style.setProperty('--ox', Math.round(r.left + r.width / 2) + 'px');
      nav.style.setProperty('--oy', Math.round(r.top + r.height / 2) + 'px');
    }
    ['main', '.site-footer', '.mbar', '.topbar'].forEach(function (sel) {
      var el = doc.querySelector(sel);
      if (el) { if (open) el.setAttribute('inert', ''); else el.removeAttribute('inert'); }
    });
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    nav.classList.toggle('open', open);
    doc.body.classList.toggle('menu-open', open);
  }
  if (btn && nav) {
    nav.querySelectorAll('ul li').forEach(function (li, i) { li.style.setProperty('--k', i); });
    btn.addEventListener('click', function () {
      setMenu(btn.getAttribute('aria-expanded') !== 'true');
    });
    doc.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        btn.focus();
      }
    });
    nav.addEventListener('click', function (ev) {
      if (ev.target.closest('a')) setMenu(false);
    });
    window.matchMedia('(min-width: 981px)').addEventListener('change', function (m) {
      if (m.matches) setMenu(false);
    });
  }

  // ---- Sliding highlight behind the desktop menu links
  var list = nav && nav.querySelector('ul');
  if (list && !reduce) {
    var pill = doc.createElement('span');
    pill.className = 'nav-pill';
    pill.setAttribute('aria-hidden', 'true');
    list.insertBefore(pill, list.firstChild);
    var move = function (a) {
      pill.style.width = a.offsetWidth + 'px';
      pill.style.transform = 'translateX(' + a.offsetLeft + 'px)';
      pill.classList.add('on');
    };
    list.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('mouseenter', function () { move(a); });
      a.addEventListener('focus', function () { move(a); });
    });
    list.addEventListener('mouseleave', function () { pill.classList.remove('on'); });
    list.addEventListener('focusout', function (ev) {
      if (!list.contains(ev.relatedTarget)) pill.classList.remove('on');
    });
  }

  // ---- Hero: start the intro once the photo is ready, then let light follow the pointer
  var hero = doc.getElementById('hero');
  if (hero) {
    var start = function () {
      if (hero.classList.contains('ready')) return;
      hero.classList.add('ready');
      setTimeout(function () { hero.classList.add('settled'); }, reduce ? 0 : 2300);
      setTimeout(function () { hero.querySelectorAll('[data-count]').forEach(countUp); }, reduce ? 0 : 1250);
    };
    var main = hero.querySelector('.hero-img');
    if (main && main.decode) { main.decode().then(start, start); } else { start(); }
    setTimeout(start, 1800);
    var media = hero.querySelector('.hero-media');
    if (!reduce && window.matchMedia('(hover: hover)').matches) {
      var tx = 0, ty = 0, cx = 0, cy = 0, gx = 0.72, gy = 0.38, running = false;
      var loop = function () {
        cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
        media.style.setProperty('--px', (cx * -14).toFixed(1) + 'px');
        media.style.setProperty('--py', (cy * -10).toFixed(1) + 'px');
        media.style.setProperty('--gx', (gx * 100).toFixed(1) + '%');
        media.style.setProperty('--gy', (gy * 100).toFixed(1) + '%');
        if (Math.abs(tx - cx) > 0.002 || Math.abs(ty - cy) > 0.002) { requestAnimationFrame(loop); } else { running = false; }
      };
      hero.addEventListener('pointermove', function (ev) {
        var r = hero.getBoundingClientRect();
        gx = (ev.clientX - r.left) / r.width; gy = (ev.clientY - r.top) / r.height;
        tx = gx - 0.5; ty = gy - 0.5;
        if (!running) { running = true; requestAnimationFrame(loop); }
      });
    }
  }

  // ---- Header shadow + hero parallax
  var sheets = [];
  var mainEl = doc.getElementById('main');
  doc.querySelectorAll('main > section:not(.hero):not(.page-hero), .site-footer').forEach(function (el) {
    var prev = el.previousElementSibling;
    if (el.classList.contains('site-footer') && mainEl) prev = mainEl.lastElementChild;
    if (prev) sheets.push({ el: el, prev: prev, t: -1 });
  });
  var header = doc.querySelector('.site-header');
  var heroImg = doc.querySelector('.hero-media');
  var ticking = false;
  function onScroll() {
    ticking = false;
    var y = window.scrollY;
    if (header) header.classList.toggle('scrolled', y > 8);
    if (!reduce) {
      var vh = window.innerHeight;
      sheets.forEach(function (sh) {
        var top = sh.el.getBoundingClientRect().top;
        var t = Math.max(0, Math.min(1, (vh - top) / (vh * 0.85)));
        if (t !== sh.t) { sh.t = t; sh.prev.style.setProperty('--recede', t.toFixed(3)); }
      });
    }
    if (heroImg && !reduce && y < window.innerHeight) {
      heroImg.style.transform = 'translate3d(0,' + Math.round(y * 0.12) + 'px,0)';
    }
  }
  onScroll();
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });

  // ---- Reveal on scroll, staggered; numbers count up; shine runs once
  function countUp(el) {
    var end = parseInt(el.getAttribute('data-count'), 10);
    if (isNaN(end) || reduce) { el.textContent = end; return; }
    var t0 = null;
    function step(t) {
      if (t0 === null) t0 = t;
      var p = Math.min((t - t0) / 1000, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var items = doc.querySelectorAll('.rv');
  var seen = new Map();
  items.forEach(function (el) {
    var p = el.parentElement;
    var n = seen.get(p) || 0;
    seen.set(p, n + 1);
    el.style.setProperty('--i', Math.min(n, 6));
  });
  var counters = Array.prototype.filter.call(doc.querySelectorAll('[data-count]'), function (el) { return !el.closest('#hero'); });
  var shines = doc.querySelectorAll('.cta-band .sheen');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        io.unobserve(el);
        if (el.classList.contains('rv')) {
          el.classList.add('in');
          setTimeout(function () { el.classList.add('done'); }, 1500);
        }
        if (el.hasAttribute('data-count')) countUp(el);
        if (el.classList.contains('sheen')) el.classList.add('go');
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    items.forEach(function (el) { io.observe(el); });
    counters.forEach(function (el) { io.observe(el); });
    shines.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in', 'done'); });
    counters.forEach(countUp);
  }

  // ---- Cards: remember where the pointer is so the soft light can follow it
  if (!reduce && window.matchMedia('(hover: hover)').matches) {
    doc.querySelectorAll('.pkg, .contact-card').forEach(function (c) {
      c.addEventListener('pointermove', function (ev) {
        var r = c.getBoundingClientRect();
        c.style.setProperty('--mx', (ev.clientX - r.left) + 'px');
        c.style.setProperty('--my', (ev.clientY - r.top) + 'px');
      });
    });
  }

  // ---- Burst: a handful of water droplets fly out from a point
  function burst(el, ok) {
    if (reduce) return;
    var r = el.getBoundingClientRect(), g = doc.createElement('div');
    g.className = 'burst' + (ok ? ' ok' : '');
    g.style.left = (r.left + r.width / 2) + 'px'; g.style.top = (r.top + r.height / 2) + 'px';
    for (var i = 0; i < 10; i++) {
      var a = (i / 10) * Math.PI * 2 + Math.random() * 0.5, d = 28 + Math.random() * 34, dot = doc.createElement('i');
      dot.style.setProperty('--dx', (Math.cos(a) * d).toFixed(0) + 'px');
      dot.style.setProperty('--dy', (Math.sin(a) * d - 8).toFixed(0) + 'px');
      dot.style.animationDelay = (Math.random() * 0.06).toFixed(2) + 's';
      g.appendChild(dot);
    }
    doc.body.appendChild(g); setTimeout(function () { g.remove(); }, 900);
  }

  // ---- Slide to book: drag the knob across, or press Enter on it
  doc.querySelectorAll('[data-slide]').forEach(function (box) {
    var knob = box.querySelector('.slide-knob'), href = box.getAttribute('data-href');
    var x = 0, startX = 0, startPx = 0, dragging = false, moved = false, finished = false;
    var max = function () { return box.clientWidth - knob.offsetWidth - 8; };
    var set = function (v) { x = Math.max(0, Math.min(max(), v)); box.style.setProperty('--sx', x + 'px'); };
    var finish = function () {
      if (finished) return; finished = true;
      box.classList.add('back'); set(max()); box.classList.add('done');
      box.querySelector('.slide-label').textContent = 'Opening the booking page';
      box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
      burst(box, true);
      window.open(href, '_blank', 'noopener');
      setTimeout(function () {
        box.classList.remove('done'); set(0); finished = false;
        box.querySelector('.slide-label').textContent = 'Slide to book';
      }, 2200);
    };
    knob.addEventListener('pointerdown', function (ev) {
      if (finished) return;
      dragging = true; moved = false; startX = ev.clientX; startPx = x;
      box.classList.remove('back', 'nudge'); knob.setPointerCapture(ev.pointerId);
    });
    knob.addEventListener('pointermove', function (ev) {
      if (!dragging) return;
      if (Math.abs(ev.clientX - startX) > 3) moved = true;
      set(startPx + ev.clientX - startX);
    });
    var release = function () {
      if (!dragging) return; dragging = false;
      if (x > max() * 0.85) { finish(); } else { box.classList.add('back'); set(0); }
    };
    knob.addEventListener('pointerup', release);
    knob.addEventListener('pointercancel', release);
    knob.addEventListener('click', function (ev) {
      if (moved) { moved = false; return; }
      if (ev.detail === 0) { finish(); return; }          // keyboard or assistive tech
      box.classList.remove('nudge'); void box.offsetWidth; box.classList.add('nudge');   // a tap only shows how
    });
  });

  // ---- Copy buttons with a pulse to confirm
  var live = doc.getElementById('copy-live');
  doc.querySelectorAll('.copy-btn').forEach(function (b) {
    var label = b.querySelector('span');
    var original = label.textContent;
    b.addEventListener('click', function () {
      var text = b.getAttribute('data-copy');
      var ok = function () {
        b.classList.remove('done');
        void b.offsetWidth;
        b.classList.add('done');
        label.textContent = 'Copied';
        var chip = doc.createElement('span'); chip.className = 'chip'; chip.setAttribute('aria-hidden', 'true'); chip.textContent = text;
        burst(b, true);
        b.appendChild(chip); setTimeout(function () { chip.remove(); }, 1600);
        if (live) live.textContent = 'Copied the ' + b.getAttribute('data-label') + '.';
        setTimeout(function () { b.classList.remove('done'); label.textContent = original; }, 1800);
      };
      var fail = function () {
        label.textContent = 'Press and hold to copy';
        if (live) live.textContent = 'Could not copy automatically. Select the text to copy it.';
        setTimeout(function () { label.textContent = original; }, 2500);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(ok, fail);
      } else {
        fail();
      }
    });
  });

  // ---- Photo viewer: the photo grows from the one you tapped, drag down to dismiss
  var box = doc.getElementById('lightbox');
  if (box && typeof box.showModal === 'function') {
    var img = doc.getElementById('lb-img');
    var origin = null;
    var closing = false;
    var spring = 'cubic-bezier(.3,1.25,.5,1)';

    var flipFrom = function (rect) {
      var to = box.getBoundingClientRect();
      var s = rect.width / to.width;
      var dx = rect.left + rect.width / 2 - (to.left + to.width / 2);
      var dy = rect.top + rect.height / 2 - (to.top + to.height / 2);
      return 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ')';
    };
    doc.querySelectorAll('.gal-item').forEach(function (b) {
      b.addEventListener('click', function () {
        var thumb = b.querySelector('img');
        origin = thumb;
        img.style.setProperty('--ar', thumb.naturalWidth / thumb.naturalHeight);
        img.src = b.getAttribute('data-full');
        img.alt = b.getAttribute('data-alt') || '';
        closing = false;
        box.showModal();
        if (!reduce && box.animate) {
          box.animate([{ transform: flipFrom(thumb.getBoundingClientRect()), opacity: 0.4 }, { transform: 'none', opacity: 1 }],
            { duration: 300, easing: spring });
        }
      });
    });
    var closeBox = function () {
      if (closing) return;
      closing = true;
      if (reduce || !box.animate || !origin) { box.close(); return; }
      var cur = box.style.transform || 'none';
      var a = box.animate([{ transform: cur }, { transform: flipFrom(origin.getBoundingClientRect()), opacity: 0 }],
        { duration: 200, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
      a.onfinish = function () { box.close(); box.style.transform = ''; a.cancel(); };
    };
    doc.getElementById('lb-close').addEventListener('click', closeBox);
    box.addEventListener('click', function (ev) { if (ev.target === box) closeBox(); });
    box.addEventListener('cancel', function (ev) { ev.preventDefault(); closeBox(); });

    // rubber band: the photo follows the finger with resistance, then springs back or leaves
    var startY = null;
    img.addEventListener('pointerdown', function (ev) { startY = ev.clientY; img.setPointerCapture(ev.pointerId); box.style.transition = 'none'; });
    img.addEventListener('pointermove', function (ev) {
      if (startY === null) return;
      var d = ev.clientY - startY;
      box.style.transform = 'translateY(' + (d * 0.55) + 'px)';
    });
    var release = function (ev) {
      if (startY === null) return;
      var d = ev.clientY - startY;
      startY = null;
      box.style.transition = 'transform .35s ' + spring;
      if (Math.abs(d) > 120) { closeBox(); }
      else { box.style.transform = ''; }
    };
    img.addEventListener('pointerup', release);
    img.addEventListener('pointercancel', release);
  }
})();
