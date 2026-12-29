/* Drawings come alive under the pointer: each flips between slightly different redraws of itself, like hand-drawn animation.
   The redraws are made here from the drawing's own outline, so they stay sharp and nothing extra is downloaded. */
(function () {
  if (!matchMedia('(hover: hover)').matches) return;
  var COUNT = 4, ALIVE = 'main a, .rows p, .item, .card, main h2, .intro li, img.name';
  var sprite = document.getElementById('sprite'), made = {}, on = null, timer = 0, turn = 0, lettering = [];

  /* Moves every point of an outline by a smooth field, so lines bend but never break. */
  function wobble(d, box, size, n) {
    if (/[HVCSQTA]/i.test(d)) return d;
    var a = size * 0.0125, f = 6.283 / size, seed = n * 2.4, tilt = [-0.045, 0.035, -0.015, 0.055][n - 1];
    var cx = box.x + box.width / 2, cy = box.y + box.height / 2, x = 0, y = 0, cmd = 'M';
    return d.replace(/([MLlz])|(-?[\d.]+)[ ,]?(-?[\d.]+)/g, function (m, c, u, v) {
      if (c) { cmd = c; return c === 'z' || c === 'M' ? c : ''; }
      if (cmd === 'l') { x += +u; y += +v; } else { x = +u; y = +v; }
      var X = x + a * (Math.sin(y * f * 2.1 + seed) + 0.8 * Math.sin(x * f * 3.7 + seed * 2.3) + 0.2 * Math.sin((x + y) * f * 8 + seed * 5));
      var Y = y + a * (Math.sin(x * f * 2.3 + seed * 1.7) + 0.8 * Math.sin(y * f * 3.3 + seed * 3.1) + 0.2 * Math.sin((x - y) * f * 7 + seed * 4));
      return (X - (Y - cy) * tilt).toFixed(2) + ',' + (Y + (X - cx) * tilt).toFixed(2) + ' ';
    });
  }
  function redraws(id) {
    if (made[id]) return; made[id] = true;
    var from = document.getElementById(id), box = from.viewBox.baseVal, size = Math.max(box.width, box.height);
    for (var i = 1; i <= COUNT; i++) {
      var to = from.cloneNode(true); to.id = id + '-' + i;
      to.querySelectorAll('path').forEach(function (p) { p.setAttribute('d', wobble(p.getAttribute('d'), box, size, i)); });
      sprite.appendChild(to);
    }
  }

  /* The lettering to wobble. On a job or a project that is its whole top line; descriptions keep still, to stay easy to read. */
  function words(el) {
    if (el.matches('img, .intro li')) return [];
    if (el.matches('h2')) return [el];
    if (el.matches('.rows p')) return [].slice.call(el.children);
    var whole = el.matches('.item, .card'), home = whole ? (el.querySelector('.what a') || el.querySelector('.what')) : el;
    if (home && !home.dataset.words) {
      home.dataset.words = 1;
      [].slice.call(home.childNodes).forEach(function (n) {
        if (n.nodeType !== 3 || !n.data.trim()) return;
        var w = document.createElement('span'); w.className = 'word'; n.replaceWith(w); w.appendChild(n);
      });
    }
    return [].slice.call(home ? home.querySelectorAll('.word') : []).concat(whole ? [].slice.call(el.querySelectorAll('.head .role, .when:not(.desc .when)')) : []);
  }

  function show(i) { /* 0 is the drawing as it was */
    lettering.forEach(function (w) { w.style.filter = i ? 'url(#words-' + (1 + i % 3) + ')' : ''; });
    on.querySelectorAll('svg > use').forEach(function (u) {
      var id = u.dataset.id || (u.dataset.id = u.getAttribute('href').slice(1)); if (i) redraws(id);
      u.setAttribute('href', '#' + id + (i ? '-' + i : ''));
    });
    if (on.matches('img')) on.style.filter = i ? 'url(#redraw-' + (1 + i % 3) + ')' : '';
  }
  function stop() { if (!on) return; clearInterval(timer); show(0); on = null; }
  document.addEventListener('pointerover', function (e) {
    var el = e.pointerType === 'mouse' && !ink.still.matches && e.target.closest(ALIVE); if (el === on) return;
    stop(); if (!el) return;
    on = el; lettering = words(el); turn = 1; show(1);
    timer = setInterval(function () { turn = turn % COUNT + 1; show(turn); }, 280);
  });
  document.documentElement.addEventListener('pointerleave', stop);
})();
