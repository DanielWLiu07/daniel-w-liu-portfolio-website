/* The GitHub year under the links: one dab of ink a day, a column a week. Drawn from the copy saved in the page, then from a newer one if the site has it. */
(function () {
  var box = document.querySelector('.year'); if (!box) return;
  var plot = box.querySelector('.year-plot'), total = box.querySelector('.year-total'), key = box.querySelector('.year-key'), wide = 0;
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var data = { start: box.dataset.start, total: +box.dataset.total, levels: box.dataset.levels, counts: box.dataset.counts };

  /* A dab: a square put down by hand, never the same twice, but always the same for the same day. */
  function dab(x, y, size, n) {
    function r(k) { var v = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v) - 0.5; }
    var c = [], half = size / 2, turn = r(20) * 0.3, cos = Math.cos(turn), sin = Math.sin(turn);
    [[-1, -0.8], [-0.7, -1], [0.75, -1], [1, -0.7], [1, 0.75], [0.7, 1], [-0.75, 1], [-1, 0.7]].forEach(function (p, i) {
      var u = (p[0] + r(i) * 0.36) * half, v = (p[1] + r(i + 9) * 0.36) * half; c.push([x + half + u * cos - v * sin, y + half + u * sin + v * cos]);
    });
    var f = function (p, q) { return ((p[0] + q[0]) / 2).toFixed(1) + ' ' + ((p[1] + q[1]) / 2).toFixed(1); }, d = 'M' + f(c[7], c[0]);
    for (var i = 0; i < 8; i++) d += 'Q' + c[i][0].toFixed(1) + ' ' + c[i][1].toFixed(1) + ' ' + f(c[i], c[(i + 1) % 8]);
    return d + 'z';
  }
  /* Darker for busier, in four equal shares of the days worked, so one huge day doesn't wash out the rest. */
  function shades(counts) {
    var some = counts.filter(Number).map(Number).sort(function (a, b) { return a - b; });
    var cut = [0.25, 0.5, 0.75].map(function (q) { return some[Math.floor(some.length * q)]; });
    return counts.map(function (c) { c = +c; return !c ? 0 : 1 + (c > cut[0]) + (c > cut[1]) + (c > cut[2]); });
  }

  function draw() {
    var width = plot.clientWidth; if (!width) return; wide = width;
    var counts = data.counts.split(' '), first = new Date(data.start + 'T00:00:00Z'), lead = first.getUTCDay();
    var weeks = Math.ceil((lead + counts.length) / 7), left = 30, top = 18, step = (width - left) / weeks, cell = step * 0.84, shade = shades(counts), out = '', last = -1, at = -9;
    for (var i = 0; i < counts.length; i++) {
      var day = new Date(first.getTime() + i * 864e5), week = Math.floor((lead + i) / 7), row = (lead + i) % 7, month = day.getUTCMonth(), x = left + week * step;
      if (month !== last && row === 0) { var stays = new Date(day.getTime() + 14 * 864e5).getUTCMonth() === month; /* no label for a sliver of a month */
        if (stays && x - at > 21 && x < width - 20) { out += '<text x="' + x.toFixed(1) + '" y="10">' + MONTHS[month].slice(0, 3) + '</text>'; at = x; } last = month; }
      out += '<path class="l' + shade[i] + '" d="' + (shade[i] ? dab(x, top + row * step, cell, i + 1) : dab(x + cell * 0.2, top + row * step + cell * 0.2, cell * 0.6, i + 1)) + '"><title>' +
        (+counts[i] || 'No') + ' contribution' + (+counts[i] === 1 ? '' : 's') + ' on ' + MONTHS[month] + ' ' + day.getUTCDate() + '</title></path>';
    }
    [[1, 'Mon'], [3, 'Wed'], [5, 'Fri']].forEach(function (d) { out += '<text x="0" y="' + (top + d[0] * step + cell / 2 + 3.5).toFixed(1) + '">' + d[1] + '</text>'; });
    var tall = Math.ceil(top + 7 * step);
    plot.innerHTML = '<svg width="' + width + '" height="' + tall + '" viewBox="0 0 ' + width + ' ' + tall + '" aria-hidden="true">' + out + '</svg>';
    total.textContent = data.total.toLocaleString('en-US') + ' contributions in the last year';
  }

  key.innerHTML = 'Less <svg width="64" height="12" viewBox="0 0 64 12">' + [0, 1, 2, 3, 4].map(function (l) { return '<path class="l' + l + '" d="' + (l ? dab(2 + l * 13, 1.5, 9, l + 40) : dab(4, 3.5, 5.5, 40)) + '"/>'; }).join('') + '</svg> More';
  draw();
  if (window.ResizeObserver) new ResizeObserver(function () { if (Math.abs(plot.clientWidth - wide) >= 1) draw(); }).observe(plot);
  fetch('/api/contributions').then(function (r) { return r.ok ? r.json() : null; }).then(function (fresh) {
    if (fresh && fresh.levels && fresh.counts && fresh.levels.length === fresh.counts.split(' ').length) { data = fresh; draw(); }
  }).catch(function () {}); /* the saved copy stays */
})();
