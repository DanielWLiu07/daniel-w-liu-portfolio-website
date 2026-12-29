/* Opening screen: depth on scroll and pointer, falling petals, the floating moon, and the entrance. */
(function () {
  var hero = document.getElementById('hero'), still = ink.still;
  var layers = [].slice.call(hero.querySelectorAll('[data-depth]')), arrow = hero.querySelector('.cue img');
  var moon = document.getElementById('moon'), red = moon.children[0], ring = moon.children[1];
  var px = 0, py = 0, wantX = 0, wantY = 0; /* where the view leans, and where the pointer asks it to: -1 to 1 */

  /* Layers further away move less, as the page scrolls and the pointer moves. */
  var queued = false, seenY = -1, before = 0;
  function draw(t) {
    queued = false;
    if (t && scrollY === seenY && !ink.beat(t)) return ask(); /* scrolling keeps the screen's own pace, the rest keeps the beat */
    seenY = scrollY; if (still.matches) return;
    var y = Math.min(scrollY, hero.offsetHeight), reach = Math.min(innerWidth, 1800) * 0.13;
    var pull = 1 - Math.exp(-7 * Math.min(0.05, Math.max(0, ((t || 0) - before) / 1000))); before = t || 0;
    px += (wantX - px) * pull; py += (wantY - py) * pull;
    layers.forEach(function (el) {
      var depth = +el.dataset.depth, lean = 0.2 - depth;
      el.style.transform = 'translate3d(' + (-px * lean * reach).toFixed(2) + 'px,' + (y * depth - py * lean * reach * 0.45).toFixed(2) + 'px,0)';
    });
    if (Math.abs(wantX - px) + Math.abs(wantY - py) > 0.003) ask();
  }
  function ask() { if (!queued) { queued = true; requestAnimationFrame(draw); } }
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);
  if (matchMedia('(hover: hover)').matches) hero.addEventListener('pointermove', function (e) {
    wantX = e.clientX / innerWidth * 2 - 1; wantY = e.clientY / innerHeight * 2 - 1; ask();
  });
  hero.addEventListener('pointerleave', function () { wantX = wantY = 0; ask(); });
  draw();

  /* Petals, moon and arrow. The petals take over from their CSS animation, at the same speed and place, to join the beat. */
  var petals = [].map.call(hero.querySelectorAll('.petal'), function (el) {
    var p = { el: el, lasts: parseFloat(el.style.animationDuration), ahead: -parseFloat(el.style.animationDelay) };
    if (!still.matches) { el.style.animation = 'none'; el.style.willChange = 'transform'; }
    return p;
  });
  ink.loop(hero, function () { return true; }, function (h, t) {
    var s = t / 1000;
    petals.forEach(function (p) {
      var f = (s + p.ahead) / p.lasts % 1;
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

  /* The entrance starts as soon as every drawing is ready, and never later than 4 seconds. */
  if (still.matches || scrollY > innerHeight) return;
  var up = false;
  function rise() {
    if (up) return; up = true;
    hero.classList.add('pop'); hero.classList.remove('wait');
    setTimeout(function () { hero.classList.remove('pop'); }, 3600);
  }
  function drawn(el) { /* pictures, and boxes that hold them; the cat and the branch have a decode() of their own */
    return Promise.all((el.decode ? [el] : [].slice.call(el.querySelectorAll('img'))).map(function (i) { return i.decode(); })).catch(function () {});
  }
  hero.classList.add('wait'); setTimeout(rise, 4000);
  Promise.all(layers.map(drawn)).then(function () { requestAnimationFrame(rise); });
})();
