/* Water beads on fresh paint: a quiet live background for the dark bands.
   Beads form, catch the light, and a few slide down. Paused off-screen, still under reduced motion. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hosts = document.querySelectorAll('.page-hero, .cta-band');
  if (!hosts.length) return;

  hosts.forEach(function (host) {
    var cv = document.createElement('canvas');
    cv.className = 'beads';
    cv.setAttribute('aria-hidden', 'true');
    host.insertBefore(cv, host.firstChild);
    var ctx = cv.getContext('2d');
    var w = 0, h = 0, dpr = 1, beads = [], raf = 0, visible = false, last = 0;

    function rnd(a, b) { return a + Math.random() * (b - a); }
    function make(fresh) {
      var big = Math.random() < 0.18;
      return {
        x: rnd(0, w), y: rnd(0, h), r: big ? rnd(9, 15) : rnd(2.5, 8),
        age: fresh ? 0 : rnd(0, 6), delay: rnd(0, 5), vy: 0, sliding: false, y0: 0, wait: rnd(4, 20)
      };
    }
    function size() {
      var b = host.getBoundingClientRect();
      w = Math.max(1, b.width); h = Math.max(1, b.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(Math.min(46, Math.max(14, (w * h) / 9000)));
      beads = []; for (var i = 0; i < n; i++) beads.push(make(false));
      draw(0);
    }
    function bead(b, a) {
      var x = b.x, y = b.y, r = b.r;
      if (b.sliding && b.y - b.y0 > r) {            // wet trail behind a sliding bead
        var g = ctx.createLinearGradient(0, b.y0, 0, y);
        g.addColorStop(0, 'rgba(190,215,255,0)'); g.addColorStop(1, 'rgba(190,215,255,' + (0.10 * a) + ')');
        ctx.fillStyle = g; ctx.fillRect(x - r * 0.28, b.y0, r * 0.56, y - b.y0);
      }
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832);
      ctx.fillStyle = 'rgba(170,200,255,' + (0.07 * a) + ')'; ctx.fill();
      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,' + (0.16 * a) + ')'; ctx.stroke();
      // soft light gathered along the lower rim
      ctx.beginPath(); ctx.arc(x, y, r * 0.78, 0.25 * Math.PI, 0.85 * Math.PI);
      ctx.lineWidth = Math.max(1, r * 0.16); ctx.strokeStyle = 'rgba(210,228,255,' + (0.22 * a) + ')'; ctx.stroke();
      // bright highlight, upper left
      ctx.beginPath(); ctx.ellipse(x - r * 0.35, y - r * 0.4, r * 0.24, r * 0.16, -0.6, 0, 6.2832);
      ctx.fillStyle = 'rgba(255,255,255,' + (0.8 * a) + ')'; ctx.fill();
    }
    function draw(dt) {
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < beads.length; i++) {
        var b = beads[i];
        if (dt) {
          b.age += dt;
          if (!b.sliding && b.r > 8 && b.age > b.wait && Math.random() < dt * 0.05) { b.sliding = true; b.y0 = b.y; }
          if (b.sliding) { b.vy = Math.min(b.vy + dt * 38, 85); b.y += b.vy * dt; if (b.y - b.r > h) beads[i] = b = make(true); }
        }
        var a = Math.max(0, Math.min(1, (b.age - b.delay) / 1.4));
        if (a > 0) bead(b, a);
      }
    }
    function frame(t) {
      raf = 0; if (!visible) return;
      var dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t;
      draw(dt); raf = requestAnimationFrame(frame);
    }
    function start() { if (!raf && visible && !reduce) { last = 0; raf = requestAnimationFrame(frame); } }

    if (reduce) { beads = []; }
    size();
    if (reduce) { beads.forEach(function (b) { b.age = 99; b.delay = 0; }); draw(0); }
    if (window.ResizeObserver) { var ro = new ResizeObserver(function () { size(); if (reduce) { beads.forEach(function (b) { b.age = 99; b.delay = 0; }); draw(0); } }); ro.observe(host); }
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) start(); }, { rootMargin: '80px' }).observe(host);
  });
})();
