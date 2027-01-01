/* What the two cats have in common: cloth hanging on springy chains, and ears that follow the pointer. Lengths are in pixels of the drawing. */
(function () {
  var clamp = ink.clamp;
  function reach(at, tip, wide) { return Math.exp(-(Math.pow(at[0] - tip[0], 2) + Math.pow(at[1] - tip[1], 2)) / wide); } /* 1 under the pointer, fading out around it */

  /* A chain: segments that each swing on a spring, pulled along by the one before.
     p: its points at rest, q: where they are now and how far they have turned, a: how far each segment has swung, v: how fast.
     o: k stiffness, c damping, carry (how much a segment follows the one before), sway, speed, lag and phase of the wind, drag, max swing, look (how much it leans with the head). */
  ink.chain = function (pts, o) {
    var n = pts.length - 1, c = { p: pts, n: n, o: o, len: [], ang: [], a: new Float32Array(n), v: new Float32Array(n), q: pts.map(function (p) { return [p[0], p[1], 0]; }) };
    for (var i = 0; i < n; i++) { var dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1]; c.len.push(Math.hypot(dx, dy)); c.ang.push(Math.atan2(dy, dx)); }
    return c;
  };
  /* Chains side by side in one cloth: neighbouring folds hold on to each other, so it never bunches up. */
  ink.weave = function (chains) { chains.forEach(function (c, i) { c.near = [chains[i - 1], chains[i + 1]].filter(Boolean); }); };

  /* Moves the chains on by h seconds. air: gust (strength of the wind), x and y (the push of the whole body), push and tip (speed and place of the pointer),
     wide (how far around the pointer cloth is stirred), hold (how firmly folds hold on to each other), look (where the head points, across). */
  ink.swing = function (chains, h, now, air) {
    chains.forEach(function (c) {
      var o = c.o, up = 0;
      for (var s = 0; s < c.n; s++) {
        var g = (s + 1) / c.n, w = now * o.speed - s * o.lag - o.phase, wind = o.sway * air.gust * (0.35 + g) * (Math.sin(w) + 0.45 * Math.sin(w * 1.73 + 1)) + (o.look || 0) * air.look;
        var e = c.ang[s] + c.a[s], near = reach(c.q[s + 1], air.tip, air.wide), px = air.x + air.push[0] * near, py = air.y + air.push[1] * near, tug = 0;
        if (c.near) c.near.forEach(function (d) { tug += (d.a[s] - c.a[s]) * air.hold; });
        c.v[s] += (tug + o.k * (up * o.carry + wind * 0.55 - c.a[s]) + o.drag * g * 3 * clamp(Math.cos(e) * py - Math.sin(e) * px, -2.5, 2.5) - o.c * c.v[s]) * h;
        c.a[s] = clamp(c.a[s] + c.v[s] * h, -o.max, o.max); up = c.a[s];
      }
    });
  };
  /* Works out where the points of the chains are now. */
  ink.hang = function (chains) {
    chains.forEach(function (c) {
      for (var s = 0; s < c.n; s++) { var a = c.ang[s] + c.a[s]; c.q[s + 1][0] = c.q[s][0] + Math.cos(a) * c.len[s]; c.q[s + 1][1] = c.q[s][1] + Math.sin(a) * c.len[s]; c.q[s + 1][2] = s + 1 < c.n ? (c.a[s] + c.a[s + 1]) / 2 : c.a[s]; }
    });
  };

  /* Two ears on springs. They lean by `lean`, lag behind a turn of the head, flick when the pointer brushes past, and otherwise keep still.
     tips: where they end; most: how far they may bend. Returns { bend: [left, right], step }. */
  ink.ears = function (tips, most) {
    var bend = [0, 0], v = [0, 0];
    return { bend: bend, step: function (h, lean, turn, push, tip) {
      for (var i = 0; i < 2; i++) {
        v[i] += (-190 * bend[i] - 15 * v[i] + (i ? 1 : -1) * (lean + 70 * push[0] * reach(tips[i], tip, 50000)) - turn) * h; bend[i] = clamp(bend[i] + v[i] * h, -most, most);
      }
    } };
  };
})();
