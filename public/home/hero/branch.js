/* The blossom branch, rigged the same way as the cat (cat.js): cut-out pieces in one picture, moved live by joints on springs.
   The wood bends along a tree of chains (trunk > limbs > twigs), each pulled along by the one it grows from; every flower swings on its own joint.
   Lengths are in pixels of the 1100-wide drawing. Its numbers are in branch.rig.js. */
(function () {
  var box = document.getElementById('branch'), hero = document.getElementById('hero'), still = ink.still, clamp = ink.clamp;
  if (!box) return;
  var D = ink.rig.branch, ready; box.decode = function () { return ready; };
  function plain() { return ink.picture(box, box.dataset.plain); }
  var cv = document.createElement('canvas'), gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) { ready = plain(); return; }
  var PAD = 44, PW = D.pic[0], PH = D.pic[1], R = [-PAD, -PAD, PW + 2 * PAD, PH + 2 * PAD];
  cv.style.cssText = 'position:absolute;left:' + R[0] / PW * 100 + '%;top:' + R[1] / PH * 100 + '%;width:' + R[2] / PW * 100 + '%;height:' + R[3] / PH * 100 + '%';
  box.appendChild(cv);

  /* stiffness, damping, carry (how much it follows its parent), sway, speed, lag, drag, most it may turn */
  var feel = { trunk: [60, 7, 0.9, 0.008, 1.0, 0.25, 0.10, 0.05], limb: [44, 6, 0.95, 0.024, 1.25, 0.35, 0.35, 0.12], hook: [40, 5, 0.95, 0.04, 1.7, 0.4, 0.6, 0.16], up: [46, 6, 0.95, 0.024, 1.15, 0.35, 0.35, 0.12], stems: [40, 5, 0.97, 0.03, 1.6, 0.3, 0.45, 0.14],
    low: [40, 5, 0.95, 0.04, 1.6, 0.4, 0.5, 0.16], drop: [32, 4, 0.95, 0.06, 1.5, 0.4, 0.8, 0.22], side: [56, 7, 0.9, 0.012, 1.1, 0.3, 0.2, 0.08], far: [46, 6, 0.95, 0.018, 1.2, 0.3, 0.3, 0.1], fork: [50, 6, 0.95, 0.014, 1.3, 0.3, 0.25, 0.1] };
  /* a bone: [chain, segment], its turn a, its speed v, and where its two ends are now */
  var bones = [], byName = {};
  function bone(p, q, up, o, s, n, phase) { var b = { p: p, q: q, up: up, o: o, g: (s + 1) / n, s: s, phase: phase, a: 0, v: 0, x: p[0], y: p[1], mx: (p[0] + q[0]) / 2, my: (p[1] + q[1]) / 2 }; b.i = bones.length; bones.push(b); return b; }
  D.chains.forEach(function (c, ci) {
    var pts = c[3], n = pts.length - 1, last = c[1] === null ? null : byName[c[1]][Math.max(0, c[2] - 1)]; byName[c[0]] = [];
    for (var s = 0; s < n; s++) { last = bone(pts[s], pts[s + 1], last, feel[c[0]], s, n, ci * 0.8); byName[c[0]].push(last); }
  });
  var woodCount = bones.length, flowers = {};
  D.flowers.forEach(function (f, i) { flowers[f[0]] = bone(f[3], f[4], byName[f[1]][Math.max(0, f[2] - 1)], [36, 4.2, 1, 0.06 * f[5], 2.1 + (i * 0.37 % 0.7), 0, 0.9 * f[5], 0.26], 0, 1, i * 1.7); });

  /* Every point of every piece remembers its three nearest bones and how much each owns it; the graphics card does the moving. */
  var pos = [], own = [], amt = [], idx = [];
  D.parts.forEach(function (P) {
    var list = P.own.length ? P.own.map(function (n) { return flowers[n]; }) : bones.slice(0, woodCount);
    ink.grid(P, D.size, P.own.length ? 26 : 15, pos.length / 4, idx, function (x, y, u, v) {
      pos.push(x, y, u, v);
      var w = list.map(function (b) {
        if (P.own.length) return [b.i, Math.pow(Math.pow(x - b.q[0], 2) + Math.pow(y - b.q[1], 2) + 300, -2.2)];
        var ex = b.q[0] - b.p[0], ey = b.q[1] - b.p[1], f = clamp(((x - b.p[0]) * ex + (y - b.p[1]) * ey) / (ex * ex + ey * ey), 0, 1);
        return [b.i, Math.pow(Math.pow(x - b.p[0] - f * ex, 2) + Math.pow(y - b.p[1] - f * ey, 2) + 90, -2)];
      }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 3), sum = 0;
      while (w.length < 3) w.push([w[0][0], 0]);
      w.forEach(function (q) { sum += q[1]; }); w.forEach(function (q) { own.push(q[0]); amt.push(q[1] / sum); });
    });
  });

  var now = 0, push = [0, 0], tip = [-1e4, -1e4], scrollV = 0, lastY = scrollY, mats = new Float32Array(bones.length * 4);
  function step(h) {
    now += h; push[0] *= Math.exp(-7 * h); push[1] *= Math.exp(-7 * h); scrollV *= Math.exp(-6 * h);
    var gust = 0.72 + 0.28 * Math.sin(now * 0.7) + 0.25 * Math.sin(now * 0.37 + 2);   /* the same gusts as the cat's cape */
    for (var i = 0; i < bones.length; i++) {
      var b = bones[i], o = b.o, w = now * o[4] - b.s * o[5] - b.phase, wind = o[3] * gust * (0.35 + b.g) * (Math.sin(w) + 0.45 * Math.sin(w * 1.73 + 1));
      var near = Math.exp(-(Math.pow(b.x - tip[0], 2) + Math.pow(b.y - tip[1], 2)) / 26000), e = Math.atan2(b.q[1] - b.p[1], b.q[0] - b.p[0]) + b.a, px = push[0] * near, py = push[1] * near + scrollV;
      b.v += (o[0] * ((b.up ? b.up.a * o[2] : 0) + wind - b.a) + o[6] * b.g * 6 * clamp(Math.cos(e) * py - Math.sin(e) * px, -2.5, 2.5) - o[1] * b.v) * h;
      b.a = clamp(b.a + b.v * h, -o[7], o[7]);
    }
  }
  function pose() {
    for (var i = 0; i < bones.length; i++) {
      var b = bones[i], u = b.up, c = Math.cos(b.a), s = Math.sin(b.a), x = b.p[0], y = b.p[1];
      if (u) { var k = u.i * 4; x = mats[k] * b.p[0] - mats[k + 1] * b.p[1] + mats[k + 2]; y = mats[k + 1] * b.p[0] + mats[k] * b.p[1] + mats[k + 3]; }
      k = i * 4; mats[k] = c; mats[k + 1] = s; mats[k + 2] = x - c * b.p[0] + s * b.p[1]; mats[k + 3] = y - s * b.p[0] - c * b.p[1];
      b.x = c * b.mx - s * b.my + mats[k + 2]; b.y = s * b.mx + c * b.my + mats[k + 3];
    }
  }

  var prog = ink.program(gl,
    'attribute vec4 p;attribute vec3 o,w;uniform vec4 r,m[' + bones.length + '];varying vec2 v;vec2 f(float i){vec4 b=m[int(i+.5)];return vec2(b.x*p.x-b.y*p.y,b.y*p.x+b.x*p.y)+b.zw;}void main(){v=p.zw;vec2 q=(f(o.x)*w.x+f(o.y)*w.y+f(o.z)*w.z-r.xy)/r.zw*2.-1.;gl_Position=vec4(q.x,-q.y,0,1);}',
    'precision mediump float;varying vec2 v;uniform sampler2D s;void main(){gl_FragColor=texture2D(s,v);}', ['p', 'o', 'w']);
  if (!prog) { ready = plain(); return; }
  gl.uniform4fv(gl.getUniformLocation(prog, 'r'), R); var um = gl.getUniformLocation(prog, 'm[0]');
  ink.attribute(gl, 0, 4, pos); ink.attribute(gl, 1, 3, own); ink.attribute(gl, 2, 3, amt); ink.triangles(gl, idx);

  var loaded = false;
  function draw() { if (!loaded) return; pose(); gl.uniform4fv(um, mats); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0); }
  var size = ink.fit(cv, R[2], R[3], function () { gl.viewport(0, 0, cv.width, cv.height); draw(); });
  var run = ink.loop(hero, function () { return loaded; }, function (h) {
    if (hero.classList.contains('wait')) return;
    var n = Math.ceil(h * 90); for (var i = 0; i < n; i++) step(h / n); draw();
  });

  var pic = new Image(); pic.src = '/home/hero/branch-parts.webp?v=' + D.v;
  ready = pic.decode().then(function () {
    ink.texture(gl, pic);
    loaded = true; size(); draw(); run();
  }).catch(plain);
  cv.addEventListener('webglcontextlost', function () { loaded = false; plain(); });
  new ResizeObserver(size).observe(cv); hero.addEventListener('easeoff', size);
  still.addEventListener('change', function () { bones.forEach(function (b) { b.a = b.v = 0; }); draw(); run(); });
  addEventListener('scroll', function () { scrollV = clamp(scrollV + (scrollY - lastY) * 0.012, -1.2, 1.2); lastY = scrollY; }, { passive: true });
  var drag = ink.pusher(push);
  hero.addEventListener('pointermove', function (e) {
    var b = cv.getBoundingClientRect(), z = R[2] / b.width, x = (e.clientX - b.left) * z + R[0], y = (e.clientY - b.top) * z + R[1]; tip = [x, y];
    drag.move(x, y, e.timeStamp);
  });
  hero.addEventListener('pointerleave', drag.end);
})();
