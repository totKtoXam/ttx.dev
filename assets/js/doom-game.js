(() => {
  'use strict';

  const openBtn = document.getElementById('v3DoomBtn');
  const overlay = document.getElementById('doomGame');
  const canvas = document.getElementById('doomCanvas');
  const realmEl = document.getElementById('doomRealm');
  const caughtEl = document.getElementById('doomCaught');
  const scoreEl = document.getElementById('doomScore');
  const hpEl = document.getElementById('doomHp');
  const powersBtn = document.getElementById('doomPowersBtn');
  const powersStrip = document.getElementById('doomPowersStrip');
  const codexModal = document.getElementById('doomCodexModal');
  const codexCount = document.getElementById('doomCodexCount');
  const codexList = document.getElementById('doomCodexList');
  const codexCloseBtn = document.getElementById('doomCodexCloseBtn');
  const toastEl = document.getElementById('doomToast');
  const pauseBtn = document.getElementById('doomPauseBtn');
  const muteBtn = document.getElementById('doomMuteBtn');
  const exitBtn = document.getElementById('doomExitBtn');
  const pauseModal = document.getElementById('doomPauseModal');
  const resumeBtn = document.getElementById('doomResumeBtn');
  const pauseExitBtn = document.getElementById('doomPauseExitBtn');
  const gameOverEl = document.getElementById('doomGameOver');
  const overTagEl = document.getElementById('doomOverTag');
  const overTitleEl = document.getElementById('doomOverTitle');
  const finalScoreEl = document.getElementById('doomFinalScore');
  const finalCaughtEl = document.getElementById('doomFinalCaught');
  const finalBestEl = document.getElementById('doomFinalBest');
  const restartBtn = document.getElementById('doomRestartBtn');
  const backBtn = document.getElementById('doomBackBtn');

  const leftBtn = document.getElementById('doomLeftBtn');
  const rightBtn = document.getElementById('doomRightBtn');
  const jumpBtn = document.getElementById('doomJumpBtn');
  const blastBtn = document.getElementById('doomTouchBlast');

  if (!openBtn || !overlay || !canvas) return;
  const ctx = canvas.getContext('2d');
  const BEST_KEY = 'ttx_v3_doom_adv_best';

  /* ---------- 5 Multiverse Adventure Chapters & All 20 Full-Body Heroes ---------- */
  const CHAPTERS = [
    {
      id: 'avengers',
      name: 'Гл.1 · Земля-616: Башня Мстителей',
      skyTop: '#070D1D',
      skyBot: '#13203F',
      ground: '#161F34',
      accent: '#38BDF8',
      theme: 'city',
      length: 2900,
      intro: 'Доктор Дум: «Мстители падут первыми. Их силы послужат Латверии.»',
      heroes: [
        { id: 'widow', name: 'Чёрная Вдова', power: 'Рывок Шпиона', suit: '#1E293B', trim: '#F43F5E', hair: '#DC2626', hp: 3, spd: 135, x: 520, style: 'agile', line: 'Вдова: «Дум, Башня под охраной!»' },
        { id: 'hawkeye', name: 'Соколиный Глаз', power: 'Залп Стрел', suit: '#4C1D95', trim: '#A78BFA', hair: '#92400E', hp: 3, spd: 120, x: 960, style: 'archer', line: 'Соколиный Глаз: «Я не промахиваюсь!»' },
        { id: 'cap', name: 'Капитан Америка', power: 'Щит Вибраниума', suit: '#1D4ED8', trim: '#EF4444', hair: '#FDE047', hp: 4, spd: 125, x: 1400, style: 'shield', line: 'Кэп: «Я могу так хоть целый день!»' },
        { id: 'hulk', name: 'Халк', power: 'Удар Гаммы', suit: '#16A34A', trim: '#7E22CE', hair: '#0F172A', hp: 6, spd: 100, x: 1850, style: 'giant', line: 'Халк: «ХАЛК КРУШИТЬ ДУМА!»' },
        { id: 'thor', name: 'Тор', power: 'Молния Мьёльнира', suit: '#1E293B', trim: '#DC2626', hair: '#FACC15', hp: 5, spd: 130, x: 2260, style: 'hammer', line: 'Тор: «Узри гром Асгарда!»' },
        { id: 'ironman', name: 'Железный Человек', power: 'Репульсор', suit: '#DC2626', trim: '#FACC15', hair: '#FACC15', hp: 5, spd: 150, x: 2620, style: 'fly', line: 'Старк: «Пятница, полный заряд репульсоров!»' },
      ],
    },
    {
      id: 'spiderverse',
      name: 'Гл.2 · Земля-199999: Паутина Миров',
      skyTop: '#160812',
      skyBot: '#2D1124',
      ground: '#1F1426',
      accent: '#F43F5E',
      theme: 'web',
      length: 2100,
      intro: 'Доктор Дум: «Три Паука из разных реальностей... заберу паутину каждого.»',
      heroes: [
        { id: 'spidey_tobey', name: 'Паук (Тоби)', power: 'Орг. паутина', suit: '#DC2626', trim: '#1D4ED8', hair: '#DC2626', hp: 4, spd: 155, x: 650, style: 'spider', line: 'Тоби: «С большой силой приходит ответственность!»' },
        { id: 'spidey_andrew', name: 'Паук (Эндрю)', power: 'Паучье чутьё', suit: '#EF4444', trim: '#2563EB', hair: '#EF4444', hp: 4, spd: 175, x: 1250, style: 'spider', line: 'Эндрю: «Ты ещё поймай меня, Дум!»' },
        { id: 'spidey_tom', name: 'Паук (Том)', power: 'Железные лапки', suit: '#E11D48', trim: '#FFE066', hair: '#E11D48', hp: 5, spd: 165, x: 1820, style: 'ironspider', line: 'Том: «Активирую режим Железного Паука!»' },
      ],
    },
    {
      id: 'xmen',
      name: 'Гл.3 · Земля-10005: Особняк Икс',
      skyTop: '#0E0D08',
      skyBot: '#242012',
      ground: '#1B1A14',
      accent: '#FACC15',
      theme: 'mansion',
      length: 2950,
      intro: 'Доктор Дум: «Мутанты Особняка Икс... их гены дополнят мою броню.»',
      heroes: [
        { id: 'wolverine', name: 'Росомаха', power: 'Адамантий', suit: '#EAB308', trim: '#1E3A8A', hair: '#0F172A', hp: 6, spd: 145, x: 520, style: 'claws', line: 'Росомаха: «Попробуй мои когти, жестянщик!»' },
        { id: 'cyclops', name: 'Циклоп', power: 'Оптический луч', suit: '#1D4ED8', trim: '#FACC15', hair: '#78350F', hp: 4, spd: 125, x: 980, style: 'visor', line: 'Циклоп: «Люди Икс, в строй!»' },
        { id: 'storm', name: 'Шторм', power: 'Ледяная буря', suit: '#1E293B', trim: '#38BDF8', hair: '#F8FAFC', hp: 4, spd: 145, x: 1440, style: 'fly', line: 'Шторм: «Небо обрушится на тебя!»' },
        { id: 'magneto', name: 'Магнето', power: 'Магнетизм', suit: '#991B1B', trim: '#7E22CE', hair: '#991B1B', hp: 5, spd: 135, x: 1900, style: 'cape', line: 'Магнето: «Твоя броня — металл, Дум!»' },
        { id: 'profx', name: 'Профессор Икс', power: 'Телепатия', suit: '#334155', trim: '#FACC15', hair: '#FDE1CC', hp: 4, spd: 110, x: 2320, style: 'chair', line: 'Ксавьер: «Остановись, Виктор!»' },
        { id: 'phoenix', name: 'Джин Грей', power: 'Пламя Феникса', suit: '#15803D', trim: '#FACC15', hair: '#F97316', hp: 6, spd: 155, x: 2680, style: 'phoenix', line: 'Джин Грей: «Сила Феникса пробудилась!»' },
      ],
    },
    {
      id: 'f4',
      name: 'Гл.4 · Земля-828: Здание Бакстера',
      skyTop: '#061124',
      skyBot: '#102A4C',
      ground: '#132238',
      accent: '#60A5FA',
      theme: 'lab',
      length: 2350,
      intro: 'Доктор Дум: «Ричардс... наконец-то я добрался до твоей Четвёрки.»',
      heroes: [
        { id: 'reed', name: 'Мистер Фантастик', power: 'Эластичность', suit: '#2563EB', trim: '#F8FAFC', hair: '#475569', hp: 4, spd: 135, x: 600, style: 'agile', line: 'Рид: «Виктор, ты разрушишь вселенные!»' },
        { id: 'sue', name: 'Невидимая Леди', power: 'Силовое поле', suit: '#2563EB', trim: '#93C5FD', hair: '#FDE047', hp: 4, spd: 140, x: 1120, style: 'shield', line: 'Сью: «Моё поле тебя не пропустит!»' },
        { id: 'johnny', name: 'Человек-Факел', power: 'Сверхновая', suit: '#F97316', trim: '#FDE047', hair: '#FDE047', hp: 5, spd: 165, x: 1620, style: 'phoenix', line: 'Джонни: «Зажигай!»' },
        { id: 'ben', name: 'Существо', power: 'Каменная броня', suit: '#D97706', trim: '#2563EB', hair: '#D97706', hp: 7, spd: 100, x: 2080, style: 'giant', line: 'Бен: «Время крушить!»' },
      ],
    },
    {
      id: 'deadpool',
      name: 'Гл.5 · Земля-TRN414: Пустота Дэдпула',
      skyTop: '#1A060A',
      skyBot: '#330C16',
      ground: '#241016',
      accent: '#22C55E',
      theme: 'void',
      length: 1550,
      intro: 'Дэдпул: «Опа! Финальный босс на сайте ttx.dev! Ставлю 5 звёзд!»',
      heroes: [
        { id: 'deadpool', name: 'Дэдпул', power: 'Четвёртая стена', suit: '#DC2626', trim: '#111827', hair: '#DC2626', hp: 10, spd: 185, x: 1080, style: 'deadpool', line: 'Дэдпул: «Эй, игрок, не нажимай F, мне больно!»' },
      ],
    },
  ];

  const ALL_HEROES = CHAPTERS.flatMap((c) => c.heroes);

  let W = window.innerWidth;
  let H = window.innerHeight;
  let running = false;
  let paused = false;
  let rafId = 0;
  let muted = false;
  let audioCtx = null;

  function ensureAudio() {
    if (muted) return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function playTone(f1, f2, dur, type = 'sine', vol = 0.065) {
    const a = ensureAudio();
    if (!a) return;
    const t = a.currentTime;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f1, t);
    o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(a.destination);
    o.start(t);
    o.stop(t + dur + 0.01);
  }

  const st = {
    chIdx: 0,
    score: 0,
    best: Number(localStorage.getItem(BEST_KEY) || 0),
    hp: 5,
    maxHp: 5,
    over: false,
    invuln: 0,
    x: 160,
    y: 300,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: false,
    jumpsLeft: 2,
    runPhase: 0,
    camX: 0,
    blastCd: 0,
    dashCd: 0,
    dashTimer: 0,
    castAnim: 0,
    shieldAngle: 0,
    dialog: '',
    dialogTimer: 0,
    keys: new Set(),
    touchLeft: false,
    touchRight: false,
    caughtIds: new Set(),
  };

  let platforms = [];
  let heroes = [];
  let shots = [];
  let enemyShots = [];
  let fx = [];
  let portal = null;
  let toastTimer = 0;

  const hasPower = (id) => st.caughtIds.has(id);
  const getGroundY = () => H - (W <= 860 ? 114 : 74);

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-show'), 1600);
  }

  function sayDialog(text, dur = 3.2) {
    st.dialog = text;
    st.dialogTimer = dur;
  }

  function updateHUD() {
    const ch = CHAPTERS[st.chIdx];
    if (realmEl) realmEl.textContent = ch.name;
    if (caughtEl) caughtEl.textContent = `${st.caughtIds.size} / ${ALL_HEROES.length}`;
    if (scoreEl) scoreEl.textContent = String(st.score);
    if (powersBtn) powersBtn.textContent = `Силы (${st.caughtIds.size})`;
    if (hpEl) {
      while (hpEl.children.length < st.maxHp) hpEl.appendChild(document.createElement('i'));
      while (hpEl.children.length > st.maxHp) hpEl.lastElementChild.remove();
      Array.from(hpEl.children).forEach((el, i) => el.classList.toggle('is-lost', i >= st.hp));
    }
    if (powersStrip) {
      const recent = ALL_HEROES.filter((h) => st.caughtIds.has(h.id)).slice(-5);
      powersStrip.innerHTML = recent.map((h) => `<span class="doom-badge">${h.power}</span>`).join('');
    }
  }

  function renderCodex() {
    if (codexCount) codexCount.textContent = String(st.caughtIds.size);
    if (!codexList) return;
    codexList.innerHTML = ALL_HEROES.map((h) => {
      const ok = st.caughtIds.has(h.id);
      return `<div class="doom-codex__row${ok ? ' is-caught' : ''}">
        <strong>${ok ? '✓ ' : '○ '}${h.name}</strong>
        <small>${ok ? 'Сила: ' + h.power : 'Ещё на свободе'}</small>
      </div>`;
    }).join('');
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function loadChapter(idx) {
    st.chIdx = idx;
    const ch = CHAPTERS[idx];
    const gy = getGroundY();

    // Build adventure platforms along the scrolling chapter
    platforms = [];
    for (let px = 320; px < ch.length - 360; px += 340) {
      const elev = 95 + ((px * 13) % 105);
      platforms.push({ x: px, y: gy - elev, w: 190, h: 16 });
    }

    heroes = ch.heroes.map((h) => ({
      ...h,
      maxHp: h.hp,
      y: h.style === 'fly' || h.style === 'phoenix' ? gy - 140 : gy - 34,
      vy: 0,
      vx: 0,
      facing: -1,
      homeX: h.x,
      fireCd: 1.4 + Math.random(),
      teleCd: 2.6,
      phase: Math.random() * 6.28,
      greeted: false,
      hitFlash: 0,
    }));

    shots = [];
    enemyShots = [];
    fx = [];
    portal = { x: ch.length - 130, y: gy - 68, r: 46, open: false, angle: 0 };

    st.x = 120;
    st.y = gy - 36;
    st.vx = 0;
    st.vy = 0;
    st.facing = 1;
    st.camX = 0;
    st.grounded = true;
    st.jumpsLeft = 2;
    st.invuln = 0.8;

    updateHUD();
    sayDialog(ch.intro, 4.0);
    showToast(ch.name.toUpperCase());
  }

  function resetGame() {
    st.score = 0;
    st.maxHp = 5;
    st.hp = 5;
    st.over = false;
    st.caughtIds.clear();
    paused = false;
    if (pauseModal) pauseModal.hidden = true;
    if (codexModal) codexModal.hidden = true;
    if (gameOverEl) gameOverEl.hidden = true;
    loadChapter(0);
  }

  function doJump() {
    if (!running || paused || st.over) return;
    if (st.jumpsLeft > 0) {
      st.vy = st.jumpsLeft === 2 ? -570 : -510;
      st.grounded = false;
      st.jumpsLeft -= 1;
      playTone(280, 560, 0.1, 'triangle', 0.06);
    }
  }

  function doDash() {
    if (!running || paused || st.over || st.dashCd > 0) return;
    st.dashCd = 1.4;
    st.dashTimer = 0.22;
    st.invuln = Math.max(st.invuln, 0.3);
    st.vx = st.facing * 720;
    fx.push({ kind: 'ring', x: st.x, y: st.y, r: 8, maxR: 58, col: '#4ADE80', age: 0, life: 0.28 });
    playTone(300, 680, 0.12, 'triangle', 0.07);
  }

  function doAttack(aimWorldX = null, aimWorldY = null) {
    if (!running || paused || st.over || st.blastCd > 0) return;
    st.blastCd = hasPower('spidey_andrew') ? 0.24 : 0.34;
    st.castAnim = 0.24;

    let ang = st.facing > 0 ? 0 : Math.PI;
    if (aimWorldX !== null && aimWorldY !== null) {
      ang = Math.atan2(aimWorldY - (st.y - 8), aimWorldX - st.x);
      st.facing = Math.cos(ang) >= 0 ? 1 : -1;
    } else {
      // Auto-aim slightly toward nearest visible hero
      let best = null, bd = 460;
      for (const h of heroes) {
        const d = Math.hypot(h.x - st.x, h.y - st.y);
        if (d < bd) { bd = d; best = h; }
      }
      if (best) {
        ang = Math.atan2((best.y - 6) - (st.y - 8), best.x - st.x);
        st.facing = best.x >= st.x ? 1 : -1;
      }
    }

    // Doom's primary green Latverian energy blast
    shots.push({ x: st.x + st.facing * 18, y: st.y - 8, vx: Math.cos(ang) * 640, vy: Math.sin(ang) * 640, col: '#22C55E', r: 8, dmg: 1 });
    if (hasPower('ironman') || hasPower('cyclops')) {
      shots.push({ x: st.x + st.facing * 18, y: st.y - 12, vx: Math.cos(ang - 0.12) * 680, vy: Math.sin(ang - 0.12) * 680, col: '#F43F5E', r: 6, dmg: 1 });
      shots.push({ x: st.x + st.facing * 18, y: st.y - 4, vx: Math.cos(ang + 0.12) * 680, vy: Math.sin(ang + 0.12) * 680, col: '#FFE066', r: 6, dmg: 1 });
    }
    if (hasPower('thor') || hasPower('johnny')) {
      shots.push({ x: st.x + st.facing * 18, y: st.y - 8, vx: Math.cos(ang + 0.24) * 600, vy: Math.sin(ang + 0.24) * 600, col: hasPower('thor') ? '#38BDF8' : '#F97316', r: 6, dmg: 1 });
    }
    playTone(500, 190, 0.09, 'sawtooth', 0.055);
  }

  function absorbHero(h) {
    st.caughtIds.add(h.id);
    st.score += h.style === 'deadpool' ? 1500 : 350;
    fx.push({ kind: 'ring', x: h.x, y: h.y, r: 10, maxR: 110, col: '#4ADE80', age: 0, life: 0.5 });
    fx.push({ kind: 'pop', x: h.x, y: h.y - 26, text: `СИЛА: ${h.power}`, col: '#FFE066', age: 0, life: 1.3 });
    playTone(420, 1120, 0.22, 'sine', 0.09);

    if (h.id === 'wolverine') st.hp = Math.min(st.maxHp, st.hp + 2);
    if (h.id === 'ben') { st.maxHp = 6; st.hp = Math.min(st.maxHp, st.hp + 1); }

    sayDialog(`Доктор Дум поглотил силу «${h.power}» (${h.name})!`, 2.8);
    updateHUD();

    if (heroes.length === 0) {
      if (st.chIdx + 1 < CHAPTERS.length) {
        portal.open = true;
        showToast('ПОРТАЛ ОТКРЫТ В КОНЦЕ УРОВНЯ →');
      } else {
        finishGame(true);
      }
    }
  }

  function finishGame(won) {
    st.over = true;
    if (st.score > st.best) {
      st.best = st.score;
      try { localStorage.setItem(BEST_KEY, String(st.best)); } catch {}
    }
    updateHUD();
    if (overTagEl) overTagEl.textContent = won ? '> БОГ-ИМПЕРАТОР ДУМ' : '> ДУМ ОТСТУПИЛ';
    if (overTitleEl) overTitleEl.textContent = won ? 'Все 20 героев и сил собраны!' : 'Охота прервана';
    if (finalScoreEl) finalScoreEl.textContent = String(st.score);
    if (finalCaughtEl) finalCaughtEl.textContent = `${st.caughtIds.size} / ${ALL_HEROES.length}`;
    if (finalBestEl) finalBestEl.textContent = String(st.best);
    if (gameOverEl) gameOverEl.hidden = false;
  }

  /* ---------- Full-Body Character Art Renderers (No Circles!) ---------- */
  function drawDoctorDoom(x, y, facing, ph, cast, now) {
    ctx.save();
    ctx.translate(x, y);

    // Orbiting stolen Cap Shield
    if (hasPower('cap')) {
      const sx = Math.cos(st.shieldAngle) * 38;
      const sy = Math.sin(st.shieldAngle) * 14 - 8;
      ctx.fillStyle = '#DC2626';
      ctx.beginPath(); ctx.arc(sx, sy, 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#2563EB';
      ctx.beginPath(); ctx.arc(sx, sy, 3.5, 0, Math.PI * 2); ctx.fill();
    }

    ctx.scale(facing, 1);
    const bob = st.grounded ? Math.abs(Math.sin(ph)) * 3 : 0;
    ctx.translate(0, -bob);

    // Flowing Green Latverian Cape behind Doom
    const capeWave = Math.sin(now * 0.008) * 6;
    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.moveTo(-4, -18);
    ctx.quadraticCurveTo(-24 - capeWave, 2, -28 - capeWave, 26);
    ctx.lineTo(-4, 20);
    ctx.closePath();
    ctx.fill();

    // Armored Steel Legs
    const legSw = st.grounded ? Math.sin(ph) * 9 : 5;
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, 12); ctx.lineTo(-5 + legSw, 32);
    ctx.moveTo(4, 12); ctx.lineTo(5 - legSw, 32);
    ctx.stroke();

    // Steel Armor Torso + Green Tunic Tabard + Gold Belt
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath(); ctx.roundRect(-11, -12, 22, 24, 5); ctx.fill();
    ctx.fillStyle = '#16A34A';
    ctx.fillRect(-6, -12, 12, 26);
    ctx.fillStyle = '#B45309';
    ctx.fillRect(-11, 5, 22, 4);
    ctx.fillStyle = '#FFE066';
    ctx.fillRect(-3, 4, 6, 6);

    // Casting Arm with Green Mystical Energy Glow
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(4, -6);
    ctx.lineTo(cast > 0 ? 24 : 15, cast > 0 ? -9 : 2);
    ctx.stroke();
    if (cast > 0) {
      ctx.fillStyle = 'rgba(0, 255, 118, 0.85)';
      ctx.beginPath(); ctx.arc(25, -9, 7, 0, Math.PI * 2); ctx.fill();
    }

    // Hood + Steel Mask + Glowing Green Eyes
    ctx.fillStyle = '#15803D';
    ctx.beginPath(); ctx.arc(0, -22, 12.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath(); ctx.roundRect(-6, -29, 13, 14, 4); ctx.fill();
    ctx.fillStyle = '#00FF76';
    ctx.fillRect(-1, -24, 3.5, 2.2);
    ctx.fillRect(4, -24, 3.5, 2.2);

    ctx.restore();
  }

  function drawHeroCharacter(h, now) {
    ctx.save();
    ctx.translate(h.x, h.y);
    const scale = h.style === 'giant' ? 1.38 : 1.0;
    ctx.save();
    ctx.scale(h.facing * scale, scale);

    if (h.hitFlash > 0) ctx.globalAlpha = 0.6;
    const bob = Math.sin(now * 0.006 + h.phase) * 3;
    ctx.translate(0, -bob);

    // Phoenix / Human Torch Flame Aura
    if (h.style === 'phoenix') {
      ctx.fillStyle = 'rgba(249, 115, 22, 0.25)';
      ctx.beginPath(); ctx.arc(0, -4, 28, 0, Math.PI * 2); ctx.fill();
    }

    // Cape (Thor, Magneto)
    if (h.style === 'hammer' || h.style === 'cape') {
      ctx.fillStyle = h.trim;
      ctx.beginPath();
      ctx.moveTo(-4, -14); ctx.lineTo(-22, 22); ctx.lineTo(-4, 18); ctx.closePath();
      ctx.fill();
    }

    // Hover Chair (Prof X) or Legs
    if (h.style === 'chair') {
      ctx.fillStyle = '#EAB308';
      ctx.beginPath(); ctx.roundRect(-15, 4, 30, 18, 6); ctx.fill();
      ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2; ctx.stroke();
    } else {
      const sw = Math.sin(now * 0.01 + h.phase) * 6;
      ctx.strokeStyle = h.trim;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-4, 10); ctx.lineTo(-5 + sw, 28);
      ctx.moveTo(4, 10); ctx.lineTo(5 - sw, 28);
      ctx.stroke();
    }

    // Hero Torso
    ctx.fillStyle = h.suit;
    ctx.beginPath(); ctx.roundRect(-10, -12, 20, 23, 5); ctx.fill();
    ctx.fillStyle = h.trim;
    ctx.fillRect(-10, -2, 20, 4);

    // Signature Props!
    if (h.style === 'shield') {
      ctx.fillStyle = h.id === 'sue' ? 'rgba(96,165,250,0.45)' : '#DC2626';
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(14, 0, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (h.style === 'hammer') {
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(10, -14, 12, 8);
      ctx.strokeStyle = '#78350F'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(16, -6); ctx.lineTo(16, 8); ctx.stroke();
    } else if (h.style === 'claws') {
      ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(10, -2); ctx.lineTo(22, -6);
      ctx.moveTo(10, 1); ctx.lineTo(23, 0);
      ctx.moveTo(10, 4); ctx.lineTo(22, 6);
      ctx.stroke();
    } else if (h.style === 'deadpool') {
      // Twin katanas crossed on back
      ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-14, -22); ctx.lineTo(4, 4);
      ctx.moveTo(-4, -22); ctx.lineTo(-16, 4);
      ctx.stroke();
    } else if (h.style === 'ironspider') {
      ctx.strokeStyle = '#FFE066'; ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-8, -4); ctx.lineTo(-22, -16); ctx.lineTo(-26, 2);
      ctx.moveTo(-8, 2); ctx.lineTo(-20, -4); ctx.lineTo(-24, 14);
      ctx.stroke();
    } else if (h.style === 'archer') {
      ctx.strokeStyle = '#A78BFA'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(10, -2, 12, -1.1, 1.1); ctx.stroke();
    }

    // Head + Hair/Mask/Visor
    const masked = ['spider', 'ironspider', 'fly', 'deadpool', 'cape'].includes(h.style) && h.id !== 'storm';
    ctx.fillStyle = masked ? h.suit : (h.id === 'hulk' ? '#16A34A' : h.id === 'ben' ? '#D97706' : '#FDE1CC');
    ctx.beginPath(); ctx.arc(0, -21, 9.5, 0, Math.PI * 2); ctx.fill();

    if (h.style === 'visor') {
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(0, -23, 9, 3.5);
    } else if (h.style === 'spider' || h.style === 'ironspider' || h.style === 'deadpool') {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.ellipse(4, -22, 3.5, 2, -0.2, 0, Math.PI * 2); ctx.fill();
    } else if (h.id === 'ironman') {
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(0, -26, 8, 10);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(3, -23, 4, 2);
    } else {
      ctx.fillStyle = h.hair;
      ctx.beginPath(); ctx.arc(-1, -24, 9, Math.PI, Math.PI * 2); ctx.fill();
    }

    ctx.restore();

    // Crisp Nameplate & HP Bar above character
    const topY = -42 * scale;
    ctx.font = '600 11px Onest, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#F1F5F9';
    ctx.fillText(h.name, 0, topY - 8);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(-22, topY - 4, 44, 5);
    ctx.fillStyle = h.suit === '#1E293B' ? h.trim : h.suit;
    ctx.fillRect(-22, topY - 4, 44 * (h.hp / h.maxHp), 5);

    ctx.restore();
  }

  function drawParallaxBackdrop(ch, gy) {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, ch.skyTop);
    grad.addColorStop(1, ch.skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Parallax architecture silhouettes (scrolls at 0.3x speed for depth!)
    const px = -(st.camX * 0.3) % 420;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
    for (let x = px - 420; x < W + 420; x += 140) {
      const h = 110 + ((Math.abs(Math.floor(x)) * 17) % 130);
      ctx.fillRect(x, gy - h, 96, h);
    }

    // Ground floor
    ctx.fillStyle = ch.ground;
    ctx.fillRect(0, gy, W, H - gy);
    ctx.strokeStyle = ch.accent;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
  }

  let lastT = performance.now();

  function tick(now) {
    if (!running) return;
    rafId = requestAnimationFrame(tick);
    const dt = Math.min(0.04, (now - lastT) / 1000);
    lastT = now;
    if (paused) return;

    const ch = CHAPTERS[st.chIdx];
    const gy = getGroundY();

    if (!st.over) {
      if (st.blastCd > 0) st.blastCd -= dt;
      if (st.dashCd > 0) st.dashCd -= dt;
      if (st.dashTimer > 0) st.dashTimer -= dt;
      if (st.castAnim > 0) st.castAnim -= dt;
      if (st.invuln > 0) st.invuln -= dt;
      if (st.dialogTimer > 0) st.dialogTimer -= dt;
      st.shieldAngle += dt * 4.5;

      // Smooth inertial horizontal movement
      const dir =
        (st.keys.has('ArrowRight') || st.keys.has('KeyD') || st.touchRight ? 1 : 0) -
        (st.keys.has('ArrowLeft') || st.keys.has('KeyA') || st.touchLeft ? 1 : 0);

      const maxSpd = 320 + (hasPower('widow') ? 55 : 0);
      if (st.dashTimer <= 0) {
        st.vx += (dir * maxSpd - st.vx) * (1 - Math.exp(-13 * dt));
      }
      if (dir !== 0) {
        st.facing = dir;
        st.runPhase += dt * 13;
      }

      const prevBottom = st.y + 32;
      st.vy += 1350 * dt;
      st.x = Math.max(30, Math.min(ch.length - 30, st.x + st.vx * dt));
      st.y += st.vy * dt;
      st.grounded = false;

      if (st.y + 32 >= gy) {
        st.y = gy - 32;
        st.vy = 0;
        st.grounded = true;
        st.jumpsLeft = 2;
      } else if (st.vy >= 0) {
        const curBottom = st.y + 32;
        for (const p of platforms) {
          if (st.x + 14 >= p.x && st.x - 14 <= p.x + p.w && prevBottom <= p.y + 10 && curBottom >= p.y) {
            st.y = p.y - 32;
            st.vy = 0;
            st.grounded = true;
            st.jumpsLeft = 2;
            break;
          }
        }
      }

      // Smooth side-scroll camera
      const wantCamX = Math.max(0, Math.min(ch.length - W, st.x - W * 0.36));
      st.camX += (wantCamX - st.camX) * (1 - Math.exp(-7 * dt));

      // Portal entry
      if (portal.open) {
        portal.angle += dt * 3;
        if (Math.hypot(st.x - portal.x, st.y - portal.y) < 58) {
          playTone(300, 980, 0.28, 'sine', 0.09);
          loadChapter(st.chIdx + 1);
          return;
        }
      }

      // Player projectiles
      for (let i = shots.length - 1; i >= 0; i--) {
        const s = shots[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.x < st.camX - 60 || s.x > st.camX + W + 60 || s.y < 0 || s.y > H) { shots.splice(i, 1); continue; }
        for (let j = heroes.length - 1; j >= 0; j--) {
          const h = heroes[j];
          if (Math.hypot(s.x - h.x, s.y - (h.y - 6)) < 28) {
            h.hp -= s.dmg;
            h.hitFlash = 0.14;
            shots.splice(i, 1);
            fx.push({ kind: 'ring', x: h.x, y: h.y - 6, r: 6, maxR: 30, col: s.col, age: 0, life: 0.2 });
            if (h.hp <= 0) {
              heroes.splice(j, 1);
              absorbHero(h);
            } else {
              playTone(540, 360, 0.06, 'triangle', 0.05);
            }
            break;
          }
        }
      }

      // Hero AI & Encounter Dialogs
      for (let i = heroes.length - 1; i >= 0; i--) {
        const h = heroes[i];
        if (h.hitFlash > 0) h.hitFlash -= dt;
        const dist = Math.abs(h.x - st.x);

        if (!h.greeted && dist < W * 0.52) {
          h.greeted = true;
          sayDialog(h.line, 2.8);
        }

        if (dist < W * 0.65) {
          h.facing = st.x < h.x ? -1 : 1;
          // Patrol / strafe around homeX
          const desired = dist < 130 ? h.x - h.facing * 80 : h.homeX + Math.sin(now * 0.002 + h.phase) * 90;
          h.x += Math.sign(desired - h.x) * Math.min(Math.abs(desired - h.x), h.spd * dt);
          if (h.style === 'fly' || h.style === 'phoenix') {
            h.y = gy - 125 + Math.sin(now * 0.004 + h.phase) * 28;
          }
          if (h.style === 'deadpool') {
            h.teleCd -= dt;
            if (h.teleCd <= 0) {
              h.teleCd = 3.2;
              fx.push({ kind: 'ring', x: h.x, y: h.y, r: 8, maxR: 48, col: '#EF4444', age: 0, life: 0.28 });
              h.x = Math.max(120, Math.min(ch.length - 180, st.x + (Math.random() < 0.5 ? -220 : 220)));
            }
          }

          h.fireCd -= dt;
          if (h.fireCd <= 0) {
            h.fireCd = (h.style === 'deadpool' ? 1.2 : 1.9) + Math.random() * 0.7;
            const ang = Math.atan2((st.y - 6) - (h.y - 6), st.x - h.x);
            enemyShots.push({ x: h.x, y: h.y - 6, vx: Math.cos(ang) * 290, vy: Math.sin(ang) * 290, col: h.trim });
          }
        }
      }

      // Enemy shots
      for (let i = enemyShots.length - 1; i >= 0; i--) {
        const es = enemyShots[i];
        es.x += es.vx * dt;
        es.y += es.vy * dt;
        if (es.x < st.camX - 60 || es.x > st.camX + W + 60 || es.y < 0 || es.y > H) { enemyShots.splice(i, 1); continue; }

        if (hasPower('cap')) {
          const sx = st.x + Math.cos(st.shieldAngle) * 38;
          const sy = st.y + Math.sin(st.shieldAngle) * 14 - 8;
          if (Math.hypot(es.x - sx, es.y - sy) < 18) { enemyShots.splice(i, 1); continue; }
        }

        if (Math.hypot(es.x - st.x, es.y - (st.y - 4)) < 24) {
          enemyShots.splice(i, 1);
          if (st.invuln <= 0) {
            st.hp -= 1;
            st.invuln = hasPower('sue') ? 1.4 : 0.95;
            playTone(150, 55, 0.2, 'sawtooth', 0.08);
            updateHUD();
            if (st.hp <= 0) finishGame(false);
          }
        }
      }
    }

    /* ---------- Render Adventure World ---------- */
    drawParallaxBackdrop(ch, gy);

    ctx.save();
    ctx.translate(-st.camX, 0);

    // Platforms
    for (const p of platforms) {
      ctx.fillStyle = 'rgba(20, 30, 52, 0.9)';
      ctx.strokeStyle = ch.accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(p.x, p.y, p.w, p.h, 6); ctx.fill(); ctx.stroke();
    }

    // End-of-chapter Multiverse Portal
    ctx.save();
    ctx.translate(portal.x, portal.y);
    ctx.rotate(portal.angle);
    ctx.strokeStyle = portal.open ? '#22C55E' : 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = portal.open ? 4 : 2;
    ctx.setLineDash([12, 8]);
    ctx.beginPath(); ctx.arc(0, 0, portal.r, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    if (portal.open) {
      ctx.fillStyle = 'rgba(34, 197, 94, 0.25)';
      ctx.beginPath(); ctx.arc(0, 0, portal.r - 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    ctx.font = 'bold 11px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = portal.open ? '#86EFAC' : '#94A3B8';
    ctx.fillText(portal.open ? 'ПОРТАЛ →' : `ОСТАЛОСЬ: ${heroes.length}`, portal.x, portal.y + 4);

    // Heroes
    for (const h of heroes) drawHeroCharacter(h, now);

    // Shots
    for (const s of shots) {
      ctx.fillStyle = s.col;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
    for (const es of enemyShots) {
      ctx.fillStyle = es.col;
      ctx.beginPath(); ctx.arc(es.x, es.y, 6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.2; ctx.stroke();
    }

    // Doctor Doom
    if (st.invuln <= 0 || Math.floor(now / 70) % 2 === 0) {
      drawDoctorDoom(st.x, st.y, st.facing, st.runPhase, st.castAnim, now);
    }

    // Visual FX
    for (let i = fx.length - 1; i >= 0; i--) {
      const e = fx[i];
      e.age += dt;
      if (e.age >= e.life) { fx.splice(i, 1); continue; }
      const p = e.age / e.life;
      ctx.save();
      ctx.globalAlpha = 1 - p;
      if (e.kind === 'ring') {
        ctx.strokeStyle = e.col; ctx.lineWidth = 3 * (1 - p) + 1;
        ctx.beginPath(); ctx.arc(e.x, e.y, e.r + (e.maxR - e.r) * p, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.font = 'bold 12px ui-monospace, monospace'; ctx.textAlign = 'center';
        ctx.fillStyle = e.col; ctx.fillText(e.text, e.x, e.y - p * 34);
      }
      ctx.restore();
    }

    ctx.restore();

    // Story RPG Dialog Bar at bottom
    if (st.dialogTimer > 0 && st.dialog) {
      const bw = Math.min(620, W - 32);
      const bx = (W - bw) * 0.5;
      const by = H - (W <= 860 ? 172 : 108);
      ctx.fillStyle = 'rgba(6, 14, 12, 0.86)';
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.48)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(bx, by, bw, 42, 10); ctx.fill(); ctx.stroke();
      ctx.font = '500 13px Onest, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#E8FFF0';
      ctx.fillText(st.dialog, W * 0.5, by + 25);
    }
  }

  function open() {
    overlay.hidden = false;
    overlay.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-matrix-active');
    requestAnimationFrame(() => overlay.classList.add('is-open'));
    resize();
    resetGame();
    ensureAudio();
    running = true;
    lastT = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  function close() {
    running = false;
    paused = false;
    cancelAnimationFrame(rafId);
    st.keys.clear();
    st.touchLeft = false;
    st.touchRight = false;
    overlay.classList.remove('is-open');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-matrix-active');
    setTimeout(() => { if (!running) overlay.hidden = true; }, 320);
  }

  function openPause() { if (running && !st.over) { paused = true; if (pauseModal) pauseModal.hidden = false; } }
  function closePause() { if (pauseModal) pauseModal.hidden = true; if (!st.over) { paused = false; lastT = performance.now(); } }

  openBtn.addEventListener('click', open);
  if (exitBtn) exitBtn.addEventListener('click', close);
  if (backBtn) backBtn.addEventListener('click', close);
  if (pauseExitBtn) pauseExitBtn.addEventListener('click', close);
  if (pauseBtn) pauseBtn.addEventListener('click', () => (paused ? closePause() : openPause()));
  if (resumeBtn) resumeBtn.addEventListener('click', closePause);
  if (restartBtn) restartBtn.addEventListener('click', resetGame);
  if (muteBtn) muteBtn.addEventListener('click', () => { muted = !muted; muteBtn.textContent = muted ? 'Звук: выкл' : 'Звук: вкл'; });
  if (powersBtn) powersBtn.addEventListener('click', () => { if (!running) return; paused = true; renderCodex(); codexModal.hidden = false; });
  if (codexCloseBtn) codexCloseBtn.addEventListener('click', () => { codexModal.hidden = true; if (!st.over) { paused = false; lastT = performance.now(); } });

  window.addEventListener('resize', () => { if (running) resize(); });
  window.addEventListener('keydown', (e) => {
    if (!running) return;
    if (e.code === 'Escape') {
      e.preventDefault();
      if (codexModal && !codexModal.hidden) { codexModal.hidden = true; paused = false; lastT = performance.now(); return; }
      if (st.over) { close(); return; }
      if (pauseModal && !pauseModal.hidden) close();
      else openPause();
      return;
    }
    if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) { e.preventDefault(); if (!e.repeat) doJump(); return; }
    if (e.code === 'KeyF' || e.code === 'KeyJ') { doAttack(); return; }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { doDash(); return; }
    st.keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => { st.keys.delete(e.code); });

  canvas.addEventListener('pointerdown', (e) => {
    if (!running || paused || st.over) return;
    doAttack(e.clientX + st.camX, e.clientY);
    ensureAudio();
  });

  // Mobile Multitouch Controls (Left / Right / Jump / Blast)
  function bindHold(el, prop) {
    if (!el) return;
    const on = (e) => { e.preventDefault(); e.stopPropagation(); st[prop] = true; el.classList.add('is-held'); ensureAudio(); };
    const off = (e) => { e.preventDefault(); st[prop] = false; el.classList.remove('is-held'); };
    el.addEventListener('pointerdown', on);
    el.addEventListener('pointerup', off);
    el.addEventListener('pointercancel', off);
    el.addEventListener('pointerleave', off);
  }
  bindHold(leftBtn, 'touchLeft');
  bindHold(rightBtn, 'touchRight');
  if (jumpBtn) jumpBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); doJump(); });
  if (blastBtn) blastBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); doAttack(); });
})();
