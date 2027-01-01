/* The old tree that lights the cat's cliff: a bent trunk with three paper lanterns hung from it.
   A flat puppet like the cat. The wood gives a little along one chain; every lantern swings from the place it is tied to, and its tassel trails behind.
   Lengths are in pixels of the drawing. Pictures and numbers (lamp.rig.js) are made by hero-layout/sit/lamp (lamp.py, comp.py, pack.py).
   The cat decides when it is fetched and shown: ink.lamp.load() and ink.lamp.show(on). */
(function () {
  var box = document.getElementById('lamp'), D = ink.rig.lamp, clamp = ink.clamp;
  if (!box || !D) return;
  var canvas = box.querySelector('canvas'), gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) return;
  var W = D.size[0], H = D.size[1];

  var wood = ink.chain(D.wood, { k: 50, c: 6, carry: 0.96, sway: 0.012, speed: 0.9, lag: 0.12, phase: 0, drag: 0.12, max: 0.05 });
  var hung = D.hung.map(function (p, i) { return ink.chain(p, { k: [11, 17, 20][i], c: [1.5, 1.7, 1.8][i], carry: 0.6, sway: 0.13, speed: [1.5, 1.9, 2.1][i], lag: 0.7, phase: i * 1.3, drag: [1.5, 2.1, 2.3][i], max: 0.5 }); });

  /* The nearest place on a line of points: which segment, how far along it, and how far away. */
  function nearest(line, x, y) {
    var best = { d: 1e12 };
    for (var s = 0; s < line.length - 1; s++) {
      var a = line[s], ex = line[s + 1][0] - a[0], ey = line[s + 1][1] - a[1], t = clamp(((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey), 0, 1), d = Math.pow(x - a[0] - t * ex, 2) + Math.pow(y - a[1] - t * ey, 2);
      if (d < best.d) best = { s: s, t: t, d: d };
    }
    return best;
  }
  /* Where a point sits on the wood. The low limb is not on the chain: it moves with the spot it grows from. */
  var root = nearest(D.wood, D.side[0][0], D.side[0][1]);
  function grown(x, y) { var q = nearest(D.wood, x, y); return nearest(D.side, x, y).d < q.d ? root : q; }
  function bent(q, x, y) {
    var a = wood.p[q.s], b = wood.p[q.s + 1], a1 = wood.q[q.s], b1 = wood.q[q.s + 1], t = q.t, r = a1[2] + (b1[2] - a1[2]) * t, c = Math.cos(r), s = Math.sin(r), ox = x - a[0] - (b[0] - a[0]) * t, oy = y - a[1] - (b[1] - a[1]) * t;
    return [a1[0] + (b1[0] - a1[0]) * t + ox * c - oy * s, a1[1] + (b1[1] - a1[1]) * t + ox * s + oy * c];
  }
  var ties = D.hung.map(function (p) { return grown(p[0][0], p[0][1]); });

  var pos = [], uv = [], idx = [];
  var pieces = D.parts.map(function (P) {
    var at = pos.length / 2, on = P.name === 'wood' ? null : +P.name.slice(4), pts = [];
    ink.grid(P, D.sheet, 30, at, idx, function (x, y, u, v) { pos.push(x, y); uv.push(u, v); pts.push(on === null ? grown(x, y) : clamp((y - D.hung[on][1][1]) / 24, 0, 1)); });
    return { at: at, on: on, pts: pts };
  });
  var rest = new Float32Array(pos), out = new Float32Array(pos);

  var now = 0, push = [0, 0], tip = [-1e4, -1e4], lift = 0, lastY = scrollY;
  function step(h) {
    now += h; push[0] *= Math.exp(-7 * h); push[1] *= Math.exp(-7 * h); lift *= Math.exp(-6 * h);
    var air = { gust: 0.72 + 0.3 * Math.sin(now * 0.7) + 0.25 * Math.sin(now * 0.37 + 2), x: lift, y: 0, push: push, tip: tip, wide: 45000, hold: 0, look: 0 }; /* the same gusts as the cat's scarf */
    ink.swing([wood], h, now, air); ink.swing(hung, h, now, air);
  }
  function pose() {
    ink.hang([wood]);
    hung.forEach(function (c, i) { var p = bent(ties[i], c.p[0][0], c.p[0][1]); c.q[0][0] = p[0]; c.q[0][1] = p[1]; });
    ink.hang(hung);
    pieces.forEach(function (P) {
      var c = hung[P.on], cos, sin, cos2, sin2;
      if (c) { cos = Math.cos(c.a[0]); sin = Math.sin(c.a[0]); cos2 = Math.cos(c.a[1]); sin2 = Math.sin(c.a[1]); }
      for (var i = 0; i < P.pts.length; i++) {
        var k = (P.at + i) * 2, x = rest[k], y = rest[k + 1], q = P.pts[i], p;
        if (!c) { p = bent(q, x, y); out[k] = p[0]; out[k + 1] = p[1]; continue; }
        /* paper stays stiff and turns about its string; below the knot the tassel turns about the knot */
        var ox = x - c.p[0][0], oy = y - c.p[0][1], tx = x - c.p[1][0], ty = y - c.p[1][1];
        out[k] = (1 - q) * (c.q[0][0] + ox * cos - oy * sin) + q * (c.q[1][0] + tx * cos2 - ty * sin2);
        out[k + 1] = (1 - q) * (c.q[0][1] + ox * sin + oy * cos) + q * (c.q[1][1] + tx * sin2 + ty * cos2);
      }
    });
  }

  var prog = ink.program(gl, 'attribute vec2 p,t;uniform vec2 r;varying vec2 v;void main(){v=t;vec2 q=p/r*2.-1.;gl_Position=vec4(q.x,-q.y,0,1);}', 'precision mediump float;varying vec2 v;uniform sampler2D s;void main(){gl_FragColor=texture2D(s,v);}', ['p', 't']);
  if (!prog) return;
  gl.uniform2f(gl.getUniformLocation(prog, 'r'), W, H); ink.attribute(gl, 1, 2, uv); ink.attribute(gl, 0, 2, out, gl.DYNAMIC_DRAW); ink.triangles(gl, idx);
  var ready = false, sheet = new Image(), loading;
  function draw() { if (!ready) return; pose(); gl.bufferSubData(gl.ARRAY_BUFFER, 0, out); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0); }
  var size = ink.fit(canvas, W, H, function () { gl.viewport(0, 0, canvas.width, canvas.height); draw(); });
  var run = ink.loop(box, function () { return ready; }, function (h) { var n = Math.ceil(h * 120); for (var i = 0; i < n; i++) step(h / n); draw(); }, '30%');

  ink.lamp = {
    /* Settles once the lamp can be drawn, or once it is clear that it cannot: the cat does not depend on it. */
    load: function () {
      if (loading) return loading;
      sheet.src = box.dataset.sheet;
      return loading = sheet.decode().then(function () { ink.texture(gl, sheet, true); ready = true; size(); for (var i = 0; i < 240; i++) step(1 / 120); draw(); run(); }).catch(function () {});
    },
    show: function (on) {
      on = on && ready; if (on === box.classList.contains('in')) return;
      box.classList.toggle('in', on); if (on) hung.forEach(function (c, i) { c.v[0] += [0.9, -1.3, 1.5][i]; }); /* the lanterns are still swinging when it arrives */
    }
  };
  addEventListener('resize', function () { if (ready) size(); });
  addEventListener('scroll', function () { lift = clamp(lift + (scrollY - lastY) * 0.004, -0.6, 0.6); lastY = scrollY; }, { passive: true });
  canvas.addEventListener('webglcontextlost', function () { ready = false; box.classList.remove('in'); });
  if (!matchMedia('(hover: hover)').matches) return;
  var drag = ink.pusher(push);
  addEventListener('pointermove', function (e) {
    if (!ready || e.pointerType !== 'mouse') return;
    var b = canvas.getBoundingClientRect(), z = W / b.width; tip = [(e.clientX - b.left) * z, (e.clientY - b.top) * z]; drag.move(tip[0], tip[1], e.timeStamp);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', drag.end);
})();
