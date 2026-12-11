(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  /* ---------------- left drawer ---------------- */
  (function menu() {
    var btn = $('#menu-btn'), drawer = $('#drawer'), scrim = $('#scrim'), closeBtn = $('#drawer-close');
    if (!btn || !drawer) return;
    var open = false, last = null;
    function set(v) {
      if (v === open) return;
      open = v;
      root.classList.toggle('menu-open', v);
      btn.setAttribute('aria-expanded', String(v));
      if (v) {
        last = document.activeElement;
        drawer.inert = false;
        window.requestAnimationFrame(function () { closeBtn.focus({ preventScroll: true }); });
      } else {
        drawer.inert = true;
        (last && last.focus ? last : btn).focus({ preventScroll: true });
      }
    }
    btn.addEventListener('click', function () { set(!open); });
    closeBtn.addEventListener('click', function () { set(false); });
    scrim.addEventListener('click', function () { set(false); });
    drawer.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', function (e) {
      if (!open) return;
      if (e.key === 'Escape') { e.preventDefault(); set(false); return; }
      if (e.key === 'Tab') {
        var f = $$('a[href],button:not([disabled])', drawer);
        if (!f.length) return;
        var first = f[0], lastEl = f[f.length - 1];
        if (!drawer.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
        else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); }
        else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
      }
    });
    window.addEventListener('pageshow', function (e) { if (e.persisted) { open = true; set(false); } });
  })();

  /* ---------------- reveal + count-up ---------------- */
  (function reveal() {
    var items = $$('.rv');
    if (!('IntersectionObserver' in window)) { items.forEach(function (n) { n.classList.add('in'); }); return; }
    var kids = new Map();
    items.forEach(function (n) {
      var p = n.parentElement, c = kids.get(p) || 0;
      n.style.setProperty('--d', Math.min(c, 6));
      kids.set(p, c + 1);
    });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('in'); io.unobserve(en.target);
        $$('[data-count]', en.target).forEach(countUp);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    items.forEach(function (n) { io.observe(n); });
  })();

  function countUp(el) {
    if (el._done) return; el._done = true;
    var to = parseFloat(el.getAttribute('data-count')) || 0;
    if (reduce.matches) { el.textContent = to; return; }
    var t0 = null, dur = 1100;
    el.textContent = '0';
    function step(t) {
      if (t0 === null) t0 = t;
      var k = clamp((t - t0) / dur, 0, 1), eased = 1 - Math.pow(1 - k, 4);
      el.textContent = Math.round(to * eased);
      if (k < 1) window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
  }

  /* ---------------- dirty car that washes itself clean when the page opens ---------------- */
  (function wash() {
    var sec = $('[data-wash]');
    if (!sec) return;
    var canvas = $('#wash-canvas'), dImg = $('.wash-dirty', sec), cImg = $('.wash-clean', sec);
    var DELAY = 0, DUR = 3000;   /* ms: the wash starts the moment the page is ready */
    var p = 0, raf = 0, gl = null, ready = false, t0 = 0, started = false;

    function ease(x) { return .5 * x + .5 * x * x * (3 - 2 * x); }  /* mostly steady, so it moves right away */

    /* draw one frame at progress v (0 = dirty, 1 = clean) */
    function show(v) {
      if (gl && ready) { gl.g.uniform1f(gl.uP, v); gl.g.drawArrays(gl.g.TRIANGLE_STRIP, 0, 4); }
      else sec.style.setProperty('--clean', v.toFixed(3));
    }
    function done() { p = 1; show(1); sec.classList.add('washed'); }
    function frame(now) {
      raf = 0;
      var t = clamp((now - t0) / DUR, 0, 1);
      p = ease(t);
      show(p);
      if (t < 1) raf = window.requestAnimationFrame(frame); else done();
    }
    function play() {
      if (started) return;
      started = true;
      t0 = window.performance.now() + DELAY;
      raf = window.requestAnimationFrame(frame);
    }

    var FS = [
      'precision highp float;varying vec2 vUv;uniform sampler2D uD,uC;uniform float uP;uniform vec2 uScale,uCenter;',
      'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
      'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}',
      'float fbm(vec2 p){return .5*n(p)+.25*n(p*2.03)+.125*n(p*4.1)+.0625*n(p*8.3);}',
      'void main(){',
      ' vec2 uv=(vUv-.5)*uScale+uCenter;',
      ' float run=fbm(vec2(uv.x*24.,uv.y*2.));',
      ' float f=(uv.x-.17)/.70+(1.-uv.y)*.10+(run-.5)*.24;',
      ' float front=mix(-.7,1.55,uP);',
      ' float d=front-f;',
      ' float m=smoothstep(0.,.075,d);',
      ' float band=smoothstep(-.035,0.,d)*(1.-smoothstep(0.,.13,d));',
      ' vec2 off=band*vec2((run-.5)*.010,.004);',
      ' vec3 dirty=texture2D(uD,uv+off).rgb;',
      ' vec3 clean=texture2D(uC,uv+off).rgb;',
      ' vec3 col=mix(dirty,clean,m);',
      ' float foam=band*smoothstep(.56,.8,fbm(uv*vec2(110.,80.)));',
      ' col+=band*vec3(.50,.58,.70)*.16+foam*.55;',
      ' gl_FragColor=vec4(col,1.);',
      '}'
    ].join('\n');

    function tex(g, img) {
      var t = g.createTexture();
      g.bindTexture(g.TEXTURE_2D, t);
      g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, img);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
      return t;
    }
    function initGL(dI, cI) {
      var g = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
      if (!g) return null;
      function sh(type, src) {
        var s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s);
        if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s));
        return s;
      }
      var pr = g.createProgram();
      g.attachShader(pr, sh(g.VERTEX_SHADER, 'attribute vec2 a;varying vec2 vUv;void main(){vUv=a*.5+.5;gl_Position=vec4(a,0.,1.);}'));
      g.attachShader(pr, sh(g.FRAGMENT_SHADER, FS));
      g.linkProgram(pr);
      if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw new Error('link');
      g.useProgram(pr);
      var buf = g.createBuffer();
      g.bindBuffer(g.ARRAY_BUFFER, buf);
      g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
      var loc = g.getAttribLocation(pr, 'a');
      g.enableVertexAttribArray(loc);
      g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
      g.activeTexture(g.TEXTURE0); var t0 = tex(g, dI);
      g.activeTexture(g.TEXTURE1); var t1 = tex(g, cI);
      g.uniform1i(g.getUniformLocation(pr, 'uD'), 0);
      g.uniform1i(g.getUniformLocation(pr, 'uC'), 1);
      return { g: g, uP: g.getUniformLocation(pr, 'uP'), uS: g.getUniformLocation(pr, 'uScale'), uC: g.getUniformLocation(pr, 'uCenter'), iw: dI.naturalWidth, ih: dI.naturalHeight };
    }
    function size() {
      if (!gl) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = Math.max(2, Math.round(canvas.clientWidth * dpr)), h = Math.max(2, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      var ca = w / h, ia = gl.iw / gl.ih, sx = 1, sy = 1;
      if (ca > ia) sy = ia / ca; else sx = ca / ia;
      var cx = clamp(.52, sx / 2, 1 - sx / 2), cy = clamp(.5, sy / 2, 1 - sy / 2);
      gl.g.viewport(0, 0, w, h);
      gl.g.uniform2f(gl.uS, sx, sy);
      gl.g.uniform2f(gl.uC, cx, cy);
    }
    function useFallback() {
      sec.classList.remove('gl'); gl = null; ready = false;
      show(p);
    }

    window.addEventListener('resize', function () { if (gl && ready) { size(); show(p); } });

    /* reduced motion: no animation, show the clean car straight away */
    function skip() {
      if (raf) { window.cancelAnimationFrame(raf); raf = 0; }
      started = true; useFallback(); done();
    }
    if (reduce.matches) { skip(); return; }
    if (reduce.addEventListener) reduce.addEventListener('change', function () { if (reduce.matches) skip(); });

    function whenLoaded(img) {
      return img.complete && img.naturalWidth ? Promise.resolve() : new Promise(function (ok, no) { img.addEventListener('load', ok, { once: true }); img.addEventListener('error', no, { once: true }); });
    }
    Promise.all([whenLoaded(dImg), whenLoaded(cImg)]).then(function () {
      try {
        gl = initGL(dImg, cImg);
        if (gl) {
          sec.classList.add('gl');
          ready = true;
          canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); useFallback(); });
          size(); show(0);
        }
      } catch (err) { useFallback(); }
      play();
    }).catch(function () { play(); });
  })();

  /* ---------------- copy buttons ---------------- */
  (function copy() {
    var live = $('#copy-live');
    $$('.copy-btn').forEach(function (b) {
      var label = b.textContent;
      b.addEventListener('click', function () {
        var text = b.getAttribute('data-copy');
        function done() {
          b.textContent = 'Copied'; b.classList.add('done');
          if (live) live.textContent = 'Copied the ' + b.getAttribute('data-label') + '.';
          setTimeout(function () { b.textContent = label; b.classList.remove('done'); }, 1800);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
        else fallback();
        function fallback() {
          var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
          document.body.appendChild(ta); ta.select();
          try { document.execCommand('copy'); done(); } catch (e) {}
          document.body.removeChild(ta);
        }
      });
    });
  })();

  /* ---------------- photo viewer (grows out of the thumbnail) ---------------- */
  (function viewer() {
    var dlg = $('#lightbox'); if (!dlg) return;
    var img = $('#lb-img'), closeBtn = $('#lb-close'), thumb = null, busy = false;
    function flip(from, to, dur, rev) {
      var dx = from.left - to.left, dy = from.top - to.top, sx = from.width / to.width, sy = from.height / to.height;
      var a = { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sx + ',' + sy + ')' }, b = { transform: 'none' };
      return img.animate(rev ? [b, a] : [a, b], { duration: dur, easing: rev ? 'cubic-bezier(.4,0,1,1)' : 'cubic-bezier(.22,1,.36,1)', fill: 'both' });
    }
    $$('.gal-item').forEach(function (b) {
      b.addEventListener('click', function () {
        thumb = b.querySelector('img');
        img.alt = b.getAttribute('data-alt') || '';
        img.src = b.getAttribute('data-full');
        dlg.showModal();
        closeBtn.focus({ preventScroll: true });
        var go = function () {
          if (reduce.matches) return;
          var anim = flip(thumb.getBoundingClientRect(), img.getBoundingClientRect(), 460, false);
          anim.onfinish = function () { anim.cancel(); };
        };
        if (img.complete) go(); else img.onload = go;
      });
    });
    function close() {
      if (!dlg.open || busy) return;
      if (reduce.matches || !thumb) { dlg.close(); return; }
      busy = true;
      var anim = flip(thumb.getBoundingClientRect(), img.getBoundingClientRect(), 280, true);
      anim.onfinish = function () { anim.cancel(); dlg.close(); busy = false; };
    }
    closeBtn.addEventListener('click', close);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });
    dlg.addEventListener('cancel', function (e) { e.preventDefault(); if (busy) { dlg.close(); busy = false; } else close(); });
    dlg.addEventListener('close', function () { if (thumb) { var b = thumb.closest('button'); if (b) b.focus({ preventScroll: true }); } });
  })();

  /* ---------------- review rows that drift sideways ---------------- */
  (function marquee() {
    var t = $('[data-marquee]');
    if (!t || reduce.matches) return;
    $$('li', t).forEach(function (li) { var c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); $$('img', c).forEach(function (i) { i.alt = ''; }); t.appendChild(c); });
    t.classList.add('cloned');
  })();


  /* ---------------- touch screens: mark the one row you are reading (no tap, no sticky red) ---------------- */
  (function mark() {
    if (!window.matchMedia('(hover: none)').matches) return;
    var rows = $$('.svc, .pkg'), busy = false;
    if (!rows.length) return;
    function update() {
      busy = false;
      var mid = window.innerHeight / 2, best = null, bestD = 1e9;
      rows.forEach(function (n) {
        var r = n.getBoundingClientRect();
        if (r.top <= mid && r.bottom >= mid) { var d = Math.abs((r.top + r.bottom) / 2 - mid); if (d < bestD) { bestD = d; best = n; } }
      });
      rows.forEach(function (n) { n.classList.toggle('lit', n === best); });
    }
    function queue() { if (!busy) { busy = true; window.requestAnimationFrame(update); } }
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    update();
  })();

  /* ---------------- light that follows the pointer on package rows ---------------- */
  (function spot() {
    if (!window.matchMedia('(hover: hover)').matches) return;
    $$('.pkg').forEach(function (n) {
      n.addEventListener('pointermove', function (e) {
        var b = n.getBoundingClientRect();
        n.style.setProperty('--mx', (e.clientX - b.left) + 'px');
        n.style.setProperty('--my', (e.clientY - b.top) + 'px');
      });
    });
  })();
})();
