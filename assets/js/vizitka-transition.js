/*
 * Плавный переход на 3D-визитку без перезагрузки страницы.
 *
 * Клик по ссылке на /vizitka/ раскрывает из кнопки полноэкранный слой, к центру прилетает
 * карточка, внутри слоя загружается /vizitka/?embed=1, и 3D-визитка выплывает из глубины.
 * Адрес меняется на /vizitka/ через history.pushState, поэтому прямые заходы, обновление
 * страницы и SEO работают как раньше. «Назад» в браузере, кнопка «← TTX.dev» и Esc
 * сворачивают слой обратно в кнопку.
 */
(function () {
  'use strict';

  var PATH = '/vizitka/';
  var THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
  var CARD_RATIO = 1134 / 2041;
  var EASE = 'cubic-bezier(.76,0,.18,1)';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  if (!window.history || !history.pushState || !Element.prototype.animate) return;

  var layer = null;
  var frame = null;
  var ghost = null;
  var source = null;
  var opened = false;
  var busy = false;
  var revealed = false;
  var openDone = false;
  var frameReady = false;
  var readyTimer = 0;
  var homeTitle = document.title;
  var homeUrl = location.href;
  var skipPop = false;
  var inerted = [];
  var prefetched = false;

  function isVizitkaLink(a) {
    if (!a || a.target && a.target !== '_self' || a.hasAttribute('download')) return false;
    try {
      var u = new URL(a.href, location.href);
      return u.origin === location.origin && u.pathname === PATH && !u.hash;
    } catch (e) { return false; }
  }

  function prefetch() {
    if (prefetched) return;
    prefetched = true;
    [[PATH + '?embed=1'], [PATH + 'styles.css'], [PATH + 'app.js'], [PATH + 'ttx-vizitka-lico.png'], [THREE_URL, true]].forEach(function (item) {
      var l = document.createElement('link');
      l.rel = 'prefetch';
      l.href = item[0];
      if (item[1]) l.crossOrigin = 'anonymous';
      document.head.appendChild(l);
    });
  }

  // Фон раскрывается через transform: такую анимацию ведёт GPU, и она не дёргается,
  // пока визитка в iframe грузит three.js и собирает сцену в главном потоке.
  function rectTransform(r) {
    var w = window.innerWidth;
    var h = window.innerHeight;
    return 'translate(' + r.left + 'px,' + r.top + 'px) scale(' + Math.max(0.01, r.width / w) + ',' + Math.max(0.01, r.height / h) + ')';
  }

  function sourceRect() {
    if (source && source.isConnected) {
      var r = source.getBoundingClientRect();
      if (r.width && r.bottom > 0 && r.top < window.innerHeight) return r;
    }
    var cx = window.innerWidth / 2;
    var cy = window.innerHeight / 2;
    return { left: cx - 60, right: cx + 60, top: cy - 22, bottom: cy + 22, width: 120, height: 44 };
  }

  function ghostWidth() {
    var w = window.innerWidth;
    var h = window.innerHeight;
    return Math.round(Math.min(w * (w < h ? 0.86 : 0.5), (h * 0.62) / CARD_RATIO, 620));
  }

  function setInert(on) {
    if (on) {
      inerted = [];
      Array.prototype.forEach.call(document.body.children, function (el) {
        if (el === layer || el.tagName === 'SCRIPT' || el.inert) return;
        el.inert = true;
        inerted.push(el);
      });
    } else {
      inerted.forEach(function (el) { el.inert = false; });
      inerted = [];
    }
  }

  function post(ev) {
    if (frame && frame.contentWindow) frame.contentWindow.postMessage({ type: 'ttx-vizitka', ev: ev }, location.origin);
  }

  function reveal() {
    if (revealed || !frame) return;
    revealed = true;
    clearTimeout(readyTimer);
    post('start');
    frame.style.visibility = 'visible';
    frame.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduce.matches ? 200 : 520, easing: 'ease-out', fill: 'both' });
    try { frame.focus({ preventScroll: true }); } catch (e) {}
    if (ghost) {
      var g = ghost;
      ghost = null;
      g.animate([
        { transform: 'translate(-50%,-50%) perspective(1100px) rotateX(8deg) rotateY(-14deg) scale(1)', opacity: 1, offset: 0 },
        { transform: 'translate(-50%,-50%) perspective(1100px) rotateX(-20deg) rotateY(-150deg) scale(.5)', opacity: 0 }
      ], { duration: 560, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' }).onfinish = function () { g.remove(); };
    }
  }

  function maybeReveal() {
    if (openDone && frameReady) reveal();
  }

  function open(link, push) {
    if (opened || busy) return;
    opened = true;
    busy = true;
    revealed = false;
    openDone = false;
    frameReady = false;
    source = link || source;
    homeTitle = document.title;
    if (push) {
      homeUrl = location.href;
      history.pushState({ ttxVizitka: 1 }, '', PATH);
    }
    document.title = 'Визитка TTX.dev';

    layer = document.createElement('div');
    layer.className = 'vz-layer';
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-modal', 'true');
    layer.setAttribute('aria-label', 'Визитка TTX.dev');

    frame = document.createElement('iframe');
    frame.className = 'vz-layer__frame';
    frame.title = 'Интерактивная 3D-визитка TTX.dev';
    frame.setAttribute('allow', 'clipboard-write; fullscreen');
    frame.src = PATH + '?embed=1';
    var bg = document.createElement('div');
    bg.className = 'vz-layer__bg';
    layer.appendChild(bg);
    layer.appendChild(frame);

    var still = reduce.matches;
    if (!still) {
      ghost = document.createElement('img');
      ghost.className = 'vz-layer__ghost';
      ghost.src = PATH + 'ttx-vizitka-lico.png';
      ghost.alt = '';
      ghost.decoding = 'async';
      ghost.style.width = ghostWidth() + 'px';
      layer.appendChild(ghost);
    }

    document.body.appendChild(layer);
    document.documentElement.classList.add('vz-open');
    setInert(true);
    if (window.TTXAnalytics && TTXAnalytics.goal) TTXAnalytics.goal('open_vizitka');

    var r = sourceRect();
    var anim;
    if (still) {
      anim = layer.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
    } else {
      anim = bg.animate([{ transform: rectTransform(r) }, { transform: 'none' }],
        { duration: 720, easing: EASE });
      var gw = ghostWidth();
      var dx = (r.left + r.width / 2) - window.innerWidth / 2;
      var dy = (r.top + r.height / 2) - window.innerHeight / 2;
      var s = Math.max(0.08, r.width / gw);
      ghost.animate([
        { transform: 'translate(-50%,-50%) translate(' + dx + 'px,' + dy + 'px) perspective(1100px) rotateY(-80deg) scale(' + s + ')', opacity: 0 },
        { transform: 'translate(-50%,-50%) translate(' + dx * 0.35 + 'px,' + dy * 0.35 + 'px) perspective(1100px) rotateX(14deg) rotateY(-34deg) scale(.82)', opacity: 1, offset: 0.55 },
        { transform: 'translate(-50%,-50%) perspective(1100px) rotateX(8deg) rotateY(-14deg) scale(1)', opacity: 1 }
      ], { duration: 900, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' });
    }

    anim.onfinish = function () {
      busy = false;
      openDone = true;
      layer && layer.classList.add('is-open');
      maybeReveal();
    };
    readyTimer = setTimeout(function () { frameReady = true; maybeReveal(); }, 6000);
  }

  function close() {
    if (!opened || busy || !layer) return;
    busy = true;
    clearTimeout(readyTimer);
    var l = layer;
    var f = frame;
    var g = ghost;
    layer = frame = ghost = null;
    if (g) g.remove();
    document.title = homeTitle;
    setInert(false);
    document.documentElement.classList.remove('vz-open');

    var done = function () {
      l.remove();
      opened = false;
      busy = false;
      if (source && source.isConnected) {
        try { source.focus({ preventScroll: true }); } catch (e) {}
      }
    };
    if (reduce.matches) {
      l.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: 'ease-in', fill: 'forwards' }).onfinish = done;
      return;
    }
    f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-in', fill: 'forwards' });
    var bgEl = l.querySelector('.vz-layer__bg');
    bgEl.animate([{ transform: 'none' }, { transform: rectTransform(sourceRect()) }],
      { duration: 620, delay: 120, easing: EASE, fill: 'forwards' });
    l.animate([{ opacity: 1 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }],
      { duration: 740, easing: 'linear', fill: 'forwards' }).onfinish = done;
  }

  // Слой закрываем сразу, не дожидаясь браузерной истории (во встроенных окнах
  // history.back() может не сработать). Адрес возвращаем шагом назад, а если шага
  // не случилось, подменяем его на адрес главной.
  function requestClose() {
    if (!opened) return;
    var pushed = history.state && history.state.ttxVizitka;
    if (busy) {
      var wait = setInterval(function () { if (!busy) { clearInterval(wait); requestClose(); } }, 50);
      return;
    }
    close();
    if (!pushed) return;
    skipPop = true;
    history.back();
    setTimeout(function () {
      if (history.state && history.state.ttxVizitka) {
        try { history.replaceState(null, '', homeUrl); } catch (e) {}
      }
      skipPop = false;
    }, 400);
  }

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!isVizitkaLink(a)) return;
    e.preventDefault();
    open(a, true);
  });

  ['pointerover', 'focusin', 'touchstart'].forEach(function (type) {
    document.addEventListener(type, function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (isVizitkaLink(a)) prefetch();
    }, { passive: true });
  });

  window.addEventListener('message', function (e) {
    if (e.origin !== location.origin || !frame || e.source !== frame.contentWindow) return;
    var d = e.data;
    if (!d || d.type !== 'ttx-vizitka') return;
    if (d.ev === 'ready') { frameReady = true; maybeReveal(); }
    else if (d.ev === 'close') requestClose();
  });

  window.addEventListener('popstate', function (e) {
    if (skipPop) { skipPop = false; return; }
    var wantOpen = !!(e.state && e.state.ttxVizitka);
    if (wantOpen && !opened) open(source, false);
    else if (!wantOpen && opened) {
      if (busy) {
        // закрытие во время раскрытия: дождаться конца анимации
        var wait = setInterval(function () { if (!busy) { clearInterval(wait); close(); } }, 50);
      } else close();
    }
  });

  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && opened) requestClose();
  });
})();
