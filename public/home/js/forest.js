/* The scene at the end of the page. Off screen its layers are folded down, the far ones the most; on the way in they rise on a spring and are
   still settling when the page stops. On the way out they sink behind the grass. They never stand higher than at rest: above is the page's text.
   The ground never leaves its place. */
(() => {
  const land = document.querySelector('.land');
  if (!land) return;
  const sword = document.querySelector('.pull');
  const layers = [...land.querySelectorAll('[data-depth]')].map((el) => ({ el, depth: +el.dataset.depth }));
  layers.push({ el: sword, depth: 0 });
  const mist = [...land.querySelectorAll('.mist')];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let seen = false, queued = false, before = 0, leanX = 0, leanY = 0, wantX = 0, wantY = 0, left = 0, tall = 0;
  let away = true, fold = 1, foldV = 0; // fold: 0 standing, 1 down

  const measure = () => {
    tall = land.offsetHeight;
    left = Math.min(tall, Math.max(0, document.documentElement.scrollHeight - innerHeight - scrollY));
  };
  const unfold = (step) => {
    if (left >= tall - 2) { away = true; fold = 1; foldV = 0; return; }
    if (!away) return;
    const x = ink.clamp((left / tall - 0.1) / 0.9, 0, 1), aim = x * x * (3 - 2 * x);
    for (let k = 0; k < 4; k++) { foldV += (75 * (aim - fold) - 14.5 * foldV) * step / 4; fold += foldV * step / 4; }
    if (aim === 0 && Math.abs(fold) < 0.0004 && Math.abs(foldV) < 0.004) { away = false; fold = foldV = 0; }
  };
  const draw = (now) => {
    queued = false;
    if (!seen || still.matches) return;
    const gap = Math.max(0, (now - before) / 1000), step = gap > 0.1 ? 1 / 60 : Math.min(0.05, gap); // after a rest: start with an ordinary frame
    before = now;
    const pull = 1 - Math.exp(-7 * step);
    leanX += (wantX - leanX) * pull;
    leanY += (wantY - leanY) * pull;
    unfold(step);
    const reach = Math.min(innerWidth, 1800) * 0.13;
    for (const { el, depth } of layers) {
      el.style.transform = `translate3d(${(-leanX * (0.2 - depth) * reach).toFixed(2)}px,${((fold * innerHeight * 0.55 + left * 0.35) * depth - leanY * (0.2 - depth) * reach * 0.2).toFixed(2)}px,0)`;
    }
    for (const el of mist) el.style.opacity = (0.62 + 0.38 * ink.clamp(fold * 1.6, 0, 1)).toFixed(3); // the feet stay in mist until the scene stands
    if (Math.abs(wantX - leanX) + Math.abs(wantY - leanY) > 0.003 || (away && fold !== 1)) ask();
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };

  addEventListener('scroll', () => { if (seen) { measure(); ask(); } }, { passive: true });
  addEventListener('resize', () => { if (seen) { measure(); ask(); } });
  new ResizeObserver(() => { if (seen) { measure(); ask(); } }).observe(land.parentElement); // the page grows and shrinks with the blocks
  if (matchMedia('(hover: hover)').matches) {
    addEventListener('pointermove', (e) => { if (seen) { wantX = e.clientX / innerWidth * 2 - 1; wantY = e.clientY / innerHeight * 2 - 1; ask(); } }, { passive: true });
  }

  /* All or nothing: the page ends after the projects until every picture is here, then the whole scene is added below.
     It is fetched right after the opening, or two screens ahead at the latest, and tried three times. */
  const fetched = (src) => { const img = new Image(); img.src = src; return ink.loaded(img); };
  const load = (tries = 3) => Promise.all([
    ...[...land.querySelectorAll('img'), ...sword.querySelectorAll('img')].map((img) => {
      img.loading = 'eager';
      if (img.complete && !img.naturalWidth) img.src = img.src; // it failed before: ask again
      return ink.loaded(img);
    }),
    ...[...land.querySelectorAll('.mist u')].map((el) => fetched(el.style.backgroundImage.slice(5, -2))),
    sword.dress && sword.dress(),
  ]).then(
    () => land.parentElement.classList.add('grown'),
    () => { if (tries > 1) setTimeout(load, 3000, tries - 1); });
  let begun;
  const begin = () => begun || (begun = load());
  document.getElementById('hero').addEventListener('rest', (e) => e.detail.push(begin()));
  new IntersectionObserver(([entry], watch) => {
    if (entry.isIntersecting) { watch.disconnect(); begin(); }
  }, { rootMargin: '0px 0px 200%' }).observe(document.querySelector('.works'));
  new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    land.classList.toggle('pop', seen); // petals fall only while someone can see them
    if (seen) { before = performance.now(); measure(); ask(); }
  }, { rootMargin: '0px 0px 20%' }).observe(land);
})();
