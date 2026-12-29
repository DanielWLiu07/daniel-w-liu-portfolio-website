/* A refresh never lands between the opening picture and the page: it goes to whichever is nearer. Further down, it keeps your place. */
(function () {
  var info = document.getElementById('top'), key = 'home-scroll', saved = null, moved = false;
  if (!info || !('scrollRestoration' in history)) return;
  function edge() { return Math.round(info.getBoundingClientRect().top + scrollY); }
  function settle(past) { /* past: how far below the start of the page's text */
    var e = edge(); scrollTo({ top: past >= 0 ? e + past : e + past < e / 2 ? 0 : e, behavior: 'instant' });
  }
  history.scrollRestoration = 'manual';
  addEventListener('pagehide', function () { try { sessionStorage.setItem(key, scrollY - edge()); } catch (e) {} });
  addEventListener('pageshow', function (e) { var past = scrollY - edge(); if (e.persisted && past < 0) settle(past); });

  var nav = performance.getEntriesByType('navigation')[0]; if (!nav || nav.type === 'navigate') return;
  try { saved = sessionStorage.getItem(key); } catch (e) {}
  if (saved === null) return;
  saved = +saved; settle(saved);
  /* Once more after pictures and any #link have had their say, unless the reader has already moved. */
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (n) { addEventListener(n, function () { moved = true; }, { passive: true, once: true }); });
  addEventListener('load', function () { requestAnimationFrame(function () { if (!moved) settle(saved); }); });
})();
