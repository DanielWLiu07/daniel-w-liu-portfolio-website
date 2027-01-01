/* Section list: underlines the section being read. */
(function () {
  var nav = document.getElementById('legend'), stroke = nav.querySelector('svg:not(.out)'), still = ink.still;
  var links = [].slice.call(nav.querySelectorAll('a[href^="#"]')), heads = links.map(function (a) { return document.getElementById(a.hash.slice(1)); });

  /* The underline is one stroke on a spring: it keeps its speed when the section changes mid-way, stretches to each word, and thickens a little while it flies.
     now: place x, y and width w, with speeds v (down) and u (wider). */
  var now = null, aim = null, running = 0, last = 0;
  function put() {
    var fast = Math.min(1, Math.abs(now.v) / 1500);
    stroke.style.transform = 'translate(' + now.x + 'px,' + now.y + 'px) scale(' + now.w / (stroke.clientWidth || 96) + ',' + (1 + fast * 0.9) + ')';
  }
  function step(t) {
    var h = Math.min(0.032, (t - last) / 1000 || 0.016) / 4; last = t;
    for (var k = 0; k < 4; k++) {
      now.v += (700 * (aim.y - now.y) - 42 * now.v) * h; now.y += now.v * h;
      now.u += (700 * (aim.w - now.w) - 45 * now.u) * h; now.w += now.u * h;
    }
    var there = Math.abs(aim.y - now.y) + Math.abs(aim.w - now.w) < 0.15 && Math.abs(now.v) + Math.abs(now.u) < 4;
    if (there) { now.y = aim.y; now.w = aim.w; now.v = now.u = 0; }
    running = there ? 0 : requestAnimationFrame(step);
    put();
  }
  function glide(at) {
    if (at < 0 || !nav.offsetWidth) { nav.classList.remove('on'); return; }
    var a = links[at], word = a.querySelector('.word');
    aim = { x: a.offsetLeft + word.offsetLeft - 3, y: a.offsetTop + a.offsetHeight - 7, w: word.offsetWidth + 14 };
    if (!now || !nav.classList.contains('on') || still.matches) {
      now = { x: aim.x, y: aim.y, w: aim.w, v: 0, u: 0 }; nav.classList.add('on'); put(); return;
    }
    now.x = aim.x; if (!running) { last = performance.now(); running = requestAnimationFrame(step); }
  }

  /* The page pans left from the projects on (rail.css). A gap between the two lines keeps it from flickering back and forth. */
  var page = nav.parentNode, works = document.getElementById('projects'), panned = false; page.classList.add('pans');
  function pan() {
    var y = works.getBoundingClientRect().top / innerHeight, want = y < (panned ? 0.52 : 0.42);
    if (want !== panned) { panned = want; page.classList.toggle('panned', want); }
  }

  var queued = false;
  function mark() {
    queued = false; var line = innerHeight * 0.22, at = -1;
    heads.forEach(function (h, i) { if (h.getBoundingClientRect().top < line) at = i; });
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) at = heads.length - 1;
    links.forEach(function (a, i) { if (i === at) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    glide(at); pan();
  }
  function ask() { if (!queued) { queued = true; requestAnimationFrame(mark); } }
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); mark();
  if (document.fonts) document.fonts.ready.then(mark);

  nav.addEventListener('click', function (e) {
    var i = links.indexOf(e.target.closest('a')); if (i < 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); history.replaceState(null, '', links[i].hash);
    var top = i ? heads[i].getBoundingClientRect().top - innerHeight * 0.14 : nav.parentNode.getBoundingClientRect().top;
    scrollTo({ top: top + scrollY, behavior: still.matches ? 'auto' : 'smooth' });
  });
})();
