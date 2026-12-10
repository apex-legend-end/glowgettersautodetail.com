/* Glass water beads: real lenses. Whatever sits behind a bead (text, buttons, the band itself)
   is bent and magnified through it. Chromium gets the true refraction; other browsers get clear, slightly blurred glass.
   Beads form, a few slide down, all of it is still under reduced motion and paused off-screen. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hosts = document.querySelectorAll('.page-hero, .cta-band');
  if (!hosts.length) return;

  // lens map: pulls the middle outward and bends harder toward the rim
  var map = '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100" preserveAspectRatio="none"><defs>' +
    '<linearGradient id="r" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#f00"/><stop offset=".22" stop-color="#b00"/><stop offset=".5" stop-color="#800"/><stop offset=".78" stop-color="#500"/><stop offset="1" stop-color="#000"/></linearGradient>' +
    '<linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#0f0"/><stop offset=".22" stop-color="#0b0"/><stop offset=".5" stop-color="#080"/><stop offset=".78" stop-color="#050"/><stop offset="1" stop-color="#000"/></linearGradient></defs>' +
    '<rect width="100" height="100" fill="#000"/><rect width="100" height="100" fill="url(#r)"/><rect width="100" height="100" fill="url(#g)" style="mix-blend-mode:screen"/></svg>';
  var href = 'data:image/svg+xml,' + encodeURIComponent(map);
  var defs = document.createElement('div');
  defs.setAttribute('aria-hidden', 'true');
  defs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  var mats = { r: '1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0', g: '0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0', b: '0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0' };
  var spread = { r: 0.88, g: 1, b: 1.14 };
  function prism(id, base) {   // red, green and blue bend by different amounts, so the rim splits light like a prism
    var f = '<filter id="lens-' + id + '" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">' +
      '<feImage href="' + href + '" x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="m"/>';
    ['r', 'g', 'b'].forEach(function (c) {
      f += '<feDisplacementMap in="SourceGraphic" in2="m" scale="' + (base * spread[c]).toFixed(1) + '" xChannelSelector="R" yChannelSelector="G" result="d' + c + '"/>' +
        '<feColorMatrix in="d' + c + '" type="matrix" values="' + mats[c] + '" result="c' + c + '"/>';
    });
    return f + '<feBlend in="cr" in2="cg" mode="screen" result="rg"/><feBlend in="rg" in2="cb" mode="screen"/></filter>';
  }
  defs.innerHTML = '<svg width="0" height="0" focusable="false">' + prism('s', 7) + prism('m', 13) + prism('l', 22) + '</svg>';
  document.body.appendChild(defs);

  function rnd(a, b) { return a + Math.random() * (b - a); }

  hosts.forEach(function (host) {
    var layer = document.createElement('div');
    layer.className = 'beads';
    layer.setAttribute('aria-hidden', 'true');
    host.appendChild(layer);
    var beads = [], raf = 0, visible = false, last = 0, timer = 0;

    function place(b, first) {
      var w = host.clientWidth, h = host.clientHeight, d = b.d;
      b.x = rnd(0, Math.max(1, w - d)); b.y = rnd(0, Math.max(1, h - d)); b.vy = 0; b.sliding = false; b.off = 0;
      b.el.style.left = b.x + 'px'; b.el.style.top = b.y + 'px'; b.el.style.transform = '';
      b.el.style.animationDelay = (first ? rnd(0, 4) : 0.1) + 's';
      b.el.classList.remove('in'); void b.el.offsetWidth; b.el.classList.add('in');
    }
    function build() {
      layer.innerHTML = ''; beads = [];
      var w = host.clientWidth, h = host.clientHeight;
      var n = Math.round(Math.min(16, Math.max(5, (w * h) / 26000)));
      for (var i = 0; i < n; i++) {
        var big = i % 5 === 0, mid = !big && i % 2 === 0;
        var d = big ? rnd(24, 34) : mid ? rnd(13, 20) : rnd(7, 11);
        var el = document.createElement('i');
        el.className = 'bead ' + (big ? 'l' : mid ? 'm' : 's');
        el.style.width = el.style.height = d + 'px';
        layer.appendChild(el);
        var b = { el: el, d: d, big: big };
        beads.push(b); place(b, true);
        if (reduce) { el.style.animation = 'none'; el.style.opacity = 1; }
      }
    }
    function frame(t) {
      raf = 0; if (!visible) return;
      var dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t;
      var h = host.clientHeight, moving = false;
      beads.forEach(function (b) {
        if (!b.sliding) return; moving = true;
        b.vy = Math.min(b.vy + dt * 40, 90); b.off += b.vy * dt;
        b.el.style.transform = 'translate3d(0,' + b.off.toFixed(1) + 'px,0)';
        if (b.y + b.off > h) place(b, false);
      });
      if (moving) raf = requestAnimationFrame(frame); else last = 0;
    }
    function nudge() {
      if (!visible || reduce) return;
      var still = beads.filter(function (b) { return b.big && !b.sliding; });
      if (still.length) { still[Math.floor(Math.random() * still.length)].sliding = true; if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
    }
    build();
    if (window.ResizeObserver) { var w0 = host.clientWidth; new ResizeObserver(function () { if (Math.abs(host.clientWidth - w0) > 40) { w0 = host.clientWidth; build(); } }).observe(host); }
    new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      if (visible && !timer && !reduce) timer = setInterval(nudge, 3800);
      if (!visible && timer) { clearInterval(timer); timer = 0; }
    }, { rootMargin: '80px' }).observe(host);
  });
})();
