/* Projects on wide screens: a small skyline. The cards are blocks of paper fitted together, each as tall as it likes, seen from the lower right. Clicking one makes it swell and tell its story, while the others squeeze aside and stay in sight; clicking one of those moves the story over there. Without this script, on phones, and with a new-tab click, the links simply lead to the project.
   Every block has a footprint (x, y, w, h) and a height z, each on a spring. Its face sits up and to the left of the footprint by its height, and its sides fill the space between. Neighbours share their edges, and all edges move by the same law, so they stay in touch on the way. Sides and shades are drawn once, longer than needed, in a space where the height is 100. A longer side simply shows more of its strokes, so the ink never stretches, slides or changes under the eye. */
(function () {
  var grid = document.querySelector('.works .grid'), wide = matchMedia('(min-width: 62rem)'), still = ink.still, NS = 'http://www.w3.org/2000/svg';
  /* How they fit together: `across` puts its parts side by side, `down` one below the other, and parts can be split again. Each part has its share of the room; each project ends with the height of its block. */
  var FIT = { across: [
    [65, { down: [[404, ['pomme', 92]], [232, ['rainbolt', 60]], [236, { across: [[48, ['vibetrade', 88]], [52, ['basis', 46]]] }]] }],
    [35, { down: [[404, ['voxel', 50]], [468, ['curve-guard', 12]]] }]
  ] };
  /* To add a project: copy a card in home.html, give it its own p-name class, and write its story in ABOUT below. It finds its own place: those not named in FIT are laid out underneath, in clusters of up to three. */
  var ORDER = [].map.call(grid.querySelectorAll('.card'), function (c) { return c.className.match(/\bp-([\w-]+)/)[1]; }), TALL = 872, MARGIN = 92;
  (function () {
    var placed = []; (function see(n) { if (Array.isArray(n)) placed.push(n[0]); else (n.across || n.down).forEach(function (p) { see(p[1]); }); })(FIT);
    var rest = ORDER.filter(function (k) { return placed.indexOf(k) < 0; }), all = [[872, FIT]], lows = [64, 26, 84, 40, 14, 74], n = 0;
    function one() { return [rest.shift(), lows[n++ % lows.length]]; }
    for (var turn = 0; rest.length; turn++) {
      var left = rest.length, tall, part; /* never leave one alone at the end if it can be helped */
      if (left === 1) { tall = 260; part = one(); }
      else if (left === 2 || left === 4) { tall = 300; part = { across: turn % 2 ? [[56, one()], [44, one()]] : [[42, one()], [58, one()]] }; }
      else { tall = 470; var big = one(), two = { down: [[54, one()], [46, one()]] }; part = { across: turn % 2 ? [[60, big], [40, two]] : [[42, two], [58, big]] }; }
      all.push([tall, part]); TALL += tall;
    }
    if (all.length > 1) FIT = { down: all };
  })();
  var ABOUT = {
    pomme: { is: 'A robot that drives up to fruit, checks whether it is ripe, picks it and drops it in the right bin.', big: '5 watts', of: 'is the robot’s power budget, so I shrank its ripeness model 4x to fit.',
      more: ['Maps the room with lidar as it drives', 'Learned ripeness from training images I generated', 'Streams what it sees to a live 3D dashboard'], made: 'C++20 · React · Express · Socket.IO · Arduino UNO Q' },
    voxel: { is: 'A block world with four dimensions. You walk around in a 3D slice of it, and turning the slice reshapes the land.', big: '71 million', of: 'voxels, meshed on nine threads at 6.8 ms a frame.',
      more: ['Merging matching blocks cuts mesh memory 11.6x', 'Hidden faces are skipped, so up to 70x less is drawn', 'Matches a simple version on 10,000+ random worlds'], made: 'C++20 · OpenGL · GLSL' },
    rainbolt: { is: 'Give it a photo and it works out where in the world it was taken, then explains how it could tell.', big: '955,199', of: 'street-level images to compare each photo with.',
      more: ['Best UI Hack out of 124 projects at Hack the Valley X', 'Explains its reasoning live, clue by clue', 'Shows street views near the spot'], made: 'Next.js · FastAPI · CLIP · Pinecone · LangChain' },
    'curve-guard': { is: 'Watches how you sit through your camera and tells you when you slouch.', big: '3 signs', of: 'of bad posture it looks for: head tilt, eye height and uneven shoulders.',
      more: ['A 3D skeleton copies your posture as you move', 'Charts how you sit over time', 'Runs on the web and as a desktop app'], made: 'Three.js · MediaPipe · AWS Amplify · Chart.js' },
    vibetrade: { is: 'A Bitcoin trading desk you can talk to, with an AI agent that checks the mood before it trades.', big: 'Every second', of: 'it works out again how risky the market is.',
      more: ['Reads Reddit and Polymarket next to the live price', 'Can lock the account when the risk is high', 'Trades with practice money only'], made: 'Next.js · FastAPI · LangGraph · Supabase · ElevenLabs' },
    basis: { is: 'Follows live order books on four trading venues and measures whose price moves first.', big: '2.15 million', of: 'venue messages handled every second.',
      more: ['Reads Kalshi, Polymarket, Binance and Coinbase', 'When Binance moves first, Coinbase follows within 2 seconds 57.7% of the time', 'Fuzzed and speed-tested on every commit'], made: 'C++20 · CMake · simdjson · Boost.Beast' }
  };
  /* The point of each picture that stays in view, in percent: at rest, squeezed aside, and chosen. */
  var SEE = { pomme: [[50, 40]], voxel: [[35, 100], [50, 52], [50, 52]], rainbolt: [[50, 30], [78, 14], [50, 30]], 'curve-guard': [[50, 12], [55, 50], [50, 30]], vibetrade: [[57, 40], [57, 40], [76, 50]], basis: [[50, 50]] };
  var knocks = [];
  /* With one chosen, the others become a flight of steps on the left, each lower than the one above, and the chosen one has all the room beside them. */
  var STAIRS = { w: 250, lean: 0, top: 92, low: 8, main: 40, show: 5, picture: 0.46 }, from = 0; /* more steps than that ride like an escalator */
  var by = {}, blocks = [];
  var eye = { x: 1, y: 1, u: 0, v: 0, ax: 1, ay: 1 }; /* how far a block leans left and up for its height: the angle it is seen from, which follows the mouse */
  var ground, width = 0, running = 0, last = 0, shown = false, chosen = null, seed;

  function rnd() { return (seed = seed * 16807 % 2147483647) / 2147483647; }
  function f(n) { return n.toFixed(1); }
  function wave(length, step) { /* slow, smooth changes between 0 and 1: the pressure of the pen */
    var p = []; for (var i = 0; i < length / step + 3; i++) p.push(rnd());
    return function (x) { var t = Math.max(0, x) / step, k = Math.floor(t), u = t - k, s = u * u * (3 - 2 * u); return p[k] * (1 - s) + p[k + 1] * s; };
  }
  /* Pen strokes across a side of the given length: x runs along it, y from 0 at the face to 100 at the paper. */
  function strokes(length, gap, spread, thick) {
    var d = '', press = wave(length, 55);
    for (var p = 2; p < length - 2; p += gap + rnd() * spread) { var l = 28 + 70 * press(p), t = thick + rnd() * thick; d += 'M' + f(p) + ' 0L' + f(p + rnd() - 0.5) + ' ' + f(l) + 'L' + f(p + t) + ' ' + f(l * 0.45) + 'L' + f(p + t) + ' 0Z'; }
    return d;
  }
  function scratches(length) {
    var d = '', press = wave(length, 70);
    for (var p = 3; p < length - 8; p += 6 + rnd() * 20) { var o = 8 + rnd() * 20, l = 25 + 55 * press(p); d += 'M' + f(p) + ' ' + f(o) + 'L' + f(p + 0.4) + ' ' + f(Math.min(96, o + l)) + 'L' + f(p + 1.5) + ' ' + f(o + 4) + 'Z'; }
    return d;
  }
  function make(name, attrs, parent) { var e = document.createElementNS(NS, name); for (var a in attrs) e.setAttribute(a, attrs[a]); if (parent) parent.appendChild(e); return e; }
  var LONG = 1500; /* longer than any side gets */
  function inked(parent, cls, d) { /* strokes that show only as far as they are told */
    var g = make('g', {}, parent), box = make('svg', { height: 100, overflow: 'hidden' }, g); make('path', { 'class': cls, d: d }, box); return { g: g, box: box };
  }
  function side(svg, dark) {
    var g = make('g', {}, svg), face = make('path', { 'class': dark ? 'ink-side' : 'paper-side' }, g), ink = inked(g, dark ? 'paper-line' : 'ink-line', dark ? scratches(LONG) : strokes(LONG, 3, 2.3, 1));
    return { g: g, face: face, box: ink.box };
  }
  function long(s, length) { length = length.toFixed(2); if (s.face) s.face.setAttribute('d', 'M0 0H' + length + 'V100H0Z'); s.box.setAttribute('width', length); }
  function m(e, a, b, c, d, x, y) { e.setAttribute('transform', 'matrix(' + a.toFixed(4) + ' ' + b.toFixed(4) + ' ' + c.toFixed(4) + ' ' + d.toFixed(4) + ' ' + x.toFixed(2) + ' ' + y.toFixed(2) + ')'); }
  function layer(cls) { return make('svg', { 'class': 'side ' + cls, 'aria-hidden': 'true' }); }

  /* Small things from the projects, left lying around their blocks. They move with the block and wobble with it (redraw.js). */
  var DRAWN = { pomme: { id: 'd-apples', w: 120, h: 64, right: 170, top: -63 }, voxel: { id: 'd-cubes', w: 130, h: 80, right: 104, top: -62 }, rainbolt: { id: 'd-pin', w: 100, h: 110, left: -112, top: 26 } };

  function build() {
    seed = 23; grid.classList.add('blocks'); ground = make('svg', { 'class': 'ground', 'aria-hidden': 'true' }); grid.insertBefore(ground, grid.firstChild); by = {}; blocks = [];
    (function visit(node) { /* what lies further right or down is nearer to the eye, so it comes later */
      if (!Array.isArray(node)) return (node.across || node.down).forEach(function (part) { visit(part[1]); });
      var b = { key: node[0], tall: node[1], el: grid.querySelector('.p-' + node[0]), at: {}, to: {}, v: { x: 0, y: 0, w: 0, h: 0, z: 0, open: 0, fx: 0, fy: 0, e: 0, s: 0 }, near: [], shades: {} };
      by[b.key] = b; blocks.push(b); b.el.style.zIndex = blocks.length;
      b.img = b.el.querySelector('.shot img'); var src = b.el.querySelector('.shot source') || b.img; b.iw = +src.getAttribute('width'); b.ih = +src.getAttribute('height'); b.img.style.width = b.iw + 'px'; b.img.style.height = b.ih + 'px';
      b.sides = layer('outside'); b.el.insertBefore(b.sides, b.el.firstChild); seed = 23 + blocks.length * 7; b.right = side(b.sides, false); b.under = side(b.sides, true); b.east = inked(ground, 'ink-line', strokes(LONG, 5.5, 4, 1.3)); b.south = inked(ground, 'ink-line', strokes(LONG, 5.5, 4, 1.3));
      b.shade = layer('shade'); b.el.querySelector('.shot').after(b.shade);
      b.edge = layer('edge'); b.light = make('path', { 'class': 'light' }, b.edge); b.rim = make('path', { 'class': 'rim' }, b.edge); b.el.appendChild(b.edge);
      var d = DRAWN[b.key]; if (d) { b.thing = make('svg', { 'class': 'side doodle', width: d.w, height: d.h, 'aria-hidden': 'true' }, b.el); b.thing.style.top = d.top + 'px'; make('use', { href: '#' + d.id }, b.thing); }
    })(FIT);
  }
  function shade(b, o, down) { /* the shade of o on b, drawn when first needed */
    var id = o.key + down; if (b.shades[id]) return b.shades[id];
    var box = make('svg', { overflow: 'hidden' }, b.shade), g = make('g', {}, box);
    make('path', { 'class': 'dim', d: 'M0 0H1400V100H0Z' }, g); make('path', { 'class': 'ink-line', d: strokes(1400, 3.4, 2.6, 1) }, g); return b.shades[id] = { box: box, g: g };
  }
  function clear() {
    if (chosen) shut(true); grid.classList.remove('blocks', 'moving'); grid.querySelectorAll('.side, .ground').forEach(function (e) { e.remove(); });
    knocks = []; blocks.forEach(function (b) { b.el.style.cssText = b.img.style.cssText = ''; b.el.classList.remove('small'); }); blocks = []; by = {}; width = 0; if (belt) belt.remove(); belt = null; grid.style.height = ''; room.set = 0;
  }
  /* Where everything belongs, with one block chosen or none. On the way down to the chosen one, every other part gives up what it can. */
  /* On a long page the stairs appear where the visitor is looking, not back at the top. */
  function lower(tall) { if (TALL - tall < 400) return 0; return down == null ? (down = Math.max(0, Math.min(TALL - tall, 60 - grid.getBoundingClientRect().top))) : Math.min(down, TALL - tall); }
  var down = null, belt;
  /* The section is as tall as the blocks in it, so that what follows keeps its distance when one is open. */
  var room = { at: 0, to: 0, v: 0, set: 0 };
  function stretch() { var h = Math.round(room.at); if (h !== room.set) { room.set = h; grid.style.height = h + 'px'; } }
  /* Two small arrows under the steps, when there are more of them than fit. */
  function ride(y, all, n) {
    if (belt) belt.style.display = all > n ? '' : 'none'; if (all <= n) return;
    if (!belt) {
      belt = el('li', 'belt'); [-1, 1].forEach(function (d) {
        var b = el('button'); b.type = 'button'; b.innerHTML = '<svg viewBox="0 0 24 20" aria-hidden="true"><path d="' + (d < 0 ? 'M2 15L11 3L14 3L23 16L19 18L12.5 8.5L5 18Z' : 'M2 5L5 2L12.5 11.5L19 2L23 4L14 17L11 17Z') + '"/></svg><span></span>';
        b.onclick = function (e) { e.stopPropagation(); from += d * 2; plan(); knock(by[chosen]); }; belt.append(b);
      });
    }
    if (!belt.isConnected) grid.append(belt); belt.style.top = y + 'px';
    [from, all - n - from].forEach(function (left, i) { var b = belt.children[i]; b.disabled = !left; b.lastChild.textContent = left || ''; b.setAttribute('aria-label', i ? left + ' more projects below' : left + ' more projects above'); });
  }
  function plan() {
    var W = width, k = Math.min(1, W / 948), M = Math.round(MARGIN * k);
    var end = M + TALL, others = chosen ? ORDER.filter(function (q) { return q !== chosen; }) : [];
    function set(b, x, y, w, h, rest) {
      b.main = b.key === chosen; b.small = !!chosen && !b.main; var see = SEE[b.key] || [[50, 50]]; see = see[b.main ? 2 : b.small ? 1 : 0] || see[0]; b.rest = rest * k;
      b.to = { x: x, y: y, w: w, h: h, z: 0, open: b.main ? 100 : 0, fx: see[0], fy: see[1], e: 0, s: 0 }; if (!chosen) b.home = Math.max(w / b.iw, h / b.ih);
    }
    STAIRS.picture = W < 900 ? 0.33 : 0.46; grid.style.setProperty('--pict', STAIRS.picture); /* narrow ones need more room for the words */
    if (chosen) {
      var tall = Math.max(560, Math.min(TALL, innerHeight - 225)), sw = Math.round(Math.min(STAIRS.w, W * 0.24)), n = Math.min(STAIRS.show, others.length), each = tall / n, Y = M + lower(tall); end = Y + tall; from = Math.max(0, Math.min(from, others.length - n));
      others.forEach(function (q, j) { /* those before and after the flight wait just outside it, out of sight */
        var i = Math.max(-1, Math.min(n, j - from)), out = i < 0 || i === n, step = Math.max(0, Math.min(n - 1, i)); set(by[q], M, Y + each * i, sw, each, n < 2 ? STAIRS.top : STAIRS.top + (STAIRS.low - STAIRS.top) * step / (n - 1));
        by[q].el.style.zIndex = i + 2; by[q].el.classList.toggle('off', out); by[q].el.inert = out;
      });
      set(by[chosen], M + sw, Y, W - M - sw, tall, STAIRS.main); by[chosen].el.style.zIndex = 99; by[chosen].el.classList.remove('off'); by[chosen].el.inert = false; ride(Y + tall, others.length, n);
    } else { ride(0, 0, 0); blocks.forEach(function (b) { b.el.classList.remove('off'); b.el.inert = false; }); } if (!chosen) (function place(node, x, y, w, h) {
      if (Array.isArray(node)) {
        var b = by[node[0]]; set(b, x, y, w, h, b.tall); b.el.style.zIndex = blocks.indexOf(b) + 1; return;
      }
      var dir = node.across ? 'across' : 'down', parts = node[dir], room = node.across ? w : h;
      var sum = parts.reduce(function (n, p) { return n + p[0]; }, 0), size = parts.map(function (p) { return room * p[0] / sum; });
      parts.forEach(function (p, i) { if (node.across) { place(p[1], x, y, size[i], h); x += size[i]; } else { place(p[1], x, y, w, size[i]); y += size[i]; } });
    })(FIT, M, M, W - M, TALL);
    room.to = end + 128 - M;
    var near = [];
    blocks.forEach(function (b) {
      var t = b.to; b.near = []; b.below = []; b.nexts = [];
      blocks.forEach(function (o) {
        if (o === b || o.el.inert || b.el.inert) return; var u = o.to, over = Math.min(t.x + t.w, u.x + u.w) - Math.max(t.x, u.x), along = Math.min(t.y + t.h, u.y + u.h) - Math.max(t.y, u.y);
        var right = Math.abs(t.x + t.w - u.x) < 1 && along > 1, under = Math.abs(t.y + t.h - u.y) < 1 && over > 1;
        if (right || under) { b.near.push(o); near.push([o, b]); } if (under) b.below.push(o); if (right && u.y < t.y + t.h - 20 && u.y + u.h > t.y + t.h - 100) b.nexts.push(o);
      });
      /* A taller neighbour in front hides a strip of the face: the words keep clear of it. */
      var lift = Math.max.apply(0, [0].concat(b.below.map(function (o) { return o.rest - b.rest; }))), pull = Math.max.apply(0, [0].concat(b.nexts.map(function (o) { return o.rest - b.rest; })));
      b.el.style.setProperty('--lift', lift.toFixed(0) + 'px'); b.el.style.setProperty('--pull', pull.toFixed(0) + 'px'); b.el.classList.toggle('small', b.small);
      t.e = Math.abs(t.x + t.w - W) < 1 && !b.el.inert ? 80 : 0; t.s = Math.abs(t.y + t.h - end) < 1 && !b.el.inert ? 80 : 0;
    });
    near.forEach(function (n) { n[0].near.push(n[1]); });
    heights();
  }
  /* One that rises or is pushed takes the blocks touching it a little way down with it. */
  function heights() {
    blocks.forEach(function (b) {
      var z = b.rest; if (!shown) z = 0; else if (b.main) z = b.rest; else if (b.down) z -= 14; else if (b.hover) z += 16;
      else z -= b.near.reduce(function (n, o) { return Math.max(n, o.main ? 0 : o.down ? 9 : o.hover ? 4 : 0); }, 0);
      b.to.z = shown ? Math.max(2, z) : 0;
    });
    wake();
  }

  /* A block is a window on its picture: when its edges move, more or less comes into view, and the picture itself stays the size it has at rest. It only grows where it would not fill the window. */
  function view(b) {
    var p = b.at, open = Math.min(100, Math.max(0, p.open)) / 100, w = p.w, h = p.h * (1 - (1 - STAIRS.picture) * open), k = Math.max(b.home, w / b.iw, h / b.ih);
    b.img.style.transform = 'translate(' + ((w - b.iw * k) * p.fx / 100).toFixed(2) + 'px,' + ((h - b.ih * k) * p.fy / 100).toFixed(2) + 'px) scale(' + k.toFixed(5) + ')';
    b.el.style.setProperty('--open', open.toFixed(4));
  }
  function put(b) {
    var p = b.at, z = p.z, u = Math.max(0.5, z) / 100, st = b.el.style, now = [p.w, p.h, p.open, p.fx, p.fy, b.home].join();
    if (b.seen !== now) { b.seen = now; view(b); }
    st.transform = 'translate(' + (p.x - z * eye.x).toFixed(2) + 'px,' + (p.y - z * eye.y).toFixed(2) + 'px)';
    if (b.setW !== p.w || b.setH !== p.h) {
      b.setW = p.w; b.setH = p.h; long(b.right, p.h); long(b.under, p.w); long(b.east, p.h); long(b.south, p.w); st.width = p.w.toFixed(2) + 'px'; st.height = p.h.toFixed(2) + 'px';
      b.light.setAttribute('d', 'M1 ' + (p.h - 1) + 'H' + (p.w - 1) + 'V1'); b.rim.setAttribute('d', 'M0 ' + p.h + 'V0H' + p.w); b.shade.style.width = p.w + 'px'; b.shade.style.height = p.h + 'px';
      if (b.thing) { var d = DRAWN[b.key]; b.thing.style.left = (d.left != null ? d.left : p.w - d.right) + 'px'; }
    }
    m(b.right.g, 0, 1, u * eye.x, u * eye.y, p.w, 0); m(b.under.g, 1, 0, u * eye.x, u * eye.y, 0, p.h);
    b.east.g.style.opacity = Math.max(0, p.e / 100).toFixed(2); b.south.g.style.opacity = Math.max(0, p.s / 100).toFixed(2); m(b.east.g, 0, 1, u * 0.8, u * 0.3, p.x + p.w, p.y); m(b.south.g, 1, 0, u * 0.45, u * 0.55, p.x, p.y + p.h);
  }
  /* The shade on a face is as long as its neighbour is taller. */
  function shadows() {
    blocks.forEach(function (b) { blocks.forEach(function (o) { if (o !== b) { cast(b, o, true); cast(b, o, false); } }); });
  }
  function cast(b, o, down) {
    var p = b.at, q = o.at, off = Math.abs(down ? q.x + q.w - p.x : q.y + q.h - p.y), u = Math.max(0, q.z - p.z) * 0.55 / 100, a, z;
    if (down) { a = Math.max(0, q.y - p.y); z = Math.min(p.h, q.y + q.h - p.y); } else { a = Math.max(0, q.x - p.x); z = Math.min(p.w, q.x + q.w - p.x); }
    if (u < 0.005 || z - a < 1 || off > 24) { var had = b.shades[o.key + down]; if (had) had.box.style.display = 'none'; return; }
    var s = shade(b, o, down), far = (z - a).toFixed(1), deep = (u * 100).toFixed(1); s.box.style.display = ''; s.box.style.opacity = (1 - off / 24).toFixed(2); s.box.setAttribute(down ? 'y' : 'x', a.toFixed(1));
    s.box.setAttribute('width', down ? deep : far); s.box.setAttribute('height', down ? far : deep); var back = -Math.min(60, a); if (down) m(s.g, 0, 1, u, u, 0, back); else m(s.g, 1, 0, u, u, back, 0);
  }
  var EDGE = [150, 17.5], STIFF = { x: EDGE, y: EDGE, w: EDGE, h: EDGE, open: EDGE, fx: EDGE, fy: EDGE, e: EDGE, s: EDGE, z: [260, 19] }; /* heavy things with a little give: they run slightly past and settle back */
  function draw() { blocks.forEach(put); shadows(); }
  function land() { blocks.forEach(function (b) { for (var q in STIFF) { b.at[q] = b.to[q]; b.v[q] = 0; } }); room.at = room.to; room.v = 0; stretch(); draw(); }
  function step(t) {
    var h = Math.min(0.032, (t - last) / 1000 || 0.016) / 4, busy = false; last = t;
    for (var n = 0; n < 4; n++) { eye.u += (90 * (eye.ax - eye.x) - 19 * eye.u) * h; eye.x += eye.u * h; eye.v += (90 * (eye.ay - eye.y) - 19 * eye.v) * h; eye.y += eye.v * h; }
    if (Math.abs(eye.ax - eye.x) + Math.abs(eye.ay - eye.y) < 0.0008 && Math.abs(eye.u) + Math.abs(eye.v) < 0.004) { eye.x = eye.ax; eye.y = eye.ay; eye.u = eye.v = 0; } else busy = true;
    knocks = knocks.filter(function (k) { if (t < k.at) return busy = true; k.b.v.z -= k.push; return false; });
    blocks.forEach(function (b) { for (var q in STIFF) {
      var a = b.to[q]; if (b.at[q] === a && !b.v[q]) continue;
      for (var k = 0; k < 4; k++) { b.v[q] += (STIFF[q][0] * (a - b.at[q]) - STIFF[q][1] * b.v[q]) * h; b.at[q] += b.v[q] * h; }
      if (Math.abs(a - b.at[q]) < 0.08 && Math.abs(b.v[q]) < 1) { b.at[q] = a; b.v[q] = 0; } else busy = true;
    } });
    if (room.at !== room.to) {
      for (var i = 0; i < 4; i++) { room.v += (75 * (room.to - room.at) - 17.4 * room.v) * h; room.at += room.v * h; }
      if (Math.abs(room.to - room.at) < 0.5 && Math.abs(room.v) < 4) { room.at = room.to; room.v = 0; } else busy = true;
      stretch();
    }
    draw(); running = busy ? requestAnimationFrame(step) : 0; if (!running) grid.classList.remove('moving');
  }
  function wake() { if (!width) return; if (still.matches) return land(); if (!running) { grid.classList.add('moving'); last = performance.now(); running = requestAnimationFrame(step); } }

  /* A push is felt by all: the knock runs outward from the block, and each one dips as it passes, the far ones later and less. */
  function knock(from) {
    if (still.matches) return; var now = performance.now(), c = from.at, x = c.x + c.w / 2, y = c.y + c.h / 2;
    knocks = blocks.filter(function (b) { return b !== from; }).map(function (b) { var far = Math.hypot(b.at.x + b.at.w / 2 - x, b.at.y + b.at.h / 2 - y); return { b: b, at: now + 30 + far * 0.3, push: 460 * Math.max(0.35, 1 - far / 1300) }; }); wake();
  }

  /* The story of the chosen one, on paper beside its picture. */
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function name(key) { return by[key].el.querySelector('.what').textContent.trim(); }
  function story(b) {
    var a = ABOUT[b.key] || { is: b.el.querySelector('.desc').textContent, more: [] }, p = el('div', 'paper'), h = el('h3', '', name(b.key)); h.tabIndex = -1; p.append(h, el('p', 'is', a.is)); if (a.big) p.append(el('p', 'big', a.big), el('p', 'of', a.of));
    var ul = el('ul'); a.more.forEach(function (t, i) { var li = el('li', '', t); li.insertAdjacentHTML('afterbegin', '<svg aria-hidden="true"><use href="#star-' + (i % 4 + 1) + '"/></svg>'); ul.append(li); });
    var go = el('p', 'go'); b.el.querySelectorAll('.meta a').forEach(function (l) { l = l.cloneNode(true); l.target = '_blank'; l.rel = 'noopener'; if (l.textContent === 'Site') l.lastChild.data = 'Visit site'; go.append(l); });
    var x = el('button', 'shut'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M1 3L4 0L10 7L17 1L19 3L13 10L20 17L17 20L10 13L3 19L0 17L7 10Z"/></svg>'; x.onclick = function () { shut(); };
    p.append(ul, el('p', 'made', a.made || ''), go, x); return p;
  }
  function away(p, quick) { /* the paper closes like a drawer, then goes */
    if (quick || still.matches) return p.remove(); p.inert = true; p.classList.add('gone'); setTimeout(function () { p.remove(); }, 620);
  }
  function choose(key) {
    var was = chosen && by[chosen]; if (!was) down = null; if (was) { was.el.classList.remove('main'); away(was.paper); }
    var b = by[key]; chosen = key; b.hover = b.down = false; var place = ORDER.indexOf(key); if (!was) from = place - 2; from = Math.max(place - STAIRS.show + 1, Math.min(from, place - 1)); b.paper = story(b); /* its neighbours stay in sight */ b.el.insertBefore(b.paper, b.edge); b.el.classList.add('main'); grid.classList.add('telling'); plan(); knock(b); b.paper.querySelector('h3').focus({ preventScroll: true });
    var top = grid.getBoundingClientRect().top + b.to.y - Math.round(MARGIN * Math.min(1, width / 948)), end = top + b.to.h + MARGIN + (ORDER.length > STAIRS.show + 1 ? 44 : 0), over = end + 24 - innerHeight, by_ = top < 24 ? top - 24 : over > 0 ? Math.min(over, top - 24) : 0;
    if (by_) scrollBy({ top: by_, behavior: still.matches ? 'auto' : 'smooth' });
  }
  function shut(quick) {
    if (!chosen) return; var b = by[chosen], inside = b.el.contains(document.activeElement), p = b.paper; chosen = null; b.el.classList.remove('main'); grid.classList.remove('telling'); away(p, quick);
    if (inside) b.el.querySelector('.what a').focus({ preventScroll: true }); if (!quick) { plan(); knock(b); }
  }
  function next(n) { choose(ORDER[(ORDER.indexOf(chosen) + n + ORDER.length) % ORDER.length]); }

  ORDER.forEach(function (key) {
    var e = grid.querySelector('.p-' + key);
    function on(type, fn) { e.addEventListener(type, function (ev) { if (by[key]) fn(by[key], ev); }); }
    on('pointerenter', function (b, ev) { if (ev.pointerType === 'mouse' && !b.main) { b.hover = true; heights(); } });
    on('pointerleave', function (b) { b.hover = b.down = false; heights(); });
    on('pointerdown', function (b, ev) { if (!ev.button && !b.main) { b.down = true; heights(); } });
    ['pointerup', 'pointercancel'].forEach(function (t) { on(t, function (b) { b.down = false; heights(); }); });
    on('focusin', function (b, ev) { if (!b.main && ev.target.matches(':focus-visible')) { b.hover = true; heights(); } });
    on('focusout', function (b) { b.hover = false; heights(); });
    on('click', function (b, ev) {
      if (ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || !ev.target.closest(b.small ? '.card' : '.shot, .what a')) return;
      ev.preventDefault(); if (b.main) shut(); else choose(key);
    });
  });
  document.addEventListener('keydown', function (e) { if (!chosen || e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'Escape') shut(); else if (e.key === 'ArrowRight') next(1); else if (e.key === 'ArrowLeft') next(-1); else return; e.preventDefault(); });
  document.addEventListener('click', function (e) { if (chosen && e.target.isConnected && !e.target.closest('.works .card, .belt')) shut(); });

  var inSight = false; new IntersectionObserver(function (e) { inSight = e[e.length - 1].isIntersecting; }).observe(grid);
  function look(x, y) { eye.ax = x; eye.ay = y; wake(); }
  addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' && inSight && width && !still.matches) look(0.8 + 0.28 * e.clientX / innerWidth, 0.78 + 0.24 * e.clientY / innerHeight); }, { passive: true });
  document.documentElement.addEventListener('pointerleave', function () { if (!still.matches) look(1, 1); });

  function fit() {
    if (!wide.matches) { if (width) clear(); return; }
    if (grid.clientWidth === width) return; if (!width) build(); width = grid.clientWidth; var c = chosen; chosen = null; plan(); if (c) { chosen = c; plan(); } land(); /* the picture sizes come from the blocks at rest */
  }
  fit(); new ResizeObserver(fit).observe(grid);
  /* They stand up out of the paper the first time they come into sight. */
  new IntersectionObserver(function (seen, me) { if (seen[seen.length - 1].isIntersecting) { me.disconnect(); shown = true; if (width) heights(); } }, { rootMargin: '0px 0px -22% 0px' }).observe(grid);
  window.blocks = { arrange: function (how) { clear(); FIT = how; fit(); } }; /* for trying other arrangements */
})();
