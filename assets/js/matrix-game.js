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

  // Тексты игры лежат в словарях сайта (assets/js/i18n/*.js, раздел game)
  const I18N = window.TTX_I18N;
  const T = (key, vars) => (I18N ? I18N.t('game.' + key, vars) : key);
  const LOCALE = (I18N && I18N.locale) || 'ru-RU';
  const itemName = (item) => T(`items.${item.id}.name`);
  const itemDesc = (item) => T(`items.${item.id}.desc`);

  /* ---------- Hangar / Shop Catalog & Persistent Player Profile ---------- */
  const SHOP_CATALOG = {
    ships: [
      { id: 'vector', price: 0, maxShields: 3, fireMult: 1.0, wingSpan: 1.75 },
      { id: 'phantom', price: 650, maxShields: 3, fireMult: 0.8, wingSpan: 1.55 },
      { id: 'valkyrie', price: 1500, maxShields: 4, fireMult: 0.9, wingSpan: 2.05 },
    ],
    weapons: [
      { id: 'twin', price: 0 },
      { id: 'plasma', price: 500 },
      { id: 'spread', price: 1100 },
    ],
    drones: [
      { id: 'drone_left', price: 750 },
      { id: 'turret_right', price: 1200 },
    ],
    skins: [
      { id: 'matrix', price: 0, wire: 0x00ff76, hull: 0x05180d, laser: 0x00ff88, spark: 0x00ff76 },
      { id: 'frost', price: 400, wire: 0x7ce8ff, hull: 0x071828, laser: 0x8ef2ff, spark: 0xb8f6ff },
      { id: 'newyear', price: 600, wire: 0xffe066, hull: 0x260912, laser: 0xffd24c, spark: 0xffe885 },
      { id: 'amethyst', price: 500, wire: 0xc88cff, hull: 0x160a28, laser: 0xd9a8ff, spark: 0xe2b8ff },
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

  /* ---------- Difficulty grows on its own: gentle start, full pressure by wave 8 ---------- */
  const DIFF_EASY = { regen: 22, fighterAt: 30, capBase: -1, capMax: 2, pairWave: 99, fighterGap: 1.6, fTurn: 0.72, fFire: 1.9, fSpread: 0.06, boltSpeed: 70, spawn: 1.25, shower: 1.6, meteorGap: 1.7, assist: 1.5, invuln: 1.4 };
  const DIFF_HARD = { regen: 0, fighterAt: 30, capBase: 1, capMax: 6, pairWave: 3, fighterGap: 1, fTurn: 1, fFire: 1, fSpread: 0, boltSpeed: 90, spawn: 1, shower: 1, meteorGap: 1, assist: 1, invuln: 1 };
  const diffNow = {};
  function D() {
    const t = clamp(((game.elapsed || 0) / 16) / 7, 0, 1);
    for (const k in DIFF_EASY) diffNow[k] = DIFF_EASY[k] + (DIFF_HARD[k] - DIFF_EASY[k]) * t;
    diffNow.regen = t < 1 ? DIFF_EASY.regen + 40 * t : 0;
    diffNow.pairWave = t > 0.4 ? 3 : 99;
    diffNow.shields = 0;
    return diffNow;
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
      container.innerHTML = `<div class="mx-board__empty">${T('board.empty')}</div>`;
      return;
    }
    const rows = scores.slice(0, 10).map((r, i) => {
      const cls = highlightId && r.id === highlightId ? ' class="is-me"' : '';
      return `<tr${cls}><td>#${i + 1}</td><td>${escapeHtml(r.nickname || T('board.pilot'))}</td><td>${Number(r.score || 0).toLocaleString(LOCALE)}</td><td>${r.kills || 0}</td><td>${T('board.waveShort', { n: r.wave || 1 })}</td></tr>`;
    }).join('');
    container.innerHTML = `<table><thead><tr><th>#</th><th>${T('board.pilot')}</th><th>${T('board.score')}</th><th>${T('board.kills')}</th><th>${T('board.wave')}</th></tr></thead><tbody>${rows}</tbody></table>`;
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
    } else if (type === 'missile') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.35);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.start(now); osc.stop(now + 0.42);
    } else if (type === 'enemyLaser') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.1);
      gain.gain.setValueAtTime(0.025, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.start(now); osc.stop(now + 0.12);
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
  let droneLeftMesh = null, turretRightMesh = null, rearTurretMesh = null, rearCam = null;
  let starField, starGeo, snowField, snowGeo, skyGroup;
  let cockpitGroup = null, cockpitScreen = null, cockpitTimer = 0, rearFrame = null;
  const muzzles = [];
  const aimPoint = new THREE.Vector3(0, 0, -55);
  const upAxis = new THREE.Vector3(0, 0, -1);

  /* ---------- Free Flight Model (mouse-aim: the ship chases the aim direction) ---------- */
  const AX_X = new THREE.Vector3(1, 0, 0);
  const AX_Y = new THREE.Vector3(0, 1, 0);
  const AX_Z = new THREE.Vector3(0, 0, 1);
  const SPEED_MIN = 16;
  const SPEED_MAX = 62;
  const STAR_BOX = 150;
  const SNOW_BOX = 72;
  const GATE_R = 6.8;
  const MOUSE_SENS = 0.0021;
  const ship = {
    pos: new THREE.Vector3(),
    quat: new THREE.Quaternion(),
    inv: new THREE.Quaternion(),
    fwd: new THREE.Vector3(0, 0, -1),
    right: new THREE.Vector3(1, 0, 0),
    up: new THREE.Vector3(0, 1, 0),
    vel: new THREE.Vector3(),
    speed: 38,
    throttle: 0.5,
  };
  const aimQ = new THREE.Quaternion();
  const camQ = new THREE.Quaternion();
  const aimDir = new THREE.Vector3(0, 0, -1);
  const input = {
    locked: false, unlockQuiet: false, mdx: 0, mdy: 0, mouseIn: false,
    rollL: false, rollR: false, thrUp: false, thrDown: false, lookBack: false,
    stickId: null, stickOX: 0, stickOY: 0, stickX: 0, stickY: 0, fireId: null,
  };
  const route = { gates: [], heading: new THREE.Vector3(0, 0, -1), last: new THREE.Vector3(), count: 0, passed: 0 };
  const _q = new THREE.Quaternion();
  const _m4 = new THREE.Matrix4();
  const _v1 = new THREE.Vector3();
  const _v2 = new THREE.Vector3();
  const _v3 = new THREE.Vector3();
  const _local = new THREE.Vector3();
  const isCoarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

  // Ship-local -> world point
  function shipPoint(x, y, z, out = new THREE.Vector3()) {
    return out.set(x, y, z).applyQuaternion(ship.quat).add(ship.pos);
  }
  // World point -> ship-local
  function toShipLocal(p, out = _local) {
    return out.copy(p).sub(ship.pos).applyQuaternion(ship.inv);
  }
  function aheadOfShip(p) {
    return _v3.copy(p).sub(ship.pos).dot(ship.fwd);
  }
  // Swept sphere test for fast bolts
  function segHit(a, b, c, r) {
    _v1.subVectors(b, a);
    const len2 = _v1.lengthSq();
    let t = len2 > 0 ? _v2.subVectors(c, a).dot(_v1) / len2 : 0;
    t = clamp(t, 0, 1);
    _v2.copy(a).addScaledVector(_v1, t);
    return _v2.distanceToSquared(c) < r * r;
  }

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
    firing: false,
    shiftHeld: false,
    spaceHeld: false,
    pointerX: window.innerWidth * 0.5,
    pointerY: window.innerHeight * 0.5,
    lockedTarget: null,
    bossSpawnedWave: 0,
    missiles: 6,
    missileCd: 0,
    missileReload: 0,
    missileLock: null,
    fighterTimer: 0,
    satTimer: 0,
    showerTimer: 0,
    planetTimer: 0,
    fightersSeen: false,
    tYaw: 0,
    tPitch: 0,
    rearCd: 0,
  };

  const lasers = [];
  const enemyShots = [];
  const targets = [];
  const capsules = [];
  const debris = [];
  const empRings = [];
  const missiles = [];
  const planets = [];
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
    const bg = rainCtx.createRadialGradient(viewW * 0.5, viewH * 0.45, 0, viewW * 0.5, viewH * 0.45, Math.max(viewW, viewH) * 0.75);
    bg.addColorStop(0, '#04140c');
    bg.addColorStop(1, '#010604');
    rainCtx.fillStyle = bg;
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
    game.maxShields = spec.maxShields + D().shields;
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

    // Gun barrels on the hull (match the weapon)
    const barrelMat = new THREE.MeshStandardMaterial({ color: 0x1a1f24, metalness: 0.9, roughness: 0.3, emissive: skin.wire, emissiveIntensity: 0.12 });
    for (const m of shipMuzzles()) {
      const len = profile.weapon === 'plasma' ? 1.0 : 0.85;
      const rad = profile.weapon === 'plasma' ? 0.09 : 0.05;
      const bg = new THREE.CylinderGeometry(rad, rad * 1.15, len, 8).rotateX(Math.PI / 2);
      const b = new THREE.Mesh(bg, barrelMat);
      b.position.set(m[0], m[1], m[2] + len * 0.5);
      g.add(b);
    }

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

    // Rear turret on the tail (looks back, swivels toward its target)
    rearTurretMesh = null;
    if (hasRearTurret()) {
      const rt = new THREE.Group();
      const tMat = new THREE.MeshStandardMaterial({ color: 0x2a1030, emissive: 0x5c1a6e, metalness: 0.7, roughness: 0.3 });
      const gunMat = new THREE.MeshStandardMaterial({ color: 0x59636b, metalness: 0.9, roughness: 0.3 });
      // Fixed base ring on the hull
      rt.add(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 6, 20).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x8a3a9e })));
      // Yaw part: dome + spinning sensor ring
      const yawG = new THREE.Group();
      yawG.add(new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), tMat));
      const sensor = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.012, 4, 16).rotateX(Math.PI / 2).translate(0, 0.17, 0), new THREE.MeshBasicMaterial({ color: 0xff7ad9 }));
      yawG.add(sensor);
      rt.add(yawG);
      // Pitch part: twin barrels with recoil and muzzle flashes
      const pitchG = new THREE.Group();
      pitchG.position.set(0, 0.26, 0);
      yawG.add(pitchG);
      pitchG.add(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.22), gunMat));
      const barrels = [], flashes = [];
      for (const x of [-0.075, 0.075]) {
        const b = new THREE.Group();
        b.add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.85, 8).rotateX(Math.PI / 2).translate(0, 0, 0.45), gunMat));
        b.add(new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.018, 6, 12).translate(0, 0, 0.88), new THREE.MeshBasicMaterial({ color: 0xff7ad9 })));
        b.position.x = x;
        pitchG.add(b);
        barrels.push(b);
        const f = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffb8ef, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
        f.position.set(x, 0, 0.98);
        pitchG.add(f);
        flashes.push(f);
      }
      rt.position.set(0, 0.28, 0.85);
      rt.userData = { yawG, pitchG, sensor, barrels, flashes };
      g.add(rt);
      rearTurretMesh = rt;
    }

    rebuildCockpit(skin);
  }

  function hasRearTurret() {
    return true;
  }

  // Direction the rear view / manual turret aims at (world space)
  const rearQ = new THREE.Quaternion();
  const rearDir = new THREE.Vector3();
  const turretQ = new THREE.Quaternion();
  function updateRearAim() {
    if (!input.lookBack) {
      game.tYaw *= 0.9;
      game.tPitch *= 0.9;
    }
    // Camera: from the cockpit looking back, tilted down onto the hull, following the turret a little
    rearQ.copy(ship.quat).multiply(_q.setFromAxisAngle(AX_Y, Math.PI + game.tYaw * 0.45))
      .multiply(_q.setFromAxisAngle(AX_X, -0.24 + game.tPitch * 0.45));
    // Turret aim
    turretQ.copy(ship.quat).multiply(_q.setFromAxisAngle(AX_Y, Math.PI + game.tYaw)).multiply(_q.setFromAxisAngle(AX_X, game.tPitch));
    rearDir.set(0, 0, -1).applyQuaternion(turretQ);
    if (input.lookBack) aimTurretMesh(rearDir);
  }

  // Turret animation state: smooth yaw/pitch, recoil and muzzle flash per barrel, idle scan
  const tAnim = { yaw: Math.PI, pitch: 0, tyaw: Math.PI, tpitch: 0, recoil: [0, 0], flash: [0, 0], side: 0, idle: 9, t: 0 };
  function aimTurretMesh(dir) {
    if (!rearTurretMesh) return;
    _v1.copy(dir).applyQuaternion(ship.inv);
    tAnim.tyaw = Math.atan2(_v1.x, _v1.z);
    tAnim.tpitch = -Math.asin(THREE.MathUtils.clamp(_v1.y, -1, 1));
    tAnim.idle = 0;
  }

  function animateRearTurret(rawDt) {
    if (!rearTurretMesh) return;
    const u = rearTurretMesh.userData;
    tAnim.t += rawDt;
    tAnim.idle += rawDt;
    if (!input.lookBack && tAnim.idle > 1.2) {
      // Idle: scan the rear hemisphere
      tAnim.tyaw = Math.PI + Math.sin(tAnim.t * 0.7) * 0.9;
      tAnim.tpitch = -0.12 + Math.sin(tAnim.t * 1.3) * 0.12;
    }
    let dy = tAnim.tyaw - tAnim.yaw;
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    const k = Math.min(1, rawDt * (input.lookBack ? 22 : 10));
    tAnim.yaw += dy * k;
    tAnim.pitch += (tAnim.tpitch - tAnim.pitch) * k;
    u.yawG.rotation.y = tAnim.yaw;
    u.pitchG.rotation.x = tAnim.pitch;
    u.sensor.rotation.y += rawDt * (tAnim.idle < 1.2 ? 9 : 2.5);
    for (let i = 0; i < 2; i++) {
      tAnim.recoil[i] = Math.max(0, tAnim.recoil[i] - rawDt * 4.5);
      tAnim.flash[i] = Math.max(0, tAnim.flash[i] - rawDt * 7);
      u.barrels[i].position.z = -0.2 * tAnim.recoil[i];
      const f = u.flashes[i];
      f.material.opacity = Math.min(1, tAnim.flash[i] * 1.8);
      f.scale.setScalar(0.6 + tAnim.flash[i] * 1.6);
      f.visible = tAnim.flash[i] > 0.01;
    }
  }

  function fireRearTurret(dir) {
    aimTurretMesh(dir);
    tAnim.side ^= 1;
    const i = tAnim.side;
    tAnim.recoil[i] = 1;
    tAnim.flash[i] = 1;
    let start;
    if (rearTurretMesh) {
      shipGroup.updateMatrixWorld(true);
      const u = rearTurretMesh.userData;
      start = u.pitchG.localToWorld(new THREE.Vector3(u.barrels[i].position.x, 0, 1.0));
    } else start = shipPoint(0, 0.38, 1.4);
    spawnLaserBolt(start, dir, 0xff7ad9, 1, 0.1, 150);
  }

  function updateRearTurret(rawDt) {
    if (!hasRearTurret() || game.over) return;
    game.rearCd -= rawDt;
    if (game.rearCd > 0) return;
    if (input.lookBack) {
      // Manual: fire where the turret looks, with a soft lock
      if (!(game.firing || game.spaceHeld)) return;
      let best = null, bestA = 0.1;
      for (const t of targets) {
        _v1.copy(t.mesh.position).sub(ship.pos);
        const d = _v1.length();
        if (d > 140) continue;
        const a = _v1.multiplyScalar(1 / d).angleTo(rearDir);
        if (a < bestA) { bestA = a; best = t; }
      }
      const dir = best
        ? _v2.copy(best.mesh.position).addScaledVector(best.vel || _v3.set(0, 0, 0), best.mesh.position.distanceTo(ship.pos) / 110).sub(ship.pos).normalize().clone()
        : rearDir.clone();
      fireRearTurret(dir);
      game.rearCd = 0.15;
      playSound('laser');
      return;
    }
    // Automatic: nearest threat behind
    let best = null, bestD = 120;
    for (const t of targets) {
      if (aheadOfShip(t.mesh.position) > -3) continue;
      const d = t.mesh.position.distanceTo(ship.pos);
      if (d < bestD) { bestD = d; best = t; }
    }
    if (!best) return;
    const dir = _v2.copy(best.mesh.position).addScaledVector(best.vel || _v3.set(0, 0, 0), bestD / 110).sub(ship.pos).normalize().clone();
    fireRearTurret(dir);
    game.rearCd = 0.34;
  }

  // Muzzle points in ship-local space (third-person bolts start here)
  function shipMuzzles() {
    if (profile.weapon === 'plasma') return [[0, -0.16, -1.35]];
    if (profile.weapon === 'spread') return [[-0.22, -0.12, -1.1], [0, -0.06, -1.25], [0.22, -0.12, -1.1]];
    return [[-0.62, -0.1, -1.0], [0.62, -0.1, -1.0]];
  }

  /* ---------- First-Person Cockpit: canopy frame, dashboard, gun barrels ---------- */
  function strut(a, b, thick, mat) {
    const len = a.distanceTo(b);
    const geo = new THREE.BoxGeometry(thick, thick, len);
    const m = new THREE.Mesh(geo, mat);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.lookAt(b);
    return m;
  }

  function rebuildCockpit(skin) {
    if (!camera) return;
    if (cockpitGroup) camera.remove(cockpitGroup);
    muzzles.length = 0;
    const cg = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x0b1210, metalness: 0.75, roughness: 0.38, emissive: skin.hull, emissiveIntensity: 0.6, fog: false });
    const glowMat = new THREE.MeshBasicMaterial({ color: skin.wire, fog: false });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x050807, metalness: 0.4, roughness: 0.7, fog: false });

    // Canopy frame: two A-pillars, top bow, side rails
    const z = -1.0;
    const pillars = [
      [new THREE.Vector3(-1.3, -0.6, z), new THREE.Vector3(-0.46, 0.66, z - 0.12)],
      [new THREE.Vector3(1.3, -0.6, z), new THREE.Vector3(0.46, 0.66, z - 0.12)],
    ];
    for (const [a, b] of pillars) {
      cg.add(strut(a, b, 0.07, frameMat));
      cg.add(strut(a.clone().add(new THREE.Vector3(0, 0, 0.03)), b.clone().add(new THREE.Vector3(0, 0, 0.03)), 0.012, glowMat));
    }
    cg.add(strut(new THREE.Vector3(-0.46, 0.66, z - 0.12), new THREE.Vector3(0.46, 0.66, z - 0.12), 0.07, frameMat));
    cg.add(strut(new THREE.Vector3(-0.46, 0.64, z - 0.09), new THREE.Vector3(0.46, 0.64, z - 0.09), 0.012, glowMat));
    cg.add(strut(new THREE.Vector3(-0.46, 0.66, z - 0.12), new THREE.Vector3(-0.3, 0.95, 0.2), 0.06, frameMat));
    cg.add(strut(new THREE.Vector3(0.46, 0.66, z - 0.12), new THREE.Vector3(0.3, 0.95, 0.2), 0.06, frameMat));
    cg.add(strut(new THREE.Vector3(-1.3, -0.6, z), new THREE.Vector3(-1.45, -0.5, 0.3), 0.08, frameMat));
    cg.add(strut(new THREE.Vector3(1.3, -0.6, z), new THREE.Vector3(1.45, -0.5, 0.3), 0.08, frameMat));

    // Dashboard with a live display
    const dashShape = new THREE.Shape();
    dashShape.moveTo(-1.6, -1.3);
    dashShape.lineTo(1.6, -1.3);
    dashShape.lineTo(1.3, -0.58);
    dashShape.quadraticCurveTo(0, -0.3, -1.3, -0.58);
    dashShape.closePath();
    const dashGeo = new THREE.ExtrudeGeometry(dashShape, { depth: 0.6, bevelEnabled: false });
    dashGeo.translate(0, 0, -1.6);
    cg.add(new THREE.Mesh(dashGeo, darkMat));
    const rim = new THREE.EdgesGeometry(dashGeo, 30);
    cg.add(new THREE.LineSegments(rim, new THREE.LineBasicMaterial({ color: skin.wire, transparent: true, opacity: 0.55, fog: false })));

    const screenCanvas = document.createElement('canvas');
    screenCanvas.width = 512;
    screenCanvas.height = 128;
    const tex = new THREE.CanvasTexture(screenCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.22), new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: false }));
    screen.position.set(0, -0.56, -0.985);
    cg.add(screen);
    cockpitScreen = { canvas: screenCanvas, ctx: screenCanvas.getContext('2d'), tex, color: '#' + skin.wire.toString(16).padStart(6, '0') };

    // Gun barrels (mounted under the canopy, pointing forward)
    const barrelMat = new THREE.MeshStandardMaterial({ color: 0x59636b, metalness: 0.85, roughness: 0.35, fog: false });
    const gunMat = new THREE.MeshStandardMaterial({ color: 0x1b2126, metalness: 0.7, roughness: 0.45, fog: false });
    const flashMat = new THREE.MeshBasicMaterial({ color: skin.laser, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const layout = profile.weapon === 'plasma'
      ? [{ x: 0, y: -0.36, r: 0.1, len: 1.7 }]
      : profile.weapon === 'spread'
        ? [{ x: -0.98, y: -0.42, r: 0.045, len: 1.8 }, { x: -0.84, y: -0.36, r: 0.045, len: 1.8 }, { x: 0.84, y: -0.36, r: 0.045, len: 1.8 }, { x: 0.98, y: -0.42, r: 0.045, len: 1.8 }]
        : [{ x: -0.9, y: -0.4, r: 0.055, len: 2.1 }, { x: 0.9, y: -0.4, r: 0.055, len: 2.1 }];
    for (const b of layout) {
      const gun = new THREE.Group();
      const housing = new THREE.Mesh(new THREE.BoxGeometry(b.r * 4, b.r * 3.2, 0.55), gunMat);
      housing.position.z = -0.1;
      gun.add(housing);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(b.r, b.r * 1.2, b.len, 10).rotateX(Math.PI / 2), barrelMat);
      barrel.position.z = -0.35 - b.len / 2;
      gun.add(barrel);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(b.r * 1.35, b.r * 0.35, 6, 14), glowMat);
      ring.position.z = -0.35 - b.len;
      gun.add(ring);
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(b.r * 1.5, b.r * 1.5, b.len * 0.3, 10).rotateX(Math.PI / 2), gunMat);
      sleeve.position.z = -0.35 - b.len * 0.15;
      gun.add(sleeve);
      const flash = new THREE.Mesh(new THREE.ConeGeometry(b.r * 2.6, b.r * 9, 8, 1, true).rotateX(-Math.PI / 2), flashMat.clone());
      flash.position.z = -0.35 - b.len - b.r * 4.5;
      flash.visible = false;
      gun.add(flash);
      gun.position.set(b.x, b.y, -0.75);
      gun.rotation.set((0.1 - b.y) / 70, b.x / 70, 0);
      cg.add(gun);
      muzzles.push({ gun, flash, baseZ: -0.75, kick: 0, tip: new THREE.Vector3(0, 0, -0.35 - b.len - 0.1) });
    }

    // Small interior light so the frame reads against space
    const lamp = new THREE.PointLight(0xffffff, 0.6, 4);
    lamp.position.set(0, 0.2, 0.2);
    cg.add(lamp);

    cg.visible = game.firstPerson;
    cockpitGroup = cg;
    camera.add(cg);

    // Rear canopy frame for the turret view
    if (rearFrame) camera.remove(rearFrame);
    const rf = new THREE.Group();
    const rz = -0.9;
    rf.add(strut(new THREE.Vector3(-1.35, -0.75, rz), new THREE.Vector3(-0.6, 0.62, rz - 0.1), 0.06, frameMat));
    rf.add(strut(new THREE.Vector3(1.35, -0.75, rz), new THREE.Vector3(0.6, 0.62, rz - 0.1), 0.06, frameMat));
    rf.add(strut(new THREE.Vector3(-0.6, 0.62, rz - 0.1), new THREE.Vector3(0.6, 0.62, rz - 0.1), 0.06, frameMat));
    rf.add(strut(new THREE.Vector3(-0.6, 0.6, rz - 0.07), new THREE.Vector3(0.6, 0.6, rz - 0.07), 0.012, glowMat));
    rf.add(strut(new THREE.Vector3(-1.35, -0.75, rz + 0.03), new THREE.Vector3(-0.6, 0.62, rz - 0.07), 0.012, glowMat));
    rf.add(strut(new THREE.Vector3(1.35, -0.75, rz + 0.03), new THREE.Vector3(0.6, 0.62, rz - 0.07), 0.012, glowMat));
    rf.visible = false;
    rearFrame = rf;
    camera.add(rf);
  }

  function drawCockpitScreen() {
    if (!cockpitScreen) return;
    const { ctx, tex, color } = cockpitScreen;
    ctx.clearRect(0, 0, 512, 128);
    ctx.fillStyle = 'rgba(2, 14, 8, 0.86)';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, 160, 120);
    ctx.strokeRect(176, 4, 160, 120);
    ctx.strokeRect(348, 4, 160, 120);
    ctx.globalAlpha = 1;
    ctx.fillStyle = color;
    ctx.font = 'bold 18px ui-monospace, Consolas, monospace';
    ctx.fillText(T('hud.speed'), 14, 28);
    ctx.font = 'bold 40px ui-monospace, Consolas, monospace';
    ctx.fillText(String(Math.round(ship.speed * 10)), 14, 76);
    ctx.fillRect(14, 96, 140 * ship.throttle, 14);
    ctx.globalAlpha = 0.3;
    ctx.fillRect(14, 96, 140, 14);
    ctx.globalAlpha = 1;

    // Radar: targets in ship-local XZ plane
    const cx = 256, cy = 64;
    ctx.beginPath(); ctx.arc(cx, cy, 52, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 26, 0, Math.PI * 2); ctx.stroke();
    ctx.fillRect(cx - 2, cy - 2, 4, 4);
    const blip = (p, col, s) => {
      toShipLocal(p, _v1);
      const d = Math.hypot(_v1.x, _v1.z);
      if (d > 140) return;
      ctx.fillStyle = col;
      ctx.fillRect(cx + (_v1.x / 140) * 52 - s / 2, cy + (_v1.z / 140) * 52 - s / 2, s, s);
    };
    for (const t of targets) blip(t.mesh.position, t.kind === 'fighter' ? '#ff9a3d' : '#ff5c8a', t.kind === 'fighter' ? 6 : 4);
    for (const c of capsules) blip(c.mesh.position, '#ffffff', 4);
    const ng = route.gates.find((g) => !g.done);
    if (ng) blip(ng.pos, '#7ce8ff', 7);
    if (boss) blip(boss.mesh.position, '#ffe066', 9);

    ctx.fillStyle = color;
    ctx.font = 'bold 18px ui-monospace, Consolas, monospace';
    ctx.fillText(T('hud.shield'), 358, 28);
    for (let i = 0; i < game.maxShields; i++) {
      ctx.globalAlpha = i < game.shields ? 1 : 0.2;
      ctx.fillRect(358 + i * 34, 44, 26, 26);
    }
    ctx.globalAlpha = 1;
    ctx.fillText(`${T('hud.gates')} ${route.passed}`, 358, 104);
    tex.needsUpdate = true;
  }

  // Soft round dot for point sprites (stars, snow, route beacons)
  let dotTex = null;
  function getDotTexture() {
    if (dotTex) return dotTex;
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.85)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 32, 32);
    dotTex = new THREE.CanvasTexture(c);
    return dotTex;
  }

  function initThree() {
    if (initialized) return;
    initialized = true;

    renderer = new THREE.WebGLRenderer({
      canvas: webglCanvas,
      antialias: true,
      alpha: true,
      logarithmicDepthBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x010a06, 0.0085);

    camera = new THREE.PerspectiveCamera(63, viewW / Math.max(1, viewH), 0.05, 3200);
    camera.position.set(0, 2.1, 7.2);
    scene.add(camera);

    scene.add(new THREE.AmbientLight(0x70ffb8, 0.78));
    const dir = new THREE.DirectionalLight(0xd8ffee, 1.45);
    dir.position.set(4, 10, 6);
    scene.add(dir);

    // Matrix green starfield: static in the world, wrapped around the ship (gives a sense of turning)
    const count = 2600;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i++) pos[i] = (Math.random() - 0.5) * STAR_BOX;
    starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    starField = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0x3eff96, size: 0.34, map: getDotTexture(), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    starField.frustumCulled = false;
    scene.add(starField);

    // Winter 3D Snowflakes drifting through Matrix space
    const snowCount = 520;
    const sPos = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount * 3; i++) sPos[i] = (Math.random() - 0.5) * SNOW_BOX;
    snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    snowField = new THREE.Points(
      snowGeo,
      new THREE.PointsMaterial({ color: 0xdff6ff, size: 0.34, map: getDotTexture(), transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    snowField.frustumCulled = false;
    scene.add(snowField);

    // Far scenery that follows the camera: a ringed planet, a frozen moon and a sun
    skyGroup = new THREE.Group();
    const skyMat = (color, opacity, wire) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, wireframe: wire, fog: false, depthWrite: false });
    const sun = new THREE.Mesh(new THREE.SphereGeometry(40, 16, 12), skyMat(0xffe885, 0.9, false));
    sun.position.set(900, 450, -1800);
    skyGroup.add(sun);
    const halo = new THREE.Mesh(new THREE.RingGeometry(45, 100, 48), new THREE.MeshBasicMaterial({ color: 0xffd24c, transparent: true, opacity: 0.12, side: THREE.DoubleSide, fog: false, depthWrite: false }));
    halo.position.copy(sun.position);
    halo.lookAt(0, 0, 0);
    skyGroup.add(halo);
    skyGroup.traverse((o) => { o.renderOrder = -10; });
    scene.add(skyGroup);

    rebuildShipMeshes();
    resizeGame();
  }

  /* ---------- Accurate Wing + Fuselage Collision Check (in ship-local space) ---------- */
  // window: how far along the flight axis a hit still counts (grows with closing speed)
  function hitsShip(p, tr, window = 1.5) {
    const spec = getShipSpec();
    const l = toShipLocal(p);
    if (Math.abs(l.z) > window + tr) return false;
    const hitBody = Math.abs(l.x) < 0.58 + tr && Math.abs(l.y) < 0.52 + tr;
    const hitWing = Math.abs(l.x) < spec.wingSpan + tr * 0.88 && Math.abs(l.y) < 0.34 + tr * 0.78;
    return hitBody || hitWing;
  }

  function damagePlayer(msg, from = null) {
    if (game.invuln > 0 || game.over) return;
    if (from) showHitDirection(from);
    if (game.bubbleHits > 0) {
      game.bubbleHits -= 1;
      game.invuln = 0.7;
      game.shake = 0.5;
      if (shieldBubbleMesh) shieldBubbleMesh.visible = game.bubbleHits > 0;
      playSound('power');
      showToast(T(game.bubbleHits > 0 ? 'toast.bubbleHit' : 'toast.bubbleDown'));
      return;
    }
    game.shields -= 1;
    game.combo = 1;
    game.invuln = 1.35 * D().invuln;
    game.regenT = 0;
    game.shake = 1.0;
    playSound('hit');
    if (hud.flash) { hud.flash.classList.remove('is-on'); void hud.flash.offsetWidth; hud.flash.classList.add('is-on'); }
    if (from) spawnExplosion(_v3.copy(from).sub(ship.pos).normalize().multiplyScalar(1.2).add(ship.pos), 0xff5c3a, 10);
    showToast(game.shields > 0 ? msg : T('toast.shieldDown'));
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

    if (kind === 'fighter') {
      hp = 3 + Math.floor(game.wave / 3); radius = 1.9; points = 450; credits = 55; color = 0xff7a3d;
      const hull = new THREE.MeshStandardMaterial({ color: 0x2a0d06, emissive: 0x5c1a08, metalness: 0.7, roughness: 0.3 });
      const edge = new THREE.LineBasicMaterial({ color: 0xff7a3d });
      const shape = new THREE.Shape();
      shape.moveTo(0, 1.3); shape.lineTo(1.5, -0.8); shape.lineTo(0.5, -0.5); shape.lineTo(0, -0.9); shape.lineTo(-0.5, -0.5); shape.lineTo(-1.5, -0.8); shape.closePath();
      const wing = new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, 0.07, 0);
      g.add(new THREE.Mesh(wing, hull), new THREE.LineSegments(new THREE.EdgesGeometry(wing), edge));
      const fin = new THREE.BoxGeometry(0.08, 0.6, 0.7).translate(0, 0.3, 0.4);
      g.add(new THREE.Mesh(fin, hull), new THREE.LineSegments(new THREE.EdgesGeometry(fin), edge));
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffb347 }));
      glow.position.set(0, 0.05, 0.9);
      g.add(glow);
      g.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0).scale(1, 0.6, 1.6).translate(0, 0.18, -0.2), new THREE.MeshBasicMaterial({ color: 0xffd0b0, wireframe: true })));
      g.scale.setScalar(1.45);
    } else if (kind === 'meteor') {
      hp = 1; radius = 0.7; points = 60; credits = 6; color = 0xffb347;
      g.add(new THREE.Mesh(createAsteroidGeo(0.6), new THREE.MeshStandardMaterial({ color: 0x3a2412, emissive: 0x7a3a10, roughness: 0.9 })));
      const tail = new THREE.ConeGeometry(0.55, 5, 7, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 2.6);
      const tailMesh = new THREE.Mesh(tail, new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }));
      tailMesh.name = 'tail';
      g.add(tailMesh);
    } else if (kind === 'satellite') {
      hp = 2; radius = 1.5; points = 400; credits = 45; color = 0x26ffd8;
      const bodyGeo = new THREE.CylinderGeometry(0.42, 0.42, 1.2, 8);
      g.add(new THREE.Mesh(bodyGeo, new THREE.MeshStandardMaterial({ color: 0xc8b070, metalness: 0.9, roughness: 0.3, emissive: 0x302408 })));
      const panelMat = new THREE.MeshStandardMaterial({ color: 0x0b2a6b, emissive: 0x0a3a8a, emissiveIntensity: 0.6, metalness: 0.5, roughness: 0.4, side: THREE.DoubleSide });
      for (const sx of [-1.75, 1.75]) {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.04, 0.9), panelMat);
        panel.position.x = sx;
        g.add(panel, new THREE.LineSegments(new THREE.EdgesGeometry(panel.geometry).translate(sx, 0, 0), new THREE.LineBasicMaterial({ color: 0x7ce8ff })));
      }
      const dish = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.35, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0xe8eef2, side: THREE.DoubleSide }));
      dish.position.y = 0.8;
      g.add(dish);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff3355 }));
      beacon.position.y = 1.05;
      beacon.name = 'beacon';
      g.add(beacon);
    } else if (kind === 'comet') {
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
    } else if (kind === 'fighter' && Math.random() < 0.35) {
      // Some fighters come from behind
      g.position.copy(ship.pos).addScaledVector(ship.fwd, -90 - Math.random() * 40)
        .addScaledVector(ship.right, (Math.random() - 0.5) * 60).addScaledVector(ship.up, (Math.random() - 0.5) * 30);
    } else if (kind === 'fighter') {
      spawnAnchor(g.position, 150 + Math.random() * 40, 90, 50);
    } else if (kind === 'satellite') {
      spawnAnchor(g.position, 140 + Math.random() * 30, 30, 18);
    } else {
      spawnAnchor(g.position, 115 + Math.random() * 35, 36, 22);
    }
    scene.add(g);

    // World-space velocity: rocks drift, comets dive at the player, hunters home in
    const vel = new THREE.Vector3((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2);
    const toShip = _v1.copy(ship.pos).addScaledVector(ship.fwd, ship.speed * 1.4).sub(g.position).normalize();
    if (kind === 'comet') vel.copy(toShip).multiplyScalar(speed * 0.9).add(new THREE.Vector3(vx, vy, 0));
    else if (kind === 'drone' || kind === 'sniper') vel.set(0, 0, 0);
    else if (kind === 'fighter') vel.copy(toShip).multiplyScalar(40);
    else if (kind === 'meteor') vel.copy(shower.dir).multiplyScalar(48 + Math.random() * 22).addScaledVector(toShip, 6);
    else if (kind === 'satellite') vel.multiplyScalar(0.4);
    else vel.addScaledVector(toShip, speed * 0.32);

    targets.push({
      mesh: g, kind, hp, radius, points, credits, speed, vel, color, canShoot, fireTimer,
      phase: Math.random() * Math.PI * 2,
      ox: (Math.random() - 0.5) * 22, oy: (Math.random() - 0.5) * 12, life: 0,
      rx: kind === 'fighter' || kind === 'meteor' ? 0 : kind === 'satellite' ? 0.15 : (Math.random() - 0.5) * 2.2,
      ry: kind === 'fighter' || kind === 'meteor' ? 0 : kind === 'satellite' ? 0.35 : (Math.random() - 0.5) * 2.2,
      state: 'attack', stateT: 0, breakDir: null,
    });
    if (kind === 'fighter') g.quaternion.setFromUnitVectors(upAxis, vel.clone().normalize());
    if (kind === 'meteor') g.quaternion.setFromUnitVectors(upAxis, vel.clone().normalize());
  }

  // Spawn point ahead of the ship, pulled toward the next route gate
  function spawnAnchor(out, dist, spreadX, spreadY) {
    _v2.copy(ship.fwd);
    const ng = route.gates.find((gt) => !gt.done);
    if (ng) {
      _v3.copy(ng.pos).sub(ship.pos).normalize();
      if (_v3.dot(ship.fwd) > -0.1) _v2.lerp(_v3, 0.5).normalize();
    }
    out.copy(ship.pos).addScaledVector(_v2, dist)
      .addScaledVector(ship.right, (Math.random() - 0.5) * spreadX)
      .addScaledVector(ship.up, (Math.random() - 0.5) * spreadY);
    return out;
  }

  /* ---------- 5 Effect Capsules (Heal, Shield Dome, Overdrive, Credits x2, EMP) ---------- */
  function spawnCapsule(pos = null) {
    const types = [
      { kind: 'heal', color: 0x00ff88, label: T('toast.heal') },
      { kind: 'bubble', color: 0x5ce6ff, label: T('toast.bubble') },
      { kind: 'overdrive', color: 0xffe066, label: T('toast.overdrive') },
      { kind: 'credits2x', color: 0xc88cff, label: T('toast.credits2x') },
      { kind: 'emp', color: 0x26ffd8, label: T('toast.emp') },
    ];
    const spec = types[Math.floor(Math.random() * types.length)];
    const g = new THREE.Group();
    const capGeo = new THREE.CapsuleGeometry(0.42, 0.65, 6, 12);
    g.add(new THREE.Mesh(capGeo, new THREE.MeshBasicMaterial({ color: spec.color, transparent: true, opacity: 0.35 })));
    g.add(new THREE.LineSegments(new THREE.EdgesGeometry(capGeo), new THREE.LineBasicMaterial({ color: spec.color })));
    g.add(new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.05, 6, 20), new THREE.MeshBasicMaterial({ color: 0xffffff })));

    if (pos) g.position.copy(pos);
    else spawnAnchor(g.position, 95 + Math.random() * 20, 18, 10);
    scene.add(g);
    capsules.push({ mesh: g, ...spec, radius: 0.95 });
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
      name = T('bosses.0'); color = 0xff4d6d; pattern = 'burst';
      const core = new THREE.OctahedronGeometry(2.3, 1);
      g.add(new THREE.Mesh(core, new THREE.MeshStandardMaterial({ color: 0x22060c, emissive: 0x5c0a18, metalness: 0.7 })));
      g.add(new THREE.LineSegments(new THREE.EdgesGeometry(core), new THREE.LineBasicMaterial({ color })));
      ring1 = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.1, 8, 32), new THREE.MeshBasicMaterial({ color: 0xff758f, wireframe: true }));
      ring2 = new THREE.Mesh(new THREE.TorusGeometry(4.1, 0.08, 8, 32), new THREE.MeshBasicMaterial({ color: 0x00ff76, wireframe: true }));
      ring2.rotation.x = Math.PI * 0.5;
      g.add(ring1, ring2);
    } else if (bossIndex === 1) {
      name = T('bosses.1'); color = 0xffb347; pattern = 'fan';
      const outer = new THREE.BoxGeometry(3.8, 3.8, 3.8);
      const inner = new THREE.BoxGeometry(2.1, 2.1, 2.1);
      g.add(new THREE.Mesh(inner, new THREE.MeshStandardMaterial({ color: 0x261604, emissive: 0x704208 })));
      ring1 = new THREE.LineSegments(new THREE.EdgesGeometry(outer), new THREE.LineBasicMaterial({ color }));
      ring2 = new THREE.LineSegments(new THREE.EdgesGeometry(inner), new THREE.LineBasicMaterial({ color: 0x00ff76 }));
      g.add(ring1, ring2);
    } else {
      name = T('bosses.2'); color = 0x7ce8ff; pattern = 'double';
      const core = new THREE.IcosahedronGeometry(2.6, 0);
      g.add(new THREE.Mesh(core, new THREE.MeshStandardMaterial({ color: 0x061b2e, emissive: 0x165578, metalness: 0.8 })));
      g.add(new THREE.LineSegments(new THREE.EdgesGeometry(core), new THREE.LineBasicMaterial({ color: 0xb8f6ff })));
      ring1 = new THREE.Mesh(new THREE.TorusGeometry(3.9, 0.12, 6, 24), new THREE.MeshBasicMaterial({ color: 0x7ce8ff, wireframe: true }));
      ring2 = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.08, 6, 24), new THREE.MeshBasicMaterial({ color: 0xffe066, wireframe: true }));
      ring2.rotation.y = Math.PI * 0.5;
      g.add(ring1, ring2);
    }

    g.position.copy(ship.pos).addScaledVector(ship.fwd, 98);
    scene.add(g);

    const maxHp = 24 + game.wave * 5;
    boss = { mesh: g, name, color, pattern, ring1, ring2, hp: maxHp, maxHp, radius: 3.3, fireTimer: 1.3, phase: 0, frame: ship.quat.clone(), vel: new THREE.Vector3() };
    showToast(T('toast.boss', { name }));
    updateHUD();
  }

  /* ---------- Fixed Guns + Soft Lock-On Along the Ship's Nose ---------- */
  function computeAimPoint() {
    let bestTarget = null;
    let bestDist = Infinity;
    const candidates = boss ? [...targets, ...capsules, boss] : [...targets, ...capsules];
    for (const c of candidates) {
      _v1.copy(c.mesh.position).sub(ship.pos);
      const along = _v1.dot(ship.fwd);
      if (along < 3 || along > 130) continue;
      const off = _v1.addScaledVector(ship.fwd, -along).length();
      if (off < c.radius + 1.05 + along * 0.028 * D().assist && along < bestDist) { bestDist = along; bestTarget = c; }
    }
    game.lockedTarget = bestTarget;
    if (crosshairEl) crosshairEl.classList.toggle('is-lock', Boolean(bestTarget));
    if (bestTarget) {
      aimPoint.copy(bestTarget.mesh.position);
      if (bestTarget.vel) aimPoint.addScaledVector(bestTarget.vel, bestDist / 160);
    } else {
      aimPoint.copy(ship.pos).addScaledVector(ship.fwd, 70);
    }
  }

  function spawnLaserBolt(startPos, dir, color, damage = 1, size = 0.11, speed = 148) {
    const geo = new THREE.BoxGeometry(size, size, 2.5);
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color }));
    mesh.position.copy(startPos);
    mesh.quaternion.setFromUnitVectors(upAxis, dir);
    scene.add(mesh);
    const vel = dir.clone().multiplyScalar(speed).addScaledVector(ship.fwd, ship.speed);
    lasers.push({ mesh, vel, prev: startPos.clone(), age: 0, damage });
  }

  // Muzzle world positions for the current view
  function muzzleWorld() {
    if (game.firstPerson && muzzles.length) {
      camera.updateMatrixWorld();
      return muzzles.map((m) => m.gun.localToWorld(m.tip.clone()));
    }
    return shipMuzzles().map((m) => shipPoint(m[0], m[1], m[2]));
  }

  function kickGuns() {
    for (const m of muzzles) { m.kick = 1; m.flash.visible = true; }
  }

  function firePlayerWeapons() {
    computeAimPoint();
    const skin = getSkinSpec();
    const weapon = profile.weapon;
    const col = game.overdrive > 0 ? 0xffe066 : skin.laser;
    const starts = muzzleWorld();
    const od = game.overdrive > 0;

    if (weapon === 'plasma') {
      const start = starts[0];
      spawnLaserBolt(start, aimPoint.clone().sub(start).normalize(), col, od ? 3 : 2, 0.24, 132);
      if (od) {
        for (const ox of [-0.85, 0.85]) {
          const sp = shipPoint(ox, -0.1, -1.0);
          spawnLaserBolt(sp, aimPoint.clone().sub(sp).normalize(), col, 1, 0.12, 148);
        }
      }
    } else if (weapon === 'spread') {
      const angles = od ? [-0.14, -0.07, 0, 0.07, 0.14] : [-0.08, 0, 0.08];
      const basePos = starts.length > 2 ? starts[1] : shipPoint(0, -0.1, -1.0);
      const baseDir = aimPoint.clone().sub(basePos).normalize();
      angles.forEach((a, i) => {
        const sp = starts[i % starts.length];
        const d = baseDir.clone().applyAxisAngle(ship.up, a).normalize();
        spawnLaserBolt(sp, d, col, 1, 0.11, 148);
      });
    } else {
      const list = od ? [...starts, shipPoint(0, -0.2, -1.2)] : starts;
      for (const sp of list) spawnLaserBolt(sp, aimPoint.clone().sub(sp).normalize(), col, 1, 0.11, 148);
    }
    kickGuns();
    playSound('laser');
  }

  function fireDroneAtNearest(dronePos, color) {
    let best = null, bestD = Infinity;
    const list = boss ? [...targets, ...enemyShots, boss] : [...targets, ...enemyShots];
    for (const item of list) {
      if (aheadOfShip(item.mesh.position) < 2) continue;
      const d = dronePos.distanceTo(item.mesh.position);
      if (d < 95 && d < bestD) { bestD = d; best = item; }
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
    showToast(T('toast.empPulse'));

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.2, 0.16, 10, 48),
      new THREE.MeshBasicMaterial({ color: 0x00ff88, transparent: true, opacity: 0.95 })
    );
    shipPoint(0, 0, -2, ring.position);
    ring.quaternion.copy(ship.quat);
    scene.add(ring);
    empRings.push({ mesh: ring, age: 0, life: 0.65, dir: ship.fwd.clone() });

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
    showToast(T('toast.bossDown'));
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
    for (const m of missiles) scene.remove(m.mesh);
    missiles.length = 0;
    lasers.length = 0;
    enemyShots.length = 0;
    targets.length = 0;
    capsules.length = 0;
    debris.length = 0;
    empRings.length = 0;
    boss = null;
  }

  /* ---------- Winding Route: gates through open space ---------- */
  function gateMaterial(color, opacity) {
    return new THREE.MeshBasicMaterial({ color, transparent: true, opacity, fog: false, depthWrite: false });
  }

  function addGate() {
    const h = route.heading;
    if (route.count > 1) {
      // Mix gentle bends, sharp turns and climbs/dives
      const r = Math.random();
      const yaw = r < 0.2 ? 0 : (Math.random() < 0.5 ? -1 : 1) * (r < 0.75 ? 0.18 + Math.random() * 0.32 : 0.55 + Math.random() * 0.35);
      h.applyAxisAngle(AX_Y, yaw);
      const side = _v1.crossVectors(h, AX_Y).normalize();
      h.applyAxisAngle(side, (Math.random() - 0.5) * 0.5);
      h.y = clamp(h.y, -0.5, 0.5);
      h.normalize();
    }
    const dist = route.count === 0 ? 70 : 85 + Math.random() * 40;
    const from = route.last.clone();
    const pos = route.last.clone().addScaledVector(h, dist);
    route.last.copy(pos);
    route.count += 1;

    const g = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(GATE_R, 0.28, 8, 44), gateMaterial(0x7ce8ff, 0.85));
    const inner = new THREE.Mesh(new THREE.TorusGeometry(GATE_R - 0.7, 0.06, 6, 44), gateMaterial(0xffffff, 0.5));
    g.add(ring, inner);
    for (let k = 0; k < 4; k++) {
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.4, 0.22), gateMaterial(0xffe066, 0.9));
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      tick.position.set(Math.cos(a) * GATE_R, Math.sin(a) * GATE_R, 0);
      tick.rotation.z = a - Math.PI / 2;
      g.add(tick);
    }
    g.position.copy(pos);
    g.quaternion.setFromUnitVectors(AX_Z, h);
    scene.add(g);

    // Beacon trail from the previous gate, bent like a curve
    const n = 9;
    const bp = new Float32Array(n * 3);
    const ctrl = from.clone().addScaledVector(route.prevHeading || h, dist * 0.5);
    for (let i = 0; i < n; i++) {
      const t = (i + 1) / (n + 1);
      const p0 = from.clone().multiplyScalar((1 - t) * (1 - t)).addScaledVector(ctrl, 2 * (1 - t) * t).addScaledVector(pos, t * t);
      bp[i * 3] = p0.x; bp[i * 3 + 1] = p0.y; bp[i * 3 + 2] = p0.z;
    }
    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute('position', new THREE.BufferAttribute(bp, 3));
    const beacons = new THREE.Points(bGeo, new THREE.PointsMaterial({ color: 0x7ce8ff, size: 0.65, map: getDotTexture(), transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }));
    scene.add(beacons);
    route.prevHeading = h.clone();

    route.gates.push({ mesh: g, ring, beacons, pos, dir: h.clone(), done: false, prevAlong: null, fade: 0, no: route.count });
  }

  function clearRoute() {
    for (const gt of route.gates) { scene.remove(gt.mesh); scene.remove(gt.beacons); }
    route.gates.length = 0;
  }

  function resetRoute(keepScore = false) {
    clearRoute();
    route.heading.copy(ship.fwd);
    route.heading.y = clamp(route.heading.y, -0.5, 0.5);
    route.heading.normalize();
    route.prevHeading = route.heading.clone();
    route.last.copy(ship.pos);
    route.count = 0;
    if (!keepScore) route.passed = 0;
    for (let i = 0; i < 6; i++) addGate();
  }

  function updateRoute(rawDt) {
    let next = null;
    for (const gt of route.gates) {
      if (gt.done) {
        gt.fade += rawDt;
        gt.mesh.scale.setScalar(1 + gt.fade * 0.6);
        gt.mesh.traverse((o) => { if (o.material) o.material.opacity = Math.max(0, 0.85 - gt.fade * 0.9); });
        continue;
      }
      if (!next) next = gt;
    }
    // Drop finished gates once they are well behind
    while (route.gates.length && route.gates[0].done && route.gates[0].fade > 1) {
      const old = route.gates.shift();
      scene.remove(old.mesh);
      scene.remove(old.beacons);
    }
    if (!next) { addGate(); return; }

    _v1.copy(ship.pos).sub(next.pos);
    const along = _v1.dot(next.dir);
    if (next.prevAlong !== null && next.prevAlong < 0 && along >= 0) {
      const radial = _v1.addScaledVector(next.dir, -along).length();
      next.done = true;
      if (radial < GATE_R + 0.4) {
        route.passed += 1;
        const pts = 300 * game.combo;
        game.score += pts;
        addCredits(15);
        game.combo = Math.min(10, game.combo + 1);
        game.comboTimer = 3.5;
        game.focus = Math.min(100, game.focus + 15);
        next.ring.material.color.set(0x00ff88);
        playSound('power');
        showToast(T('toast.gate', { n: route.passed, pts }));
      } else {
        next.ring.material.color.set(0xff4d6d);
        showToast(T('toast.gateMiss'));
      }
      addGate();
    }
    next.prevAlong = along;

    // Highlight the active gate, dim the rest
    const pulse = 0.65 + Math.sin(performance.now() * 0.008) * 0.3;
    for (const gt of route.gates) {
      if (gt.done) continue;
      gt.ring.material.opacity = gt === next ? pulse : 0.35;
      gt.beacons.material.opacity = gt === next ? 0.9 : 0.35;
    }

    // Lost in open space: build a fresh route from where the pilot is heading
    if (ship.pos.distanceTo(next.pos) > 420) {
      resetRoute(true);
      showToast(T('toast.newRoute'));
    }
  }

  function resetGame() {
    clearEntities();
    const spec = getShipSpec();
    game.score = 0;
    game.kills = 0;
    game.combo = 1;
    game.comboTimer = 0;
    game.wave = 1;
    game.maxShields = spec.maxShields + D().shields;
    game.shields = game.maxShields;
    game.regenT = 0;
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
    ship.pos.set(0, 0, 0);
    ship.quat.identity();
    ship.inv.identity();
    ship.fwd.set(0, 0, -1);
    ship.right.set(1, 0, 0);
    ship.up.set(0, 1, 0);
    ship.throttle = 0.5;
    ship.speed = THREE.MathUtils.lerp(SPEED_MIN, SPEED_MAX, ship.throttle);
    aimQ.identity();
    camQ.identity();
    input.mdx = 0; input.mdy = 0;
    resetRoute();
    game.missiles = MISSILE_MAX;
    game.missileCd = 0;
    game.missileReload = 0;
    game.missileLock = null;
    game.fighterTimer = 3;
    game.satTimer = 9;
    game.showerTimer = 30;
    game.planetTimer = 12;
    game.fightersSeen = false;
    game.rearCd = 0;
    input.lookBack = false;
    shower.t = 0;
    clearPlanets();
    spawnPlanet(true);
    paused = false;
    if (shieldBubbleMesh) shieldBubbleMesh.visible = false;
    boardModal.hidden = true;
    shopModal.hidden = true;
    if (pauseModal) pauseModal.hidden = true;
    gameOverEl.hidden = true;
    if (saveBtn) saveBtn.disabled = false;
    if (saveStatusEl) saveStatusEl.textContent = '';
    updateHUD();
    showToast(T('toast.start'));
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
    releaseMouse();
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
    overBoardList.innerHTML = `<div class="mx-board__empty">${T('board.loading')}</div>`;
    renderBoard(overBoardList, await fetchLeaderboard());
  }

  /* ---------- Shop Icons: tiny inline SVG drawings, no image files ---------- */
  const hex = (n) => '#' + n.toString(16).padStart(6, '0');
  const SHIP_SHAPES = {
    vector: (w, h) => `<path d="M32 6 L37 26 L58 44 L55 49 L37 42 L35 52 L29 52 L27 42 L9 49 L6 44 L27 26 Z" fill="${h}" stroke="${w}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M32 14 L34 26 L30 26 Z" fill="${w}" opacity=".9"/>
      <rect x="27" y="50" width="3" height="6" rx="1" fill="${w}"/><rect x="34" y="50" width="3" height="6" rx="1" fill="${w}"/>`,
    phantom: (w, h) => `<path d="M32 4 L36 24 L36 40 L28 40 L28 24 Z" fill="${h}" stroke="${w}" stroke-width="2" stroke-linejoin="round"/>
      <rect x="6" y="30" width="52" height="6" rx="2" fill="${h}" stroke="${w}" stroke-width="2"/>
      <rect x="15" y="22" width="6" height="28" rx="2" fill="${h}" stroke="${w}" stroke-width="2"/>
      <rect x="43" y="22" width="6" height="28" rx="2" fill="${h}" stroke="${w}" stroke-width="2"/>
      <path d="M16 50 L18 58 L20 50 Z M44 50 L46 58 L48 50 Z" fill="${w}"/>`,
    valkyrie: (w, h) => `<rect x="24" y="8" width="16" height="44" rx="4" fill="${h}" stroke="${w}" stroke-width="2"/>
      <path d="M4 34 L24 24 L40 24 L60 34 L60 42 L4 42 Z" fill="${h}" stroke="${w}" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="32" cy="18" r="3.5" fill="${w}"/>
      <g fill="${w}"><rect x="9" y="42" width="4" height="8" rx="1"/><rect x="20" y="42" width="4" height="8" rx="1"/><rect x="40" y="42" width="4" height="8" rx="1"/><rect x="51" y="42" width="4" height="8" rx="1"/></g>`,
  };

  function shopIcon(cat, item) {
    const skin = cat === 'skins' ? item : getSkinSpec();
    const w = hex(skin.wire), h = hex(skin.hull), l = hex(skin.laser);
    let body;
    if (cat === 'ships') body = SHIP_SHAPES[item.id](w, h);
    else if (cat === 'skins') body = (SHIP_SHAPES[profile.ship] || SHIP_SHAPES.vector)(w, h) + `<circle cx="52" cy="12" r="3" fill="${hex(skin.spark)}"/><circle cx="10" cy="16" r="2" fill="${hex(skin.spark)}"/>`;
    else if (item.id === 'twin') body = `<g stroke="${l}" stroke-width="4" stroke-linecap="round"><path d="M22 54 L22 14"/><path d="M42 54 L42 14"/></g>
      <g fill="#fff"><circle cx="22" cy="12" r="3"/><circle cx="42" cy="12" r="3"/></g>
      <rect x="16" y="48" width="12" height="10" rx="2" fill="${h}" stroke="${w}" stroke-width="2"/><rect x="36" y="48" width="12" height="10" rx="2" fill="${h}" stroke="${w}" stroke-width="2"/>`;
    else if (item.id === 'plasma') body = `<circle cx="32" cy="28" r="13" fill="${l}" opacity=".25"/><circle cx="32" cy="28" r="8" fill="${l}"/><circle cx="29" cy="25" r="3" fill="#fff"/>
      <ellipse cx="32" cy="28" rx="20" ry="7" fill="none" stroke="${w}" stroke-width="1.6" transform="rotate(-25 32 28)"/>
      <rect x="27" y="46" width="10" height="13" rx="2" fill="${h}" stroke="${w}" stroke-width="2"/>`;
    else if (item.id === 'spread') body = `<g stroke="${l}" stroke-width="3.5" stroke-linecap="round"><path d="M32 50 L12 12"/><path d="M32 50 L32 8"/><path d="M32 50 L52 12"/></g>
      <g fill="#fff"><circle cx="12" cy="12" r="2.6"/><circle cx="32" cy="8" r="2.6"/><circle cx="52" cy="12" r="2.6"/></g>
      <circle cx="32" cy="52" r="7" fill="${h}" stroke="${w}" stroke-width="2"/>`;
    else if (item.id === 'drone_left') body = `<ellipse cx="32" cy="32" rx="24" ry="9" fill="none" stroke="#00ff76" stroke-width="2.4"/>
      <path d="M32 12 L44 32 L32 52 L20 32 Z" fill="#05180d" stroke="#26ffd8" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M20 32 L44 32 M32 12 L32 52" stroke="#26ffd8" stroke-width="1.2" opacity=".7"/>`;
    else body = `<ellipse cx="32" cy="36" rx="24" ry="9" fill="none" stroke="#ffd24c" stroke-width="2.4"/>
      <rect x="20" y="24" width="24" height="20" rx="3" fill="#1d1606" stroke="#ffe066" stroke-width="2.2"/>
      <rect x="29" y="6" width="6" height="20" rx="1.5" fill="#1d1606" stroke="#ffe066" stroke-width="2"/>
      <circle cx="32" cy="34" r="4" fill="#ffe066"/>`;
    return `<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true" focusable="false">${body}</svg>`;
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
      let btnLabel = T('shop.buy', { price: item.price });
      let disabled = '';
      if (equipped) { btnLabel = T('shop.equipped'); disabled = 'disabled'; }
      else if (owned) { btnLabel = T('shop.select'); }
      else if (profile.credits < item.price) { disabled = 'disabled'; }

      return `<div class="mx-item mx-item--icon${equipped ? ' is-equipped' : ''}">
        <div class="mx-item__icon">${shopIcon(currentShopTab, item)}</div>
        <div class="mx-item__body">
          <div class="mx-item__top"><strong>${itemName(item)}</strong><span class="mx-item__price">${item.price ? item.price + ' ₡' : T('shop.base')}</span></div>
          <p>${itemDesc(item)}</p>
        <button type="button" class="mx-btn${equipped ? ' mx-btn--primary' : ''}" data-buy-cat="${currentShopTab}" data-buy-id="${item.id}" ${disabled}>${btnLabel}</button>
        </div>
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

  /* ---------- Kills, hit feedback, missiles, fighters, meteor showers, planets ---------- */
  function killTarget(t) {
    const idx = targets.indexOf(t);
    if (idx < 0) return;
    const pos = t.mesh.position.clone();
    spawnExplosion(pos, t.color, t.kind === 'comet' || t.kind === 'fighter' ? 20 : 14);
    scene.remove(t.mesh);
    targets.splice(idx, 1);
    if (t.kind === 'splitter') {
      spawnTarget('asteroid', pos.clone().addScaledVector(ship.right, -1.1).addScaledVector(ship.up, 0.3));
      spawnTarget('asteroid', pos.clone().addScaledVector(ship.right, 1.1).addScaledVector(ship.up, -0.3));
    }
    if (Math.random() < (t.kind === 'satellite' ? 0.5 : t.kind === 'fighter' ? 0.2 : 0.08)) spawnCapsule(pos);
    playSound('boom');
    hitMarker(true);
    game.emp = Math.min(100, game.emp + (t.kind === 'comet' ? 18 : t.kind === 'meteor' ? 4 : 11));
    game.kills += 1;
    game.score += t.points * game.combo;
    addCredits(t.credits);
    game.combo = Math.min(10, game.combo + 1);
    game.comboTimer = 3.2;
    game.shake = Math.min(1, game.shake + 0.2);
  }

  let hitMarkTimer = 0;
  function hitMarker(kill) {
    if (!crosshairEl) return;
    crosshairEl.classList.remove('is-hit', 'is-kill');
    void crosshairEl.offsetWidth;
    crosshairEl.classList.add(kill ? 'is-kill' : 'is-hit');
    clearTimeout(hitMarkTimer);
    hitMarkTimer = setTimeout(() => crosshairEl.classList.remove('is-hit', 'is-kill'), kill ? 260 : 140);
  }

  // Red arc around the screen centre pointing where the hit came from
  function showHitDirection(from) {
    if (!hud.dmg || !camera) return;
    _v1.copy(from);
    camera.worldToLocal(_v1);
    const ang = Math.atan2(_v1.x, _v1.y);
    const el = document.createElement('i');
    el.style.transform = `rotate(${ang}rad)`;
    hud.dmg.appendChild(el);
    setTimeout(() => el.remove(), 1300);
  }

  /* Homing missiles (RMB / touch button): lock on what the aim circle points at */
  const MISSILE_MAX = 6;
  function findMissileTarget() {
    let best = null, bestA = 0.32;
    const list = boss ? [...targets, boss] : targets;
    for (const t of list) {
      _v1.copy(t.mesh.position).sub(ship.pos);
      const d = _v1.length();
      if (d < 8 || d > 190) continue;
      const a = _v1.multiplyScalar(1 / d).angleTo(aimDir);
      const score = a - (t.kind === 'fighter' ? 0.08 : 0) - (t === boss ? 0.1 : 0);
      if (score < bestA) { bestA = score; best = t; }
    }
    return best;
  }

  let missileSide = 1;
  const missileGeo = new THREE.ConeGeometry(0.16, 1.1, 8).rotateX(-Math.PI / 2);
  const trailGeo = new THREE.SphereGeometry(0.22, 6, 4);
  function fireMissile() {
    if (!running || paused || game.over) return;
    if (game.missileCd > 0) return;
    if (game.missiles <= 0) { showToast(T('toast.noMissiles')); return; }
    game.missiles -= 1;
    game.missileCd = 0.35;
    missileSide = -missileSide;
    const g = new THREE.Group();
    g.add(new THREE.Mesh(missileGeo, new THREE.MeshStandardMaterial({ color: 0xd8dee4, metalness: 0.6, roughness: 0.3, emissive: 0x332200 })));
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffb347 }));
    glow.position.z = 0.6;
    g.add(glow);
    shipPoint(missileSide * 0.95, -0.35, -0.4, g.position);
    scene.add(g);
    const vel = ship.fwd.clone().multiplyScalar(ship.speed + 6).addScaledVector(ship.right, missileSide * 4).addScaledVector(ship.up, -2);
    missiles.push({ mesh: g, vel, prev: g.position.clone(), target: game.missileLock, age: 0, trail: 0 });
    playSound('missile');
  }

  function explodeMissile(m) {
    spawnExplosion(m.mesh.position, 0xffb347, 22);
    playSound('boom');
    game.shake = Math.min(1, game.shake + 0.25);
    for (const t of [...targets]) {
      const d = t.mesh.position.distanceTo(m.mesh.position);
      if (d < t.radius + 5) {
        t.hp -= d < t.radius + 1.6 ? 5 : 2;
        if (t.hp <= 0) killTarget(t);
        else hitMarker(false);
      }
    }
    if (boss && boss.mesh.position.distanceTo(m.mesh.position) < boss.radius + 5) {
      boss.hp -= 6;
      hitMarker(false);
      if (boss.hp <= 0) defeatBoss();
    }
  }

  function updateMissiles(dt, rawDt) {
    if (game.missileCd > 0) game.missileCd -= rawDt;
    if (game.missiles < MISSILE_MAX) {
      game.missileReload += rawDt;
      if (game.missileReload >= 3.5) { game.missileReload = 0; game.missiles += 1; }
    }
    for (let i = missiles.length - 1; i >= 0; i--) {
      const m = missiles[i];
      m.age += dt;
      const tgt = m.target && (targets.includes(m.target) || m.target === boss) ? m.target : null;
      let speed = m.vel.length();
      speed = Math.min(135, speed + 95 * dt);
      const dir = _v1.copy(m.vel).normalize();
      if (tgt && m.age > 0.15) {
        const dist = tgt.mesh.position.distanceTo(m.mesh.position);
        _v2.copy(tgt.mesh.position);
        if (tgt.vel) _v2.addScaledVector(tgt.vel, dist / speed);
        _v2.sub(m.mesh.position).normalize();
        const ang = dir.angleTo(_v2);
        if (ang > 0.0001) dir.lerp(_v2, Math.min(1, (3.4 * dt) / ang)).normalize();
      }
      m.vel.copy(dir).multiplyScalar(speed);
      m.prev.copy(m.mesh.position);
      m.mesh.position.addScaledVector(m.vel, dt);
      m.mesh.quaternion.setFromUnitVectors(upAxis, dir);
      m.trail -= rawDt;
      if (m.trail <= 0) {
        m.trail = 0.025;
        const puff = new THREE.Mesh(trailGeo, new THREE.MeshBasicMaterial({ color: Math.random() < 0.5 ? 0xffe0a0 : 0x9aa4ad, transparent: true, opacity: 0.8 }));
        puff.position.copy(m.mesh.position).addScaledVector(dir, -0.7);
        scene.add(puff);
        debris.push({ mesh: puff, vx: 0, vy: 0, vz: 0, age: 0, life: 0.5 });
      }
      let hit = false;
      const list = boss ? [...targets, boss] : targets;
      for (const t of list) {
        if (segHit(m.prev, m.mesh.position, t.mesh.position, t.radius + 1)) { hit = true; break; }
      }
      if (hit || m.age > 4.5) {
        if (hit) explodeMissile(m);
        scene.remove(m.mesh);
        missiles.splice(i, 1);
      }
    }
    game.missileLock = game.missiles > 0 && !game.over ? findMissileTarget() : null;
  }

  /* Enemy fighters: attack runs with lead, break off, come around again */
  function updateFighter(t, dt) {
    t.stateT -= dt;
    const toShip = _v1.copy(ship.pos).sub(t.mesh.position);
    const dist = toShip.length();
    toShip.multiplyScalar(1 / Math.max(dist, 0.001));
    if (t.state === 'attack' && dist < 18) {
      t.state = 'break';
      t.stateT = 1.6 + Math.random() * 1.4;
      t.breakDir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().addScaledVector(toShip, -1).normalize();
    } else if (t.state === 'break' && t.stateT <= 0) {
      t.state = 'attack';
    }
    const goal = t.state === 'attack'
      ? _v2.copy(ship.pos).addScaledVector(ship.fwd, ship.speed * 0.6).sub(t.mesh.position).normalize()
      : _v2.copy(t.breakDir);
    const dir = _v3.copy(t.vel).normalize();
    const ang = dir.angleTo(goal);
    const turn = ((t.state === 'attack' ? 1.5 : 2.2) + game.wave * 0.04) * D().fTurn;
    if (ang > 0.0001) dir.lerp(goal, Math.min(1, (turn * dt) / ang)).normalize();
    const spd = t.state === 'attack' ? Math.max(34, ship.speed * 0.92 + 8) : Math.max(40, ship.speed + 12);
    t.vel.copy(dir).multiplyScalar(spd);
    // Nose along the flight path, banked into the turn
    _q.setFromUnitVectors(upAxis, dir);
    t.mesh.quaternion.slerp(_q, Math.min(1, dt * 8));
    t.fireTimer -= dt;
    if (t.state === 'attack' && !game.over && dist < 100 && dir.angleTo(toShip) < 0.22 && t.fireTimer <= 0) {
      t.fireTimer = (Math.max(0.55, 1.3 - game.wave * 0.05) + Math.random() * 0.5) * D().fFire;
      const sp = D().fSpread;
      _v2.copy(ship.pos).addScaledVector(ship.vel, dist / 90).sub(t.mesh.position).normalize()
        .add(_v3.set((Math.random() - 0.5) * sp * 2, (Math.random() - 0.5) * sp * 2, (Math.random() - 0.5) * sp * 2)).normalize();
      for (const side of [-0.7, 0.7]) {
        _v3.set(side, 0, -1).applyQuaternion(t.mesh.quaternion).add(t.mesh.position);
        spawnBolt(_v3, _v2, 0xff7a3d, D().boltSpeed);
      }
    }
  }

  const boltGeo = new THREE.BoxGeometry(0.12, 0.12, 2.2);
  function spawnBolt(from, dir, color, speed) {
    const mesh = new THREE.Mesh(boltGeo, new THREE.MeshBasicMaterial({ color }));
    mesh.position.copy(from);
    mesh.quaternion.setFromUnitVectors(upAxis, dir);
    scene.add(mesh);
    const near = from.distanceTo(ship.pos) < 70;
    enemyShots.push({ mesh, vel: dir.clone().multiplyScalar(speed), color, age: 0, bolt: true });
    if (near) playSound('enemyLaser');
  }

  /* Meteor showers sweep across the route */
  const shower = { t: 0, spawn: 0, dir: new THREE.Vector3() };
  function startMeteorShower() {
    shower.t = 9;
    shower.dir.copy(ship.right).multiplyScalar(Math.random() < 0.5 ? -1 : 1).addScaledVector(ship.up, -0.6).addScaledVector(ship.fwd, -0.5).normalize();
    showToast(T('toast.meteors'));
  }
  function updateShower(dt) {
    if (shower.t <= 0) return;
    shower.t -= dt;
    shower.spawn -= dt;
    while (shower.spawn <= 0) {
      shower.spawn += 0.075 * D().meteorGap;
      const p = _v1.copy(ship.pos).addScaledVector(ship.fwd, 50 + Math.random() * 120)
        .addScaledVector(ship.right, (Math.random() - 0.5) * 70)
        .addScaledVector(ship.up, (Math.random() - 0.5) * 40)
        .addScaledVector(shower.dir, -75);
      spawnTarget('meteor', p.clone());
    }
  }

  /* Planets you actually fly past: rings with debris belts, moons */
  const PLANET_PALETTES = [
    ['#062a1c', '#14855a', '#9fffd0'],
    ['#1d0f3a', '#6d36b3', '#e2b8ff'],
    ['#2e1606', '#b8611c', '#ffd59a'],
    ['#071c35', '#2775b8', '#bdf0ff'],
    ['#2a0a12', '#a3304a', '#ffc2cf'],
  ];
  function planetTexture(pal) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = pal[0];
    x.fillRect(0, 0, 512, 256);
    let y = 0;
    while (y < 256) {
      const h = 6 + Math.random() * 22;
      x.globalAlpha = 0.25 + Math.random() * 0.6;
      x.fillStyle = pal[1 + Math.floor(Math.random() * 2)];
      x.fillRect(0, y, 512, h);
      y += h + Math.random() * 10;
    }
    for (let i = 0; i < 7; i++) {
      x.globalAlpha = 0.35;
      x.fillStyle = pal[2];
      x.beginPath();
      x.ellipse(Math.random() * 512, 30 + Math.random() * 196, 10 + Math.random() * 30, 4 + Math.random() * 9, 0, 0, Math.PI * 2);
      x.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function spawnPlanet(first = false) {
    const pal = PLANET_PALETTES[Math.floor(Math.random() * PLANET_PALETTES.length)];
    const r = 70 + Math.random() * 90;
    const g = new THREE.Group();
    const tex = planetTexture(pal);
    const body = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.28, roughness: 1, metalness: 0, fog: false }));
    body.rotation.z = (Math.random() - 0.5) * 0.6;
    g.add(body);
    g.add(new THREE.Mesh(new THREE.SphereGeometry(r * 1.06, 32, 20), new THREE.MeshBasicMaterial({ color: pal[2], transparent: true, opacity: 0.14, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })));

    const tilt = new THREE.Group();
    tilt.rotation.set(Math.PI / 2 + (Math.random() - 0.5) * 0.7, 0, (Math.random() - 0.5) * 0.8);
    g.add(tilt);
    const hasRing = Math.random() < 0.75;
    let belt = null;
    if (hasRing) {
      const inner = r * 1.45, outer = r * (2.1 + Math.random() * 0.5);
      tilt.add(new THREE.Mesh(new THREE.RingGeometry(inner, outer, 128, 1), new THREE.MeshBasicMaterial({ color: pal[2], transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, fog: false })));
      tilt.add(new THREE.Mesh(new THREE.RingGeometry(inner + (outer - inner) * 0.35, inner + (outer - inner) * 0.42, 128, 1), new THREE.MeshBasicMaterial({ color: pal[1], transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false, fog: false })));
      // Debris belt in the ring plane: you can fly through it
      const n = 1800;
      const bp = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const rr = inner + Math.random() * (outer - inner);
        bp[i * 3] = Math.cos(a) * rr;
        bp[i * 3 + 1] = Math.sin(a) * rr;
        bp[i * 3 + 2] = (Math.random() - 0.5) * 3;
      }
      const bg = new THREE.BufferGeometry();
      bg.setAttribute('position', new THREE.BufferAttribute(bp, 3));
      belt = new THREE.Points(bg, new THREE.PointsMaterial({ color: pal[2], size: 0.9, map: getDotTexture(), transparent: true, opacity: 0.9, depthWrite: false, fog: false }));
      tilt.add(belt);
    }
    // Moons on orbits
    const moons = [];
    const moonCount = 1 + Math.floor(Math.random() * 2);
    for (let i = 0; i < moonCount; i++) {
      const pivot = new THREE.Group();
      pivot.rotation.set((Math.random() - 0.5) * 0.8, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.8);
      const mr = r * (0.1 + Math.random() * 0.1);
      const moon = new THREE.Mesh(new THREE.IcosahedronGeometry(mr, 2), new THREE.MeshStandardMaterial({ color: 0xb8c4cc, emissive: 0x223038, roughness: 1, flatShading: true, fog: false }));
      moon.position.x = r * (2.6 + i * 0.7);
      pivot.add(moon);
      g.add(pivot);
      moons.push({ pivot, speed: 0.05 + Math.random() * 0.08 });
    }

    // Place it ahead, off to one side, so the route passes by
    const base = _v1.copy(ship.fwd);
    const ng = route.gates.find((gt) => !gt.done);
    if (ng) base.lerp(ng.dir, 0.5).normalize();
    const dist = first ? 700 : 1100 + Math.random() * 400;
    const side = Math.random() < 0.5 ? -1 : 1;
    g.position.copy(ship.pos).addScaledVector(base, dist)
      .addScaledVector(ship.right, side * (r * (hasRing ? 2.6 : 1.4) + 60 + Math.random() * 120))
      .addScaledVector(ship.up, (Math.random() - 0.5) * 160);
    g.traverse((o) => { o.renderOrder = -5; });
    scene.add(g);
    planets.push({ mesh: g, body, belt, moons, r, announced: false });
  }

  function clearPlanets() {
    for (const p of planets) scene.remove(p.mesh);
    planets.length = 0;
  }

  function updatePlanets(dt) {
    for (let i = planets.length - 1; i >= 0; i--) {
      const p = planets[i];
      p.body.rotation.y += dt * 0.04;
      if (p.belt) p.belt.rotation.z += dt * 0.02;
      for (const m of p.moons) m.pivot.rotation.y += dt * m.speed;
      const d = p.mesh.position.distanceTo(ship.pos);
      if (!p.announced && d < p.r + 500) { p.announced = true; showToast(T('toast.planet')); }
      // Too close to the surface: the atmosphere throws the ship back
      if (d < p.r + 2.5) {
        _v1.copy(ship.pos).sub(p.mesh.position).normalize();
        ship.pos.copy(p.mesh.position).addScaledVector(_v1, p.r + 6);
        damagePlayer(T('toast.planetHit'), p.mesh.position.clone());
      }
      if (aheadOfShip(p.mesh.position) < -p.r * 2.5 - 150 || d > 2600) {
        scene.remove(p.mesh);
        planets.splice(i, 1);
      }
    }
    game.planetTimer -= dt;
    if (planets.length < 2 && game.planetTimer <= 0) {
      spawnPlanet();
      game.planetTimer = 14 + Math.random() * 10;
    }
  }

  function updateSpawners(dt) {
    // Slow shield repair (easier modes)
    if (D().regen && game.shields < game.maxShields) {
      game.regenT = (game.regenT || 0) + dt;
      if (game.regenT >= D().regen) {
        game.regenT = 0;
        game.shields += 1;
        showToast(T('toast.regen'));
      }
    }
    // Fighters from the second half of wave 1, more of them every wave
    game.fighterTimer -= dt;
    if (game.elapsed > D().fighterAt && game.fighterTimer <= 0) {
      const alive = targets.filter((t) => t.kind === 'fighter').length;
      const cap = Math.max(1, Math.min(D().capMax, D().capBase + game.wave));
      if (alive < cap) {
        const n = game.wave >= D().pairWave ? 2 : 1;
        for (let k = 0; k < n; k++) spawnTarget('fighter');
        if (!game.fightersSeen) { game.fightersSeen = true; showToast(T('toast.fighters')); }
      }
      game.fighterTimer = Math.max(4.5, 12 - game.wave * 0.9) * (0.8 + Math.random() * 0.4) * D().fighterGap;
    }
    game.satTimer -= dt;
    if (game.satTimer <= 0) {
      spawnTarget('satellite');
      game.satTimer = 16 + Math.random() * 10;
    }
    game.showerTimer -= dt;
    if (game.showerTimer <= 0 && game.elapsed > 20) {
      startMeteorShower();
      game.showerTimer = (38 + Math.random() * 20) * D().shower;
    }
    updateShower(dt);
  }

  /* On-screen radar: top view in the ship frame, ticks show height */
  function drawRadar() {
    const cv = hud.radar;
    if (!cv) return;
    const x = hud.radarCtx;
    const S = cv.width, c = S / 2, R = S / 2 - 6, RANGE = 190;
    x.clearRect(0, 0, S, S);
    x.fillStyle = 'rgba(2, 18, 9, 0.72)';
    x.beginPath(); x.arc(c, c, R + 4, 0, Math.PI * 2); x.fill();
    x.strokeStyle = 'rgba(0, 255, 118, 0.35)';
    x.lineWidth = 1.5;
    for (const k of [1, 0.66, 0.33]) { x.beginPath(); x.arc(c, c, R * k, 0, Math.PI * 2); x.stroke(); }
    x.beginPath(); x.moveTo(c, c); x.lineTo(c - R * 0.55, c - R * 0.83); x.moveTo(c, c); x.lineTo(c + R * 0.55, c - R * 0.83); x.stroke();
    const sweep = (performance.now() / 1000) % (Math.PI * 2);
    x.fillStyle = 'rgba(0, 255, 118, 0.12)';
    x.beginPath(); x.moveTo(c, c); x.arc(c, c, R, sweep, sweep + 0.5); x.closePath(); x.fill();
    const blip = (p, color, size, shape, edge) => {
      toShipLocal(p, _v1);
      let px = _v1.x / RANGE, pz = _v1.z / RANGE;
      const len = Math.hypot(px, pz);
      if (len > 1) { if (!edge) return; px /= len; pz /= len; }
      const bx = c + px * R, by = c + pz * R;
      const h = clamp(-_v1.y / RANGE * R * 0.6, -12, 12);
      x.strokeStyle = color;
      x.fillStyle = color;
      if (Math.abs(h) > 1.5) { x.beginPath(); x.moveTo(bx, by); x.lineTo(bx, by + h); x.stroke(); }
      x.beginPath();
      if (shape === 'tri') { x.moveTo(bx, by - size); x.lineTo(bx + size, by + size); x.lineTo(bx - size, by + size); x.closePath(); x.fill(); }
      else if (shape === 'ring') { x.arc(bx, by, size, 0, Math.PI * 2); x.stroke(); }
      else { x.arc(bx, by, size, 0, Math.PI * 2); x.fill(); }
    };
    for (const p of planets) blip(p.mesh.position, 'rgba(184, 246, 255, 0.5)', 7, 'ring', true);
    const ng = route.gates.find((gt) => !gt.done);
    if (ng) blip(ng.pos, '#7ce8ff', 5, 'ring', true);
    for (const cp of capsules) blip(cp.mesh.position, '#ffffff', 2.5);
    for (const t of targets) {
      if (t.kind === 'fighter') blip(t.mesh.position, '#ff7a3d', 4.5, 'tri', true);
      else if (t.kind === 'satellite') blip(t.mesh.position, '#26ffd8', 3);
      else if (t.kind === 'meteor') blip(t.mesh.position, '#ffb347', 1.6);
      else blip(t.mesh.position, '#ff4d6d', 2.6);
    }
    for (const es of enemyShots) blip(es.mesh.position, '#ff9a9a', 1.2);
    if (boss) blip(boss.mesh.position, '#ffe066', 7, 'dot', true);
    x.fillStyle = '#E2FFEE';
    x.beginPath(); x.moveTo(c, c - 6); x.lineTo(c + 4, c + 4); x.lineTo(c - 4, c + 4); x.closePath(); x.fill();
  }

  /* Rear-view mirror: a second small render of what is behind the ship */
  function renderMirror() {
    const show = !input.lookBack && !game.over;
    if (hud.mirror) hud.mirror.hidden = !show;
    if (hud.backLabel) hud.backLabel.hidden = !input.lookBack;
    if (!show || !hud.mirror) return;
    const r = hud.mirror.getBoundingClientRect();
    if (r.width < 10) return;
    if (!rearCam) rearCam = new THREE.PerspectiveCamera(58, 3, 0.1, 3200);
    rearCam.aspect = r.width / r.height;
    rearCam.updateProjectionMatrix();
    shipPoint(0, 0.7, 2.4, rearCam.position);
    rearCam.quaternion.copy(ship.quat).multiply(_q.setFromAxisAngle(AX_Y, Math.PI));
    rearCam.updateMatrixWorld();
    const sky = skyGroup.position.clone();
    skyGroup.position.copy(rearCam.position);
    const wasShip = shipGroup.visible;
    shipGroup.visible = false;
    const y = viewH - r.bottom;
    renderer.setScissorTest(true);
    renderer.setScissor(r.left, y, r.width, r.height);
    renderer.setViewport(r.left, y, r.width, r.height);
    renderer.setClearColor(0x010a06, 1);
    renderer.clear();
    renderer.render(scene, rearCam);
    renderer.setClearColor(0x000000, 0);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, viewW, viewH);
    skyGroup.position.copy(sky);
    shipGroup.visible = wasShip;
  }

  /* ---------- Main 60fps Loop ---------- */
  let lastFrame = performance.now();
  const _proj = new THREE.Vector3();
  const scr = { x: 0, y: 0, behind: false, nx: 0, ny: 0 };

  function wrapAround(arr, c, box) {
    const half = box / 2;
    for (let i = 0; i < arr.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        const d = arr[i + k] - c[k];
        if (d > half) arr[i + k] -= box;
        else if (d < -half) arr[i + k] += box;
      }
    }
  }

  function toScreen(p) {
    _proj.copy(p).project(camera);
    scr.behind = _proj.z > 1;
    scr.nx = _proj.x;
    scr.ny = _proj.y;
    scr.x = (_proj.x + 1) * 0.5 * viewW;
    scr.y = (1 - _proj.y) * 0.5 * viewH;
    return scr;
  }

  function updateFlight(rawDt, dt) {
    const spec = getShipSpec();
    const agility = spec.id === 'phantom' ? 1.18 : spec.id === 'valkyrie' ? 0.86 : 1;

    // 1) Aim direction: the mouse (or the touch stick) moves the aim, the camera follows it
    let yawIn = 0, pitchIn = 0;
    if (input.lookBack) {
      // Turret mode: the mouse / stick moves only the turret, the autopilot follows the route
      if (input.locked) {
        game.tYaw = clamp(game.tYaw - input.mdx * MOUSE_SENS, -1.4, 1.4);
        game.tPitch = clamp(game.tPitch - input.mdy * MOUSE_SENS, -0.35, 1.0);
      } else if (input.stickId !== null) {
        game.tYaw = clamp(game.tYaw - input.stickX * 1.6 * rawDt, -1.4, 1.4);
        game.tPitch = clamp(game.tPitch - input.stickY * 1.2 * rawDt, -0.35, 1.0);
      } else if (input.mouseIn && !isCoarse) {
        game.tYaw = clamp(-((game.pointerX / Math.max(1, viewW)) * 2 - 1) * 1.3, -1.4, 1.4);
        game.tPitch = clamp(-((game.pointerY / Math.max(1, viewH)) * 2 - 1) * 0.8 + 0.1, -0.35, 1.0);
      }
      const ng = route.gates.find((gt) => !gt.done);
      _v1.copy(ng ? ng.pos : _v2.copy(ship.pos).addScaledVector(ship.fwd, 100)).sub(ship.pos).normalize();
      _m4.lookAt(_v3.set(0, 0, 0), _v1, AX_Y);
      _q.setFromRotationMatrix(_m4);
      aimQ.slerp(_q, Math.min(1, rawDt * 2.2));
    }
    if (input.lookBack) {
      // autopilot owns the aim
    } else if (input.locked) {
      yawIn = -input.mdx * MOUSE_SENS;
      pitchIn = -input.mdy * MOUSE_SENS;
    } else if (input.stickId !== null) {
      yawIn = -input.stickX * 1.9 * rawDt;
      pitchIn = -input.stickY * 1.5 * rawDt;
    } else if (input.mouseIn && !isCoarse) {
      // Without pointer lock the cursor offset from the centre acts as a virtual stick
      const dz = (v) => (Math.abs(v) < 0.1 ? 0 : (v - Math.sign(v) * 0.1) / 0.9);
      yawIn = -dz((game.pointerX / Math.max(1, viewW)) * 2 - 1) * 1.7 * rawDt;
      pitchIn = -dz((game.pointerY / Math.max(1, viewH)) * 2 - 1) * 1.3 * rawDt;
    }
    input.mdx = 0;
    input.mdy = 0;
    if (yawIn) aimQ.multiply(_q.setFromAxisAngle(AX_Y, yawIn));
    if (pitchIn) aimQ.multiply(_q.setFromAxisAngle(AX_X, pitchIn));
    aimDir.set(0, 0, -1).applyQuaternion(aimQ);
    // Keep the horizon level unless the aim is close to vertical (loops still work)
    _v1.set(1, 0, 0).applyQuaternion(aimQ);
    _v2.set(0, 1, 0).applyQuaternion(aimQ);
    const aimBank = Math.atan2(-_v1.y, _v2.y);
    const levelK = (1 - Math.min(1, Math.abs(aimDir.y) / 0.92)) * Math.min(1, rawDt * 4);
    aimQ.multiply(_q.setFromAxisAngle(AX_Z, aimBank * levelK)).normalize();

    // 2) The ship chases the aim: bank into the turn, pull the nose, a touch of rudder
    _local.copy(aimDir).applyQuaternion(ship.inv);
    const yawErr = Math.atan2(_local.x, -_local.z);
    const pitchErr = Math.atan2(_local.y, Math.hypot(_local.x, _local.z));
    const bank = Math.atan2(-ship.right.y, ship.up.y);
    let rollRate;
    if (input.rollL || input.rollR) {
      rollRate = ((input.rollR ? 1 : 0) - (input.rollL ? 1 : 0)) * 3.0;
    } else {
      let desired = 0;
      _v1.crossVectors(ship.fwd, AX_Y);
      if (_v1.lengthSq() > 0.02) {
        _v1.normalize();
        desired = clamp(Math.asin(clamp(aimDir.dot(_v1), -1, 1)) * 2.6, -1.3, 1.3);
      }
      let err = desired - bank;
      if (err > Math.PI) err -= Math.PI * 2;
      if (err < -Math.PI) err += Math.PI * 2;
      rollRate = clamp(err * 4.5, -3.2, 3.2);
    }
    const pitchRate = clamp(pitchErr * 4, -1.8, 1.8) * agility;
    const yawRate = clamp(yawErr * 2.4, -0.85, 0.85) * agility;
    const rdt = rawDt * (0.55 + 0.45 * game.timeScale);
    ship.quat.multiply(_q.setFromAxisAngle(AX_X, pitchRate * rdt));
    ship.quat.multiply(_q.setFromAxisAngle(AX_Y, -yawRate * rdt));
    ship.quat.multiply(_q.setFromAxisAngle(AX_Z, -rollRate * rdt * agility));
    ship.quat.normalize();
    ship.inv.copy(ship.quat).invert();
    ship.fwd.set(0, 0, -1).applyQuaternion(ship.quat);
    ship.right.set(1, 0, 0).applyQuaternion(ship.quat);
    ship.up.set(0, 1, 0).applyQuaternion(ship.quat);

    // 3) Throttle
    if (input.thrUp) ship.throttle = Math.min(1, ship.throttle + rawDt * 0.7);
    if (input.thrDown) ship.throttle = Math.max(0, ship.throttle - rawDt * 0.7);
    const targetSpeed = THREE.MathUtils.lerp(SPEED_MIN, SPEED_MAX, ship.throttle) * (game.overdrive > 0 ? 1.12 : 1);
    ship.speed += (targetSpeed - ship.speed) * (1 - Math.exp(-2.2 * rawDt));
    ship.vel.copy(ship.fwd).multiplyScalar(ship.speed * game.timeScale);
    ship.pos.addScaledVector(ship.fwd, ship.speed * dt);
  }

  function updateCamera(rawDt) {
    game.shake = Math.max(0, game.shake - rawDt * 2.8);
    const shakeX = (Math.random() - 0.5) * game.shake * 0.65;
    const shakeY = (Math.random() - 0.5) * game.shake * 0.65;
    const targetFov = game.firstPerson ? (game.slowMo ? 68 : 74) : (game.slowMo ? 58 : 63);
    game.curFov += (targetFov - game.curFov) * (1 - Math.exp(-8 * rawDt));
    camera.fov = game.curFov;
    camera.updateProjectionMatrix();

    if (input.lookBack) {
      // Sitting in the cockpit, turned around: hull, engines and the turret below
      camera.quaternion.copy(rearQ);
      shipPoint(shakeX * 0.2, 0.95 + shakeY * 0.2, -0.75, camera.position);
      camQ.copy(aimQ);
    } else if (game.firstPerson) {
      camera.quaternion.copy(ship.quat);
      shipPoint(shakeX * 0.25, 0.3 + shakeY * 0.25, -0.1, camera.position);
    } else {
      camQ.slerp(aimQ, 1 - Math.exp(-9 * rawDt));
      camera.quaternion.copy(camQ);
      camera.position.set(shakeX, 2.2 + shakeY, 8.6).applyQuaternion(camQ).add(ship.pos);
    }
    camera.updateMatrixWorld();
    skyGroup.position.copy(camera.position);
    if (cockpitGroup) {
      cockpitGroup.visible = game.firstPerson && !input.lookBack;
      if (rearFrame) rearFrame.visible = input.lookBack;
      cockpitGroup.scale.x = clamp(camera.aspect / 1.7, 0.5, 1);
    }
  }

  function updateFlightHud() {
    // Gun reticle: where the nose (or the soft lock) points
    if (crosshairEl) {
      if (input.lookBack) toScreen(_v1.copy(ship.pos).addScaledVector(rearDir, 120));
      else toScreen(game.lockedTarget ? aimPoint : shipPoint(0, 0, -120, _v1));
      crosshairEl.style.left = `${scr.x}px`;
      crosshairEl.style.top = `${scr.y}px`;
    }
    // Mouse-aim circle: where the pilot wants to fly
    if (hud.aim) {
      toScreen(_v1.copy(ship.pos).addScaledVector(aimDir, 150));
      hud.aim.style.transform = `translate(${scr.x}px, ${scr.y}px)`;
      hud.aim.hidden = scr.behind || input.lookBack;
    }
    // Next gate: bracket on screen or an arrow on the edge
    const ng = route.gates.find((gt) => !gt.done);
    if (hud.gate && ng) {
      toScreen(ng.pos);
      let nx = scr.nx, ny = scr.ny;
      if (scr.behind) { nx = -nx; ny = -ny; }
      const on = !scr.behind && Math.abs(nx) < 0.92 && Math.abs(ny) < 0.86;
      if (!on) {
        if (Math.abs(nx) < 0.01 && Math.abs(ny) < 0.01) ny = -1;
        const m = Math.max(Math.abs(nx) / 0.9, ny < 0 ? -ny / (game.firstPerson ? 0.4 : 0.5) : ny / 0.68);
        nx /= m; ny /= m;
      }
      const x = (nx + 1) * 0.5 * viewW;
      const y = (1 - ny) * 0.5 * viewH;
      hud.gate.style.transform = `translate(${x}px, ${y}px)`;
      hud.gate.classList.toggle('is-off', !on);
      hud.gateArrow.style.transform = `rotate(${Math.atan2(-ny, nx)}rad)`;
      hud.gateDist.textContent = T('gateDist', { d: Math.round(ship.pos.distanceTo(ng.pos) * 10) });
    }
    if (hud.speed) hud.speed.textContent = String(Math.round(ship.speed * 10));
    if (hud.thr) hud.thr.style.width = `${Math.round(ship.throttle * 100)}%`;
    if (hud.gates) hud.gates.textContent = String(route.passed);
    if (hud.missiles) hud.missiles.textContent = `${game.missiles}/${MISSILE_MAX}`;
    if (hud.mlock) {
      const lk = game.missileLock;
      if (lk) {
        toScreen(lk.mesh.position);
        hud.mlock.hidden = scr.behind;
        hud.mlock.style.transform = `translate(${scr.x}px, ${scr.y}px)`;
      } else {
        hud.mlock.hidden = true;
      }
    }
    if (hud.lockHint) hud.lockHint.hidden = isCoarse || input.locked || paused || game.over || !supportsLock;
  }

  function tick(now) {
    if (!running) return;
    rafId = requestAnimationFrame(tick);

    const rawDt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    if (paused) return;

    // Smooth Bullet Time with Hysteresis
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

    const spec = getShipSpec();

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
            2: T('toast.wave2'),
            4: T('toast.wave4'),
            5: T('toast.wave5'),
          };
          showToast(unlocks[game.wave] || T('toast.waveN', { n: game.wave }));
        }
      }

      if (game.comboTimer > 0) {
        game.comboTimer -= rawDt;
        if (game.comboTimer <= 0) game.combo = 1;
      }
      if (game.overdrive > 0) game.overdrive = Math.max(0, game.overdrive - rawDt);
      if (game.credits2x > 0) game.credits2x = Math.max(0, game.credits2x - rawDt);
      if (game.invuln > 0) game.invuln = Math.max(0, game.invuln - rawDt);

      updateFlight(rawDt, dt);
      updateRoute(rawDt);
      computeAimPoint();

      shipGroup.visible = input.lookBack || (!game.firstPerson && (game.invuln <= 0 || Math.floor(now / 70) % 2 === 0));
      shipGroup.position.copy(ship.pos);
      shipGroup.quaternion.copy(ship.quat);

      if (shieldBubbleMesh && shieldBubbleMesh.visible) {
        shieldBubbleMesh.rotation.y += rawDt * 1.4;
      }

      const thrustScale = 0.55 + ship.throttle * 0.7 + Math.sin(now * 0.03) * 0.2 + (game.slowMo ? 0.55 : 0);
      for (const eng of engineGlows) eng.scale.set(1, 1, thrustScale);

      // Autonomous Drones & Auto-Fire (they fly in formation on the wings)
      if (droneLeftMesh) {
        droneLeftMesh.visible = !game.firstPerson;
        shipPoint(-spec.wingSpan - 0.85, Math.sin(now * 0.004) * 0.35, 0.3, droneLeftMesh.position);
        droneLeftMesh.quaternion.copy(ship.quat);
        droneLeftMesh.rotateY(now * 0.0025);
        game.droneCooldownL -= rawDt;
        if (game.droneCooldownL <= 0) {
          game.droneCooldownL = 0.52;
          fireDroneAtNearest(droneLeftMesh.position, 0x26ffd8);
        }
      }
      if (turretRightMesh) {
        turretRightMesh.visible = !game.firstPerson;
        shipPoint(spec.wingSpan + 0.85, Math.cos(now * 0.004) * 0.35, 0.3, turretRightMesh.position);
        turretRightMesh.quaternion.copy(ship.quat);
        turretRightMesh.rotateZ(-now * 0.0028);
        game.droneCooldownR -= rawDt;
        if (game.droneCooldownR <= 0) {
          game.droneCooldownR = 0.38;
          fireDroneAtNearest(turretRightMesh.position, 0xffe066);
        }
      }

      // Firing
      game.fireCooldown = Math.max(0, game.fireCooldown - rawDt);
      if ((game.firing || game.spaceHeld) && !input.lookBack && game.fireCooldown <= 0) {
        firePlayerWeapons();
        game.fireCooldown = (game.overdrive > 0 ? 0.11 : 0.155) * spec.fireMult;
      }

      updateSpawners(dt);
      updatePlanets(dt);
      updateRearAim();
      updateRearTurret(rawDt);
      animateRearTurret(rawDt);

      // Spawning enemies & capsules
      game.spawnTimer -= dt;
      if (game.spawnTimer <= 0) {
        spawnTarget();
        game.spawnTimer = Math.max(0.24, 0.86 - game.wave * 0.055) * (0.75 + Math.random() * 0.5) * D().spawn;
      }

      game.capsuleTimer -= rawDt;
      if (game.capsuleTimer <= 0) {
        spawnCapsule();
        game.capsuleTimer = 10 + Math.random() * 6;
      }
    }

    updateCamera(rawDt);
    updateMissiles(dt, rawDt);

    // Cockpit guns: recoil and muzzle flash
    for (const m of muzzles) {
      m.kick = Math.max(0, m.kick - rawDt * 11);
      m.gun.position.z = m.baseZ + m.kick * 0.09;
      m.flash.visible = game.firstPerson && m.kick > 0.4;
      if (m.flash.visible) m.flash.scale.setScalar(0.7 + Math.random() * 0.6);
    }
    if (game.firstPerson) {
      cockpitTimer -= rawDt;
      if (cockpitTimer <= 0) { cockpitTimer = 0.12; drawCockpitScreen(); }
    }

    // Stars and snow are fixed in the world and wrap around the ship
    const c = [ship.pos.x, ship.pos.y, ship.pos.z];
    wrapAround(starGeo.attributes.position.array, c, STAR_BOX);
    starGeo.attributes.position.needsUpdate = true;
    const snArr = snowGeo.attributes.position.array;
    for (let i = 0; i < snArr.length; i += 3) {
      snArr[i + 1] -= 2.4 * dt;
      snArr[i] += Math.sin(now * 0.001 + i) * 0.6 * dt;
    }
    wrapAround(snArr, c, SNOW_BOX);
    snowGeo.attributes.position.needsUpdate = true;

    const hitWin = 1.3 + (ship.speed + 30) * dt * 0.6;

    // Step Lasers
    for (let i = lasers.length - 1; i >= 0; i--) {
      const l = lasers[i];
      l.age += rawDt;
      l.prev.copy(l.mesh.position);
      l.mesh.position.addScaledVector(l.vel, rawDt);
      if (l.age > 1.1) {
        scene.remove(l.mesh);
        lasers.splice(i, 1);
      }
    }

    // Step Effect Capsules (collect by flying into them OR shooting them!)
    for (let i = capsules.length - 1; i >= 0; i--) {
      const cp = capsules[i];
      cp.mesh.rotation.y += 2.5 * rawDt;
      cp.mesh.rotation.x += 1.4 * rawDt;

      let picked = false;
      for (let j = lasers.length - 1; j >= 0; j--) {
        if (segHit(lasers[j].prev, lasers[j].mesh.position, cp.mesh.position, cp.radius + 0.65)) {
          scene.remove(lasers[j].mesh);
          lasers.splice(j, 1);
          picked = true;
          break;
        }
      }
      if (!picked && !game.over && hitsShip(cp.mesh.position, cp.radius, hitWin)) picked = true;
      if (picked) {
        spawnExplosion(cp.mesh.position, cp.color, 14);
        scene.remove(cp.mesh);
        capsules.splice(i, 1);
        applyCapsule(cp);
        continue;
      }
      if (aheadOfShip(cp.mesh.position) < -25 || cp.mesh.position.distanceToSquared(ship.pos) > 260 * 260) {
        scene.remove(cp.mesh);
        capsules.splice(i, 1);
      }
    }

    // Step Boss: it paces the pilot from a slowly turning frame, so you have to turn to face it
    if (boss) {
      boss.phase += dt;
      boss.frame.slerp(ship.quat, Math.min(1, dt * 0.45));
      _v1.set(Math.sin(boss.phase * 0.9) * 6.8, 0.8 + Math.cos(boss.phase * 1.2) * 2.5, -36).applyQuaternion(boss.frame).add(ship.pos);
      _v2.copy(boss.mesh.position);
      boss.mesh.position.lerp(_v1, Math.min(1, dt * 1.4));
      if (dt > 0) boss.vel.subVectors(boss.mesh.position, _v2).divideScalar(dt);
      boss.ring1.rotation.z += dt * 1.6;
      boss.ring2.rotation.y -= dt * 1.9;

      boss.fireTimer -= dt;
      if (!game.over && boss.fireTimer <= 0) {
        boss.fireTimer = Math.max(0.85, 1.75 - game.wave * 0.06);
        const angles = boss.pattern === 'fan' ? [-0.18, 0, 0.18] : boss.pattern === 'double' ? [-0.09, 0.09] : [0];
        for (const a of angles) spawnEnemyShot(boss.mesh.position, boss.color, 25 + game.wave * 1.4, new THREE.IcosahedronGeometry(0.55, 0), a);
      }

      for (let j = lasers.length - 1; j >= 0; j--) {
        const l = lasers[j];
        if (segHit(l.prev, l.mesh.position, boss.mesh.position, boss.radius + 0.75)) {
          scene.remove(l.mesh);
          lasers.splice(j, 1);
          boss.hp -= l.damage;
          spawnExplosion(l.mesh.position, boss.color, 5);
          hitMarker(false);
          if (boss.hp <= 0) { defeatBoss(); break; }
        }
      }
    }

    // Step Enemy Shots
    for (let i = enemyShots.length - 1; i >= 0; i--) {
      const es = enemyShots[i];
      es.age += dt;
      es.mesh.position.addScaledVector(es.vel, dt);
      if (!es.bolt) {
        es.mesh.rotation.x += 4 * dt;
        es.mesh.rotation.y += 4 * dt;
      }

      let shotDown = false;
      for (let j = lasers.length - 1; j >= 0; j--) {
        if (segHit(lasers[j].prev, lasers[j].mesh.position, es.mesh.position, 1.15)) {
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

      if (!game.over && hitsShip(es.mesh.position, 0.55, hitWin)) {
        scene.remove(es.mesh);
        enemyShots.splice(i, 1);
        damagePlayer(T('toast.enemyHit'), _v2.copy(es.vel).normalize().multiplyScalar(-25).add(ship.pos).clone());
        continue;
      }

      if (es.age > 6 || (es.bolt ? es.mesh.position.distanceToSquared(ship.pos) > 220 * 220 : aheadOfShip(es.mesh.position) < -20)) {
        scene.remove(es.mesh);
        enemyShots.splice(i, 1);
      }
    }

    // Step Targets
    for (let i = targets.length - 1; i >= 0; i--) {
      const t = targets[i];
      t.phase += dt;
      t.life += dt;
      if (t.kind === 'fighter') {
        updateFighter(t, dt);
      } else if (t.kind === 'drone' && t.life < 12) {
        // Hunters weave toward a point just ahead of the pilot
        _v1.copy(ship.pos).addScaledVector(ship.fwd, 10).addScaledVector(ship.right, Math.sin(t.phase * 2.4) * 5).sub(t.mesh.position);
        _v1.normalize().multiplyScalar(t.speed * 0.9);
        t.vel.lerp(_v1, Math.min(1, dt * 1.6));
      } else if (t.kind === 'sniper' && t.life < 10) {
        // Snipers keep station ahead of the pilot and shoot
        _v1.copy(ship.pos).addScaledVector(ship.fwd, 46).addScaledVector(ship.right, t.ox).addScaledVector(ship.up, t.oy).sub(t.mesh.position);
        t.vel.copy(ship.fwd).multiplyScalar(ship.speed).addScaledVector(_v1, 1.1);
      }
      t.mesh.position.addScaledVector(t.vel, dt);
      if (t.kind === 'mine') {
        const pulse = 1 + Math.sin(t.phase * 6) * 0.16;
        t.mesh.scale.setScalar(pulse);
      }
      t.mesh.rotation.x += t.rx * dt;
      t.mesh.rotation.y += t.ry * dt;

      if (t.kind === 'satellite') {
        const bc = t.mesh.getObjectByName('beacon');
        if (bc) bc.visible = Math.floor(t.phase * 2) % 2 === 0;
      }

      if (t.canShoot && !game.over) {
        const a = aheadOfShip(t.mesh.position);
        if (a > 8 && a < 90) {
          t.fireTimer -= dt;
          if (t.fireTimer <= 0) {
            t.fireTimer = t.kind === 'sniper' ? 1.5 : 2.1;
            spawnEnemyShot(t.mesh.position, t.color, t.kind === 'sniper' ? 36 : 26, new THREE.OctahedronGeometry(0.42, 0));
          }
        }
      }

      let destroyed = false;
      for (let j = lasers.length - 1; j >= 0; j--) {
        const l = lasers[j];
        if (segHit(l.prev, l.mesh.position, t.mesh.position, t.radius + 0.72)) {
          scene.remove(l.mesh);
          lasers.splice(j, 1);
          t.hp -= l.damage;
          if (t.hp <= 0) { destroyed = true; break; }
          spawnExplosion(l.mesh.position, t.color, 5);
          hitMarker(false);
        }
      }

      if (destroyed) {
        killTarget(t);
        continue;
      }

      if (!game.over && hitsShip(t.mesh.position, t.radius, hitWin)) {
        spawnExplosion(t.mesh.position, t.color, 16);
        scene.remove(t.mesh);
        targets.splice(i, 1);
        damagePlayer(T('toast.collision'), t.mesh.position.clone());
        continue;
      }

      const gone = t.kind === 'fighter'
        ? t.life > 45 || t.mesh.position.distanceToSquared(ship.pos) > 320 * 320
        : aheadOfShip(t.mesh.position) < -25 || t.life > 30 || t.mesh.position.distanceToSquared(ship.pos) > 280 * 280;
      if (gone) {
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
        r.mesh.position.addScaledVector(r.dir, rawDt * 45);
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
    updateFlightHud();
    drawRadar();
    renderer.render(scene, camera);
    renderMirror();
  }

  function spawnEnemyShot(from, color, speed, geo, spin = 0) {
    const orb = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color }));
    orb.position.copy(from);
    // Lead the moving pilot a little
    const dist = from.distanceTo(ship.pos);
    const lead = (ship.speed * dist) / (speed + ship.speed + 1) * 0.8;
    _v1.copy(ship.pos).addScaledVector(ship.fwd, lead).sub(from).normalize();
    if (spin) _v1.applyAxisAngle(ship.up, spin);
    scene.add(orb);
    enemyShots.push({ mesh: orb, vel: _v1.clone().multiplyScalar(speed), color, age: 0 });
  }

  /* ---------- Flight HUD (aim circle, gate marker, speed panel, touch stick) ---------- */
  const supportsLock = 'requestPointerLock' in webglCanvas && !isCoarse;
  const hud = {};
  function buildFlightHud() {
    const make = (cls, html, parent = overlay) => {
      const el = document.createElement('div');
      el.className = cls;
      el.setAttribute('aria-hidden', 'true');
      if (html) el.innerHTML = html;
      parent.appendChild(el);
      return el;
    };
    hud.aim = make('mx-aim');
    hud.gate = make('mx-gate', '<i class="mx-gate__ring"></i><i class="mx-gate__arrow"></i><b></b>');
    hud.gateArrow = hud.gate.querySelector('.mx-gate__arrow');
    hud.gateDist = hud.gate.querySelector('b');
    const panel = make('mx-flight', `
      <div><small>${T('hud.speed')}</small><strong>0</strong><span class="mx-meter mx-meter--cyan"><b></b></span></div>
      <div><small>${T('hud.gates')}</small><strong>0</strong></div>
      <div><small>${T(isCoarse ? 'hud.missilesTouch' : 'hud.missiles')}</small><strong>6</strong></div>
      <p>${T(isCoarse ? 'flightHelpTouch' : 'flightHelp')}</p>`);
    const strongs = panel.querySelectorAll('strong');
    hud.speed = strongs[0];
    hud.gates = strongs[1];
    hud.thr = panel.querySelector('.mx-meter b');
    hud.missiles = strongs[2];
    hud.dmg = make('mx-dmg');
    hud.flash = make('mx-hitflash');
    hud.mlock = make('mx-mlock', `<b>${T('lock')}</b>`);
    hud.mlock.hidden = true;
    hud.mirror = make('mx-mirror', `<b>${T('mirror')}</b>`);
    hud.mirror.hidden = true;
    hud.backLabel = make('mx-backlabel', T('lookBack'));
    hud.backLabel.hidden = true;
    hud.radar = document.createElement('canvas');
    hud.radar.className = 'mx-radar';
    hud.radar.width = 180;
    hud.radar.height = 180;
    hud.radar.setAttribute('aria-hidden', 'true');
    overlay.appendChild(hud.radar);
    hud.radarCtx = hud.radar.getContext('2d');
    // Touch: missile button next to EMP
    const pad = document.getElementById('mxTouchPad');
    if (pad && touchEmpBtn) {
      const right = document.createElement('div');
      right.className = 'touch-pad__right';
      pad.insertBefore(right, touchEmpBtn);
      const mBtn = document.createElement('button');
      mBtn.type = 'button';
      mBtn.className = 'touch-btn touch-btn--pill touch-btn--amber';
      mBtn.textContent = T('touchMissile');
      mBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fireMissile(); });
      right.append(mBtn, touchEmpBtn);
      if (touchFocusBtn) {
        const left = document.createElement('div');
        left.className = 'touch-pad__left';
        pad.insertBefore(left, touchFocusBtn);
        const bBtn = document.createElement('button');
        bBtn.type = 'button';
        bBtn.className = 'touch-btn touch-btn--pill touch-btn--pink';
        bBtn.textContent = T('touchBack');
        const on = (e) => { e.preventDefault(); e.stopPropagation(); input.lookBack = true; bBtn.classList.add('is-held'); };
        const off = (e) => { e.preventDefault(); input.lookBack = false; bBtn.classList.remove('is-held'); };
        bBtn.addEventListener('pointerdown', on);
        bBtn.addEventListener('pointerup', off);
        bBtn.addEventListener('pointercancel', off);
        bBtn.addEventListener('pointerleave', off);
        left.append(touchFocusBtn, bBtn);
      }
    }
    hud.lockHint = make('mx-lockhint', T('lockHint'));
    hud.lockHint.hidden = true;
    hud.stick = make('mx-stick', '<i></i>');
    hud.stickKnob = hud.stick.querySelector('i');
    hud.stick.hidden = true;
  }
  buildFlightHud();

  function releaseMouse() {
    if (document.pointerLockElement === webglCanvas) {
      input.unlockQuiet = true;
      document.exitPointerLock();
    }
  }

  function grabMouse() {
    if (!supportsLock || input.locked || !running || paused || game.over) return;
    try {
      const r = webglCanvas.requestPointerLock();
      if (r && typeof r.catch === 'function') r.catch(() => {});
    } catch {}
  }

  document.addEventListener('pointerlockchange', () => {
    const was = input.locked;
    input.locked = document.pointerLockElement === webglCanvas;
    if (was && !input.locked) {
      // Esc in pointer lock only releases the mouse: treat it as a pause
      if (!input.unlockQuiet && running && !paused && !game.over) openPauseModal();
      input.unlockQuiet = false;
    }
  });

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
    if (isCoarse) setTimeout(() => showToast(T('toast.touchHelp')), 1700);
  }

  function closeMatrixGame() {
    running = false;
    paused = false;
    cancelAnimationFrame(rafId);
    game.firing = false;
    game.shiftHeld = false;
    game.spaceHeld = false;
    Object.assign(input, { rollL: false, rollR: false, thrUp: false, thrDown: false, stickId: null, fireId: null, stickX: 0, stickY: 0 });
    if (hud.stick) hud.stick.hidden = true;
    releaseMouse();
    overlay.classList.remove('is-open');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-matrix-active');
    setTimeout(() => { if (!running) overlay.hidden = true; }, 320);
  }

  function toggleCamera() {
    game.firstPerson = !game.firstPerson;
    camBtn.textContent = T(game.firstPerson ? 'btn.cam1' : 'btn.cam3');
    cockpitTimer = 0;
    camQ.copy(game.firstPerson ? ship.quat : aimQ);
    showToast(T(game.firstPerson ? 'toast.view1' : 'toast.view3'));
  }

  function toggleMute() {
    muted = !muted;
    muteBtn.textContent = T(muted ? 'btn.soundOff' : 'btn.soundOn');
  }

  function openShopModal() {
    if (!running) return;
    paused = true;
    releaseMouse();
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
    releaseMouse();
    shopModal.hidden = true;
    boardModal.hidden = false;
    hudBoardList.innerHTML = `<div class="mx-board__empty">${T('board.loading')}</div>`;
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
      const nick = (nickInput.value || '').trim().slice(0, 24) || T('board.pilot');
      try { localStorage.setItem(NICK_KEY, nick); } catch {}
      saveBtn.disabled = true;
      saveStatusEl.textContent = T('over.saving');
      const res = await submitLeaderboardScore(nick, game.score, game.kills, game.wave);
      game.scoreSaved = true;
      saveStatusEl.textContent = T('over.saved', { rank: res.rank });
      renderBoard(overBoardList, res.scores, res.id);
    });
  }

  function openPauseModal() {
    if (!running || game.over) return;
    paused = true;
    game.firing = false;
    releaseMouse();
    if (pauseModal) pauseModal.hidden = false;
  }

  function closePauseModal() {
    if (pauseModal) pauseModal.hidden = true;
    if (!game.over) {
      paused = false;
      lastFrame = performance.now();
    }
  }

  /* ---------- Event Wiring: mouse-aim + W/S throttle, A/D roll, Space/Shift/E/B/V/Esc ---------- */
  launchBtn.addEventListener('click', openMatrixGame);
  exitBtn.addEventListener('click', closeMatrixGame);
  backBtn.addEventListener('click', closeMatrixGame);
  if (resumeBtn) resumeBtn.addEventListener('click', () => { closePauseModal(); grabMouse(); });
  if (pauseExitBtn) pauseExitBtn.addEventListener('click', closeMatrixGame);
  restartBtn.addEventListener('click', resetGame);
  camBtn.addEventListener('click', toggleCamera);
  muteBtn.addEventListener('click', toggleMute);
  if (shopBtn) shopBtn.addEventListener('click', openShopModal);
  if (shopCloseBtn) shopCloseBtn.addEventListener('click', () => { closeShopModal(); grabMouse(); });
  if (boardBtn) boardBtn.addEventListener('click', openBoardModal);
  if (boardCloseBtn) boardCloseBtn.addEventListener('click', () => { closeBoardModal(); grabMouse(); });

  window.addEventListener('resize', () => { if (running) resizeGame(); });

  const FLIGHT_KEYS = {
    KeyW: 'thrUp', ArrowUp: 'thrUp', KeyS: 'thrDown', ArrowDown: 'thrDown',
    KeyA: 'rollL', ArrowLeft: 'rollL', KeyD: 'rollR', ArrowRight: 'rollR',
  };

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
    if (FLIGHT_KEYS[e.code]) { e.preventDefault(); input[FLIGHT_KEYS[e.code]] = true; return; }
    if (e.code === 'KeyC') {
      input.lookBack = true;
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
    if (FLIGHT_KEYS[e.code]) input[FLIGHT_KEYS[e.code]] = false;
    if (e.code === 'KeyC') input.lookBack = false;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') game.shiftHeld = false;
    if (e.code === 'Space') game.spaceHeld = false;
  });

  window.addEventListener('blur', () => {
    Object.assign(input, { rollL: false, rollR: false, thrUp: false, thrDown: false, lookBack: false });
    game.firing = false;
    game.spaceHeld = false;
    game.shiftHeld = false;
  });

  webglCanvas.addEventListener('contextmenu', (e) => { e.preventDefault(); });

  // Mouse: with pointer lock the movement turns the aim; without it the cursor works as a stick
  document.addEventListener('mousemove', (e) => {
    if (!running || !input.locked) return;
    input.mdx += e.movementX || 0;
    input.mdy += e.movementY || 0;
  });

  webglCanvas.addEventListener('pointermove', (e) => {
    if (!running) return;
    if (e.pointerType === 'touch') {
      if (e.pointerId === input.stickId) {
        const dx = e.clientX - input.stickOX;
        const dy = e.clientY - input.stickOY;
        const len = Math.hypot(dx, dy);
        const k = len > 56 ? 56 / len : 1;
        input.stickX = (dx * k) / 56;
        input.stickY = (dy * k) / 56;
        if (hud.stickKnob) hud.stickKnob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
      }
      return;
    }
    input.mouseIn = true;
    game.pointerX = e.clientX;
    game.pointerY = e.clientY;
  });

  webglCanvas.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') input.mouseIn = false; });

  webglCanvas.addEventListener('pointerdown', (e) => {
    if (!running || game.over || paused) return;
    ensureAudio();
    if (e.pointerType === 'touch') {
      e.preventDefault();
      // Left half: flight stick, right half: fire
      if (e.clientX < viewW * 0.5 && input.stickId === null) {
        input.stickId = e.pointerId;
        input.stickOX = e.clientX;
        input.stickOY = e.clientY;
        input.stickX = 0;
        input.stickY = 0;
        if (hud.stick) {
          hud.stick.hidden = false;
          hud.stick.style.left = `${e.clientX}px`;
          hud.stick.style.top = `${e.clientY}px`;
          hud.stickKnob.style.transform = 'translate(0, 0)';
        }
      } else if (input.fireId === null) {
        input.fireId = e.pointerId;
        game.firing = true;
      }
      try { webglCanvas.setPointerCapture(e.pointerId); } catch {}
      return;
    }
    if (e.button === 2) { fireMissile(); return; }
    if (supportsLock && !input.locked) grabMouse();
    game.firing = true;
  });

  const endPointer = (e) => {
    if (e.pointerType === 'touch') {
      if (e.pointerId === input.stickId) {
        input.stickId = null;
        input.stickX = 0;
        input.stickY = 0;
        if (hud.stick) hud.stick.hidden = true;
      }
      if (e.pointerId === input.fireId) {
        input.fireId = null;
        game.firing = false;
      }
      return;
    }
    game.firing = false;
  };
  window.addEventListener('pointerup', endPointer);
  window.addEventListener('pointercancel', endPointer);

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
