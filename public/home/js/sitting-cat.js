/* The cat resting on the cliff beside the text. The rock is a plain picture; every moving piece comes from one sheet
   and is redrawn on a small canvas: scarf, cape and tail bend in the wind, the legs swing, the head follows the pointer.
   Pictures and numbers are made by hero-layout/sit (sit.py, comp.py, pack.py). */
(function () {
  var box = document.getElementById('sit'); if (!box) return;
  var canvas = box.querySelector('canvas'), g = canvas.getContext('2d'), sheet = new Image();
  var W = 1270, H = 950;
  /* piece: [x, y, width, height in the sheet, x, y in the drawing] */
  var PIECES = {
    head: [0, 0, 602, 418, 643, 8],
    tail: [0, 421, 481, 335, 386, 568],
    body: [0, 759, 729, 306, 493, 360],
    leg0: [732, 759, 107, 187, 1000, 582],
    scarf1: [0, 1068, 363, 181, 408, 389],
    leg1: [366, 1068, 169, 164, 876, 594],
    scarf0: [0, 1252, 522, 129, 246, 348],
    collarback: [525, 1252, 350, 103, 728, 353],
    collar: [0, 1384, 350, 92, 728, 364]
  };
  var NECK = [907, 399], KNOT = [763, 401], TAIL = [602, 655], HIP = [[1036, 630], [936, 645]], HEM = 700, STRIP = 3;
  var ready = false, near = false, k = 1, lookX = 0, lookY = 0, wantX = 0, wantY = 0;

  function piece(name, dx, dy) { var p = PIECES[name]; g.drawImage(sheet, p[0], p[1], p[2], p[3], p[4] + (dx || 0), p[5] + (dy || 0), p[2], p[3]); }
  function turned(name, at, angle, dx, dy) { g.save(); g.translate(at[0] + (dx || 0), at[1] + (dy || 0)); g.rotate(angle); g.translate(-at[0], -at[1]); piece(name); g.restore(); }
  /* Cloth: thin upright strips, each lifted a little; `lift` gets the distance from the fixed end, 0 to 1. */
  function cloth(name, from, dy, lift) {
    var p = PIECES[name], end = p[4], x, w, u;
    for (x = 0; x < p[2]; x += STRIP) {
      w = Math.min(STRIP, p[2] - x); u = Math.max(0, (from - p[4] - x) / (from - end));
      g.drawImage(sheet, p[0] + x, p[1], w, p[3], p[4] + x, p[5] + dy + (u ? lift(u) : 0), w + 0.6, p[3]);
    }
  }
  /* The tail hangs, so its strips lie flat and slide sideways. */
  function hang(name, from, slide) {
    var p = PIECES[name], y, h, u;
    for (y = 0; y < p[3]; y += STRIP) {
      h = Math.min(STRIP, p[3] - y); u = Math.max(0, (p[5] + y - from) / (p[5] + p[3] - from));
      g.drawImage(sheet, p[0], p[1] + y, p[2], h, p[4] + (u ? slide(u) : 0), p[5] + y, p[2], h + 0.6);
    }
  }
  function paint(s) {
    var gust = 1 + 0.35 * Math.sin(s * 0.43), breath = 1.6 * Math.sin(s * 1.5);
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
    hang('tail', TAIL[1], function (u) { return 20 * Math.pow(u, 1.5) * Math.sin(s * 1.15 - u * 1.6); });
    cloth('scarf0', KNOT[0], breath, function (u) { return 19 * gust * Math.pow(u, 1.2) * Math.sin(s * 2.7 - u * 6); });
    cloth('scarf1', KNOT[0], breath, function (u) { return 15 * gust * Math.pow(u, 1.2) * Math.sin(s * 2.7 - u * 5 - 1.1); });
    cloth('body', HEM, 0, function (u) { return 7 * gust * u * u * Math.sin(s * 2.7 - u * 3 + 0.6); });
    piece('collarback', 0, breath);
    turned('leg0', HIP[0], 0.022 * Math.sin(s * 1.5));
    turned('leg1', HIP[1], 0.075 * Math.sin(s * 1.5 + 1.2));
    turned('head', NECK, 0.014 * Math.sin(s * 0.75) + lookX * 0.045, lookX * 6, breath * 1.3 + lookY * 5);
    piece('collar', 0, breath);
  }
  /* Nothing is fetched until the reader gets near, and never where there is no room for the cat. */
  var size = ink.fit(canvas, W, H, function () { k = canvas.width / W; paint(0.6); });
  var run = ink.loop(box, function () { return ready; }, function (h, t) {
    var pull = 1 - Math.exp(-4.4 * h); lookX += (wantX - lookX) * pull; lookY += (wantY - lookY) * pull; paint(t / 1000);
  }, '30%');
  function load() {
    if (sheet.src || !box.clientWidth) return;
    sheet.src = box.dataset.sheet;
    sheet.decode().then(function () { ready = true; size(); box.classList.add('in'); run(); }, function () {});
  }
  new IntersectionObserver(function (e) { near = e[e.length - 1].isIntersecting; if (near) load(); }, { rootMargin: '30%' }).observe(box);
  addEventListener('resize', function () { if (near) load(); if (ready) size(); });
  if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', function (e) {
    if (!near || !ready) return;
    var b = box.getBoundingClientRect();
    wantX = ink.clamp((e.clientX - b.left - b.width * NECK[0] / W) / 500, -1, 1); wantY = ink.clamp((e.clientY - b.top - b.height * 0.3) / 400, -1, 1);
  }, { passive: true });
})();
