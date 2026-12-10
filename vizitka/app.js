import * as THREE from 'three';

(() => {
  'use strict';

  const stage = document.getElementById('card-stage');
  const webglCanvas = document.getElementById('webgl-canvas');
  const ambientCanvas = document.getElementById('ambient-canvas');
  const trailCanvas = document.getElementById('trail-canvas');
  const toastEl = document.getElementById('toast');

  const ambientCtx = ambientCanvas.getContext('2d');
  const trailCtx = trailCanvas.getContext('2d');

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Встроена в главную (плавный переход без перезагрузки): интро ждёт сигнала, «назад» закрывает слой
  const embedded = window.parent !== window && new URLSearchParams(location.search).has('embed');
  function toHost(ev) {
    if (embedded) window.parent.postMessage({ type: 'ttx-vizitka', ev }, location.origin);
  }
  // «← TTX.dev» и Esc закрывают слой; вешаем сразу, чтобы работали даже до готовности 3D
  if (embedded) {
    document.querySelector('.chip--brand')?.addEventListener('click', (e) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      toHost('close');
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') toHost('close');
    });
  }
  let frontReady = false;
  let readySent = false;
  const darkSchemeQuery = window.matchMedia('(prefers-color-scheme: dark)');

  /* ---------- Toast ---------- */
  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2200);
  }

  /* ---------- Card Dimensions (90 x 50 mm aspect ratio 1.8:1) ---------- */
  const CARD_W = 3.6;
  const CARD_H = 2.0;
  const CARD_R = 0.12;
  const EXTRUDE_DEPTH = 0.032;
  const BEVEL = 0.009;
  const WATER_Y = -1.08;

  /* ---------- Three.js Renderer, Scene & Camera ---------- */
  const renderer = new THREE.WebGLRenderer({
    canvas: webglCanvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0.22, 7.2);
  camera.lookAt(0, -0.1, 0);

  /* ---------- Procedural Studio HDRI Environment (PMREM) ---------- */
  function createStudioEnvironment() {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0b0e16);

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

    addPanel(0xffffff, 3.0, [0, 7, 2], [Math.PI / 2, 0, 0], [11, 7, 1]);
    addPanel(0xfff8ea, 3.2, [1.5, 2.2, 7.2], [-0.25, -0.2, 0], [10, 3.8, 1]);
    addPanel(0x6d8cff, 2.8, [-7.5, 1.2, 2.5], [0, Math.PI / 2.2, 0], [6, 8, 1]);
    addPanel(0xffe6a0, 3.6, [7.2, -0.4, 3.2], [0, -Math.PI / 2.2, 0], [7, 8, 1]);
    addPanel(0xffebb0, 2.2, [2.2, -4.5, 5.5], [-0.6, -0.2, 0], [8, 4, 1]);
    addPanel(0xeef3ff, 2.2, [0, 2.5, -7.5], [0.25, Math.PI, 0], [8, 3.5, 1]);

    const envRT = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    return envRT.texture;
  }

  scene.environment = createStudioEnvironment();

  /* ---------- Clean Balanced Studio Lights ---------- */
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.44);
  scene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.42);
  keyLight.position.set(2.8, 5.5, 5.2);
  scene.add(keyLight);

  const rimBlue = new THREE.DirectionalLight(0x7c98ff, 0.88);
  rimBlue.position.set(-5.2, 1.8, -2.5);
  scene.add(rimBlue);

  const rimGold = new THREE.DirectionalLight(0xffd77a, 0.82);
  rimGold.position.set(5.2, -1.6, 2.4);
  scene.add(rimGold);

  /* ---------- Physically Simulated 2D Shallow-Water Wave Equation (PDE) ---------- */
  // ∂²h/∂t² = c²∇²h - γ(∂h/∂t) + F(x,z,t)  (Verlet integration + 9-point isotropic Laplacian)
  const SIM_N = 160;
  const WATER_SIZE = 12.0; // World units covered by simulation grid (-6..+6 on X and Z)
  const HALF_WATER = WATER_SIZE * 0.5;
  const CELL_SIZE = WATER_SIZE / SIM_N;

  let hPrev = new Float32Array(SIM_N * SIM_N);
  let hCurr = new Float32Array(SIM_N * SIM_N);
  let hNext = new Float32Array(SIM_N * SIM_N);
  const waterTexData = new Uint8Array(SIM_N * SIM_N * 4);

  const waterDataTex = new THREE.DataTexture(waterTexData, SIM_N, SIM_N, THREE.RGBAFormat);
  waterDataTex.magFilter = THREE.LinearFilter;
  waterDataTex.minFilter = THREE.LinearFilter;
  waterDataTex.wrapS = THREE.ClampToEdgeWrapping;
  waterDataTex.wrapT = THREE.ClampToEdgeWrapping;
  waterDataTex.needsUpdate = true;

  // Inject smooth Gaussian hydrodynamic impulse into the water heightfield
  function disturbWater(wx, wz, radiusWorld, strength) {
    const gx = ((wx + HALF_WATER) / WATER_SIZE) * (SIM_N - 1);
    const gz = ((wz + HALF_WATER) / WATER_SIZE) * (SIM_N - 1);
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
        const d2 = dx * dx + dz * dz;
        const w = Math.exp(-d2 * inv2Sigma2);
        if (w > 0.01) {
          hCurr[row + x] = clamp(hCurr[row + x] + strength * w, -1.2, 1.2);
        }
      }
    }
  }

  // Step the 2D damped shallow-water wave PDE (CFL-stable fixed sub-step)
  let simAccum = 0;
  const FIXED_DT = 1 / 60;
  const WAVE_C2 = 0.21; // (c * dt / dx)^2 <= 0.25 for strict CFL stability
  const DAMPING = 0.986; // Viscous energy dissipation γ

  function stepWaterPhysics(dt) {
    simAccum = Math.min(simAccum + dt, 0.06);
    while (simAccum >= FIXED_DT) {
      simAccum -= FIXED_DT;

      for (let z = 1; z < SIM_N - 1; z++) {
        const row = z * SIM_N;
        const rowU = (z - 1) * SIM_N;
        const rowD = (z + 1) * SIM_N;
        for (let x = 1; x < SIM_N - 1; x++) {
          const i = row + x;
          // 9-point isotropic Laplacian: eliminates diamond/axis bias for true circular & Kelvin waves
          const lap =
            0.2 * (hCurr[i - 1] + hCurr[i + 1] + hCurr[rowU + x] + hCurr[rowD + x]) +
            0.05 * (hCurr[rowU + x - 1] + hCurr[rowU + x + 1] + hCurr[rowD + x - 1] + hCurr[rowD + x + 1]) -
            hCurr[i];

          // Absorbing sponge boundary near grid edges to prevent hard box reflections
          const edgeDist = Math.min(x, z, SIM_N - 1 - x, SIM_N - 1 - z);
          const sponge = edgeDist < 12 ? 0.9 + 0.1 * (edgeDist / 12) : 1.0;

          const next = (2.0 * hCurr[i] - hPrev[i] + WAVE_C2 * 4.0 * lap) * DAMPING * sponge;
          hNext[i] = clamp(next, -1.2, 1.2);
        }
      }

      // Swap buffers
      const tmp = hPrev;
      hPrev = hCurr;
      hCurr = hNext;
      hNext = tmp;
    }

    // Pack tangent-space normal (nx, nz) + height into RGBA texture for the GPU shader
    const normalGain = 3.2;
    for (let z = 1; z < SIM_N - 1; z++) {
      const row = z * SIM_N;
      const rowU = (z - 1) * SIM_N;
      const rowD = (z + 1) * SIM_N;
      for (let x = 1; x < SIM_N - 1; x++) {
        const i = row + x;
        const dhdx = (hCurr[i + 1] - hCurr[i - 1]) * normalGain;
        const dhdz = (hCurr[rowD + x] - hCurr[rowU + x]) * normalGain;
        const invLen = 1 / Math.hypot(dhdx, 1.0, dhdz);

        const o = i * 4;
        waterTexData[o]     = Math.round(clamp(-dhdx * invLen * 0.5 + 0.5, 0, 1) * 255);
        waterTexData[o + 1] = Math.round(clamp(-dhdz * invLen * 0.5 + 0.5, 0, 1) * 255);
        waterTexData[o + 2] = Math.round(clamp(hCurr[i] * 0.5 + 0.5, 0, 1) * 255);
        waterTexData[o + 3] = 255;
      }
    }
    waterDataTex.needsUpdate = true;
  }

  let waterTime = 0;
  const waterMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uWaterMap: { value: waterDataTex },
      uWaterSize: { value: WATER_SIZE },
      uDark: { value: darkSchemeQuery.matches ? 1.0 : 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform sampler2D uWaterMap;
      uniform float uWaterSize;
      uniform float uDark;
      varying vec3 vWorldPos;
      varying vec2 vUv;

      void main() {
        vec2 p = vWorldPos.xz;
        float distFromCenter = length(p);

        // Seamless radial fade into background (no hard water edges)
        float radialFade = 1.0 - smoothstep(1.6, 5.8, distFromCenter);
        if (radialFade <= 0.002) discard;

        vec2 simUv = (p / uWaterSize) + 0.5;
        vec4 sim = texture2D(uWaterMap, simUv);

        // Decode real PDE heightfield normal & elevation
        vec2 simN = (sim.rg - 0.5) * 2.0;
        float h = (sim.b - 0.5) * 2.0;
        float slope = length(simN);

        // Subtle micro capillary shimmer so calm water still feels liquid
        vec2 micro = vec2(
          sin(p.x * 3.1 + uTime * 0.7) * cos(p.y * 2.7 - uTime * 0.55) * 0.012,
          cos(p.x * 2.5 - uTime * 0.6) * sin(p.y * 3.3 + uTime * 0.65) * 0.012
        );

        vec3 N = normalize(vec3(simN.x + micro.x, 1.0, simN.y + micro.y));
        vec3 V = normalize(cameraPosition - vWorldPos);

        // Schlick's Fresnel approximation for water (F0 = 0.02, IOR = 1.333)
        float cosTheta = max(dot(N, V), 0.0);
        float fresnel = 0.02 + 0.98 * pow(1.0 - cosTheta, 5.0);

        // Studio specular reflections from cool-blue & warm-gold overhead/rim lights
        vec3 L1 = normalize(vec3(-3.2, 4.5, 3.0));
        vec3 L2 = normalize(vec3(3.8, 3.6, 2.5));
        vec3 L3 = normalize(vec3(0.0, 5.0, -2.5));

        float spec1 = pow(max(dot(reflect(-L1, N), V), 0.0), 72.0);
        float spec2 = pow(max(dot(reflect(-L2, N), V), 0.0), 64.0);
        float spec3 = pow(max(dot(reflect(-L3, N), V), 0.0), 48.0);

        vec3 deepWater = mix(vec3(0.80, 0.84, 0.92), vec3(0.025, 0.036, 0.068), uDark);
        vec3 skyTint   = mix(vec3(0.92, 0.95, 1.0),  vec3(0.16, 0.22, 0.42), uDark);
        vec3 blueSpec  = vec3(0.62, 0.76, 1.0);
        vec3 goldSpec  = vec3(1.0, 0.88, 0.58);

        vec3 col = mix(deepWater, skyTint, fresnel * 0.85);
        col += blueSpec * (spec1 * 0.75 + spec3 * 0.45 + slope * 0.22);
        col += goldSpec * (spec2 * 0.55 + max(0.0, h) * 0.12);

        // Calm water stays sleek & subtle; disturbed wakes catch crisp liquid light
        float alpha = radialFade * clamp(0.18 + fresnel * 0.45 + slope * 0.55 + (spec1 + spec2) * 0.4, 0.0, 0.88);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(WATER_SIZE, WATER_SIZE, 1, 1), waterMaterial);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = WATER_Y;
  waterMesh.renderOrder = 2;
  scene.add(waterMesh);

  /* ---------- Soft Vertical Fade Mask for Pure Water Reflection ---------- */
  function createReflectionFadeMap() {
    const c = document.createElement('canvas');
    c.width = 4;
    c.height = 256;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.32, 'rgba(255,255,255,0.08)');
    grad.addColorStop(0.74, 'rgba(255,255,255,0.42)');
    grad.addColorStop(1.0, 'rgba(255,255,255,0.82)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 4, 256);
    return new THREE.CanvasTexture(c);
  }

  /* ---------- Authentic Pressed Linen Paper ("Бумага Лён") Normal Map ---------- */
  function createLinenNormalMap(size = 512) {
    const hCanvas = document.createElement('canvas');
    hCanvas.width = size;
    hCanvas.height = size;
    const hCtx = hCanvas.getContext('2d', { willReadFrequently: true });

    hCtx.fillStyle = '#808080';
    hCtx.fillRect(0, 0, size, size);

    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const drawWrappedRect = (x, y, w, h, color) => {
      hCtx.fillStyle = color;
      hCtx.fillRect(x, y, w, h);
      if (x + w > size) hCtx.fillRect(x - size, y, w, h);
      if (y + h > size) hCtx.fillRect(x, y - size, w, h);
      if (x + w > size && y + h > size) hCtx.fillRect(x - size, y - size, w, h);
    };

    for (let i = 0; i < 650; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 4 + rand() * 14;
      hCtx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.035)';
      hCtx.beginPath();
      hCtx.arc(x, y, r, 0, Math.PI * 2);
      hCtx.fill();
    }

    for (let i = 0; i < 2600; i++) {
      const horizontal = (i & 1) === 0;
      const len = 14 + rand() * 64;
      const thick = rand() < 0.72 ? 1 : 2;
      const x = Math.floor(rand() * size);
      const y = Math.floor(rand() * size);
      const alpha = (0.06 + rand() * 0.16).toFixed(3);
      const color = rand() > 0.48 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
      if (horizontal) drawWrappedRect(x, y, len, thick, color);
      else drawWrappedRect(x, y, thick, len, color);
    }

    const smoothCanvas = document.createElement('canvas');
    smoothCanvas.width = size;
    smoothCanvas.height = size;
    const sCtx = smoothCanvas.getContext('2d', { willReadFrequently: true });
    sCtx.filter = 'blur(0.65px)';
    sCtx.drawImage(hCanvas, 0, 0);

    const hData = sCtx.getImageData(0, 0, size, size).data;
    const heightData = new Float32Array(size * size);
    for (let i = 0; i < size * size; i++) {
      heightData[i] = hData[i * 4] / 255;
    }

    const nCanvas = document.createElement('canvas');
    nCanvas.width = size;
    nCanvas.height = size;
    const nCtx = nCanvas.getContext('2d');
    const img = nCtx.createImageData(size, size);
    const d = img.data;
    const strength = 2.6;

    for (let y = 0; y < size; y++) {
      const ym = (y - 1 + size) % size;
      const yp = (y + 1) % size;
      for (let x = 0; x < size; x++) {
        const xm = (x - 1 + size) % size;
        const xp = (x + 1) % size;

        const tl = heightData[ym * size + xm];
        const t  = heightData[ym * size + x];
        const tr = heightData[ym * size + xp];
        const l  = heightData[y * size + xm];
        const r  = heightData[y * size + xp];
        const bl = heightData[yp * size + xm];
        const b  = heightData[yp * size + x];
        const br = heightData[yp * size + xp];

        const dx = ((tr + 2 * r + br) - (tl + 2 * l + bl)) * 0.25 * strength;
        const dy = ((bl + 2 * b + br) - (tl + 2 * t + tr)) * 0.25 * strength;
        const dz = 1.0;
        const invLen = 1 / Math.hypot(dx, dy, dz);

        const idx = (y * size + x) * 4;
        d[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
        d[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
        d[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
        d[idx + 3] = 255;
      }
    }

    nCtx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(nCanvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3.2, 1.8);
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return tex;
  }

  /* ---------- Pixel-Exact Front PBR Maps + 24k Gold Albedo Boost ---------- */
  function buildFrontPBRMapsFromImage(image) {
    const w = 1024;
    const h = Math.round((image.height / image.width) * w);

    const srcCanvas = document.createElement('canvas');
    srcCanvas.width = w;
    srcCanvas.height = h;
    const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
    srcCtx.drawImage(image, 0, 0, w, h);
    const srcImg = srcCtx.getImageData(0, 0, w, h);
    const srcData = srcImg.data;

    const mCanvas = document.createElement('canvas');
    mCanvas.width = w;
    mCanvas.height = h;
    const mCtx = mCanvas.getContext('2d');
    const mImg = mCtx.createImageData(w, h);

    const rCanvas = document.createElement('canvas');
    rCanvas.width = w;
    rCanvas.height = h;
    const rCtx = rCanvas.getContext('2d');
    const rImg = rCtx.createImageData(w, h);

    for (let i = 0; i < srcData.length; i += 4) {
      const r = srcData[i];
      const g = srcData[i + 1];
      const b = srcData[i + 2];

      // Detect exact olive-gold ribbon pixels (excludes matte black bg AND white text)
      const isGoldRibbon = r > 70 && g > 60 && b < 105 && (r - b) > 22 && (g - b) > 14;

      if (isGoldRibbon) {
        // Lift muted olive into luminous 24k gold foil albedo so PBR metalness gleams rich gold!
        const lum = clamp((r + g) / 260, 0.55, 1.15);
        srcData[i]     = Math.min(255, Math.round(238 * lum));
        srcData[i + 1] = Math.min(255, Math.round(196 * lum));
        srcData[i + 2] = Math.min(255, Math.round(84 * lum));
      }

      const metalVal = isGoldRibbon ? 242 : 6;   // 24k gold foil = 0.95, Matte paper = 0.02
      const roughVal = isGoldRibbon ? 44 : 206;  // Polished foil = 0.17, Matte paper = 0.81

      mImg.data[i] = mImg.data[i + 1] = mImg.data[i + 2] = metalVal;
      mImg.data[i + 3] = 255;

      rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = roughVal;
      rImg.data[i + 3] = 255;
    }

    srcCtx.putImageData(srcImg, 0, 0);
    mCtx.putImageData(mImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);

    const enhancedColorMap = new THREE.CanvasTexture(srcCanvas);
    enhancedColorMap.colorSpace = THREE.SRGBColorSpace;
    enhancedColorMap.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const metalnessMap = new THREE.CanvasTexture(mCanvas);
    const roughnessMap = new THREE.CanvasTexture(rCanvas);
    metalnessMap.anisotropy = renderer.capabilities.getMaxAnisotropy();
    roughnessMap.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return { enhancedColorMap, metalnessMap, roughnessMap };
  }

  /* ---------- Duplex Edge Texture ---------- */
  function createDuplexEdgeTexture() {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 4;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 64, 0);
    grad.addColorStop(0.0, '#f4f4f0');
    grad.addColorStop(0.47, '#e2e4ea');
    grad.addColorStop(0.51, '#343a48');
    grad.addColorStop(0.55, '#191c22');
    grad.addColorStop(1.0, '#141619');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 4);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /* ---------- Watertight Beveled 3D Card Geometry ---------- */
  function createBeveledCardGeometry() {
    const hw = CARD_W / 2 - BEVEL;
    const hh = CARD_H / 2 - BEVEL;
    const r = CARD_R - BEVEL;

    const shape = new THREE.Shape();
    shape.moveTo(-hw + r, -hh);
    shape.lineTo(hw - r, -hh);
    shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
    shape.lineTo(hw, hh - r);
    shape.quadraticCurveTo(hw, hh, hw - r, hh);
    shape.lineTo(-hw + r, hh);
    shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
    shape.lineTo(-hw, -hh + r);
    shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

    const raw = new THREE.ExtrudeGeometry(shape, {
      depth: EXTRUDE_DEPTH,
      bevelEnabled: true,
      bevelThickness: BEVEL,
      bevelSize: BEVEL,
      bevelSegments: 4,
      curveSegments: 24,
    });

    raw.translate(0, 0, -EXTRUDE_DEPTH / 2);
    raw.computeVertexNormals();

    const nonIndexed = raw.index ? raw.toNonIndexed() : raw;
    const posAttr = nonIndexed.getAttribute('position');
    const normAttr = nonIndexed.getAttribute('normal');
    const triCount = posAttr.count / 3;

    const buckets = [
      { pos: [], norm: [], uv: [] },
      { pos: [], norm: [], uv: [] },
      { pos: [], norm: [], uv: [] },
    ];

    const totalZ = EXTRUDE_DEPTH + BEVEL * 2;
    const halfZ = totalZ / 2;

    for (let t = 0; t < triCount; t++) {
      const i0 = t * 3;
      const nz = (normAttr.getZ(i0) + normAttr.getZ(i0 + 1) + normAttr.getZ(i0 + 2)) / 3;
      const groupIdx = nz > 0.92 ? 0 : nz < -0.92 ? 1 : 2;
      const b = buckets[groupIdx];

      for (let k = 0; k < 3; k++) {
        const idx = i0 + k;
        const x = posAttr.getX(idx);
        const y = posAttr.getY(idx);
        const z = posAttr.getZ(idx);

        b.pos.push(x, y, z);
        b.norm.push(normAttr.getX(idx), normAttr.getY(idx), normAttr.getZ(idx));

        if (groupIdx === 0) {
          b.uv.push((x + CARD_W / 2) / CARD_W, (y + CARD_H / 2) / CARD_H);
        } else if (groupIdx === 1) {
          b.uv.push(1 - (x + CARD_W / 2) / CARD_W, (y + CARD_H / 2) / CARD_H);
        } else {
          b.uv.push(clamp((z + halfZ) / totalZ, 0, 1), 0.5);
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    const allPos = [];
    const allNorm = [];
    const allUv = [];
    let offset = 0;

    for (let g = 0; g < 3; g++) {
      const count = buckets[g].pos.length / 3;
      allPos.push(...buckets[g].pos);
      allNorm.push(...buckets[g].norm);
      allUv.push(...buckets[g].uv);
      geo.addGroup(offset, count, g);
      offset += count;
    }

    geo.setAttribute('position', new THREE.Float32BufferAttribute(allPos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(allNorm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(allUv, 2));
    raw.dispose();
    return geo;
  }

  /* ---------- Build Card Mesh, Reflection Clone & 3D Hotspot Overlay ---------- */
  const texLoader = new THREE.TextureLoader();
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const linenNormalMap = createLinenNormalMap(512);
  const edgeTex = createDuplexEdgeTexture();

  const frontMaterial = new THREE.MeshPhysicalMaterial({
    normalMap: linenNormalMap,
    normalScale: new THREE.Vector2(0.52, 0.52),
    metalness: 0.04,
    roughness: 0.72,
    envMapIntensity: 1.75,
    clearcoat: 0.1,
    clearcoatRoughness: 0.35,
  });

  const frontColorTex = texLoader.load('ttx-vizitka-lico.png', (tex) => {
    const { enhancedColorMap, metalnessMap, roughnessMap } = buildFrontPBRMapsFromImage(tex.image);
    frontMaterial.map = enhancedColorMap;
    frontMaterial.metalness = 1.0;
    frontMaterial.roughness = 1.0;
    frontMaterial.metalnessMap = metalnessMap;
    frontMaterial.roughnessMap = roughnessMap;
    frontMaterial.needsUpdate = true;
    reflFrontMat.map = enhancedColorMap;
    reflFrontMat.needsUpdate = true;
    frontReady = true;
  }, undefined, () => { frontReady = true; });
  frontColorTex.colorSpace = THREE.SRGBColorSpace;
  frontColorTex.anisotropy = maxAniso;
  frontMaterial.map = frontColorTex;

  const backColorTex = texLoader.load('ttx-vizitka-oborot.png');
  backColorTex.colorSpace = THREE.SRGBColorSpace;
  backColorTex.anisotropy = maxAniso;

  const backMaterial = new THREE.MeshPhysicalMaterial({
    map: backColorTex,
    normalMap: linenNormalMap,
    normalScale: new THREE.Vector2(0.38, 0.38),
    metalness: 0.02,
    roughness: 0.68,
    envMapIntensity: 0.9,
  });

  const edgeMaterial = new THREE.MeshStandardMaterial({
    map: edgeTex,
    roughness: 0.38,
    metalness: 0.18,
    envMapIntensity: 1.25,
  });

  const cardGeo = createBeveledCardGeometry();
  const cardGroup = new THREE.Group();
  const cardMesh = new THREE.Mesh(cardGeo, [frontMaterial, backMaterial, edgeMaterial]);
  cardMesh.castShadow = true;
  cardMesh.receiveShadow = false;
  cardGroup.add(cardMesh);
  scene.add(cardGroup);

  // Hardware clipping plane: clips any reflection pixel above WATER_Y (ZERO card/reflection overlap!)
  const waterClipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), WATER_Y);

  const reflectionFadeMap = createReflectionFadeMap();
  const reflFrontMat = new THREE.MeshBasicMaterial({
    map: frontColorTex,
    alphaMap: reflectionFadeMap,
    transparent: true,
    opacity: 0.42,
    side: THREE.FrontSide,
    depthWrite: false,
    clippingPlanes: [waterClipPlane],
  });
  const reflBackMat = new THREE.MeshBasicMaterial({
    map: backColorTex,
    alphaMap: reflectionFadeMap,
    transparent: true,
    opacity: 0.34,
    side: THREE.FrontSide,
    depthWrite: false,
    clippingPlanes: [waterClipPlane],
  });
  const reflEdgeMat = new THREE.MeshBasicMaterial({
    color: 0x454d62,
    transparent: true,
    opacity: 0.14,
    side: THREE.FrontSide,
    depthWrite: false,
    clippingPlanes: [waterClipPlane],
  });

  const reflectionGroup = new THREE.Group();
  const reflectionMesh = new THREE.Mesh(cardGeo, [reflFrontMat, reflBackMat, reflEdgeMat]);
  reflectionGroup.add(reflectionMesh);
  reflectionGroup.scale.set(1, -1, 1);
  scene.add(reflectionGroup);

  // Feature 5: Pixel-Exact Minimalist Hover Affordances on the Back Face ("Оборот")
  // Coordinates measured directly from ttx-vizitka-oborot.png (2041 x 1134)
  const BACK_HOTSPOTS = [
    { id: 'tg-handle', kind: 'line', u0: 0.592, u1: 0.762, v0: 0.818, v1: 0.888, lineU0: 0.5953, lineU1: 0.7560, lineV: 0.818, action: 'url',  value: 'https://t.me/ttx_dev', label: 'Telegram @ttx_dev' },
    { id: 'phone',     kind: 'line', u0: 0.592, u1: 0.922, v0: 0.748, v1: 0.816, lineU0: 0.5982, lineU1: 0.9138, lineV: 0.748, action: 'copy', value: '+7 778 252 84 76', label: 'Скопировано: +7 778 252 84 76' },
    { id: 'email',     kind: 'line', u0: 0.592, u1: 0.950, v0: 0.668, v1: 0.742, lineU0: 0.5963, lineU1: 0.9422, lineV: 0.668, action: 'copy', value: 'kham.b.13.09@gmail.com', label: 'Скопировано: kham.b.13.09@gmail.com' },
    { id: 'qr-site',   kind: 'qr',   u0: 0.045, u1: 0.300, v0: 0.095, v1: 0.555, qrU0: 0.0642, qrU1: 0.2435, qrV0: 0.1173, qrV1: 0.4400, action: 'url', value: '/', label: 'Открыть ttx.dev' },
    { id: 'qr-tg',     kind: 'qr',   u0: 0.390, u1: 0.612, v0: 0.095, v1: 0.555, qrU0: 0.4130, qrU1: 0.5884, qrV0: 0.1208, qrV1: 0.4365, action: 'url', value: 'https://t.me/ttx_dev', label: 'Открыть Telegram' },
    { id: 'qr-wa',     kind: 'qr',   u0: 0.735, u1: 0.955, v0: 0.095, v1: 0.555, qrU0: 0.7560, qrU1: 0.9334, qrV0: 0.1190, qrV1: 0.4383, action: 'url', value: 'https://wa.me/77782528476', label: 'Открыть WhatsApp' },
  ];

  // Crisp high-DPI 4-corner scanner bracket texture (transparent center, zero smudge!)
  function createScannerCornersTexture() {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, size, size);

    ctx.strokeStyle = '#2B3FB8';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const pad = 16;
    const arm = 72;
    const rad = 20;

    const drawCorner = (x, y, sx, sy) => {
      ctx.beginPath();
      ctx.moveTo(x + sx * arm, y);
      ctx.lineTo(x + sx * rad, y);
      ctx.quadraticCurveTo(x, y, x, y + sy * rad);
      ctx.lineTo(x, y + sy * arm);
      ctx.stroke();
    };

    drawCorner(pad, pad, 1, 1);
    drawCorner(size - pad, pad, -1, 1);
    drawCorner(pad, size - pad, 1, -1);
    drawCorner(size - pad, size - pad, -1, -1);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    return tex;
  }

  const scannerTex = createScannerCornersTexture();
  const backSurfaceZ = -(EXTRUDE_DEPTH / 2 + BEVEL + 0.003);

  const hotspotIndicators = BACK_HOTSPOTS.map((hs) => {
    if (hs.kind === 'qr') {
      const uCenter = (hs.qrU0 + hs.qrU1) * 0.5;
      const vCenter = (hs.qrV0 + hs.qrV1) * 0.5;
      const qrSize = Math.max((hs.qrU1 - hs.qrU0) * CARD_W, (hs.qrV1 - hs.qrV0) * CARD_H);
      const side = qrSize + 0.13; // Uniform crisp margin around all 4 sides of the QR square
      const mat = new THREE.MeshBasicMaterial({
        map: scannerTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(side, side), mat);
      mesh.rotation.y = Math.PI;
      mesh.position.set((0.5 - uCenter) * CARD_W, (vCenter - 0.5) * CARD_H, backSurfaceZ);
      mesh.visible = false;
      cardGroup.add(mesh);
      return { hs, mesh, mat, progress: 0 };
    } else {
      const fullW = (hs.lineU1 - hs.lineU0) * CARD_W;
      const xStart = (0.5 - hs.lineU0) * CARD_W;
      const lineY = (hs.lineV - 0.5) * CARD_H;
      const mat = new THREE.MeshBasicMaterial({
        color: 0x2b3fb8,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(fullW, 0.011), mat);
      mesh.rotation.y = Math.PI;
      mesh.position.set(xStart - fullW * 0.5, lineY, backSurfaceZ);
      mesh.visible = false;
      cardGroup.add(mesh);
      return { hs, mesh, mat, fullW, xStart, progress: 0 };
    }
  });

  const raycaster = new THREE.Raycaster();
  const ndcPointer = new THREE.Vector2();
  let hoveredHotspot = null;

  function updateHotspotHover(clientX, clientY) {
    if (state.isDragging) {
      hoveredHotspot = null;
      stage.classList.remove('is-hotspot');
      return;
    }

    const rect = stage.getBoundingClientRect();
    ndcPointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndcPointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(ndcPointer, camera);
    const hits = raycaster.intersectObject(cardMesh, false);

    if (hits.length > 0 && hits[0].face && hits[0].face.materialIndex === 1 && hits[0].uv) {
      const { x: u, y: v } = hits[0].uv;
      const found = BACK_HOTSPOTS.find((h) => u >= h.u0 && u <= h.u1 && v >= h.v0 && v <= h.v1) || null;
      hoveredHotspot = found;
      stage.classList.toggle('is-hotspot', Boolean(found));
      return;
    }

    hoveredHotspot = null;
    stage.classList.remove('is-hotspot');
  }

  async function triggerHotspot(hs) {
    if (hs.action === 'url') {
      window.open(hs.value, '_blank', 'noopener,noreferrer');
      showToast(hs.label);
    } else if (hs.action === 'copy') {
      try {
        await navigator.clipboard.writeText(hs.value);
      } catch {}
      showToast(hs.label);
    }
  }

  const localCorners3D = [
    new THREE.Vector3(-CARD_W / 2,  CARD_H / 2, 0),
    new THREE.Vector3( CARD_W / 2,  CARD_H / 2, 0),
    new THREE.Vector3( CARD_W / 2, -CARD_H / 2, 0),
    new THREE.Vector3(-CARD_W / 2, -CARD_H / 2, 0),
  ];
  const projVec = new THREE.Vector3();

  /* ---------- Interactive Physics & Feature 1 (Cinematic Intro) State ---------- */
  const skipIntro = reducedMotionQuery.matches;
  const state = {
    rx: skipIntro ? -7 : -34,
    ry: skipIntro ? 16 : -158,
    prevRx: skipIntro ? -7 : -34,
    prevRy: skipIntro ? 16 : -158,
    targetRx: -7,
    targetRy: 16,
    velX: 0,
    velY: 0,
    hoverRx: 0,
    hoverRy: 0,
    zoom: 1,
    targetZoom: 1,
    isDragging: false,
    dragDistance: 0,
    pointerId: null,
    lastX: 0,
    lastY: 0,
    autoOrbit: !skipIntro,
    orbitTime: 0,
    orbitBlend: !skipIntro ? 1 : 0,
    idleTime: 0,
    pointerNormX: 0.5,
    pointerNormY: 0.5,
    // Feature 1: Intro animation state
    introActive: !skipIntro,
    introTime: 0,
    introDuration: 1.25,
    introShockFired: false,
    introHold: embedded && !skipIntro,
    // Feature 3: Spin overdrive energy
    spinEnergy: 0,
    shockCooldown: 0,
  };

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function normalizeAngle(deg) {
    let a = ((deg % 360) + 360) % 360;
    if (a > 180) a -= 360;
    return a;
  }

  const IDLE_RESUME_DELAY = 1.6;

  function markInteraction() {
    state.idleTime = 0;
  }

  function flipCard() {
    markInteraction();
    state.introActive = false;
    state.autoOrbit = false;
    state.orbitBlend = 0;
    state.velX = 0;
    state.velY = 0;
    const normY = normalizeAngle(state.targetRy);
    const showingFront = Math.abs(normY) < 90;
    const baseCycleY = Math.round(state.targetRy / 360) * 360;
    const baseCycleX = Math.round(state.targetRx / 360) * 360;
    state.targetRy = showingFront ? baseCycleY + 180 : baseCycleY;
    state.targetRx = baseCycleX - 4;
  }

  function resetView() {
    markInteraction();
    state.introActive = false;
    state.velX = 0;
    state.velY = 0;
    state.targetRx = -7;
    state.targetRy = 16;
    state.targetZoom = 1;
    state.hoverRx = 0;
    state.hoverRy = 0;
  }

  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    markInteraction();
    state.introActive = false;
    state.isDragging = true;
    state.dragDistance = 0;
    state.pointerId = e.pointerId;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    state.velX = 0;
    state.velY = 0;
    state.hoverRx = 0;
    state.hoverRy = 0;
    state.autoOrbit = false;
    state.orbitBlend = 0;
    stage.classList.add('is-dragging');
    stage.setPointerCapture(e.pointerId);
  });

  stage.addEventListener('pointermove', (e) => {
    const rect = stage.getBoundingClientRect();
    state.pointerNormX = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    state.pointerNormY = clamp((e.clientY - rect.top) / rect.height, 0, 1);

    if (state.isDragging && e.pointerId === state.pointerId) {
      const dx = e.clientX - state.lastX;
      const dy = e.clientY - state.lastY;
      state.dragDistance += Math.hypot(dx, dy);
      state.lastX = e.clientX;
      state.lastY = e.clientY;

      const sensitivity = 0.46;
      const uprightSign = Math.cos((state.targetRx * Math.PI) / 180) >= 0 ? 1 : -1;
      const stepY = dx * sensitivity * uprightSign;
      const stepX = dy * sensitivity;

      state.targetRy += stepY;
      state.targetRx += stepX;
      state.velY = stepY * 0.58;
      state.velX = stepX * 0.58;
    } else if (e.pointerType === 'mouse') {
      if (!reducedMotionQuery.matches) {
        state.hoverRy = (state.pointerNormX - 0.5) * 16;
        state.hoverRx = (state.pointerNormY - 0.5) * 12;
      }
      updateHotspotHover(e.clientX, e.clientY);
    }
  });

  function endDrag(e) {
    if (!state.isDragging || e.pointerId !== state.pointerId) return;
    const wasTap = state.dragDistance < 6;
    state.isDragging = false;
    stage.classList.remove('is-dragging');
    try { stage.releasePointerCapture(e.pointerId); } catch {}
    if (wasTap) {
      updateHotspotHover(e.clientX, e.clientY);
      if (hoveredHotspot) {
        triggerHotspot(hoveredHotspot);
      } else {
        flipCard();
      }
    }
  }

  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  stage.addEventListener('pointerleave', () => {
    state.hoverRx = 0;
    state.hoverRy = 0;
    hoveredHotspot = null;
    stage.classList.remove('is-hotspot');
  });

  stage.addEventListener('wheel', (e) => {
    e.preventDefault();
    markInteraction();
    const delta = -Math.sign(e.deltaY) * 0.08;
    state.targetZoom = clamp(state.targetZoom + delta, 0.68, 1.55);
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (e.target instanceof Element && e.target.closest('a, button, .dock')) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      markInteraction();
      state.introActive = false;
      state.autoOrbit = false;
      state.orbitBlend = 0;
      state.targetRy += 22;
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      markInteraction();
      state.introActive = false;
      state.autoOrbit = false;
      state.orbitBlend = 0;
      state.targetRy -= 22;
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      markInteraction();
      state.introActive = false;
      state.autoOrbit = false;
      state.orbitBlend = 0;
      state.targetRx -= 22;
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      markInteraction();
      state.introActive = false;
      state.autoOrbit = false;
      state.orbitBlend = 0;
      state.targetRx += 22;
    } else if (e.key === ' ' || e.key === 'Enter' || e.key.toLowerCase() === 'f') {
      e.preventDefault();
      flipCard();
    } else if (e.key.toLowerCase() === 'r') {
      e.preventDefault();
      resetView();
    }
  });

  /* ---------- Neon Ribbons + Feature 3 Overdrive Shockwave Rings ---------- */
  const activeRibbons = [];
  const sparks = [];
  const shockwaves = [];
  let ribbonSpawnTimer = 0;

  function spawnShockwave(x, y, hue = 225, maxRadius = null) {
    if (reducedMotionQuery.matches) return;
    shockwaves.push({
      x,
      y,
      age: 0,
      life: 0.78,
      maxR: maxRadius ?? Math.min(canvasW, canvasH) * 0.46,
      hue,
    });
    // Accompany shockwave with a burst of golden & cyan sparks
    for (let i = 0; i < 18; i++) {
      const angle = (Math.PI * 2 * i) / 18 + Math.random() * 0.35;
      const spd = 120 + Math.random() * 210;
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        age: 0,
        life: 0.42 + Math.random() * 0.38,
        size: 1.4 + Math.random() * 2.4,
        hue: i % 3 === 0 ? 44 : 210 + Math.random() * 68,
      });
    }
  }

  function sampleEdgePoint(corners2D, edgeIdx, t) {
    const a = corners2D[edgeIdx];
    const b = corners2D[(edgeIdx + 1) % 4];
    return {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
    };
  }

  function pickWeightedEdge() {
    const r = Math.random() * (1.85 + 1.0 + 1.85 + 1.0);
    if (r < 1.85) return 0;
    if (r < 2.85) return 1;
    if (r < 4.70) return 2;
    return 3;
  }

  function spawnDynamicRibbon(corners2D, intensity) {
    const edgeIdx = pickWeightedEdge();
    const t = Math.random() < 0.18 ? (Math.random() < 0.5 ? 0.02 : 0.98) : Math.random();
    const nearGold = (edgeIdx === 2 && t < 0.52) || (edgeIdx === 1 && t > 0.65);
    const hue = nearGold ? 42 + Math.random() * 14 : 196 + Math.random() * 88;

    const pt = sampleEdgePoint(corners2D, edgeIdx, t);
    const sizeRoll = Math.random();
    const widthScale = sizeRoll < 0.35
      ? 0.32 + Math.random() * 0.45
      : sizeRoll < 0.8
        ? 0.75 + Math.random() * 0.65
        : 1.35 + Math.random() * 0.65;

    activeRibbons.push({
      edgeIdx,
      t,
      hue,
      widthScale,
      maxPoints: 10 + Math.floor(Math.random() * 48),
      pointLife: 0.3 + Math.random() * 0.95,
      emitLeft: 0.16 + Math.random() * (0.52 + intensity * 0.52),
      intensity: clamp(intensity * (0.45 + Math.random() * 0.85), 0.25, 1.25),
      pts: [{ x: pt.x, y: pt.y, age: 0 }],
    });
  }

  function emitNeonTrail(corners2D, angSpeed, dt) {
    if (reducedMotionQuery.matches) return;
    const intensity = clamp((angSpeed - 6) / 105, 0, 1);

    // Feature 3: Overdrive spin energy & shockwave trigger
    const targetEnergy = clamp((angSpeed - 40) / 360, 0, 1);
    const energyEase = targetEnergy > state.spinEnergy ? 1 - Math.exp(-8 * dt) : 1 - Math.exp(-3.2 * dt);
    state.spinEnergy += (targetEnergy - state.spinEnergy) * energyEase;

    state.shockCooldown = Math.max(0, state.shockCooldown - dt);
    if (state.spinEnergy > 0.68 && state.shockCooldown <= 0) {
      state.shockCooldown = 0.85;
      const cx = (corners2D[0].x + corners2D[2].x) * 0.5;
      const cy = (corners2D[0].y + corners2D[2].y) * 0.5;
      spawnShockwave(cx, cy, Math.random() < 0.35 ? 44 : 228);
    }

    ribbonSpawnTimer -= dt;
    if (intensity > 0.04 && ribbonSpawnTimer <= 0) {
      const targetMax = Math.floor(8 + intensity * 16);
      if (activeRibbons.length < targetMax) {
        const burst = 1 + Math.floor(Math.random() * (2 + intensity * 2.5));
        for (let b = 0; b < burst && activeRibbons.length < 24; b++) {
          spawnDynamicRibbon(corners2D, intensity);
        }
      }
      ribbonSpawnTimer = 0.022 + Math.random() * (0.075 - intensity * 0.04);
    }

    for (let i = activeRibbons.length - 1; i >= 0; i--) {
      const r = activeRibbons[i];
      if (r.emitLeft > 0 && intensity > 0.04) {
        r.emitLeft -= dt;
        const pt = sampleEdgePoint(corners2D, r.edgeIdx, r.t);
        const last = r.pts[r.pts.length - 1];
        if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) > 1.2) {
          r.pts.push({ x: pt.x, y: pt.y, age: 0 });
          if (r.pts.length > r.maxPoints) r.pts.shift();
        }
      } else {
        r.emitLeft = 0;
      }

      for (let j = r.pts.length - 1; j >= 0; j--) {
        r.pts[j].age += dt;
        if (r.pts[j].age >= r.pointLife) r.pts.splice(j, 1);
      }

      if (r.emitLeft <= 0 && r.pts.length < 2) activeRibbons.splice(i, 1);
    }

    if (intensity > 0.14 && Math.random() < (intensity + state.spinEnergy) * 0.55) {
      const edgeIdx = pickWeightedEdge();
      const t = Math.random();
      const pt = sampleEdgePoint(corners2D, edgeIdx, t);
      const nearGold = edgeIdx === 2 && t < 0.52;
      sparks.push({
        x: pt.x,
        y: pt.y,
        vx: (Math.random() - 0.5) * (80 + intensity * 110),
        vy: (Math.random() - 0.5) * (80 + intensity * 110),
        age: 0,
        life: 0.28 + Math.random() * 0.4,
        size: 1.0 + Math.random() * 2.3,
        hue: nearGold ? 44 + Math.random() * 12 : 200 + Math.random() * 78,
      });
      if (sparks.length > 90) sparks.shift();
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.age += dt;
      if (s.age >= s.life) {
        sparks.splice(i, 1);
      } else {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.93;
        s.vy *= 0.93;
      }
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
      shockwaves[i].age += dt;
      if (shockwaves[i].age >= shockwaves[i].life) shockwaves.splice(i, 1);
    }
  }

  function renderNeonTrails() {
    trailCtx.clearRect(0, 0, canvasW, canvasH);
    if (activeRibbons.length === 0 && sparks.length === 0 && shockwaves.length === 0) return;

    const dark = darkSchemeQuery.matches;
    trailCtx.save();
    trailCtx.globalCompositeOperation = dark ? 'lighter' : 'screen';
    trailCtx.lineCap = 'round';
    trailCtx.lineJoin = 'round';

    // Shockwave rings
    for (const sw of shockwaves) {
      const p = sw.age / sw.life;
      const eased = 1 - Math.pow(1 - p, 3);
      const radius = 36 + eased * sw.maxR;
      const alpha = (1 - p) * (1 - p) * (dark ? 0.55 : 0.35);

      trailCtx.beginPath();
      trailCtx.arc(sw.x, sw.y, radius, 0, Math.PI * 2);
      trailCtx.strokeStyle = `hsla(${sw.hue}, 95%, 68%, ${(alpha * 0.5).toFixed(3)})`;
      trailCtx.lineWidth = 10 * (1 - p) + 2;
      trailCtx.stroke();

      trailCtx.strokeStyle = `hsla(${sw.hue}, 100%, 88%, ${alpha.toFixed(3)})`;
      trailCtx.lineWidth = 2 * (1 - p) + 0.6;
      trailCtx.stroke();
    }

    // Continuous spline neon ribbons
    for (let i = 0; i < activeRibbons.length; i++) {
      const r = activeRibbons[i];
      const pts = r.pts;
      if (pts.length < 3) continue;

      const tail = pts[0];
      const head = pts[pts.length - 1];
      const headLife = clamp(1 - head.age / r.pointLife, 0, 1);
      const alpha = Math.pow(headLife, 1.35) * r.intensity;
      if (alpha < 0.015) continue;

      const hue = r.hue < 65 ? r.hue : (r.hue + head.age * 50) % 360;
      const gradGlow = trailCtx.createLinearGradient(tail.x, tail.y, head.x, head.y);
      gradGlow.addColorStop(0, `hsla(${hue}, 96%, 60%, 0)`);
      gradGlow.addColorStop(0.55, `hsla(${hue}, 96%, 62%, ${(alpha * (dark ? 0.24 : 0.16)).toFixed(3)})`);
      gradGlow.addColorStop(1, `hsla(${hue}, 98%, 68%, ${(alpha * (dark ? 0.48 : 0.34)).toFixed(3)})`);

      const gradCore = trailCtx.createLinearGradient(tail.x, tail.y, head.x, head.y);
      gradCore.addColorStop(0, `hsla(${hue}, 100%, 84%, 0)`);
      gradCore.addColorStop(0.5, `hsla(${hue}, 100%, 86%, ${(alpha * 0.36).toFixed(3)})`);
      gradCore.addColorStop(1, `hsla(${hue}, 100%, 92%, ${(alpha * 0.92).toFixed(3)})`);

      trailCtx.beginPath();
      trailCtx.moveTo(pts[0].x, pts[0].y);
      for (let j = 1; j < pts.length - 1; j++) {
        const mx = (pts[j].x + pts[j + 1].x) * 0.5;
        const my = (pts[j].y + pts[j + 1].y) * 0.5;
        trailCtx.quadraticCurveTo(pts[j].x, pts[j].y, mx, my);
      }
      trailCtx.lineTo(head.x, head.y);

      trailCtx.strokeStyle = gradGlow;
      trailCtx.lineWidth = (4.5 + r.intensity * 6.5) * r.widthScale;
      trailCtx.stroke();

      trailCtx.strokeStyle = gradCore;
      trailCtx.lineWidth = Math.max(0.8, (1.1 + r.intensity * 1.8) * r.widthScale);
      trailCtx.stroke();
    }

    for (const s of sparks) {
      const t = 1 - s.age / s.life;
      trailCtx.beginPath();
      trailCtx.arc(s.x, s.y, s.size * (0.4 + t * 0.8), 0, Math.PI * 2);
      trailCtx.fillStyle = `hsla(${s.hue}, 100%, 82%, ${(t * 0.85).toFixed(3)})`;
      trailCtx.fill();
    }

    trailCtx.restore();
  }

  /* ---------- Interactive Aurora + 3D Constellation Background ---------- */
  let nodes = [];
  let canvasW = 0;
  let canvasH = 0;
  let bgTime = 0;

  function updateCameraFraming() {
    const aspect = canvasW / Math.max(1, canvasH);
    camera.aspect = aspect;
    const baseDist = aspect < 1 ? 6.8 / Math.max(0.55, aspect) : 6.8;
    // Feature 3: Dynamic camera pullback on high spin energy
    camera.position.z = baseDist / state.zoom + state.spinEnergy * 0.65;
    camera.updateProjectionMatrix();
  }

  function resizeAll() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvasW = window.innerWidth;
    canvasH = window.innerHeight;

    renderer.setSize(canvasW, canvasH, false);
    renderer.setPixelRatio(dpr);
    updateCameraFraming();

    for (const c of [ambientCanvas, trailCanvas]) {
      c.width = Math.floor(canvasW * dpr);
      c.height = Math.floor(canvasH * dpr);
    }
    ambientCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    trailCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.min(54, Math.max(26, Math.floor((canvasW * canvasH) / 26000)));
    if (nodes.length === 0) {
      nodes = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * canvasW,
        y: Math.random() * canvasH,
        z: 0.4 + Math.random() * 1.1,
        vx: (Math.random() - 0.5) * 18,
        vy: (Math.random() - 0.5) * 14 - 4,
        r: 1.1 + Math.random() * 2.1,
        phase: Math.random() * Math.PI * 2,
        tone: i % 4 === 0 ? 'gold' : 'ink',
      }));
    }
  }

  resizeAll();
  window.addEventListener('resize', resizeAll);

  function drawAuroraRibbon(ctx, yBase, amp, freq, speed, color, width, t, tiltShift) {
    ctx.beginPath();
    const step = Math.max(24, canvasW / 32);
    for (let x = -40; x <= canvasW + 40; x += step) {
      const nx = x / canvasW;
      const y =
        yBase +
        Math.sin(nx * freq + t * speed + tiltShift) * amp +
        Math.cos(nx * freq * 1.7 - t * speed * 0.7) * (amp * 0.45);
      if (x === -40) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  function renderBackground(dt, animate) {
    // Aurora flows faster & pulses brighter when card is charged with spinEnergy
    if (animate) bgTime += dt * (1 + state.spinEnergy * 2.2);
    ambientCtx.clearRect(0, 0, canvasW, canvasH);

    const dark = darkSchemeQuery.matches;
    const boost = 1 + state.spinEnergy * 0.9;
    const tiltShift = (state.ry * 0.008) + (state.pointerNormX - 0.5) * 0.6;
    const pitchShift = (state.rx * 0.6) + (state.pointerNormY - 0.5) * 40;

    ambientCtx.save();
    ambientCtx.filter = 'blur(42px)';
    ambientCtx.globalCompositeOperation = dark ? 'screen' : 'multiply';

    drawAuroraRibbon(
      ambientCtx,
      canvasH * 0.34 + pitchShift * 0.4,
      canvasH * 0.1,
      4.2,
      0.55,
      dark ? `rgba(72, 104, 255, ${(0.16 * boost).toFixed(3)})` : 'rgba(43, 63, 184, 0.07)',
      Math.max(80, canvasH * 0.16),
      bgTime,
      tiltShift
    );

    drawAuroraRibbon(
      ambientCtx,
      canvasH * 0.62 - pitchShift * 0.35,
      canvasH * 0.11,
      3.5,
      -0.42,
      dark ? `rgba(218, 182, 92, ${(0.12 * boost).toFixed(3)})` : 'rgba(186, 152, 68, 0.07)',
      Math.max(70, canvasH * 0.14),
      bgTime + 2.1,
      -tiltShift * 0.8
    );

    drawAuroraRibbon(
      ambientCtx,
      canvasH * 0.5 + pitchShift * 0.2,
      canvasH * 0.08,
      5.0,
      0.38,
      dark ? `rgba(130, 102, 255, ${(0.11 * boost).toFixed(3)})` : 'rgba(84, 96, 214, 0.05)',
      Math.max(60, canvasH * 0.12),
      bgTime + 4.2,
      tiltShift * 1.2
    );
    ambientCtx.restore();

    const inkRGB = dark ? [136, 160, 255] : [43, 63, 184];
    const goldRGB = dark ? [228, 196, 108] : [178, 148, 68];

    const px = (state.pointerNormX - 0.5) * 34 + Math.sin((state.ry * Math.PI) / 180) * 18;
    const py = (state.pointerNormY - 0.5) * 26 - Math.sin((state.rx * Math.PI) / 180) * 14;

    const screenPts = [];
    for (const n of nodes) {
      if (animate) {
        n.x += n.vx * dt * n.z;
        n.y += n.vy * dt * n.z;
        n.phase += dt * 1.6;

        if (n.x < -30) n.x = canvasW + 30;
        if (n.x > canvasW + 30) n.x = -30;
        if (n.y < -30) n.y = canvasH + 30;
        if (n.y > canvasH + 30) n.y = -30;
      }

      screenPts.push({ x: n.x + px * n.z, y: n.y + py * n.z, n });
    }

    const maxDist = Math.min(165, canvasW * 0.18);
    ambientCtx.lineWidth = 0.85;
    for (let i = 0; i < screenPts.length; i++) {
      const a = screenPts[i];
      for (let j = i + 1; j < screenPts.length; j++) {
        const b = screenPts[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < maxDist * maxDist) {
          const dist = Math.sqrt(d2);
          const alpha = (1 - dist / maxDist) * (dark ? 0.16 : 0.1) * boost;
          const [r, g, bl] = a.n.tone === 'gold' && b.n.tone === 'gold' ? goldRGB : inkRGB;
          ambientCtx.beginPath();
          ambientCtx.moveTo(a.x, a.y);
          ambientCtx.lineTo(b.x, b.y);
          ambientCtx.strokeStyle = `rgba(${r}, ${g}, ${bl}, ${Math.min(0.4, alpha).toFixed(3)})`;
          ambientCtx.stroke();
        }
      }
    }

    for (const { x, y, n } of screenPts) {
      const [r, g, b] = n.tone === 'gold' ? goldRGB : inkRGB;
      const alpha = (dark ? 0.34 : 0.24) + Math.sin(n.phase) * 0.14;
      ambientCtx.beginPath();
      ambientCtx.arc(x, y, n.r * (0.75 + n.z * 0.25), 0, Math.PI * 2);
      ambientCtx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
      ambientCtx.fill();
    }
  }

  /* ---------- Main 60fps Loop ---------- */
  let lastTime = performance.now();
  let floatTime = 0;

  // 16 perimeter hydrodynamic probe points around all 4 card edges
  const waterProbes = [];
  const hw = CARD_W / 2;
  const hh = CARD_H / 2;
  for (let i = 0; i < 5; i++) {
    const u = -1 + (i / 4) * 2;
    waterProbes.push({ local: new THREE.Vector3(u * hw, -hh, 0), prev: null, inWater: false });
    waterProbes.push({ local: new THREE.Vector3(u * hw,  hh, 0), prev: null, inWater: false });
  }
  for (let i = 1; i < 4; i++) {
    const v = -1 + (i / 4) * 2;
    waterProbes.push({ local: new THREE.Vector3(-hw, v * hh, 0), prev: null, inWater: false });
    waterProbes.push({ local: new THREE.Vector3( hw, v * hh, 0), prev: null, inWater: false });
  }
  const worldProbe = new THREE.Vector3();

  function tick(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (document.visibilityState === 'visible') {
      state.prevRx = state.rx;
      state.prevRy = state.ry;

      if (!reducedMotionQuery.matches) {
        waterTime += dt;
      }
      waterMaterial.uniforms.uTime.value = waterTime;
      waterMaterial.uniforms.uDark.value = darkSchemeQuery.matches ? 1.0 : 0.0;

      // Feature 1: Cinematic intro sweep
      let introZ = 0;
      let introScale = 1;
      if (state.introActive) {
        if (!state.introHold) state.introTime += dt;
        const p = clamp(state.introTime / state.introDuration, 0, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        introZ = -4.2 * (1 - eased);
        introScale = 0.78 + 0.22 * eased;
        state.rx = -34 + (-7 - -34) * eased;
        state.ry = -158 + (16 - -158) * eased;

        if (!state.introShockFired && p >= 0.72) {
          state.introShockFired = true;
          spawnShockwave(canvasW * 0.5, canvasH * 0.5, 44, Math.min(canvasW, canvasH) * 0.42);
          disturbWater(0, 0, 0.36, -0.34);
        }
        if (p >= 1) {
          state.introActive = false;
        }
      } else {
        // Auto-resume smooth 3D rotation after short inactivity (paused while hovering a QR/contact hotspot)
        if (!state.autoOrbit && !state.isDragging && !hoveredHotspot && !reducedMotionQuery.matches) {
          const settled = Math.abs(state.velX) < 0.04 && Math.abs(state.velY) < 0.04;
          if (settled) {
            state.idleTime += dt;
            if (state.idleTime >= IDLE_RESUME_DELAY) {
              state.autoOrbit = true;
              state.orbitBlend = 0;
            }
          }
        } else if (hoveredHotspot) {
          state.idleTime = 0;
        }

        if (state.autoOrbit && !state.isDragging) {
          state.orbitBlend = Math.min(1, state.orbitBlend + dt * 0.85);
          state.orbitTime += dt * state.orbitBlend;
          state.targetRy += dt * 15 * state.orbitBlend;
          const desiredPitch = Math.round(state.targetRx / 360) * 360 - 5 + Math.sin(state.orbitTime * 0.72) * 11;
          state.targetRx += (desiredPitch - state.targetRx) * (1 - Math.exp(-2.2 * dt));
        } else if (!state.isDragging) {
          if (Math.abs(state.velY) > 0.01 || Math.abs(state.velX) > 0.01) {
            state.targetRy += state.velY;
            state.targetRx += state.velX;
            const friction = Math.pow(0.925, dt * 60);
            state.velY *= friction;
            state.velX *= friction;
          }
        }

        const goalRx = state.targetRx + state.hoverRx;
        const goalRy = state.targetRy + state.hoverRy;
        const ease = 1 - Math.exp(-11 * dt);

        state.rx += (goalRx - state.rx) * ease;
        state.ry += (goalRy - state.ry) * ease;
      }

      const zoomEase = 1 - Math.exp(-10 * dt);
      state.zoom += (state.targetZoom - state.zoom) * zoomEase;

      if (!reducedMotionQuery.matches && !state.isDragging) {
        floatTime += dt;
      }
      const floatY = Math.sin(floatTime * 1.15) * 0.055;

      cardGroup.position.set(0, floatY, introZ);
      cardGroup.scale.setScalar(introScale);
      cardGroup.rotation.order = 'XYZ';
      cardGroup.rotation.x = THREE.MathUtils.degToRad(state.rx);
      cardGroup.rotation.y = THREE.MathUtils.degToRad(state.ry);

      // Sync mirrored reflection tightly beneath WATER_Y (hardware-clipped at y <= WATER_Y)
      reflectionGroup.position.set(0, 2 * WATER_Y - floatY, introZ);
      reflectionGroup.scale.set(introScale, -introScale, introScale);
      reflectionGroup.rotation.order = 'XYZ';
      reflectionGroup.rotation.x = -cardGroup.rotation.x;
      reflectionGroup.rotation.y = cardGroup.rotation.y;

      rimBlue.intensity = 0.88 + state.spinEnergy * 1.6;
      rimGold.intensity = 0.82 + state.spinEnergy * 1.7;

      // Animate crisp scanner corner brackets (QR) and ink underlines (contacts)
      const hoverEase = 1 - Math.exp(-16 * dt);
      for (const item of hotspotIndicators) {
        const active = hoveredHotspot && hoveredHotspot.id === item.hs.id && !state.isDragging;
        const target = active ? 1 : 0;
        item.progress += (target - item.progress) * hoverEase;

        if (item.progress > 0.01) {
          item.mesh.visible = true;
          if (item.hs.kind === 'qr') {
            // Corners snap inward smoothly like a camera viewfinder locking onto a QR code
            const s = 1.12 - item.progress * 0.12;
            item.mesh.scale.set(s, s, 1);
            item.mat.opacity = item.progress * 0.9;
          } else {
            // Thin blue ink underline sweeps smoothly from left to right
            item.mesh.scale.set(Math.max(0.01, item.progress), 1, 1);
            item.mesh.position.x = item.xStart - (item.fullW * item.progress) * 0.5;
            item.mat.opacity = item.progress * 0.85;
          }
        } else {
          item.mesh.visible = false;
        }
      }

      updateCameraFraming();
      cardGroup.updateMatrixWorld(true);

      // Real Hydrodynamic Card-Water Coupling (Entry Splash + Moving Bow/Stern Kelvin Wake + Calm at Rest)
      const safeDt = Math.max(dt, 0.008);
      if (!reducedMotionQuery.matches) {
        for (const probe of waterProbes) {
          worldProbe.copy(probe.local).applyMatrix4(cardMesh.matrixWorld);
          const wx = worldProbe.x;
          const wy = worldProbe.y;
          const wz = worldProbe.z;
          const isInWater = wy <= WATER_Y + 0.03;

          if (probe.prev) {
            const vx = (wx - probe.prev.x) / safeDt;
            const vy = (wy - probe.prev.y) / safeDt;
            const vz = (wz - probe.prev.z) / safeDt;
            const hSpeed = Math.hypot(vx, vz);

            if (!probe.inWater && isInWater) {
              // Surface entry: downward displacement proportional to impact velocity
              const entryForce = clamp(Math.abs(vy) * 0.09 + hSpeed * 0.04, 0.05, 0.34);
              disturbWater(wx, wz, 0.2, -entryForce);
            } else if (probe.inWater && isInWater) {
              // Dragging/slicing through water: bow wave crest ahead + stern trough behind -> true Kelvin wake!
              // If stationary (hSpeed < 0.12), water stays calm!
              if (hSpeed > 0.12) {
                const dx = vx / hSpeed;
                const dz = vz / hSpeed;
                const wakeForce = clamp(hSpeed * 0.038, 0.02, 0.22);
                disturbWater(wx + dx * 0.14, wz + dz * 0.14, 0.16,  wakeForce);
                disturbWater(wx - dx * 0.14, wz - dz * 0.14, 0.17, -wakeForce * 0.85);
              } else if (Math.abs(vy) > 0.18) {
                disturbWater(wx, wz, 0.16, clamp(-vy * 0.04, -0.14, 0.14));
              }
            } else if (probe.inWater && !isInWater) {
              // Surface exit: subtle meniscus pull-up
              const exitForce = clamp(Math.abs(vy) * 0.05, 0.03, 0.16);
              disturbWater(wx, wz, 0.15, exitForce);
            }
          }

          if (!probe.prev) probe.prev = new THREE.Vector3();
          probe.prev.set(wx, wy, wz);
          probe.inWater = isInWater;
        }

        stepWaterPhysics(dt);
      }

      const angSpeed = dt > 0 ? Math.hypot(state.rx - state.prevRx, state.ry - state.prevRy) / dt : 0;
      const corners2D = localCorners3D.map((v) => {
        projVec.copy(v).applyMatrix4(cardMesh.matrixWorld).project(camera);
        return {
          x: (projVec.x * 0.5 + 0.5) * canvasW,
          y: (-projVec.y * 0.5 + 0.5) * canvasH,
        };
      });

      emitNeonTrail(corners2D, angSpeed, dt);

      renderBackground(dt, !reducedMotionQuery.matches);
      renderNeonTrails();
      renderer.render(scene, camera);
      if (embedded && frontReady && !readySent) {
        readySent = true;
        toHost('ready');
      }
    }

    requestAnimationFrame(tick);
  }

  if (embedded) {
    document.documentElement.classList.add('is-embed');
    window.addEventListener('message', (e) => {
      if (e.origin !== location.origin || e.source !== window.parent) return;
      if (e.data && e.data.type === 'ttx-vizitka' && e.data.ev === 'start') {
        state.introHold = false;
        stage.focus({ preventScroll: true });
      }
    });
  }

  renderBackground(0, false);
  requestAnimationFrame(tick);
})();
