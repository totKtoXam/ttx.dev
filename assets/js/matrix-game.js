import * as THREE from 'three';

(() => {
  'use strict';

  const launchBtn = document.getElementById('v3LaunchBtn');
  const overlay = document.getElementById('matrixGame');
  const rainCanvas = document.getElementById('mxRain');
  const webglCanvas = document.getElementById('mxWebgl');
  const crosshairEl = document.getElementById('mxCrosshair');
  const scoreEl = document.getElementById('mxScore');
  const creditsEl = document.getElementById('mxCredits');
  const comboEl = document.getElementById('mxCombo');
  const waveEl = document.getElementById('mxWave');
  const shieldsEl = document.getElementById('mxShields');
  const empBarEl = document.getElementById('mxEmpBar');
  const focusBarEl = document.getElementById('mxFocusBar');
  const bestEl = document.getElementById('mxBest');
  const bossBarEl = document.getElementById('mxBossBar');
  const bossNameEl = document.getElementById('mxBossName');
  const bossFillEl = document.getElementById('mxBossFill');
  const toastEl = document.getElementById('mxToast');
  const shopBtn = document.getElementById('mxShopBtn');
  const shopModal = document.getElementById('mxShopModal');
  const shopCloseBtn = document.getElementById('mxShopCloseBtn');
  const shopCreditsEl = document.getElementById('mxShopCredits');
  const shopTabsEl = document.getElementById('mxShopTabs');
  const shopGridEl = document.getElementById('mxShopGrid');
  const boardBtn = document.getElementById('mxBoardBtn');
  const boardModal = document.getElementById('mxBoardModal');
  const boardCloseBtn = document.getElementById('mxBoardCloseBtn');
  const hudBoardList = document.getElementById('mxHudBoardList');
  const camBtn = document.getElementById('mxCamBtn');
  const muteBtn = document.getElementById('mxMuteBtn');
  const exitBtn = document.getElementById('mxExitBtn');
  const gameOverEl = document.getElementById('mxGameOver');
  const finalScoreEl = document.getElementById('mxFinalScore');
  const finalBestEl = document.getElementById('mxFinalBest');
  const finalKillsEl = document.getElementById('mxFinalKills');
  const saveForm = document.getElementById('mxSaveForm');
  const nickInput = document.getElementById('mxNickInput');
  const saveBtn = document.getElementById('mxSaveBtn');
  const saveStatusEl = document.getElementById('mxSaveStatus');
  const overBoardList = document.getElementById('mxOverBoardList');
  const restartBtn = document.getElementById('mxRestartBtn');
  const backBtn = document.getElementById('mxBackBtn');
  const pauseModal = document.getElementById('mxPauseModal');
  const resumeBtn = document.getElementById('mxResumeBtn');
  const pauseExitBtn = document.getElementById('mxPauseExitBtn');
  const touchFocusBtn = document.getElementById('mxTouchFocus');
  const touchEmpBtn = document.getElementById('mxTouchEmp');

  if (!launchBtn || !overlay || !rainCanvas || !webglCanvas) return;

  const rainCtx = rainCanvas.getContext('2d');
  const BEST_KEY = 'ttx_v3_matrix_best';
  const NICK_KEY = 'ttx_v3_matrix_nick';
  const LOCAL_BOARD_KEY = 'ttx_v3_matrix_board';
  const PROFILE_KEY = 'ttx_v3_matrix_profile_v1';

  function clamp(v, min, max) {
    return Math.min(max, Math.max(min, v));
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /* ---------- Hangar / Shop Catalog & Persistent Player Profile ---------- */
  const SHOP_CATALOG = {
    ships: [
      { id: 'vector', name: 'Вектор-01', price: 0, maxShields: 3, fireMult: 1.0, wingSpan: 1.75, desc: 'Сбалансированный матричный перехватчик. 3 щита.' },
      { id: 'phantom', name: 'Фантом-X', price: 650, maxShields: 3, fireMult: 0.8, wingSpan: 1.55, desc: 'Лёгкий двухкилевой истребитель. +25% скорострельность.' },
      { id: 'valkyrie', name: 'Валькирия-Z', price: 1500, maxShields: 4, fireMult: 0.9, wingSpan: 2.05, desc: 'Тяжёлый штурмовик с 4 двигателями. 4 щита, +10% огонь.' },
    ],
    weapons: [
      { id: 'twin', name: 'Двойной лазер', price: 0, desc: 'Классические парные импульсы с быстрой перезарядкой.' },
      { id: 'plasma', name: 'Плазма-пушка', price: 500, desc: 'Крупные сгустки плазмы с двойным уроном по броне и боссам.' },
      { id: 'spread', name: 'Веерный залп', price: 1100, desc: '3 луча веером (в Овердрайве — 5 лучей по широкому сектору).' },
    ],
    drones: [
      { id: 'drone_left', name: 'Дрон-защитник', price: 750, desc: 'Парит слева от корабля и сам сбивает ближайших врагов и сферы.' },
      { id: 'turret_right', name: 'Турель-перехватчик', price: 1200, desc: 'Парит справа и ведёт быстрый огонь золотыми импульсами.' },
    ],
    skins: [
      { id: 'matrix', name: 'Неон Матрицы', price: 0, wire: 0x00ff76, hull: 0x05180d, laser: 0x00ff88, spark: 0x00ff76, desc: 'Классический изумрудный код Матрицы.' },
      { id: 'frost', name: 'Ледяная Звезда', price: 400, wire: 0x7ce8ff, hull: 0x071828, laser: 0x8ef2ff, spark: 0xb8f6ff, desc: 'Зимний кристаллический корпус и морозные вспышки.' },
      { id: 'newyear', name: 'Новогоднее Золото', price: 600, wire: 0xffe066, hull: 0x260912, laser: 0xffd24c, spark: 0xffe885, desc: 'Праздничный рубиново-золотой корпус со звёздными искрами.' },
      { id: 'amethyst', name: 'Кибер-Аметист', price: 500, wire: 0xc88cff, hull: 0x160a28, laser: 0xd9a8ff, spark: 0xe2b8ff, desc: 'Неоновый фиолетово-лавандовый стиль метавселенной.' },
    ],
  };

  function loadProfile() {
    const def = {
      credits: 200,
      owned: { ships: ['vector'], weapons: ['twin'], drones: [], skins: ['matrix'] },
      ship: 'vector',
      weapon: 'twin',
      skin: 'matrix',
    };
    try {
      const saved = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null');
      if (saved && typeof saved === 'object') {
        return {
          credits: Math.max(0, Number(saved.credits) || 0),
          owned: {
            ships: Array.isArray(saved.owned?.ships) ? saved.owned.ships : ['vector'],
            weapons: Array.isArray(saved.owned?.weapons) ? saved.owned.weapons : ['twin'],
            drones: Array.isArray(saved.owned?.drones) ? saved.owned.drones : [],
            skins: Array.isArray(saved.owned?.skins) ? saved.owned.skins : ['matrix'],
          },
          ship: saved.ship || 'vector',
          weapon: saved.weapon || 'twin',
          skin: saved.skin || 'matrix',
        };
      }
    } catch {}
    return def;
  }

  const profile = loadProfile();
  function saveProfile() {
    try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch {}
  }

  function getShipSpec() {
    return SHOP_CATALOG.ships.find((s) => s.id === profile.ship) || SHOP_CATALOG.ships[0];
  }
  function getSkinSpec() {
    return SHOP_CATALOG.skins.find((s) => s.id === profile.skin) || SHOP_CATALOG.skins[0];
  }

  /* ---------- Server Leaderboard API ---------- */
  function getScoresEndpoint() {
    return '/api/scores';
  }

  function readLocalBoard() {
    try {
      const raw = JSON.parse(localStorage.getItem(LOCAL_BOARD_KEY) || '[]');
      return Array.isArray(raw) ? raw : [];
    } catch { return []; }
  }

  function writeLocalBoard(list) {
    try { localStorage.setItem(LOCAL_BOARD_KEY, JSON.stringify(list.slice(0, 15))); } catch {}
  }

  async function fetchLeaderboard() {
    const endpoint = getScoresEndpoint();
    if (endpoint) {
      try {
        const res = await fetch(endpoint, { method: 'GET' });
        const data = await res.json();
        if (data && data.ok && Array.isArray(data.scores)) {
          writeLocalBoard(data.scores);
          return data.scores;
        }
      } catch {}
    }
    return readLocalBoard();
  }

  async function submitLeaderboardScore(nickname, score, kills, wave) {
    const endpoint = getScoresEndpoint();
    if (endpoint) {
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nickname, score, kills, wave }),
        });
        const data = await res.json();
        if (data && data.ok && Array.isArray(data.scores)) {
          writeLocalBoard(data.scores);
          return { ok: true, id: data.id, rank: data.rank, scores: data.scores };
        }
      } catch {}
    }
    const list = readLocalBoard();
    const id = Date.now();
    list.push({ id, nickname, score, kills, wave });
    list.sort((a, b) => b.score - a.score || b.kills - a.kills);
    const trimmed = list.slice(0, 15);
    writeLocalBoard(trimmed);
    return { ok: true, id, rank: trimmed.findIndex((r) => r.id === id) + 1 || trimmed.length, scores: trimmed };
  }

  function renderBoard(container, scores, highlightId = null) {
    if (!container) return;
    if (!scores || !scores.length) {
      container.innerHTML = '<div class="mx-board__empty">Пока нет записей. Стань первым в рейтинге.</div>';
      return;
    }
    const rows = scores.slice(0, 10).map((r, i) => {
      const cls = highlightId && r.id === highlightId ? ' class="is-me"' : '';
      return `<tr${cls}><td>#${i + 1}</td><td>${escapeHtml(r.nickname || 'Пилот')}</td><td>${Number(r.score || 0).toLocaleString('ru-RU')}</td><td>${r.kills || 0}</td><td>В${r.wave || 1}</td></tr>`;
    }).join('');
    container.innerHTML = `<table><thead><tr><th>#</th><th>Пилот</th><th>Счёт</th><th>Цели</th><th>Волна</th></tr></thead><tbody>${rows}</tbody></table>`;
  }

  /* ---------- Procedural Web Audio Synth ---------- */
  let audioCtx = null;
  let muted = false;

  function ensureAudio() {
    if (muted) return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function playSound(type) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'laser') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(780, now);
      osc.frequency.exponentialRampToValueAtTime(185, now + 0.08);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      osc.start(now); osc.stop(now + 0.09);
    } else if (type === 'boom') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(32, now + 0.22);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now); osc.stop(now + 0.23);
    } else if (type === 'emp') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.55);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
      osc.start(now); osc.stop(now + 0.58);
    } else if (type === 'power') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(460, now);
      osc.frequency.exponentialRampToValueAtTime(1120, now + 0.2);
      gain.gain.setValueAtTime(0.085, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now); osc.stop(now + 0.23);
    } else if (type === 'hit') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(125, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.26);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.start(now); osc.stop(now + 0.27);
    }
  }

  /* ---------- Lazy-Initialized Three.js + Matrix Rain Engine ---------- */
  let initialized = false;
  let running = false;
  let paused = false;
  let rafId = 0;

  let renderer, scene, camera;
  let shipGroup, shieldBubbleMesh, engineGlows = [];
  let droneLeftMesh = null, turretRightMesh = null;
  let starField, starGeo, snowField, snowGeo, gridFloor, gridCeil;
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const aimPoint = new THREE.Vector3(0, 0, -55);
  const upAxis = new THREE.Vector3(0, 0, -1);

  const GLYPHS = '01アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲンTTX*❄';
  let rainCols = [];
  let rainFontSize = 15;
  let viewW = window.innerWidth;
  let viewH = window.innerHeight;

  const game = {
    score: 0,
    best: Number(localStorage.getItem(BEST_KEY) || 0),
    kills: 0,
    combo: 1,
    comboTimer: 0,
    wave: 1,
    shields: 3,
    maxShields: 3,
    bubbleHits: 0,
    emp: 40,
    focus: 100,
    focusExhausted: false, // Prevents Shift jitter at 0%
    slowMo: false,
    timeScale: 1.0,        // Smoothly lerped timeScale
    curFov: 63,
    overdrive: 0,
    credits2x: 0,
    invuln: 0,
    shake: 0,
    firstPerson: false,
    over: false,
    scoreSaved: false,
    fireCooldown: 0,
    droneCooldownL: 0.4,
    droneCooldownR: 0.25,
    spawnTimer: 0.35,
    capsuleTimer: 9.0,
    elapsed: 0,
    shipX: 0,
    shipY: 0,
    shipRoll: 0,
    targetX: 0,
    targetY: 0,
    firing: false,
    shiftHeld: false,
    spaceHeld: false,
    pointerX: window.innerWidth * 0.5,
    pointerY: window.innerHeight * 0.5,
    lockedTarget: null,
    bossSpawnedWave: 0,
  };

  const lasers = [];
  const enemyShots = [];
  const targets = [];
  const capsules = [];
  const debris = [];
  const empRings = [];
  let boss = null;
  let toastTimeout = 0;

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-show');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toastEl.classList.remove('is-show'), 1500);
  }

  function updateHUD() {
    if (scoreEl) scoreEl.textContent = String(game.score);
    if (creditsEl) creditsEl.textContent = `${profile.credits} ₡`;
    if (shopCreditsEl) shopCreditsEl.textContent = `${profile.credits} ₡`;
    if (comboEl) comboEl.textContent = `x${game.combo}`;
    if (waveEl) waveEl.textContent = String(game.wave);
    if (bestEl) bestEl.textContent = String(game.best);
    if (shieldsEl) {
      while (shieldsEl.children.length < game.maxShields) shieldsEl.appendChild(document.createElement('i'));
      while (shieldsEl.children.length > game.maxShields) shieldsEl.lastElementChild.remove();
      Array.from(shieldsEl.children).forEach((b, idx) => b.classList.toggle('is-lost', idx >= game.shields));
    }
    if (empBarEl) {
      empBarEl.style.width = `${clamp(game.emp, 0, 100).toFixed(0)}%`;
      empBarEl.parentElement.classList.toggle('is-ready', game.emp >= 100);
    }
    if (touchEmpBtn) {
      touchEmpBtn.classList.toggle('is-ready', game.emp >= 100);
    }
    if (focusBarEl) {
      focusBarEl.style.width = `${clamp(game.focus, 0, 100).toFixed(0)}%`;
    }
    if (bossBarEl && bossFillEl) {
      if (boss) {
        bossBarEl.hidden = false;
        if (bossNameEl) bossNameEl.textContent = boss.name;
        bossFillEl.style.width = `${clamp((boss.hp / boss.maxHp) * 100, 0, 100).toFixed(1)}%`;
      } else {
        bossBarEl.hidden = true;
      }
    }
  }

  function resizeGame() {
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    rainCanvas.width = Math.floor(viewW * dpr);
    rainCanvas.height = Math.floor(viewH * dpr);
    rainCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    rainCtx.fillStyle = '#010804';
    rainCtx.fillRect(0, 0, viewW, viewH);

    rainFontSize = viewW < 640 ? 13 : 15;
    const colCount = Math.ceil(viewW / rainFontSize);
    rainCols = Array.from({ length: colCount }, () => ({
      y: Math.random() * -40,
      speed: 0.45 + Math.random() * 0.95,
    }));

    if (renderer && camera) {
      renderer.setSize(viewW, viewH, false);
      renderer.setPixelRatio(dpr);
      camera.aspect = viewW / Math.max(1, viewH);
      camera.updateProjectionMatrix();
    }
  }

  /* ---------- Dynamic 3D Ship, Shield Dome & Autonomous Wing Drones ---------- */
  function rebuildShipMeshes() {
    if (!scene) return;
    if (shipGroup) scene.remove(shipGroup);
    if (droneLeftMesh) { scene.remove(droneLeftMesh); droneLeftMesh = null; }
    if (turretRightMesh) { scene.remove(turretRightMesh); turretRightMesh = null; }

    const spec = getShipSpec();
    const skin = getSkinSpec();
    game.maxShields = spec.maxShields;
    game.shields = Math.min(game.shields, game.maxShields);

    const g = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({
      color: skin.hull,
      emissive: skin.wire,
      emissiveIntensity: 0.22,
      metalness: 0.68,
      roughness: 0.24,
    });
    const wireMat = new THREE.LineBasicMaterial({ color: skin.wire });
    const engMat = new THREE.MeshBasicMaterial({ color: skin.laser, transparent: true, opacity: 0.88 });
    engineGlows = [];

    if (spec.id === 'phantom') {
      // Twin-boom sleek interceptor
      const nose = new THREE.ConeGeometry(0.32, 2.5, 5);
      nose.rotateX(-Math.PI / 2);
      g.add(new THREE.Mesh(nose, hullMat), new THREE.LineSegments(new THREE.EdgesGeometry(nose), wireMat));
      for (const sx of [-0.72, 0.72]) {
        const pod = new THREE.BoxGeometry(0.24, 0.2, 1.85);
        pod.translate(sx, -0.05, 0.25);
        g.add(new THREE.Mesh(pod, hullMat), new THREE.LineSegments(new THREE.EdgesGeometry(pod), wireMat));
        const eng = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.75, 6).rotateX(Math.PI / 2), engMat);
        eng.position.set(sx, -0.05, 1.45);
        g.add(eng);
        engineGlows.push(eng);
      }
      const wing = new THREE.BoxGeometry(3.1, 0.06, 0.55);
      wing.translate(0, -0.04, 0.35);
      g.add(new THREE.Mesh(wing, hullMat), new THREE.LineSegments(new THREE.EdgesGeometry(wing), wireMat));
    } else if (spec.id === 'valkyrie') {
      // Heavy 4-engine assault cruiser
      const body = new THREE.BoxGeometry(0.95, 0.42, 2.35);
      g.add(new THREE.Mesh(body, hullMat), new THREE.LineSegments(new THREE.EdgesGeometry(body), wireMat));
      const wing = new THREE.BoxGeometry(4.1, 0.1, 0.9);
      wing.translate(0, -0.04, 0.2);
      g.add(new THREE.Mesh(wing, hullMat), new THREE.LineSegments(new THREE.EdgesGeometry(wing), wireMat));
      for (const sx of [-1.25, -0.55, 0.55, 1.25]) {
        const eng = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.7, 6).rotateX(Math.PI / 2), engMat);
        eng.position.set(sx, -0.04, 1.38);
        g.add(eng);
        engineGlows.push(eng);
      }
    } else {
      // Vector-01 classic delta Matrix fighter
      const bodyGeo = new THREE.ConeGeometry(0.42, 2.2, 6);
      bodyGeo.rotateX(-Math.PI / 2);
      g.add(new THREE.Mesh(bodyGeo, hullMat), new THREE.LineSegments(new THREE.EdgesGeometry(bodyGeo), wireMat));

      const wingShape = new THREE.Shape();
      wingShape.moveTo(0, 0.55);
      wingShape.lineTo(1.75, -0.75);
      wingShape.lineTo(1.45, -1.05);
      wingShape.lineTo(0, -0.55);
      wingShape.lineTo(-1.45, -1.05);
      wingShape.lineTo(-1.75, -0.75);
      wingShape.closePath();

      const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.08, bevelEnabled: false });
      wingGeo.rotateX(Math.PI / 2);
      wingGeo.translate(0, -0.02, 0.1);
      g.add(new THREE.Mesh(wingGeo, hullMat), new THREE.LineSegments(new THREE.EdgesGeometry(wingGeo), wireMat));

      for (const sx of [-0.34, 0.34]) {
        const eng = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.7, 6).rotateX(Math.PI / 2), engMat);
        eng.position.set(sx, -0.02, 1.25);
        g.add(eng);
        engineGlows.push(eng);
      }
    }

    // Glowing cockpit
    const cockpitGeo = new THREE.OctahedronGeometry(0.24, 0);
    cockpitGeo.scale(0.85, 0.55, 1.8);
    cockpitGeo.translate(0, 0.18, -0.15);
    g.add(new THREE.Mesh(cockpitGeo, new THREE.MeshBasicMaterial({ color: 0xb8ffe0, wireframe: true })));

    // Energy Shield 3D Bubble (visible when bubbleHits > 0)
    shieldBubbleMesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(spec.wingSpan + 0.35, 1),
      new THREE.MeshBasicMaterial({ color: 0x62e6ff, wireframe: true, transparent: true, opacity: 0.35 })
    );
    shieldBubbleMesh.visible = game.bubbleHits > 0;
    g.add(shieldBubbleMesh);

    shipGroup = g;
    scene.add(shipGroup);

    // Autonomous Left Defense Drone
    if (profile.owned.drones.includes('drone_left')) {
      const dg = new THREE.Group();
      const dGeo = new THREE.OctahedronGeometry(0.32, 0);
      dg.add(new THREE.Mesh(dGeo, new THREE.MeshBasicMaterial({ color: 0x26ffd8, wireframe: true })));
      dg.add(new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.03, 6, 18), new THREE.MeshBasicMaterial({ color: 0x00ff76 })));
      scene.add(dg);
      droneLeftMesh = dg;
    }

    // Autonomous Right Interceptor Turret
    if (profile.owned.drones.includes('turret_right')) {
      const tg = new THREE.Group();
      const tGeo = new THREE.BoxGeometry(0.42, 0.42, 0.55);
      tg.add(new THREE.Mesh(tGeo, new THREE.MeshBasicMaterial({ color: 0xffe066, wireframe: true })));
      tg.add(new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.03, 6, 18), new THREE.MeshBasicMaterial({ color: 0xffd24c })));
      scene.add(tg);
      turretRightMesh = tg;
    }
  }

  function initThree() {
    if (initialized) return;
    initialized = true;

    renderer = new THREE.WebGLRenderer({
      canvas: webglCanvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x010a06, 0.0135);

    camera = new THREE.PerspectiveCamera(63, viewW / Math.max(1, viewH), 0.1, 175);
    camera.position.set(0, 2.1, 7.2);

    scene.add(new THREE.AmbientLight(0x70ffb8, 0.78));
    const dir = new THREE.DirectionalLight(0xd8ffee, 1.45);
    dir.position.set(4, 10, 6);
    scene.add(dir);

    // Matrix green starfield
    const count = 820;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3]     = (Math.random() - 0.5) * 62;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 34;
      pos[i * 3 + 2] = -Math.random() * 130;
    }
    starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    starField = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0x3eff96, size: 0.21, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    scene.add(starField);

    // Winter 3D Snowflakes drifting through Matrix space
    const snowCount = 260;
    const sPos = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      sPos[i * 3]     = (Math.random() - 0.5) * 44;
      sPos[i * 3 + 1] = (Math.random() - 0.5) * 26;
      sPos[i * 3 + 2] = -Math.random() * 110;
    }
    snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    snowField = new THREE.Points(
      snowGeo,
      new THREE.PointsMaterial({ color: 0xdff6ff, size: 0.26, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    scene.add(snowField);

    gridFloor = new THREE.GridHelper(130, 52, 0x00ff76, 0x064622);
    gridFloor.position.set(0, -6.5, -52);
    gridFloor.material.transparent = true;
    gridFloor.material.opacity = 0.4;
    scene.add(gridFloor);

    gridCeil = new THREE.GridHelper(130, 52, 0x56d8ff, 0x043228);
    gridCeil.position.set(0, 7.5, -52);
    gridCeil.material.transparent = true;
    gridCeil.material.opacity = 0.2;
    scene.add(gridCeil);

    rebuildShipMeshes();
    resizeGame();
  }

  /* ---------- Accurate Wing + Fuselage Collision Check (Fixes Bug 2b!) ---------- */
  function hitsShip(tx, ty, tr) {
    const spec = getShipSpec();
    const dx = tx - game.shipX;
    const dy = ty - game.shipY;
    // Rotate relative vector into ship's local rolled coordinate space
    const c = Math.cos(-game.shipRoll);
    const s = Math.sin(-game.shipRoll);
    const lx = dx * c - dy * s;
    const ly = dx * s + dy * c;

    // Central fuselage box
    const hitBody = Math.abs(lx) < 0.58 + tr && Math.abs(ly) < 0.52 + tr;
    // Full wing span box (matches real visual wings!)
    const hitWing = Math.abs(lx) < spec.wingSpan + tr * 0.88 && Math.abs(ly) < 0.34 + tr * 0.78;
    return hitBody || hitWing;
  }

  function damagePlayer(msg) {
    if (game.invuln > 0 || game.over) return;
    if (game.bubbleHits > 0) {
      game.bubbleHits -= 1;
      game.invuln = 0.7;
      game.shake = 0.5;
      if (shieldBubbleMesh) shieldBubbleMesh.visible = game.bubbleHits > 0;
      playSound('power');
      showToast(game.bubbleHits > 0 ? 'ЭНЕРГО-ЩИТ ПОГЛОТИЛ УДАР' : 'ЭНЕРГО-ЩИТ РАЗРЯЖЕН');
      return;
    }
    game.shields -= 1;
    game.combo = 1;
    game.invuln = 1.35;
    game.shake = 1.0;
    playSound('hit');
    showToast(game.shields > 0 ? msg : 'ЩИТ РАЗРУШЕН');
    if (game.shields <= 0) triggerGameOver();
    updateHUD();
  }

  /* ---------- Wave-Progressive Enemies (7 Types) & 3 Unique Bosses ---------- */
  function createAsteroidGeo(radius) {
    const geo = new THREE.IcosahedronGeometry(radius, 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const j = 0.78 + Math.random() * 0.42;
      pos.setXYZ(i, pos.getX(i) * j, pos.getY(i) * j, pos.getZ(i) * j);
    }
    geo.computeVertexNormals();
    return geo;
  }

  function spawnTarget(overrideKind = null, customPos = null) {
    // Unlock richer enemy roster as waves progress!
    const pool = ['asteroid', 'debris'];
    if (game.wave >= 2) pool.push('comet', 'drone');
    if (game.wave >= 4) pool.push('mine', 'splitter');
    if (game.wave >= 5) pool.push('sniper', 'drone');

    const kind = overrideKind || pool[Math.floor(Math.random() * pool.length)];
    const g = new THREE.Group();
    let hp = 2, radius = 1.05, points = 100, credits = 18;
    let speed = 22 + game.wave * 2.2;
    let vx = (Math.random() - 0.5) * 2.2, vy = (Math.random() - 0.5) * 1.4;
    let color = 0x00ff76;
    let canShoot = false, fireTimer = 1.5 + Math.random() * 1.2;

    if (kind === 'comet') {
      hp = 1; radius = 0.8; points = 250; credits = 35;
      speed = 35 + game.wave * 3.0;
      vx = (Math.random() - 0.5) * 7.5; vy = (Math.random() - 0.5) * 3.8;
      color = 0x7ce8ff;
      g.add(new THREE.Mesh(new THREE.DodecahedronGeometry(radius, 0), new THREE.MeshBasicMaterial({ color: 0xb8f6ff })));
      const tail = new THREE.ConeGeometry(radius * 0.9, 6.4, 7).rotateX(Math.PI / 2).translate(0, 0, -3.2);
      g.add(new THREE.Mesh(tail, new THREE.MeshBasicMaterial({ color: 0x5ce6ff, transparent: true, opacity: 0.36, wireframe: true })));
    } else if (kind === 'drone') {
      hp = 2 + Math.floor(game.wave / 4); radius = 1.0; points = 220; credits = 32;
      speed = 19 + game.wave * 1.8; color = 0xff5c8a; canShoot = true;
      const body = new THREE.OctahedronGeometry(0.75, 0);
      const wings = new THREE.BoxGeometry(2.1, 0.14, 0.55);
      g.add(new THREE.Mesh(body, new THREE.MeshStandardMaterial({ color: 0x260814, emissive: 0x5c0c24 })));
      g.add(new THREE.LineSegments(new THREE.EdgesGeometry(body), new THREE.LineBasicMaterial({ color: 0xff5c8a })));
      g.add(new THREE.LineSegments(new THREE.EdgesGeometry(wings), new THREE.LineBasicMaterial({ color: 0xff94b2 })));
    } else if (kind === 'mine') {
      hp = 2; radius = 1.05; points = 200; credits = 28;
      speed = 17 + game.wave * 1.6; color = 0xff8c42;
      const core = new THREE.IcosahedronGeometry(0.85, 0);
      g.add(new THREE.Mesh(core, new THREE.MeshBasicMaterial({ color: 0xff5a1f, wireframe: true })));
      g.add(new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.06, 6, 16), new THREE.MeshBasicMaterial({ color: 0xffb347 })));
    } else if (kind === 'splitter') {
      hp = 3; radius = 1.25; points = 260; credits = 38;
      speed = 20 + game.wave * 1.8; color = 0xc88cff;
      const geo = new THREE.OctahedronGeometry(radius, 0);
      g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x1a0b2e, emissive: 0x3e1a6e })));
      g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0xd4a6ff })));
    } else if (kind === 'sniper') {
      hp = 3 + Math.floor(game.wave / 5); radius = 1.05; points = 320; credits = 45;
      speed = 16; color = 0xffe066; canShoot = true; fireTimer = 1.1;
      const geo = new THREE.ConeGeometry(0.75, 2.2, 4).rotateX(Math.PI / 2);
      g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x261d06, emissive: 0x6b4e08 })));
      g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0xffe066 })));
    } else if (kind === 'debris') {
      hp = 2; radius = 1.15; points = 150; credits = 22;
      speed = 24 + game.wave * 2.1; color = 0xffb347;
      const box = new THREE.BoxGeometry(1.55, 0.58, 0.85);
      g.add(new THREE.Mesh(box, new THREE.MeshStandardMaterial({ color: 0x1a1208, metalness: 0.7, roughness: 0.3 })));
      g.add(new THREE.LineSegments(new THREE.EdgesGeometry(box), new THREE.LineBasicMaterial({ color: 0xffb347 })));
      g.add(new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 6, 12), new THREE.MeshBasicMaterial({ color: 0x00ff76, wireframe: true })));
    } else {
      radius = customPos ? 0.65 : 0.95 + Math.random() * 0.72;
      hp = customPos ? 1 : (radius > 1.35 ? 3 : 2);
      points = customPos ? 80 : (radius > 1.35 ? 180 : 100);
      credits = customPos ? 12 : 20;
      const geo = createAsteroidGeo(radius);
      g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x04150a, emissive: 0x00240f, roughness: 0.85 })));
      g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x00ff76 })));
    }

    if (customPos) {
      g.position.copy(customPos);
    } else {
      g.position.set((Math.random() - 0.5) * 20, (Math.random() - 0.5) * 10, -105 - Math.random() * 25);
    }
    scene.add(g);

    targets.push({
      mesh: g, kind, hp, radius, points, credits, speed, vx, vy, color, canShoot, fireTimer,
      phase: Math.random() * Math.PI * 2,
      rx: (Math.random() - 0.5) * 2.2,
      ry: (Math.random() - 0.5) * 2.2,
    });
  }

  /* ---------- 5 Effect Capsules (Heal, Shield Dome, Overdrive, Credits x2, EMP) ---------- */
  function spawnCapsule(pos = null) {
    const types = [
      { kind: 'heal', color: 0x00ff88, label: '+1 ЩИТ · РЕМОНТ' },
      { kind: 'bubble', color: 0x5ce6ff, label: 'ЭНЕРГО-ЩИТ (2 УДАРА)' },
      { kind: 'overdrive', color: 0xffe066, label: 'ОВЕРДРАЙВ · 8 СЕК' },
      { kind: 'credits2x', color: 0xc88cff, label: 'КРЕДИТЫ x2 · 10 СЕК' },
      { kind: 'emp', color: 0x26ffd8, label: 'ЗАРЯД EMP +55%' },
    ];
    const spec = types[Math.floor(Math.random() * types.length)];
    const g = new THREE.Group();
    const capGeo = new THREE.CapsuleGeometry(0.42, 0.65, 6, 12);
    g.add(new THREE.Mesh(capGeo, new THREE.MeshBasicMaterial({ color: spec.color, transparent: true, opacity: 0.35 })));
    g.add(new THREE.LineSegments(new THREE.EdgesGeometry(capGeo), new THREE.LineBasicMaterial({ color: spec.color })));
    g.add(new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.05, 6, 20), new THREE.MeshBasicMaterial({ color: 0xffffff })));

    if (pos) g.position.copy(pos);
    else g.position.set((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 8, -95);
    scene.add(g);
    capsules.push({ mesh: g, ...spec, speed: 18, radius: 0.95 });
  }

  function applyCapsule(cap) {
    playSound('power');
    showToast(cap.label);
    if (cap.kind === 'heal') {
      game.shields = Math.min(game.maxShields, game.shields + 1);
    } else if (cap.kind === 'bubble') {
      game.bubbleHits = 2;
      if (shieldBubbleMesh) shieldBubbleMesh.visible = true;
    } else if (cap.kind === 'overdrive') {
      game.overdrive = 8.0;
    } else if (cap.kind === 'credits2x') {
      game.credits2x = 10.0;
    } else if (cap.kind === 'emp') {
      game.emp = Math.min(100, game.emp + 55);
    }
    updateHUD();
  }

  /* ---------- 3 Distinct Bosses (Every 3 Waves) ---------- */
  function spawnBoss() {
    const bossIndex = Math.floor((game.wave / 3) - 1) % 3;
    const g = new THREE.Group();
    let name, color, ring1, ring2, pattern;

    if (bossIndex === 0) {
      name = 'СТРАЖ МАТРИЦЫ'; color = 0xff4d6d; pattern = 'burst';
      const core = new THREE.OctahedronGeometry(2.3, 1);
      g.add(new THREE.Mesh(core, new THREE.MeshStandardMaterial({ color: 0x22060c, emissive: 0x5c0a18, metalness: 0.7 })));
      g.add(new THREE.LineSegments(new THREE.EdgesGeometry(core), new THREE.LineBasicMaterial({ color })));
      ring1 = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.1, 8, 32), new THREE.MeshBasicMaterial({ color: 0xff758f, wireframe: true }));
      ring2 = new THREE.Mesh(new THREE.TorusGeometry(4.1, 0.08, 8, 32), new THREE.MeshBasicMaterial({ color: 0x00ff76, wireframe: true }));
      ring2.rotation.x = Math.PI * 0.5;
      g.add(ring1, ring2);
    } else if (bossIndex === 1) {
      name = 'АРХИТЕКТОР · ГИПЕРКУБ'; color = 0xffb347; pattern = 'fan';
      const outer = new THREE.BoxGeometry(3.8, 3.8, 3.8);
      const inner = new THREE.BoxGeometry(2.1, 2.1, 2.1);
      g.add(new THREE.Mesh(inner, new THREE.MeshStandardMaterial({ color: 0x261604, emissive: 0x704208 })));
      ring1 = new THREE.LineSegments(new THREE.EdgesGeometry(outer), new THREE.LineBasicMaterial({ color }));
      ring2 = new THREE.LineSegments(new THREE.EdgesGeometry(inner), new THREE.LineBasicMaterial({ color: 0x00ff76 }));
      g.add(ring1, ring2);
    } else {
      name = 'ЛЕВИАФАН ЗИМЫ'; color = 0x7ce8ff; pattern = 'double';
      const core = new THREE.IcosahedronGeometry(2.6, 0);
      g.add(new THREE.Mesh(core, new THREE.MeshStandardMaterial({ color: 0x061b2e, emissive: 0x165578, metalness: 0.8 })));
      g.add(new THREE.LineSegments(new THREE.EdgesGeometry(core), new THREE.LineBasicMaterial({ color: 0xb8f6ff })));
      ring1 = new THREE.Mesh(new THREE.TorusGeometry(3.9, 0.12, 6, 24), new THREE.MeshBasicMaterial({ color: 0x7ce8ff, wireframe: true }));
      ring2 = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.08, 6, 24), new THREE.MeshBasicMaterial({ color: 0xffe066, wireframe: true }));
      ring2.rotation.y = Math.PI * 0.5;
      g.add(ring1, ring2);
    }

    g.position.set(0, 1.2, -98);
    scene.add(g);

    const maxHp = 24 + game.wave * 5;
    boss = { mesh: g, name, color, pattern, ring1, ring2, hp: maxHp, maxHp, radius: 3.3, fireTimer: 1.3, phase: 0 };
    showToast(`БОСС · ${name}`);
    updateHUD();
  }

  /* ---------- 3D Raycast Aiming & Weapon Firing ---------- */
  function computeAimPoint() {
    ndc.x = (game.pointerX / Math.max(1, viewW)) * 2 - 1;
    ndc.y = -((game.pointerY / Math.max(1, viewH)) * 2 - 1);
    raycaster.setFromCamera(ndc, camera);

    let bestTarget = null;
    let bestDist = Infinity;
    const ray = raycaster.ray;
    const tmp = new THREE.Vector3();

    const candidates = boss ? [...targets, ...capsules, { mesh: boss.mesh, radius: boss.radius }] : [...targets, ...capsules];
    for (const c of candidates) {
      if (c.mesh.position.z > -1.5 || c.mesh.position.z < -125) continue;
      ray.closestPointToPoint(c.mesh.position, tmp);
      if (tmp.distanceTo(c.mesh.position) < c.radius + 1.05) {
        const d = camera.position.distanceTo(c.mesh.position);
        if (d < bestDist) { bestDist = d; bestTarget = c; }
      }
    }

    game.lockedTarget = bestTarget;
    if (crosshairEl) crosshairEl.classList.toggle('is-lock', Boolean(bestTarget));
    if (bestTarget) aimPoint.copy(bestTarget.mesh.position);
    else ray.at(62, aimPoint);
  }

  function spawnLaserBolt(startPos, dir, color, damage = 1, size = 0.11, speed = 148) {
    const geo = new THREE.BoxGeometry(size, size, 2.5);
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color }));
    mesh.position.copy(startPos);
    mesh.quaternion.setFromUnitVectors(upAxis, dir);
    scene.add(mesh);
    lasers.push({ mesh, dir, speed, damage });
  }

  function firePlayerWeapons() {
    computeAimPoint();
    const skin = getSkinSpec();
    const weapon = profile.weapon;
    const col = game.overdrive > 0 ? 0xffe066 : skin.laser;

    if (weapon === 'plasma') {
      const start = new THREE.Vector3(game.shipX, game.shipY - 0.1, -1.1);
      const dir = aimPoint.clone().sub(start).normalize();
      spawnLaserBolt(start, dir, col, game.overdrive > 0 ? 3 : 2, 0.24, 132);
      if (game.overdrive > 0) {
        for (const ox of [-0.85, 0.85]) {
          const sp = new THREE.Vector3(game.shipX + ox, game.shipY - 0.1, -1.0);
          spawnLaserBolt(sp, aimPoint.clone().sub(sp).normalize(), col, 1, 0.12, 148);
        }
      }
    } else if (weapon === 'spread') {
      const angles = game.overdrive > 0 ? [-0.14, -0.07, 0, 0.07, 0.14] : [-0.08, 0, 0.08];
      const basePos = new THREE.Vector3(game.shipX, game.shipY - 0.1, -1.0);
      const baseDir = aimPoint.clone().sub(basePos).normalize();
      for (const a of angles) {
        const d = baseDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), a).normalize();
        spawnLaserBolt(basePos, d, col, 1, 0.11, 148);
      }
    } else {
      const offsets = game.overdrive > 0 ? [-0.95, 0, 0.95] : [-0.62, 0.62];
      for (const ox of offsets) {
        const sp = new THREE.Vector3(game.shipX + ox, game.shipY - 0.1, -1.0);
        spawnLaserBolt(sp, aimPoint.clone().sub(sp).normalize(), col, 1, 0.11, 148);
      }
    }
    playSound('laser');
  }

  function fireDroneAtNearest(dronePos, color) {
    let best = null, bestD = Infinity;
    const list = boss ? [...targets, ...enemyShots, boss] : [...targets, ...enemyShots];
    for (const item of list) {
      if (item.mesh.position.z > -2 || item.mesh.position.z < -95) continue;
      const d = dronePos.distanceTo(item.mesh.position);
      if (d < bestD) { bestD = d; best = item; }
    }
    if (!best) return;
    const dir = best.mesh.position.clone().sub(dronePos).normalize();
    spawnLaserBolt(dronePos.clone(), dir, color, 1, 0.09, 155);
  }

  function addCredits(amount) {
    const gain = Math.round(amount * (game.credits2x > 0 ? 2 : 1));
    profile.credits += gain;
    saveProfile();
  }

  function triggerEmpPulse() {
    if (game.over || paused || game.emp < 100) return;
    game.emp = 0;
    game.shake = 0.85;
    playSound('emp');
    showToast('EMP-ИМПУЛЬС МАТРИЦЫ');

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.2, 0.16, 10, 48),
      new THREE.MeshBasicMaterial({ color: 0x00ff88, transparent: true, opacity: 0.95 })
    );
    ring.position.set(game.shipX, game.shipY, -2);
    scene.add(ring);
    empRings.push({ mesh: ring, age: 0, life: 0.65 });

    for (const t of targets) {
      spawnExplosion(t.mesh.position, t.color, 10);
      scene.remove(t.mesh);
      game.kills += 1;
      game.score += t.points * game.combo;
      addCredits(t.credits);
      game.combo = Math.min(10, game.combo + 1);
      game.comboTimer = 3.5;
    }
    targets.length = 0;
    for (const es of enemyShots) scene.remove(es.mesh);
    enemyShots.length = 0;

    if (boss) {
      boss.hp -= 12;
      spawnExplosion(boss.mesh.position, boss.color, 22);
      if (boss.hp <= 0) defeatBoss();
    }
    updateHUD();
  }

  function defeatBoss() {
    if (!boss) return;
    const bPos = boss.mesh.position.clone();
    spawnExplosion(bPos, boss.color, 38);
    scene.remove(boss.mesh);
    boss = null;
    game.score += 1500 * game.combo;
    game.kills += 1;
    addCredits(280);
    game.shields = Math.min(game.maxShields, game.shields + 1);
    game.emp = 100;
    game.shake = 1.0;
    spawnCapsule(bPos);
    playSound('emp');
    showToast('БОСС УНИЧТОЖЕН · +280 ₡');
    updateHUD();
  }

  function spawnExplosion(pos, color, count = 14) {
    const skin = getSkinSpec();
    const geo = new THREE.TetrahedronGeometry(0.24, 0);
    for (let i = 0; i < count; i++) {
      const col = i % 4 === 0 ? 0xffffff : i % 3 === 0 ? skin.spark : color;
      const mat = new THREE.MeshBasicMaterial({ color: col, wireframe: i % 2 === 0, transparent: true, opacity: 1 });
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(pos);
      scene.add(m);
      const speed = 5 + Math.random() * 14;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      debris.push({
        mesh: m,
        vx: Math.sin(phi) * Math.cos(theta) * speed,
        vy: Math.sin(phi) * Math.sin(theta) * speed,
        vz: Math.cos(phi) * speed,
        age: 0,
        life: 0.45 + Math.random() * 0.45,
      });
    }
  }

  function clearEntities() {
    for (const l of lasers) scene.remove(l.mesh);
    for (const es of enemyShots) scene.remove(es.mesh);
    for (const t of targets) scene.remove(t.mesh);
    for (const c of capsules) scene.remove(c.mesh);
    for (const d of debris) scene.remove(d.mesh);
    for (const r of empRings) scene.remove(r.mesh);
    if (boss) scene.remove(boss.mesh);
    lasers.length = 0;
    enemyShots.length = 0;
    targets.length = 0;
    capsules.length = 0;
    debris.length = 0;
    empRings.length = 0;
    boss = null;
  }

  function resetGame() {
    clearEntities();
    const spec = getShipSpec();
    game.score = 0;
    game.kills = 0;
    game.combo = 1;
    game.comboTimer = 0;
    game.wave = 1;
    game.maxShields = spec.maxShields;
    game.shields = spec.maxShields;
    game.bubbleHits = 0;
    game.emp = 40;
    game.focus = 100;
    game.focusExhausted = false;
    game.slowMo = false;
    game.timeScale = 1.0;
    game.overdrive = 0;
    game.credits2x = 0;
    game.invuln = 1.0;
    game.shake = 0;
    game.over = false;
    game.scoreSaved = false;
    game.elapsed = 0;
    game.spawnTimer = 0.25;
    game.capsuleTimer = 8.0;
    game.bossSpawnedWave = 0;
    game.shipX = 0;
    game.shipY = 0;
    game.shipRoll = 0;
    game.targetX = 0;
    game.targetY = 0;
    paused = false;
    if (shieldBubbleMesh) shieldBubbleMesh.visible = false;
    boardModal.hidden = true;
    shopModal.hidden = true;
    if (pauseModal) pauseModal.hidden = true;
    gameOverEl.hidden = true;
    if (saveBtn) saveBtn.disabled = false;
    if (saveStatusEl) saveStatusEl.textContent = '';
    updateHUD();
    showToast('МАТРИЦА АКТИВИРОВАНА · ВОЛНА 1');
  }

  function renderMatrixRain(scale) {
    rainCtx.fillStyle = game.slowMo ? 'rgba(0, 12, 18, 0.14)' : 'rgba(1, 8, 5, 0.14)';
    rainCtx.fillRect(0, 0, viewW, viewH);
    rainCtx.font = `${rainFontSize}px ui-monospace, Consolas, monospace`;

    for (let i = 0; i < rainCols.length; i++) {
      const col = rainCols[i];
      const ch = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      const x = i * rainFontSize;
      const y = col.y * rainFontSize;

      rainCtx.fillStyle = game.slowMo
        ? (Math.random() > 0.88 ? '#E6FFFF' : '#56E8FF')
        : (Math.random() > 0.92 ? '#D8FFF0' : '#00FF76');
      rainCtx.fillText(ch, x, y);

      col.y += col.speed * scale;
      if (y > viewH && Math.random() > 0.975) col.y = Math.random() * -12;
    }
  }

  async function triggerGameOver() {
    game.over = true;
    game.firing = false;
    if (game.score > game.best) {
      game.best = game.score;
      try { localStorage.setItem(BEST_KEY, String(game.best)); } catch {}
    }
    updateHUD();
    finalScoreEl.textContent = String(game.score);
    finalBestEl.textContent = String(game.best);
    finalKillsEl.textContent = String(game.kills);
    if (nickInput && !nickInput.value) nickInput.value = localStorage.getItem(NICK_KEY) || '';
    gameOverEl.hidden = false;
    overBoardList.innerHTML = '<div class="mx-board__empty">Загрузка рейтинга...</div>';
    renderBoard(overBoardList, await fetchLeaderboard());
  }

  /* ---------- Shop UI Rendering & Purchases ---------- */
  let currentShopTab = 'ships';

  function renderShop() {
    if (!shopGridEl) return;
    if (shopCreditsEl) shopCreditsEl.textContent = `${profile.credits} ₡`;
    const items = SHOP_CATALOG[currentShopTab] || [];

    shopGridEl.innerHTML = items.map((item) => {
      const owned = profile.owned[currentShopTab].includes(item.id);
      const equipped = currentShopTab === 'drones'
        ? owned
        : profile[currentShopTab.slice(0, -1)] === item.id;
      let btnLabel = `${item.price} ₡ · Купить`;
      let disabled = '';
      if (equipped) { btnLabel = 'Установлено'; disabled = 'disabled'; }
      else if (owned) { btnLabel = 'Выбрать'; }
      else if (profile.credits < item.price) { disabled = 'disabled'; }

      return `<div class="mx-item${equipped ? ' is-equipped' : ''}">
        <div>
          <div class="mx-item__top"><strong>${item.name}</strong><span class="mx-item__price">${item.price ? item.price + ' ₡' : 'Базовый'}</span></div>
          <p>${item.desc}</p>
        </div>
        <button type="button" class="mx-btn${equipped ? ' mx-btn--primary' : ''}" data-buy-cat="${currentShopTab}" data-buy-id="${item.id}" ${disabled}>${btnLabel}</button>
      </div>`;
    }).join('');
  }

  if (shopTabsEl) {
    shopTabsEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-tab]');
      if (!btn) return;
      currentShopTab = btn.dataset.tab;
      shopTabsEl.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('is-active', b === btn));
      renderShop();
    });
  }

  if (shopGridEl) {
    shopGridEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-buy-id]');
      if (!btn || btn.disabled) return;
      const cat = btn.dataset.buyCat;
      const id = btn.dataset.buyId;
      const item = (SHOP_CATALOG[cat] || []).find((x) => x.id === id);
      if (!item) return;

      const ownedList = profile.owned[cat];
      if (!ownedList.includes(id)) {
        if (profile.credits < item.price) return;
        profile.credits -= item.price;
        ownedList.push(id);
        playSound('power');
      }
      if (cat === 'ships') profile.ship = id;
      else if (cat === 'weapons') profile.weapon = id;
      else if (cat === 'skins') profile.skin = id;

      saveProfile();
      rebuildShipMeshes();
      updateHUD();
      renderShop();
    });
  }

  /* ---------- Main 60fps Loop ---------- */
  let lastFrame = performance.now();

  function tick(now) {
    if (!running) return;
    rafId = requestAnimationFrame(tick);

    const rawDt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    if (paused) return;

    // Smooth Bullet Time with Hysteresis (Fixes Shift Jitter 2a!)
    if (game.focusExhausted && game.focus >= 25) game.focusExhausted = false;
    if (!game.over && game.shiftHeld && !game.focusExhausted && game.focus > 0) {
      game.slowMo = true;
      game.focus = Math.max(0, game.focus - rawDt * 34);
      if (game.focus <= 0) {
        game.focusExhausted = true;
        game.slowMo = false;
      }
    } else {
      game.slowMo = false;
      game.focus = Math.min(100, game.focus + rawDt * 20);
    }

    const targetScale = game.slowMo ? 0.32 : 1.0;
    game.timeScale += (targetScale - game.timeScale) * (1 - Math.exp(-9 * rawDt));
    const dt = rawDt * game.timeScale;

    renderMatrixRain(game.timeScale);

    if (!game.over) {
      game.elapsed += dt;
      const newWave = 1 + Math.floor(game.elapsed / 16);
      if (newWave !== game.wave) {
        game.wave = newWave;
        if (game.wave % 3 === 0 && !boss && game.bossSpawnedWave !== game.wave) {
          game.bossSpawnedWave = game.wave;
          spawnBoss();
        } else {
          const unlocks = {
            2: 'ВОЛНА 2 · КОМЕТЫ И ДРОНЫ',
            4: 'ВОЛНА 4 · МИНЫ И СПЛИТТЕРЫ',
            5: 'ВОЛНА 5 · КРИСТАЛЛЫ-СНАЙПЕРЫ',
          };
          showToast(unlocks[game.wave] || `ВОЛНА ${game.wave} · УСКОРЕНИЕ`);
        }
      }

      if (game.comboTimer > 0) {
        game.comboTimer -= rawDt;
        if (game.comboTimer <= 0) game.combo = 1;
      }
      if (game.overdrive > 0) game.overdrive = Math.max(0, game.overdrive - rawDt);
      if (game.credits2x > 0) game.credits2x = Math.max(0, game.credits2x - rawDt);
      if (game.invuln > 0) game.invuln = Math.max(0, game.invuln - rawDt);

      // Pure Cursor Flight
      const nx = (game.pointerX / Math.max(1, viewW)) * 2 - 1;
      const ny = -((game.pointerY / Math.max(1, viewH)) * 2 - 1);
      game.targetX = clamp(nx * 9.8, -9.4, 9.4);
      game.targetY = clamp(ny * 5.6, -4.6, 5.2);

      const prevX = game.shipX;
      const ease = 1 - Math.exp(-15 * rawDt);
      game.shipX += (game.targetX - game.shipX) * ease;
      game.shipY += (game.targetY - game.shipY) * ease;
      const velX = (game.shipX - prevX) / Math.max(rawDt, 0.008);
      game.shipRoll = clamp(-velX * 0.042, -0.62, 0.62);

      computeAimPoint();

      shipGroup.visible = !game.firstPerson && (game.invuln <= 0 || Math.floor(now / 70) % 2 === 0);
      shipGroup.position.set(game.shipX, game.shipY, 0);
      shipGroup.lookAt(aimPoint);
      shipGroup.rotateZ(game.shipRoll);

      if (shieldBubbleMesh && shieldBubbleMesh.visible) {
        shieldBubbleMesh.rotation.y += rawDt * 1.4;
      }

      const thrustScale = 0.85 + Math.sin(now * 0.03) * 0.25 + (game.slowMo ? 0.55 : 0);
      for (const eng of engineGlows) eng.scale.set(1, 1, thrustScale);

      // Update Autonomous Drones & Auto-Fire
      const spec = getShipSpec();
      if (droneLeftMesh) {
        droneLeftMesh.visible = !game.firstPerson;
        droneLeftMesh.position.set(game.shipX - spec.wingSpan - 0.85, game.shipY + Math.sin(now * 0.004) * 0.35, 0.3);
        droneLeftMesh.rotation.y += rawDt * 2.5;
        game.droneCooldownL -= rawDt;
        if (game.droneCooldownL <= 0) {
          game.droneCooldownL = 0.52;
          fireDroneAtNearest(droneLeftMesh.position, 0x26ffd8);
        }
      }
      if (turretRightMesh) {
        turretRightMesh.visible = !game.firstPerson;
        turretRightMesh.position.set(game.shipX + spec.wingSpan + 0.85, game.shipY + Math.cos(now * 0.004) * 0.35, 0.3);
        turretRightMesh.rotation.z -= rawDt * 2.8;
        game.droneCooldownR -= rawDt;
        if (game.droneCooldownR <= 0) {
          game.droneCooldownR = 0.38;
          fireDroneAtNearest(turretRightMesh.position, 0xffe066);
        }
      }

      // Firing
      game.fireCooldown = Math.max(0, game.fireCooldown - rawDt);
      if ((game.firing || game.spaceHeld) && game.fireCooldown <= 0) {
        firePlayerWeapons();
        game.fireCooldown = (game.overdrive > 0 ? 0.11 : 0.155) * spec.fireMult;
      }

      // Spawning enemies & capsules
      game.spawnTimer -= dt;
      if (game.spawnTimer <= 0) {
        spawnTarget();
        game.spawnTimer = Math.max(0.24, 0.86 - game.wave * 0.055) * (0.75 + Math.random() * 0.5);
      }

      game.capsuleTimer -= rawDt;
      if (game.capsuleTimer <= 0) {
        spawnCapsule();
        game.capsuleTimer = 10 + Math.random() * 6;
      }
    }

    // Smooth Camera FOV & Chase
    game.shake = Math.max(0, game.shake - rawDt * 2.8);
    const shakeX = (Math.random() - 0.5) * game.shake * 0.65;
    const shakeY = (Math.random() - 0.5) * game.shake * 0.65;
    const targetFov = game.firstPerson ? (game.slowMo ? 68 : 74) : (game.slowMo ? 58 : 63);
    game.curFov += (targetFov - game.curFov) * (1 - Math.exp(-8 * rawDt));

    if (game.firstPerson) {
      camera.position.set(game.shipX + shakeX, game.shipY + 0.15 + shakeY, -0.2);
      camera.lookAt(game.shipX * 1.04, game.shipY * 1.04, -55);
    } else {
      camera.position.set(game.shipX * 0.45 + shakeX, game.shipY * 0.4 + 2.1 + shakeY, 7.2);
      camera.lookAt(game.shipX * 0.72, game.shipY * 0.72, -32);
    }
    camera.fov = game.curFov;
    camera.updateProjectionMatrix();

    // Update Starfield, 3D Snowflakes & Cyber-Grids
    const worldSpeed = (38 + game.wave * 3.5) * game.timeScale;
    const sArr = starGeo.attributes.position.array;
    for (let i = 0; i < sArr.length; i += 3) {
      sArr[i + 2] += worldSpeed * rawDt;
      if (sArr[i + 2] > 12) { sArr[i + 2] = -125; sArr[i] = (Math.random() - 0.5) * 62; sArr[i + 1] = (Math.random() - 0.5) * 34; }
    }
    starGeo.attributes.position.needsUpdate = true;

    const snArr = snowGeo.attributes.position.array;
    for (let i = 0; i < snArr.length; i += 3) {
      snArr[i + 2] += (worldSpeed * 0.45) * rawDt;
      snArr[i + 1] -= 2.4 * dt;
      snArr[i] += Math.sin(now * 0.001 + i) * 0.6 * dt;
      if (snArr[i + 2] > 10 || snArr[i + 1] < -14) {
        snArr[i + 2] = -105;
        snArr[i] = (Math.random() - 0.5) * 44;
        snArr[i + 1] = 12 + Math.random() * 8;
      }
    }
    snowGeo.attributes.position.needsUpdate = true;

    const gridScroll = ((now * 0.001 * worldSpeed * 0.4) % 2.5);
    gridFloor.position.z = -52 + gridScroll;
    gridCeil.position.z = -52 + gridScroll;

    // Step Lasers
    for (let i = lasers.length - 1; i >= 0; i--) {
      const l = lasers[i];
      l.mesh.position.addScaledVector(l.dir, l.speed * rawDt);
      if (l.mesh.position.z < -135 || Math.abs(l.mesh.position.x) > 85 || Math.abs(l.mesh.position.y) > 60) {
        scene.remove(l.mesh);
        lasers.splice(i, 1);
      }
    }

    // Step Effect Capsules (collect by flying into them OR shooting them!)
    for (let i = capsules.length - 1; i >= 0; i--) {
      const c = capsules[i];
      c.mesh.position.z += c.speed * dt;
      c.mesh.rotation.y += 2.5 * rawDt;
      c.mesh.rotation.x += 1.4 * rawDt;

      let picked = false;
      for (let j = lasers.length - 1; j >= 0; j--) {
        if (lasers[j].mesh.position.distanceTo(c.mesh.position) < c.radius + 0.65) {
          scene.remove(lasers[j].mesh);
          lasers.splice(j, 1);
          picked = true;
          break;
        }
      }
      if (!picked && !game.over && Math.abs(c.mesh.position.z) < 1.5 && hitsShip(c.mesh.position.x, c.mesh.position.y, c.radius)) {
        picked = true;
      }
      if (picked) {
        spawnExplosion(c.mesh.position, c.color, 14);
        scene.remove(c.mesh);
        capsules.splice(i, 1);
        applyCapsule(c);
        continue;
      }
      if (c.mesh.position.z > 14) {
        scene.remove(c.mesh);
        capsules.splice(i, 1);
      }
    }

    // Step Boss
    if (boss) {
      boss.phase += dt;
      boss.mesh.position.z += ((-32 - boss.mesh.position.z) * Math.min(1, dt * 1.4));
      boss.mesh.position.x = Math.sin(boss.phase * 0.9) * 6.8;
      boss.mesh.position.y = 0.8 + Math.cos(boss.phase * 1.2) * 2.5;
      boss.ring1.rotation.z += dt * 1.6;
      boss.ring2.rotation.y -= dt * 1.9;

      boss.fireTimer -= dt;
      if (!game.over && boss.fireTimer <= 0) {
        boss.fireTimer = Math.max(0.85, 1.75 - game.wave * 0.06);
        const baseDir = new THREE.Vector3(game.shipX, game.shipY, 0).sub(boss.mesh.position).normalize();
        const angles = boss.pattern === 'fan' ? [-0.18, 0, 0.18] : boss.pattern === 'double' ? [-0.09, 0.09] : [0];
        for (const a of angles) {
          const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), new THREE.MeshBasicMaterial({ color: boss.color }));
          orb.position.copy(boss.mesh.position);
          const d = baseDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), a).normalize();
          scene.add(orb);
          enemyShots.push({ mesh: orb, dir: d, speed: 25 + game.wave * 1.4, color: boss.color });
        }
      }

      for (let j = lasers.length - 1; j >= 0; j--) {
        const l = lasers[j];
        if (l.mesh.position.distanceTo(boss.mesh.position) < boss.radius + 0.75) {
          scene.remove(l.mesh);
          lasers.splice(j, 1);
          boss.hp -= l.damage;
          spawnExplosion(l.mesh.position, boss.color, 5);
          if (boss.hp <= 0) { defeatBoss(); break; }
        }
      }
    }

    // Step Enemy Shots
    for (let i = enemyShots.length - 1; i >= 0; i--) {
      const es = enemyShots[i];
      es.mesh.position.addScaledVector(es.dir, es.speed * dt);
      es.mesh.rotation.x += 4 * dt;
      es.mesh.rotation.y += 4 * dt;

      let shotDown = false;
      for (let j = lasers.length - 1; j >= 0; j--) {
        if (lasers[j].mesh.position.distanceTo(es.mesh.position) < 1.15) {
          scene.remove(lasers[j].mesh);
          lasers.splice(j, 1);
          shotDown = true;
          break;
        }
      }
      if (shotDown) {
        spawnExplosion(es.mesh.position, es.color || 0xff4d6d, 8);
        scene.remove(es.mesh);
        enemyShots.splice(i, 1);
        game.score += 50;
        addCredits(6);
        continue;
      }

      if (!game.over && Math.abs(es.mesh.position.z) < 1.4 && hitsShip(es.mesh.position.x, es.mesh.position.y, 0.55)) {
        scene.remove(es.mesh);
        enemyShots.splice(i, 1);
        damagePlayer('ПОПАДАНИЕ ВРАГА');
        continue;
      }

      if (es.mesh.position.z > 12) {
        scene.remove(es.mesh);
        enemyShots.splice(i, 1);
      }
    }

    // Step Targets
    for (let i = targets.length - 1; i >= 0; i--) {
      const t = targets[i];
      t.phase += dt;
      if (t.kind === 'drone') {
        t.mesh.position.x += Math.sin(t.phase * 2.4) * 5.2 * dt;
        t.mesh.position.z += t.speed * dt;
      } else if (t.kind === 'sniper' && t.mesh.position.z > -44) {
        t.mesh.position.z += t.speed * 0.25 * dt;
      } else {
        t.mesh.position.z += t.speed * dt;
        t.mesh.position.x += t.vx * dt;
        t.mesh.position.y += t.vy * dt;
      }
      if (t.kind === 'mine') {
        const pulse = 1 + Math.sin(t.phase * 6) * 0.16;
        t.mesh.scale.setScalar(pulse);
      }
      t.mesh.rotation.x += t.rx * dt;
      t.mesh.rotation.y += t.ry * dt;

      if (t.canShoot && !game.over && t.mesh.position.z < -8 && t.mesh.position.z > -85) {
        t.fireTimer -= dt;
        if (t.fireTimer <= 0) {
          t.fireTimer = t.kind === 'sniper' ? 1.5 : 2.1;
          const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color: t.color }));
          orb.position.copy(t.mesh.position);
          const dir = new THREE.Vector3(game.shipX, game.shipY, 0).sub(t.mesh.position).normalize();
          scene.add(orb);
          enemyShots.push({ mesh: orb, dir, speed: t.kind === 'sniper' ? 36 : 26, color: t.color });
        }
      }

      let destroyed = false;
      for (let j = lasers.length - 1; j >= 0; j--) {
        const l = lasers[j];
        const hitR = t.radius + 0.72;
        if (l.mesh.position.distanceToSquared(t.mesh.position) < hitR * hitR) {
          scene.remove(l.mesh);
          lasers.splice(j, 1);
          t.hp -= l.damage;
          if (t.hp <= 0) { destroyed = true; break; }
          else spawnExplosion(l.mesh.position, t.color, 5);
        }
      }

      if (destroyed) {
        const pos = t.mesh.position.clone();
        spawnExplosion(pos, t.color, t.kind === 'comet' ? 20 : 14);
        scene.remove(t.mesh);
        targets.splice(i, 1);

        if (t.kind === 'splitter') {
          spawnTarget('asteroid', pos.clone().add(new THREE.Vector3(-1.1, 0.3, 0)));
          spawnTarget('asteroid', pos.clone().add(new THREE.Vector3(1.1, -0.3, 0)));
        }
        if (Math.random() < 0.08) spawnCapsule(pos);

        playSound('boom');
        game.emp = Math.min(100, game.emp + (t.kind === 'comet' ? 18 : 11));
        game.kills += 1;
        game.score += t.points * game.combo;
        addCredits(t.credits);
        game.combo = Math.min(10, game.combo + 1);
        game.comboTimer = 3.2;
        game.shake = Math.min(1, game.shake + 0.2);
        continue;
      }

      // Accurate Wing + Fuselage Collision Check
      if (!game.over && Math.abs(t.mesh.position.z) < 1.5 && hitsShip(t.mesh.position.x, t.mesh.position.y, t.radius)) {
        spawnExplosion(t.mesh.position, t.color, 16);
        scene.remove(t.mesh);
        targets.splice(i, 1);
        damagePlayer('СТОЛКНОВЕНИЕ');
        continue;
      }

      if (t.mesh.position.z > 14) {
        scene.remove(t.mesh);
        targets.splice(i, 1);
      }
    }

    // Step EMP Shockwaves
    for (let i = empRings.length - 1; i >= 0; i--) {
      const r = empRings[i];
      r.age += rawDt;
      if (r.age >= r.life) { scene.remove(r.mesh); empRings.splice(i, 1); }
      else {
        const p = r.age / r.life;
        r.mesh.scale.setScalar(1 + p * 22);
        r.mesh.position.z -= rawDt * 45;
        r.mesh.material.opacity = (1 - p) * 0.9;
      }
    }

    // Step Explosion Debris
    for (let i = debris.length - 1; i >= 0; i--) {
      const d = debris[i];
      d.age += rawDt;
      if (d.age >= d.life) { scene.remove(d.mesh); debris.splice(i, 1); }
      else {
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.y += d.vy * dt;
        d.mesh.position.z += d.vz * dt;
        d.mesh.rotation.x += 5 * rawDt;
        d.mesh.rotation.y += 4 * rawDt;
        d.mesh.material.opacity = 1 - d.age / d.life;
      }
    }

    updateHUD();
    renderer.render(scene, camera);
  }

  /* ---------- Modals & Lifecycle ---------- */
  function openMatrixGame() {
    initThree();
    overlay.hidden = false;
    overlay.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-matrix-active');
    requestAnimationFrame(() => overlay.classList.add('is-open'));
    resizeGame();
    resetGame();
    ensureAudio();
    playSound('power');
    running = true;
    lastFrame = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  function closeMatrixGame() {
    running = false;
    paused = false;
    cancelAnimationFrame(rafId);
    game.firing = false;
    game.shiftHeld = false;
    game.spaceHeld = false;
    overlay.classList.remove('is-open');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-matrix-active');
    setTimeout(() => { if (!running) overlay.hidden = true; }, 320);
  }

  function toggleCamera() {
    game.firstPerson = !game.firstPerson;
    camBtn.textContent = game.firstPerson ? '1-е лицо [V]' : '3-е лицо [V]';
    showToast(game.firstPerson ? 'ВИД ИЗ КОКПИТА (1P)' : 'ВИД ОТ 3-ГО ЛИЦА (3P)');
  }

  function toggleMute() {
    muted = !muted;
    muteBtn.textContent = muted ? 'Звук: выкл' : 'Звук: вкл';
  }

  function openShopModal() {
    if (!running) return;
    paused = true;
    boardModal.hidden = true;
    shopModal.hidden = false;
    renderShop();
  }

  function closeShopModal() {
    shopModal.hidden = true;
    if (!game.over) { paused = false; lastFrame = performance.now(); }
  }

  async function openBoardModal() {
    if (!running || game.over) return;
    paused = true;
    shopModal.hidden = true;
    boardModal.hidden = false;
    hudBoardList.innerHTML = '<div class="mx-board__empty">Загрузка рейтинга...</div>';
    renderBoard(hudBoardList, await fetchLeaderboard());
  }

  function closeBoardModal() {
    boardModal.hidden = true;
    paused = false;
    lastFrame = performance.now();
  }

  if (saveForm) {
    saveForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (game.scoreSaved || game.score <= 0) return;
      const nick = (nickInput.value || '').trim().slice(0, 24) || 'Пилот';
      try { localStorage.setItem(NICK_KEY, nick); } catch {}
      saveBtn.disabled = true;
      saveStatusEl.textContent = 'Сохраняем результат...';
      const res = await submitLeaderboardScore(nick, game.score, game.kills, game.wave);
      game.scoreSaved = true;
      saveStatusEl.textContent = `Записано в рейтинг · Ваше место: #${res.rank}`;
      renderBoard(overBoardList, res.scores, res.id);
    });
  }

  function openPauseModal() {
    if (!running || game.over) return;
    paused = true;
    game.firing = false;
    if (pauseModal) pauseModal.hidden = false;
  }

  function closePauseModal() {
    if (pauseModal) pauseModal.hidden = true;
    if (!game.over) {
      paused = false;
      lastFrame = performance.now();
    }
  }

  /* ---------- Event Wiring (Pure Cursor + Space/Shift/E/B/V/Esc) ---------- */
  launchBtn.addEventListener('click', openMatrixGame);
  exitBtn.addEventListener('click', closeMatrixGame);
  backBtn.addEventListener('click', closeMatrixGame);
  if (resumeBtn) resumeBtn.addEventListener('click', closePauseModal);
  if (pauseExitBtn) pauseExitBtn.addEventListener('click', closeMatrixGame);
  restartBtn.addEventListener('click', resetGame);
  camBtn.addEventListener('click', toggleCamera);
  muteBtn.addEventListener('click', toggleMute);
  if (shopBtn) shopBtn.addEventListener('click', openShopModal);
  if (shopCloseBtn) shopCloseBtn.addEventListener('click', closeShopModal);
  if (boardBtn) boardBtn.addEventListener('click', openBoardModal);
  if (boardCloseBtn) boardCloseBtn.addEventListener('click', closeBoardModal);

  window.addEventListener('resize', () => { if (running) resizeGame(); });

  window.addEventListener('keydown', (e) => {
    if (!running) return;
    if (document.activeElement && document.activeElement.tagName === 'INPUT') {
      if (e.code === 'Escape') closeMatrixGame();
      return;
    }
    if (e.code === 'Escape') {
      e.preventDefault();
      if (!shopModal.hidden) { closeShopModal(); return; }
      if (!boardModal.hidden) { closeBoardModal(); return; }
      if (game.over) { closeMatrixGame(); return; }
      if (pauseModal && !pauseModal.hidden) {
        closeMatrixGame(); // 2nd Esc exits
      } else {
        openPauseModal();  // 1st Esc pauses
      }
      return;
    }
    if (e.code === 'KeyB') {
      if (shopModal.hidden) openShopModal();
      else closeShopModal();
      return;
    }
    if (e.code === 'KeyV') { toggleCamera(); return; }
    if (e.code === 'KeyM') { toggleMute(); return; }
    if (e.code === 'KeyE') { triggerEmpPulse(); return; }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { game.shiftHeld = true; return; }
    if (e.code === 'Space') { e.preventDefault(); game.spaceHeld = true; }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') game.shiftHeld = false;
    if (e.code === 'Space') game.spaceHeld = false;
  });

  webglCanvas.addEventListener('contextmenu', (e) => { e.preventDefault(); triggerEmpPulse(); });

  webglCanvas.addEventListener('pointermove', (e) => {
    if (!running) return;
    const yOff = e.pointerType === 'touch' ? -54 : 0;
    game.pointerX = e.clientX;
    game.pointerY = Math.max(40, e.clientY + yOff);
    if (crosshairEl) {
      crosshairEl.style.left = `${game.pointerX}px`;
      crosshairEl.style.top = `${game.pointerY}px`;
    }
  });

  webglCanvas.addEventListener('pointerdown', (e) => {
    if (!running || game.over || paused) return;
    if (e.button === 2) { triggerEmpPulse(); return; }
    const yOff = e.pointerType === 'touch' ? -54 : 0;
    game.pointerX = e.clientX;
    game.pointerY = Math.max(40, e.clientY + yOff);
    game.firing = true;
    ensureAudio();
  });

  window.addEventListener('pointerup', () => { game.firing = false; });
  window.addEventListener('pointercancel', () => { game.firing = false; });

  // Mobile Touch Focus (Hold for Bullet Time) & EMP buttons
  if (touchFocusBtn) {
    const onFocus = (e) => { e.preventDefault(); e.stopPropagation(); game.shiftHeld = true; touchFocusBtn.classList.add('is-held'); };
    const offFocus = (e) => { e.preventDefault(); game.shiftHeld = false; touchFocusBtn.classList.remove('is-held'); };
    touchFocusBtn.addEventListener('pointerdown', onFocus);
    touchFocusBtn.addEventListener('pointerup', offFocus);
    touchFocusBtn.addEventListener('pointercancel', offFocus);
    touchFocusBtn.addEventListener('pointerleave', offFocus);
  }
  if (touchEmpBtn) {
    touchEmpBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      triggerEmpPulse();
    });
  }

  const codeEl = launchBtn.querySelector('.launch-egg__code');
  if (codeEl) {
    const frames = ['01', '10', '11', '0x', '>>'];
    let idx = 0;
    setInterval(() => {
      if (document.visibilityState === 'visible' && !running) {
        idx = (idx + 1) % frames.length;
        codeEl.textContent = frames[idx];
      }
    }, 900);
  }
})();
