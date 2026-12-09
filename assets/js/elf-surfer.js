import * as THREE from 'three';

(() => {
  'use strict';

  const openBtn = document.getElementById('v3ElfBtn');
  const overlay = document.getElementById('elfGame');
  const canvas = document.getElementById('elfCanvas');
  const scoreEl = document.getElementById('elfScore');
  const giftsEl = document.getElementById('elfGifts');
  const speedEl = document.getElementById('elfSpeed');
  const bestEl = document.getElementById('elfBest');
  const toastEl = document.getElementById('elfToast');
  const pauseBtn = document.getElementById('elfPauseBtn');
  const muteBtn = document.getElementById('elfMuteBtn');
  const exitBtn = document.getElementById('elfExitBtn');
  const pauseModal = document.getElementById('elfPauseModal');
  const resumeBtn = document.getElementById('elfResumeBtn');
  const pauseExitBtn = document.getElementById('elfPauseExitBtn');
  const gameOverEl = document.getElementById('elfGameOver');
  const finalScoreEl = document.getElementById('elfFinalScore');
  const finalBestEl = document.getElementById('elfFinalBest');
  const finalGiftsEl = document.getElementById('elfFinalGifts');
  const restartBtn = document.getElementById('elfRestartBtn');
  const backBtn = document.getElementById('elfBackBtn');

  const leftBtn = document.getElementById('elfLeftBtn');
  const rightBtn = document.getElementById('elfRightBtn');
  const jumpBtn = document.getElementById('elfJumpBtn');
  const rollBtn = document.getElementById('elfRollBtn');

  if (!openBtn || !overlay || !canvas) return;
  const BEST_KEY = 'ttx_v3_elf_subway_best';
  const LANES = [-2.5, 0, 2.5];
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

  let initialized = false;
  let running = false;
  let paused = false;
  let rafId = 0;
  let muted = false;
  let audioCtx = null;

  let renderer, scene, camera;
  let elfGroup, legL, legR, armL, armR, snowGeo;
  let trackLines = [];

  function ensureAudio() {
    if (muted) return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function playTone(f1, f2, dur, type = 'sine', vol = 0.07) {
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
    score: 0,
    gifts: 0,
    best: Number(localStorage.getItem(BEST_KEY) || 0),
    speed: 22,
    lane: 1,
    x: 0,
    y: 0,
    vy: 0,
    rollTimer: 0,
    magnetTimer: 0,
    jetpackTimer: 0,
    spawnTimer: 0.4,
    decorTimer: 0.15,
    over: false,
    runPhase: 0,
  };

  const obstacles = [];
  const pickups = [];
  const decors = [];
  let toastTimer = 0;

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-show'), 1400);
  }

  function updateHUD() {
    if (scoreEl) scoreEl.textContent = String(Math.floor(st.score));
    if (giftsEl) giftsEl.textContent = String(st.gifts);
    if (speedEl) speedEl.textContent = `${(st.speed / 22).toFixed(1)}x`;
    if (bestEl) bestEl.textContent = String(Math.floor(st.best));
  }

  function buildElf() {
    const g = new THREE.Group();
    const green = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.38 });
    const red = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.38 });
    const skin = new THREE.MeshStandardMaterial({ color: 0xfde1cc, roughness: 0.45 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xffe066, metalness: 0.7, roughness: 0.25 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x141824, roughness: 0.55 });

    // Smooth capsule torso + rounded belt
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.42, 8, 16), green);
    torso.position.y = 1.12;
    g.add(torso);
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.06, 8, 20), dark);
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 0.9;
    g.add(belt);
    const buckle = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), gold);
    buckle.position.set(0, 0.9, -0.35);
    g.add(buckle);

    // Smooth head + Pointed Elf Hat
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), skin);
    head.position.y = 1.84;
    g.add(head);
    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 10, 20), red);
    trim.rotation.x = Math.PI / 2;
    trim.position.y = 2.02;
    g.add(trim);
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.86, 16), green);
    hat.position.set(0, 2.42, 0.1);
    hat.rotation.x = 0.24;
    g.add(hat);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 12), gold);
    bell.position.set(0, 2.8, 0.22);
    g.add(bell);

    // Rounded gift sack on back
    const pack = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 14), red);
    pack.scale.set(1.0, 1.1, 0.78);
    pack.position.set(0, 1.15, 0.36);
    g.add(pack);

    // Smooth capsule limbs
    const legGeo = new THREE.CapsuleGeometry(0.11, 0.44, 6, 12);
    legL = new THREE.Mesh(legGeo, dark); legL.position.set(-0.18, 0.36, 0);
    legR = new THREE.Mesh(legGeo, dark); legR.position.set(0.18, 0.36, 0);
    const armGeo = new THREE.CapsuleGeometry(0.09, 0.42, 6, 12);
    armL = new THREE.Mesh(armGeo, green); armL.position.set(-0.46, 1.14, 0);
    armR = new THREE.Mesh(armGeo, green); armR.position.set(0.46, 1.14, 0);
    g.add(legL, legR, armL, armR);
    return g;
  }

  function resize() {
    if (!renderer || !camera) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    camera.aspect = w / Math.max(1, h);
    camera.fov = w < 640 ? 68 : 56;
    camera.updateProjectionMatrix();
  }

  function initThree() {
    if (initialized) return;
    initialized = true;

    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070c18);
    scene.fog = new THREE.FogExp2(0x070c18, 0.015);

    camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.1, 140);
    camera.position.set(0, 4.4, 7.8);
    camera.lookAt(0, 1.4, -12);

    scene.add(new THREE.AmbientLight(0xb8d4ff, 0.85));
    const dir = new THREE.DirectionalLight(0xffffff, 1.15);
    dir.position.set(8, 16, 10);
    scene.add(dir);

    // Snowy ground plane
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 170),
      new THREE.MeshStandardMaterial({ color: 0x0e1729, roughness: 0.85 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, -68);
    scene.add(ground);

    // 3 glowing Subway-style code tracks
    const railMat = new THREE.MeshBasicMaterial({ color: 0x5684e8, transparent: true, opacity: 0.45 });
    for (const lx of LANES) {
      for (const ox of [-0.72, 0.72]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 160), railMat);
        rail.position.set(lx + ox, 0.03, -65);
        scene.add(rail);
      }
    }

    // Moving sleeper ties for speed sensation
    const tieGeo = new THREE.BoxGeometry(7.6, 0.04, 0.24);
    const tieMat = new THREE.MeshBasicMaterial({ color: 0x263a68 });
    for (let i = 0; i < 36; i++) {
      const m = new THREE.Mesh(tieGeo, tieMat);
      m.position.set(0, 0.02, 8 - i * 4.2);
      scene.add(m);
      trackLines.push(m);
    }

    // 3D Snowfall
    const sCount = 340;
    const sPos = new Float32Array(sCount * 3);
    for (let i = 0; i < sCount; i++) {
      sPos[i * 3] = (Math.random() - 0.5) * 28;
      sPos[i * 3 + 1] = Math.random() * 14;
      sPos[i * 3 + 2] = -Math.random() * 90 + 10;
    }
    snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    scene.add(new THREE.Points(
      snowGeo,
      new THREE.PointsMaterial({ color: 0xe2f4ff, size: 0.16, transparent: true, opacity: 0.75 })
    ));

    elfGroup = buildElf();
    scene.add(elfGroup);
    resize();
  }

  function spawnRow() {
    // Pick 1 or 2 lanes to block, always leaving at least 1 clear path!
    const z = -98;
    const blockedLanes = new Set();
    const count = Math.random() < 0.48 ? 2 : 1;

    for (let k = 0; k < count; k++) {
      const laneIdx = Math.floor(Math.random() * 3);
      if (blockedLanes.has(laneIdx)) continue;
      blockedLanes.add(laneIdx);
      const lx = LANES[laneIdx];
      const roll = Math.random();

      if (roll < 0.42) {
        // Long Server Train (must dodge lane!)
        const len = 9 + Math.random() * 6;
        const g = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(2.05, 2.55, len),
          new THREE.MeshStandardMaterial({ color: 0x1e2c52, roughness: 0.4, metalness: 0.35 })
        );
        body.position.y = 1.28;
        g.add(body);
        g.add(new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.BoxGeometry(2.08, 2.58, len)),
          new THREE.LineBasicMaterial({ color: 0x8298f0 })
        ).translateY(1.28));
        // Snow cap on train roof
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.16, len - 0.2), new THREE.MeshBasicMaterial({ color: 0xe6f2ff }));
        cap.position.y = 2.62;
        g.add(cap);
        g.position.set(lx, 0, z - len * 0.5);
        scene.add(g);
        obstacles.push({ mesh: g, lane: laneIdx, kind: 'train', halfLen: len * 0.5 });
      } else if (roll < 0.72) {
        // Low Bug Barrier (jump over!)
        const g = new THREE.Group();
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(2.0, 1.05, 0.55),
          new THREE.MeshStandardMaterial({ color: 0xd92d45, emissive: 0x4a0b16 })
        );
        bar.position.y = 0.52;
        g.add(bar);
        g.position.set(lx, 0, z);
        scene.add(g);
        obstacles.push({ mesh: g, lane: laneIdx, kind: 'low', halfLen: 0.45 });
      } else {
        // High Firewall Arch (roll under!)
        const g = new THREE.Group();
        const top = new THREE.Mesh(
          new THREE.BoxGeometry(2.15, 1.15, 0.6),
          new THREE.MeshStandardMaterial({ color: 0xeab308, emissive: 0x523b04 })
        );
        top.position.y = 2.05;
        const pL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.5, 0.24), new THREE.MeshStandardMaterial({ color: 0x334155 }));
        pL.position.set(-1.0, 1.25, 0);
        const pR = pL.clone(); pR.position.x = 1.0;
        g.add(top, pL, pR);
        g.position.set(lx, 0, z);
        scene.add(g);
        obstacles.push({ mesh: g, lane: laneIdx, kind: 'high', halfLen: 0.45 });
      }
    }

    // Spawn line of Gifts along a free lane (or above if jetpack!)
    const freeLanes = [0, 1, 2].filter((l) => !blockedLanes.has(l));
    const giftLane = freeLanes.length ? freeLanes[Math.floor(Math.random() * freeLanes.length)] : 1;
    const giftCount = 4 + Math.floor(Math.random() * 3);
    const giftColors = [0x22c55e, 0xe11d48, 0x3b82f6, 0xffe066];
    const col = giftColors[Math.floor(Math.random() * giftColors.length)];

    for (let i = 0; i < giftCount; i++) {
      const g = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.68), new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 }));
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.16, 0.72), new THREE.MeshBasicMaterial({ color: 0xffe066 }));
      g.add(box, rib);
      const gy = st.jetpackTimer > 0 ? 4.4 : 0.9;
      g.position.set(LANES[giftLane], gy, z - i * 2.4);
      scene.add(g);
      pickups.push({ mesh: g, kind: 'gift', pts: col === 0xffe066 ? 50 : 20 });
    }

    // Occasional Powerup (Magnet or Jetpack)
    if (Math.random() < 0.16 && freeLanes.length) {
      const isJet = Math.random() < 0.45;
      const m = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.55, 0),
        new THREE.MeshBasicMaterial({ color: isJet ? 0xffe066 : 0x7ce0ff, wireframe: true })
      );
      m.position.set(LANES[freeLanes[0]], 1.25, z - 11);
      scene.add(m);
      pickups.push({ mesh: m, kind: isJet ? 'jetpack' : 'magnet', pts: 100 });
    }
  }

  function spawnTreeDecor() {
    for (const side of [-1, 1]) {
      const g = new THREE.Group();
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.2, 6), new THREE.MeshStandardMaterial({ color: 0x0f5c35 }));
      cone.position.y = 2.0;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.9, 6), new THREE.MeshStandardMaterial({ color: 0x5c3620 }));
      trunk.position.y = 0.45;
      g.add(cone, trunk);
      g.position.set(side * (6.2 + Math.random() * 4), 0, -105);
      scene.add(g);
      decors.push(g);
    }
  }

  function clearWorld() {
    for (const o of obstacles) scene.remove(o.mesh);
    for (const p of pickups) scene.remove(p.mesh);
    for (const d of decors) scene.remove(d);
    obstacles.length = 0;
    pickups.length = 0;
    decors.length = 0;
  }

  function resetGame() {
    clearWorld();
    st.score = 0;
    st.gifts = 0;
    st.speed = 22;
    st.lane = 1;
    st.x = 0;
    st.y = 0;
    st.vy = 0;
    st.rollTimer = 0;
    st.magnetTimer = 0;
    st.jetpackTimer = 0;
    st.spawnTimer = 0.35;
    st.over = false;
    paused = false;
    if (pauseModal) pauseModal.hidden = true;
    if (gameOverEl) gameOverEl.hidden = true;
    updateHUD();
    showToast('СВАЙП ИЛИ СТРЕЛКИ · СОБИРАЙ ПОДАРКИ');
  }

  function moveLane(dir) {
    if (!running || paused || st.over) return;
    const next = Math.max(0, Math.min(2, st.lane + dir));
    if (next !== st.lane) {
      st.lane = next;
      playTone(360, 480, 0.06, 'triangle', 0.05);
    }
  }

  function doJump() {
    if (!running || paused || st.over || st.jetpackTimer > 0) return;
    if (st.y <= 0.05) {
      st.vy = 13.8;
      st.rollTimer = 0;
      playTone(320, 620, 0.1, 'sine', 0.06);
    }
  }

  function doRoll() {
    if (!running || paused || st.over || st.jetpackTimer > 0) return;
    st.rollTimer = 0.65;
    if (st.y > 0.1) st.vy = -22; // Fast slam down!
    playTone(260, 140, 0.08, 'triangle', 0.05);
  }

  function crash() {
    st.over = true;
    playTone(150, 48, 0.3, 'sawtooth', 0.1);
    if (st.score > st.best) {
      st.best = Math.floor(st.score);
      try { localStorage.setItem(BEST_KEY, String(st.best)); } catch {}
    }
    updateHUD();
    if (finalScoreEl) finalScoreEl.textContent = String(Math.floor(st.score));
    if (finalBestEl) finalBestEl.textContent = String(Math.floor(st.best));
    if (finalGiftsEl) finalGiftsEl.textContent = String(st.gifts);
    if (gameOverEl) gameOverEl.hidden = false;
  }

  let lastT = performance.now();

  function tick(now) {
    if (!running) return;
    rafId = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    if (paused) return;

    if (!st.over) {
      st.speed = Math.min(44, st.speed + dt * 0.42);
      st.score += dt * st.speed * 0.8;
      if (st.rollTimer > 0) st.rollTimer = Math.max(0, st.rollTimer - dt);
      if (st.magnetTimer > 0) st.magnetTimer = Math.max(0, st.magnetTimer - dt);
      if (st.jetpackTimer > 0) st.jetpackTimer = Math.max(0, st.jetpackTimer - dt);

      // Smooth lane switching & vertical jump/jetpack physics
      const targetX = LANES[st.lane];
      const prevX = st.x;
      st.x += (targetX - st.x) * (1 - Math.exp(-15 * dt));

      if (st.jetpackTimer > 0) {
        st.y += (4.0 - st.y) * (1 - Math.exp(-8 * dt));
        st.vy = 0;
      } else {
        st.vy -= 36 * dt;
        st.y = Math.max(0, st.y + st.vy * dt);
        if (st.y === 0) st.vy = 0;
      }

      // Smoothly animate Elf limbs, tilt, bob, and fluid crouch/roll (no snappy jump-cuts)
      st.runPhase += dt * st.speed * 0.68;
      const runBob = st.y <= 0.05 && st.rollTimer <= 0 ? Math.abs(Math.sin(st.runPhase)) * 0.14 : 0;
      elfGroup.position.set(st.x, st.y + runBob, 0);

      const targetTiltZ = clamp(-(st.x - prevX) / Math.max(dt, 0.008) * 0.032, -0.45, 0.45);
      const targetScaleY = st.rollTimer > 0 ? 0.52 : 1.0;
      const targetPitchX = st.rollTimer > 0 ? 0.55 : (st.y > 0.15 ? -0.14 : 0.08);
      const animEase = 1 - Math.exp(-14 * dt);

      elfGroup.rotation.z += (targetTiltZ - elfGroup.rotation.z) * animEase;
      elfGroup.rotation.x += (targetPitchX - elfGroup.rotation.x) * animEase;
      elfGroup.scale.y += (targetScaleY - elfGroup.scale.y) * animEase;

      const swing = st.y > 0.15 ? 0.35 : Math.sin(st.runPhase) * 0.72;
      legL.rotation.x += (swing - legL.rotation.x) * animEase;
      legR.rotation.x += (-swing - legR.rotation.x) * animEase;
      armL.rotation.x += (-swing * 0.78 - armL.rotation.x) * animEase;
      armR.rotation.x += (swing * 0.78 - armR.rotation.x) * animEase;

      // Camera follows smoothly
      camera.position.x += (st.x * 0.42 - camera.position.x) * (1 - Math.exp(-6 * dt));
      camera.position.y += ((4.4 + st.y * 0.55) - camera.position.y) * (1 - Math.exp(-6 * dt));
      camera.lookAt(st.x * 0.35, 1.3 + st.y * 0.5, -14);

      // Track ties & snow motion
      for (const m of trackLines) {
        m.position.z += st.speed * dt;
        if (m.position.z > 12) m.position.z -= 36 * 4.2;
      }
      const sArr = snowGeo.attributes.position.array;
      for (let i = 0; i < sArr.length; i += 3) {
        sArr[i + 2] += st.speed * 0.6 * dt;
        sArr[i + 1] -= 2.2 * dt;
        if (sArr[i + 2] > 12 || sArr[i + 1] < 0) {
          sArr[i + 2] = -85;
          sArr[i + 1] = 10 + Math.random() * 5;
        }
      }
      snowGeo.attributes.position.needsUpdate = true;

      // Spawn rows & trees
      st.spawnTimer -= dt;
      if (st.spawnTimer <= 0) {
        spawnRow();
        st.spawnTimer = Math.max(0.55, 22 / st.speed * 0.88);
      }
      st.decorTimer -= dt;
      if (st.decorTimer <= 0) {
        spawnTreeDecor();
        st.decorTimer = 0.42;
      }

      // Step Pickups
      for (let i = pickups.length - 1; i >= 0; i--) {
        const p = pickups[i];
        p.mesh.position.z += st.speed * dt;
        p.mesh.rotation.y += 2.6 * dt;
        if (st.magnetTimer > 0 && p.kind === 'gift' && p.mesh.position.z > -18 && p.mesh.position.z < 3) {
          p.mesh.position.x += (st.x - p.mesh.position.x) * 9 * dt;
          p.mesh.position.y += ((st.y + 1.0) - p.mesh.position.y) * 9 * dt;
        }
        if (Math.abs(p.mesh.position.z) < 1.25 && Math.abs(p.mesh.position.x - st.x) < 1.15 && Math.abs(p.mesh.position.y - (st.y + 1.0)) < 1.45) {
          if (p.kind === 'gift') {
            st.gifts += 1;
            st.score += p.pts;
            playTone(720, 1160, 0.09, 'sine', 0.06);
          } else if (p.kind === 'magnet') {
            st.magnetTimer = 8;
            playTone(520, 1040, 0.18, 'triangle', 0.08);
            showToast('МАГНИТ ПОДАРКОВ · 8 СЕК');
          } else if (p.kind === 'jetpack') {
            st.jetpackTimer = 5.5;
            playTone(440, 1280, 0.24, 'sine', 0.09);
            showToast('ДЖЕТПАК САНТЫ · ПОЛЁТ');
          }
          scene.remove(p.mesh);
          pickups.splice(i, 1);
          continue;
        }
        if (p.mesh.position.z > 10) { scene.remove(p.mesh); pickups.splice(i, 1); }
      }

      // Step Obstacles & Collision
      for (let i = obstacles.length - 1; i >= 0; i--) {
        const o = obstacles[i];
        o.mesh.position.z += st.speed * dt;
        const zDist = Math.abs(o.mesh.position.z);
        if (zDist < o.halfLen + 0.42 && Math.abs(o.mesh.position.x - st.x) < 1.05) {
          if (o.kind === 'train' && st.y < 2.35) { crash(); break; }
          if (o.kind === 'low' && st.y < 0.95) { crash(); break; }
          if (o.kind === 'high' && st.rollTimer <= 0 && st.y < 2.65) { crash(); break; }
        }
        if (o.mesh.position.z > 16) { scene.remove(o.mesh); obstacles.splice(i, 1); }
      }

      for (let i = decors.length - 1; i >= 0; i--) {
        decors[i].position.z += st.speed * dt;
        if (decors[i].position.z > 14) { scene.remove(decors[i]); decors.splice(i, 1); }
      }
      updateHUD();
    }

    renderer.render(scene, camera);
  }

  function open() {
    initThree();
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

  window.addEventListener('resize', () => { if (running) resize(); });
  window.addEventListener('keydown', (e) => {
    if (!running) return;
    if (e.code === 'Escape') {
      e.preventDefault();
      if (st.over) { close(); return; }
      if (pauseModal && !pauseModal.hidden) close();
      else openPause();
      return;
    }
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') moveLane(-1);
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') moveLane(1);
    else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') { e.preventDefault(); doJump(); }
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') { e.preventDefault(); doRoll(); }
  });

  // Natural Mobile Swipes + Touch Buttons
  let sx = 0, sy = 0;
  canvas.addEventListener('pointerdown', (e) => { if (running) { sx = e.clientX; sy = e.clientY; ensureAudio(); } });
  canvas.addEventListener('pointerup', (e) => {
    if (!running || paused || st.over) return;
    const dx = e.clientX - sx;
    const dy = e.clientY - sy;
    if (Math.hypot(dx, dy) < 26) return;
    if (Math.abs(dx) > Math.abs(dy)) moveLane(dx > 0 ? 1 : -1);
    else if (dy < 0) doJump();
    else doRoll();
  });

  if (leftBtn) leftBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); moveLane(-1); });
  if (rightBtn) rightBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); moveLane(1); });
  if (jumpBtn) jumpBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); doJump(); });
  if (rollBtn) rollBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); doRoll(); });
})();
