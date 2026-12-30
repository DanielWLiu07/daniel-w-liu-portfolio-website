/* The cat on its cliff, beside the text. It waits below the edge of the window and pops up once the opening screen is out of sight.
   It sits with its back to us and looks over its shoulder at the reader.
   It is a flat paper puppet: ink pictures that tilt, slide and bend in the plane. Eyes, nose and whiskers slide over the head as it looks about,
   and are redrawn a little differently a few times a second. Cape, scarf and tail hang on springy chains.
   Lengths are in pixels of the drawing. Pictures and numbers (sitting-cat.rig.js) are made by hero-layout/sit (sit.py, comp.py, turned.py, pack.py). */
(function () {
  var box = document.getElementById('sit'), hero = document.getElementById('hero'), D = ink.rig.sit, clamp = ink.clamp;
  if (!box || !D) return;
  var canvas = box.querySelector('canvas'), gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) return;
  var W = D.size[0], H = D.size[1];

  var chains = {
    /* the side the wind blows from hangs still; the far side flies */
    cape: D.cape.map(function (p, i) { var free = D.free[i]; return ink.chain(p, { k: 44, c: 6, carry: 0.8, sway: 0.008 + 0.12 * free, speed: 2.2, lag: 0.7, phase: i * 0.55, drag: 0.2 + 3 * free, max: 0.03 + 0.32 * free }); }),
    scarf0: [ink.chain(D.scarf0, { k: 50, c: 5.5, carry: 0.82, sway: 0.13, speed: 3.2, lag: 0.95, phase: 0, drag: 5, max: 0.5 })],
    scarf1: [ink.chain(D.scarf1, { k: 44, c: 5.5, carry: 0.82, sway: 0.14, speed: 2.8, lag: 0.9, phase: 1.9, drag: 5, max: 0.5 })],
    tail: [ink.chain(D.tail, { k: 26, c: 6, carry: 0.93, sway: 0.085, speed: 1.2, lag: 0.5, phase: 0.6, drag: 3, max: 0.7 })]
  }, all = [].concat(chains.cape, chains.scarf0, chains.scarf1, chains.tail);
  ink.weave(chains.cape);

  /* Every piece is a small grid. On cloth each corner also has a place along the chains. */
  var pos = [], uv = [], drawn = [], idx = [], follows = { hatB: 'head', skull: 'head', face: 'head', whiskR: 'head', whiskL: 'head', hatF: 'head', ears: 'head', collar: 'collar', collarback: 'collar', knot: 'collar', tail: 'tail' };
  var slides = { face: 1, whiskL: 0.6, whiskR: 0.2 }; /* how far each slides over the head */
  var pieces = D.parts.map(function (P) {
    var at = pos.length / 2, own = chains[P.name], slide = slides[P.name] || 0, pts = [], n = 0;
    ink.grid(P, D.sheet, D.cell, at, idx, function (x, y, u, v) {
      var q = { slide: slide * clamp((D.edge - x) / 260, 0.3, 1) }, i, s, t; /* less towards the far cheek, as on something round */
      if (P.c) { i = P.c[n * 2] / 1000 * (own.length - 1); s = P.c[n * 2 + 1] / 1000 * own[0].n; q.i = Math.min(own.length - 2, i | 0); q.f = i - q.i; q.s = Math.min(own[0].n - 1, s | 0); q.t = s - q.s; }
      else if (own) {
        var c = own[0], best = 1e12;
        for (s = 0; s < c.n; s++) {
          var a = c.p[s], b = c.p[s + 1], ex = b[0] - a[0], ey = b[1] - a[1]; t = clamp(((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey), 0, 1);
          var d = Math.pow(x - a[0] - t * ex, 2) + Math.pow(y - a[1] - t * ey, 2); if (d < best) { best = d; q.s = s; q.t = t; }
        }
        q.i = 0; q.f = 0;
      }
      if (P.name === 'skull' || P.name === 'ears') D.ears.forEach(function (e, k) { /* 0 where the ear meets the hat, 1 at its tip: the foot stays put, so nothing behind it is uncovered */
        var a = e[3][0], b = e[3][1], above = function (px, py) { return (px - a[0]) * (b[1] - a[1]) - (py - a[1]) * (b[0] - a[0]); }, up = above(x, y) / above(e[1][0], e[1][1]);
        var dx = e[1][0] - e[0][0], dy = e[1][1] - e[0][1], side = Math.abs((x - e[0][0]) * dy - (y - e[0][1]) * dx) / Math.hypot(dx, dy);
        if (up > 0 && side < e[2]) { q.ear = k; q.up = Math.min(1, up * (0.4 + 0.8 * up)); }
      });
      pos.push(x, y); uv.push(u, v); drawn.push(slide ? 1 : 0); pts.push(q); n++;
    });
    return { at: at, pts: pts, own: own, by: follows[P.name] || 'body' };
  });
  var rest = new Float32Array(pos), out = new Float32Array(pos);

  /* now, look: where the head points, -1 to 1 across and down; body follows it later and less */
  var now = 0, look = [0, 0], vel = [0, 0], body = [0, 0], bodyV = [0, 0], aim = [0, 0], held = -9, push = [0, 0], tip = [-1e4, -1e4], scrollV = 0, lastY = scrollY, ears = ink.ears(D.ears.map(function (e) { return e[1]; }), 0.26);

  function step(h) {
    now += h; var idle = now - held > 4, i;
    /* left alone, it looks out at one thing for a while, then at another */
    var tx = idle ? [-0.15, 0.55, -0.6, 0.2][Math.floor(now / 3.7) % 4] : aim[0], ty = idle ? [0.1, -0.25, 0.15, 0.45][Math.floor(now / 3.7) % 4] : aim[1];
    for (i = 0; i < 2; i++) {
      vel[i] += (((i ? ty : tx) - look[i]) * 60 - vel[i] * 14) * h; look[i] += vel[i] * h;
      bodyV[i] += ((look[i] - body[i]) * 22 - bodyV[i] * 9) * h; body[i] += bodyV[i] * h; push[i] *= Math.exp(-7 * h);
    }
    scrollV *= Math.exp(-6 * h);
    ears.step(h, idle ? 0 : 22 * look[0] - 5 * vel[0], 0, push, tip);
    var fx = -bodyV[0] * 1.6 - vel[0] * 0.25, fy = -vel[1] * 0.2 + scrollV, gust = 0.72 + 0.3 * Math.sin(now * 0.7) + 0.25 * Math.sin(now * 0.37 + 2);
    ink.swing(all, h, now, { gust: gust, x: fx, y: fy, push: push, tip: tip, wide: 60000, hold: 70, look: look[0] });
  }

  /* Tilting about a point, then moving. Returns a function that moves p. */
  function tilt(at, angle, dx, dy) {
    var c = Math.cos(angle), s = Math.sin(angle);
    return function (p) { var x = p[0] - at[0], y = p[1] - at[1]; p[0] = at[0] + x * c - y * s + dx; p[1] = at[1] + x * s + y * c + dy; };
  }
  function pose() {
    ink.hang(all);
    var nod = 0.012 * Math.sin(now * 0.8), breath = 0.006 * Math.sin(now * 1.7), p = [0, 0];
    var whole = tilt(D.seat, body[0] * 0.035, 0, 0), head = tilt(D.neck, look[0] * 0.14 + nod, look[0] * 12, look[1] * 9 + Math.abs(look[0]) * 12), ring = tilt(D.neck, look[0] * 0.055, look[0] * 4, look[1] * 2);
    pieces.forEach(function (P) {
      for (var i = 0; i < P.pts.length; i++) {
        var q = P.pts[i], k = (P.at + i) * 2, x = rest[k], y = rest[k + 1], dx = 0, dy = 0, ox, oy;
        if (P.own) for (var m = 0; m < (q.f ? 2 : 1); m++) {
          var c = P.own[q.i + m], w = m ? q.f : 1 - q.f, a = c.p[q.s], b = c.p[q.s + 1], a1 = c.q[q.s], b1 = c.q[q.s + 1], rx = a[0] + (b[0] - a[0]) * q.t, ry = a[1] + (b[1] - a[1]) * q.t, r = P.own.length > 1 ? 0 : a1[2] + (b1[2] - a1[2]) * q.t, cr = Math.cos(r), sr = Math.sin(r);
          ox = x - rx; oy = y - ry; dx += w * (a1[0] + (b1[0] - a1[0]) * q.t + ox * cr - oy * sr - x); dy += w * (a1[1] + (b1[1] - a1[1]) * q.t + ox * sr + oy * cr - y);
        }
        if (P.by === 'tail') { out[k] = x + dx; out[k + 1] = y + dy; continue; }
        p[0] = x + dx + q.slide * look[0] * (look[0] > 0 ? 18 : 36); p[1] = y + dy + q.slide * look[1] * 15;
        if (q.up) { var e = D.ears[q.ear], g = ears.bend[q.ear] * q.up * (q.ear ? 1 : -1); ox = x - e[0][0]; oy = y - e[0][1]; p[0] += ox * (Math.cos(g) - 1) - oy * Math.sin(g); p[1] += ox * Math.sin(g) + oy * (Math.cos(g) - 1); }
        if (P.by === 'head') head(p); else if (P.by === 'collar') ring(p);
        p[1] += (p[1] - D.seat[1]) * breath; whole(p); out[k] = p[0]; out[k + 1] = p[1];
      }
    });
  }

  /* n picks one of the redraws: each bends the lines of the face its own way, like the logos beside the text */
  var prog = ink.program(gl, 'attribute vec2 p,t;attribute float d;uniform vec2 r;varying vec2 v;varying float w;void main(){v=t;w=d;vec2 q=p/r*2.-1.;gl_Position=vec4(q.x,-q.y,0,1);}',
    'precision highp float;varying vec2 v;varying float w;uniform sampler2D s;uniform vec2 a;uniform float n;void main(){vec2 q=v*a,o=vec2(sin(q.y*.021+n*2.4)+.6*sin(q.x*.017+n*5.5)+.13*sin((q.x+q.y)*.10+n*9.),sin(q.x*.015+n*4.1)+.6*sin(q.y*.024+n*7.4)+.13*sin((q.x-q.y)*.09+n*6.));gl_FragColor=texture2D(s,v+w*2.2*o/a);}', ['p', 't', 'd']);
  if (!prog) return;
  gl.uniform2f(gl.getUniformLocation(prog, 'r'), W, H); gl.uniform2f(gl.getUniformLocation(prog, 'a'), D.sheet[0], D.sheet[1]); ink.attribute(gl, 1, 2, uv); ink.attribute(gl, 2, 1, drawn); ink.attribute(gl, 0, 2, out, gl.DYNAMIC_DRAW); ink.triangles(gl, idx);
  var redraw = gl.getUniformLocation(prog, 'n'), sheet = new Image(), rock = box.querySelector('img'), ready = false, complete = false, near = false, away = false; /* ready: the cat can be drawn; complete: cat and cliff are both in place; away: the opening screen is out of sight */
  function draw() { if (!ready) return; pose(); gl.uniform1f(redraw, Math.floor(now / 0.2) % 4); gl.bufferSubData(gl.ARRAY_BUFFER, 0, out); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0); }
  var size = ink.fit(canvas, W, H, function () { gl.viewport(0, 0, canvas.width, canvas.height); draw(); });
  var run = ink.loop(box, function () { return ready; }, function (h) { var n = Math.ceil(h * 120); for (var i = 0; i < n; i++) step(h / n); draw(); }, '30%');

  function show() {
    var on = complete && away; if (on === box.classList.contains('in')) return;
    box.classList.toggle('in', on); if (on) { scrollV = 1.6; } /* the cloth catches up with the jump */
  }
  function load() { /* nothing is fetched until the reader gets near, and never where there is no room for the cat */
    if (sheet.src || !box.clientWidth) return;
    sheet.src = box.dataset.sheet; rock.loading = 'eager';
    /* both pictures or neither: the cat never shows without its cliff, and if one of them fails the corner stays empty */
    Promise.all([sheet.decode(), rock.decode()]).then(function () {
      ink.texture(gl, sheet, true); ready = true; size();
      for (var i = 0; i < 120; i++) step(1 / 120); /* let the cloth settle out of sight */
      draw(); run();
      requestAnimationFrame(function () { requestAnimationFrame(function () { complete = ready; show(); }); }); /* by now the first drawing is on the canvas */
    }).catch(function () {});
  }
  new IntersectionObserver(function (e) { near = e[e.length - 1].isIntersecting; if (near) load(); }, { rootMargin: '30%' }).observe(box);
  new IntersectionObserver(function (e) { away = !e[e.length - 1].isIntersecting; show(); }, { rootMargin: '-4% 0px 0px' }).observe(hero);
  addEventListener('resize', function () { if (near) load(); if (ready) size(); });
  addEventListener('scroll', function () { scrollV = clamp(scrollV + (scrollY - lastY) * 0.012, -1.6, 1.6); lastY = scrollY; }, { passive: true });
  canvas.addEventListener('webglcontextlost', function () { ready = complete = false; box.classList.remove('in'); });
  if (!matchMedia('(hover: hover)').matches) return;
  var drag = ink.pusher(push);
  addEventListener('pointermove', function (e) {
    if (!near || !ready || e.pointerType !== 'mouse') return;
    var b = canvas.getBoundingClientRect(), z = W / b.width, x = (e.clientX - b.left) * z, y = (e.clientY - b.top) * z;
    aim = [clamp((x - D.face[0]) / z / (innerWidth * 0.38), -1, 1), clamp((y - D.face[1]) / z / (innerHeight * 0.45), -1, 1)]; held = now; tip = [x, y];
    drag.move(x, y, e.timeStamp);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', function () { held = now - 3; drag.end(); });
})();
