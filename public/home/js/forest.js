/* The forest at the end of the page. It arrives and leaves as the opening does when the reader scrolls back up to it (hero.js, same numbers):
   off screen its layers are folded down, the far ones the most; on the way in they rise on a spring and are still settling when the page
   stops; on the way out they sink at their own pace. The ground never leaves its place, so the end of the page is never empty. */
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
    const step = Math.min(0.05, Math.max(0, (now - before) / 1000));
    before = now;
    const pull = 1 - Math.exp(-7 * step);
    leanX += (wantX - leanX) * pull;
    leanY += (wantY - leanY) * pull;
    unfold(step);
    const reach = Math.min(innerWidth, 1800) * 0.13;
    for (const { el, depth } of layers) {
      el.style.transform = `translate3d(${(-leanX * (0.2 - depth) * reach).toFixed(2)}px,${(fold * depth * innerHeight * 0.75 - left * depth - leanY * (0.2 - depth) * reach * 0.45).toFixed(2)}px,0)`;
    }
    for (const el of mist) el.style.opacity = (0.62 + 0.38 * ink.clamp(fold * 1.6, 0, 1)).toFixed(3); // the feet stay in mist until the scene stands
    if (Math.abs(wantX - leanX) + Math.abs(wantY - leanY) > 0.003 || (away && fold !== 1)) ask();
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };

  addEventListener('scroll', () => { if (seen) { measure(); ask(); } }, { passive: true });
  addEventListener('resize', () => { if (seen) { measure(); ask(); } });
  if (matchMedia('(hover: hover)').matches) {
    addEventListener('pointermove', (e) => { if (seen) { wantX = e.clientX / innerWidth * 2 - 1; wantY = e.clientY / innerHeight * 2 - 1; ask(); } }, { passive: true });
  }

  /* The pictures are fetched two screens ahead. */
  new IntersectionObserver(([entry], watch) => {
    if (!entry.isIntersecting) return;
    watch.disconnect();
    for (const img of land.querySelectorAll('img')) { img.loading = 'eager'; img.decode().catch(() => {}); }
  }, { rootMargin: '0px 0px 200%' }).observe(land);
  new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    land.classList.toggle('pop', seen); // petals fall only while someone can see them
    if (seen) { before = performance.now(); measure(); ask(); }
  }, { rootMargin: '0px 0px 20%' }).observe(land);
})();
