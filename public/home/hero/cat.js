/* The cat samurai: nine ink cut-outs in one picture, bent live by bones.
   Head and body tip towards the pointer as solid pieces; cape, scarf and tail hang on springy chains.
   Lengths are in pixels of the original 3840-wide drawing. Its numbers are in cat.rig.js. */
(function () {
  var box = document.getElementById('cat'), hero = document.getElementById('hero'), still = ink.still, clamp = ink.clamp;
  if (!box) return;
  var D = ink.rig.cat, T = ink.rig.turn; /* T: drawings of the head coming round, back to face */
  var ready; box.decode = function () { return ready; };
  function plain() { return ink.picture(box, box.dataset.plain); }
  var cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) { ready = plain(); return; }
  box.appendChild(cv);

  var R = D.region, B = D.bones, neck = B.neck, feet = B.feet;

  /* A chain: segments that each swing on a spring, pulled along by the one before. */
  function Chain(pts, o) {
    var n = pts.length - 1, c = { p: pts, n: n, o: o, len: [], ang: [], a: new Float32Array(n), v: new Float32Array(n), q: [] };
    for (var i = 0; i < n; i++) { var dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1]; c.len.push(Math.hypot(dx, dy)); c.ang.push(Math.atan2(dy, dx)); }
    for (i = 0; i <= n; i++) c.q.push([pts[i][0], pts[i][1], 0]);
    return c;
  }
  var wing = [0.3, 0.4, 0.62, 0.9, 1], chains = {
    cape: B.cape.map(function (p, i) { return Chain(p, { k: 46, c: 7.5, carry: 0.8, sway: 0.125 * wing[i], speed: 2.1, lag: 0.75, phase: i * 0.6, drag: 5 * wing[i], max: 0.5 }); }),
    scarf0: [Chain(B.scarf0, { k: 52, c: 6, carry: 0.82, sway: 0.17, speed: 3.3, lag: 0.95, phase: 0, drag: 8, max: 0.75 })],
    scarf1: [Chain(B.scarf1, { k: 46, c: 6, carry: 0.82, sway: 0.18, speed: 2.9, lag: 0.9, phase: 1.9, drag: 8, max: 0.75 })],
    tail: [Chain(B.tail, { k: 30, c: 7, carry: 0.93, sway: 0.06, speed: 1.25, lag: 0.45, phase: 0.6, drag: 3, max: 0.7, look: 0.05 })]
  }, all = [].concat(chains.cape, chains.scarf0, chains.scarf1, chains.tail);

  /* Every piece is a small grid; a point remembers where it sits along each chain and how much that chain owns it. */
  var pos = [], uv = [], idx = [], pieces = D.parts.map(function (P) {
    var at = pos.length / 2, cs = chains[P.name] || [], bind = [], first = idx.length;
    ink.grid(P, D.size, 24, at, idx, function (x, y, u, v) {
      var sum = 0; pos.push(x, y); uv.push(u, v);
      var own = cs.map(function (c) {
        var best = 1e12, g, t;
        for (var s = 0; s < c.n; s++) {
          var a = c.p[s], b = c.p[s + 1], ex = b[0] - a[0], ey = b[1] - a[1], f = clamp(((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey), 0, 1);
          var d = Math.pow(x - a[0] - f * ex, 2) + Math.pow(y - a[1] - f * ey, 2); if (d < best) { best = d; g = s; t = f; }
        }
        var w = Math.pow(best + 700, -1.6), p = c.p[g], q = c.p[g + 1]; sum += w;
        return [c, g, t, x - p[0] - t * (q[0] - p[0]), y - p[1] - t * (q[1] - p[1]), w];
      });
      own.forEach(function (o) { o[5] /= sum; }); bind.push(own);
    });
    return { name: P.name, at: at, bind: bind, from: first, to: idx.length };
  });
  /* One spare rectangle, after all the pieces, shows whichever drawing of the turning head is up. */
  var turnAt = pos.length / 2, turnIdx = idx.length, head = pieces.filter(function (P) { return P.name === 'head'; })[0];
  pos.push(0, 0, 0, 0, 0, 0, 0, 0); uv.push(0, 0, 0, 0, 0, 0, 0, 0); idx.push(turnAt, turnAt + 1, turnAt + 2, turnAt + 1, turnAt + 3, turnAt + 2);
  chains.cape.forEach(function (c, i) { c.near = [chains.cape[i - 1], chains.cape[i + 1]].filter(Boolean); });
  var rest = new Float32Array(pos), out = new Float32Array(pos);

  var now = 0, look = [0, 0], vel = [0, 0], aim = [0, 0], held = -9, push = [0, 0], tip = [-1e4, -1e4], rock = 0, rockV = 0, scrollV = 0, lastY = scrollY;
  var back = false, glance = -9, left = -9, round = 0, shown = 0, turnTex = null, partsTex = null; /* round: 0 faces the mountains, 1 faces you */

  function ease(t) { return t * t * t * (t * (6 * t - 15) + 10); }
  function step(h) {
    now += h; var idle = now - held > 2.5, tx = idle ? 0.42 * Math.sin(now * 0.53) + 0.15 * Math.sin(now * 1.31) : aim[0], ty = idle ? 0.22 * Math.sin(now * 0.41 + 1) : aim[1];
    for (var i = 0; i < 2; i++) { vel[i] += ((i ? ty : tx) - look[i]) * 38 * h - vel[i] * 9.5 * h; look[i] += vel[i] * h; push[i] *= Math.exp(-7 * h); }
    scrollV *= Math.exp(-6 * h);
    var want = turnTex && (back || now - left < 0.25 || now < glance) ? 1 : 0, was = ease(round); round = clamp(round + (want ? h / 0.12 : -h / 0.12), 0, 1); var spin = (ease(round) - was) / h;
    var fx = -vel[0] * 0.75 + spin * -0.03, fy = -vel[1] * 0.3 + scrollV, gust = 0.72 + 0.28 * Math.sin(now * 0.7) + 0.25 * Math.sin(now * 0.37 + 2);
    all.forEach(function (c) {
      var o = c.o, up = 0;
      for (var s = 0; s < c.n; s++) {
        var g = (s + 1) / c.n, w = now * o.speed - s * o.lag - o.phase, wind = o.sway * gust * (0.35 + g) * (Math.sin(w) + 0.45 * Math.sin(w * 1.73 + 1)) + (o.look ? o.look * look[0] : 0);
        var e = c.ang[s] + c.a[s], q = c.q[s + 1], near = Math.exp(-(Math.pow(q[0] - tip[0], 2) + Math.pow(q[1] - tip[1], 2)) / 45000), px = fx + push[0] * near, py = fy + push[1] * near;
        /* neighbouring folds hold on to each other, so the cloth never bunches up */
        var tug = 0; if (c.near) { c.near.forEach(function (d) { tug += d.a[s] - c.a[s]; }); tug *= 60; }
        c.v[s] += (tug + o.k * (up * o.carry + wind * 0.55 - c.a[s]) + o.drag * g * 3 * clamp(Math.cos(e) * py - Math.sin(e) * px, -2.5, 2.5) - o.c * c.v[s]) * h;
        c.a[s] = clamp(c.a[s] + c.v[s] * h, -o.max, o.max); up = c.a[s];
      }
    });
    rockV += (-60 * rock - 6 * rockV - vel[0] * 1.2) * h; rock += rockV * h;
  }

  function pose() {
    all.forEach(function (c) {
      for (var s = 0; s < c.n; s++) { var a = c.ang[s] + c.a[s]; c.q[s + 1][0] = c.q[s][0] + Math.cos(a) * c.len[s]; c.q[s + 1][1] = c.q[s][1] + Math.sin(a) * c.len[s]; c.q[s + 1][2] = s + 1 < c.n ? (c.a[s] + c.a[s + 1]) / 2 : c.a[s]; }
    });
    /* Solid parts only turn and move, never bend: the whole cat tips about its feet, the head tips about the neck. */
    var lx = look[0], ly = look[1], lean = lx * 0.115, cl = Math.cos(lean), sl = Math.sin(lean), turn = lx * 0.12, ct = Math.cos(turn), st = Math.sin(turn), mid = B.sword[1], cr = Math.cos(rock * 0.35), sr = Math.sin(rock * 0.35), breath = Math.sin(now * 2) * 3,
      wrap = turn * 0.45, cw = Math.cos(wrap), sw = Math.sin(wrap), sink = (7 + 9 * Math.abs(lx) + 4 * ly) * (1 - 0.8 * ease(round)); /* the chin stays tucked into the scarf, deeper the more the head tips */
    pieces.forEach(function (P) {
      for (var i = 0; i < P.bind.length; i++) {
        var k = (P.at + i) * 2, x = rest[k], y = rest[k + 1], own = P.bind[i], dx, dy;
        if (own.length) {
          var sx = 0, sy = 0;
          for (var m = 0; m < own.length; m++) { var o = own[m], a = o[0].q[o[1]], b = o[0].q[o[1] + 1], t = o[2], r = a[2] + (b[2] - a[2]) * t, c = Math.cos(r), s = Math.sin(r); sx += o[5] * (a[0] + (b[0] - a[0]) * t + o[3] * c - o[4] * s); sy += o[5] * (a[1] + (b[1] - a[1]) * t + o[3] * s + o[4] * c); }
          x = sx; y = sy;
        } else if (P.name === 'head') { dx = x - neck[0]; dy = y - neck[1]; x = neck[0] + dx * ct - dy * st + lx * 14; y = neck[1] + dx * st + dy * ct + sink - breath * 0.6; }
        else if (/^(collar|knot)/.test(P.name)) { dx = x - neck[0]; dy = y - neck[1]; x = neck[0] + dx * cw - dy * sw + lx * 4; y = neck[1] + dx * sw + dy * cw; } /* the scarf's ring goes part of the way with the head */
        else if (P.name === 'sword') { dx = x - mid[0]; dy = y - mid[1]; x = mid[0] + dx * cr - dy * sr; y = mid[1] + dx * sr + dy * cr; }
        dx = x - feet[0]; dy = y - feet[1]; out[k] = feet[0] + dx * cl - dy * sl; out[k + 1] = feet[1] + dx * sl + dy * cl;
      }
    });
    if (!shown) return;
    var F = T.f[shown - 1];
    for (var i = 0; i < 4; i++) {
      var hx = F[0] + (i & 1) * F[2] - neck[0], hy = F[1] + (i >> 1) * F[3] - neck[1], k = (turnAt + i) * 2, x = neck[0] + hx * ct - hy * st + lx * 14 - feet[0], y = neck[1] + hx * st + hy * ct + sink - breath * 0.6 - feet[1];
      out[k] = feet[0] + x * cl - y * sl; out[k + 1] = feet[1] + x * sl + y * cl;
    }
  }

  var prog = ink.program(gl,
    'attribute vec2 p,t;uniform vec4 r;varying vec2 v;void main(){v=t;vec2 q=(p-r.xy)/r.zw*2.-1.;gl_Position=vec4(q.x,-q.y,0,1);}',
    'precision highp float;varying vec2 v;uniform sampler2D s;void main(){gl_FragColor=texture2D(s,v);}', ['p', 't']);
  if (!prog) { ready = plain(); return; }
  gl.uniform4fv(gl.getUniformLocation(prog, 'r'), R);
  var uvBuf = ink.attribute(gl, 1, 2, uv), posBuf = ink.attribute(gl, 0, 2, out, gl.DYNAMIC_DRAW); ink.triangles(gl, idx);
  var loaded = false;
  function some(a, b) { if (b > a) gl.drawElements(gl.TRIANGLES, b - a, gl.UNSIGNED_SHORT, a * 2); }
  function pick() { /* choose the drawing for this moment and point the spare rectangle at it */
    var n = turnTex ? Math.round(round * T.f.length) : 0; if (n === shown) return; shown = n; if (!n) return;
    var F = T.f[n - 1], u = F[4] / T.size[0], v = F[5] / T.size[1], w = F[6] / T.size[0], h = F[7] / T.size[1];
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf); gl.bufferSubData(gl.ARRAY_BUFFER, turnAt * 8, new Float32Array([u, v, u + w, v, u, v + h, u + w, v + h])); gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
  }
  function draw() { if (!loaded) return; pick(); pose(); gl.bufferSubData(gl.ARRAY_BUFFER, 0, out); gl.clear(gl.COLOR_BUFFER_BIT);
    if (!shown) { some(0, turnIdx); return; }
    some(0, head.from); gl.bindTexture(gl.TEXTURE_2D, turnTex); some(turnIdx, turnIdx + 6); gl.bindTexture(gl.TEXTURE_2D, partsTex); some(head.to, turnIdx);
  }
  var size = ink.fit(cv, R[2], R[3], function () { gl.viewport(0, 0, cv.width, cv.height); draw(); });
  var run = ink.loop(hero, function () { return loaded; }, function (h) {
    if (hero.classList.contains('wait')) return;
    var n = Math.ceil(h * 120); for (var i = 0; i < n; i++) step(h / n); draw();
  });

  function faces() { /* the turning drawings wait until the opening has settled */
    if (!T || still.matches || !loaded) return;
    var i = new Image(); i.src = '/home/hero/cat-turn.webp?v=' + T.v;
    i.decode().then(function () { if (!loaded) return; var t = ink.texture(gl, i, true); gl.bindTexture(gl.TEXTURE_2D, partsTex); turnTex = t; }).catch(function () {});
  }
  var pic = new Image(); pic.src = '/home/hero/cat-parts.webp?v=' + D.v;
  ready = pic.decode().then(function () {
    partsTex = ink.texture(gl, pic, true); loaded = true; size(); draw(); run(); setTimeout(faces, 3500);
  }).catch(plain);
  cv.addEventListener('webglcontextlost', function () { loaded = false; plain(); });
  new ResizeObserver(size).observe(cv); hero.addEventListener('easeoff', size);
  still.addEventListener('change', function () { all.forEach(function (c) { c.a.fill(0); c.v.fill(0); }); look = [0, 0]; round = 0; draw(); run(); });
  addEventListener('scroll', function () { scrollV = clamp(scrollV + (scrollY - lastY) * 0.02, -1.6, 1.6); lastY = scrollY; }, { passive: true });
  var drag = ink.pusher(push);
  function over(x, y) { return Math.pow((x - neck[0]) / 420, 2) + Math.pow((y - neck[1] - 10) / 520, 2); } /* under 1: on the cat */
  function follow(e) {
    var b = cv.getBoundingClientRect(), z = R[2] / b.width, x = (e.clientX - b.left) * z + R[0], y = (e.clientY - b.top) * z + R[1];
    aim = [clamp((e.clientX - b.left - (neck[0] - R[0]) / z) / (innerWidth * 0.42), -1, 1), clamp((e.clientY - b.top - (neck[1] - 200 - R[1]) / z) / (innerHeight * 0.45), -1, 1)];
    held = e.pointerType === 'mouse' ? 1e9 : now; tip = [x, y];
    /* pointer over the cat, or low and to the left of it: it looks back over its shoulder (and keeps looking until the pointer is clearly off it). On a phone, a tap on the cat does it. */
    if (e.pointerType === 'mouse') { var b0 = back; back = over(x, y) < (back ? 1.25 : 1) || (back ? aim[0] < 0.06 && aim[1] > 0.02 : aim[0] < -0.04 && aim[1] > 0.16); if (b0 && !back) left = now; }
    else if (e.type === 'pointerdown' && over(x, y) < 1) glance = now + 2.4;
    drag.move(x, y, e.timeStamp);
  }
  hero.addEventListener('pointermove', follow); hero.addEventListener('pointerdown', follow);
  hero.addEventListener('pointerleave', function () { held = now - 1.5; drag.end(); if (back) left = now; back = false; });
})();
