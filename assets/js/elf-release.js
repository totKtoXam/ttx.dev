/*
 * Операция «Релиз 2027»: 2D-платформер с эльфом.
 * Запуск: кнопка «Релиз 2027» в доке пасхалок (правый нижний угол).
 * Своя механика: Z / Ctrl+Z / кнопка ↺ отматывает мир назад до 4 секунд,
 * а часы до полуночи продолжают идти.
 * Рейтинг: /api/scores?game=elf (D1), запасной вариант в localStorage.
 */
(() => {
  'use strict';

  const dock = document.getElementById('eggLauncher');
  if (!dock) return;

  /* ---------- Тексты ---------- */
  const I18N = {
    ru: {
      launch: 'Релиз 2027',
      launchAria: 'Запустить игру «Операция: Релиз 2027»',
      title: 'Операция: Релиз 2027',
      introTag: '> 31.12 · 23:00 · PROD FREEZE',
      story: 'Эльфы северного офиса уверены, что Санта Клауса не существует, а задачи им шлёт скрипт. Младший эльф решил проверить это до полуночи. С собой у него странная коробка с запиской «Тому, кто поверит. Внутри Ctrl+Z».',
      rules: [
        ['← → / A D', 'бег, <b>↑ / W / Пробел</b>: прыжок, <b>↓ + прыжок</b>: спрыгнуть с платформы'],
        ['Z / Ctrl+Z', 'откат времени. Мир отматывается назад до 4 секунд, а дедлайн нет'],
        ['Подарки', 'это фичи, жуки это баги. Прыгай багам на спину. Кофе заряжает откат'],
        ['Флажок', 'это коммит: после падения вернёшься к нему. Esc: пауза'],
      ],
      start: 'Начать операцию',
      board: 'Рейтинг эльфов',
      hudTime: 'ВРЕМЯ', hudLevel: 'УРОВЕНЬ', hudFeats: 'ФИЧИ', hudScore: 'СЧЁТ', hudLives: 'ХОТФИКСЫ', hudRewind: 'ОТКАТ',
      pause: 'Пауза', soundOn: 'Звук: вкл', soundOff: 'Звук: выкл', exit: 'Выход',
      pauseTag: '> GIT STASH', pauseTitle: 'Операция на паузе', pauseHint: 'Нажми Esc ещё раз, чтобы выйти на сайт',
      resume: 'Продолжить', toSite: 'На сайт',
      levelWord: 'Уровень',
      levels: [
        { name: 'Бэклог', sub: 'Крыши ночного города. Баги ползут из старых задач' },
        { name: 'Серверная', sub: 'Стойки, лифты и мерж-конфликты, которые мигают в такт' },
        { name: 'Орбита', sub: 'Почти невесомость. Где-то здесь прячут Санту' },
      ],
      tFeat: 'Фича +100', tBug: 'Баг раздавлен +250', tCoffee: 'Кофе: откат заряжен', tCommit: 'Коммит сохранён',
      tDead: 'Прод упал! Держи Z, чтобы откатиться', tDeadTouch: 'Прод упал! Держи ↺, чтобы откатиться',
      tHotfix: 'Хотфикс потрачен', tEmpty: 'Откат пуст. Найди кофе', tRewind: 'ОТКАТ',
      tBoss: 'Легаси-Монолит! Прыгай на крышку, пока он оглушён',
      tBossHit: 'Монолит треснул!', tBossDown: 'Монолит повержен! Ракета готова',
      tLocked: 'Сначала разберись с Монолитом', tClear: 'Смёрджено! +1000', tLate: 'До полуночи 5 минут!',
      winTag: '> DEPLOY OK · 00:00', winTitle: 'Санта существует!', winSub: 'Санта Клаус найден, а 2027-й доставлен ровно в полночь. С Новым годом!',
      lateTag: '> DEADLINE MISSED', lateTitle: 'Полночь наступила без Санты', lateSub: 'Куранты пробили раньше, чем ты его нашёл. Эльфы так и не поверили. Попробуй ещё раз.',
      lostTag: '> OUT OF HOTFIXES', lostTitle: 'Прод лежит', lostSub: 'Хотфиксы кончились. Попробуй ещё раз и не забывай про откат.',
      fScore: 'Счёт', fFeats: 'Фичи', fBugs: 'Багов',
      nickPh: 'Имя эльфа', save: 'В рейтинг', saving: 'Сохраняем…', saved: 'Записано! Место #', saveLocal: 'Сервер недоступен, сохранили на этом устройстве', saveErr: 'Не удалось сохранить',
      loading: 'Загрузка…', boardEmpty: 'Пока никого. Стань первым эльфом в рейтинге.',
      bHead: ['#', 'Эльф', 'Счёт', 'Багов', 'Ур.'], defaultNick: 'Эльф',
      again: 'Ещё раз', back: 'На сайт', close: 'Закрыть',
      hint: '←/→ бег · ↑/Пробел прыжок · Z откат · Esc пауза',
      locale: 'ru-RU',
      thanks: ['FROM: s.claus@north.pole', 'Спасибо, коллеги!', 'Санта (настоящий)'],
      say: {
        lvl: ['Следы идут по крышам. Санта, ты где?', 'Серверная. Тихо, как в проде в пятницу.', 'Невесомость! Прыжки теперь длиннее.'],
        stomp: 'Минус один баг!', coffee: 'Кофе! Можно откатываться.', rewind: 'Ctrl+Z работает! Коробка не врёт.',
        spring: 'Уиии!', boss: 'Санта, я иду!', respawn: 'Ещё попытка.',
      },
      skip: 'Пропустить', next: 'Пробел или тап: дальше',
      ticket: ['FROM: s.claus@north.pole', 'SENT: 31.12 23:00', 'TASK: доставить 2027', 'STATUS: ждёт эльфа'],
      tag: 'Тому, кто поверит. Внутри Ctrl+Z',
      comic: {
        cp1: [
          { b: ['Шапка с помпоном на антенне. Скрипты шапок не носят.'] },
          { cap: 'Сообщение из офиса', b: ['Ну что, нашёл своего Санту?', 'Почти. У меня уже есть его шапка.'] },
        ],
        cp2: [
          { b: ['Эй, малой. Я его помню. Он каждый год менял мне вентиляторы.'] },
          { b: ['Где он сейчас?', 'Ушёл чинить прод в 2009-м. Лифт в конце зала.'] },
        ],
        cp3: [
          { b: ['Молоко и печенье. Он точно был здесь.'] },
          { b: ['…кх-кх… кто-нибудь… :wq не помогает…', 'Держись, Санта! Я уже близко!'] },
        ],
        lost: [
          { b: ['Говорили же, его нет.'] },
          { b: ['Ctrl+Z… ещё разок…'] },
        ],
        late: [
          { cap: '00:00', b: [] },
          { b: ['Ещё один год без чудес.', 'Эх. В следующем году…'] },
        ],
        intro: [
          { cap: 'Северный офис эльфов. 31 декабря, 23:00', b: ['Санта Клаус? Его не существует. Тикеты шлёт скрипт.', 'Ага. И подарки сами себя упаковывают.'] },
          { b: ['А если он всё-таки настоящий?'] },
          { cap: 'На столе у младшего эльфа лежала коробка', b: [] },
          { b: ['Найду его до полуночи!', 'Удачи, романтик.'] },
        ],
        l1: [
          { b: ['Следы 46-го размера. Скрипты так не топчут.'] },
          { b: ['Не ищи его! Тут только мы и бэклог.'] },
          { cap: 'Следы вели в серверную', b: [] },
        ],
        l2: [
          { b: ['Он вошёл в систему в 2009-м… и так и не вышел?'] },
          { b: ['«Только для Санты». Значит, я за него.'] },
          { b: ['Это точно лифт, а не баг?'] },
          { cap: 'Прод оказался на орбите', b: ['Санты нет. Есть я. Я развожу подарки с 2009-го. Без ошибок. Без чудес.'] },
        ],
        boss: [
          { b: ['Эльфы в него не верят. Значит, его нет.'] },
          { b: ['А я верю. Отпусти его.'], foot: 'Прыгай на крышку, когда Монолит оглушён' },
        ],
        end: [
          { b: ['Наконец-то! Я не мог выйти из vim с 2009-го.'] },
          { b: ['Какой сейчас год?', 'Ещё 2026-й. Минуту.'] },
          { b: ['До полуночи тридцать секунд. Держись, коллега!'] },
          { cap: '00:00. С Новым годом!', b: ['…Он существует.'] },
          { cap: '1 января, 09:00', b: ['…Кто-нибудь ещё хочет сказать, что его нет?'] },
        ],
      },
    },
    kk: {
      launch: 'Релиз 2027',
      launchAria: '«Операция: Релиз 2027» ойынын бастау',
      title: 'Операция: Релиз 2027',
      introTag: '> 31.12 · 23:00 · PROD FREEZE',
      story: 'Солтүстік кеңседегі эльфтер Санта Клаус жоқ, ал тапсырмаларды скрипт жібереді деп сенеді. Кіші эльф мұны түн ортасына дейін тексеруді ұйғарды. Қасында «Сенген адамға. Ішінде Ctrl+Z» деген жазбасы бар оғаш қорап.',
      rules: [
        ['← → / A D', 'жүгіру, <b>↑ / W / Бос орын</b>: секіру, <b>↓ + секіру</b>: платформадан түсу'],
        ['Z / Ctrl+Z', 'уақытты кері айналдыру. Әлем 4 секундқа дейін артқа оралады, дедлайн оралмайды'],
        ['Сыйлықтар', 'бұл фичалар, қоңыздар бұл бағтар. Бағтардың үстіне секір. Кофе кері айналдыруды толтырады'],
        ['Жалауша', 'бұл коммит: құласаң, соған ораласың. Esc: үзіліс'],
      ],
      start: 'Операцияны бастау',
      board: 'Эльфтер рейтингі',
      hudTime: 'УАҚЫТ', hudLevel: 'ДЕҢГЕЙ', hudFeats: 'ФИЧАЛАР', hudScore: 'ҰПАЙ', hudLives: 'ХОТФИКС', hudRewind: 'КЕРІ',
      pause: 'Үзіліс', soundOn: 'Дыбыс: қосулы', soundOff: 'Дыбыс: өшірулі', exit: 'Шығу',
      pauseTag: '> GIT STASH', pauseTitle: 'Операция кідіртілді', pauseHint: 'Сайтқа шығу үшін Esc-ті тағы бас',
      resume: 'Жалғастыру', toSite: 'Сайтқа',
      levelWord: 'Деңгей',
      levels: [
        { name: 'Бэклог', sub: 'Түнгі қаланың шатырлары. Бағтар ескі тапсырмалардан шығып келеді' },
        { name: 'Серверлік', sub: 'Сөрелер, лифттер және ырғақпен жыпылықтайтын мерж-қақтығыстар' },
        { name: 'Орбита', sub: 'Салмақсыздыққа жақын. Сантаны осы жерде жасырып жүр' },
      ],
      tFeat: 'Фича +100', tBug: 'Баг жойылды +250', tCoffee: 'Кофе: кері айналдыру толды', tCommit: 'Коммит сақталды',
      tDead: 'Прод құлады! Кері айналдыру үшін Z басып тұр', tDeadTouch: 'Прод құлады! ↺ басып тұр',
      tHotfix: 'Хотфикс жұмсалды', tEmpty: 'Кері айналдыру бос. Кофе тап', tRewind: 'КЕРІ',
      tBoss: 'Легаси-Монолит! Ол есеңгіреп тұрғанда қақпағына секір',
      tBossHit: 'Монолит жарылды!', tBossDown: 'Монолит жеңілді! Зымыран дайын',
      tLocked: 'Алдымен Монолитті жең', tClear: 'Мёрдж жасалды! +1000', tLate: 'Түн ортасына 5 минут қалды!',
      winTag: '> DEPLOY OK · 00:00', winTitle: 'Санта бар екен!', winSub: 'Санта Клаус табылды, ал 2027 дәл түн ортасында жеткізілді. Жаңа жылыңыз құтты болсын!',
      lateTag: '> DEADLINE MISSED', lateTitle: 'Түн ортасы Сантасыз келді', lateSub: 'Куранттар сен оны тапқанша соғып үлгерді. Эльфтер сенбей қалды. Тағы байқап көр.',
      lostTag: '> OUT OF HOTFIXES', lostTitle: 'Прод құлап жатыр', lostSub: 'Хотфикстер бітті. Тағы байқап көр және кері айналдыруды ұмытпа.',
      fScore: 'Ұпай', fFeats: 'Фичалар', fBugs: 'Бағтар',
      nickPh: 'Эльфтің аты', save: 'Рейтингке', saving: 'Сақтап жатырмыз…', saved: 'Жазылды! Орын #', saveLocal: 'Сервер қолжетімсіз, осы құрылғыда сақталды', saveErr: 'Сақтау мүмкін болмады',
      loading: 'Жүктелуде…', boardEmpty: 'Әзірге ешкім жоқ. Рейтингтегі бірінші эльф бол.',
      bHead: ['#', 'Эльф', 'Ұпай', 'Баг', 'Дең.'], defaultNick: 'Эльф',
      again: 'Тағы бір рет', back: 'Сайтқа', close: 'Жабу',
      hint: '←/→ жүгіру · ↑/Бос орын секіру · Z кері · Esc үзіліс',
      locale: 'kk-KZ',
      thanks: ['FROM: s.claus@north.pole', 'Рахмет, әріптестер!', 'Санта (шынайы)'],
      say: {
        lvl: ['Іздер шатырлармен кетіп барады. Санта, қайдасың?', 'Серверлік. Жұма күнгі продтай тыныш.', 'Салмақсыздық! Секірулер енді ұзағырақ.'],
        stomp: 'Бір баг азайды!', coffee: 'Кофе! Енді кері айналдыруға болады.', rewind: 'Ctrl+Z жұмыс істейді! Қорап өтірік айтпайды.',
        spring: 'Уиии!', boss: 'Санта, мен келе жатырмын!', respawn: 'Тағы бір әрекет.',
      },
      skip: 'Өткізіп жіберу', next: 'Бос орын немесе түрту: әрі қарай',
      ticket: ['FROM: s.claus@north.pole', 'SENT: 31.12 23:00', 'TASK: 2027-ні жеткізу', 'STATUS: эльфті күтуде'],
      tag: 'Сенген адамға. Ішінде Ctrl+Z',
      comic: {
        cp1: [
          { b: ['Антеннада помпонды бөрік. Скрипттер бөрік кимейді.'] },
          { cap: 'Кеңседен хабарлама', b: ['Ал, Сантаңды таптың ба?', 'Жақын қалдым. Оның бөркі менде.'] },
        ],
        cp2: [
          { b: ['Әй, балақай. Мен оны есімде сақтадым. Ол жыл сайын желдеткіштерімді ауыстыратын.'] },
          { b: ['Ол қазір қайда?', '2009 жылы продты жөндеуге кетті. Лифт залдың соңында.'] },
        ],
        cp3: [
          { b: ['Сүт пен печенье. Ол осында болған.'] },
          { b: ['…кх-кх… біреу бар ма… :wq көмектеспейді…', 'Шыда, Санта! Мен жақын қалдым!'] },
        ],
        lost: [
          { b: ['Айттық қой, ол жоқ.'] },
          { b: ['Ctrl+Z… тағы бір рет…'] },
        ],
        late: [
          { cap: '00:00', b: [] },
          { b: ['Ғажайыпсыз тағы бір жыл.', 'Эх. Келесі жылы…'] },
        ],
        intro: [
          { cap: 'Эльфтердің солтүстік кеңсесі. 31 желтоқсан, 23:00', b: ['Санта Клаус па? Ол жоқ. Тикеттерді скрипт жібереді.', 'Иә. Сыйлықтар да өздерін өздері орайды.'] },
          { b: ['Ал егер ол шынымен бар болса ше?'] },
          { cap: 'Кіші эльфтің үстелінде бір қорап жатты', b: [] },
          { b: ['Түн ортасына дейін оны табамын!', 'Сәттілік, романтик.'] },
        ],
        l1: [
          { b: ['46-размерлі із. Скрипттер бұлай басып жүрмейді.'] },
          { b: ['Оны іздеме! Мұнда тек біз және бэклог.'] },
          { cap: 'Іздер серверлікке апарды', b: [] },
        ],
        l2: [
          { b: ['Ол 2009 жылы жүйеге кірді… және шықпай қалды ма?'] },
          { b: ['«Тек Санта үшін». Онда мен оның орнына.'] },
          { b: ['Бұл шынымен лифт пе, әлде баг па?'] },
          { cap: 'Прод орбитада болып шықты', b: ['Санта жоқ. Мен бармын. 2009 жылдан бері сыйлықтарды мен таратамын. Қатесіз. Ғажайыпсыз.'] },
        ],
        boss: [
          { b: ['Эльфтер оған сенбейді. Демек, ол жоқ.'] },
          { b: ['Ал мен сенемін. Оны босат.'], foot: 'Монолит есеңгіреп тұрғанда қақпағына секір' },
        ],
        end: [
          { b: ['Ақыры! Мен 2009 жылдан бері vim-нен шыға алмадым.'] },
          { b: ['Қазір қай жыл?', 'Әзірге 2026. Бір минут.'] },
          { b: ['Түн ортасына отыз секунд қалды. Мықты бол, әріптес!'] },
          { cap: '00:00. Жаңа жылыңыз құтты болсын!', b: ['…Ол бар екен.'] },
          { cap: '1 қаңтар, 09:00', b: ['…Тағы біреу ол жоқ деп айтқысы келе ме?'] },
        ],
      },
    },
    en: {
      launch: 'Release 2027',
      launchAria: 'Play “Operation: Release 2027”',
      title: 'Operation: Release 2027',
      introTag: '> 31.12 · 23:00 · PROD FREEZE',
      story: 'The elves of the North Office are sure Santa Claus does not exist and their tasks come from a script. One junior elf decides to check before midnight, carrying a strange box with a note: “For the one who believes. Ctrl+Z inside.”',
      rules: [
        ['← → / A D', 'run, <b>↑ / W / Space</b>: jump, <b>↓ + jump</b>: drop through a platform'],
        ['Z / Ctrl+Z', 'rewind time. The world rolls back up to 4 seconds, the deadline does not'],
        ['Gifts', 'are features, beetles are bugs. Stomp the bugs. Coffee refills your rewind'],
        ['Flags', 'are commits: you respawn at the last one. Esc: pause'],
      ],
      start: 'Start the operation',
      board: 'Elf leaderboard',
      hudTime: 'TIME', hudLevel: 'LEVEL', hudFeats: 'FEATURES', hudScore: 'SCORE', hudLives: 'HOTFIXES', hudRewind: 'REWIND',
      pause: 'Pause', soundOn: 'Sound: on', soundOff: 'Sound: off', exit: 'Exit',
      pauseTag: '> GIT STASH', pauseTitle: 'Operation paused', pauseHint: 'Press Esc again to return to the site',
      resume: 'Resume', toSite: 'Back to site',
      levelWord: 'Level',
      levels: [
        { name: 'Backlog', sub: 'City rooftops at night. Bugs crawl out of old tickets' },
        { name: 'Server room', sub: 'Racks, lifts and merge conflicts that blink to the beat' },
        { name: 'Orbit', sub: 'Almost zero gravity. Somewhere up here they hide Santa' },
      ],
      tFeat: 'Feature +100', tBug: 'Bug squashed +250', tCoffee: 'Coffee: rewind recharged', tCommit: 'Commit saved',
      tDead: 'Prod is down! Hold Z to rewind', tDeadTouch: 'Prod is down! Hold ↺ to rewind',
      tHotfix: 'Hotfix used', tEmpty: 'Rewind is empty. Find coffee', tRewind: 'REWIND',
      tBoss: 'Legacy Monolith! Jump on its lid while it is stunned',
      tBossHit: 'The Monolith cracked!', tBossDown: 'Monolith defeated! The rocket is ready',
      tLocked: 'Deal with the Monolith first', tClear: 'Merged! +1000', tLate: '5 minutes to midnight!',
      winTag: '> DEPLOY OK · 00:00', winTitle: 'Santa is real!', winSub: 'Santa Claus found, and 2027 delivered right at midnight. Happy New Year!',
      lateTag: '> DEADLINE MISSED', lateTitle: 'Midnight came without Santa', lateSub: 'The clock struck before you found him. The elves still do not believe. Try again.',
      lostTag: '> OUT OF HOTFIXES', lostTitle: 'Prod is down', lostSub: 'No hotfixes left. Try again and remember the rewind.',
      fScore: 'Score', fFeats: 'Features', fBugs: 'Bugs',
      nickPh: 'Elf name', save: 'Submit', saving: 'Saving…', saved: 'Saved! Rank #', saveLocal: 'Server unavailable, saved on this device', saveErr: 'Could not save',
      loading: 'Loading…', boardEmpty: 'Nobody here yet. Be the first elf on the board.',
      bHead: ['#', 'Elf', 'Score', 'Bugs', 'Lvl'], defaultNick: 'Elf',
      again: 'Play again', back: 'Back to site', close: 'Close',
      hint: '←/→ run · ↑/Space jump · Z rewind · Esc pause',
      locale: 'en-US',
      thanks: ['FROM: s.claus@north.pole', 'Thank you, colleagues!', 'Santa (the real one)'],
      say: {
        lvl: ['The footprints go over the roofs. Santa, where are you?', 'Server room. Quiet as prod on a Friday.', 'Zero gravity! Jumps go further now.'],
        stomp: 'One bug down!', coffee: 'Coffee! Rewind is ready.', rewind: 'Ctrl+Z works! The box doesn’t lie.',
        spring: 'Wheee!', boss: 'Santa, I’m coming!', respawn: 'One more try.',
      },
      skip: 'Skip', next: 'Space or tap: next',
      ticket: ['FROM: s.claus@north.pole', 'SENT: 31.12 23:00', 'TASK: deliver 2027', 'STATUS: waiting for an elf'],
      tag: 'For the one who believes. Ctrl+Z inside',
      comic: {
        cp1: [
          { b: ['A pom-pom hat on the antenna. Scripts don’t wear hats.'] },
          { cap: 'A message from the office', b: ['So, found your Santa yet?', 'Almost. I already have his hat.'] },
        ],
        cp2: [
          { b: ['Hey, kid. I remember him. He replaced my fans every year.'] },
          { b: ['Where is he now?', 'Went to fix prod in 2009. The lift is at the end of the hall.'] },
        ],
        cp3: [
          { b: ['Milk and cookies. He was definitely here.'] },
          { b: ['…krrk… anyone… :wq isn’t working…', 'Hold on, Santa! I’m close!'] },
        ],
        lost: [
          { b: ['Told you he doesn’t exist.'] },
          { b: ['Ctrl+Z… one more time…'] },
        ],
        late: [
          { cap: '00:00', b: [] },
          { b: ['Another year without miracles.', 'Oh well. Next year…'] },
        ],
        intro: [
          { cap: 'The elves’ North Office. December 31, 23:00', b: ['Santa Claus? He doesn’t exist. A script sends the tickets.', 'Sure. And the gifts wrap themselves.'] },
          { b: ['What if he’s real after all?'] },
          { cap: 'A box was waiting on the junior elf’s desk', b: [] },
          { b: ['I’ll find him before midnight!', 'Good luck, dreamer.'] },
        ],
        l1: [
          { b: ['Size 15 boots. Scripts don’t leave footprints.'] },
          { b: ['Stop looking! There’s only us and the backlog.'] },
          { cap: 'The footprints led to the server room', b: [] },
        ],
        l2: [
          { b: ['He logged in back in 2009… and never logged out?'] },
          { b: ['“Santa only.” Then I’ll go for him.'] },
          { b: ['Is this really a lift and not a bug?'] },
          { cap: 'Prod turned out to be in orbit', b: ['There is no Santa. There is me. I’ve delivered the gifts since 2009. No errors. No miracles.'] },
        ],
        boss: [
          { b: ['The elves don’t believe in him. So he doesn’t exist.'] },
          { b: ['I do. Let him go.'], foot: 'Jump on the lid while the Monolith is stunned' },
        ],
        end: [
          { b: ['Finally! I’ve been stuck in vim since 2009.'] },
          { b: ['What year is it?', 'Still 2026. Give it a minute.'] },
          { b: ['Thirty seconds to midnight. Hold on, colleague!'] },
          { cap: '00:00. Happy New Year!', b: ['…He’s real.'] },
          { cap: 'January 1, 09:00', b: ['…Anyone still want to say he doesn’t exist?'] },
        ],
      },
    },
  };
  const LANG = I18N[window.TTX_LANG] ? window.TTX_LANG : 'ru';
  const T = I18N[LANG];
  const fmt = (n) => Math.round(n).toLocaleString(T.locale);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- Константы ---------- */
  const TS = 32;
  const ROWS = 15;
  const MAP_H = ROWS * TS;
  const DT = 1 / 60;
  const SEC_PER_MIN = 7;              // 1 игровая минута = 7 секунд, 23:00 → 00:00 = 7 минут
  const DEADLINE = 60 * SEC_PER_MIN;
  const METER_MAX = 240;              // 4 секунды отката
  const HIST_MAX = 300;
  const LIVES = 3;
  const BEST_KEY = 'ttx_er_best';
  const BOARD_KEY = 'ttx_er_board';
  const MUTE_KEY = 'ttx_er_muted';
  const API = '/api/scores';

  const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const clone = typeof structuredClone === 'function' ? (o) => structuredClone(o) : (o) => JSON.parse(JSON.stringify(o));

  /* ---------- Уровни ---------- */
  function builder(w) {
    const g = Array.from({ length: ROWS }, () => new Array(w).fill(' '));
    const plats = [];
    const set = (x, y, c) => { if (x >= 0 && x < w && y >= 0 && y < ROWS) g[y][x] = c; };
    return {
      g, w, plats,
      ground(x0, x1, top = 13) { for (let x = x0; x <= x1; x++) for (let y = top; y < ROWS; y++) set(x, y, '#'); },
      block(x0, x1, y0, y1) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) set(x, y, '#'); },
      row(x0, x1, y, c, stepX = 1) { for (let x = x0; x <= x1; x += stepX) set(x, y, c); },
      at(x, y, c) { set(x, y, c); },
      // axis 'h': едет вправо на range тайлов, 'v': поднимается вверх на range тайлов
      plat(axis, x, y, range, period) { plats.push({ axis, x0: x * TS, y0: y * TS, w: 3 * TS, h: 12, range: range * TS, period }); },
    };
  }

  function level1() {
    const b = builder(152);
    b.ground(0, 18); b.at(2, 12, 'P');
    b.row(6, 9, 11, 'o');
    b.row(11, 14, 10, '='); b.row(12, 13, 8, 'o');
    b.at(16, 12, 'b');
    b.ground(22, 34); b.row(23, 25, 11, 'o');
    b.block(27, 29, 11, 12); b.at(28, 9, 'c'); b.at(32, 12, 'b');
    b.ground(35, 38); b.row(36, 37, 12, '^');
    b.ground(39, 52); b.at(39, 12, 's');
    b.block(41, 47, 7, 7); b.row(42, 46, 6, 'o', 2); b.row(42, 46, 8, 'i', 2);
    b.at(50, 12, 'C');
    b.row(54, 55, 11, '=');
    b.ground(57, 65); b.block(60, 61, 12, 12); b.block(62, 63, 11, 12); b.block(64, 65, 10, 12);
    b.at(61, 10, 'o'); b.at(63, 9, 'o'); b.at(65, 8, 'o');
    b.ground(69, 75, 10); b.at(72, 9, 'b'); b.at(67, 6, 'f'); b.at(70, 7, 'o');
    b.plat('h', 76, 12, 3, 3.4); b.at(79, 9, 'o');
    b.ground(82, 103); b.row(86, 92, 12, '^');
    b.row(85, 87, 10, '='); b.row(90, 92, 10, '=');
    b.at(86, 8, 'o'); b.at(89, 7, 'o'); b.at(91, 8, 'c');
    b.at(96, 12, 'b'); b.at(99, 12, 'b');
    b.at(101, 12, 'C');
    b.ground(104, 104, 11); b.ground(105, 112, 10);
    b.at(110, 7, 'f'); b.row(106, 109, 8, 'o');
    b.ground(113, 130);
    b.block(119, 124, 7, 7); b.at(120, 8, 'i'); b.at(123, 8, 'i');
    b.at(117, 12, 'b'); b.at(127, 12, 'b');
    b.row(115, 116, 11, 'o'); b.row(125, 126, 11, 'o');
    b.ground(134, 151); b.row(136, 139, 11, 'o'); b.at(141, 12, 'b');
    b.at(146, 12, 'E');
    b.block(150, 151, 0, 12);
    return b;
  }

  function level2() {
    const b = builder(150);
    b.block(0, 149, 0, 1);
    b.ground(0, 14); b.at(2, 12, 'P');
    b.row(5, 8, 11, 'o'); b.at(11, 12, 'b');
    b.row(15, 18, 12, 'x'); b.row(19, 22, 12, 'y'); b.row(23, 26, 12, 'x');
    b.at(17, 10, 'o'); b.at(21, 10, 'o'); b.at(25, 10, 'o');
    b.ground(27, 40);
    b.plat('v', 30, 12, 4, 4);
    b.row(33, 40, 8, '='); b.row(34, 38, 7, 'o', 2); b.at(40, 7, 'c');
    b.at(37, 12, 'b');
    b.ground(41, 60); b.block(41, 60, 2, 9);
    b.at(46, 12, 'b'); b.at(52, 12, 'b'); b.at(57, 12, 'b');
    b.at(44, 11, 'o'); b.at(49, 11, 'o'); b.at(55, 11, 'o');
    b.plat('v', 61, 12, 7, 5);
    b.ground(65, 69, 5); b.at(67, 4, 'o');
    b.row(70, 71, 5, 'x'); b.row(72, 74, 5, 'y');
    b.ground(75, 80, 5); b.at(78, 4, 'b'); b.at(77, 3, 'o');
    b.ground(81, 103); b.at(83, 12, 'C');
    b.row(88, 89, 12, '^'); b.row(95, 96, 12, '^');
    b.at(92, 12, 'b'); b.at(100, 12, 'b'); b.at(90, 8, 'f');
    b.row(88, 89, 9, 'o'); b.at(97, 9, 'c');
    b.row(104, 106, 11, 'x'); b.row(107, 109, 11, 'y'); b.row(110, 112, 11, 'x'); b.row(113, 115, 11, 'y'); b.row(116, 118, 11, 'x');
    b.at(108, 9, 'o'); b.at(114, 9, 'o');
    b.ground(119, 149); b.at(121, 12, 'C');
    b.at(127, 12, 'b'); b.at(132, 12, 'b'); b.at(138, 12, 'b'); b.at(134, 8, 'f');
    b.row(125, 129, 11, 'o', 2); b.row(135, 137, 10, 'o');
    b.at(143, 12, 'E');
    b.block(148, 149, 2, 12);
    return b;
  }

  function level3() {
    const b = builder(146);
    b.ground(0, 10, 12); b.at(2, 11, 'P'); b.row(5, 7, 9, 'o');
    b.block(15, 20, 11, 12); b.at(12, 7, 'o'); b.at(18, 10, 'b');
    b.block(26, 30, 9, 10); b.at(23, 6, 'f'); b.at(23, 9, 'o'); b.at(28, 8, 'o');
    b.block(36, 39, 11, 12); b.at(33, 6, 'o');
    b.plat('h', 40, 10, 6, 4.2); b.at(44, 6, 'o');
    b.block(49, 56, 10, 11); b.at(51, 9, 'C'); b.at(55, 9, 'b');
    b.block(61, 63, 7, 8); b.at(62, 6, 'c');
    b.block(66, 72, 11, 12); b.at(69, 10, 'b'); b.at(71, 10, '^');
    b.plat('v', 74, 12, 5, 4.4); b.at(78, 5, 'f');
    b.block(81, 90, 8, 9); b.row(82, 88, 6, 'o', 2); b.at(89, 7, 'b'); b.at(85, 3, 'f');
    b.block(95, 99, 10, 11); b.at(97, 8, 'o');
    b.block(103, 106, 9, 10);
    b.ground(107, 109, 9);
    b.ground(110, 145, 13); b.at(112, 12, 'C'); b.at(118, 8, 'c');
    b.at(128, 12, 'B');
    b.at(139, 12, 'E');
    b.block(144, 145, 0, 12);
    return b;
  }

  const LEVEL_META = [
    { theme: 'city', g: 1800, jumpV: -620, build: level1 },
    { theme: 'server', g: 1800, jumpV: -620, build: level2 },
    { theme: 'orbit', g: 1050, jumpV: -600, build: level3 },
  ];

  function parseLevel(i) {
    const meta = LEVEL_META[i];
    const b = meta.build();
    const L = {
      idx: i, theme: meta.theme, g: meta.g, jumpV: meta.jumpV,
      springV: -Math.sqrt(2 * meta.g * 8.5 * TS),
      w: b.w, tiles: b.g, plats: b.plats,
      items: [], enemies: [], cps: [], exit: null, start: null, boss: null, totalFeats: 0,
    };
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < b.w; x++) {
        const c = b.g[y][x];
        const keep = c === '#' || c === '=' || c === '^' || c === 'x' || c === 'y' || c === 's' || c === ' ';
        if (keep) continue;
        b.g[y][x] = ' ';
        if (c === 'P') L.start = { x: x * TS + 8, y: (y + 1) * TS - 30 };
        else if (c === 'o' || c === 'c') { L.items.push({ k: c, x: x * TS + 16, y: y * TS + 16, got: 0 }); if (c === 'o') L.totalFeats++; }
        else if (c === 'b') L.enemies.push({ k: 'b', x: x * TS + 4, y: (y + 1) * TS - 16, w: 24, h: 16, vx: -48, vy: 0, alive: 1, sq: 0 });
        else if (c === 'f') L.enemies.push({ k: 'f', x0: x * TS + 4, y0: y * TS + 8, x: x * TS + 4, y: y * TS + 8, w: 24, h: 16, ph: hash(x * 7 + y) * 6.28, alive: 1, sq: 0 });
        else if (c === 'i') L.enemies.push({ k: 'i', x: x * TS + 9, y: y * TS, w: 14, h: 26, vy: 0, st: 0, tm: 0, alive: 1 });
        else if (c === 'C') L.cps.push({ x: x * TS + 16, y: (y + 1) * TS });
        else if (c === 'E') L.exit = i === 2 ? { x: x * TS - 8, y: (y + 1) * TS - 112, w: 48, h: 112 } : { x: x * TS - 8, y: (y + 1) * TS - 72, w: 48, h: 72 };
        else if (c === 'B') L.boss = { x: x * TS, y: (y + 1) * TS - 84, w: 84, h: 84 };
      }
    }
    return L;
  }

  /* ---------- DOM ---------- */
  const launchBtn = document.createElement('button');
  launchBtn.type = 'button';
  launchBtn.className = 'launch-egg launch-egg--elf er-launch';
  launchBtn.setAttribute('aria-label', T.launchAria);
  launchBtn.title = T.title;
  launchBtn.innerHTML =
    '<svg class="er-launch__hat" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">' +
    '<path d="M4 17C6 8 13 3 21 6c-5 1-7 5-6 11z" fill="#17A34A" stroke="#4ADE80" stroke-width="1.2"/>' +
    '<rect x="3" y="15.5" width="14" height="3.6" rx="1.8" fill="#E11D48"/><circle cx="21" cy="6" r="2.2" fill="#FFE066"/></svg>' +
    `<span class="launch-egg__label" data-text="${esc(T.launch)}">${esc(T.launch)}</span>`;
  dock.insertBefore(launchBtn, dock.firstChild);

  const overlay = document.createElement('div');
  overlay.id = 'erGame';
  overlay.className = 'mx-overlay er-overlay';
  overlay.hidden = true;
  overlay.setAttribute('aria-hidden', 'true');
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-label', T.title);
  overlay.innerHTML = `
    <canvas class="mx-canvas" id="erCanvas"></canvas>
    <header class="mx-hud er-hud">
      <div class="mx-stats">
        <div class="mx-stat"><small>${T.hudTime}</small><strong class="er-clock" id="erClock">23:00</strong></div>
        <div class="mx-stat"><small>${T.hudLevel}</small><strong id="erLevel">1/3</strong></div>
        <div class="mx-stat"><small>${T.hudFeats}</small><strong id="erFeats">0</strong></div>
        <div class="mx-stat"><small>${T.hudScore}</small><strong id="erScore">0</strong></div>
        <div class="mx-stat"><small>${T.hudLives}</small><span class="mx-shields" id="erLives"><i></i><i></i><i></i></span></div>
        <div class="mx-stat"><small>${T.hudRewind}</small><span class="mx-meter mx-meter--cyan er-meter" id="erMeter"><b></b></span></div>
      </div>
      <div class="mx-controls">
        <button type="button" class="mx-btn" id="erPauseBtn">${T.pause}</button>
        <button type="button" class="mx-btn" id="erMuteBtn">${T.soundOn}</button>
        <button type="button" class="mx-btn mx-btn--exit" id="erExitBtn">${T.exit}</button>
      </div>
    </header>
    <div class="mx-toast" id="erToast" aria-live="polite"></div>
    <button type="button" class="mx-btn er-skip" id="erSkipBtn">${T.skip} ›</button>
    <div class="mx-hint mx-hint--desk">${T.hint}</div>
    <div class="touch-pad er-touch">
      <div class="touch-pad__left">
        <button type="button" class="touch-btn" data-k="left" aria-label="←">◀</button>
        <button type="button" class="touch-btn" data-k="right" aria-label="→">▶</button>
      </div>
      <div class="touch-pad__right">
        <button type="button" class="touch-btn touch-btn--rewind" data-k="rewind" aria-label="${T.hudRewind}">↺</button>
        <button type="button" class="touch-btn touch-btn--jump" data-k="jump" aria-label="↑">▲</button>
      </div>
    </div>
    <div class="mx-modal" id="erIntro">
      <div class="mx-gameover__box mx-gameover__box--wide">
        <p class="mx-gameover__tag">${T.introTag}</p>
        <h2>${T.title}</h2>
        <p class="er-intro__story">${T.story}</p>
        <ul class="er-intro__rules">${T.rules.map((r) => `<li><b>${r[0]}</b>: ${r[1]}</li>`).join('')}</ul>
        <div class="mx-gameover__actions">
          <button type="button" class="mx-btn mx-btn--primary" id="erStartBtn">${T.start}</button>
          <button type="button" class="mx-btn" id="erBoardBtn">${T.board}</button>
        </div>
        <div class="mx-board" id="erIntroBoard" hidden></div>
      </div>
    </div>
    <div class="mx-modal" id="erPause" hidden>
      <div class="mx-gameover__box">
        <p class="mx-gameover__tag">${T.pauseTag}</p>
        <h2>${T.pauseTitle}</h2>
        <p class="mx-savestatus">${T.pauseHint}</p>
        <div class="mx-gameover__actions">
          <button type="button" class="mx-btn mx-btn--primary" id="erResumeBtn">${T.resume}</button>
          <button type="button" class="mx-btn mx-btn--exit" id="erPauseExitBtn">${T.toSite}</button>
        </div>
      </div>
    </div>
    <div class="mx-gameover" id="erOver" hidden>
      <div class="mx-gameover__box mx-gameover__box--wide">
        <p class="mx-gameover__tag" id="erOverTag"></p>
        <h2 id="erOverTitle"></h2>
        <p class="er-intro__story er-over__sub" id="erOverSub"></p>
        <div class="mx-gameover__grid">
          <div><small>${T.fScore}</small><strong id="erFinalScore">0</strong></div>
          <div><small>${T.fFeats}</small><strong id="erFinalFeats">0</strong></div>
          <div><small>${T.fBugs}</small><strong id="erFinalBugs">0</strong></div>
        </div>
        <form class="mx-saveform" id="erSaveForm">
          <input type="text" id="erNick" maxlength="20" placeholder="${T.nickPh}" autocomplete="nickname" required>
          <button type="submit" class="mx-btn mx-btn--primary" id="erSaveBtn">${T.save}</button>
        </form>
        <p class="mx-savestatus" id="erSaveStatus" role="status"></p>
        <div class="mx-board" id="erOverBoard"></div>
        <div class="mx-gameover__actions">
          <button type="button" class="mx-btn mx-btn--primary" id="erAgainBtn">${T.again}</button>
          <button type="button" class="mx-btn" id="erBackBtn">${T.back}</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(overlay);

  const $ = (id) => document.getElementById(id);
  const canvas = $('erCanvas');
  const ctx = canvas.getContext('2d');
  const ui = {
    clock: $('erClock'), level: $('erLevel'), feats: $('erFeats'), score: $('erScore'),
    lives: $('erLives'), meter: $('erMeter'), meterBar: $('erMeter').firstElementChild,
    toast: $('erToast'), intro: $('erIntro'), pause: $('erPause'), over: $('erOver'),
    muteBtn: $('erMuteBtn'), introBoard: $('erIntroBoard'), overBoard: $('erOverBoard'),
    saveForm: $('erSaveForm'), nick: $('erNick'), saveBtn: $('erSaveBtn'), saveStatus: $('erSaveStatus'),
  };

  /* ---------- Звук ---------- */
  let actx = null;
  let master = null;
  let muted = false;
  try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch (e) { /* private mode */ }

  function audio() {
    if (muted) return null;
    if (!actx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      actx = new C();
      master = actx.createGain();
      master.gain.value = 0.8;
      master.connect(actx.destination);
    }
    if (actx.state === 'suspended') actx.resume();
    return actx;
  }

  function tone(f1, f2, dur, type = 'square', vol = 0.05, delay = 0) {
    const a = audio();
    if (!a) return;
    const t = a.currentTime + delay;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f1, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  const SFX = {
    jump: () => tone(380, 720, 0.12, 'square', 0.03),
    gift: () => { tone(988, 0, 0.07, 'triangle', 0.05); tone(1480, 0, 0.12, 'triangle', 0.045, 0.06); },
    coffee: () => { tone(523, 0, 0.08, 'triangle', 0.05); tone(659, 0, 0.08, 'triangle', 0.05, 0.07); tone(784, 0, 0.16, 'triangle', 0.05, 0.14); },
    stomp: () => tone(300, 80, 0.15, 'square', 0.06),
    die: () => tone(520, 50, 0.6, 'sawtooth', 0.06),
    spring: () => tone(180, 960, 0.24, 'triangle', 0.06),
    commit: () => { tone(660, 0, 0.08, 'square', 0.035); tone(990, 0, 0.14, 'square', 0.035, 0.08); },
    rewind: () => tone(1100, 420, 0.07, 'sine', 0.025),
    clear: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0, 0.18, 'square', 0.04, i * 0.1)),
    boss: () => tone(110, 38, 0.5, 'sawtooth', 0.08),
    bossHit: () => { tone(240, 60, 0.3, 'square', 0.07); tone(900, 300, 0.2, 'triangle', 0.04, 0.05); },
    pop: () => tone(1400 + Math.random() * 600, 200, 0.35, 'triangle', 0.025),
    win: () => [784, 988, 1175, 1568, 1175, 1568].forEach((f, i) => tone(f, 0, 0.22, 'triangle', 0.05, i * 0.13)),
  };

  // Небольшая своя мелодия на каждый уровень (восьмые, 0 = пауза)
  const SONGS = [
    { bpm: 132, wave: 'square',
      lead: [74, 0, 78, 81, 79, 0, 78, 76, 74, 0, 76, 78, 76, 0, 73, 0, 74, 0, 78, 81, 83, 0, 81, 79, 78, 76, 74, 76, 74, 0, 0, 0],
      bass: [50, 0, 57, 0, 55, 0, 57, 0, 47, 0, 54, 0, 45, 0, 52, 0, 50, 0, 57, 0, 55, 0, 59, 0, 45, 0, 52, 0, 50, 0, 57, 0] },
    { bpm: 140, wave: 'square',
      lead: [69, 0, 72, 0, 76, 0, 72, 0, 69, 0, 72, 0, 77, 76, 72, 0, 67, 0, 71, 0, 74, 0, 71, 0, 67, 0, 71, 0, 76, 74, 71, 0],
      bass: [45, 45, 0, 45, 45, 0, 48, 0, 41, 41, 0, 41, 43, 0, 43, 0, 43, 43, 0, 43, 43, 0, 47, 0, 40, 40, 0, 40, 45, 0, 45, 0] },
    { bpm: 118, wave: 'triangle',
      lead: [72, 76, 79, 84, 72, 76, 79, 83, 71, 74, 79, 83, 69, 72, 76, 81, 72, 76, 79, 84, 77, 81, 84, 88, 76, 79, 83, 86, 74, 79, 83, 0],
      bass: [48, 0, 0, 0, 47, 0, 0, 0, 43, 0, 0, 0, 45, 0, 0, 0, 48, 0, 0, 0, 41, 0, 0, 0, 40, 0, 0, 0, 43, 0, 0, 0] },
  ];
  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
  let song = null;
  let songStep = 0;
  let nextNote = 0;
  let musicTimer = 0;

  function musicStart(i) {
    song = SONGS[i];
    songStep = 0;
    nextNote = 0;
    clearInterval(musicTimer);
    musicTimer = setInterval(musicTick, 40);
  }
  function musicStop() { clearInterval(musicTimer); musicTimer = 0; song = null; }
  function musicTick() {
    if (!song || muted || paused || !actx || actx.state !== 'running') { if (actx) nextNote = actx.currentTime + 0.05; return; }
    const step = 60 / song.bpm / 2;
    if (nextNote < actx.currentTime) nextNote = actx.currentTime + 0.05;
    while (nextNote < actx.currentTime + 0.15) {
      const ln = song.lead[songStep % song.lead.length];
      const bn = song.bass[songStep % song.bass.length];
      const t = nextNote;
      if (ln) note(ln, t, step * 0.85, song.wave, 0.018);
      if (bn) note(bn, t, step * 0.95, 'triangle', 0.045);
      songStep++;
      nextNote += step;
    }
  }
  function note(n, t, dur, type, vol) {
    const o = actx.createOscillator();
    const g = actx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(midi(n), t);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  /* ---------- Состояние игры ---------- */
  let isOpen = false;
  let paused = false;
  let raf = 0;
  let last = 0;
  let acc = 0;
  let mode = 'intro';          // intro | card | play | dying | clear | launch | over
  let modeT = 0;
  let levelIdx = 0;
  let L = null;                // статичные данные уровня
  let S = null;                // всё, что отматывается назад
  let history = [];
  let meter = METER_MAX;
  let rewinding = false;
  let clock = 0;
  let lives = LIVES;
  let lateWarned = false;
  let bossAnnounced = false;
  let lockedToastAt = -10;
  let emptyToastAt = -10;
  let usedCoffee = new Set();
  let ignore = new Set();
  let particles = [];
  let fireworks = [];
  let shake = 0;
  let fxT = 0;
  let camX = 0;
  let camY = 0;
  let viewW = 800;
  let viewH = MAP_H;
  let scale = 1;
  let dpr = 1;
  let padB = 0;
  let result = null;
  let savedOnce = false;
  let escArmed = false;
  const springAnim = new Map();
  const touchMode = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

  const input = { left: false, right: false, down: false, jump: false, rewind: false, jp: false };

  function newPlayer(pos) {
    return { x: pos.x, y: pos.y, w: 16, h: 30, vx: 0, vy: 0, face: 1, ground: 0, plat: -1, co: 0, jb: 0, drop: 0, dead: 0, inv: 0, anim: 0, pb: 0 };
  }

  function loadLevel(i, carry) {
    levelIdx = i;
    L = parseLevel(i);
    S = {
      t: 0,
      p: newPlayer(L.start),
      en: clone(L.enemies),
      it: L.items.map(() => 0),
      cpOn: L.cps.map(() => 0),
      cp: null,
      boss: L.boss ? { x: L.boss.x, y: L.boss.y, w: L.boss.w, h: L.boss.h, vx: 0, vy: 0, hp: 3, st: 'walk', tm: 2.2, air: 0, ground: 0, cyc: 0, active: 0 } : null,
      exitOpen: L.boss ? 0 : 1,
      score: carry.score, feats: carry.feats, bugs: carry.bugs, lvFeats: 0,
    };
    history = [];
    meter = METER_MAX;
    usedCoffee = new Set();
    particles = [];
    bossAnnounced = false;
    camX = clamp(S.p.x - viewW * 0.35, 0, Math.max(0, L.w * TS - viewW));
  }

  /* ---------- Мир: тайлы и коллизии ---------- */
  const conflictOn = (c, t) => {
    const m = t % 3;
    return c === 'x' ? m < 1.8 : (m >= 1.5 || m < 0.3);
  };
  const conflictWarn = (c, t) => {
    const m = t % 3;
    return c === 'x' ? (m > 1.35 && m < 1.8) : (m > 2.55 || m < 0.3);
  };

  function tileAt(cx, cy) {
    if (cy < 0 || cy >= ROWS || cx < 0 || cx >= L.w) return ' ';
    return L.tiles[cy][cx];
  }

  function cellSolid(cx, cy, forPlayer) {
    if (cx < 0 || cx >= L.w) return true;
    if (cy < 0 || cy >= ROWS) return false;
    const c = L.tiles[cy][cx];
    if (c === '#') return true;
    if (c === 'x' || c === 'y') {
      if (!conflictOn(c, S.t)) return false;
      if (forPlayer && ignore.has(cy * L.w + cx)) return false;
      return true;
    }
    return false;
  }

  function cellOneWay(cx, cy) { return tileAt(cx, cy) === '='; }

  function moveBody(o, dt, forPlayer) {
    let hitX = 0;
    o.x += o.vx * dt;
    const y0 = Math.floor(o.y / TS);
    const y1 = Math.floor((o.y + o.h - 0.01) / TS);
    if (o.vx > 0) {
      const cx = Math.floor((o.x + o.w - 0.01) / TS);
      for (let cy = y0; cy <= y1; cy++) if (cellSolid(cx, cy, forPlayer)) { o.x = cx * TS - o.w; hitX = 1; break; }
    } else if (o.vx < 0) {
      const cx = Math.floor(o.x / TS);
      for (let cy = y0; cy <= y1; cy++) if (cellSolid(cx, cy, forPlayer)) { o.x = (cx + 1) * TS; hitX = 1; break; }
    }
    if (hitX) o.vx = 0;

    const prevB = o.y + o.h;
    o.y += o.vy * dt;
    o.ground = 0;
    const x0 = Math.floor(o.x / TS);
    const x1 = Math.floor((o.x + o.w - 0.01) / TS);
    if (o.vy > 0) {
      const cy = Math.floor((o.y + o.h - 0.01) / TS);
      for (let cx = x0; cx <= x1; cx++) {
        if (cellSolid(cx, cy, forPlayer) || (cellOneWay(cx, cy) && !(o.drop > 0) && prevB <= cy * TS + 0.5)) {
          o.y = cy * TS - o.h; o.vy = 0; o.ground = 1; break;
        }
      }
    } else if (o.vy < 0) {
      const cy = Math.floor(o.y / TS);
      for (let cx = x0; cx <= x1; cx++) if (cellSolid(cx, cy, forPlayer)) { o.y = (cy + 1) * TS; o.vy = 0; break; }
    }
    return hitX;
  }

  function platPos(pl, t) {
    const k = 0.5 - 0.5 * Math.cos((t / pl.period) * Math.PI * 2);
    return pl.axis === 'h' ? { x: pl.x0 + pl.range * k, y: pl.y0 } : { x: pl.x0, y: pl.y0 - pl.range * k };
  }

  /* ---------- Шаг мира ---------- */
  function kill() {
    const p = S.p;
    if (p.dead || p.inv > 0) return;
    p.dead = 1;
    mode = 'dying';
    modeT = 0;
    shake = 0.5;
    SFX.die();
    burst(p.x + p.w / 2, p.y + p.h / 2, 26, ['#FF4D6D', '#FFE066', '#88E4FF', '#ffffff'], 260, 0.9, 500);
    toast(touchMode ? T.tDeadTouch : T.tDead, 2400);
  }

  function stepPlayer(dt) {
    const p = S.p;
    if (p.inv > 0) p.inv -= dt;
    if (p.drop > 0) p.drop -= dt;

    // конфликтные блоки, внутри которых стоит эльф, для него не твёрдые
    ignore.clear();
    const ix0 = Math.floor(p.x / TS), ix1 = Math.floor((p.x + p.w - 0.01) / TS);
    const iy0 = Math.floor(p.y / TS), iy1 = Math.floor((p.y + p.h - 0.01) / TS);
    for (let cy = iy0; cy <= iy1; cy++) for (let cx = ix0; cx <= ix1; cx++) {
      const c = tileAt(cx, cy);
      if (c === 'x' || c === 'y') ignore.add(cy * L.w + cx);
    }

    // платформа везёт эльфа
    if (p.plat >= 0) {
      const pl = L.plats[p.plat];
      const a = platPos(pl, S.t - dt);
      const b = platPos(pl, S.t);
      if (p.x + p.w > b.x + 1 && p.x < b.x + pl.w - 1) {
        p.x += b.x - a.x;
        p.y = b.y - p.h;
      } else p.plat = -1;
    }

    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const onFloor = p.ground || p.plat >= 0;
    if (dir) {
      p.vx += dir * (onFloor ? 2400 : 1500) * dt;
      p.vx = clamp(p.vx, -230, 230);
      p.face = dir;
    } else {
      const fr = (onFloor ? 2200 : 500) * dt;
      p.vx = Math.abs(p.vx) <= fr ? 0 : p.vx - Math.sign(p.vx) * fr;
    }

    if (input.jp) { p.jb = 0.12; input.jp = false; }
    else if (p.jb > 0) p.jb -= dt;
    p.co = onFloor ? 0.1 : p.co - dt;

    if (p.jb > 0 && p.co > 0) {
      const footRow = Math.floor((p.y + p.h + 2) / TS);
      const fx0 = Math.floor(p.x / TS), fx1 = Math.floor((p.x + p.w - 0.01) / TS);
      const onOneWay = (cellOneWay(fx0, footRow) || cellOneWay(fx1, footRow)) && !cellSolid(fx0, footRow, true) && !cellSolid(fx1, footRow, true);
      if (input.down && (onOneWay || p.plat >= 0)) {
        p.drop = 0.25; p.y += 3; p.plat = -1;
      } else {
        p.vy = L.jumpV; p.plat = -1; SFX.jump();
      }
      p.jb = 0; p.co = 0;
    }

    const grav = L.g * (!input.jump && p.vy < 0 ? 2.2 : 1);
    p.vy = Math.min(p.vy + grav * dt, 820);
    if (p.vy < 0) p.plat = -1;

    const prevBottom = p.y + p.h;
    p.pb = prevBottom;
    moveBody(p, dt, true);

    if (p.vy >= 0) {
      for (let i = 0; i < L.plats.length; i++) {
        const pl = L.plats[i];
        const a = platPos(pl, S.t - dt);
        const b = platPos(pl, S.t);
        if (p.x + p.w > b.x + 2 && p.x < b.x + pl.w - 2 && prevBottom <= a.y + 4 && p.y + p.h >= b.y) {
          p.y = b.y - p.h; p.vy = 0; p.ground = 1; p.plat = i;
        }
      }
    }

    p.anim += Math.abs(p.vx) * dt * 0.085;
    if (p.y > MAP_H + 60) kill();
    if (p.dead) return;

    // шипы и пружины
    const cx0 = Math.floor(p.x / TS), cx1 = Math.floor((p.x + p.w - 0.01) / TS);
    const cy0 = Math.floor(p.y / TS), cy1 = Math.floor((p.y + p.h - 0.01) / TS);
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      const c = tileAt(cx, cy);
      if (c === '^') {
        if (overlap(p, { x: cx * TS + 5, y: cy * TS + 14, w: TS - 10, h: TS - 14 })) { kill(); return; }
      } else if (c === 's' && p.vy >= 0 && p.y + p.h >= cy * TS + 14) {
        p.vy = L.springV; p.ground = 0; p.plat = -1;
        springAnim.set(cy * L.w + cx, fxT);
        SFX.spring();
        say('spring', T.say.spring, 1.4);
        burst(cx * TS + 16, cy * TS + 18, 8, ['#FFE066', '#ffffff'], 140, 0.4, 300);
      }
    }
  }

  function stepEnemies(dt) {
    const p = S.p;
    for (const e of S.en) {
      if (!e.alive) { if (e.sq > 0) e.sq -= dt; continue; }
      if (e.k === 'b' || e.k === 'm') {
        e.vy = Math.min(e.vy + L.g * dt, 800);
        const v = e.vx;
        if (moveBody(e, dt, false)) e.vx = -v;
        else if (e.ground) {
          const fx = v > 0 ? e.x + e.w + 1 : e.x - 1;
          const fr = Math.floor((e.y + e.h + 2) / TS);
          const fc = Math.floor(fx / TS);
          if (!cellSolid(fc, fr, false) && !cellOneWay(fc, fr)) e.vx = -v;
        }
        if (e.vx === 0) e.vx = v === 0 ? -48 : -v;
        if (e.y > MAP_H + 40) e.alive = 0;
      } else if (e.k === 'f') {
        e.x = e.x0 + Math.sin(S.t * 1.1 + e.ph) * 72;
        e.y = e.y0 + Math.sin(S.t * 2.3 + e.ph) * 20;
      } else if (e.k === 'i') {
        if (e.st === 0) {
          if (Math.abs(p.x + p.w / 2 - (e.x + e.w / 2)) < 52 && p.y > e.y) { e.st = 1; e.tm = 0.4; }
        } else if (e.st === 1) {
          e.tm -= dt;
          if (e.tm <= 0) e.st = 2;
        } else {
          e.vy += L.g * dt;
          e.y += e.vy * dt;
          if (cellSolid(Math.floor((e.x + e.w / 2) / TS), Math.floor((e.y + e.h) / TS), false) || e.y > MAP_H) {
            e.alive = 0; e.sq = 0;
            burst(e.x + e.w / 2, e.y + e.h, 12, ['#BDEBFF', '#ffffff'], 160, 0.5, 600);
          }
        }
      } else if (e.k === 'w') {
        e.x += e.vx * dt;
        e.life -= dt;
        const cx = Math.floor((e.vx > 0 ? e.x + e.w : e.x) / TS);
        if (e.life <= 0 || cellSolid(cx, Math.floor((e.y + 4) / TS), false)) e.alive = 0;
        if (Math.random() < 0.5) particles.push({ x: e.x + e.w / 2, y: e.y + e.h, vx: (Math.random() - 0.5) * 60, vy: -Math.random() * 120, life: 0.4, max: 0.4, c: '#FF9E66', s: 2.5, g: 300 });
      }
    }
  }

  function stepBoss(dt) {
    const bo = S.boss;
    const p = S.p;
    if (!bo || bo.st === 'dead') return;
    if (!bo.active) {
      if (p.x > bo.x - 12 * TS) {
        bo.active = 1;
        if (!bossAnnounced) { bossAnnounced = true; SFX.boss(); playComic('boss', () => { mode = 'play'; }); }
      } else return;
    }
    bo.tm -= dt;
    const cx = bo.x + bo.w / 2;
    const dir = p.x + p.w / 2 > cx ? 1 : -1;
    const lost = 3 - bo.hp;
    if (bo.st === 'walk') {
      bo.vx = dir * (60 + lost * 40);
      if (bo.tm <= 0) { bo.st = 'jump'; bo.vy = -470 - lost * 40; bo.vx = dir * (120 + lost * 30); bo.air = 0; }
    } else if (bo.st === 'jump') {
      bo.air += dt;
      if (bo.ground && bo.air > 0.15) {
        bo.st = 'stun'; bo.tm = 1.8 - lost * 0.25; bo.vx = 0; bo.cyc++;
        shake = 0.4; SFX.boss();
        const gy = bo.y + bo.h - 14;
        S.en.push({ k: 'w', x: bo.x - 26, y: gy, w: 26, h: 14, vx: -250, life: 2.2, alive: 1 });
        S.en.push({ k: 'w', x: bo.x + bo.w, y: gy, w: 26, h: 14, vx: 250, life: 2.2, alive: 1 });
        if (bo.cyc % 2 === 0) S.en.push({ k: 'm', x: cx - 12, y: bo.y + 20, w: 24, h: 16, vx: dir * 70, vy: -300, alive: 1, sq: 0 });
        burst(cx, bo.y + bo.h, 22, ['#8b7bd8', '#d6ccff', '#FF9E66'], 220, 0.6, 500);
      }
    } else if (bo.st === 'stun') {
      bo.vx = 0;
      if (bo.tm <= 0) { bo.st = 'walk'; bo.tm = Math.max(1.0, 2.2 - lost * 0.45); }
    } else if (bo.st === 'hurt') {
      bo.vx = 0;
      if (bo.tm <= 0) { bo.st = 'walk'; bo.tm = 1.4; }
    }
    bo.vy = Math.min(bo.vy + L.g * dt, 900);
    moveBody(bo, dt, false);
    if (bo.y > MAP_H) { bo.hp = 0; bo.st = 'dead'; S.exitOpen = 1; toast(T.tBossDown, 2600); }
  }

  function interact() {
    const p = S.p;
    if (p.dead) return;
    const pb = { x: p.x + 1, y: p.y + 2, w: p.w - 2, h: p.h - 2 };

    for (const e of S.en) {
      if (!e.alive) continue;
      if (e.k === 'i' && e.st < 2) continue;
      if (!overlap(pb, e)) continue;
      const stompable = e.k === 'b' || e.k === 'f' || e.k === 'm';
      if (stompable && p.vy > 0 && p.pb <= e.y + 10) {
        e.alive = 0; e.sq = 0.45;
        p.vy = input.jump ? L.jumpV * 0.95 : L.jumpV * 0.62;
        S.score += 250; S.bugs++;
        SFX.stomp();
        say('stomp', T.say.stomp);
        burst(e.x + e.w / 2, e.y + e.h / 2, 14, ['#FF4D6D', '#FFB3C1', '#ffffff'], 180, 0.5, 400);
        floatText(e.x + e.w / 2, e.y - 6, '+250', '#FF8FA3');
      } else if (p.inv <= 0) {
        kill(); return;
      }
    }

    const bo = S.boss;
    if (bo && bo.st !== 'dead' && bo.active && overlap(pb, bo)) {
      const fromTop = p.vy > 0 && p.pb <= bo.y + 12;
      if (fromTop) {
        p.y = bo.y - p.h; p.vy = L.jumpV * 1.05;
        if (bo.st === 'stun') {
          bo.hp--;
          S.score += 1500;
          shake = 0.35;
          SFX.bossHit();
          burst(bo.x + bo.w / 2, bo.y, 30, ['#FFE066', '#ffffff', '#8b7bd8'], 280, 0.8, 400);
          if (bo.hp <= 0) {
            bo.st = 'dead'; bo.tm = 0; S.exitOpen = 1;
            S.en.forEach((e) => { if (e.k === 'w' || e.k === 'm') e.alive = 0; });
            burst(bo.x + bo.w / 2, bo.y + bo.h / 2, 80, ['#FFE066', '#FF4D6D', '#88E4FF', '#ffffff', '#8b7bd8'], 420, 1.4, 300);
            toast(T.tBossDown, 2600); SFX.clear();
            say('boss', T.say.boss, 3);
          } else {
            bo.st = 'hurt'; bo.tm = 0.9;
            toast(T.tBossHit, 1400);
          }
        }
      } else if (bo.st === 'stun' || bo.st === 'hurt') {
        p.x = p.x + p.w / 2 < bo.x + bo.w / 2 ? bo.x - p.w : bo.x + bo.w;
        p.vx = 0;
      } else if (p.inv <= 0) {
        kill(); return;
      }
    }

    for (let i = 0; i < L.items.length; i++) {
      if (S.it[i]) continue;
      const it = L.items[i];
      if (Math.abs(p.x + p.w / 2 - it.x) < 18 && Math.abs(p.y + p.h / 2 - it.y) < 24) {
        S.it[i] = 1;
        if (it.k === 'o') {
          S.score += 100; S.feats++; S.lvFeats++;
          SFX.gift();
          burst(it.x, it.y, 12, ['#FFE066', '#FF4D6D', '#88E4FF'], 150, 0.5, 200);
          floatText(it.x, it.y - 14, '+100', '#FFE066');
        } else {
          if (!usedCoffee.has(i)) { usedCoffee.add(i); meter = METER_MAX; toast(T.tCoffee, 1400); say('coffee', T.say.coffee); }
          SFX.coffee();
          burst(it.x, it.y, 12, ['#C08552', '#FFE066', '#ffffff'], 140, 0.5, 100);
        }
      }
    }

    for (let i = 0; i < L.cps.length; i++) {
      if (S.cpOn[i]) continue;
      const cp = L.cps[i];
      if (overlap(pb, { x: cp.x - 14, y: cp.y - 70, w: 28, h: 70 })) {
        S.cpOn[i] = 1;
        S.cp = { x: cp.x - 8, y: cp.y - 30 };
        SFX.commit();
        toast(T.tCommit, 1300);
        const cid = 'cp' + (levelIdx + 1);
        if (i === 0 && !said.has(cid)) { said.add(cid); playComic(cid, () => { mode = 'play'; }); }
        burst(cp.x, cp.y - 50, 16, ['#4ADE80', '#ffffff'], 160, 0.6, 200);
      }
    }

    if (L.exit && overlap(pb, L.exit)) {
      if (S.exitOpen) levelClear();
      else if (fxT - lockedToastAt > 3) { lockedToastAt = fxT; toast(T.tLocked, 1600); }
    }
  }

  function stepWorld(dt) {
    S.t += dt;
    stepPlayer(dt);
    if (S.p.dead) return;
    stepEnemies(dt);
    stepBoss(dt);
    interact();
  }

  /* ---------- Режимы ---------- */
  function startGame() {
    ui.intro.hidden = true;
    ui.over.hidden = true;
    lives = LIVES;
    clock = 0;
    lateWarned = false;
    result = null;
    said = new Set();
    speech = null;
    loadLevel(0, { score: 0, feats: 0, bugs: 0 });
    audio();
    musicStart(0);
    playComic('intro', () => { mode = 'card'; modeT = 2.4; });
  }

  function levelClear() {
    S.score += 1000;
    SFX.clear();
    toast(T.tClear, 1500);
    if (levelIdx === LEVEL_META.length - 1) {
      mode = 'launch';
      modeT = 0;
      musicStop();
      SFX.win();
    } else {
      mode = 'clear';
      modeT = 1.6;
    }
  }

  function nextLevel() {
    const carry = { score: S.score, feats: S.feats, bugs: S.bugs };
    loadLevel(levelIdx + 1, carry);
    mode = 'card';
    modeT = 2.4;
    musicStart(levelIdx);
  }

  function loseLife() {
    lives--;
    if (lives <= 0) { endGame('lost'); return; }
    const pos = S.cp || L.start;
    S.p = newPlayer(pos);
    S.p.inv = 1.6;
    S.en.forEach((e) => { if (e.k === 'w') e.alive = 0; });
    history = [];
    mode = 'play';
    toast(T.tHotfix, 1500);
    say(null, T.say.respawn, 1.6);
  }

  function endGame(kind) {
    if ((kind === 'lost' || kind === 'late') && mode !== 'comic') {
      musicStop();
      playComic(kind, () => endGame(kind));
      return;
    }
    mode = 'over';
    musicStop();
    let bonus = 0;
    if (kind === 'win') {
      const leftMin = Math.max(0, 60 - Math.floor(clock / SEC_PER_MIN));
      bonus = leftMin * 100 + lives * 500;
    }
    const score = S.score + bonus;
    result = { kind, score, feats: S.feats, bugs: S.bugs, level: levelIdx + 1 };
    let best = 0;
    try { best = Number(localStorage.getItem(BEST_KEY)) || 0; if (score > best) localStorage.setItem(BEST_KEY, String(score)); } catch (e) { /* private mode */ }
    const map = { win: ['winTag', 'winTitle', 'winSub'], late: ['lateTag', 'lateTitle', 'lateSub'], lost: ['lostTag', 'lostTitle', 'lostSub'] }[kind];
    $('erOverTag').textContent = T[map[0]];
    $('erOverTitle').textContent = T[map[1]];
    $('erOverSub').textContent = T[map[2]];
    $('erFinalScore').textContent = fmt(score);
    $('erFinalFeats').textContent = fmt(S.feats);
    $('erFinalBugs').textContent = fmt(S.bugs);
    savedOnce = false;
    ui.saveForm.hidden = score <= 0;
    ui.saveBtn.disabled = false;
    ui.saveStatus.textContent = '';
    try { ui.nick.value = localStorage.getItem('ttx_er_nick') || ''; } catch (e) { /* private mode */ }
    ui.over.hidden = false;
    ui.overBoard.innerHTML = `<div class="mx-board__empty">${T.loading}</div>`;
    fetchBoard().then((list) => renderBoard(ui.overBoard, list));
  }

  function tick(dt) {
    fxT += dt;
    if (shake > 0) shake = Math.max(0, shake - dt);
    stepParticles(dt);

    if (speech) { speech.t += dt; if (speech.t > speech.dur) speech = null; }
    if (mode === 'comic') { if (comic) { comic.t += dt; if (comic.kind === 'page') stepManga(dt); } return; }
    if (mode === 'card') { modeT -= dt; if (modeT <= 0) { mode = 'play'; say('lvl' + levelIdx, T.say.lvl[levelIdx], 3.2); } return; }
    if (mode === 'clear') { modeT -= dt; if (modeT <= 0) playComic(levelIdx === 0 ? 'l1' : 'l2', nextLevel); return; }
    if (mode === 'launch') { stepLaunch(dt); return; }
    if (mode !== 'play' && mode !== 'dying') return;

    clock += dt;
    if (!lateWarned && clock >= DEADLINE - 5 * SEC_PER_MIN) { lateWarned = true; toast(T.tLate, 2200); }
    if (clock >= DEADLINE) { clock = DEADLINE; endGame('late'); return; }

    if (input.rewind) {
      if (history.length && meter > 0) {
        S = history.pop();
        meter--;
        if (!rewinding) toast(T.tRewind + ' ◀◀', 700);
        rewinding = true;
        if (mode === 'dying' && !S.p.dead) mode = 'play';
        if (Math.floor(fxT * 60) % 7 === 0) SFX.rewind();
        return;
      }
      if (fxT - emptyToastAt > 2.5 && meter <= 0) { emptyToastAt = fxT; toast(T.tEmpty, 1400); }
    }
    if (rewinding && !said.has('rewind')) say('rewind', T.say.rewind, 3);
    rewinding = false;

    if (mode === 'dying') {
      modeT += dt;
      if (modeT > 2.4) loseLife();
      return;
    }

    if (meter < METER_MAX && Math.floor(fxT * 60) % 4 === 0) meter++;
    history.push(clone(S));
    if (history.length > HIST_MAX) history.shift();
    stepWorld(dt);
  }

  function stepLaunch(dt) {
    modeT += dt;
    const ex = L.exit;
    if (modeT < 4.6) {
      const ry = rocketY();
      for (let k = 0; k < 3; k++) {
        particles.push({ x: ex.x + ex.w / 2 + (Math.random() - 0.5) * 14, y: ex.y + ex.h + ry, vx: (Math.random() - 0.5) * 90, vy: 120 + Math.random() * 160, life: 0.7, max: 0.7, c: Math.random() < 0.5 ? '#FFE066' : '#FF9E66', s: 3 + Math.random() * 3, g: -60 });
      }
    }
    if (modeT > 1.2 && Math.random() < dt * 4.5) {
      const fx = camX + viewW * (0.15 + Math.random() * 0.7);
      const fy = camY + viewH * (0.12 + Math.random() * 0.35);
      const cols = [['#FFE066', '#FFF4B8'], ['#FF4D6D', '#FFB3C1'], ['#88E4FF', '#E2F8FF'], ['#4ADE80', '#C8FFD9'], ['#B79CFF', '#E9E0FF']][Math.floor(Math.random() * 5)];
      burst(fx, fy, 46, cols, 260, 1.5, 120);
      SFX.pop();
    }
    if (modeT > 6.2) playComic('end', () => endGame('win'));
  }
  const rocketY = () => (mode === 'launch' ? -0.5 * 220 * Math.max(0, modeT - 0.5) ** 2 : 0);

  /* ---------- Частицы ---------- */
  function burst(x, y, n, colors, speed, life, g) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.35 + Math.random() * 0.65);
      particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: life * (0.6 + Math.random() * 0.4), max: life, c: colors[i % colors.length], s: 2 + Math.random() * 2.5, g });
    }
    if (particles.length > 900) particles.splice(0, particles.length - 900);
  }
  function floatText(x, y, text, c) { particles.push({ x, y, vx: 0, vy: -50, life: 0.9, max: 0.9, c, s: 0, g: 0, text }); }
  function stepParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const q = particles[i];
      q.life -= dt;
      if (q.life <= 0) { particles.splice(i, 1); continue; }
      q.vy += q.g * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
    }
  }

  /* ---------- Рисование ---------- */
  const THEMES = {
    city: { sky: ['#03050f', '#0a1430', '#17234a'], fill: '#101a33', edge: '#2b3d6e', code: 'rgba(136,228,255,0.16)', top: '#EAF4FF' },
    server: { sky: ['#02040b', '#06101f', '#0b1a2e'], fill: '#0b1526', edge: '#2a6b8a', code: 'rgba(74,222,128,0.2)', top: '#88E4FF' },
    orbit: { sky: ['#010108', '#07061a', '#120d2c'], fill: '#1b1533', edge: '#5d4f9e', code: 'rgba(185,168,255,0.16)', top: '#B9A8FF' },
  };

  function resize() {
    const r = overlay.getBoundingClientRect();
    const w = Math.max(320, r.width || window.innerWidth);
    const h = Math.max(320, r.height || window.innerHeight);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    padB = touchMode ? 104 : 0;  // место под сенсорные кнопки
    scale = Math.min((h - padB) / MAP_H, w / (13 * TS));
    viewW = w / scale;
    viewH = h / scale;
  }

  function updateCamera(dt) {
    if (!L || !S) return;
    const p = S.p;
    const mapW = L.w * TS;
    camY = padB ? MAP_H + padB / scale - viewH : (viewH > MAP_H ? (MAP_H - viewH) / 2 : 0);
    if (mapW <= viewW) { camX = (mapW - viewW) / 2; return; }
    const target = p.x + p.w / 2 - viewW * 0.42 + p.face * 36;
    camX += (target - camX) * Math.min(1, dt * 5);
    camX = clamp(camX, 0, mapW - viewW);
  }

  function drawBackground() {
    const th = THEMES[L.theme];
    const g = ctx.createLinearGradient(0, 0, 0, viewH);
    g.addColorStop(0, th.sky[0]); g.addColorStop(0.55, th.sky[1]); g.addColorStop(1, th.sky[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, viewW, viewH);

    // звёзды
    const starPar = 0.04;
    for (let i = 0; i < 140; i++) {
      const sx = ((hash(i) * 2400 - camX * starPar) % 2400 + 2400) % 2400;
      if (sx > viewW) continue;
      const sy = hash(i + 500) * viewH * (L.theme === 'orbit' ? 1 : 0.65);
      const tw = 0.45 + 0.55 * Math.sin(fxT * (1 + hash(i + 9) * 2) + i);
      ctx.globalAlpha = tw * (0.35 + hash(i + 77) * 0.6);
      ctx.fillStyle = hash(i + 3) > 0.85 ? '#FFE9A8' : '#E2F0FF';
      const s = hash(i + 33) > 0.9 ? 2 : 1.2;
      ctx.fillRect(sx, sy, s, s);
    }
    ctx.globalAlpha = 1;

    const baseY = viewH - (viewH - MAP_H) / 2 - (viewH > MAP_H ? 0 : 0);
    if (L.theme === 'city') {
      // северное сияние
      for (let k = 0; k < 2; k++) {
        ctx.beginPath();
        const y0 = viewH * (0.18 + k * 0.1);
        ctx.moveTo(0, y0);
        for (let x = 0; x <= viewW; x += 24) ctx.lineTo(x, y0 + Math.sin(x * 0.006 + fxT * 0.4 + k * 2 - camX * 0.0008) * 26 + Math.sin(x * 0.017 + fxT * 0.7) * 8);
        ctx.lineTo(viewW, y0 + 90); ctx.lineTo(0, y0 + 90); ctx.closePath();
        const ag = ctx.createLinearGradient(0, y0 - 30, 0, y0 + 90);
        ag.addColorStop(0, k ? 'rgba(136,228,255,0.0)' : 'rgba(74,222,128,0.0)');
        ag.addColorStop(0.3, k ? 'rgba(136,228,255,0.13)' : 'rgba(74,222,128,0.16)');
        ag.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = ag;
        ctx.fill();
      }
      // луна
      ctx.fillStyle = 'rgba(255,244,200,0.9)';
      ctx.beginPath(); ctx.arc(viewW * 0.82 - camX * 0.02, viewH * 0.16, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = THEMES.city.sky[0];
      ctx.beginPath(); ctx.arc(viewW * 0.82 - camX * 0.02 + 9, viewH * 0.16 - 6, 19, 0, Math.PI * 2); ctx.fill();
      skyline(0.12, 70, 0.42, '#0a1128', 0.35, baseY);
      skyline(0.3, 96, 0.3, '#0d1733', 0.6, baseY);
    } else if (L.theme === 'server') {
      const par = 0.25;
      const step = 150;
      const off = camX * par;
      const first = Math.floor(off / step) - 1;
      for (let i = first; i < first + viewW / step + 3; i++) {
        const x = i * step - off;
        const top = viewH * 0.12 + hash(i) * 30;
        ctx.fillStyle = '#081222';
        ctx.fillRect(x, top, 104, viewH - top);
        ctx.strokeStyle = 'rgba(136,228,255,0.12)';
        ctx.strokeRect(x + 0.5, top + 0.5, 103, viewH - top);
        for (let r = 0; r < 22; r++) {
          const ry = top + 14 + r * 18;
          if (ry > viewH) break;
          ctx.fillStyle = 'rgba(136,228,255,0.06)';
          ctx.fillRect(x + 8, ry, 88, 12);
          for (let l = 0; l < 4; l++) {
            const on = hash(i * 97 + r * 13 + l + Math.floor(fxT * (2 + hash(i + r) * 3))) > 0.55;
            if (!on) continue;
            ctx.fillStyle = l === 3 && hash(i + r * 3) > 0.7 ? '#FF4D6D' : (l % 2 ? '#88E4FF' : '#4ADE80');
            ctx.fillRect(x + 76 + l * 4.5, ry + 4, 2.5, 2.5);
          }
        }
      }
      // кабели
      ctx.strokeStyle = 'rgba(136,228,255,0.08)';
      ctx.lineWidth = 2;
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        for (let x = 0; x <= viewW; x += 20) {
          const y = viewH * 0.09 + k * 10 + Math.sin((x + camX * 0.4) * 0.01 + k) * 12;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    } else {
      // туманность
      const ng = ctx.createRadialGradient(viewW * 0.3 - camX * 0.03, viewH * 0.3, 10, viewW * 0.3 - camX * 0.03, viewH * 0.3, viewW * 0.5);
      ng.addColorStop(0, 'rgba(183,156,255,0.16)'); ng.addColorStop(0.5, 'rgba(255,77,109,0.05)'); ng.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ng;
      ctx.fillRect(0, 0, viewW, viewH);
      // Земля
      const px = viewW * 0.78 - camX * 0.06;
      const py = viewH * 1.25;
      const pr = Math.min(viewW * 0.45, viewH * 0.75);
      const atm = ctx.createRadialGradient(px, py, pr * 0.96, px, py, pr * 1.12);
      atm.addColorStop(0, 'rgba(136,228,255,0.5)'); atm.addColorStop(1, 'rgba(136,228,255,0)');
      ctx.fillStyle = atm;
      ctx.beginPath(); ctx.arc(px, py, pr * 1.12, 0, Math.PI * 2); ctx.fill();
      const pg = ctx.createRadialGradient(px - pr * 0.3, py - pr * 0.5, pr * 0.1, px, py, pr);
      pg.addColorStop(0, '#2b6fd6'); pg.addColorStop(0.7, '#123a7a'); pg.addColorStop(1, '#071a3a');
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
      ctx.save();
      ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = 'rgba(74,222,128,0.28)';
      for (let k = 0; k < 7; k++) {
        ctx.beginPath();
        ctx.ellipse(px - pr * 0.6 + hash(k) * pr * 1.2, py - pr * 0.9 + hash(k + 4) * pr * 0.3, pr * (0.06 + hash(k + 8) * 0.08), pr * (0.025 + hash(k + 2) * 0.03), hash(k + 6) - 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // огни городов
      ctx.fillStyle = 'rgba(255,224,102,0.7)';
      for (let k = 0; k < 40; k++) ctx.fillRect(px - pr * 0.7 + hash(k + 40) * pr * 1.4, py - pr * 0.95 + hash(k + 90) * pr * 0.35, 1.5, 1.5);
      ctx.restore();
    }
  }

  function skyline(par, step, hmax, color, winAlpha, baseY) {
    const off = camX * par;
    const first = Math.floor(off / step) - 1;
    for (let i = first; i < first + viewW / step + 3; i++) {
      const bw = step * (0.6 + hash(i * 3 + step) * 0.35);
      const bh = viewH * (0.12 + hash(i * 7 + step) * hmax);
      const x = i * step - off;
      const y = baseY - bh;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, bw, bh + 40);
      if (hash(i + step) > 0.6) { ctx.fillRect(x + bw * 0.45, y - 16, 2, 16); }
      ctx.fillStyle = `rgba(255,224,140,${winAlpha})`;
      for (let wy = y + 10; wy < baseY - 6; wy += 14) {
        for (let wx = x + 7; wx < x + bw - 8; wx += 12) {
          if (hash(wx * 0.37 + wy * 1.3 + i) > 0.72) ctx.fillRect(wx, wy, 5, 6);
        }
      }
      // снег на крыше
      ctx.fillStyle = 'rgba(234,244,255,0.5)';
      ctx.fillRect(x, y - 2, bw, 3);
    }
  }

  function drawTiles() {
    const th = THEMES[L.theme];
    const cx0 = Math.max(0, Math.floor(camX / TS) - 1);
    const cx1 = Math.min(L.w - 1, Math.ceil((camX + viewW) / TS) + 1);
    for (let cy = 0; cy < ROWS; cy++) {
      for (let cx = cx0; cx <= cx1; cx++) {
        const c = L.tiles[cy][cx];
        if (c === ' ') continue;
        const x = cx * TS;
        const y = cy * TS;
        if (c === '#') {
          ctx.fillStyle = th.fill;
          ctx.fillRect(x, y, TS, TS);
          ctx.fillStyle = th.code;
          for (let k = 0; k < 3; k++) {
            const hv = hash(cx * 31 + cy * 17 + k * 5);
            if (hv > 0.3) ctx.fillRect(x + 4 + (k % 2) * 5, y + 6 + k * 8, 5 + hv * 16, 2);
          }
          ctx.strokeStyle = th.edge;
          ctx.lineWidth = 1;
          const up = tileAt(cx, cy - 1);
          const lf = tileAt(cx - 1, cy);
          const rt = tileAt(cx + 1, cy);
          const dn = tileAt(cx, cy + 1);
          ctx.beginPath();
          if (lf !== '#') { ctx.moveTo(x + 0.5, y); ctx.lineTo(x + 0.5, y + TS); }
          if (rt !== '#') { ctx.moveTo(x + TS - 0.5, y); ctx.lineTo(x + TS - 0.5, y + TS); }
          if (dn !== '#' && cy < ROWS - 1) { ctx.moveTo(x, y + TS - 0.5); ctx.lineTo(x + TS, y + TS - 0.5); }
          ctx.stroke();
          if (up !== '#') {
            if (L.theme === 'city') {
              ctx.fillStyle = th.top;
              ctx.beginPath();
              ctx.moveTo(x - 1, y + 5);
              ctx.quadraticCurveTo(x + 8, y - 4 - hash(cx) * 2, x + 16, y + 1);
              ctx.quadraticCurveTo(x + 24, y - 4 - hash(cx + 1) * 2, x + TS + 1, y + 5);
              ctx.lineTo(x + TS + 1, y + 7); ctx.lineTo(x - 1, y + 7);
              ctx.fill();
              if (lf !== '#' && hash(cx * 3) > 0.4) { ctx.fillStyle = 'rgba(189,235,255,0.8)'; ctx.beginPath(); ctx.moveTo(x + 2, y + 6); ctx.lineTo(x + 5, y + 15); ctx.lineTo(x + 8, y + 6); ctx.fill(); }
            } else {
              ctx.fillStyle = th.top;
              ctx.globalAlpha = 0.85;
              ctx.fillRect(x, y, TS, 2);
              ctx.globalAlpha = 0.18;
              ctx.fillRect(x, y + 2, TS, 4);
              ctx.globalAlpha = 1;
            }
          }
          if (L.theme === 'server' && hash(cx * 13 + cy) > 0.8) {
            ctx.fillStyle = Math.sin(fxT * 4 + cx) > 0 ? '#4ADE80' : '#1b4d33';
            ctx.fillRect(x + TS - 7, y + TS - 8, 3, 3);
          }
        } else if (c === '=') {
          ctx.fillStyle = L.theme === 'city' ? '#2b3d6e' : '#1e4a63';
          ctx.fillRect(x, y, TS, 8);
          ctx.fillStyle = th.top;
          ctx.globalAlpha = 0.8;
          ctx.fillRect(x, y, TS, 2);
          ctx.globalAlpha = 0.25;
          for (let k = 0; k < 4; k++) ctx.fillRect(x + 3 + k * 8, y + 3, 4, 4);
          ctx.globalAlpha = 1;
        } else if (c === '^') {
          ctx.fillStyle = '#FF4D6D';
          ctx.shadowColor = '#FF4D6D';
          ctx.shadowBlur = 8;
          ctx.beginPath();
          for (let k = 0; k < 3; k++) {
            const bx = x + 2 + k * 10;
            ctx.moveTo(bx, y + TS);
            ctx.lineTo(bx + 5, y + 14 + (k === 1 ? -3 : 0));
            ctx.lineTo(bx + 10, y + TS);
          }
          ctx.fill();
          ctx.shadowBlur = 0;
        } else if (c === 'x' || c === 'y') {
          const on = conflictOn(c, S.t);
          const warn = on && conflictWarn(c, S.t) && Math.floor(fxT * 12) % 2 === 0;
          const col = c === 'x' ? '#FF9E3D' : '#9B7BFF';
          if (on) {
            ctx.fillStyle = warn ? 'rgba(255,255,255,0.75)' : col;
            ctx.globalAlpha = 0.9;
            ctx.fillRect(x + 1, y + 1, TS - 2, TS - 2);
            ctx.globalAlpha = 1;
            ctx.fillStyle = '#0b0f1e';
            ctx.font = '700 11px ui-monospace, Consolas, monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(c === 'x' ? '<<<' : '>>>', x + TS / 2, y + TS / 2 + 1);
          } else {
            ctx.strokeStyle = col;
            ctx.globalAlpha = 0.35;
            ctx.setLineDash([4, 4]);
            ctx.strokeRect(x + 2.5, y + 2.5, TS - 5, TS - 5);
            ctx.setLineDash([]);
            ctx.globalAlpha = 1;
          }
        } else if (c === 's') {
          const t0 = springAnim.get(cy * L.w + cx);
          const k = t0 !== undefined && fxT - t0 < 0.25 ? 1 - (fxT - t0) / 0.25 : 0;
          const top = y + 14 - k * 10;
          ctx.strokeStyle = '#C9D6F0';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + 9, y + TS - 3);
          for (let z = 0; z < 5; z++) ctx.lineTo(x + (z % 2 ? 9 : 23), y + TS - 3 - ((y + TS - 3 - top) * (z + 1)) / 5);
          ctx.stroke();
          ctx.fillStyle = '#FFE066';
          ctx.fillRect(x + 4, top - 4, 24, 5);
          ctx.fillStyle = '#5a6788';
          ctx.fillRect(x + 6, y + TS - 4, 20, 4);
        }
      }
    }
  }

  function drawPlats() {
    for (const pl of L.plats) {
      const p = platPos(pl, S.t);
      ctx.fillStyle = '#123049';
      ctx.fillRect(p.x, p.y, pl.w, pl.h);
      ctx.fillStyle = '#88E4FF';
      ctx.shadowColor = '#88E4FF';
      ctx.shadowBlur = 10;
      ctx.fillRect(p.x, p.y, pl.w, 3);
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(136,228,255,0.5)';
      for (let k = 0; k < 6; k++) ctx.fillRect(p.x + 6 + k * 15, p.y + 6, 7, 2);
      // реактивные сопла
      if (L.theme === 'orbit' || pl.axis === 'v') {
        ctx.fillStyle = `rgba(255,158,102,${0.5 + Math.random() * 0.4})`;
        ctx.beginPath();
        ctx.moveTo(p.x + 14, p.y + pl.h); ctx.lineTo(p.x + 20, p.y + pl.h + 8 + Math.random() * 6); ctx.lineTo(p.x + 26, p.y + pl.h);
        ctx.moveTo(p.x + pl.w - 26, p.y + pl.h); ctx.lineTo(p.x + pl.w - 20, p.y + pl.h + 8 + Math.random() * 6); ctx.lineTo(p.x + pl.w - 14, p.y + pl.h);
        ctx.fill();
      }
    }
  }

  function drawItems() {
    for (let i = 0; i < L.items.length; i++) {
      if (S.it[i]) continue;
      const it = L.items[i];
      const bob = Math.sin(fxT * 3 + i) * 2.5;
      const x = it.x;
      const y = it.y + bob;
      if (x < camX - 40 || x > camX + viewW + 40) continue;
      if (it.k === 'o') {
        const cols = [['#E11D48', '#FFE066'], ['#16A34A', '#FFE066'], ['#2B3FB8', '#88E4FF'], ['#FFE066', '#E11D48']][i % 4];
        ctx.shadowColor = cols[0];
        ctx.shadowBlur = 12;
        ctx.fillStyle = cols[0];
        ctx.fillRect(x - 8, y - 6, 16, 13);
        ctx.shadowBlur = 0;
        ctx.fillStyle = cols[1];
        ctx.fillRect(x - 1.5, y - 6, 3, 13);
        ctx.fillRect(x - 9, y - 7, 18, 3);
        ctx.beginPath();
        ctx.ellipse(x - 3.5, y - 9, 3.5, 2.2, -0.4, 0, Math.PI * 2);
        ctx.ellipse(x + 3.5, y - 9, 3.5, 2.2, 0.4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#F4F1EA';
        ctx.beginPath();
        ctx.moveTo(x - 7, y - 5); ctx.lineTo(x + 7, y - 5); ctx.lineTo(x + 5, y + 8); ctx.lineTo(x - 5, y + 8); ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#8B5A2B';
        ctx.fillRect(x - 7, y - 6, 14, 3);
        ctx.fillStyle = '#E11D48';
        ctx.fillRect(x - 6, y, 12, 3);
        ctx.strokeStyle = '#F4F1EA';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(x + 8, y + 1, 3, -1.2, 1.2); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath();
        for (let k = 0; k < 2; k++) {
          const sx = x - 3 + k * 6;
          ctx.moveTo(sx, y - 9);
          ctx.quadraticCurveTo(sx + 3 * Math.sin(fxT * 4 + k), y - 13, sx, y - 17);
        }
        ctx.stroke();
      }
    }
  }

  function drawCheckpoints() {
    for (let i = 0; i < L.cps.length; i++) {
      const cp = L.cps[i];
      const on = S.cpOn[i];
      ctx.strokeStyle = '#9AA8C7';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cp.x, cp.y); ctx.lineTo(cp.x, cp.y - 58); ctx.stroke();
      const wave = Math.sin(fxT * 5 + i) * 3;
      ctx.fillStyle = on ? '#4ADE80' : '#4B5674';
      if (on) { ctx.shadowColor = '#4ADE80'; ctx.shadowBlur = 12; }
      ctx.beginPath();
      ctx.moveTo(cp.x, cp.y - 58);
      ctx.quadraticCurveTo(cp.x + 14, cp.y - 60 + wave, cp.x + 28, cp.y - 52 + wave);
      ctx.lineTo(cp.x, cp.y - 42);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      // значок ветки git
      ctx.strokeStyle = on ? '#052e16' : '#9AA8C7';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cp.x + 6, cp.y - 46); ctx.lineTo(cp.x + 6, cp.y - 55);
      ctx.moveTo(cp.x + 6, cp.y - 50); ctx.quadraticCurveTo(cp.x + 12, cp.y - 50, cp.x + 12, cp.y - 54);
      ctx.stroke();
      ctx.fillStyle = '#5a6788';
      ctx.fillRect(cp.x - 6, cp.y - 3, 12, 3);
    }
  }

  function drawExit() {
    const ex = L.exit;
    if (!ex) return;
    const cx = ex.x + ex.w / 2;
    if (L.theme === 'city') {
      const g = ctx.createRadialGradient(cx, ex.y + ex.h * 0.55, 4, cx, ex.y + ex.h * 0.55, 40);
      g.addColorStop(0, 'rgba(136,228,255,0.9)'); g.addColorStop(1, 'rgba(136,228,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(ex.x - 20, ex.y - 10, ex.w + 40, ex.h + 10);
      ctx.strokeStyle = '#88E4FF';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ex.x + 4, ex.y + ex.h);
      ctx.lineTo(ex.x + 4, ex.y + 22);
      ctx.arc(cx, ex.y + 22, ex.w / 2 - 4, Math.PI, 0);
      ctx.lineTo(ex.x + ex.w - 4, ex.y + ex.h);
      ctx.stroke();
      for (let k = 0; k < 6; k++) {
        const a = fxT * 2 + k;
        ctx.fillStyle = 'rgba(226,248,255,0.8)';
        ctx.fillRect(cx + Math.cos(a) * 12 - 1, ex.y + 40 + Math.sin(a * 1.3) * 16, 2, 2);
      }
      label('MERGE', cx, ex.y - 8, '#88E4FF');
    } else if (L.theme === 'server') {
      ctx.fillStyle = '#0d2236';
      ctx.fillRect(ex.x, ex.y, ex.w, ex.h);
      ctx.strokeStyle = '#4ADE80';
      ctx.lineWidth = 2;
      ctx.strokeRect(ex.x + 1, ex.y + 1, ex.w - 2, ex.h - 2);
      const open = 6 + Math.sin(fxT * 2) * 3;
      ctx.fillStyle = 'rgba(74,222,128,0.25)';
      ctx.fillRect(cx - open, ex.y + 14, open * 2, ex.h - 16);
      ctx.fillStyle = '#16314a';
      ctx.fillRect(ex.x + 4, ex.y + 14, cx - open - ex.x - 4, ex.h - 16);
      ctx.fillRect(cx + open, ex.y + 14, ex.x + ex.w - 4 - cx - open, ex.h - 16);
      label('PROD ↑', cx, ex.y - 8, '#4ADE80');
    } else {
      const ry = rocketY();
      const y = ex.y + ry;
      const locked = !S.exitOpen;
      ctx.fillStyle = '#5a6788';
      ctx.fillRect(ex.x - 14, ex.y + ex.h - 6, ex.w + 28, 6);
      ctx.fillStyle = locked ? '#8b95ad' : '#EEF3FF';
      ctx.beginPath();
      ctx.moveTo(cx, y);
      ctx.quadraticCurveTo(cx + 22, y + 24, cx + 18, y + 86);
      ctx.lineTo(cx - 18, y + 86);
      ctx.quadraticCurveTo(cx - 22, y + 24, cx, y);
      ctx.fill();
      ctx.fillStyle = '#E11D48';
      ctx.beginPath();
      ctx.moveTo(cx - 18, y + 62); ctx.lineTo(cx - 30, y + 100); ctx.lineTo(cx - 14, y + 86); ctx.closePath();
      ctx.moveTo(cx + 18, y + 62); ctx.lineTo(cx + 30, y + 100); ctx.lineTo(cx + 14, y + 86); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#2B3FB8';
      ctx.beginPath(); ctx.arc(cx, y + 34, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = locked ? '#3b4258' : '#88E4FF';
      ctx.beginPath(); ctx.arc(cx, y + 34, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1E2126';
      ctx.font = '700 9px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('2027', cx, y + 60);
      if (locked) {
        ctx.fillStyle = Math.floor(fxT * 2) % 2 ? '#FF4D6D' : '#5b1222';
        ctx.beginPath(); ctx.arc(cx, y - 6, 3, 0, Math.PI * 2); ctx.fill();
      } else if (mode !== 'launch') {
        label('LAUNCH', cx, y - 12, '#FFE066');
      }
    }
  }

  function label(text, x, y, color) {
    ctx.font = '700 10px ui-monospace, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 8;
    ctx.fillText(text, x, y);
    ctx.shadowBlur = 0;
  }

  function drawEnemies() {
    for (const e of S.en) {
      if (e.x < camX - 60 || e.x > camX + viewW + 60) continue;
      if (e.k === 'b' || e.k === 'm' || e.k === 'f') {
        if (!e.alive) {
          if (e.sq <= 0) continue;
          ctx.globalAlpha = Math.min(1, e.sq * 3);
          ctx.fillStyle = e.k === 'f' ? '#B79CFF' : '#FF4D6D';
          ctx.fillRect(e.x, e.y + e.h - 4, e.w, 4);
          ctx.globalAlpha = 1;
          continue;
        }
        drawBug(e);
      } else if (e.k === 'i') {
        if (!e.alive) continue;
        const sh = e.st === 1 ? Math.sin(fxT * 60) * 1.5 : 0;
        ctx.fillStyle = 'rgba(189,235,255,0.9)';
        ctx.beginPath();
        ctx.moveTo(e.x + sh, e.y);
        ctx.lineTo(e.x + e.w + sh, e.y);
        ctx.lineTo(e.x + e.w / 2 + sh, e.y + e.h);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.fillRect(e.x + 3 + sh, e.y + 2, 2, e.h * 0.5);
      } else if (e.k === 'w') {
        if (!e.alive) continue;
        ctx.fillStyle = '#FF9E66';
        ctx.shadowColor = '#FF9E66';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(e.x, e.y + e.h);
        ctx.quadraticCurveTo(e.x + e.w / 2, e.y - 8, e.x + e.w, e.y + e.h);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }
  }

  function drawBug(e) {
    const cx = e.x + e.w / 2;
    const cy = e.y + e.h / 2 + 1;
    const dir = e.k === 'f' ? Math.sign(Math.cos(S.t * 1.1 + e.ph)) || 1 : Math.sign(e.vx) || -1;
    const step = Math.sin(S.t * 18 + e.x * 0.1);
    if (e.k === 'f') {
      ctx.fillStyle = 'rgba(226,240,255,0.55)';
      const flap = Math.abs(Math.sin(fxT * 26)) * 7;
      ctx.beginPath();
      ctx.ellipse(cx - 4, cy - 7, 7, 2 + flap * 0.5, -0.5, 0, Math.PI * 2);
      ctx.ellipse(cx + 4, cy - 7, 7, 2 + flap * 0.5, 0.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#2a0c14';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let k = -1; k <= 1; k++) {
        const lx = cx + k * 6;
        const s = (k % 2 ? step : -step) * 2;
        ctx.moveTo(lx, cy + 2); ctx.lineTo(lx - 3 + s, cy + 8);
        ctx.moveTo(lx, cy + 2); ctx.lineTo(lx + 3 - s, cy + 8);
      }
      ctx.stroke();
    }
    ctx.fillStyle = e.k === 'f' ? '#9B7BFF' : e.k === 'm' ? '#FF9E3D' : '#E11D48';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 11, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx - 1, cy - 7); ctx.lineTo(cx - 1, cy + 7); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.arc(cx - 5, cy - 1, 1.8, 0, Math.PI * 2);
    ctx.arc(cx + 4, cy + 2, 1.6, 0, Math.PI * 2);
    ctx.fill();
    const hx = cx + dir * 10;
    ctx.fillStyle = '#1a0a12';
    ctx.beginPath(); ctx.arc(hx, cy - 1, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(hx + dir * 1 - 1, cy - 3, 2, 2);
    ctx.strokeStyle = '#1a0a12';
    ctx.beginPath();
    ctx.moveTo(hx, cy - 4); ctx.lineTo(hx + dir * 5, cy - 10);
    ctx.moveTo(hx - dir * 1, cy - 4); ctx.lineTo(hx + dir * 1, cy - 11);
    ctx.stroke();
  }

  function drawBoss() {
    const bo = S.boss;
    if (!bo) return;
    if (bo.st === 'dead') return;
    const flash = bo.st === 'hurt' && Math.floor(fxT * 16) % 2 === 0;
    const x = bo.x;
    const y = bo.y;
    ctx.fillStyle = flash ? '#ffffff' : '#2a2540';
    ctx.fillRect(x, y, bo.w, bo.h);
    ctx.strokeStyle = '#5d4f9e';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, bo.w - 2, bo.h - 2);
    // строки древнего кода
    ctx.font = '600 8px ui-monospace, Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = 'rgba(185,168,255,0.45)';
    const lines = ['GOTO 10', '// TODO', 'eval()', '#FIXME'];
    for (let k = 0; k < lines.length; k++) ctx.fillText(lines[k], x + 6, y + 28 + k * 9);
    // трещины
    ctx.strokeStyle = '#FF9E66';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (bo.hp <= 2) { ctx.moveTo(x + 10, y + 4); ctx.lineTo(x + 24, y + 20); ctx.lineTo(x + 18, y + 34); }
    if (bo.hp <= 1) { ctx.moveTo(x + bo.w - 8, y + 50); ctx.lineTo(x + bo.w - 26, y + 62); ctx.lineTo(x + bo.w - 20, y + 80); }
    ctx.stroke();
    // глаза
    const p = S.p;
    const look = p.x > x + bo.w / 2 ? 3 : -3;
    const stun = bo.st === 'stun';
    ctx.fillStyle = stun ? '#FFE066' : '#FF4D6D';
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 12;
    if (stun) {
      ctx.font = '700 14px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('x', x + 26, y + 10);
      ctx.fillText('x', x + 58, y + 10);
    } else {
      ctx.fillRect(x + 20 + look, y + 14, 12, 6);
      ctx.fillRect(x + 52 + look, y + 14, 12, 6);
    }
    ctx.shadowBlur = 0;
    // крышка
    if (stun) {
      const glow = 0.5 + 0.5 * Math.sin(fxT * 14);
      ctx.fillStyle = `rgba(255,224,102,${0.55 + glow * 0.45})`;
      ctx.shadowColor = '#FFE066';
      ctx.shadowBlur = 18;
      ctx.fillRect(x + 6, y - 5, bo.w - 12, 6);
      ctx.shadowBlur = 0;
      for (let k = 0; k < 3; k++) {
        const a = fxT * 5 + k * 2.1;
        ctx.fillStyle = '#FFE066';
        ctx.fillRect(x + bo.w / 2 + Math.cos(a) * 30, y - 16 + Math.sin(a) * 5, 3, 3);
      }
    } else {
      ctx.fillStyle = '#4b4170';
      ctx.fillRect(x + 6, y - 4, bo.w - 12, 5);
    }
    // полоса жизни
    for (let k = 0; k < 3; k++) {
      ctx.fillStyle = k < bo.hp ? '#FF4D6D' : 'rgba(255,255,255,0.15)';
      ctx.fillRect(x + bo.w / 2 - 25 + k * 18, y - 18, 14, 5);
    }
    label('LEGACY', x + bo.w / 2, y + bo.h - 10, '#B9A8FF');
  }

  function drawElf(p, alpha, o = {}) {
    if (mode === 'launch' && modeT > 0.2 && !o.comic) return;
    if (p.inv > 0 && Math.floor(fxT * 14) % 2 === 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    const cx = p.x + p.w / 2;
    const foot = p.y + p.h;
    const f = p.face;
    const air = !(p.ground || p.plat >= 0);
    const ink = rewinding ? '#9FE8FF' : '#EAF2FF';
    const run = Math.abs(p.vx) > 10 && !air;
    const a = p.anim;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    const hipY = foot - 11;
    const neckY = foot - 21;
    ctx.beginPath();
    if (air) {
      ctx.moveTo(cx, hipY); ctx.lineTo(cx - f * 5, foot - 4); ctx.lineTo(cx - f * 2, foot);
      ctx.moveTo(cx, hipY); ctx.lineTo(cx + f * 5, foot - 6); ctx.lineTo(cx + f * 7, foot - 2);
    } else if (run) {
      const s1 = Math.sin(a) * 7;
      const s2 = Math.sin(a + Math.PI) * 7;
      ctx.moveTo(cx, hipY); ctx.lineTo(cx + s1 * 0.6, foot - 5); ctx.lineTo(cx + s1, foot);
      ctx.moveTo(cx, hipY); ctx.lineTo(cx + s2 * 0.6, foot - 5); ctx.lineTo(cx + s2, foot);
    } else {
      ctx.moveTo(cx, hipY); ctx.lineTo(cx - 4, foot);
      ctx.moveTo(cx, hipY); ctx.lineTo(cx + 4, foot);
    }
    ctx.moveTo(cx, hipY); ctx.lineTo(cx + f * 1, neckY);
    ctx.stroke();
    // зелёная курточка
    ctx.fillStyle = o.coat || '#16A34A';
    ctx.beginPath();
    ctx.moveTo(cx - 4, neckY + 1); ctx.lineTo(cx + 4 + f, neckY + 1); ctx.lineTo(cx + 5, hipY + 2); ctx.lineTo(cx - 5, hipY + 2); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#E11D48';
    ctx.fillRect(cx - 5, hipY - 1, 10, 2);
    // руки с коробкой релиза
    const bx = cx + f * 8;
    const by = foot - 20 + (run ? Math.sin(a * 2) * 1 : 0);
    ctx.strokeStyle = ink;
    ctx.beginPath();
    ctx.moveTo(cx + f, neckY + 2); ctx.lineTo(bx - f * 2, by + 3);
    ctx.moveTo(cx + f, neckY + 2); ctx.lineTo(bx + f * 3, by + 5);
    ctx.stroke();
    if (!o.nobox) {
      ctx.fillStyle = '#E11D48';
      ctx.fillRect(bx - 5, by - 2, 10, 9);
      ctx.fillStyle = '#FFE066';
      ctx.fillRect(bx - 1, by - 2, 2, 9);
      ctx.fillRect(bx - 5, by + 1.5, 10, 2);
    }
    // голова
    const hx = cx + f * 1.5;
    const hy = foot - 27;
    ctx.fillStyle = '#FDE1CC';
    ctx.beginPath(); ctx.arc(hx, hy, 5.2, 0, Math.PI * 2); ctx.fill();
    // ухо
    ctx.beginPath(); ctx.moveTo(hx - f * 4, hy); ctx.lineTo(hx - f * 9, hy - 3); ctx.lineTo(hx - f * 4, hy + 2.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#182032';
    ctx.fillRect(hx + f * 2.2 - 0.8, hy - 1.2, 1.6, 1.8);
    ctx.fillStyle = 'rgba(255,143,163,0.6)';
    ctx.beginPath(); ctx.arc(hx + f * 2.6, hy + 2, 1.3, 0, Math.PI * 2); ctx.fill();
    // колпак
    const sway = Math.sin(fxT * 6) * 1.5 + (air ? -3 : 0) - p.vx * 0.012 * f;
    ctx.fillStyle = o.hat || '#17A34A';
    ctx.strokeStyle = o.hatEdge || '#4ADE80';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(hx - 6, hy - 3);
    ctx.bezierCurveTo(hx - 4, hy - 13, hx - f * 8, hy - 17 + sway, hx - f * 15, hy - 9 + sway);
    ctx.bezierCurveTo(hx - f * 7, hy - 10, hx + 3, hy - 7, hx + 6, hy - 3);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E11D48';
    ctx.fillRect(hx - 6.5, hy - 5, 13, 3);
    ctx.fillStyle = '#FFE066';
    ctx.beginPath(); ctx.arc(hx - f * 15, hy - 9 + sway, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawParticles() {
    for (const q of particles) {
      const k = q.life / q.max;
      ctx.globalAlpha = Math.max(0, k);
      if (q.text) {
        ctx.font = '700 12px ui-monospace, Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = q.c;
        ctx.fillText(q.text, q.x, q.y);
      } else {
        ctx.fillStyle = q.c;
        ctx.fillRect(q.x - q.s / 2, q.y - q.s / 2, q.s, q.s);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawSnow() {
    if (L.theme === 'orbit') return;
    ctx.fillStyle = 'rgba(234,244,255,0.75)';
    const n = L.theme === 'city' ? 70 : 26;
    for (let i = 0; i < n; i++) {
      const sp = 20 + hash(i + 300) * 40;
      const x = ((hash(i + 200) * viewW + Math.sin(fxT * 0.8 + i) * 18 - camX * (0.1 + hash(i) * 0.3)) % viewW + viewW) % viewW;
      const y = ((hash(i + 100) * viewH + fxT * sp) % viewH);
      const s = 1 + hash(i + 7) * 1.8;
      ctx.globalAlpha = 0.35 + hash(i + 11) * 0.5;
      ctx.fillRect(x, y, s, s);
    }
    ctx.globalAlpha = 1;
  }

  function centerText(lines) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const l of lines) {
      ctx.font = l.font;
      ctx.fillStyle = l.color;
      ctx.shadowColor = l.glow || 'transparent';
      ctx.shadowBlur = l.glow ? 16 : 0;
      ctx.fillText(l.text, viewW / 2, l.y);
    }
    ctx.shadowBlur = 0;
  }

  function render() {
    if (!L || !S) return;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    if (mode === 'comic' && comic) { if (comic.kind === 'page') drawManga(); else drawComic(); return; }
    drawBackground();
    let sx = 0;
    let sy = 0;
    if (shake > 0) { sx = (Math.random() - 0.5) * shake * 14; sy = (Math.random() - 0.5) * shake * 14; }
    ctx.save();
    ctx.translate(-camX + sx, -camY + sy);
    const below = camY + viewH - MAP_H;
    if (below > 1) {
      // бездна под картой на узких экранах и под сенсорными кнопками
      const ag = ctx.createLinearGradient(0, MAP_H, 0, MAP_H + below + 4);
      ag.addColorStop(0, 'rgba(0,0,0,0)'); ag.addColorStop(1, 'rgba(0,0,0,0.55)');
      ctx.fillStyle = ag;
      ctx.fillRect(camX, MAP_H, viewW, below + 4);
    }
    drawTiles();
    drawPlats();
    drawCheckpoints();
    drawExit();
    drawItems();
    drawEnemies();
    drawBoss();
    if (rewinding && history.length > 8) {
      for (let k = 1; k <= 3; k++) {
        const h = history[history.length - k * 8];
        if (h) drawElf(h.p, 0.18 * (4 - k));
      }
    }
    drawElf(S.p, 1);
    drawSpeech();
    drawParticles();
    ctx.restore();
    drawSnow();

    if (rewinding) {
      ctx.fillStyle = 'rgba(40,120,255,0.12)';
      ctx.fillRect(0, 0, viewW, viewH);
      ctx.fillStyle = 'rgba(136,228,255,0.07)';
      const off = (fxT * 240) % 6;
      for (let y = off; y < viewH; y += 6) ctx.fillRect(0, y, viewW, 2);
      const by = (fxT * 300) % viewH;
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(0, by, viewW, 10);
      centerText([{ text: '◀◀  Ctrl+Z', y: Math.min(110, viewH * 0.22), font: '700 22px ui-monospace, Consolas, monospace', color: '#E2F8FF', glow: '#88E4FF' }]);
    }
    if (mode === 'dying') {
      const k = Math.min(1, modeT / 0.4);
      ctx.fillStyle = `rgba(120,10,30,${0.32 * k})`;
      ctx.fillRect(0, 0, viewW, viewH);
      const left = Math.max(0, 1 - modeT / 2.4);
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.fillRect(viewW / 2 - 90, viewH * 0.5 + 26, 180, 4);
      ctx.fillStyle = '#FF8FA3';
      ctx.fillRect(viewW / 2 - 90, viewH * 0.5 + 26, 180 * left, 4);
      centerText([
        { text: 'PROD DOWN', y: viewH * 0.5 - 12, font: '700 26px ui-monospace, Consolas, monospace', color: '#FFE3E9', glow: '#FF4D6D' },
        { text: meter > 0 && history.length ? (touchMode ? '↺' : 'Z / Ctrl+Z') : '', y: viewH * 0.5 + 12, font: '600 13px ui-monospace, Consolas, monospace', color: '#FFD0DA' },
      ]);
    }
    if (mode === 'card') {
      const k = Math.min(1, (2.4 - modeT) / 0.3, modeT / 0.3);
      ctx.globalAlpha = Math.max(0, k);
      ctx.fillStyle = 'rgba(3,6,18,0.72)';
      ctx.fillRect(0, viewH / 2 - 56, viewW, 112);
      const lv = T.levels[levelIdx];
      centerText([
        { text: `${T.levelWord} ${levelIdx + 1} · ${lv.name}`, y: viewH / 2 - 14, font: '700 26px ui-monospace, Consolas, monospace', color: '#FFFFFF', glow: '#88E4FF' },
        { text: lv.sub, y: viewH / 2 + 22, font: '500 13px Onest, system-ui, sans-serif', color: '#BFD8FF' },
      ]);
      ctx.globalAlpha = 1;
    }
    if (mode === 'launch' && modeT > 2.2) {
      const k = Math.min(1, (modeT - 2.2) / 0.8);
      ctx.globalAlpha = k;
      centerText([
        { text: '2027', y: viewH * 0.42, font: '800 72px ui-monospace, Consolas, monospace', color: '#FFF4B8', glow: '#FFE066' },
        { text: T.winTitle, y: viewH * 0.42 + 56, font: '600 16px Onest, system-ui, sans-serif', color: '#E2F8FF' },
      ]);
      ctx.globalAlpha = 1;
    }
  }

  /* ---------- Комиксы между уровнями ---------- */
  // Каждая панель рисуется в своём пространстве 320×200 и масштабируется под экран.
  const CW = 320;
  const CH = 200;
  const INK = '#0b0f1e';
  let comic = null;

  function cText(text, x, y, font, color, align = 'left') {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'top';
    ctx.fillText(text, x, y);
  }

  function wrap(text, maxW) {
    const words = String(text).split(' ');
    const lines = [];
    let line = '';
    for (const w of words) {
      const t = line ? line + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
    }
    if (line) lines.push(line);
    return lines;
  }

  function rrect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  const BUBBLE_FONT = '500 13px Caveat, "Comic Sans MS", cursive';

  function bubble(b, text, k) {
    if (!text) return;
    ctx.font = BUBBLE_FONT;
    const lines = wrap(text, b.w - 14);
    const lh = 12.5;
    const h = lines.length * lh + 10;
    const w = Math.min(b.w, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 16);
    const x = b.x;
    const y = b.y;
    ctx.save();
    ctx.globalAlpha = k;
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = INK;
    ctx.fillStyle = '#FFFFFF';
    if (b.think) {
      rrect(x, y, w, h, h / 2.2);
      ctx.fill(); ctx.stroke();
      const dx = b.tx - (x + w / 2);
      const dy = b.ty - (y + h);
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc(x + w / 2 + (dx * i) / 4, y + h + (dy * i) / 4, 4 - i * 0.8, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      }
    } else {
      const bx = clamp(b.tx, x + 12, x + w - 12);
      const below = b.ty > y + h;
      const by = below ? y + h : y;
      ctx.beginPath();
      ctx.moveTo(bx - 6, by);
      ctx.lineTo(b.tx, b.ty);
      ctx.lineTo(bx + 6, by);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      rrect(x, y, w, h, 8);
      ctx.fill(); ctx.stroke();
      ctx.fillRect(bx - 5, below ? by - 2 : by, 10, 3);
    }
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    lines.forEach((l, i) => ctx.fillText(l, x + 8, y + 5 + i * lh));
    ctx.restore();
  }

  function caption(text, foot) {
    if (!text) return;
    ctx.font = '700 8.5px Onest, system-ui, sans-serif';
    const lines = wrap(text, 190);
    const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 12;
    const h = lines.length * 10.5 + 7;
    const x = foot ? CW - w - 5 : 5;
    const y = foot ? CH - h - 5 : 5;
    ctx.fillStyle = '#FFE066';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(x, y, w, h);
    lines.forEach((l, i) => cText(l, x + 6, y + 4 + i * 10.5, '700 8.5px Onest, system-ui, sans-serif', INK));
  }

  function halftone(color, alpha) {
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha;
    for (let y = 3; y < CH; y += 7) for (let x = (y % 14 ? 3 : 6.5); x < CW; x += 7) ctx.fillRect(x, y, 1.6, 1.6);
    ctx.globalAlpha = 1;
  }

  function skyNight(top = '#0a1430', bottom = '#24356b') {
    const g = ctx.createLinearGradient(0, 0, 0, CH);
    g.addColorStop(0, top); g.addColorStop(1, bottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CW, CH);
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = 'rgba(255,255,255,' + (0.4 + hash(i + 4) * 0.6) + ')';
      ctx.fillRect(hash(i) * CW, hash(i + 70) * CH * 0.6, 1.3, 1.3);
    }
  }

  function roofs(y) {
    for (let i = 0; i < 7; i++) {
      const x = i * 50 - 10;
      const h = 20 + hash(i * 3) * 40;
      ctx.fillStyle = '#121c3a';
      ctx.fillRect(x, y - h, 46, CH);
      ctx.fillStyle = 'rgba(255,224,140,0.75)';
      for (let wy = y - h + 8; wy < CH; wy += 12) for (let wx = x + 6; wx < x + 40; wx += 10) if (hash(wx + wy) > 0.6) ctx.fillRect(wx, wy, 4, 5);
      ctx.fillStyle = '#EAF4FF';
      ctx.fillRect(x - 1, y - h - 2, 48, 4);
    }
  }

  function room() {
    ctx.fillStyle = '#1b2348';
    ctx.fillRect(0, 0, CW, CH);
    halftone('#3a4a8a', 0.35);
    ctx.fillStyle = '#121933';
    ctx.fillRect(0, 160, CW, 40);
    ctx.fillStyle = '#2b3566';
    ctx.fillRect(0, 158, CW, 3);
  }

  function monitor(x, y, w, h, screen) {
    ctx.fillStyle = '#3a4466';
    ctx.fillRect(x + w / 2 - 4, y + h, 8, 10);
    ctx.fillRect(x + w / 2 - 14, y + h + 9, 28, 3);
    ctx.fillStyle = '#2a3350';
    ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
    ctx.fillStyle = screen;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x - 3, y - 3, w + 6, h + 6);
  }

  function codeLines(x, y, w, n, color) {
    ctx.fillStyle = color;
    for (let i = 0; i < n; i++) ctx.fillRect(x + (i % 3) * 4, y + i * 6, w * (0.4 + hash(i + x) * 0.5), 2);
  }

  function elfAt(x, foot, s, face, o = {}) {
    ctx.save();
    ctx.translate(x, foot);
    ctx.scale(s, s);
    drawElf({ x: -8, y: -30, w: 16, h: 30, vx: o.run ? 200 * face : 0, vy: 0, face, ground: o.air ? 0 : 1, plat: -1, inv: 0, anim: fxT * 10, dead: 0 }, o.alpha || 1, { comic: true, ...o });
    ctx.restore();
  }

  function santa(x, foot, s, pose) {
    ctx.save();
    ctx.translate(x, foot);
    ctx.scale(s, s);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    if (pose === 'sit') {
      ctx.fillStyle = '#A61D33';
      ctx.fillRect(-10, -42, 34, 11);
      ctx.fillRect(16, -42, 10, 38);
      ctx.fillStyle = '#1E2434';
      ctx.fillRect(14, -6, 18, 6);
    } else {
      ctx.fillStyle = '#A61D33';
      ctx.fillRect(-14, -42, 11, 36);
      ctx.fillRect(3, -42, 11, 36);
      ctx.fillStyle = '#1E2434';
      ctx.fillRect(-17, -7, 15, 7);
      ctx.fillRect(3, -7, 15, 7);
    }
    ctx.fillStyle = '#C9263E';
    ctx.beginPath();
    ctx.moveTo(-24, -40); ctx.lineTo(-18, -90); ctx.lineTo(18, -90); ctx.lineTo(24, -40); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#F4F8FF';
    ctx.fillRect(-25, -45, 50, 7);
    ctx.fillStyle = '#141824';
    ctx.fillRect(-22, -64, 44, 6);
    ctx.fillStyle = '#FFE066';
    ctx.fillRect(-4, -65, 8, 8);
    ctx.strokeStyle = '#B52137';
    ctx.lineWidth = 8;
    ctx.beginPath();
    if (pose === 'give') { ctx.moveTo(14, -84); ctx.lineTo(40, -70); }
    else if (pose === 'wave') { ctx.moveTo(14, -84); ctx.lineTo(30, -112); }
    else { ctx.moveTo(14, -84); ctx.lineTo(34, -62); }
    ctx.moveTo(-14, -84); ctx.lineTo(-26, -56);
    ctx.stroke();
    ctx.fillStyle = '#F4F8FF';
    const hand = pose === 'give' ? [42, -69] : pose === 'wave' ? [31, -115] : [36, -60];
    ctx.beginPath(); ctx.arc(hand[0], hand[1], 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-27, -54, 5, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = INK;
    ctx.fillStyle = '#FDE1CC';
    ctx.beginPath(); ctx.arc(0, -102, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#F5F9FF';
    ctx.beginPath();
    const long = pose === 'sit' ? 26 : 0;
    ctx.moveTo(-13, -100); ctx.quadraticCurveTo(-14, -70 + long, 0, -66 + long); ctx.quadraticCurveTo(14, -70 + long, 13, -100);
    ctx.quadraticCurveTo(0, -92, -13, -100);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.fillRect(-6, -107, 2.5, 3); ctx.fillRect(4, -107, 2.5, 3);
    ctx.fillStyle = 'rgba(255,143,163,0.7)';
    ctx.beginPath(); ctx.arc(-8, -101, 2.5, 0, Math.PI * 2); ctx.arc(8, -101, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#D92D45';
    ctx.beginPath();
    ctx.moveTo(-14, -110); ctx.quadraticCurveTo(-4, -138, 22, -128); ctx.quadraticCurveTo(10, -124, 14, -110); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    rrect(-16, -113, 32, 7, 3.5); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(23, -128, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function bugAt(x, y, s, dir, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    drawBug({ k: color === 'f' ? 'f' : 'b', x: -12, y: -8, w: 24, h: 16, vx: dir, ph: 0 });
    ctx.restore();
  }

  function monolith(x, y, w, h, o = {}) {
    ctx.save();
    ctx.globalAlpha = o.holo ? 0.72 : 1;
    ctx.fillStyle = o.holo ? '#5d4f9e' : '#2a2540';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = o.holo ? '#B9A8FF' : INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = 'rgba(185,168,255,0.55)';
    const lines = ['GOTO 10', '// TODO', 'eval()', 'ON ERR', 'var a1', '#FIXME'];
    const fs = Math.max(5, w / 12);
    for (let i = 0; i < lines.length; i++) {
      if (y + h * 0.42 + i * fs * 1.3 > y + h - fs) break;
      cText(lines[i], x + w * 0.1, y + h * 0.42 + i * fs * 1.3, `600 ${fs}px ui-monospace, Consolas, monospace`, 'rgba(185,168,255,0.6)');
    }
    ctx.fillStyle = '#FF4D6D';
    ctx.shadowColor = '#FF4D6D';
    ctx.shadowBlur = 10;
    ctx.fillRect(x + w * 0.2, y + h * 0.16, w * 0.2, h * 0.07);
    ctx.fillRect(x + w * 0.6, y + h * 0.16, w * 0.2, h * 0.07);
    ctx.shadowBlur = 0;
    if (o.holo) {
      ctx.fillStyle = 'rgba(185,168,255,0.2)';
      for (let yy = y; yy < y + h; yy += 4) ctx.fillRect(x, yy + ((fxT * 20) % 4), w, 1);
    }
    ctx.restore();
  }

  function rocketAt(x, y, s, ang, crew) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.scale(s, s);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 ? '#FFE066' : '#FF9E66';
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.arc((hash(i + Math.floor(fxT * 20)) - 0.5) * 10, 50 + i * 5, 7 - i * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.fillStyle = '#E11D48';
    ctx.beginPath();
    ctx.moveTo(-14, 20); ctx.lineTo(-26, 50); ctx.lineTo(-10, 42); ctx.closePath();
    ctx.moveTo(14, 20); ctx.lineTo(26, 50); ctx.lineTo(10, 42); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#EEF3FF';
    ctx.beginPath();
    ctx.moveTo(0, -52); ctx.quadraticCurveTo(20, -30, 15, 44); ctx.lineTo(-15, 44); ctx.quadraticCurveTo(-20, -30, 0, -52);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#88E4FF';
    ctx.beginPath(); ctx.arc(0, -16, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (crew) {
      ctx.fillStyle = '#FDE1CC';
      ctx.beginPath(); ctx.arc(-3, -15, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#D92D45';
      ctx.fillRect(-6, -20, 6, 2.5);
      ctx.fillStyle = '#FDE1CC';
      ctx.beginPath(); ctx.arc(4, -14, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#17A34A';
      ctx.fillRect(1, -19, 6, 2.5);
    }
    cText('2027', 0, 10, '800 9px ui-monospace, Consolas, monospace', INK, 'center');
    ctx.restore();
  }

  function earth(cx, cy, r) {
    const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.4, r * 0.1, cx, cy, r);
    g.addColorStop(0, '#3b82f6'); g.addColorStop(1, '#0b2a5a');
    ctx.fillStyle = 'rgba(136,228,255,0.35)';
    ctx.beginPath(); ctx.arc(cx, cy, r * 1.06, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = 'rgba(74,222,128,0.5)';
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.ellipse(cx - r * 0.5 + hash(k) * r, cy - r * 0.75 + hash(k + 3) * r * 0.3, r * 0.16, r * 0.06, hash(k + 5) - 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function burstDots(cx, cy, r, color, t) {
    const k = (t % 1.6) / 1.6;
    ctx.fillStyle = color;
    ctx.globalAlpha = 1 - k;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k + k * 6, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function speedLines(cx, cy) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.moveTo(cx + Math.cos(a) * 120, cy + Math.sin(a) * 120);
      ctx.lineTo(cx + Math.cos(a) * 220, cy + Math.sin(a) * 220);
    }
    ctx.stroke();
  }


  function santaHat(x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.fillStyle = '#D92D45';
    ctx.beginPath();
    ctx.moveTo(-14, 0); ctx.quadraticCurveTo(-4, -28, 22, -18); ctx.quadraticCurveTo(10, -14, 14, 0); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    rrect(-16, -3, 32, 7, 3.5); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(23, -18, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function serverRoom() {
    ctx.fillStyle = '#060d1c'; ctx.fillRect(0, 0, CW, CH);
    halftone('#1e3a5f', 0.6);
    ctx.fillStyle = '#0b1526'; ctx.fillRect(0, 180, CW, 20);
  }

  function faceRack(x, y, w, h) {
    ctx.fillStyle = '#0d1a30'; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
    const blink = Math.floor(fxT * 1.3) % 5 === 0;
    ctx.fillStyle = '#88E4FF'; ctx.shadowColor = '#88E4FF'; ctx.shadowBlur = 8;
    ctx.fillRect(x + w * 0.2, y + h * 0.18, w * 0.2, blink ? 2 : h * 0.07);
    ctx.fillRect(x + w * 0.6, y + h * 0.18, w * 0.2, blink ? 2 : h * 0.07);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#1e3a5f';
    for (let i = 0; i < 5; i++) ctx.fillRect(x + w * 0.25, y + h * 0.34 + i * 5, w * 0.5, 2);
    for (let r = 0; r < 8; r++) { ctx.fillStyle = 'rgba(136,228,255,0.1)'; ctx.fillRect(x + 6, y + h * 0.55 + r * 9, w - 12, 6); ctx.fillStyle = hash(r + Math.floor(fxT * 3)) > 0.5 ? '#4ADE80' : '#173d2a'; ctx.fillRect(x + w - 12, y + h * 0.55 + r * 9 + 1, 3, 3); }
  }

  function spaceBg() {
    ctx.fillStyle = '#05040f'; ctx.fillRect(0, 0, CW, CH);
    for (let i = 0; i < 70; i++) { ctx.fillStyle = '#E2F0FF'; ctx.fillRect(hash(i) * CW, hash(i + 9) * CH, 1.2, 1.2); }
  }

  // Панели: scene рисует картинку, bubbles задают место пузырей с репликами (тексты берутся из T.comic)
  const PANELS = {
    intro: [
      { scene() {
          room();
          monitor(92, 92, 46, 34, '#0e2a3a'); codeLines(97, 98, 36, 4, '#4ADE80');
          monitor(186, 92, 46, 34, '#0e2a3a'); codeLines(191, 98, 36, 4, '#88E4FF');
          ctx.fillStyle = '#3a2a1e'; ctx.fillRect(70, 136, 180, 6);
          elfAt(66, 160, 2.1, 1, { nobox: true, hat: '#2563EB', hatEdge: '#88E4FF' });
          elfAt(256, 160, 2.1, -1, { nobox: true, hat: '#9333EA', hatEdge: '#D8B4FE' });
        },
        bubbles: [{ x: 6, y: 30, w: 120, tx: 66, ty: 96 }, { x: 196, y: 30, w: 118, tx: 256, ty: 96 }] },
      { scene() {
          room();
          monitor(24, 18, 236, 140, '#071a2a');
          T.ticket.forEach((l, i) => cText(l, 36, 32 + i * 18, '600 11px ui-monospace, Consolas, monospace', i === 2 ? '#FFE066' : '#88E4FF'));
          if (Math.floor(fxT * 2) % 2) { ctx.fillStyle = '#88E4FF'; ctx.fillRect(36, 108, 7, 11); }
          elfAt(290, 214, 2.8, -1, { nobox: true });
        },
        bubbles: [{ x: 150, y: 120, w: 130, tx: 268, ty: 150, think: true }] },
      { scene() {
          room();
          ctx.fillStyle = '#3a2a1e'; ctx.fillRect(0, 150, CW, 50);
          ctx.fillStyle = '#2a1d14'; ctx.fillRect(0, 150, CW, 4);
          const gl = ctx.createRadialGradient(140, 130, 4, 140, 130, 80);
          gl.addColorStop(0, 'rgba(255,224,102,0.75)'); gl.addColorStop(1, 'rgba(255,224,102,0)');
          ctx.fillStyle = gl; ctx.fillRect(40, 40, 200, 140);
          ctx.strokeStyle = INK; ctx.lineWidth = 2;
          ctx.fillStyle = '#E11D48'; ctx.fillRect(112, 112, 56, 40); ctx.strokeRect(112, 112, 56, 40);
          ctx.fillStyle = '#FFE066'; ctx.fillRect(136, 112, 8, 40); ctx.fillRect(112, 126, 56, 8);
          ctx.beginPath(); ctx.ellipse(130, 106, 10, 6, -0.4, 0, Math.PI * 2); ctx.ellipse(150, 106, 10, 6, 0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = '#CDB88A'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(160, 108); ctx.quadraticCurveTo(190, 90, 204, 80); ctx.stroke();
          ctx.save(); ctx.translate(200, 50); ctx.rotate(0.12);
          ctx.fillStyle = '#F6EFD9'; ctx.fillRect(0, 0, 108, 52); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.strokeRect(0, 0, 108, 52);
          ctx.font = '500 13px Caveat, "Comic Sans MS", cursive';
          wrap(T.tag, 96).forEach((l, i) => cText(l, 6, 6 + i * 13, '500 13px Caveat, "Comic Sans MS", cursive', '#7a1c2e'));
          ctx.restore();
        },
        bubbles: [] },
      { scene() {
          skyNight();
          ctx.fillStyle = '#FFF4C8'; ctx.beginPath(); ctx.arc(270, 36, 16, 0, Math.PI * 2); ctx.fill();
          roofs(178);
          ctx.fillStyle = '#FFD98A'; ctx.fillRect(0, 40, 92, 110);
          ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(0, 40, 92, 110);
          ctx.beginPath(); ctx.moveTo(46, 40); ctx.lineTo(46, 150); ctx.stroke();
          elfAt(30, 150, 1.8, 1, { nobox: true, hat: '#9333EA', hatEdge: '#D8B4FE', alpha: 0.9 });
          speedLines(190, 110);
          elfAt(190, 132, 2.6, 1, { air: true });
        },
        bubbles: [{ x: 160, y: 12, w: 140, tx: 196, ty: 70 }, { x: 4, y: 6, w: 84, tx: 34, ty: 96 }] },
    ],
    l1: [
      { scene() {
          skyNight();
          ctx.fillStyle = '#EAF4FF'; ctx.fillRect(0, 140, CW, 60);
          halftone('#9fb8e6', 0.5);
          ctx.fillStyle = '#EAF4FF'; ctx.fillRect(0, 150, CW, 50);
          ctx.fillStyle = '#9fb8e6';
          for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(110 + i * 36, 172 + (i % 2) * 12, 13, 6, 0, 0, Math.PI * 2); ctx.fill(); }
          ctx.fillStyle = '#E11D48'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.ellipse(160, 160, 10, 7, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillRect(166, 150, 6, 9);
          ctx.fillStyle = '#FFFFFF'; ctx.fillRect(150, 164, 20, 4);
          elfAt(70, 178, 2.6, 1);
        },
        bubbles: [{ x: 120, y: 18, w: 170, tx: 80, ty: 102 }] },
      { scene() {
          skyNight();
          roofs(190);
          const g = ctx.createRadialGradient(262, 110, 6, 262, 110, 70);
          g.addColorStop(0, 'rgba(136,228,255,0.95)'); g.addColorStop(1, 'rgba(136,228,255,0)');
          ctx.fillStyle = g; ctx.fillRect(180, 20, 140, 180);
          ctx.strokeStyle = '#88E4FF'; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(228, 190); ctx.lineTo(228, 80); ctx.arc(262, 80, 34, Math.PI, 0); ctx.lineTo(296, 190); ctx.stroke();
          for (let i = 0; i < 4; i++) bugAt(140 + i * 22, 182, 1.7, -1);
          elfAt(232, 120, 2.3, 1, { air: true });
        },
        bubbles: [{ x: 8, y: 20, w: 150, tx: 150, ty: 170 }] },
      { scene() {
          ctx.fillStyle = '#060d1c'; ctx.fillRect(0, 0, CW, CH);
          for (let i = 0; i < 5; i++) {
            const x = 10 + i * 64;
            ctx.fillStyle = '#0d1a30'; ctx.fillRect(x, 20, 50, 160);
            ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.strokeRect(x, 20, 50, 160);
            for (let r = 0; r < 12; r++) {
              ctx.fillStyle = 'rgba(136,228,255,0.1)'; ctx.fillRect(x + 4, 26 + r * 12, 42, 8);
              ctx.fillStyle = hash(i * 9 + r + Math.floor(fxT * 3)) > 0.5 ? '#4ADE80' : '#173d2a';
              ctx.fillRect(x + 38, 28 + r * 12, 3, 3);
            }
          }
          ctx.fillStyle = '#0b1526'; ctx.fillRect(0, 180, CW, 20);
          ctx.fillStyle = '#9fb8e6';
          for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(40 + i * 30, 190, 8, 3, 0, 0, Math.PI * 2); ctx.fill(); }
          elfAt(200, 186, 1.6, 1, { run: true });
        },
        bubbles: [] },
    ],
    l2: [
      { scene() {
          ctx.fillStyle = '#060d1c'; ctx.fillRect(0, 0, CW, CH);
          halftone('#1e3a5f', 0.6);
          ctx.fillStyle = '#0d1a30'; ctx.fillRect(14, 22, 86, 178);
          ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(14, 22, 86, 178);
          ctx.fillStyle = '#FFE066'; ctx.fillRect(22, 30, 70, 16);
          cText('SANTA.exe', 57, 33, '800 10px ui-monospace, Consolas, monospace', INK, 'center');
          for (let r = 0; r < 10; r++) { ctx.fillStyle = 'rgba(255,77,109,' + (hash(r + Math.floor(fxT * 2)) > 0.5 ? 0.9 : 0.2) + ')'; ctx.fillRect(84, 56 + r * 13, 4, 4); }
          monitor(124, 26, 180, 96, '#031208');
          ['> last login: S.Claus', '> 31.12.2009 23:59', '> from: ORBIT-01', '> logout: —'].forEach((l, i) => cText(l, 132, 36 + i * 19, '600 11px ui-monospace, Consolas, monospace', i === 3 ? '#FF8FA3' : '#4ADE80'));
          elfAt(292, 206, 2.4, -1);
        },
        bubbles: [{ x: 112, y: 142, w: 150, tx: 280, ty: 150 }] },
      { scene() {
          const g = ctx.createLinearGradient(0, 0, CW, 0);
          g.addColorStop(0, '#2a3350'); g.addColorStop(0.5, '#4a5578'); g.addColorStop(1, '#2a3350');
          ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH);
          ctx.fillStyle = '#56628a'; ctx.fillRect(170, 30, 130, 170);
          ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(170, 30, 130, 170);
          ctx.beginPath(); ctx.moveTo(235, 30); ctx.lineTo(235, 200); ctx.stroke();
          ctx.fillStyle = '#FFE066'; ctx.fillRect(176, 8, 118, 18); ctx.strokeRect(176, 8, 118, 18);
          cText('SANTA ONLY', 235, 11, '800 11px ui-monospace, Consolas, monospace', INK, 'center');
          ctx.fillStyle = '#101522'; ctx.fillRect(130, 80, 28, 44); ctx.strokeRect(130, 80, 28, 44);
          ctx.fillStyle = '#FF4D6D'; ctx.shadowColor = '#FF4D6D'; ctx.shadowBlur = 10 + Math.sin(fxT * 6) * 6;
          ctx.beginPath(); ctx.arc(144, 102, 8, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
          elfAt(90, 196, 3, 1);
        },
        bubbles: [{ x: 8, y: 10, w: 150, tx: 88, ty: 104 }] },
      { scene() {
          const g = ctx.createLinearGradient(0, 0, CW, 0);
          g.addColorStop(0, '#2a3350'); g.addColorStop(0.5, '#56628a'); g.addColorStop(1, '#2a3350');
          ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH);
          ctx.strokeStyle = INK; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(160, 50); ctx.lineTo(160, 200); ctx.stroke();
          ctx.fillStyle = '#101522'; ctx.fillRect(118, 10, 84, 30); ctx.strokeRect(118, 10, 84, 30);
          const n = Math.floor(fxT * 9) % 4;
          cText(['PROD ↑ 99', 'PROD ↑ 999', 'PROD ↑ 9999', 'PROD ↑ ∞'][n], 160, 18, '800 12px ui-monospace, Consolas, monospace', '#FF4D6D', 'center');
          elfAt(186, 196, 3.4, -1);
          ctx.fillStyle = '#88E4FF';
          ctx.beginPath(); ctx.moveTo(206, 86); ctx.quadraticCurveTo(212, 96, 206, 100); ctx.quadraticCurveTo(200, 96, 206, 86); ctx.fill();
        },
        bubbles: [{ x: 8, y: 50, w: 130, tx: 176, ty: 108 }] },
      { scene() {
          ctx.fillStyle = '#05040f'; ctx.fillRect(0, 0, CW, CH);
          for (let i = 0; i < 60; i++) { ctx.fillStyle = '#E2F0FF'; ctx.fillRect(hash(i) * CW, hash(i + 9) * CH, 1.2, 1.2); }
          earth(60, 250, 120);
          monolith(150, 34, 70, 120, { holo: true });
          ctx.strokeStyle = 'rgba(185,168,255,0.4)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(150, 154); ctx.lineTo(120, 196); ctx.moveTo(220, 154); ctx.lineTo(250, 196); ctx.stroke();
          elfAt(70, 196, 1.8, 1);
        },
        bubbles: [{ x: 210, y: 26, w: 106, tx: 214, ty: 70 }] },
    ],
    cp1: [
      { scene() {
          skyNight();
          roofs(196);
          ctx.strokeStyle = '#9AA8C7'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.moveTo(210, 170); ctx.lineTo(210, 60); ctx.moveTo(190, 80); ctx.lineTo(230, 80); ctx.moveTo(196, 100); ctx.lineTo(224, 100); ctx.stroke();
          ctx.save(); ctx.translate(210, 62); ctx.rotate(Math.sin(fxT * 2) * 0.15); santaHat(0, 0, 0.9); ctx.restore();
          elfAt(90, 186, 2.4, 1);
        },
        bubbles: [{ x: 8, y: 12, w: 150, tx: 96, ty: 112 }] },
      { scene() {
          skyNight();
          roofs(210);
          ctx.fillStyle = '#141824'; rrect(90, 60, 70, 120, 10); ctx.fill();
          ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
          ctx.fillStyle = '#0e2a3a'; ctx.fillRect(97, 72, 56, 96);
          ctx.fillStyle = '#88E4FF'; rrect(101, 80, 40, 12, 5); ctx.fill();
          ctx.fillStyle = '#4ADE80'; rrect(110, 98, 38, 12, 5); ctx.fill();
          santaHat(250, 120, 0.7);
          elfAt(232, 212, 3.4, -1, { nobox: true });
        },
        bubbles: [{ x: 8, y: 30, w: 82, tx: 104, ty: 86 }, { x: 170, y: 10, w: 140, tx: 232, ty: 104 }] },
    ],
    cp2: [
      { scene() {
          serverRoom();
          faceRack(110, 20, 100, 170);
          elfAt(262, 196, 2.2, -1);
        },
        bubbles: [{ x: 6, y: 10, w: 100, tx: 130, ty: 50 }] },
      { scene() {
          serverRoom();
          faceRack(40, 20, 100, 170);
          elfAt(250, 196, 2.6, -1);
        },
        bubbles: [{ x: 180, y: 12, w: 130, tx: 252, ty: 118 }, { x: 120, y: 120, w: 120, tx: 120, ty: 60 }] },
    ],
    cp3: [
      { scene() {
          spaceBg();
          earth(280, 250, 110);
          ctx.save(); ctx.translate(210, 70); ctx.rotate(fxT * 0.6);
          ctx.fillStyle = '#C08552'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#3b2412'; [[-5, -4], [4, -6], [6, 4], [-3, 6], [0, 0]].forEach((c) => { ctx.beginPath(); ctx.arc(c[0], c[1], 2, 0, Math.PI * 2); ctx.fill(); });
          ctx.restore();
          ctx.save(); ctx.translate(256, 118); ctx.rotate(0.4 + Math.sin(fxT) * 0.2);
          ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(-9, -16, 18, 30);
          ctx.strokeStyle = INK; ctx.strokeRect(-9, -16, 18, 30);
          ctx.restore();
          for (let i = 0; i < 4; i++) { ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(270 + i * 9, 100 - i * 6, 2.5 - i * 0.4, 0, Math.PI * 2); ctx.fill(); }
          elfAt(100, 150 + Math.sin(fxT * 2) * 4, 2.6, 1, { air: true });
        },
        bubbles: [{ x: 8, y: 10, w: 150, tx: 104, ty: 74 }] },
      { scene() {
          spaceBg();
          ctx.fillStyle = '#3a4466'; rrect(30, 70, 120, 110, 8); ctx.fill();
          ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
          ctx.beginPath(); ctx.moveTo(130, 70); ctx.lineTo(140, 30); ctx.stroke();
          ctx.fillStyle = '#FF4D6D'; ctx.beginPath(); ctx.arc(140, 30, 3, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#1b2236';
          for (let y = 90; y < 160; y += 8) for (let x = 46; x < 110; x += 8) { ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill(); }
          ctx.strokeStyle = '#88E4FF'; ctx.lineWidth = 1.2;
          for (let k = 0; k < 3; k++) {
            ctx.beginPath();
            for (let i = 0; i < 6; i++) ctx.lineTo(152 + i * 6 + k * 8, 110 + (i % 2 ? -5 : 5) + k * 12 + Math.sin(fxT * 20 + i) * 2);
            ctx.stroke();
          }
          elfAt(266, 200, 2.6, -1);
        },
        bubbles: [{ x: 8, y: 8, w: 150, tx: 80, ty: 70 }, { x: 176, y: 16, w: 136, tx: 266, ty: 120 }] },
    ],
    lost: [
      { scene() {
          skyNight();
          ctx.fillStyle = '#EAF4FF'; ctx.fillRect(0, 150, CW, 50);
          ctx.save(); ctx.translate(150, 168); ctx.rotate(-1.45); elfAt(0, 0, 2.4, 1, { nobox: true }); ctx.restore();
          ctx.fillStyle = '#E11D48'; ctx.fillRect(210, 150, 26, 20); ctx.fillStyle = '#FFE066'; ctx.fillRect(221, 150, 4, 20);
          for (let i = 0; i < 30; i++) { ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect((hash(i + 3) * CW + fxT * 10) % CW, (hash(i) * CH + fxT * 30) % CH, 2, 2); }
        },
        bubbles: [{ x: 90, y: 14, w: 150, tx: 170, ty: -4 }] },
      { scene() {
          skyNight('#0a0f22', '#1a2448');
          const gl = ctx.createRadialGradient(120, 140, 4, 120, 140, 70);
          gl.addColorStop(0, 'rgba(255,224,102,0.7)'); gl.addColorStop(1, 'rgba(255,224,102,0)');
          ctx.fillStyle = gl; ctx.fillRect(40, 60, 160, 140);
          ctx.strokeStyle = INK; ctx.lineWidth = 2;
          ctx.fillStyle = '#E11D48'; ctx.fillRect(95, 120, 50, 40); ctx.strokeRect(95, 120, 50, 40);
          ctx.fillStyle = '#FFE066'; ctx.fillRect(116, 120, 8, 40); ctx.fillRect(95, 136, 50, 8);
          ctx.strokeStyle = '#EAF2FF'; ctx.lineWidth = 6; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(320, 120); ctx.lineTo(160, 140); ctx.stroke();
          cText('Ctrl+Z', 120, 90, '800 16px ui-monospace, Consolas, monospace', '#FFE066', 'center');
        },
        bubbles: [{ x: 170, y: 20, w: 140, tx: 300, ty: 110 }] },
    ],
    late: [
      { scene() {
          ctx.fillStyle = '#0b1030'; ctx.fillRect(0, 0, CW, CH);
          halftone('#3a4a8a', 0.4);
          ctx.fillStyle = '#F6EFD9'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(160, 104, 80, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(160 + Math.cos(a) * 68, 104 + Math.sin(a) * 68); ctx.lineTo(160 + Math.cos(a) * 76, 104 + Math.sin(a) * 76); ctx.stroke(); }
          ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(160, 104); ctx.lineTo(160, 50); ctx.stroke();
          ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(160, 104); ctx.lineTo(160, 38); ctx.stroke();
          ctx.fillStyle = '#E11D48'; ctx.beginPath(); ctx.arc(160, 104, 6, 0, Math.PI * 2); ctx.fill();
          cText('BONG!', 270, 30, '800 20px Onest, sans-serif', '#FFE066', 'center');
        },
        bubbles: [] },
      { scene() {
          spaceBg();
          monolith(110, 14, 110, 186, {});
          cText('HA-HA', 165, 74, '800 14px ui-monospace, Consolas, monospace', '#FF8FA3', 'center');
        },
        bubbles: [{ x: 8, y: 10, w: 110, tx: 120, ty: 50 }, { x: 200, y: 140, w: 116, tx: 190, ty: 150 }] },
    ],
    boss: [
      { scene() {
          ctx.fillStyle = '#120d26'; ctx.fillRect(0, 0, CW, CH);
          halftone('#5d4f9e', 0.5);
          monolith(70, 14, 200, 200, {});
        },
        bubbles: [{ x: 6, y: 120, w: 150, tx: 120, ty: 100 }] },
      { scene() {
          ctx.fillStyle = '#120d26'; ctx.fillRect(0, 0, CW, CH);
          speedLines(80, 120);
          monolith(196, 30, 140, 180, {});
          elfAt(80, 192, 3, 1);
        },
        bubbles: [{ x: 8, y: 14, w: 140, tx: 84, ty: 104 }] },
    ],
    end: [
      { scene() {
          ctx.fillStyle = '#120d26'; ctx.fillRect(0, 0, CW, CH);
          const gl = ctx.createRadialGradient(160, 120, 8, 160, 120, 110);
          gl.addColorStop(0, 'rgba(255,224,102,0.6)'); gl.addColorStop(1, 'rgba(255,224,102,0)');
          ctx.fillStyle = gl; ctx.fillRect(0, 0, CW, CH);
          ctx.save(); ctx.translate(60, 200); ctx.rotate(-0.22); monolith(-60, -190, 70, 190, {}); ctx.restore();
          ctx.save(); ctx.translate(260, 200); ctx.rotate(0.22); monolith(-10, -190, 70, 190, {}); ctx.restore();
          monitor(170, 120, 46, 34, '#031208');
          cText(':q!', 176, 128, '700 10px ui-monospace, Consolas, monospace', '#4ADE80');
          santa(140, 196, 0.85, 'sit');
        },
        bubbles: [{ x: 8, y: 8, w: 170, tx: 140, ty: 92 }] },
      { scene() {
          ctx.fillStyle = '#120d26'; ctx.fillRect(0, 0, CW, CH);
          halftone('#5d4f9e', 0.45);
          ctx.save(); ctx.translate(30, 200); ctx.rotate(-0.3); monolith(-40, -150, 50, 150, {}); ctx.restore();
          ctx.fillStyle = '#2a2540'; ctx.fillRect(0, 190, CW, 10);
          santa(120, 194, 0.95, 'wave');
          elfAt(236, 194, 2.5, -1);
        },
        bubbles: [{ x: 8, y: 8, w: 110, tx: 116, ty: 70 }, { x: 196, y: 18, w: 118, tx: 238, ty: 120 }] },
      { scene() {
          ctx.fillStyle = '#05040f'; ctx.fillRect(0, 0, CW, CH);
          for (let i = 0; i < 70; i++) { ctx.fillStyle = '#E2F0FF'; ctx.fillRect(hash(i) * CW, hash(i + 9) * CH, 1.2, 1.2); }
          earth(250, 260, 130);
          speedLines(180, 100);
          rocketAt(180, 104 - Math.sin(fxT * 3) * 3, 1.4, 0.45, true);
        },
        bubbles: [{ x: 8, y: 12, w: 150, tx: 170, ty: 74 }] },
      { scene() {
          skyNight('#050a1c', '#1b2a5a');
          const cols = ['#FFE066', '#FF4D6D', '#88E4FF', '#4ADE80'];
          for (let i = 0; i < 4; i++) burstDots(140 + i * 50, 40 + (i % 2) * 24, 26, cols[i], fxT + i * 0.4);
          ctx.save();
          ctx.shadowColor = '#FFE066'; ctx.shadowBlur = 14;
          cText('2027', 220, 58, '800 40px ui-monospace, Consolas, monospace', '#FFF4B8', 'center');
          ctx.restore();
          ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(120, 120); ctx.quadraticCurveTo(200, 70, 300, 20); ctx.stroke();
          roofs(200);
          elfAt(50, 186, 1.9, 1, { nobox: true, hat: '#2563EB', hatEdge: '#88E4FF' });
          elfAt(84, 186, 1.9, 1, { nobox: true, hat: '#9333EA', hatEdge: '#D8B4FE' });
          elfAt(118, 186, 1.9, 1, { nobox: true, hat: '#D97706', hatEdge: '#FCD34D' });
        },
        bubbles: [{ x: 130, y: 128, w: 110, tx: 92, ty: 140 }] },
      { scene() {
          room();
          const l = ctx.createLinearGradient(0, 0, 0, CH);
          l.addColorStop(0, 'rgba(255,214,150,0.25)'); l.addColorStop(1, 'rgba(255,214,150,0)');
          ctx.fillStyle = l; ctx.fillRect(0, 0, CW, CH);
          monitor(24, 18, 190, 104, '#071a2a');
          T.thanks.forEach((t, i) => cText(t, 36, 32 + i * 22, i ? '500 16px Caveat, "Comic Sans MS", cursive' : '600 10px ui-monospace, Consolas, monospace', i ? '#FFE066' : '#88E4FF'));
          santaHat(190, 40, 0.6);
          elfAt(236, 196, 1.9, -1, { nobox: true, hat: '#2563EB', hatEdge: '#88E4FF' });
          elfAt(266, 196, 1.9, -1, { nobox: true, hat: '#9333EA', hatEdge: '#D8B4FE' });
          elfAt(296, 196, 1.9, -1, { nobox: true, hat: '#D97706', hatEdge: '#FCD34D' });
          ctx.fillStyle = '#FFFFFF';
          cText('!', 262, 120, '800 18px Onest, sans-serif', '#FFFFFF', 'center');
          cText('!?', 296, 116, '800 16px Onest, sans-serif', '#FFFFFF', 'center');
        },
        bubbles: [{ x: 8, y: 146, w: 190, tx: 236, ty: 150 }] },
    ],
  };

  /* ---------- Страницы комикса из картинок (Nano Banana) ---------- */
  // Картинки лежат в assets/comics/<img>.webp. Координаты панелей и пузырей заданы долями страницы/панели.
  // Пока картинки не загружены, показываются комиксы, нарисованные кодом (PANELS выше).
  const MANGA = {
    intro: [
      { img: 'p1', panels: [
        { r: [0.02, 0.03, 0.96, 0.48], ti: 0, fx: ['snow'] },
        { r: [0.02, 0.47, 0.39, 0.50], ti: 0, nocap: true, b: [
          { x: 0.03, y: 0.08, w: 120, tx: 0.2, ty: 0.42 },
          { x: 0.5, y: 0.4, w: 110, tx: 0.66, ty: 0.36 }] },
        { r: [0.37, 0.44, 0.31, 0.53], ti: 9, fx: ['glow'] },
        { r: [0.62, 0.37, 0.36, 0.60], ti: 1, fx: ['shake'], b: [{ x: 0.04, y: 0.04, w: 110, tx: 0.45, ty: 0.48, think: true }] },
      ] },
      { img: 'p2', panels: [
        { r: [0.02, 0.03, 0.41, 0.43], ti: 2, fx: ['glow'] },
        { r: [0.02, 0.46, 0.44, 0.51], ti: 9, fx: ['rewind', 'flash'] },
        { r: [0.41, 0.03, 0.57, 0.94], ti: 3, fx: ['snow', 'shake'], b: [
          { x: 0.5, y: 0.03, w: 120, tx: 0.72, ty: 0.24 },
          { x: 0.03, y: 0.05, w: 100, tx: 0.22, ty: 0.48 }] },
      ] },
    ],
    cp1: [
      { img: 'p3', panels: [
        { r: [0.025, 0.055, 0.35, 0.89], ti: 9, fx: ['snow'] },
        { r: [0.29, 0.055, 0.37, 0.89], ti: 0, fx: ['snow', 'glow'], b: [{ x: 0.05, y: 0.42, w: 120, tx: 0.55, ty: 0.2, think: true }] },
        { r: [0.58, 0.055, 0.395, 0.89], ti: 1, fx: ['snow'], b: [
          { x: 0.05, y: 0.12, w: 110, tx: 0.2, ty: 0.38 },
          { x: 0.5, y: 0.5, w: 110, tx: 0.55, ty: 0.3 }] },
      ] },
    ],
    l1: [
      { img: 'p4', panels: [
        { r: [0.025, 0.055, 0.255, 0.52], ti: 9, fx: ['snow'] },
        { r: [0.285, 0.055, 0.27, 0.49], ti: 0, b: [{ x: 0.04, y: 0.62, w: 120, tx: 0.45, ty: 0.35 }] },
        { r: [0.025, 0.53, 0.49, 0.41], ti: 1, fx: ['shake'], b: [{ x: 0.05, y: 0.04, w: 130, tx: 0.45, ty: 0.55 }] },
        { r: [0.48, 0.055, 0.495, 0.89], ti: 2, fx: ['flash', 'glow'] },
      ] },
    ],
    cp2: [
      { img: 'p5', panels: [
        { r: [0.02, 0.03, 0.45, 0.94], ti: 0, b: [{ x: 0.3, y: 0.05, w: 140, tx: 0.6, ty: 0.42 }] },
        { r: [0.46, 0.03, 0.52, 0.94], ti: 1, fx: ['glow'], b: [
          { x: 0.04, y: 0.04, w: 100, tx: 0.24, ty: 0.3 },
          { x: 0.5, y: 0.04, w: 130, tx: 0.72, ty: 0.3 }] },
      ] },
    ],
    l2: [
      { img: 'p6', panels: [
        { r: [0.02, 0.03, 0.32, 0.5], ti: 0, b: [{ x: 0.03, y: 0.04, w: 120, tx: 0.3, ty: 0.42, think: true }] },
        { r: [0.32, 0.03, 0.33, 0.5], ti: 1, fx: ['glow'], b: [{ x: 0.06, y: 0.6, w: 110, tx: 0.3, ty: 0.45 }] },
        { r: [0.02, 0.5, 0.4, 0.47], ti: 2, fx: ['shake'], b: [{ x: 0.5, y: 0.08, w: 110, tx: 0.45, ty: 0.36 }] },
        { r: [0.42, 0.03, 0.56, 0.94], ti: 3, fx: ['flash', 'shake'], b: [{ x: 0.36, y: 0.1, w: 150, tx: 0.62, ty: 0.04 }] },
      ] },
    ],
    cp3: [
      { img: 'p7', panels: [
        { r: [0.01, 0.03, 0.47, 0.94], ti: 0, b: [{ x: 0.05, y: 0.05, w: 120, tx: 0.4, ty: 0.25, think: true }] },
        { r: [0.43, 0.03, 0.55, 0.94], ti: 1, fx: ['shake', 'glow'], b: [
          { x: 0.04, y: 0.04, w: 130, tx: 0.3, ty: 0.3 },
          { x: 0.42, y: 0.66, w: 120, tx: 0.62, ty: 0.55 }] },
      ] },
    ],
    boss: [
      { img: 'p8', panels: [
        { r: [0.01, 0.01, 0.98, 0.98], ti: 0, fx: ['shake'], b: [{ x: 0.42, y: 0.05, w: 160, tx: 0.36, ty: 0.3 }] },
        { r: [0.02, 0.66, 0.38, 0.32], ti: 1, fx: ['glow'], b: [{ x: 0.5, y: 0.08, w: 120, tx: 0.45, ty: 0.55 }] },
      ] },
    ],
    end: [
      { img: 'p9', panels: [
        { r: [0.01, 0.01, 0.59, 0.5], ti: 9, fx: ['flash', 'shake'] },
        { r: [0.01, 0.42, 0.48, 0.57], ti: 0, b: [{ x: 0.5, y: 0.1, w: 140, tx: 0.33, ty: 0.32 }] },
        { r: [0.52, 0.01, 0.47, 0.6], ti: 1, b: [
          { x: 0.04, y: 0.05, w: 110, tx: 0.3, ty: 0.25 },
          { x: 0.58, y: 0.3, w: 110, tx: 0.82, ty: 0.6 }] },
        { r: [0.42, 0.52, 0.57, 0.47], ti: 2, fx: ['glow'], b: [{ x: 0.42, y: 0.04, w: 150, tx: 0.3, ty: 0.3 }] },
      ] },
      { img: 'p10', panels: [
        { r: [0.01, 0.01, 0.58, 0.73], ti: 9, fx: ['shake', 'glow'] },
        { r: [0.53, 0.01, 0.46, 0.53], ti: 3, fx: ['fireworks'] },
        { r: [0.01, 0.62, 0.6, 0.37], ti: 3, nocap: true, fx: ['fireworks'], b: [{ x: 0.3, y: 0.16, w: 100, tx: 0.62, ty: 0.62 }] },
        { r: [0.55, 0.52, 0.44, 0.47], ti: 4, b: [{ x: 0.04, y: 0.2, w: 150, tx: 0.2, ty: 0.4 }] },
      ] },
    ],
    lost: [
      { img: 'p11', snow: true, panels: [
        { r: [0.03, 0.03, 0.47, 0.94], ti: 0, fx: ['shake'], b: [{ x: 0.06, y: 0.05, w: 120, tx: 0.68, ty: 0.25 }] },
        { r: [0.43, 0.03, 0.54, 0.94], ti: 1, fx: ['rewind'], b: [{ x: 0.08, y: 0.06, w: 120, tx: 0.3, ty: 0.48 }] },
      ] },
    ],
    late: [
      { img: 'p11', snow: true, panels: [
        { r: [0.03, 0.03, 0.47, 0.94], ti: 0, fx: ['shake', 'flash'] },
        { r: [0.43, 0.03, 0.54, 0.94], ti: 1, b: [
          { x: 0.06, y: 0.1, w: 120, tx: 0.28, ty: 0.42 },
          { x: 0.52, y: 0.72, w: 120, tx: 0.42, ty: 0.55, think: true }] },
      ] },
    ],
  };
  const mangaImg = {};

  function preloadManga() {
    Object.values(MANGA).forEach((pages) => pages.forEach((pg) => {
      if (mangaImg[pg.img]) return;
      const img = new Image();
      img.decoding = 'async';
      img.src = (window.TTX_BASE || '') + 'assets/comics/' + pg.img + '.webp';
      mangaImg[pg.img] = img;
    }));
  }

  const imgReady = (name) => mangaImg[name] && mangaImg[name].complete && mangaImg[name].naturalWidth > 0;

  function mangaSteps(pages) {
    const steps = [];
    pages.forEach((pg, pi) => {
      pg.panels.forEach((_, ki) => steps.push({ page: pi, panel: ki }));
      steps.push({ page: pi, panel: -1 });
    });
    return steps;
  }

  function stepRect(st) {
    const pg = comic.pages[st.page];
    const img = mangaImg[pg.img];
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    if (st.panel < 0) return { x: 0, y: 0, w: iw, h: ih, iw, ih };
    const r = pg.panels[st.panel].r;
    return { x: r[0] * iw, y: r[1] * ih, w: r[2] * iw, h: r[3] * ih, iw, ih };
  }

  function mangaTarget() {
    const st = comic.steps[comic.si];
    const r = stepRect(st);
    const availW = viewW * 0.92;
    const availH = viewH - 70;
    let z = Math.min(availW / r.w, availH / r.h);
    z *= 1 + 0.035 * Math.min(1, comic.t / 7);
    return { x: r.x + r.w / 2 + Math.sin(comic.t * 0.35) * r.w * 0.008, y: r.y + r.h / 2, z };
  }

  function stepManga(dt) {
    const tg = mangaTarget();
    if (!comic.cam) comic.cam = { ...tg };
    const k = 1 - Math.exp(-dt * 3.2);
    comic.cam.x += (tg.x - comic.cam.x) * k;
    comic.cam.y += (tg.y - comic.cam.y) * k;
    comic.cam.z += (tg.z - comic.cam.z) * k;
    const st = comic.steps[comic.si];
    const pn = st.panel >= 0 ? comic.pages[st.page].panels[st.panel] : null;
    const fx = (pn && pn.fx) || [];
    if (fx.includes('fireworks') && Math.random() < dt * 3) {
      const cols = [['#FFE066', '#FFF4B8'], ['#FF4D6D', '#FFB3C1'], ['#88E4FF', '#E2F8FF'], ['#4ADE80', '#C8FFD9']][Math.floor(Math.random() * 4)];
      burst(viewW * (0.15 + Math.random() * 0.7), viewH * (0.1 + Math.random() * 0.4), 36, cols, 220, 1.3, 90);
      SFX.pop();
    }
  }

  function drawManga() {
    const st = comic.steps[comic.si];
    const pg = comic.pages[st.page];
    const img = mangaImg[pg.img];
    const cam = comic.cam || mangaTarget();
    const pn = st.panel >= 0 ? pg.panels[st.panel] : null;
    const fx = (pn && pn.fx) || [];
    ctx.fillStyle = '#05060f';
    ctx.fillRect(0, 0, viewW, viewH);
    let sx = 0;
    let sy = 0;
    if (fx.includes('shake') && comic.t < 0.6) { const a = (0.6 - comic.t) * 14; sx = (Math.random() - 0.5) * a; sy = (Math.random() - 0.5) * a; }
    const ox = viewW / 2 + sx;
    const oy = (viewH - 30) / 2 + sy;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(cam.z, cam.z);
    ctx.translate(-cam.x, -cam.y);
    ctx.drawImage(img, 0, 0);
    if (pn) {
      const r = stepRect(st);
      ctx.fillStyle = 'rgba(3,5,16,0.7)';
      ctx.beginPath();
      ctx.rect(-r.iw, -r.ih, r.iw * 3, r.ih * 3);
      ctx.rect(r.x, r.y, r.w, r.h);
      ctx.fill('evenodd');
      if (fx.includes('glow')) {
        ctx.strokeStyle = `rgba(255,224,102,${0.35 + 0.25 * Math.sin(fxT * 4)})`;
        ctx.lineWidth = 6 / cam.z;
        ctx.strokeRect(r.x, r.y, r.w, r.h);
      }
    }
    ctx.restore();

    if (fx.includes('flash') && comic.t < 0.35) {
      ctx.fillStyle = `rgba(255,255,255,${0.8 * (1 - comic.t / 0.35)})`;
      ctx.fillRect(0, 0, viewW, viewH);
    }
    if (fx.includes('snow') || pg.snow) {
      ctx.fillStyle = 'rgba(234,244,255,0.85)';
      for (let i = 0; i < 90; i++) {
        const x = ((hash(i + 200) * viewW + Math.sin(fxT * 0.8 + i) * 20) % viewW + viewW) % viewW;
        const y = (hash(i + 100) * viewH + fxT * (25 + hash(i + 300) * 45)) % viewH;
        const s = 1 + hash(i + 7) * 2.2;
        ctx.globalAlpha = 0.3 + hash(i + 11) * 0.6;
        ctx.fillRect(x, y, s, s);
      }
      ctx.globalAlpha = 1;
    }
    if (fx.includes('rewind')) {
      ctx.fillStyle = 'rgba(136,228,255,0.08)';
      for (let y = (fxT * 200) % 6; y < viewH; y += 6) ctx.fillRect(0, y, viewW, 2);
    }
    drawParticles();

    const textPanels = pn ? [[pn, st.panel]] : (comic.all ? pg.panels.map((p2, i) => [p2, i]) : []);
    textPanels.forEach(([pn, pi]) => {
      const r = stepRect({ page: st.page, panel: pi });
      const toScr = (fx2, fy2) => [ox + (r.x + fx2 * r.w - cam.x) * cam.z, oy + (r.y + fy2 * r.h - cam.y) * cam.z];
      const u = clamp(Math.min(viewW, viewH * 1.6) / 520, 1, 2.1);
      const tx = comic.text[pn.ti] || { b: [] };
      if (tx.cap && !pn.nocap) {
        const p0 = toScr(0, 0);
        ctx.save(); ctx.translate(p0[0] + 4, p0[1] + 4); ctx.scale(u, u);
        captionAt(tx.cap, 0, 0);
        ctx.restore();
      }
      (pn.b || []).forEach((b, j) => {
        const k = clamp((comic.t - 0.45 - j * 0.6) / 0.22, 0, 1);
        if (k <= 0) return;
        const pos = toScr(b.x, b.y);
        const tip = toScr(b.tx, b.ty);
        ctx.save();
        ctx.translate(pos[0], pos[1]);
        const pop = 0.8 + 0.2 * (1 - Math.pow(1 - k, 3));
        ctx.scale(u * pop, u * pop);
        bubble({ x: 0, y: 0, w: b.w || 150, tx: (tip[0] - pos[0]) / (u * pop), ty: (tip[1] - pos[1]) / (u * pop), think: b.think }, tx.b[b.t === undefined ? j : b.t], k);
        ctx.restore();
      });
    });
    if (comic.all) return;

    const total = comic.steps.length;
    for (let i = 0; i < total; i++) {
      ctx.fillStyle = i <= comic.si ? '#FFE066' : 'rgba(255,255,255,0.2)';
      ctx.fillRect(viewW / 2 - total * 7 + i * 14, viewH - 14, 10, 3);
    }
    ctx.globalAlpha = 0.45 + 0.3 * Math.sin(fxT * 3);
    ctx.font = '600 12px ui-monospace, Consolas, monospace';
    ctx.fillStyle = '#CDEBFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(T.next, viewW / 2, viewH - 28);
    ctx.globalAlpha = 1;
  }

  function captionAt(text, x, y) {
    ctx.font = '700 11px Onest, system-ui, sans-serif';
    const lines = wrap(text, 220);
    const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 14;
    const h = lines.length * 13.5 + 8;
    ctx.fillStyle = '#FFE066';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(x, y, w, h);
    lines.forEach((l, i) => cText(l, x + 7, y + 5 + i * 13.5, '700 11px Onest, system-ui, sans-serif', INK));
  }

  function playComic(id, done) {
    const pages = MANGA[id];
    if (pages && pages.every((pg) => imgReady(pg.img))) {
      comic = { id, kind: 'page', pages, steps: mangaSteps(pages), si: 0, text: T.comic[id], t: 0, done, panels: [] };
      particles = [];
    } else {
      comic = { id, panels: PANELS[id], text: T.comic[id], shown: 0, t: 0, done };
    }
    mode = 'comic';
    overlay.classList.add('is-comic');
    SFX.commit();
  }

  function comicNext() {
    if (!comic) return;
    if (comic.kind === 'page') {
      const st = comic.steps[comic.si];
      const nb = st.panel >= 0 ? (comic.pages[st.page].panels[st.panel].b || []).length : 0;
      const full = 0.45 + nb * 0.6;
      if (comic.t < full) { comic.t = full; return; }
      if (comic.si < comic.steps.length - 1) { comic.si++; comic.t = 0; SFX.jump(); return; }
      comicEnd();
      return;
    }
    if (comic.t < 0.35) { comic.t = 0.35; return; }
    if (comic.shown < comic.panels.length - 1) { comic.shown++; comic.t = 0; SFX.jump(); return; }
    comicEnd();
  }

  function comicEnd() {
    if (!comic) return;
    const done = comic.done;
    comic = null;
    overlay.classList.remove('is-comic');
    done();
  }

  function comicPages(n) {
    if (n <= 4) return [n];
    return [Math.ceil(n / 2), Math.floor(n / 2)];
  }

  function comicPage() {
    const sizes = comicPages(comic.panels.length);
    let start = 0;
    for (const sz of sizes) {
      if (comic.shown < start + sz) return { start, size: sz };
      start += sz;
    }
    return { start: 0, size: comic.panels.length };
  }

  function comicLayout(n) {
    const top = 18;
    const bottom = 40;
    const side = 18;
    const gap = 14;
    const aw = viewW - side * 2;
    const ah = viewH - top - bottom;
    let cols;
    if (viewW < viewH * 0.9) cols = 1;
    else cols = n >= 3 ? 2 : n;
    const rows = Math.ceil(n / cols);
    let pw = (aw - gap * (cols - 1)) / cols;
    let ph = (ah - gap * (rows - 1)) / rows;
    // держим пропорции 320×200
    if (pw / ph > CW / CH) pw = ph * (CW / CH); else ph = pw / (CW / CH);
    const tw = pw * cols + gap * (cols - 1);
    const th = ph * rows + gap * (rows - 1);
    const x0 = (viewW - tw) / 2;
    const y0 = top + (ah - th) / 2;
    return Array.from({ length: n }, (_, i) => {
      const row = Math.floor(i / cols);
      const inRow = Math.min(cols, n - row * cols);
      const rx = x0 + ((cols - inRow) * (pw + gap)) / 2;
      return { x: rx + (i % cols) * (pw + gap), y: y0 + row * (ph + gap), w: pw, h: ph };
    });
  }

  function drawComic() {
    const bg = ctx.createLinearGradient(0, 0, 0, viewH);
    bg.addColorStop(0, '#0b1030'); bg.addColorStop(1, '#1a1440');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for (let y = 6; y < viewH; y += 12) for (let x = (y % 24 ? 6 : 12); x < viewW; x += 12) ctx.fillRect(x, y, 2, 2);
    const pg = comicPage();
    const rects = comicLayout(pg.size);
    for (let i = pg.start; i <= comic.shown; i++) {
      const r = rects[i - pg.start];
      const k = i < comic.shown ? 1 : Math.min(1, comic.t / 0.35);
      const e = 1 - Math.pow(1 - k, 3);
      const s = r.w / CW;
      ctx.save();
      ctx.globalAlpha = e;
      ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
      ctx.rotate((hash(i + comic.panels.length * 7) - 0.5) * 0.03);
      ctx.scale(0.9 + 0.1 * e, 0.9 + 0.1 * e);
      ctx.translate(-r.w / 2, -r.h / 2);
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(6, 7, r.w, r.h);
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, r.w, r.h); ctx.clip();
      ctx.scale(s, s);
      const pn = comic.panels[i];
      const tx = comic.text[i] || { b: [] };
      pn.scene();
      ctx.globalAlpha = e;
      pn.bubbles.forEach((b, j) => {
        const bk = i < comic.shown ? 1 : clamp((comic.t - 0.2 - j * 0.35) / 0.25, 0, 1);
        bubble(b, tx.b[j], bk * e);
      });
      caption(tx.cap, false);
      caption(tx.foot, true);
      ctx.restore();
      ctx.strokeStyle = '#F4F1EA';
      ctx.lineWidth = 3;
      ctx.strokeRect(0, 0, r.w, r.h);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(1.5, 1.5, r.w - 3, r.h - 3);
      ctx.restore();
    }
    ctx.globalAlpha = 0.5 + 0.3 * Math.sin(fxT * 3);
    ctx.font = '600 12px ui-monospace, Consolas, monospace';
    ctx.fillStyle = '#CDEBFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(T.next, viewW / 2, viewH - 20);
    ctx.globalAlpha = 1;
  }

  /* ---------- Реплики эльфа в игре ---------- */
  let speech = null;
  let said = new Set();
  function say(key, text, dur = 2.6) {
    if (key && said.has(key)) return;
    if (key) said.add(key);
    speech = { text, t: 0, dur };
  }
  function drawSpeech() {
    if (!speech || !S) return;
    const p = S.p;
    const k = Math.min(1, speech.t / 0.15, (speech.dur - speech.t) / 0.25);
    if (k <= 0) return;
    ctx.save();
    ctx.font = BUBBLE_FONT;
    const lines = wrap(speech.text, 150);
    const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 16;
    const h = lines.length * 12.5 + 10;
    const cx = p.x + p.w / 2;
    const bx = clamp(cx - w / 2, camX + 6, camX + viewW - w - 6);
    const by = Math.max(camY + 70, p.y - h - 26);
    bubble({ x: bx, y: by, w: w + 1, tx: cx, ty: p.y - 8 }, speech.text, Math.max(0, k));
    ctx.restore();
  }

  /* ---------- HUD ---------- */
  const hudCache = {};
  function setText(el, key, val) { if (hudCache[key] !== val) { hudCache[key] = val; el.textContent = val; } }
  function updateHud() {
    if (!S) return;
    const m = Math.min(60, Math.floor(clock / SEC_PER_MIN));
    setText(ui.clock, 'clock', m >= 60 ? '00:00' : `23:${String(m).padStart(2, '0')}`);
    const late = clock >= DEADLINE - 5 * SEC_PER_MIN;
    if (hudCache.late !== late) { hudCache.late = late; ui.clock.classList.toggle('is-late', late); }
    setText(ui.level, 'level', `${levelIdx + 1}/3`);
    setText(ui.feats, 'feats', `${S.lvFeats}/${L.totalFeats}`);
    setText(ui.score, 'score', fmt(S.score));
    if (hudCache.lives !== lives) {
      hudCache.lives = lives;
      Array.from(ui.lives.children).forEach((el, i) => el.classList.toggle('is-lost', i >= lives));
    }
    const pct = Math.round((meter / METER_MAX) * 100);
    if (hudCache.meter !== pct) {
      hudCache.meter = pct;
      ui.meterBar.style.width = pct + '%';
      ui.meter.classList.toggle('is-ready', pct >= 100);
      ui.meter.classList.toggle('is-low', pct < 20);
    }
  }

  let toastTimer = 0;
  function toast(text, ms = 1500) {
    ui.toast.textContent = text;
    ui.toast.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => ui.toast.classList.remove('is-show'), ms);
  }

  /* ---------- Цикл ---------- */
  function frame(now) {
    if (!isOpen) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!paused && mode !== 'over' && mode !== 'intro') {
      acc += dt;
      let n = 0;
      while (acc >= DT && n < 6) { tick(DT); acc -= DT; n++; }
      if (n === 6) acc = 0;
    } else if (mode === 'intro' || mode === 'over') {
      fxT += dt;
      stepParticles(dt);
    }
    updateCamera(dt);
    render();
    updateHud();
  }

  /* ---------- Рейтинг ---------- */
  function readLocal() { try { const r = JSON.parse(localStorage.getItem(BOARD_KEY) || '[]'); return Array.isArray(r) ? r : []; } catch (e) { return []; } }
  function writeLocal(list) { try { localStorage.setItem(BOARD_KEY, JSON.stringify(list.slice(0, 15))); } catch (e) { /* private mode */ } }

  async function fetchBoard() {
    try {
      const r = await fetch(API + '?game=elf', { method: 'GET' });
      const d = await r.json();
      if (d && d.ok && Array.isArray(d.scores)) return d.scores;
    } catch (e) { /* offline */ }
    return readLocal();
  }

  async function submitScore(nickname) {
    const body = { nickname, score: result.score, kills: result.bugs, wave: result.level, game: 'elf' };
    try {
      const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const d = await r.json();
      if (d && d.ok && Array.isArray(d.scores)) return { ok: true, id: d.id, rank: d.rank, scores: d.scores, remote: true };
    } catch (e) { /* offline */ }
    const list = readLocal();
    const id = Date.now();
    list.push({ id, nickname, score: body.score, kills: body.kills, wave: body.wave });
    list.sort((a, b) => b.score - a.score || b.kills - a.kills);
    writeLocal(list);
    return { ok: true, id, rank: list.findIndex((x) => x.id === id) + 1, scores: list.slice(0, 15), remote: false };
  }

  function renderBoard(el, list, meId) {
    if (!list || !list.length) { el.innerHTML = `<div class="mx-board__empty">${T.boardEmpty}</div>`; return; }
    const h = T.bHead;
    const rows = list.slice(0, 10).map((r, i) => {
      const cls = meId && r.id === meId ? ' class="is-me"' : '';
      return `<tr${cls}><td>#${i + 1}</td><td>${esc(r.nickname || T.defaultNick)}</td><td>${fmt(r.score || 0)}</td><td>${r.kills || 0}</td><td>${r.wave || 1}</td></tr>`;
    }).join('');
    el.innerHTML = `<table><thead><tr>${h.map((x) => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;
  }

  ui.saveForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!result || savedOnce) return;
    const nick = ui.nick.value.replace(/[\r\n\t<>]/g, '').trim().slice(0, 20) || T.defaultNick;
    try { localStorage.setItem('ttx_er_nick', nick); } catch (err) { /* private mode */ }
    ui.saveBtn.disabled = true;
    ui.saveStatus.textContent = T.saving;
    const res = await submitScore(nick);
    if (res && res.ok) {
      savedOnce = true;
      ui.saveStatus.textContent = res.remote ? T.saved + res.rank : T.saveLocal;
      ui.saveForm.hidden = true;
      renderBoard(ui.overBoard, res.scores, res.id);
    } else {
      ui.saveBtn.disabled = false;
      ui.saveStatus.textContent = T.saveErr;
    }
  });

  /* ---------- Открыть / закрыть ---------- */
  function openGame() {
    if (isOpen) return;
    isOpen = true;
    overlay.hidden = false;
    overlay.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-matrix-active');
    requestAnimationFrame(() => overlay.classList.add('is-open'));
    resize();
    if (document.fonts && document.fonts.load) document.fonts.load('500 16px Caveat').catch(() => {});
    preloadManga();
    comic = null;
    overlay.classList.remove('is-comic');
    loadLevel(0, { score: 0, feats: 0, bugs: 0 });
    clock = 0;
    lives = LIVES;
    mode = 'intro';
    paused = false;
    ui.intro.hidden = false;
    ui.over.hidden = true;
    ui.pause.hidden = true;
    ui.introBoard.hidden = true;
    ui.muteBtn.textContent = muted ? T.soundOff : T.soundOn;
    last = performance.now();
    raf = requestAnimationFrame(frame);
    setTimeout(() => $('erStartBtn').focus(), 50);
  }

  function closeGame() {
    isOpen = false;
    paused = false;
    escArmed = false;
    cancelAnimationFrame(raf);
    musicStop();
    comic = null;
    overlay.classList.remove('is-comic');
    Object.keys(input).forEach((k) => { input[k] = false; });
    overlay.classList.remove('is-open');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-matrix-active');
    setTimeout(() => { if (!isOpen) overlay.hidden = true; }, 320);
    launchBtn.focus();
  }

  function setPaused(v) {
    if (mode === 'intro' || mode === 'over') return;
    paused = v;
    ui.pause.hidden = !v;
    escArmed = v;
    if (!v) { last = performance.now(); acc = 0; }
  }

  function toggleMute() {
    muted = !muted;
    try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (e) { /* private mode */ }
    ui.muteBtn.textContent = muted ? T.soundOff : T.soundOn;
    if (!muted && song === null && (mode === 'play' || mode === 'card' || mode === 'dying')) musicStart(levelIdx);
  }

  launchBtn.addEventListener('click', openGame);
  $('erStartBtn').addEventListener('click', startGame);
  $('erBoardBtn').addEventListener('click', () => {
    ui.introBoard.hidden = !ui.introBoard.hidden;
    if (!ui.introBoard.hidden) {
      ui.introBoard.innerHTML = `<div class="mx-board__empty">${T.loading}</div>`;
      fetchBoard().then((list) => renderBoard(ui.introBoard, list));
    }
  });
  $('erPauseBtn').addEventListener('click', () => setPaused(!paused));
  $('erResumeBtn').addEventListener('click', () => setPaused(false));
  $('erPauseExitBtn').addEventListener('click', closeGame);
  $('erExitBtn').addEventListener('click', closeGame);
  $('erBackBtn').addEventListener('click', closeGame);
  $('erAgainBtn').addEventListener('click', startGame);
  ui.muteBtn.addEventListener('click', toggleMute);
  $('erSkipBtn').addEventListener('click', (e) => { e.stopPropagation(); comicEnd(); });
  canvas.addEventListener('pointerdown', () => { if (mode === 'comic' && !paused) comicNext(); });

  const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', ArrowDown: 'down', KeyS: 'down', KeyZ: 'rewind', Backspace: 'rewind',
  };

  window.addEventListener('keydown', (e) => {
    if (!isOpen) return;
    const typing = document.activeElement && document.activeElement.tagName === 'INPUT';
    if (e.code === 'Escape') {
      e.preventDefault();
      if (mode === 'intro' || mode === 'over') { closeGame(); return; }
      if (paused && escArmed) { closeGame(); return; }
      setPaused(true);
      return;
    }
    if (typing) return;
    if (mode === 'comic' && ['Space', 'Enter', 'ArrowRight', 'KeyD', 'NumpadEnter'].includes(e.code)) {
      e.preventDefault();
      if (!e.repeat && !paused) comicNext();
      return;
    }
    if (e.code === 'KeyP') { setPaused(!paused); return; }
    if (e.code === 'KeyM') { toggleMute(); return; }
    if ((e.code === 'Enter' || e.code === 'Space') && mode === 'intro' && document.activeElement === document.body) { e.preventDefault(); startGame(); return; }
    const k = KEYMAP[e.code];
    if (!k) return;
    e.preventDefault();
    if (k === 'jump' && !input.jump && !e.repeat) input.jp = true;
    input[k] = true;
  });
  window.addEventListener('keyup', (e) => {
    if (!isOpen) return;
    const k = KEYMAP[e.code];
    if (k) input[k] = false;
  });
  window.addEventListener('blur', () => {
    Object.keys(input).forEach((k) => { input[k] = false; });
    if (isOpen && (mode === 'play' || mode === 'dying')) setPaused(true);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && isOpen && (mode === 'play' || mode === 'dying')) setPaused(true);
  });
  window.addEventListener('resize', () => { if (isOpen) resize(); });

  overlay.querySelectorAll('.er-touch [data-k]').forEach((btn) => {
    const k = btn.dataset.k;
    const down = (e) => {
      e.preventDefault();
      if (btn.setPointerCapture && e.pointerId !== undefined) { try { btn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } }
      if (k === 'jump' && !input.jump) input.jp = true;
      input[k] = true;
      btn.classList.add('is-down');
      audio();
    };
    const up = (e) => {
      e.preventDefault();
      input[k] = false;
      btn.classList.remove('is-down');
    };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('lostpointercapture', up);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  });

  // Хук для отладки: открыть страницу с #er-debug
  if (location.hash === '#er-debug') {
    window.TTX_ER = {
      open: openGame,
      start: startGame,
      warp(i) { loadLevel(i, { score: S ? S.score : 0, feats: 0, bugs: 0 }); mode = 'play'; musicStart(i); },
      state: () => ({ mode, levelIdx, clock, lives, meter, S, camX, viewW, viewH }),
      teleport(tx) { S.p.x = tx * TS; S.p.y = 0; },
      win: () => levelClear(),
      page(id, k) { ui.intro.hidden = true; playComic(id, () => {}); comic.all = true; comic.si = comic.steps.findIndex((st) => st.page === k && st.panel < 0); comic.cam = null; comic.t = 9; },
      comic(id, n) { ui.intro.hidden = true; playComic(id, () => { mode = 'play'; }); if (comic.kind === 'page') { comic.si = n || 0; comic.cam = null; comic.t = 5; return comic.steps.length; } comic.shown = n === undefined ? comic.panels.length - 1 : n; comic.t = 5; },
      say(t) { say(null, t, 5); },
      manga(id, pages) { MANGA[id] = pages; preloadManga(); },
    };
  }
})();
