import * as THREE from 'three';

(() => {
  'use strict';

  const webglCanvas = document.getElementById('v3-webgl');
  const ambientCanvas = document.getElementById('v3-ambient');
  const trailCanvas = document.getElementById('v3-trail');
  if (!webglCanvas || !ambientCanvas || !trailCanvas) return;

  const ambientCtx = ambientCanvas.getContext('2d');
  const trailCtx = trailCanvas.getContext('2d');
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  /* ---------- Interactive State (Scroll Warp + Cursor Parallax) ---------- */
  const state = {
    scrollY: window.scrollY || 0,
    prevScrollY: window.scrollY || 0,
    scrollVel: 0,
    scrollProgress: 0,
    pointerX: window.innerWidth * 0.5,
    pointerY: window.innerHeight * 0.5,
    pointerNormX: 0.5,
    pointerNormY: 0.5,
    smoothPX: 0.5,
    smoothPY: 0.5,
    pointerSpeed: 0,
    warpEnergy: 0,
  };

  // Ручки для пасхалок (assets/js/eggs.js): метель, гирлянда из звёзд, сугробы
  const fx = window.TTX_COSMOS_FX = window.TTX_COSMOS_FX || {};
  fx.blizzard = fx.blizzard || 0;   // 0..1, плавно меняет eggs.js
  fx.garland = !!fx.garland;
  // fx.onLand(x, r): если задан, снежинка, долетевшая до низа экрана, ложится в сугроб

  /* ---------- Three.js Cosmic Metaverse Engine ---------- */
  const renderer = new THREE.WebGLRenderer({
    canvas: webglCanvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x050814, 0.032);

  const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 120);
  camera.position.set(0, 0.5, 11.5);

  /* ---------- Studio HDRI Environment (PMREM from v2) ---------- */
  function createCosmicEnvironment() {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x070a16);

    const addPanel = (color, intensity, pos, rot, scale) => {
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(intensity),
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
      mesh.position.set(...pos);
      mesh.rotation.set(...rot);
      mesh.scale.set(...scale);
      envScene.add(mesh);
    };

    addPanel(0x7c98ff, 3.2, [-8, 3, 2], [0, Math.PI / 2.2, 0], [8, 9, 1]);
    addPanel(0xffde88, 3.0, [8, -1, 3], [0, -Math.PI / 2.2, 0], [7, 8, 1]);
    addPanel(0xa284ff, 2.6, [0, 8, -2], [Math.PI / 2, 0, 0], [10, 7, 1]);
    addPanel(0x66d8ff, 2.2, [0, -6, 4], [-Math.PI / 2, 0, 0], [9, 6, 1]);

    const envRT = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    return envRT.texture;
  }

  scene.environment = createCosmicEnvironment();

  scene.add(new THREE.AmbientLight(0x8ea4ff, 0.38));

  const keyLight = new THREE.DirectionalLight(0xeef3ff, 1.25);
  keyLight.position.set(4, 6, 7);
  scene.add(keyLight);

  const rimBlue = new THREE.DirectionalLight(0x7694ff, 1.15);
  rimBlue.position.set(-7, 2, -4);
  scene.add(rimBlue);

  const rimGold = new THREE.DirectionalLight(0xffd778, 0.95);
  rimGold.position.set(7, -2, 3);
  scene.add(rimGold);

  /* ---------- 1. Deep 3D Starfield (1500 Glowing Stars with Scroll Warp) ---------- */
  function createStarSprite() {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255, 255, 255, 1)');
    g.addColorStop(0.22, 'rgba(230, 238, 255, 0.85)');
    g.addColorStop(0.55, 'rgba(150, 176, 255, 0.24)');
    g.addColorStop(1, 'rgba(150, 176, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  const STAR_COUNT = 1500;
  const STAR_DEPTH = 56;
  const starPositions = new Float32Array(STAR_COUNT * 3);
  const starColors = new Float32Array(STAR_COUNT * 3);

  const palette = [
    new THREE.Color(0xdfe8ff), // Lunar white
    new THREE.Color(0x93abff), // Sapphire blue
    new THREE.Color(0xb69cff), // Cosmic violet
    new THREE.Color(0xf2d17c), // Warm gold star
    new THREE.Color(0x88e4ff), // Cyan dwarf
  ];

  for (let i = 0; i < STAR_COUNT; i++) {
    const spread = 34;
    starPositions[i * 3]     = (Math.random() - 0.5) * spread;
    starPositions[i * 3 + 1] = (Math.random() - 0.5) * spread * 0.78;
    starPositions[i * 3 + 2] = (Math.random() - 0.5) * STAR_DEPTH - 10;

    const col = palette[Math.floor(Math.random() * palette.length)];
    starColors[i * 3]     = col.r;
    starColors[i * 3 + 1] = col.g;
    starColors[i * 3 + 2] = col.b;
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));

  const starMat = new THREE.PointsMaterial({
    size: 0.24,
    map: createStarSprite(),
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const starField = new THREE.Points(starGeo, starMat);
  scene.add(starField);

  /* ---------- 2. Metaverse Orbital Rings & Floating Obsidian Crystals ---------- */
  const orbitalGroup = new THREE.Group();
  orbitalGroup.position.set(2.4, 0.6, -7.5);
  scene.add(orbitalGroup);

  const ringMatBlue = new THREE.MeshPhysicalMaterial({
    color: 0x161d36,
    emissive: 0x3b56c8,
    emissiveIntensity: 0.45,
    metalness: 0.88,
    roughness: 0.22,
    envMapIntensity: 1.8,
  });

  const ringMatGold = new THREE.MeshPhysicalMaterial({
    color: 0x2a2315,
    emissive: 0xd4ad48,
    emissiveIntensity: 0.32,
    metalness: 0.94,
    roughness: 0.18,
    envMapIntensity: 1.9,
  });

  const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.022, 16, 120), ringMatBlue);
  ringOuter.rotation.set(Math.PI * 0.38, Math.PI * 0.16, 0);
  orbitalGroup.add(ringOuter);

  const ringInner = new THREE.Mesh(new THREE.TorusGeometry(3.35, 0.016, 16, 96), ringMatGold);
  ringInner.rotation.set(-Math.PI * 0.28, Math.PI * 0.42, 0.4);
  orbitalGroup.add(ringInner);

  const ringHaloGeo = new THREE.RingGeometry(4.55, 4.68, 96);
  const ringHaloMat = new THREE.MeshBasicMaterial({
    color: 0x93abff,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const ringHalo = new THREE.Mesh(ringHaloGeo, ringHaloMat);
  ringHalo.rotation.copy(ringOuter.rotation);
  orbitalGroup.add(ringHalo);

  // Subtle floating metaverse polyhedra scattered across depth
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: 0x0e1324,
    metalness: 0.35,
    roughness: 0.22,
    transmission: 0.18,
    envMapIntensity: 1.6,
    transparent: true,
    opacity: 0.72,
  });

  const crystals = [];
  const crystalConfigs = [
    { pos: [-6.4, 2.2, -5.5], scale: 0.72, type: 'ico', color: 0x93abff, speed: 0.22 },
    { pos: [6.8, -1.6, -6.2], scale: 0.85, type: 'oct', color: 0xe8c96d, speed: -0.18 },
    { pos: [-5.2, -2.5, -9.8], scale: 1.05, type: 'oct', color: 0xa68cff, speed: 0.16 },
    { pos: [4.6, 3.1, -11.4], scale: 0.92, type: 'ico', color: 0x7ce0ff, speed: -0.2 },
    { pos: [0.6, -3.4, -14.0], scale: 1.25, type: 'ico', color: 0x93abff, speed: 0.14 },
  ];

  for (const cfg of crystalConfigs) {
    const geo = cfg.type === 'ico'
      ? new THREE.IcosahedronGeometry(cfg.scale, 0)
      : new THREE.OctahedronGeometry(cfg.scale, 0);
    const group = new THREE.Group();
    group.add(new THREE.Mesh(geo, crystalMat));
    group.add(new THREE.LineSegments(
      new THREE.EdgesGeometry(geo),
      new THREE.LineBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: 0.45,
      })
    ));
    group.position.set(...cfg.pos);
    scene.add(group);
    crystals.push({
      group,
      baseY: cfg.pos[1],
      baseX: cfg.pos[0],
      baseZ: cfg.pos[2],
      speed: cfg.speed,
      phase: Math.random() * Math.PI * 2,
    });
  }

  /* ---------- 3. Spacetime Metaverse Wave Grid (2D Wave PDE Shader Plane) ---------- */
  const SIM_N = 96;
  const GRID_SIZE = 26.0;
  const HALF_GRID = GRID_SIZE * 0.5;
  const CELL_SIZE = GRID_SIZE / SIM_N;
  const GRID_Y = -4.2;

  let hPrev = new Float32Array(SIM_N * SIM_N);
  let hCurr = new Float32Array(SIM_N * SIM_N);
  let hNext = new Float32Array(SIM_N * SIM_N);
  const waveTexData = new Uint8Array(SIM_N * SIM_N * 4);

  const waveDataTex = new THREE.DataTexture(waveTexData, SIM_N, SIM_N, THREE.RGBAFormat);
  waveDataTex.magFilter = THREE.LinearFilter;
  waveDataTex.minFilter = THREE.LinearFilter;
  waveDataTex.wrapS = THREE.ClampToEdgeWrapping;
  waveDataTex.wrapT = THREE.ClampToEdgeWrapping;
  waveDataTex.needsUpdate = true;

  function disturbGrid(wx, wz, radiusWorld, strength) {
    const gx = ((wx + HALF_GRID) / GRID_SIZE) * (SIM_N - 1);
    const gz = ((wz + HALF_GRID) / GRID_SIZE) * (SIM_N - 1);
    const rCells = Math.max(1.5, radiusWorld / CELL_SIZE);
    const rInt = Math.ceil(rCells * 2.2);

    const x0 = Math.max(2, Math.floor(gx - rInt));
    const x1 = Math.min(SIM_N - 3, Math.ceil(gx + rInt));
    const z0 = Math.max(2, Math.floor(gz - rInt));
    const z1 = Math.min(SIM_N - 3, Math.ceil(gz + rInt));
    const inv2Sigma2 = 1 / (2 * rCells * rCells);

    for (let z = z0; z <= z1; z++) {
      const dz = z - gz;
      const row = z * SIM_N;
      for (let x = x0; x <= x1; x++) {
        const dx = x - gx;
        const w = Math.exp(-(dx * dx + dz * dz) * inv2Sigma2);
        if (w > 0.01) {
          hCurr[row + x] = clamp(hCurr[row + x] + strength * w, -1.0, 1.0);
        }
      }
    }
  }

  let simAccum = 0;
  const FIXED_DT = 1 / 60;
  const WAVE_C2 = 0.20;
  const DAMPING = 0.985;

  function stepGridPhysics(dt) {
    simAccum = Math.min(simAccum + dt, 0.05);
    while (simAccum >= FIXED_DT) {
      simAccum -= FIXED_DT;
      for (let z = 1; z < SIM_N - 1; z++) {
        const row = z * SIM_N;
        const rowU = (z - 1) * SIM_N;
        const rowD = (z + 1) * SIM_N;
        for (let x = 1; x < SIM_N - 1; x++) {
          const i = row + x;
          const lap =
            0.2 * (hCurr[i - 1] + hCurr[i + 1] + hCurr[rowU + x] + hCurr[rowD + x]) +
            0.05 * (hCurr[rowU + x - 1] + hCurr[rowU + x + 1] + hCurr[rowD + x - 1] + hCurr[rowD + x + 1]) -
            hCurr[i];
          const edgeDist = Math.min(x, z, SIM_N - 1 - x, SIM_N - 1 - z);
          const sponge = edgeDist < 10 ? 0.9 + 0.1 * (edgeDist / 10) : 1.0;
          hNext[i] = clamp((2.0 * hCurr[i] - hPrev[i] + WAVE_C2 * 4.0 * lap) * DAMPING * sponge, -1.0, 1.0);
        }
      }
      const tmp = hPrev;
      hPrev = hCurr;
      hCurr = hNext;
      hNext = tmp;
    }

    for (let z = 1; z < SIM_N - 1; z++) {
      const row = z * SIM_N;
      const rowU = (z - 1) * SIM_N;
      const rowD = (z + 1) * SIM_N;
      for (let x = 1; x < SIM_N - 1; x++) {
        const i = row + x;
        const dhdx = (hCurr[i + 1] - hCurr[i - 1]) * 2.8;
        const dhdz = (hCurr[rowD + x] - hCurr[rowU + x]) * 2.8;
        const o = i * 4;
        waveTexData[o]     = Math.round(clamp(dhdx * 0.5 + 0.5, 0, 1) * 255);
        waveTexData[o + 1] = Math.round(clamp(dhdz * 0.5 + 0.5, 0, 1) * 255);
        waveTexData[o + 2] = Math.round(clamp(hCurr[i] * 0.5 + 0.5, 0, 1) * 255);
        waveTexData[o + 3] = 255;
      }
    }
    waveDataTex.needsUpdate = true;
  }

  let gridTime = 0;
  const gridMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uWaveMap: { value: waveDataTex },
      uGridSize: { value: GRID_SIZE },
    },
    vertexShader: /* glsl */ `
      uniform sampler2D uWaveMap;
      uniform float uGridSize;
      varying vec3 vWorldPos;
      varying float vWaveH;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vec2 simUv = clamp((wp.xz / uGridSize) + 0.5, 0.0, 1.0);
        float h = (texture2D(uWaveMap, simUv).b - 0.5) * 2.0;
        wp.y += h * 0.72;
        vWorldPos = wp.xyz;
        vWaveH = h;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uScroll;
      uniform sampler2D uWaveMap;
      uniform float uGridSize;
      varying vec3 vWorldPos;
      varying float vWaveH;

      void main() {
        vec2 p = vWorldPos.xz;
        float dist = length(p);
        float radialFade = 1.0 - smoothstep(3.5, 12.8, dist);
        if (radialFade <= 0.004) discard;

        // Scrolling metaverse coordinate grid
        vec2 gp = vec2(p.x, p.y - uScroll * 2.8 - uTime * 0.22);
        vec2 cell = abs(fract(gp * 0.65 - 0.5) - 0.5) / fwidth(gp * 0.65);
        float line = 1.0 - min(min(cell.x, cell.y), 1.0);

        vec2 simUv = clamp((p / uGridSize) + 0.5, 0.0, 1.0);
        vec2 slope = (texture2D(uWaveMap, simUv).rg - 0.5) * 2.0;
        float energy = length(slope) + abs(vWaveH) * 0.85;

        vec3 baseCol = mix(vec3(0.32, 0.46, 0.96), vec3(0.68, 0.56, 1.0), smoothstep(-8.0, 8.0, p.x));
        vec3 goldHighlight = vec3(0.95, 0.82, 0.45);
        vec3 col = mix(baseCol, goldHighlight, clamp(energy * 0.75, 0.0, 0.85));

        float alpha = radialFade * (line * (0.24 + energy * 0.55) + energy * 0.14);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.72));
      }
    `,
  });

  const gridGeo = new THREE.PlaneGeometry(GRID_SIZE, GRID_SIZE, 72, 72);
  const gridMesh = new THREE.Mesh(gridGeo, gridMaterial);
  gridMesh.rotation.x = -Math.PI / 2;
  gridMesh.position.set(0, GRID_Y, -3.5);
  scene.add(gridMesh);

  /* ---------- 4. Neon Cursor & Scroll Ribbons + Sparks + Shockwaves (v2 engine) ---------- */
  const ribbonPts = [];
  const sparks = [];
  const shockwaves = [];
  let hasTrailContent = false;

  function spawnShockwave(x, y, hue = 228, maxRadius = 210) {
    if (reducedMotionQuery.matches) return;
    shockwaves.push({ x, y, age: 0, life: 0.68, maxR: maxRadius, hue });
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12 + Math.random() * 0.4;
      const spd = 70 + Math.random() * 140;
      sparks.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        age: 0,
        life: 0.35 + Math.random() * 0.35,
        size: 1.1 + Math.random() * 1.9,
        hue: i % 3 === 0 ? 44 : 210 + Math.random() * 68,
      });
    }
  }

  function stepTrails(dt) {
    for (let i = ribbonPts.length - 1; i >= 0; i--) {
      ribbonPts[i].age += dt;
      if (ribbonPts[i].age >= 0.44) ribbonPts.splice(i, 1);
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.age += dt;
      if (s.age >= s.life) sparks.splice(i, 1);
      else {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.94;
        s.vy *= 0.94;
      }
    }
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      shockwaves[i].age += dt;
      if (shockwaves[i].age >= shockwaves[i].life) shockwaves.splice(i, 1);
    }
  }

  function renderTrails() {
    const empty = ribbonPts.length < 3 && sparks.length === 0 && shockwaves.length === 0;
    if (empty) {
      if (hasTrailContent) {
        trailCtx.clearRect(0, 0, canvasW, canvasH);
        hasTrailContent = false;
      }
      return;
    }
    hasTrailContent = true;
    trailCtx.clearRect(0, 0, canvasW, canvasH);
    trailCtx.save();
    trailCtx.globalCompositeOperation = 'lighter';
    trailCtx.lineCap = 'round';
    trailCtx.lineJoin = 'round';

    for (const sw of shockwaves) {
      const p = sw.age / sw.life;
      const eased = 1 - Math.pow(1 - p, 3);
      const radius = 14 + eased * sw.maxR;
      const alpha = (1 - p) * (1 - p) * 0.42;

      trailCtx.beginPath();
      trailCtx.arc(sw.x, sw.y, radius, 0, Math.PI * 2);
      trailCtx.strokeStyle = `hsla(${sw.hue}, 95%, 68%, ${(alpha * 0.5).toFixed(3)})`;
      trailCtx.lineWidth = 6 * (1 - p) + 1.5;
      trailCtx.stroke();

      trailCtx.strokeStyle = `hsla(${sw.hue}, 100%, 88%, ${alpha.toFixed(3)})`;
      trailCtx.lineWidth = 1.4 * (1 - p) + 0.4;
      trailCtx.stroke();
    }

    if (ribbonPts.length >= 3) {
      const tail = ribbonPts[0];
      const head = ribbonPts[ribbonPts.length - 1];
      const headLife = clamp(1 - head.age / 0.44, 0, 1);
      const alpha = headLife * 0.52;

      const gradGlow = trailCtx.createLinearGradient(tail.x, tail.y, head.x, head.y);
      gradGlow.addColorStop(0, 'hsla(226, 95%, 62%, 0)');
      gradGlow.addColorStop(0.55, `hsla(244, 92%, 68%, ${(alpha * 0.25).toFixed(3)})`);
      gradGlow.addColorStop(1, `hsla(216, 100%, 74%, ${(alpha * 0.55).toFixed(3)})`);

      const gradCore = trailCtx.createLinearGradient(tail.x, tail.y, head.x, head.y);
      gradCore.addColorStop(0, 'hsla(226, 100%, 85%, 0)');
      gradCore.addColorStop(0.6, `hsla(252, 100%, 86%, ${(alpha * 0.35).toFixed(3)})`);
      gradCore.addColorStop(1, `hsla(44, 100%, 86%, ${(alpha * 0.85).toFixed(3)})`);

      trailCtx.beginPath();
      trailCtx.moveTo(ribbonPts[0].x, ribbonPts[0].y);
      for (let j = 1; j < ribbonPts.length - 1; j++) {
        const mx = (ribbonPts[j].x + ribbonPts[j + 1].x) * 0.5;
        const my = (ribbonPts[j].y + ribbonPts[j + 1].y) * 0.5;
        trailCtx.quadraticCurveTo(ribbonPts[j].x, ribbonPts[j].y, mx, my);
      }
      trailCtx.lineTo(head.x, head.y);

      trailCtx.strokeStyle = gradGlow;
      trailCtx.lineWidth = 5.5;
      trailCtx.stroke();

      trailCtx.strokeStyle = gradCore;
      trailCtx.lineWidth = 1.4;
      trailCtx.stroke();
    }

    for (const s of sparks) {
      const t = 1 - s.age / s.life;
      trailCtx.beginPath();
      trailCtx.arc(s.x, s.y, s.size * (0.4 + t * 0.75), 0, Math.PI * 2);
      trailCtx.fillStyle = `hsla(${s.hue}, 100%, 84%, ${(t * 0.8).toFixed(3)})`;
      trailCtx.fill();
    }

    trailCtx.restore();
  }

  /* ---------- Winter & New Year Decorations (Santa Hat on Logo, Topbar Garland, Cosmic Snowfall) ---------- */
  (function mountWinterDecor() {
    const logo = document.querySelector('.topbar .logo');
    if (logo && !logo.querySelector('.santa-hat')) {
      const hat = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      hat.setAttribute('class', 'santa-hat');
      hat.setAttribute('viewBox', '0 0 36 30');
      hat.setAttribute('aria-hidden', 'true');
      hat.innerHTML =
        '<path d="M5 22 C8 8, 20 3, 30 9 C24 10, 21 15, 22 22 Z" fill="#D92D45" stroke="#FF6B7E" stroke-width="1"/>' +
        '<rect x="3" y="20" width="21" height="5.5" rx="2.75" fill="#F4F7FF"/>' +
        '<circle cx="31" cy="10" r="3.6" fill="#FFFFFF"/>';
      logo.appendChild(hat);
    }

    const topbar = document.querySelector('.topbar');
    if (topbar && !topbar.querySelector('.v3-garland')) {
      const garland = document.createElement('div');
      garland.className = 'v3-garland';
      garland.setAttribute('aria-hidden', 'true');
      const lights = window.innerWidth < 640 ? 12 : 24;
      for (let i = 0; i < lights; i++) garland.appendChild(document.createElement('i'));
      topbar.appendChild(garland);
    }

    // Подсказка у кнопки «Запуск»: появляется один раз за сессию и прячется сама
    const eggTip = document.getElementById('eggTip');
    const launchBtn = document.getElementById('v3LaunchBtn');
    if (eggTip && launchBtn) {
      let seen = false;
      try { seen = sessionStorage.getItem('ttx-egg-tip') === '1'; } catch (e) { /* приватный режим */ }
      let hideTimer = 0;
      const hideTip = () => {
        if (eggTip.hidden) return;
        clearTimeout(hideTimer);
        eggTip.classList.add('is-leaving');
        setTimeout(() => { eggTip.hidden = true; eggTip.classList.remove('is-leaving'); }, 260);
        try { sessionStorage.setItem('ttx-egg-tip', '1'); } catch (e) { /* приватный режим */ }
      };
      if (!seen) {
        setTimeout(() => {
          if (document.body.classList.contains('is-matrix-active')) return;
          eggTip.hidden = false;
          hideTimer = setTimeout(hideTip, 9000);
        }, 2500);
      }
      eggTip.addEventListener('click', (e) => {
        hideTip();
        if (!e.target.closest('.egg-tip__close')) launchBtn.click();
      });
      launchBtn.addEventListener('click', hideTip);
    }

    // Unified Launch Easter Egg Popup Menu
    const eggLauncher = document.getElementById('eggLauncher');
    const eggToggle = document.getElementById('eggToggleBtn');
    const eggMenu = document.getElementById('eggMenu');
    if (eggLauncher && eggToggle && eggMenu) {
      const setOpen = (open) => {
        eggMenu.hidden = !open;
        eggToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      };
      eggToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        setOpen(eggMenu.hidden);
      });
      eggMenu.addEventListener('click', () => setOpen(false));
      document.addEventListener('click', (e) => {
        if (!eggMenu.hidden && !eggLauncher.contains(e.target)) setOpen(false);
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !eggMenu.hidden) setOpen(false);
      });
    }

    // Dress all contact .buddy stickmen as festive Elves (green pointed hat + red trim + gold bell)
    function dressContactElves() {
      document.querySelectorAll('#contacts .buddy').forEach((svg) => {
        if (svg.dataset.elfDressed) return;
        const g = svg.querySelector('g');
        if (!g) return;
        svg.dataset.elfDressed = '1';
        const isUp = svg.classList.contains('buddy--up');
        const cx = isUp ? 67 : 67;
        const cy = isUp ? 27 : 26;
        const elfG = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        elfG.setAttribute('class', 'elf-hat-buddy');
        elfG.innerHTML =
          `<path d="M${cx - 8} ${cy - 3} C${cx - 4} ${cy - 18}, ${cx + 9} ${cy - 20}, ${cx + 16} ${cy - 12} C${cx + 8} ${cy - 11}, ${cx + 6} ${cy - 6}, ${cx + 7} ${cy - 3} Z" fill="#17A34A" stroke="#4ADE80" stroke-width="1.2"/>` +
          `<rect x="${cx - 9}" y="${cy - 5}" width="17" height="3.8" rx="1.9" fill="#E11D48" stroke="none"/>` +
          `<circle cx="${cx + 16.5}" cy="${cy - 11.5}" r="2.2" fill="#FFE066" stroke="none"/>` +
          `<path d="M${cx - 7.5} ${cy + 1} L${cx - 12} ${cy - 1} L${cx - 7} ${cy + 4} Z" fill="#8EA6FF" stroke="none"/>`;
        g.appendChild(elfG);
      });
    }
    dressContactElves();
    setTimeout(dressContactElves, 350);
  })();

  // Track the animated runner stickman in #process and keep an Elf hat locked onto its head
  let runnerHeadEl = null;
  let runnerElfHat = null;
  function attachRunnerElfHat() {
    if (runnerElfHat && runnerHeadEl) return;
    const road = document.querySelector('#process .road');
    if (!road) return;
    const headCircle = road.querySelector('.walker__head, svg circle[r="6"], svg circle[r="5.5"]');
    if (!headCircle || !headCircle.parentNode) return;
    runnerHeadEl = headCircle;
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', 'elf-hat-runner');
    g.innerHTML =
      '<path d="M-6.5 -4 C-4 -16, 7 -18, 12 -11 C6 -10, 4 -6, 5.5 -4 Z" fill="#17A34A" stroke="#4ADE80" stroke-width="1"/>' +
      '<rect x="-7.2" y="-5.5" width="13.5" height="3" rx="1.5" fill="#E11D48" stroke="none"/>' +
      '<circle cx="12.5" cy="-10.5" r="1.9" fill="#FFE066" stroke="none"/>' +
      '<path d="M-5.5 -0.5 L-9.5 -2.2 L-5.2 2 Z" fill="#96AAFF" stroke="none"/>';
    headCircle.parentNode.appendChild(g);
    runnerElfHat = g;
  }

  let snowflakes = [];
  function initSnowflakes() {
    // вторая половина снежинок нужна только для метели (пасхалка), в обычном режиме рисуется первая
    const count = 2 * Math.min(165, Math.max(70, Math.floor((canvasW * canvasH) / 9000)));
    snowflakes = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * canvasW,
      y: Math.random() * canvasH,
      r: 1.0 + Math.random() * 2.8,
      vy: 16 + Math.random() * 36,
      vx: (Math.random() - 0.5) * 14,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.25 + Math.random() * 0.6,
      crystal: i % 5 === 0,
    }));
  }

  /* ---------- 5. Nebula + Constellation Backdrop (Fast Radial Gradients, Zero Blur Filter) ---------- */
  let nodes = [];
  let canvasW = 0;
  let canvasH = 0;
  let bgTime = 0;

  function resizeAll() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvasW = window.innerWidth;
    canvasH = window.innerHeight;

    renderer.setSize(canvasW, canvasH, false);
    renderer.setPixelRatio(dpr);
    camera.aspect = canvasW / Math.max(1, canvasH);
    camera.updateProjectionMatrix();

    for (const c of [ambientCanvas, trailCanvas]) {
      c.width = Math.floor(canvasW * dpr);
      c.height = Math.floor(canvasH * dpr);
    }
    ambientCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    trailCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (snowflakes.length === 0) initSnowflakes();

    const count = Math.min(58, Math.max(26, Math.floor((canvasW * canvasH) / 26000)));
    if (nodes.length === 0) {
      nodes = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * canvasW,
        y: Math.random() * canvasH,
        z: 0.35 + Math.random() * 1.15,
        vx: (Math.random() - 0.5) * 14,
        vy: (Math.random() - 0.5) * 10 - 3,
        r: 1.0 + Math.random() * 2.0,
        phase: Math.random() * Math.PI * 2,
        tone: i % 4 === 0 ? 'gold' : i % 3 === 0 ? 'violet' : 'ink',
      }));
    }
  }

  resizeAll();
  window.addEventListener('resize', resizeAll);

  function renderBackground(dt, animate) {
    if (animate) bgTime += dt * (1 + state.warpEnergy * 1.8);
    ambientCtx.clearRect(0, 0, canvasW, canvasH);

    const boost = 1 + state.warpEnergy * 0.65;
    const scrollShift = state.scrollProgress * 2.4;

    ambientCtx.save();
    ambientCtx.globalCompositeOperation = 'screen';

    // Calm, restrained deep night sky nebulae (no flashy AI violet)
    const nebulae = [
      {
        x: canvasW * (0.24 + Math.sin(bgTime * 0.22 + scrollShift) * 0.12),
        y: canvasH * (0.28 + Math.cos(bgTime * 0.18) * 0.08),
        r: Math.max(canvasW, canvasH) * 0.44,
        c: `rgba(58, 84, 168, ${(0.11 * boost).toFixed(3)})`,
      },
      {
        x: canvasW * (0.76 + Math.cos(bgTime * 0.2 - scrollShift * 0.7) * 0.12),
        y: canvasH * (0.68 + Math.sin(bgTime * 0.16) * 0.08),
        r: Math.max(canvasW, canvasH) * 0.40,
        c: `rgba(88, 114, 178, ${(0.08 * boost).toFixed(3)})`,
      },
    ];

    for (const neb of nebulae) {
      const g = ambientCtx.createRadialGradient(neb.x, neb.y, 8, neb.x, neb.y, neb.r);
      g.addColorStop(0, neb.c);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ambientCtx.fillStyle = g;
      ambientCtx.fillRect(0, 0, canvasW, canvasH);
    }
    ambientCtx.restore();

    // Parallax constellation web
    const px = (state.smoothPX - 0.5) * 38;
    const py = (state.smoothPY - 0.5) * 28 - (state.scrollY * 0.04) % canvasH;

    const screenPts = [];
    for (const n of nodes) {
      if (animate) {
        n.x += n.vx * dt * n.z;
        n.y += n.vy * dt * n.z;
        n.phase += dt * 1.4;
        if (n.x < -30) n.x = canvasW + 30;
        if (n.x > canvasW + 30) n.x = -30;
        if (n.y < -30) n.y = canvasH + 30;
        if (n.y > canvasH + 30) n.y = -30;
      }
      let sy = (n.y + py * n.z) % (canvasH + 60);
      if (sy < -30) sy += canvasH + 60;
      screenPts.push({ x: n.x + px * n.z, y: sy, n });
    }

    const maxDist = Math.min(160, canvasW * 0.17);
    ambientCtx.lineWidth = 0.8;
    for (let i = 0; i < screenPts.length; i++) {
      const a = screenPts[i];
      for (let j = i + 1; j < screenPts.length; j++) {
        const b = screenPts[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < maxDist * maxDist) {
          const alpha = (1 - Math.sqrt(d2) / maxDist) * 0.15 * boost;
          const col = a.n.tone === 'gold' && b.n.tone === 'gold' ? '232, 201, 109' : '142, 168, 255';
          ambientCtx.beginPath();
          ambientCtx.moveTo(a.x, a.y);
          ambientCtx.lineTo(b.x, b.y);
          ambientCtx.strokeStyle = `rgba(${col}, ${Math.min(0.36, alpha).toFixed(3)})`;
          ambientCtx.stroke();
        }
      }
    }

    for (const { x, y, n } of screenPts) {
      let col = n.tone === 'gold' ? '236, 206, 118' : n.tone === 'violet' ? '176, 152, 255' : '152, 178, 255';
      let alpha = 0.34 + Math.sin(n.phase) * 0.16;
      if (fx.garland) {
        const k = Math.floor(n.phase * 0.5 + bgTime * 2) % 4;
        col = ['255, 92, 110', '255, 214, 92', '96, 232, 140', '120, 170, 255'][(k + 4) % 4];
        alpha = 0.75 + Math.sin(n.phase * 3) * 0.25;
      }
      ambientCtx.beginPath();
      ambientCtx.arc(x, y, n.r * (0.7 + n.z * 0.28) * (fx.garland ? 1.8 : 1), 0, Math.PI * 2);
      ambientCtx.fillStyle = `rgba(${col}, ${alpha.toFixed(3)})`;
      ambientCtx.fill();
    }

    // Rich Winter Cosmic Snowfall drifting gently across the screen (dots + 6-ray frost crystals)
    const storm = fx.blizzard || 0;
    const wind = (state.smoothPX - 0.5) * 32 + storm * 260;
    const speed = 1 + storm * 3.2;
    const shown = storm > 0 ? snowflakes.length : Math.round(snowflakes.length / 2);
    for (let i = 0; i < shown; i++) {
      const sf = snowflakes[i];
      if (animate) {
        sf.phase += dt * 1.4;
        sf.y += sf.vy * speed * dt;
        sf.x += (sf.vx + Math.sin(sf.phase) * 18 + wind * (sf.r / 3.2)) * dt;
        if (fx.onLand && sf.y > canvasH - 2) {
          fx.onLand(sf.x, sf.r);
          sf.y = -12;
          sf.x = Math.random() * canvasW;
        } else if (sf.y > canvasH + 12) {
          sf.y = -12;
          sf.x = Math.random() * canvasW;
        }
        if (sf.x < -14) sf.x = canvasW + 14;
        if (sf.x > canvasW + 14) sf.x = -14;
      }
      if (sf.crystal && sf.r > 2.2) {
        const s = sf.r * 1.55;
        ambientCtx.strokeStyle = `rgba(225, 244, 255, ${(sf.alpha * 0.85).toFixed(3)})`;
        ambientCtx.lineWidth = 0.9;
        ambientCtx.beginPath();
        for (let a = 0; a < 3; a++) {
          const ang = sf.phase * 0.35 + (a * Math.PI) / 3;
          const dx = Math.cos(ang) * s;
          const dy = Math.sin(ang) * s;
          ambientCtx.moveTo(sf.x - dx, sf.y - dy);
          ambientCtx.lineTo(sf.x + dx, sf.y + dy);
        }
        ambientCtx.stroke();
      } else {
        ambientCtx.beginPath();
        ambientCtx.arc(sf.x, sf.y, sf.r, 0, Math.PI * 2);
        ambientCtx.fillStyle = `rgba(232, 246, 255, ${sf.alpha.toFixed(3)})`;
        ambientCtx.fill();
      }
    }
  }

  /* ---------- Event Listeners (Pointer, Scroll, Click Shockwave, Glass Sheen) ---------- */
  let lastPointerMove = 0;
  window.addEventListener('pointermove', (e) => {
    const dx = e.clientX - state.pointerX;
    const dy = e.clientY - state.pointerY;
    state.pointerSpeed = Math.hypot(dx, dy);
    state.pointerX = e.clientX;
    state.pointerY = e.clientY;
    state.pointerNormX = clamp(e.clientX / Math.max(1, canvasW), 0, 1);
    state.pointerNormY = clamp(e.clientY / Math.max(1, canvasH), 0, 1);

    // Update radial sheen on hovered glass card
    const card = e.target && e.target.closest && e.target.closest('.sheet, .order__brief, .pains li, .tiers li, .svc__item, .road__steps li');
    if (card) {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(0)}px`);
      card.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(0)}px`);
    }

    if (reducedMotionQuery.matches || e.pointerType !== 'mouse') return;

    const now = performance.now();
    if (state.pointerSpeed > 3 && now - lastPointerMove > 14) {
      lastPointerMove = now;
      ribbonPts.push({ x: e.clientX, y: e.clientY, age: 0 });
      if (ribbonPts.length > 26) ribbonPts.shift();

      if (state.pointerSpeed > 22 && Math.random() < 0.4) {
        sparks.push({
          x: e.clientX,
          y: e.clientY,
          vx: (Math.random() - 0.5) * 65,
          vy: (Math.random() - 0.5) * 65,
          age: 0,
          life: 0.28 + Math.random() * 0.3,
          size: 1.0 + Math.random() * 1.6,
          hue: Math.random() < 0.3 ? 44 : 214 + Math.random() * 62,
        });
        if (sparks.length > 70) sparks.shift();
      }

      // Gently ripple the spacetime grid under the cursor
      const gx = (state.pointerNormX - 0.5) * 14;
      const gz = (state.pointerNormY - 0.5) * 10 - 2.5;
      disturbGrid(gx, gz, 0.75, clamp(state.pointerSpeed * 0.004, 0.02, 0.14));
    }
  }, { passive: true });

  window.addEventListener('pointerdown', (e) => {
    if (reducedMotionQuery.matches) return;
    const gx = (e.clientX / Math.max(1, canvasW) - 0.5) * 14;
    const gz = (e.clientY / Math.max(1, canvasH) - 0.5) * 10 - 2.5;
    disturbGrid(gx, gz, 1.0, -0.25);
  }, { passive: true });

  /* ---------- Main 60fps Loop ---------- */
  let lastTime = performance.now();
  let t = 0;

  // Initial gentle wave pulse so spacetime grid feels alive on arrival
  disturbGrid(0, -2.5, 1.4, -0.28);

  function tick(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    // пока поверх открыта визитка, фон главной не рисуем: кадры отдаём ей
    if (document.visibilityState === 'visible' && !document.documentElement.classList.contains('vz-open')) {
      const animate = !reducedMotionQuery.matches;
      if (animate) {
        t += dt;
        gridTime += dt;
      }

      // Track scroll velocity & normalized page progress
      const sy = window.scrollY || 0;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      state.scrollProgress = clamp(sy / maxScroll, 0, 1);
      const rawVel = dt > 0 ? (sy - state.prevScrollY) / dt : 0;
      state.prevScrollY = sy;
      state.scrollY = sy;
      state.scrollVel += (rawVel - state.scrollVel) * (1 - Math.exp(-8 * dt));

      const targetWarp = clamp(Math.abs(state.scrollVel) / 1800, 0, 1);
      state.warpEnergy += (targetWarp - state.warpEnergy) * (1 - Math.exp(-6 * dt));

      // Smooth pointer parallax
      state.smoothPX += (state.pointerNormX - state.smoothPX) * (1 - Math.exp(-5 * dt));
      state.smoothPY += (state.pointerNormY - state.smoothPY) * (1 - Math.exp(-5 * dt));

      // Ripple spacetime grid when scrolling briskly
      if (animate && state.warpEnergy > 0.14) {
        disturbGrid(
          Math.sin(t * 2.1) * 4.5,
          -2.5 + Math.cos(t * 1.7) * 2.5,
          1.1,
          Math.sign(state.scrollVel) * state.warpEnergy * 0.16
        );
      }

      // Move stars smoothly forward (cosmic drift + scroll warp)
      if (animate) {
        const posAttr = starGeo.attributes.position;
        const arr = posAttr.array;
        const driftZ = (0.45 + state.warpEnergy * 7.5) * dt + state.scrollVel * 0.0022 * dt * 60;
        for (let i = 0; i < STAR_COUNT; i++) {
          let z = arr[i * 3 + 2] + driftZ;
          if (z > 14) z -= STAR_DEPTH;
          else if (z < 14 - STAR_DEPTH) z += STAR_DEPTH;
          arr[i * 3 + 2] = z;
        }
        posAttr.needsUpdate = true;
      }

      // Subtle camera parallax from pointer + scroll depth
      const camTargetX = (state.smoothPX - 0.5) * 1.35;
      const camTargetY = 0.55 - (state.smoothPY - 0.5) * 0.9 - state.scrollProgress * 1.4;
      camera.position.x += (camTargetX - camera.position.x) * (1 - Math.exp(-4 * dt));
      camera.position.y += (camTargetY - camera.position.y) * (1 - Math.exp(-4 * dt));
      camera.lookAt(0, -0.35 - state.scrollProgress * 1.1, -4);

      // Animate orbital rings
      orbitalGroup.position.y = 0.8 - state.scrollProgress * 2.6 + Math.sin(t * 0.45) * 0.25;
      orbitalGroup.rotation.y = t * 0.08 + state.scrollProgress * 1.2 + (state.smoothPX - 0.5) * 0.35;
      orbitalGroup.rotation.x = Math.sin(t * 0.22) * 0.12 + (state.smoothPY - 0.5) * 0.25;
      ringOuter.rotation.z = t * 0.12;
      ringInner.rotation.z = -t * 0.18;

      // Animate floating metaverse crystals with vertical scroll parallax
      for (const c of crystals) {
        c.group.position.y = c.baseY + Math.sin(t * 0.7 + c.phase) * 0.35 + (state.scrollProgress - 0.35) * (c.baseZ * -0.45);
        c.group.rotation.x = t * c.speed + state.scrollProgress * 1.4;
        c.group.rotation.y = t * c.speed * 1.3;
      }

      // Update spacetime grid shader & wave physics
      gridMaterial.uniforms.uTime.value = gridTime;
      gridMaterial.uniforms.uScroll.value = state.scrollProgress * 5.0;
      if (animate) stepGridPhysics(dt);

      stepTrails(dt);
      if (!runnerElfHat) attachRunnerElfHat();
      if (runnerElfHat && runnerHeadEl) {
        const hx = runnerHeadEl.getAttribute('cx') || '0';
        const hy = runnerHeadEl.getAttribute('cy') || '0';
        runnerElfHat.setAttribute('transform', `translate(${hx} ${hy})`);
      }
      renderBackground(dt, animate);
      renderTrails();
      renderer.render(scene, camera);
    }

    requestAnimationFrame(tick);
  }

  renderBackground(0, false);
  requestAnimationFrame(tick);

  /* ---------- Smooth Value Change Animation for #calcTotal ---------- */
  const calcTotalEl = document.getElementById('calcTotal');
  if (calcTotalEl && typeof MutationObserver !== 'undefined') {
    let lastRealText = calcTotalEl.textContent || '';
    let animRaf = 0;

    function setPriceTextSafely(str) {
      priceObs.disconnect();
      calcTotalEl.textContent = str;
      priceObs.observe(calcTotalEl, { childList: true, characterData: true, subtree: true });
    }

    function animatePriceChange(nextText) {
      cancelAnimationFrame(animRaf);
      if (reducedMotionQuery.matches) {
        lastRealText = nextText;
        return;
      }

      calcTotalEl.classList.remove('is-pulse');
      void calcTotalEl.offsetWidth;
      calcTotalEl.classList.add('is-pulse');

      const oldMatch = lastRealText.match(/[\d\s\u00a0]+/);
      const newMatch = nextText.match(/[\d\s\u00a0]+/);
      if (!oldMatch || !newMatch) {
        lastRealText = nextText;
        return;
      }

      const oldNum = Number(oldMatch[0].replace(/\D/g, ''));
      const newNum = Number(newMatch[0].replace(/\D/g, ''));
      if (!Number.isFinite(oldNum) || !Number.isFinite(newNum) || oldNum === newNum) {
        lastRealText = nextText;
        return;
      }

      const prefix = nextText.slice(0, newMatch.index);
      const suffix = nextText.slice(newMatch.index + newMatch[0].length);
      const start = performance.now();
      const duration = 340;
      lastRealText = nextText;

      function step(ts) {
        const p = clamp((ts - start) / duration, 0, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        const cur = Math.round(oldNum + (newNum - oldNum) * eased);
        const formatted = cur.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
        setPriceTextSafely(p >= 1 ? nextText : `${prefix}${formatted}${suffix}`);
        if (p < 1) animRaf = requestAnimationFrame(step);
      }
      animRaf = requestAnimationFrame(step);
    }

    const priceObs = new MutationObserver(() => {
      const current = calcTotalEl.textContent || '';
      if (current && current !== lastRealText) {
        animatePriceChange(current);
      }
    });
    priceObs.observe(calcTotalEl, { childList: true, characterData: true, subtree: true });
  }
})();
