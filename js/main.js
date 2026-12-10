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

  // ---- Header shadow + hero parallax
  var header = doc.querySelector('.site-header');
  var heroImg = doc.querySelector('.hero-img');
  var ticking = false;
  function onScroll() {
    ticking = false;
    var y = window.scrollY;
    if (header) header.classList.toggle('scrolled', y > 8);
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
  var counters = doc.querySelectorAll('[data-count]');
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
