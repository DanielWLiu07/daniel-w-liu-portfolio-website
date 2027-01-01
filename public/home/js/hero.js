/* Opening screen: depth on scroll and pointer, falling petals, the floating moon, and the entrance. */
(function () {
  var hero = document.getElementById('hero'), still = ink.still;
  var layers = [].slice.call(hero.querySelectorAll('[data-depth]')), arrow = hero.querySelector('.cue img');
  var moon = document.getElementById('moon'), red = moon.children[0], ring = moon.children[1];
  var px = 0, py = 0, wantX = 0, wantY = 0; /* where the view leans, and where the pointer asks it to: -1 to 1 */

  /* Layers further away move less, as the page scrolls and the pointer moves. */
  var queued = false, seenY = -1, before = 0;
  /* Coming back: once the opening has left the screen its layers fold down, the far ones the most. On the way up they rise again on a spring,
     so they are still settling when the page stops. fold: 0 standing, 1 down. */
  var away = false, fold = 0, foldV = 0, greeted = true;
  function unfold(y, tall, h) {
    if (y >= tall - 2) { away = true; fold = 1; foldV = 0; greeted = false; return; }
    if (!away) return;
    var x = ink.clamp((y / tall - 0.1) / 0.9, 0, 1), aim = x * x * (3 - 2 * x);
    for (var k = 0; k < 4; k++) { foldV += (75 * (aim - fold) - 14.5 * foldV) * h / 4; fold += foldV * h / 4; }
    if (!greeted && fold < 0.35) { greeted = true; hero.dispatchEvent(new Event('return')); }
    if (aim === 0 && Math.abs(fold) < 0.0004 && Math.abs(foldV) < 0.004) { away = false; fold = foldV = 0; }
  }
  function draw(t) {
    queued = false;
    if (t && scrollY === seenY && !ink.beat(t)) return ask(); /* scrolling keeps the screen's own pace, the rest keeps the beat */
    seenY = scrollY; if (still.matches) return;
    var tall = hero.offsetHeight, y = Math.min(scrollY, tall); if (y === tall && fold === 1) return; /* out of sight and folded: nothing to move */
    var reach = Math.min(innerWidth, 1800) * 0.13;
    var h = Math.min(0.05, Math.max(0, ((t || 0) - before) / 1000)), pull = 1 - Math.exp(-7 * h); before = t || 0; unfold(y, tall, h);
    px += (wantX - px) * pull; py += (wantY - py) * pull;
    layers.forEach(function (el) {
      var depth = +el.dataset.depth, lean = 0.2 - depth;
      el.style.transform = 'translate3d(' + (-px * lean * reach).toFixed(2) + 'px,' + (y * depth + fold * Math.max(0, depth) * tall * 0.75 - py * lean * reach * 0.45).toFixed(2) + 'px,0)';
    });
    if (Math.abs(wantX - px) + Math.abs(wantY - py) > 0.003 || (away && fold !== 1)) ask();
  }
  function ask() { if (!queued) { queued = true; requestAnimationFrame(draw); } }
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);
  if (matchMedia('(hover: hover)').matches) hero.addEventListener('pointermove', function (e) {
    wantX = e.clientX / innerWidth * 2 - 1; wantY = e.clientY / innerHeight * 2 - 1; ask();
  });
  hero.addEventListener('pointerleave', function () { wantX = wantY = 0; ask(); });
  draw();

  /* Petals, moon and arrow. The first petal lets go once the whole scene stands, the others follow one by one; `falling` is how long that has been going on. */
  var falling = 0, petals = [].map.call(hero.querySelectorAll('.petal'), function (el, i) {
    return { el: el, lasts: +el.dataset.lasts, after: [0, 5.1, 1.5, 8.6, 3.2, 10.4, 6.8, 12.3][i] };
  });
  ink.loop(hero, function () { return true; }, function (h, t) {
    var s = t / 1000;
    if (away) falling = 0; else if (!/wait|pop/.test(hero.className)) falling += h;
    petals.forEach(function (p) {
      var f = Math.max(0, falling - p.after) / p.lasts % 1;
      p.el.style.transform = 'translate(' + (-46 * f).toFixed(3) + 'vw,' + (112 * f).toFixed(3) + 'svh) rotate(' + (-520 * f).toFixed(1) + 'deg)';
    });
    /* Ring and red rise, sink and sway together; the pointer turns the ring alone. The moon only ever sinks from its place, so it stays clear of the top edge. */
    var sway = 4 * Math.sin(s * 1.05) + 1.2 * Math.sin(s * 0.47 + 1), float = 'translateY(' + (1.7 - 1.7 * Math.cos(s * 0.8)).toFixed(3) + '%) rotate(';
    red.style.transform = float + sway.toFixed(3) + 'deg)';
    ring.style.transform = float + (sway + px * 8).toFixed(3) + 'deg)';
    arrow.style.transform = 'translateY(' + (0.16 - 0.16 * Math.cos(t / 420)).toFixed(3) + 'rem)';
  })();
  hero.querySelector('.cue').addEventListener('click', function (e) {
    e.preventDefault(); document.getElementById('top').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' });
  });

  /* The page opens once everything on it is loaded and running: first the opening, then the rest (the sitting cat, the projects, the forest).
     On a slow line it does not wait for ever: 12 seconds for the opening, 4 more for the rest, which then goes on loading out of sight. */
  var html = document.documentElement, open = false;
  function enter(quietly) { /* quietly: for a reader who comes back to a place further down */
    if (open) return; open = true;
    html.classList.remove('loading');
    if (quietly) { hero.classList.remove('wait'); return; }
    setTimeout(function () { /* the word is gone before the moon comes */
      hero.classList.remove('wait'); if (still.matches) return;
      hero.classList.add('pop'); setTimeout(function () { hero.classList.remove('pop'); }, 3600);
    }, 280);
  }
  function fetched(src) { var i = new Image(); i.src = src; return ink.loaded(i); }
  function drawn(el) { /* pictures, and boxes that hold them; the cat and the branch have a decode() of their own */
    if (el.matches('img')) return ink.loaded(el);
    return el.decode ? el.decode() : Promise.all([].map.call(el.querySelectorAll('img'), ink.loaded));
  }
  function sheet(el) { return fetched(getComputedStyle(el).backgroundImage.slice(5, -2)); }
  function lettering() { /* the font sheet comes from elsewhere and holds nothing up (home.html), so it is waited for here */
    var link = document.getElementById('fonts');
    return new Promise(function (done) {
      if (link.media === 'all') return done();
      link.addEventListener('load', done); link.addEventListener('error', done);
    }).then(function () { return Promise.all(['400 1em "Caveat Brush"', '600 1em "Klee One"'].map(function (font) { return document.fonts.load(font); })); });
  }
  function all(list, limit) { /* settles when all are done, whether or not they worked */
    return Promise.race([new Promise(function (done) { setTimeout(done, limit); }), Promise.all(list.map(function (one) { return Promise.resolve(one).catch(function () {}); }))]);
  }
  function rest() { /* each part of the page answers the event with a promise of its own */
    var net = navigator.connection, call = new CustomEvent('rest', { detail: [] }); if (net && net.saveData) return [];
    hero.dispatchEvent(call);
    return call.detail.concat([].map.call(document.querySelectorAll('.works .shot img'), function (img) { img.loading = 'eager'; return ink.loaded(img); }));
  }
  hero.classList.add('wait');
  var letters = lettering();
  var parsed = new Promise(function (done) { document.addEventListener('DOMContentLoaded', done); }); /* by then every script has run */
  all(layers.map(drawn).concat(ink.loaded(arrow), sheet(hero.querySelector('.petal'))), 12000)
    .then(function () { return parsed; }).then(function () { return all(rest().concat(letters), 4000); })
    .then(function () { requestAnimationFrame(function () { enter(); }); });
  parsed.then(function () { requestAnimationFrame(function () { if (scrollY > innerHeight * 0.5) enter(true); }); });
})();
