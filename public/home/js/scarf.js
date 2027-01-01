/* The red scarf tied to the sword in the stump: the cat's own, cut from the same sheet and hung on the same springy chains (puppet.js).
   Lengths are in pixels of the opening's drawing. */
(() => {
  const button = document.querySelector('.pull');
  const canvas = button && button.querySelector('canvas');
  const gl = canvas && canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl || !ink.rig.cat) return;
  const LEFT = 1130, TOP = 860, WIDE = 1200, HIGH = 840, SHEET = [964, 664], ROW = 1463;
  const { bones, parts } = ink.rig.cat;
  const tails = {
    scarf1: ink.chain(bones.scarf1, { k: 46, c: 6, carry: 0.82, sway: 0.18, speed: 2.9, lag: 0.9, phase: 1.9, drag: 8, max: 0.75 }),
    scarf0: ink.chain(bones.scarf0, { k: 52, c: 6, carry: 0.82, sway: 0.17, speed: 3.3, lag: 0.95, phase: 0, drag: 8, max: 0.75 }),
  };
  const chains = Object.values(tails);

  /* Each piece is a small grid; on the tails every corner holds on to the nearest place along its chain. */
  const rest = [], uv = [], index = [], holds = [];
  for (const name of ['scarf1', 'scarf0', 'knot']) {
    const part = parts.find((p) => p.name === name);
    const chain = tails[name];
    ink.grid({ ...part, v: part.v - ROW }, SHEET, 26, rest.length / 2, index, (x, y, u, v) => {
      let hold = null, best = Infinity;
      for (let s = 0; chain && s < chain.n; s++) {
        const [ax, ay] = chain.p[s], ex = chain.p[s + 1][0] - ax, ey = chain.p[s + 1][1] - ay;
        const t = ink.clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey), 0, 1);
        const ox = x - ax - t * ex, oy = y - ay - t * ey, far = ox * ox + oy * oy;
        if (far < best) { best = far; hold = { chain, s, t, ox, oy }; }
      }
      rest.push(x - LEFT, y - TOP); uv.push(u, v); holds.push(hold);
    });
  }
  const out = new Float32Array(rest);
  const program = ink.program(gl,
    'attribute vec2 p,t;uniform vec2 r;varying vec2 v;void main(){v=t;vec2 q=p/r*2.-1.;gl_Position=vec4(q.x,-q.y,0,1);}',
    'precision mediump float;varying vec2 v;uniform sampler2D s;void main(){gl_FragColor=texture2D(s,v);}', ['p', 't']);
  if (!program) return;
  gl.uniform2f(gl.getUniformLocation(program, 'r'), WIDE, HIGH);
  ink.attribute(gl, 1, 2, uv);
  ink.attribute(gl, 0, 2, out, gl.DYNAMIC_DRAW);
  ink.triangles(gl, index);

  let ready = false, now = 0, pulled = 0;
  const step = (h, lift) => {
    now += h;
    const gust = 0.72 + 0.3 * Math.sin(now * 0.7) + 0.25 * Math.sin(now * 0.37 + 2);
    ink.swing(chains, h, now, { gust, x: 0, y: lift, push: [0, 0], tip: [-1e4, -1e4], wide: 1, hold: 0, look: 0 });
  };
  const draw = () => {
    if (!ready) return;
    ink.hang(chains);
    holds.forEach((hold, i) => {
      if (!hold) return;
      const a = hold.chain.q[hold.s], b = hold.chain.q[hold.s + 1], turn = a[2] + (b[2] - a[2]) * hold.t;
      const c = Math.cos(turn), s = Math.sin(turn);
      out[i * 2] = a[0] + (b[0] - a[0]) * hold.t + hold.ox * c - hold.oy * s - LEFT;
      out[i * 2 + 1] = a[1] + (b[1] - a[1]) * hold.t + hold.ox * s + hold.oy * c - TOP;
    });
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, out);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0);
  };
  const size = ink.fit(canvas, WIDE, HIGH, () => { gl.viewport(0, 0, canvas.width, canvas.height); draw(); });
  const run = ink.loop(button, () => ready, (h) => {
    const speed = ((button.pulled || 0) - pulled) / h; // pulling the sword up drags the cloth down after it
    pulled = button.pulled || 0;
    const lift = ink.clamp(speed * 0.004, -2.5, 2.5), n = Math.ceil(h * 120);
    for (let i = 0; i < n; i++) step(h / n, lift);
    draw();
  }, '20%');

  const load = () => {
    const sheet = new Image();
    sheet.src = canvas.dataset.sheet;
    sheet.decode().then(() => {
      ink.texture(gl, sheet, true);
      ready = true;
      for (let i = 0; i < 120; i++) step(1 / 120, 0);
      size(); draw(); run();
    }).catch(() => {});
  };
  new IntersectionObserver((entries, watch) => {
    if (entries.some((e) => e.isIntersecting)) { watch.disconnect(); load(); }
  }, { rootMargin: '60%' }).observe(button);
  addEventListener('resize', () => { if (ready) size(); });
  canvas.addEventListener('webglcontextlost', () => { ready = false; canvas.hidden = true; });
})();
