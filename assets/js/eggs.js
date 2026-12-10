/*
 * Пасхалки. Скрипт лёгкий и ничего не делает, пока посетитель их не ищет:
 * ни сетевых запросов, ни постоянной анимации. Тексты на ru/kk/en лежат здесь же.
 *
 *   console   приветствие в DevTools, ttx.help()
 *   terminal  набрать «sudo» (или ~), на телефоне 3 касания по «©» в подвале
 *   konami    ↑↑↓↓←→←→BA (на телефоне свайпы ↑↑↓↓←→←→ и два касания): метель и гирлянда
 *   rocket    7 кликов по логотипу
 *   midnight  00:00 по времени посетителя, 31.12 обратный отсчёт и салют
 *   debug     набрать «debug»: так сайт видит разработчик
 *   drifts    набрать «snow», «снег» или «қар»: снег копится сугробом
 *   collector счётчик найденных пасхалок
 */
(function () {
  'use strict';

  var LANG = { ru: 'ru', kk: 'kk', en: 'en' }[window.TTX_LANG] || 'ru';
  var STORE = 'ttx:eggs';
  var EGGS = ['console', 'terminal', 'konami', 'rocket', 'midnight', 'debug', 'drifts', 'collector'];

  var TXT = {
    ru: {
      names: {
        console: 'Консоль разработчика', terminal: 'Терминал', konami: 'Метель', rocket: 'Ракета',
        midnight: 'Полночь', debug: 'Режим отладки', drifts: 'Сугробы', collector: 'Коллекционер',
      },
      hints: {
        console: 'Загляните туда, где сидят разработчики (F12)', terminal: 'Права администратора просят одним словом',
        konami: 'Код из старых приставок', rocket: 'Логотипу нравится, когда его много раз трогают',
        midnight: 'Зайдите на сайт ровно в полночь', debug: 'Что пишет разработчик, когда всё сломалось?',
        drifts: 'Попросите у сайта снега. Словами', collector: 'Найдите все остальные',
      },
      found: 'Пасхалка найдена',
      counter: 'Пасхалки',
      all: 'Вы нашли все пасхалки! Таких внимательных людей мы любим. Напишите в Telegram «нашёл все пасхалки», расскажем, как они сделаны.',
      allTitle: 'С Новым годом!',
      close: 'Закрыть',
      rocket: 'Поехали! Логотип улетел за подарками',
      blizzard: 'Метель! ↑↑↓↓←→←→BA принят',
      drifts: 'Снег пошёл всерьёз. Esc, чтобы растаял',
      debugBar: 'DEBUG · так сайт видит разработчик · Esc, чтобы выйти',
      commit: 'git commit -m "новый день"',
      newDay: 'Полночь. Новый день, новые задачи',
      countdown: 'До 2027 года',
      happy: 'С Новым 2027 годом!',
      termTitle: 'ttx@ttxdev.kz: ~',
      termHello: 'Терминал ttx.dev. Введите help, чтобы увидеть команды.',
      termPh: 'команда…',
      unknown: 'команда не найдена: {c}. Попробуйте help',
      help: [
        'help      список команд',
        'whoami    кто вы на этом сайте',
        'about     кто мы',
        'ls        что лежит на сервере',
        'price     как считается цена',
        'deploy    выкатить релиз',
        'hire      работа в студии',
        'brief     оставить заявку',
        'snow      метель',
        'debug     режим отладки',
        'eggs      найденные пасхалки',
        'date      который час',
        'clear     очистить экран',
        'exit      закрыть терминал',
      ],
      whoami: 'guest. Но после заявки станете client',
      about: 'ttx.dev: студия разработки. CRM, кабинеты, Telegram-боты, 1С. Без менеджеров: задачу обсуждаете с разработчиком.',
      ls: 'crm/  bots/  1c-integration/  portal/  mobile/  secret-plans-2027.txt',
      cat: 'Доступ запрещён. Но вы можете стать частью этих планов: команда brief',
      price: 'Цена = База (сложность) × K (пользователи) × K (данные). Калькулятор ниже, открываю…',
      deploy: ['Сборка проекта…', 'Тесты: 128 из 128 зелёные', 'Выкатываем на прод…', 'Готово. Прод жив, пятница не пострадала 🎉'],
      hire: 'Ищем людей, которые открыли терминал на сайте студии. Вы подходите. Пишите в Telegram: @{tg}',
      brief: 'Открываю форму заявки…',
      sudoRm: 'Хорошая попытка. Прод защищён лучше, чем кажется 😉',
      sudo: '[sudo] пароль для guest: ********\nПрава выданы. Шутка, вы и так всё можете: help',
      eggsList: 'Найдено {n} из {t}:',
      matrix: 'Запускаю «01 Запуск»…',
      consoleHi: 'Привет, коллега! Раз вы здесь, значит, любите заглядывать под капот.',
      consoleHire: 'Мы делаем CRM, ботов и интеграции. Хотите в команду или есть задача? Telegram: @{tg}',
      consoleHelp: 'Наберите ttx.help(), чтобы найти секреты сайта.',
      consoleList: 'Команды: ttx.terminal(), ttx.snow(), ttx.debug(), ttx.eggs()',
    },
    kk: {
      names: {
        console: 'Әзірлеуші консолі', terminal: 'Терминал', konami: 'Боран', rocket: 'Зымыран',
        midnight: 'Түн ортасы', debug: 'Жөндеу режимі', drifts: 'Қар үйінділері', collector: 'Жинаушы',
      },
      hints: {
        console: 'Әзірлеушілер отыратын жерге қараңыз (F12)', terminal: 'Әкімші құқығын бір сөзбен сұрайды',
        konami: 'Ескі приставкалардың коды', rocket: 'Логотипті бірнеше рет басқанды ұнатады',
        midnight: 'Сайтқа дәл түн ортасында кіріңіз', debug: 'Бәрі бұзылғанда әзірлеуші не жазады?',
        drifts: 'Сайттан қар сұраңыз. Сөзбен', collector: 'Қалғанының бәрін табыңыз',
      },
      found: 'Пасхалка табылды',
      counter: 'Пасхалкалар',
      all: 'Сіз барлық пасхалкаларды таптыңыз! Осындай мұқият адамдарды жақсы көреміз. Telegram-ға «барлық пасхалканы таптым» деп жазыңыз, қалай жасалғанын айтып береміз.',
      allTitle: 'Жаңа жылыңызбен!',
      close: 'Жабу',
      rocket: 'Кеттік! Логотип сыйлық алуға ұшты',
      blizzard: 'Боран! ↑↑↓↓←→←→BA қабылданды',
      drifts: 'Қар қалың жауды. Еріту үшін Esc',
      debugBar: 'DEBUG · сайтты әзірлеуші осылай көреді · шығу үшін Esc',
      commit: 'git commit -m "жаңа күн"',
      newDay: 'Түн ортасы. Жаңа күн, жаңа міндеттер',
      countdown: '2027 жылға дейін',
      happy: '2027 Жаңа жылыңызбен!',
      termTitle: 'ttx@ttxdev.kz: ~',
      termHello: 'ttx.dev терминалы. Командаларды көру үшін help жазыңыз.',
      termPh: 'команда…',
      unknown: 'команда табылмады: {c}. help жазып көріңіз',
      help: [
        'help      командалар тізімі',
        'whoami    сіз бұл сайтта кімсіз',
        'about     біз кімбіз',
        'ls        серверде не бар',
        'price     баға қалай есептеледі',
        'deploy    релизді шығару',
        'hire      студияда жұмыс',
        'brief     өтінім қалдыру',
        'snow      боран',
        'debug     жөндеу режимі',
        'eggs      табылған пасхалкалар',
        'date      сағат қанша',
        'clear     экранды тазалау',
        'exit      терминалды жабу',
      ],
      whoami: 'guest. Өтінімнен кейін client боласыз',
      about: 'ttx.dev: әзірлеу студиясы. CRM, кабинеттер, Telegram-боттар, 1С. Менеджерсіз: міндетті әзірлеушімен талқылайсыз.',
      ls: 'crm/  bots/  1c-integration/  portal/  mobile/  secret-plans-2027.txt',
      cat: 'Кіруге тыйым салынған. Бірақ осы жоспардың бөлігі бола аласыз: brief командасы',
      price: 'Баға = Негіз (күрделілік) × K (пайдаланушылар) × K (деректер). Калькулятор төменде, ашып жатырмын…',
      deploy: ['Жобаны құрастыру…', 'Тесттер: 128/128 жасыл', 'Продқа шығарып жатырмыз…', 'Дайын. Прод тірі, жұма зардап шекпеді 🎉'],
      hire: 'Студия сайтында терминал ашқан адамдарды іздейміз. Сіз сәйкес келесіз. Telegram: @{tg}',
      brief: 'Өтінім формасын ашып жатырмын…',
      sudoRm: 'Жақсы әрекет. Прод көрінгеннен де жақсы қорғалған 😉',
      sudo: '[sudo] guest құпиясөзі: ********\nҚұқық берілді. Әзіл, сіз онсыз да бәрін істей аласыз: help',
      eggsList: '{t} ішінен {n} табылды:',
      matrix: '«01 Запуск» іске қосылуда…',
      consoleHi: 'Сәлем, әріптес! Мұнда болсаңыз, капоттың астына қарағанды ұнатасыз.',
      consoleHire: 'Біз CRM, боттар және интеграциялар жасаймыз. Командаға қосылғыңыз келе ме, әлде міндет бар ма? Telegram: @{tg}',
      consoleHelp: 'Сайттың құпияларын табу үшін ttx.help() теріңіз.',
      consoleList: 'Командалар: ttx.terminal(), ttx.snow(), ttx.debug(), ttx.eggs()',
    },
    en: {
      names: {
        console: 'Developer console', terminal: 'Terminal', konami: 'Blizzard', rocket: 'Rocket',
        midnight: 'Midnight', debug: 'Debug mode', drifts: 'Snowdrifts', collector: 'Collector',
      },
      hints: {
        console: 'Look where developers live (F12)', terminal: 'Admin rights are asked for in one word',
        konami: 'A code from old game consoles', rocket: 'The logo likes being clicked. A lot',
        midnight: 'Visit exactly at midnight', debug: 'What does a developer type when everything breaks?',
        drifts: 'Ask the site for snow. In words', collector: 'Find all the others',
      },
      found: 'Easter egg found',
      counter: 'Easter eggs',
      all: 'You found every easter egg! We love attentive people. Message us on Telegram “found all the eggs” and we’ll tell you how they were made.',
      allTitle: 'Happy New Year!',
      close: 'Close',
      rocket: 'Liftoff! The logo went to fetch presents',
      blizzard: 'Blizzard! ↑↑↓↓←→←→BA accepted',
      drifts: 'It’s snowing for real. Esc to melt',
      debugBar: 'DEBUG · how a developer sees the site · Esc to exit',
      commit: 'git commit -m "new day"',
      newDay: 'Midnight. New day, new tasks',
      countdown: 'Until 2027',
      happy: 'Happy New Year 2027!',
      termTitle: 'ttx@ttxdev.kz: ~',
      termHello: 'ttx.dev terminal. Type help to see the commands.',
      termPh: 'command…',
      unknown: 'command not found: {c}. Try help',
      help: [
        'help      list commands',
        'whoami    who you are here',
        'about     who we are',
        'ls        what’s on the server',
        'price     how the price is calculated',
        'deploy    ship a release',
        'hire      working at the studio',
        'brief     send a request',
        'snow      blizzard',
        'debug     debug mode',
        'eggs      found easter eggs',
        'date      what time is it',
        'clear     clear the screen',
        'exit      close the terminal',
      ],
      whoami: 'guest. Send a request and you become client',
      about: 'ttx.dev: a development studio. CRM, client portals, Telegram bots, 1C. No managers: you talk to the developer directly.',
      ls: 'crm/  bots/  1c-integration/  portal/  mobile/  secret-plans-2027.txt',
      cat: 'Permission denied. But you can become part of these plans: run brief',
      price: 'Price = Base (complexity) × K (users) × K (data). The calculator is below, opening…',
      deploy: ['Building…', 'Tests: 128 of 128 green', 'Shipping to prod…', 'Done. Prod is alive and Friday survived 🎉'],
      hire: 'We are looking for people who open a terminal on a studio website. That’s you. Telegram: @{tg}',
      brief: 'Opening the request form…',
      sudoRm: 'Nice try. Prod is better protected than it looks 😉',
      sudo: '[sudo] password for guest: ********\nAccess granted. Kidding, you can already do everything: help',
      eggsList: 'Found {n} of {t}:',
      matrix: 'Launching “01 Launch”…',
      consoleHi: 'Hi, fellow developer! If you’re here, you like looking under the hood.',
      consoleHire: 'We build CRMs, bots and integrations. Want to join or have a project? Telegram: @{tg}',
      consoleHelp: 'Type ttx.help() to find the site’s secrets.',
      consoleList: 'Commands: ttx.terminal(), ttx.snow(), ttx.debug(), ttx.eggs()',
    },
  };
  var T = TXT[LANG];
  var TG = (window.TTX_CONFIG && window.TTX_CONFIG.contacts && window.TTX_CONFIG.contacts.telegram) || 'ttx_dev';

  function fmt(s, v) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return v && v[k] != null ? v[k] : m; }); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function busy() { return document.body.classList.contains('is-matrix-active'); }
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fx = window.TTX_COSMOS_FX = window.TTX_COSMOS_FX || {};

  /* ---------- учёт найденного ---------- */
  var found = [];
  try { found = JSON.parse(localStorage.getItem(STORE) || '[]').filter(function (k) { return EGGS.indexOf(k) >= 0; }); } catch (e) { found = []; }
  function save() { try { localStorage.setItem(STORE, JSON.stringify(found)); } catch (e) { /* приватный режим */ } }

  var toastBox;
  function toast(text, sub) {
    if (!toastBox) { toastBox = el('div', 'egg-toasts'); toastBox.setAttribute('aria-live', 'polite'); document.body.appendChild(toastBox); }
    var t = el('div', 'egg-toast', (sub ? '<small>' + esc(sub) + '</small>' : '') + esc(text));
    toastBox.appendChild(t);
    setTimeout(function () { t.classList.add('is-leaving'); }, 4200);
    setTimeout(function () { t.remove(); }, 4600);
  }

  function mark(key) {
    if (found.indexOf(key) >= 0) return false;
    found.push(key);
    save();
    renderCounter(true);
    if (window.ym && window.TTX_CONFIG && window.TTX_CONFIG.analytics) {
      try { window.ym(Number(window.TTX_CONFIG.analytics.yandexMetrikaId), 'reachGoal', 'egg_' + key); } catch (e) { /* нет метрики */ }
    }
    if (key !== 'collector' && found.length >= EGGS.length - 1 && found.indexOf('collector') < 0) {
      setTimeout(function () { mark('collector'); celebrate(); }, 900);
    }
    return true;
  }

  /* ---------- 8. счётчик-игрушка ---------- */
  var counter, panel;
  function renderCounter(bump) {
    if (!found.length) return;
    if (!counter) {
      counter = el('button', 'egg-counter');
      counter.type = 'button';
      counter.addEventListener('click', togglePanel);
      document.body.appendChild(counter);
    }
    counter.innerHTML = '<svg viewBox="0 0 32 36" aria-hidden="true"><rect x="12" y="1" width="8" height="6" rx="1.5" fill="#E8C96D"/><circle cx="16" cy="21" r="13" fill="#D92D45"/><path d="M5 17h22M4 24h24" stroke="#FFE7A8" stroke-width="2" stroke-dasharray="2 3"/><circle cx="11" cy="16" r="3" fill="#fff" opacity=".45"/></svg>' +
      '<span>' + found.length + '/' + EGGS.length + '</span>';
    counter.setAttribute('aria-label', T.counter + ': ' + found.length + '/' + EGGS.length);
    if (bump) { counter.classList.remove('is-bump'); void counter.offsetWidth; counter.classList.add('is-bump'); }
    if (panel && !panel.hidden) fillPanel();
  }
  function fillPanel() {
    panel.innerHTML = '<strong>' + esc(T.counter) + ' ' + found.length + '/' + EGGS.length + '</strong><ul>' +
      EGGS.map(function (k) {
        var ok = found.indexOf(k) >= 0;
        return '<li class="' + (ok ? 'is-found' : '') + '"><span>' + (ok ? '✓' : '?') + '</span>' + esc(ok ? T.names[k] : T.hints[k]) + '</li>';
      }).join('') + '</ul>';
  }
  function togglePanel() {
    if (!panel) { panel = el('div', 'egg-panel'); panel.hidden = true; document.body.appendChild(panel); }
    panel.hidden = !panel.hidden;
    if (!panel.hidden) fillPanel();
  }
  document.addEventListener('click', function (e) {
    if (panel && !panel.hidden && !panel.contains(e.target) && counter && !counter.contains(e.target)) panel.hidden = true;
  });

  function celebrate() {
    var m = el('div', 'egg-modal', '<div class="egg-modal__card"><div class="egg-modal__tree" aria-hidden="true">🎄</div><h3>' + esc(T.allTitle) + '</h3><p>' + esc(T.all) +
      '</p><div class="egg-modal__row"><a class="egg-btn egg-btn--primary" href="https://t.me/' + encodeURIComponent(TG) + '" target="_blank" rel="noopener">Telegram</a><button type="button" class="egg-btn">' + esc(T.close) + '</button></div></div>');
    m.setAttribute('role', 'dialog');
    document.body.appendChild(m);
    fireworks(6000);
    m.addEventListener('click', function (e) { if (e.target === m || e.target.tagName === 'BUTTON') m.remove(); });
  }

  /* ---------- 1. консоль ---------- */
  var tree = [
    '        ★',
    '       /*\\',
    '      /*o*\\',
    '     /o*.*o\\',
    '    /*.o*o.*\\',
    '   /o*.*o*.*o\\',
    '        ||     ttx.dev',
  ].join('\n');
  try {
    console.log('%c' + tree, 'color:#4ADE80;font:600 13px/1.25 monospace');
    console.log('%c' + T.consoleHi, 'color:#9AAAFF;font:600 14px system-ui');
    console.log('%c' + fmt(T.consoleHire, { tg: TG }), 'color:#E4E5E8;font:13px system-ui');
    console.log('%c' + T.consoleHelp, 'color:#E8C96D;font:600 13px system-ui');
  } catch (e) { /* нет консоли */ }

  window.ttx = {
    help: function () { mark('console'); console.log('%c' + T.consoleList, 'color:#E8C96D;font:13px monospace'); EGGS.forEach(function (k) { if (found.indexOf(k) < 0) console.log('  ? ' + T.hints[k]); }); return '🎄'; },
    terminal: function () { openTerminal(); return '>_'; },
    snow: function () { startDrifts(); return '❄'; },
    debug: function () { toggleDebug(true); return '🐞'; },
    eggs: function () { return found.slice(); },
    // для проверки: ttx.midnight() и ttx.newYear()
    midnight: function () { midnightToast(); return '🕛'; },
    newYear: function () { startCountdown(Date.now() + 10000); return '🎆'; },
  };

  /* ---------- ввод с клавиатуры: секретные слова и Konami ---------- */
  var KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA'];
  var kpos = 0;
  var typed = '';
  function isField(t) { return t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)); }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { stopDrifts(); toggleDebug(false); closeTerminal(); return; }
    if (isField(e.target) || e.ctrlKey || e.metaKey || e.altKey || busy()) return;

    var code = e.code || '';
    kpos = code === KONAMI[kpos] ? kpos + 1 : (code === KONAMI[0] ? 1 : 0);
    if (kpos === KONAMI.length) { kpos = 0; blizzard(); return; }

    if (e.key === '~' || e.key === '`') { e.preventDefault(); openTerminal(); return; }
    if (e.key && e.key.length === 1) {
      typed = (typed + e.key.toLowerCase()).slice(-8);
      if (/sudo$/.test(typed)) { typed = ''; openTerminal(); }
      else if (/debug$/.test(typed)) { typed = ''; toggleDebug(); }
      else if (/(snow|снег|қар)$/.test(typed)) { typed = ''; startDrifts(); }
    }
  });

  // Konami на телефоне: свайпы ↑↑↓↓←→←→, потом два касания
  var SWIPES = ['U', 'U', 'D', 'D', 'L', 'R', 'L', 'R', 'T', 'T'];
  var spos = 0, sx = 0, sy = 0;
  document.addEventListener('touchstart', function (e) { if (e.touches.length === 1) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; } }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (busy() || !e.changedTouches.length) return;
    var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    var ax = Math.abs(dx), ay = Math.abs(dy), g;
    if (ax < 12 && ay < 12) g = 'T';
    else if (Math.max(ax, ay) < 40) return;
    else g = ax > ay ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U');
    spos = g === SWIPES[spos] ? spos + 1 : (g === 'U' ? 1 : 0);
    if (spos === SWIPES.length) { spos = 0; blizzard(); }
  }, { passive: true });

  /* ---------- 3. метель + гирлянда ---------- */
  var blizzTimer = 0;
  function blizzard() {
    mark('konami');
    toast(T.blizzard, T.found);
    fx.garland = true;
    document.body.classList.add('egg-blizzard');
    var start = performance.now();
    cancelAnimationFrame(blizzTimer);
    (function ramp(now) {
      var s = (now - start) / 1000;
      fx.blizzard = s < 1.5 ? s / 1.5 : s < 10 ? 1 : Math.max(0, 1 - (s - 10) / 3);
      if (s < 13) blizzTimer = requestAnimationFrame(ramp);
      else { fx.blizzard = 0; fx.garland = false; document.body.classList.remove('egg-blizzard'); }
    })(start);
  }

  /* ---------- 4. ракета из логотипа ---------- */
  var clicks = [];
  document.addEventListener('click', function (e) {
    var logo = e.target.closest && e.target.closest('.topbar .logo');
    if (!logo) return;
    var now = Date.now();
    clicks = clicks.filter(function (t) { return now - t < 3000; });
    clicks.push(now);
    if (clicks.length >= 7 && !logo.classList.contains('egg-rocket')) {
      clicks = [];
      mark('rocket');
      toast(T.rocket, T.found);
      var flame = el('span', 'egg-flame');
      flame.setAttribute('aria-hidden', 'true');
      logo.appendChild(flame);
      logo.classList.add('egg-rocket');
      setTimeout(function () { logo.classList.remove('egg-rocket'); flame.remove(); }, 3600);
    }
  });

  /* ---------- 2. терминал ---------- */
  var term, termOut, termIn, history = [], hpos = 0;
  function line(text, cls) {
    var d = el('div', cls || '');
    d.textContent = text;
    termOut.appendChild(d);
    termOut.scrollTop = termOut.scrollHeight;
  }
  function openTerminal() {
    if (busy()) return;
    mark('terminal');
    if (!term) {
      term = el('div', 'egg-term');
      term.setAttribute('role', 'dialog');
      term.setAttribute('aria-label', 'Terminal');
      term.innerHTML = '<div class="egg-term__bar"><i></i><i></i><i></i><span>' + esc(T.termTitle) + '</span><button type="button" aria-label="' + esc(T.close) + '">×</button></div>' +
        '<div class="egg-term__out"></div><label class="egg-term__row"><span>guest@ttx:~$</span><input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + esc(T.termPh) + '"></label>';
      document.body.appendChild(term);
      termOut = term.querySelector('.egg-term__out');
      termIn = term.querySelector('input');
      term.querySelector('.egg-term__bar button').addEventListener('click', closeTerminal);
      termIn.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          var v = termIn.value.trim();
          termIn.value = '';
          if (v) { history.push(v); hpos = history.length; }
          run(v);
        } else if (e.key === 'ArrowUp' && hpos > 0) { hpos--; termIn.value = history[hpos]; e.preventDefault(); }
        else if (e.key === 'ArrowDown') { hpos = Math.min(history.length, hpos + 1); termIn.value = history[hpos] || ''; e.preventDefault(); }
        else if (e.key === 'Escape') { closeTerminal(); }
        e.stopPropagation();
      });
      line(T.termHello, 'is-dim');
    }
    term.hidden = false;
    requestAnimationFrame(function () { term.classList.add('is-open'); termIn.focus({ preventScroll: true }); });
  }
  function closeTerminal() {
    if (!term || term.hidden) return;
    term.classList.remove('is-open');
    setTimeout(function () { term.hidden = true; }, 200);
  }
  function go(hash) {
    setTimeout(function () {
      closeTerminal();
      var t = document.querySelector(hash);
      if (t) t.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    }, 900);
  }
  function run(raw) {
    line('guest@ttx:~$ ' + raw, 'is-cmd');
    var v = raw.toLowerCase().replace(/\s+/g, ' ');
    var cmd = v.split(' ')[0];
    if (!v) return;
    if (/^sudo rm -rf/.test(v) || v === 'rm -rf /') return line(T.sudoRm, 'is-warn');
    if (cmd === 'sudo') return T.sudo.split('\n').forEach(function (s) { line(s); });
    switch (cmd) {
      case 'help': case 'man': case '?': T.help.forEach(function (s) { line(s); }); break;
      case 'whoami': line(T.whoami); break;
      case 'about': line(T.about); break;
      case 'ls': line(T.ls); break;
      case 'cat': line(T.cat, 'is-warn'); break;
      case 'price': case 'calc': line(T.price); go('#order'); break;
      case 'hire': case 'jobs': line(fmt(T.hire, { tg: TG })); break;
      case 'brief': case 'order': line(T.brief); go('#brief'); break;
      case 'snow': line('❄ ❄ ❄'); blizzard(); break;
      case 'debug': toggleDebug(true); break;
      case 'matrix': case 'launch':
        line(T.matrix);
        setTimeout(function () { closeTerminal(); var b = document.getElementById('v3LaunchBtn'); if (b) b.click(); }, 700);
        break;
      case 'date': line(new Date().toLocaleString(LANG === 'kk' ? 'kk-KZ' : LANG === 'en' ? 'en-GB' : 'ru-RU')); break;
      case 'eggs':
        line(fmt(T.eggsList, { n: found.length, t: EGGS.length }));
        EGGS.forEach(function (k) { line((found.indexOf(k) >= 0 ? '  ✓ ' + T.names[k] : '  ? ' + T.hints[k]), found.indexOf(k) >= 0 ? 'is-ok' : 'is-dim'); });
        break;
      case 'deploy':
        T.deploy.forEach(function (s, i) { setTimeout(function () { line(s, i === T.deploy.length - 1 ? 'is-ok' : ''); }, i * 650); });
        setTimeout(function () { fireworks(2500); }, T.deploy.length * 650);
        break;
      case 'clear': termOut.innerHTML = ''; break;
      case 'exit': case 'quit': closeTerminal(); break;
      default: line(fmt(T.unknown, { c: cmd }), 'is-warn');
    }
  }
  // на телефоне: три касания по «©» в подвале
  var ctaps = [];
  document.addEventListener('click', function (e) {
    var row = e.target.closest && e.target.closest('.footer__row > span:first-child');
    if (!row) return;
    var now = Date.now();
    ctaps = ctaps.filter(function (t) { return now - t < 1500; });
    ctaps.push(now);
    if (ctaps.length >= 3) { ctaps = []; openTerminal(); }
  });

  /* ---------- 6. режим отладки ---------- */
  var debugBar, debugTip;
  function toggleDebug(force) {
    var on = typeof force === 'boolean' ? force : !document.body.classList.contains('egg-debug');
    if (on === document.body.classList.contains('egg-debug')) return;
    document.body.classList.toggle('egg-debug', on);
    if (on) {
      mark('debug');
      debugBar = el('div', 'egg-debug-bar', esc(T.debugBar));
      debugTip = el('div', 'egg-debug-tip');
      document.body.appendChild(debugBar);
      document.body.appendChild(debugTip);
      document.addEventListener('mousemove', debugMove);
    } else {
      document.removeEventListener('mousemove', debugMove);
      if (debugBar) debugBar.remove();
      if (debugTip) debugTip.remove();
    }
  }
  function debugMove(e) {
    var t = e.target;
    if (!t || !t.tagName || t === debugTip) return;
    var r = t.getBoundingClientRect();
    var cls = typeof t.className === 'string' && t.className.trim() ? '.' + t.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
    debugTip.textContent = t.tagName.toLowerCase() + (t.id ? '#' + t.id : '') + cls + '  ' + Math.round(r.width) + '×' + Math.round(r.height);
    debugTip.style.transform = 'translate(' + Math.min(e.clientX + 14, window.innerWidth - debugTip.offsetWidth - 8) + 'px,' + (e.clientY + 18) + 'px)';
  }

  /* ---------- 7. сугробы ---------- */
  var drift, dctx, heights, driftRaf = 0, driftOn = false, landed = 0, melt = 0;
  var COL = 4;
  function startDrifts() {
    if (driftOn) return;
    mark('drifts');
    toast(T.drifts, T.found);
    driftOn = true; melt = 0; landed = 0;
    fx.blizzard = Math.max(fx.blizzard || 0, 0.18);
    drift = el('canvas', 'egg-drift');
    drift.setAttribute('aria-hidden', 'true');
    document.body.appendChild(drift);
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    drift.width = Math.ceil(window.innerWidth * dpr);
    drift.height = Math.ceil(140 * dpr);
    dctx = drift.getContext('2d');
    dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    heights = new Float32Array(Math.ceil(window.innerWidth / COL) + 1);
    fx.onLand = function (x, r) {
      var i = Math.round(x / COL);
      for (var k = -3; k <= 3; k++) {
        var j = i + k;
        if (j >= 0 && j < heights.length) heights[j] = Math.min(110, heights[j] + r * 2.6 * (1 - Math.abs(k) / 4));
      }
      landed++;
    };
    var started = performance.now();
    (function frame(now) {
      if (!driftOn && melt <= 0) return;
      // нет анимации космоса (reduced motion, слабый браузер): сыплем снег сами
      if (landed < 3 && now - started > 1200) for (var n = 0; n < 6; n++) fx.onLand(Math.random() * window.innerWidth, 1.5 + Math.random() * 2);
      if (!driftOn) for (var m = 0; m < heights.length; m++) heights[m] *= 0.96;
      if (now - started > 60000) stopDrifts();
      // сглаживание, чтобы снег осыпался
      for (var q = 1; q < heights.length - 1; q++) {
        var avg = (heights[q - 1] + heights[q + 1]) / 2;
        if (heights[q] - avg > 3) heights[q] -= (heights[q] - avg) * 0.25;
      }
      drawDrift();
      if (!driftOn) { melt--; if (melt <= 0) { drift.remove(); return; } }
      driftRaf = requestAnimationFrame(frame);
    })(started);
  }
  function drawDrift() {
    var w = window.innerWidth, h = 140;
    dctx.clearRect(0, 0, w, h);
    var g = dctx.createLinearGradient(0, h - 120, 0, h);
    g.addColorStop(0, '#F4F8FF');
    g.addColorStop(1, '#C9D6F2');
    dctx.fillStyle = g;
    dctx.beginPath();
    dctx.moveTo(0, h);
    for (var i = 0; i < heights.length; i++) dctx.lineTo(i * COL, h - heights[i]);
    dctx.lineTo(w, h);
    dctx.closePath();
    dctx.fill();
  }
  function stopDrifts() {
    if (!driftOn) return;
    driftOn = false;
    fx.onLand = null;
    if (!document.body.classList.contains('egg-blizzard')) fx.blizzard = 0;
    melt = 90;
  }

  /* ---------- 5. полночь и Новый год ---------- */
  function midnightToast() {
    mark('midnight');
    toast(T.commit, T.newDay);
  }
  var cd;
  function startCountdown(target) {
    if (cd) return;
    mark('midnight');
    cd = el('div', 'egg-countdown', '<small>' + esc(T.countdown) + '</small><strong>60</strong>');
    document.body.appendChild(cd);
    var num = cd.querySelector('strong');
    (function step() {
      var left = Math.ceil((target - Date.now()) / 1000);
      if (left > 0) { num.textContent = left; setTimeout(step, 250); return; }
      cd.innerHTML = '<strong class="is-happy">' + esc(T.happy) + '</strong>';
      fireworks(12000);
      setTimeout(function () { cd.remove(); cd = null; }, 12000);
    })();
  }
  function scheduleMidnight() {
    var now = new Date();
    var next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
    var nye = now.getMonth() === 11 && now.getDate() === 31;
    var wait = next - now;
    if (nye && wait <= 60000) { startCountdown(+next); return; }
    if (nye) { setTimeout(scheduleMidnight, Math.max(1000, wait - 60000)); return; }
    if (now.getHours() === 0 && now.getMinutes() < 1) { midnightToast(); }
    // setTimeout дольше ~24 дней не работает, но до полуночи всегда меньше суток
    setTimeout(function () { midnightToast(); setTimeout(scheduleMidnight, 61000); }, wait);
  }
  scheduleMidnight();

  /* ---------- салют (холст живёт только пока идёт салют) ---------- */
  function fireworks(ms) {
    if (reduced) return;
    var c = el('canvas', 'egg-fireworks');
    c.setAttribute('aria-hidden', 'true');
    document.body.appendChild(c);
    var w = c.width = window.innerWidth, h = c.height = window.innerHeight;
    var ctx = c.getContext('2d');
    var parts = [], end = performance.now() + ms, nextBurst = 0;
    var cols = ['#FF5C6E', '#FFD65C', '#60E88C', '#78AAFF', '#E4E5E8', '#B098FF'];
    (function frame(now) {
      if (now < end && now > nextBurst) {
        nextBurst = now + 280 + Math.random() * 380;
        var x = w * (0.15 + Math.random() * 0.7), y = h * (0.15 + Math.random() * 0.35), col = cols[(Math.random() * cols.length) | 0];
        for (var i = 0; i < 70; i++) {
          var a = Math.random() * Math.PI * 2, s = 1.5 + Math.random() * 4.5;
          parts.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, col: col });
        }
      }
      ctx.clearRect(0, 0, w, h);
      parts = parts.filter(function (p) {
        p.x += p.vx; p.y += p.vy; p.vy += 0.06; p.vx *= 0.985; p.life -= 0.012;
        if (p.life <= 0) return false;
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.col;
        ctx.fillRect(p.x, p.y, 2.5, 2.5);
        return true;
      });
      if (now < end || parts.length) requestAnimationFrame(frame);
      else c.remove();
    })(performance.now());
  }

  renderCounter(false);
})();
