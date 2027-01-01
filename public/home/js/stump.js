/* The katana in the stump at the end of the page. Drag it, click it or press Enter to pull it out.
   Once it is free the button sends "sword:drawn"; whoever takes the sword calls preventDefault(), otherwise it goes back in. */
(() => {
  const button = document.querySelector('.pull');
  if (!button) return;
  const sword = button.querySelector('b');
  const LEAN = 7 * Math.PI / 180;
  const STUCK = 142, FREE = 120, GIVE = 30; // in 2560ths of the picture, like the drawing
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const easeOut = (t) => 1 - (1 - t) ** 3;
  const easeInOut = (t) => t * t * (3 - 2 * t);
  let out = 0, frame = 0, busy = false, grab = null;

  const unit = () => button.offsetWidth / 170;
  const show = (value, shake = 0) => {
    out = value;
    button.pulled = value; // the scarf follows this
    sword.style.translate = `calc(${shake} * var(--u)) calc(${STUCK - value} * var(--u))`;
  };
  const move = (to, ms, ease = easeOut, shake = 0) => new Promise((done) => {
    cancelAnimationFrame(frame);
    const from = out, start = performance.now();
    const step = (now) => {
      const t = calm.matches ? 1 : Math.min(1, (now - start) / ms);
      show(from + (to - from) * ease(t), shake * Math.sin(now * 0.07) * (1 - t));
      if (t < 1) frame = requestAnimationFrame(step); else done();
    };
    frame = requestAnimationFrame(step);
  });

  const draw = async () => {
    busy = true;
    await move(STUCK + 80, 420);
    const taken = !button.dispatchEvent(new CustomEvent('sword:drawn', { bubbles: true, cancelable: true }));
    if (taken) return;
    await new Promise((done) => setTimeout(done, 700));
    await move(0, 520, easeInOut);
    busy = false;
  };
  const tug = async () => {
    busy = true;
    await move(12, 170, easeOut, 1.6);
    await move(5, 150, easeInOut);
    await move(24, 240, easeOut, 2.4);
    draw();
  };

  button.addEventListener('pointerenter', () => { if (!busy && !grab) move(6, 260); });
  button.addEventListener('pointerleave', () => { if (!busy && !grab) move(0, 260, easeInOut); });
  button.addEventListener('pointerdown', (e) => {
    if (busy || e.button) return;
    cancelAnimationFrame(frame);
    button.setPointerCapture(e.pointerId);
    grab = { x: e.clientX, y: e.clientY, far: 0 };
  });
  button.addEventListener('pointermove', (e) => {
    if (!grab || busy) return;
    const along = ((e.clientX - grab.x) * Math.sin(LEAN) - (e.clientY - grab.y) * Math.cos(LEAN)) / unit();
    grab.far = Math.max(grab.far, Math.hypot(e.clientX - grab.x, e.clientY - grab.y));
    if (along > FREE) { grab = null; draw(); return; }
    const pull = Math.max(0, along);
    show(6 + GIVE * (1 - Math.exp(-pull / 60)), pull > 25 ? Math.sin(e.timeStamp * 0.06) * pull / 70 : 0); // it holds fast, and trembles the harder it is pulled
  });
  const letGo = (tapped) => {
    if (!grab) return;
    const still = grab.far < 5;
    grab = null;
    if (tapped && still) tug(); else move(0, 260, easeInOut);
  };
  button.addEventListener('pointerup', () => letGo(true));
  button.addEventListener('pointercancel', () => letGo(false));
  button.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && !busy && !e.repeat) { e.preventDefault(); tug(); }
  });
  button.addEventListener('click', (e) => { if (!e.detail && !busy) tug(); }); // screen readers click without a pointer
  show(0);
})();
