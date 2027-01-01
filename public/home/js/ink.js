/* Shared by everything that moves on the home page: the common beat, the draw loop, pointer pushes and a little WebGL. */
window.ink = (function () {
  var still = matchMedia('(prefers-reduced-motion: reduce)');
  var hero = document.getElementById('hero');

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }

  /* One beat for everything: 60 a second, also on 120 Hz screens, all on the same frames. If the computer cannot keep up
     it drops to 30 and the cat and branch are drawn a little coarser. Returns whether to draw on this frame. */
  var beat = (function () {
    var last = -1e9, at = -1, prev = 0, go = false, count = 0, sum = 0;
    function beat(t) {
      if (t === at) return go;
      var d = t - prev; prev = at = t;
      go = t - last >= (beat.slow ? 30 : 13); if (go) last = t;
      if (!beat.slow && d < 250 && !/wait|pop/.test(hero.className)) {
        sum += d;
        if (++count === 90) {
          if (sum / count > 24) { beat.slow = true; hero.dispatchEvent(new Event('easeoff')); }
          count = sum = 0;
        }
      }
      return go;
    }
    return beat;
  })();

  /* Calls draw(seconds since the last one, time) on the beat while `el` is on screen and ready() holds. (Only touching the edge of the screen
     does not count: the opening does that the whole time someone reads About.)
     Returns a function that starts it again after something has changed. */
  function loop(el, ready, draw, margin) {
    var seen = !margin, running = false, before = 0;
    function frame(t) {
      if (!seen || still.matches || !ready()) { running = false; return; }
      requestAnimationFrame(frame);
      if (!beat(t)) return;
      var h = Math.min(0.05, Math.max(0, (t - before) / 1000)); before = t;
      if (h) draw(h, t); /* the first frame after a pause can carry no time at all, and speeds are divided by it */
    }
    function run() {
      if (running || !seen || still.matches || !ready()) return;
      running = true; before = performance.now(); requestAnimationFrame(frame);
    }
    new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; run(); }, { rootMargin: margin || '-2px' }).observe(el);
    return run;
  }

  /* Adds pointer speed to push = [x, y]; move() takes a point in the drawing's own pixels. */
  function pusher(push) {
    var old = null;
    return {
      move: function (x, y, time) {
        if (old && time - old[2] < 120) for (var i = 0; i < 2; i++) push[i] = clamp(push[i] + ((i ? y : x) - old[i]) * 0.012, -2.5, 2.5);
        old = [x, y, time];
      },
      end: function () { old = null; }
    };
  }

  /* Keeps a canvas as sharp as the screen, but never larger than its drawing (w by h). */
  function fit(canvas, w, h, draw) {
    return function () {
      var width = Math.min(w, Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, beat.slow ? 1.25 : 2)));
      if (!width || width === canvas.width) return;
      canvas.width = width; canvas.height = Math.round(width * h / w); draw();
    };
  }

  /* Settles when a picture has loaded. Decoding it early only saves a hitch: browsers may refuse or stall, so it is never waited on for long. */
  function loaded(img) {
    return new Promise(function (done, fail) {
      if (img.complete) return img.naturalWidth ? done() : fail(new Error('picture failed'));
      img.addEventListener('load', done, { once: true }); img.addEventListener('error', fail, { once: true });
    }).then(function () {
      return Promise.race([img.decode().catch(function () {}), new Promise(function (done) { setTimeout(done, 1200); })]);
    });
  }

  /* The still picture, for browsers that cannot run the moving one. */
  function picture(box, src) {
    if (box.querySelector('img')) return;
    var img = new Image(); img.alt = ''; img.src = src; img.style.cssText = 'left:0;top:0;width:100%';
    box.textContent = ''; box.appendChild(img); return img.decode();
  }

  /* A ready-to-use program; its attributes take places 0, 1, 2 in the order named. Null if the card refuses it. */
  function program(gl, vertex, fragment, names) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].forEach(function (s) {
      var shader = gl.createShader(s[0]); gl.shaderSource(shader, s[1]); gl.compileShader(shader); gl.attachShader(p, shader);
    });
    names.forEach(function (n, i) { gl.bindAttribLocation(p, i, n); });
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    gl.useProgram(p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); return p;
  }
  function attribute(gl, place, size, data, use) {
    var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), use || gl.STATIC_DRAW);
    gl.enableVertexAttribArray(place); gl.vertexAttribPointer(place, size, gl.FLOAT, false, 0, 0); return b;
  }
  function triangles(gl, list) {
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(list), gl.STATIC_DRAW);
  }
  function texture(gl, img, mipmaps) {
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); if (mipmaps) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmaps ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
  }

  /* Cuts a piece P of a packed sheet into a grid of about `cell` pixels: calls point(x, y, u, v) for every corner. */
  function grid(P, sheet, cell, first, list, point) {
    var nx = Math.max(2, Math.round(P.w / cell)), ny = Math.max(2, Math.round(P.h / cell));
    for (var j = 0; j <= ny; j++) for (var i = 0; i <= nx; i++) {
      point(P.x + P.w * i / nx, P.y + P.h * j / ny, (P.u + P.w * i / nx) / sheet[0], (P.v + P.h * j / ny) / sheet[1]);
      if (i < nx && j < ny) { var k = first + j * (nx + 1) + i; list.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1); }
    }
  }

  return { still: still, clamp: clamp, beat: beat, loop: loop, pusher: pusher, fit: fit, loaded: loaded, picture: picture, program: program, attribute: attribute, triangles: triangles, texture: texture, grid: grid, rig: {} };
})();
