/* =========================================================================
   MOMO MIA — a cosy 3D Indian street-food stall game
   Three.js (r149, vendored in /lib). No build step: open index.html.
   ========================================================================= */
(function () {
  'use strict';

  // ---------------------------------------------------------------- utils
  const $ = (s) => document.querySelector(s);
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeOutBack = (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const TAU = Math.PI * 2;

  // ---------------------------------------------------------------- game data
  const MOMOS = {
    veg:     { name: 'Veg',     price: 30, color: 0xe9f2cc, css: '#e9f2cc', tag: '#4f9a35', shape: 'round' },
    paneer:  { name: 'Paneer',  price: 50, color: 0xfff0c2, css: '#fff0c2', tag: '#e39a1f', shape: 'crescent' },
    chicken: { name: 'Chicken', price: 40, color: 0xf2cfae, css: '#f2cfae', tag: '#cf3f25', shape: 'round' },
  };
  const MOMO_KEYS = Object.keys(MOMOS);
  const SAUCES = {
    red:  { name: 'Spicy Red Chutney', short: 'Spicy Red', color: 0xd9361f, css: '#d9361f' },
    mayo: { name: 'Creamy Mayo',       short: 'Mayo',      color: 0xfbf2d6, css: '#fbf1d2' },
    mint: { name: 'Mint Chutney',      short: 'Mint',      color: 0x5aaa3c, css: '#5aaa3c' },
  };
  const SAUCE_KEYS = Object.keys(SAUCES);
  const NAMES = ['Priya', 'Arjun', 'Meera', 'Kabir', 'Ananya', 'Rohan', 'Zoya', 'Dev', 'Ishaan', 'Tara',
    'Neha', 'Vikram', 'Sana', 'Aditya', 'Riya', 'Kunal', 'Pooja', 'Aarav', 'Diya', 'Sameer', 'Nisha', 'Tenzin', 'Pema', 'Karan'];

  const COUNTER_Y = 1.08;
  const LAYOUT = {
    // NOTE: the player looks toward +z, so screen-left is +x.
    steamers: { veg: V(2.1, COUNTER_Y, -0.3), paneer: V(1.42, COUNTER_Y, -0.3), chicken: V(0.74, COUNTER_Y, -0.3) },
    plates: V(-0.02, COUNTER_Y, -0.4),
    prep: V(-0.78, COUNTER_Y, -0.15),
    sauces: { red: V(-1.48, COUNTER_Y, -0.35), mayo: V(-1.95, COUNTER_Y, -0.35), mint: V(-2.42, COUNTER_Y, -0.35) },
  };
  const SLOT_X = [1.85, 0, -1.85]; // screen left → right
  const SLOT_Z = 1.45;
  const STREET_Z = 3.3;
  const DAY_LENGTH = 120;
  const MOMO_LOCAL = [V(0.13, 0, -0.07), V(0.13, 0, 0.09), V(0.0, 0, -0.12), V(0.0, 0, 0.12), V(0.05, 0.075, 0.01)];
  const SAUCE_LOCAL = [V(-0.15, 0.012, -0.07), V(-0.15, 0.012, 0.09)];

  // ---------------------------------------------------------------- renderer
  const canvas = $('#c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 140);

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const hfov = 84 * Math.PI / 180;
    const v = 2 * Math.atan(Math.tan(hfov / 2) / camera.aspect) * 180 / Math.PI;
    camera.fov = clamp(v, 50, 80);
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  // ---------------------------------------------------------------- toon materials
  function makeGradient(steps) {
    const data = new Uint8Array(steps.length * 4);
    steps.forEach((v, i) => data.set([v, v, v, 255], i * 4));
    const t = new THREE.DataTexture(data, steps.length, 1, THREE.RGBAFormat);
    t.minFilter = t.magFilter = THREE.NearestFilter;
    t.needsUpdate = true;
    return t;
  }
  const GRAD = makeGradient([95, 150, 205, 245, 255]);
  const toon = (color, o) => new THREE.MeshToonMaterial(Object.assign({ color, gradientMap: GRAD }, o || {}));
  const basic = (color, o) => new THREE.MeshBasicMaterial(Object.assign({ color }, o || {}));

  const outlineCache = {};
  function outlineMat(th, color) {
    const k = th + '_' + color;
    if (!outlineCache[k]) {
      outlineCache[k] = new THREE.ShaderMaterial({
        uniforms: { th: { value: th }, col: { value: new THREE.Color(color) } },
        vertexShader: 'uniform float th; void main(){ vec3 p = position + normalize(normal) * th; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
        fragmentShader: 'uniform vec3 col; void main(){ gl_FragColor = vec4(col, 1.0); }',
        side: THREE.BackSide,
      });
    }
    return outlineCache[k];
  }
  function addOutline(m, th, color) {
    const o = new THREE.Mesh(m.geometry, outlineMat(th || 0.01, color || 0x3a2216));
    o.raycast = () => {};
    o.castShadow = false;
    o.userData.isOutline = true;
    m.add(o);
    return m;
  }
  // mesh helper
  function M(geo, mat, p) {
    p = p || {};
    const m = new THREE.Mesh(geo, mat);
    if (p.pos) m.position.set(p.pos[0], p.pos[1], p.pos[2]);
    if (p.rot) m.rotation.set(p.rot[0], p.rot[1], p.rot[2]);
    if (p.scale !== undefined) { if (Array.isArray(p.scale)) m.scale.set(p.scale[0], p.scale[1], p.scale[2]); else m.scale.setScalar(p.scale); }
    m.castShadow = p.cast !== false;
    m.receiveShadow = !!p.recv;
    if (p.ol) addOutline(m, p.ol, p.olc);
    if (p.parent) p.parent.add(m);
    return m;
  }
  function rbox(w, h, d, r) {
    r = Math.min(r === undefined ? 0.04 : r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
    const s = new THREE.Shape();
    const W = w / 2 - r, H = h / 2 - r;
    s.moveTo(-W, -H); s.lineTo(W, -H); s.lineTo(W, H); s.lineTo(-W, H); s.lineTo(-W, -H);
    const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 3, curveSegments: 4 });
    g.translate(0, 0, -(d - 2 * r) / 2);
    return g;
  }

  // ---------------------------------------------------------------- canvas textures
  const FONT = "'Fredoka', 'Baloo 2', system-ui, sans-serif";
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    draw(x, w, h);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return t;
  }
  function rr(x, X, Y, W, H, R) {
    x.beginPath();
    x.moveTo(X + R, Y);
    x.arcTo(X + W, Y, X + W, Y + H, R);
    x.arcTo(X + W, Y + H, X, Y + H, R);
    x.arcTo(X, Y + H, X, Y, R);
    x.arcTo(X, Y, X + W, Y, R);
    x.closePath();
  }
  function drawText(x, text, cx, cy, size, fill, stroke, sw, weight) {
    x.font = (weight || 700) + ' ' + size + 'px ' + FONT;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.lineJoin = 'round';
    if (stroke) { x.strokeStyle = stroke; x.lineWidth = sw || size * 0.16; x.strokeText(text, cx, cy); }
    x.fillStyle = fill;
    x.fillText(text, cx, cy);
  }
  function drawMomoDoodle(x, cx, cy, s, fill) {
    x.save();
    x.translate(cx, cy);
    x.scale(s, s);
    x.fillStyle = fill || '#fff4e0';
    x.strokeStyle = '#5a3424';
    x.lineWidth = 5;
    x.beginPath();
    x.moveTo(-34, 22);
    x.bezierCurveTo(-38, -6, -12, -26, 0, -32);
    x.bezierCurveTo(12, -26, 38, -6, 34, 22);
    x.quadraticCurveTo(0, 30, -34, 22);
    x.closePath();
    x.fill(); x.stroke();
    x.lineWidth = 3;
    [[-10, -12], [0, -10], [10, -12]].forEach(([px, py]) => { x.beginPath(); x.moveTo(0, -32); x.lineTo(px, py); x.stroke(); });
    x.fillStyle = '#5a3424';
    x.beginPath(); x.arc(-11, 6, 4, 0, TAU); x.arc(11, 6, 4, 0, TAU); x.fill();
    x.beginPath(); x.lineWidth = 3; x.arc(0, 10, 6, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke();
    x.fillStyle = 'rgba(255,120,120,.6)';
    x.beginPath(); x.arc(-20, 13, 5, 0, TAU); x.arc(20, 13, 5, 0, TAU); x.fill();
    x.restore();
  }
  function plankSign(text, bg, fg, w, h, size) {
    return canvasTex(w || 256, h || 112, (x, W, H) => {
      rr(x, 4, 4, W - 8, H - 8, 18);
      x.fillStyle = bg; x.fill();
      x.lineWidth = 7; x.strokeStyle = '#5a3424'; x.stroke();
      drawText(x, text, W / 2, H / 2 + 3, size || 60, fg, null);
    });
  }

  // ---------------------------------------------------------------- shared geometry
  const GEO = {};
  function buildGeometry() {
    // --- round pleated momo (lathe + pleats + twist)
    const pts = [new THREE.Vector2(0, 0)];
    const N = 22;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const k = (t - 0.3) / (t < 0.3 ? 0.42 : 0.7);
      let r = 0.135 * Math.sqrt(Math.max(0, 1 - k * k));
      r = Math.max(r, 0.01);
      pts.push(new THREE.Vector2(r, 0.2 * t));
    }
    pts.push(new THREE.Vector2(0, 0.205));
    const round = new THREE.LatheGeometry(pts, 40);
    const p = round.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const t = y / 0.2;
      const s = smooth(0.32, 0.95, t);
      let a = Math.atan2(z, x);
      const rad = Math.hypot(x, z) * (1 + 0.12 * s * Math.sin(a * 9));
      a += s * 0.55;
      p.setXYZ(i, Math.cos(a) * rad, y, Math.sin(a) * rad);
    }
    round.computeVertexNormals();
    GEO.roundMomo = round;

    // --- crescent (half-moon) momo for paneer
    const cres = new THREE.SphereGeometry(0.13, 36, 18);
    const cp = cres.attributes.position;
    for (let i = 0; i < cp.count; i++) {
      let x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i);
      x *= 1.5; z *= 0.78;
      y = y < 0 ? y * 0.32 : y * 0.95;
      z += 2.2 * x * x - 0.04;
      const ridge = smooth(0.07, 0.12, y);
      y += 0.014 * ridge * Math.sin(x * 75);
      cp.setXYZ(i, x, y + 0.042, z);
    }
    cres.computeVertexNormals();
    GEO.crescentMomo = cres;

    // --- paper plate (lathe w/ fluted rim)
    const pp = [V(0, 0, 0), V(0.2, 0, 0), V(0.225, 0.006, 0), V(0.265, 0.03, 0), V(0.3, 0.042, 0), V(0.305, 0.04, 0), V(0.3, 0.036, 0), V(0.262, 0.024, 0), V(0.22, 0.003, 0), V(0, 0.003, 0)]
      .map((v) => new THREE.Vector2(v.x, v.y));
    const plate = new THREE.LatheGeometry(pp, 64);
    const ppos = plate.attributes.position;
    for (let i = 0; i < ppos.count; i++) {
      const x = ppos.getX(i), y = ppos.getY(i), z = ppos.getZ(i);
      const r = Math.hypot(x, z);
      if (r > 0.215) {
        const a = Math.atan2(z, x);
        const f = Math.sin(a * 42) * smooth(0.215, 0.3, r);
        const nr = r * (1 + 0.012 * f);
        ppos.setXYZ(i, Math.cos(a) * nr, y + 0.004 * f, Math.sin(a) * nr);
      }
    }
    plate.computeVertexNormals();
    GEO.plate = plate;

    // --- steel bowl
    const bp = [[0, 0], [0.12, 0], [0.16, 0.03], [0.19, 0.08], [0.2, 0.11], [0.19, 0.11], [0.18, 0.08], [0.15, 0.035], [0.11, 0.012], [0, 0.012]]
      .map((a) => new THREE.Vector2(a[0], a[1]));
    GEO.bowl = new THREE.LatheGeometry(bp, 36);

    GEO.leg = new THREE.CapsuleGeometry(0.09, 0.24, 4, 10);
    GEO.torso = new THREE.CapsuleGeometry(0.27, 0.3, 6, 16);
    GEO.arm = new THREE.CapsuleGeometry(0.075, 0.24, 4, 10);
    GEO.hand = new THREE.SphereGeometry(0.075, 12, 10);
    GEO.head = new THREE.SphereGeometry(0.33, 32, 24);
    GEO.hairCap = new THREE.SphereGeometry(0.35, 32, 16, 0, TAU, 0, Math.PI * 0.52);
    GEO.eye = new THREE.SphereGeometry(0.048, 14, 10);
    GEO.eyeHi = new THREE.SphereGeometry(0.016, 8, 6);
    GEO.blush = new THREE.CircleGeometry(0.052, 18);
    GEO.mouth = new THREE.TorusGeometry(0.048, 0.013, 6, 16, Math.PI);
    GEO.mouthO = new THREE.SphereGeometry(0.04, 12, 8);
    GEO.sphere = new THREE.SphereGeometry(1, 20, 14);
    GEO.speck = new THREE.SphereGeometry(0.012, 6, 4);
    GEO.dollop = new THREE.SphereGeometry(0.06, 20, 12);
    GEO.dollopTip = new THREE.ConeGeometry(0.03, 0.05, 12);
  }

  // ---------------------------------------------------------------- materials (shared)
  const MAT = {};
  function buildMaterials() {
    MAT.metal = toon(0xb3c3c9);
    MAT.metalDark = toon(0x7f9298);
    MAT.stove = toon(0x2e2a2a);
    MAT.paper = toon(0xfbf6ea, { side: THREE.DoubleSide });
    MAT.bowl = toon(0xc9d6da, { side: THREE.DoubleSide });
    MAT.woodDark = toon(0x6b4026);
    MAT.wood = toon(0xc98a52);
    MAT.eye = toon(0x2a1a14);
    MAT.white = basic(0xffffff);
    MAT.mouth = toon(0x5a2318);
    MAT.mouthO = toon(0x8a2c22);
    MAT.blush = basic(0xff8a8a, { transparent: true, opacity: 0.55, depthWrite: false });
    MAT.green = toon(0x4f9a35);
    MAT.orangeSpeck = toon(0xd9692b);
    MAT.hit = new THREE.MeshBasicMaterial({ visible: false });
    MOMO_KEYS.forEach((k) => (MAT['momo_' + k] = toon(MOMOS[k].color)));
    SAUCE_KEYS.forEach((k) => (MAT['sauce_' + k] = toon(SAUCES[k].color)));
  }

  function makeMomo(type) {
    const def = MOMOS[type];
    const geo = def.shape === 'crescent' ? GEO.crescentMomo : GEO.roundMomo;
    const g = new THREE.Group();
    const m = M(geo, MAT['momo_' + type], { ol: 0.007, parent: g });
    if (type === 'veg') {
      for (let i = 0; i < 4; i++) {
        const a = i * 1.7 + 0.4;
        M(GEO.speck, MAT.green, { pos: [Math.cos(a) * 0.112, 0.06 + (i % 2) * 0.03, Math.sin(a) * 0.112], cast: false, parent: g });
      }
    } else if (type === 'chicken') {
      m.scale.set(1.06, 0.98, 1.06);
      for (let i = 0; i < 3; i++) {
        const a = i * 2.1 + 1;
        M(GEO.speck, MAT.orangeSpeck, { pos: [Math.cos(a) * 0.118, 0.07, Math.sin(a) * 0.118], cast: false, parent: g });
      }
    }
    g.scale.setScalar(0.78);
    return g;
  }

  // ---------------------------------------------------------------- lights
  function buildLights() {
    scene.add(new THREE.HemisphereLight(0x8fd0cc, 0x6b3f22, 0.42));
    scene.add(new THREE.AmbientLight(0x3c5a5e, 0.18));
    const key = new THREE.DirectionalLight(0xffe0b0, 0.55);
    key.position.set(-4, 9, 6);
    key.target.position.set(0, 1, -0.5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    const sc = key.shadow.camera;
    sc.left = -9; sc.right = 9; sc.top = 9; sc.bottom = -6; sc.near = 1; sc.far = 30;
    key.shadow.bias = -0.0008;
    key.shadow.normalBias = 0.02;
    scene.add(key, key.target);
    const rim = new THREE.DirectionalLight(0x6fc6c8, 0.25);
    rim.position.set(5, 4, 8);
    scene.add(rim);
  }

  // ---------------------------------------------------------------- glow & steam sprites
  let glowTex, steamTex;
  function makeGlow(color, size, parent, pos, opacity) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: opacity || 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    s.scale.setScalar(size);
    if (pos) s.position.copy(pos);
    s.raycast = () => {};
    (parent || scene).add(s);
    return s;
  }
  const steam = [];
  function steamPool() {
    for (let i = 0; i < 110; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, transparent: true, opacity: 0, depthWrite: false, color: 0xffffff }));
      s.visible = false;
      s.raycast = () => {};
      s.userData = { alive: false };
      scene.add(s);
      steam.push(s);
    }
  }
  function emitSteam(pos, n, big) {
    for (let i = 0; i < n; i++) {
      const s = steam.find((p) => !p.userData.alive);
      if (!s) return;
      const d = s.userData;
      d.alive = true; d.life = 0; d.max = big ? rand(1.1, 1.7) : rand(1.4, 2.4);
      d.vx = rand(-0.08, 0.08); d.vz = rand(-0.05, 0.05); d.vy = big ? rand(0.6, 1.0) : rand(0.25, 0.45);
      d.s0 = big ? rand(0.15, 0.25) : rand(0.1, 0.18); d.s1 = big ? rand(0.55, 0.8) : rand(0.4, 0.65);
      d.op = big ? 0.45 : rand(0.22, 0.38);
      s.position.set(pos.x + rand(-0.1, 0.1), pos.y, pos.z + rand(-0.1, 0.1));
      s.visible = true;
    }
  }
  function updateSteam(dt) {
    for (const s of steam) {
      const d = s.userData;
      if (!d.alive) continue;
      d.life += dt;
      const k = d.life / d.max;
      if (k >= 1) { d.alive = false; s.visible = false; continue; }
      s.position.x += (d.vx + Math.sin(d.life * 3 + s.id) * 0.05) * dt;
      s.position.y += d.vy * dt;
      s.position.z += d.vz * dt;
      s.scale.setScalar(lerp(d.s0, d.s1, easeOut(k)));
      s.material.opacity = Math.sin(k * Math.PI) * d.op;
    }
  }

  // ---------------------------------------------------------------- world
  const interactives = [];
  const PROPS = { steamers: {}, sauces: {}, plates: null, prepRing: null };
  let mascot;

  function buildWorld() {
    // sky gradient
    scene.background = canvasTex(8, 512, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#0d2129');
      g.addColorStop(0.45, '#1f4a50');
      g.addColorStop(0.75, '#3b6b66');
      g.addColorStop(1, '#2d4f4c');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    });
    scene.fog = new THREE.Fog(0x22474b, 15, 38);

    glowTex = canvasTex(128, 128, (x) => {
      const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.25, 'rgba(255,255,255,.55)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    });
    steamTex = canvasTex(64, 64, (x) => {
      const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,.95)');
      g.addColorStop(0.5, 'rgba(255,255,255,.4)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    });
    steamPool();

    // ---- ground (brick pavement)
    const brick = canvasTex(256, 256, (x) => {
      x.fillStyle = '#3a2a22'; x.fillRect(0, 0, 256, 256);
      const cols = ['#6b4c3b', '#5f4334', '#73533f', '#664838', '#584031'];
      for (let r = 0; r < 8; r++) for (let c = -1; c < 5; c++) {
        const off = (r % 2) * 32;
        x.fillStyle = pick(cols);
        rr(x, c * 64 + off + 3, r * 32 + 3, 58, 26, 5); x.fill();
      }
    });
    brick.wrapS = brick.wrapT = THREE.RepeatWrapping;
    brick.repeat.set(26, 26);
    M(new THREE.PlaneGeometry(90, 90), toon(0xffffff, { map: brick }), { rot: [-Math.PI / 2, 0, 0], cast: false, recv: true, parent: scene });

    buildStall();
    buildCounterProps();
    buildStreet();
  }

  function buildStall() {
    const stall = new THREE.Group();
    scene.add(stall);
    const orange = toon(0xee8a32), orangeD = toon(0xc8642a), post = MAT.woodDark;

    // floor platform
    M(rbox(7.0, 0.14, 4.6, 0.04), toon(0x8a5a38), { pos: [0, 0.07, -1.55], recv: true, parent: stall });

    // counter body
    M(rbox(6.4, 1.0, 1.35, 0.05), orange, { pos: [0, 0.5, -0.08], recv: true, parent: stall });
    M(rbox(6.75, 0.1, 1.6, 0.04), toon(0xe9ad66), { pos: [0, 1.03, -0.08], recv: true, ol: 0.012, parent: stall });
    // counter top wood planks
    const woodTop = canvasTex(1024, 256, (x, w, h) => {
      x.fillStyle = '#e6a865'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++) {
        x.fillStyle = i % 2 ? '#e09f5c' : '#eaae6c';
        x.fillRect(0, i * 64, w, 62);
        x.fillStyle = 'rgba(120,70,30,.35)'; x.fillRect(0, i * 64 + 62, w, 2);
        x.strokeStyle = 'rgba(150,90,40,.18)'; x.lineWidth = 2;
        for (let k = 0; k < 5; k++) {
          x.beginPath();
          const y0 = i * 64 + rand(8, 54);
          x.moveTo(0, y0);
          for (let px = 0; px <= w; px += 64) x.lineTo(px, y0 + Math.sin(px * 0.01 + k) * 4);
          x.stroke();
        }
      }
    });
    M(new THREE.PlaneGeometry(6.7, 1.55), toon(0xffffff, { map: woodTop }), { rot: [-Math.PI / 2, 0, 0], pos: [0, COUNTER_Y + 0.001, -0.08], cast: false, recv: true, parent: stall });

    // counter front sign (faces street)
    const frontTex = canvasTex(1536, 224, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#fff0d4'); g.addColorStop(1, '#ffe2b0');
      rr(x, 10, 10, w - 20, h - 20, 26); x.fillStyle = g; x.fill();
      x.lineWidth = 10; x.strokeStyle = '#5a3424'; x.stroke();
      drawText(x, "Momo Mia", w / 2, h / 2 + 6, 140, '#e2621f', '#5a3424', 16);
      drawMomoDoodle(x, 220, h / 2 + 6, 1.7);
      drawMomoDoodle(x, w - 220, h / 2 + 6, 1.7, '#fff0c2');
    });
    M(new THREE.PlaneGeometry(5.0, 0.73), basic(0xffffff, { map: frontTex }), { pos: [0, 0.55, 0.6], cast: false, parent: stall });
    // little scalloped trim under counter top
    for (let i = 0; i < 22; i++) {
      M(new THREE.SphereGeometry(0.15, 12, 8, 0, TAU, Math.PI / 2, Math.PI / 2), toon(i % 2 ? 0xf6d08a : 0xe2621f), { pos: [-3.15 + i * 0.3, 0.98, 0.66], scale: [1, 0.55, 0.3], cast: false, parent: stall });
    }

    // side half walls
    [-1, 1].forEach((s) => {
      M(rbox(0.12, 1.05, 3.9, 0.03), orangeD, { pos: [s * 3.35, 0.55, -1.75], recv: true, parent: stall });
    });

    // posts
    [[-3.35, 0.62], [3.35, 0.62], [-3.35, -3.65], [3.35, -3.65]].forEach(([x, z]) => {
      M(new THREE.CylinderGeometry(0.075, 0.085, 3.6, 10), post, { pos: [x, 1.8, z], ol: 0.012, parent: stall });
    });

    // back wall with planks + shelves
    const plankTex = canvasTex(512, 256, (x, w, h) => {
      for (let i = 0; i < 8; i++) {
        x.fillStyle = ['#b9713e', '#c27a45', '#ad683a'][i % 3];
        x.fillRect(i * 64, 0, 64, h);
        x.fillStyle = 'rgba(60,30,15,.4)'; x.fillRect(i * 64 + 62, 0, 2, h);
      }
    });
    plankTex.wrapS = THREE.RepeatWrapping; plankTex.repeat.set(2, 1);
    M(new THREE.BoxGeometry(6.8, 3.6, 0.1), toon(0xffffff, { map: plankTex }), { pos: [0, 1.85, -3.72], recv: true, parent: stall });
    [1.55, 2.35].forEach((y, row) => {
      M(rbox(6.2, 0.06, 0.4, 0.02), MAT.woodDark, { pos: [0, y, -3.5], recv: true, parent: stall });
      for (let i = 0; i < 9; i++) {
        const x = -2.8 + i * 0.7 + rand(-0.1, 0.1);
        if (row === 0 && i % 3 === 1) {
          // stacked packaging boxes
          for (let k = 0; k < 3; k++) M(rbox(0.36, 0.12, 0.3, 0.02), toon(0xfdf6e8), { pos: [x, y + 0.09 + k * 0.125, -3.5], ol: 0.008, parent: stall });
        } else {
          const jarC = pick([0xd9361f, 0x5aaa3c, 0xe8b13a, 0xc96a2a]);
          M(new THREE.CylinderGeometry(0.1, 0.1, 0.26, 14), toon(0xdfeef0, { transparent: true, opacity: 0.6 }), { pos: [x, y + 0.16, -3.5], parent: stall });
          M(new THREE.CylinderGeometry(0.085, 0.085, 0.18, 14), toon(jarC), { pos: [x, y + 0.13, -3.5], parent: stall });
          M(new THREE.CylinderGeometry(0.105, 0.105, 0.04, 14), toon(0x8a5a38), { pos: [x, y + 0.31, -3.5], parent: stall });
        }
      }
    });
    // big steel water drum in the back corner
    M(new THREE.CylinderGeometry(0.4, 0.4, 0.9, 24), MAT.metal, { pos: [-2.6, 0.6, -3.1], ol: 0.012, parent: stall });

    // corrugated roof
    const roofGeo = new THREE.PlaneGeometry(7.8, 5.2, 160, 1);
    const rp = roofGeo.attributes.position;
    for (let i = 0; i < rp.count; i++) rp.setZ(i, Math.sin(rp.getX(i) * 13) * 0.045);
    roofGeo.computeVertexNormals();
    const roof = M(roofGeo, toon(0x9b5a33, { side: THREE.DoubleSide }), { parent: stall });
    roof.rotation.set(-Math.PI / 2 + 0.13, 0, 0);
    roof.position.set(0, 3.62, -1.45);
    // roof front beam
    M(rbox(7.8, 0.16, 0.16, 0.03), MAT.woodDark, { pos: [0, 3.27, 1.12], ol: 0.012, parent: stall });

    // signboard on the roof
    const signTex = canvasTex(1536, 320, (x, w, h) => {
      rr(x, 12, 12, w - 24, h - 24, 40);
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#ffb24d'); g.addColorStop(1, '#ef7a22');
      x.fillStyle = g; x.fill();
      x.lineWidth = 14; x.strokeStyle = '#5a3424'; x.stroke();
      rr(x, 40, 40, w - 80, h - 80, 26); x.lineWidth = 5; x.strokeStyle = 'rgba(255,240,210,.8)'; x.setLineDash([18, 14]); x.stroke(); x.setLineDash([]);
      drawText(x, 'MOMO MIA', w / 2, h / 2 + 10, 190, '#fff4e0', '#5a3424', 22);
      drawMomoDoodle(x, 150, h / 2 + 8, 2.0);
      drawMomoDoodle(x, w - 150, h / 2 + 8, 2.0);
    });
    const signBack = toon(0xc8642a);
    const sign = M(new THREE.BoxGeometry(4.8, 1.0, 0.1), [signBack, signBack, signBack, signBack, basic(0xffffff, { map: signTex }), signBack], { pos: [0, 3.9, 1.05], ol: 0.015, parent: stall });
    sign.rotation.x = -0.05;
    [-1.9, 1.9].forEach((x) => M(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 8), MAT.woodDark, { pos: [x, 3.45, 1.0], parent: stall }));

    // mascot momo on top of the sign
    mascot = new THREE.Group();
    const mm = makeMomo('veg');
    mm.scale.setScalar(4.2);
    mascot.add(mm);
    const face = new THREE.Group();
    face.position.set(0, 0.28, 0.5);
    mascot.add(face);
    [-1, 1].forEach((s) => {
      const e = M(GEO.eye, MAT.eye, { pos: [s * 0.15, 0.02, 0], scale: [1.4, 1.7, 0.8], parent: face });
      M(GEO.eyeHi, MAT.white, { pos: [0.015, 0.02, 0.04], parent: e, cast: false });
      M(GEO.blush, MAT.blush, { pos: [s * 0.28, -0.08, 0.0], scale: 1.4, cast: false, parent: face });
    });
    M(GEO.mouth, MAT.mouth, { pos: [0, -0.09, 0.02], rot: [0, 0, Math.PI], scale: 1.6, parent: face });
    mascot.position.set(0, 4.38, 1.0);
    stall.add(mascot);

    // hanging menu boards (front, readable from both sides)
    [['VEG ₹30', '#4f9a35'], ['PANEER ₹50', '#e39a1f'], ['CHICKEN ₹40', '#cf3f25']].forEach(([t, c], i) => {
      const tex = plankSign(t, '#fff4e0', c, 384, 128, 64);
      const g = new THREE.Group();
      g.position.set(-2.2 + i * 2.2, 2.95, 1.0);
      stall.add(g);
      const mat = basic(0xffffff, { map: tex, side: THREE.DoubleSide });
      M(new THREE.PlaneGeometry(1.1, 0.37), mat, { parent: g, cast: false });
      const back = M(new THREE.PlaneGeometry(1.1, 0.37), mat, { parent: g, cast: false, rot: [0, Math.PI, 0] });
      back.position.z = -0.005;
      [-0.4, 0.4].forEach((x) => M(new THREE.CylinderGeometry(0.008, 0.008, 0.32, 4), MAT.woodDark, { pos: [x, 0.33, 0], parent: g, cast: false }));
      g.userData.swing = rand(0, TAU);
      swingers.push(g);
    });

    // curtain on the right (like the illustrated stall)
    const curtainGeo = new THREE.CylinderGeometry(0.2, 0.24, 2.25, 24, 12, true);
    const cpz = curtainGeo.attributes.position;
    for (let i = 0; i < cpz.count; i++) {
      const x = cpz.getX(i), y = cpz.getY(i), z = cpz.getZ(i);
      const a = Math.atan2(z, x);
      const tie = 1 - 0.55 * Math.exp(-Math.pow((y + 0.25) * 3, 2));
      const f = (1 + 0.15 * Math.sin(a * 8)) * tie;
      cpz.setXYZ(i, x * f, y, z * f * 0.6);
    }
    curtainGeo.computeVertexNormals();
    M(curtainGeo, toon(0xd9482a, { side: THREE.DoubleSide }), { pos: [3.15, 2.2, 0.55], ol: 0.01, parent: stall });
    M(new THREE.TorusGeometry(0.12, 0.03, 6, 14), toon(0xf2c14e), { pos: [3.15, 1.95, 0.55], rot: [Math.PI / 2, 0, 0], parent: stall });

    // hanging bulbs inside the stall (warm, like the night photo)
    [-2.1, 0, 2.1].forEach((x) => {
      M(new THREE.CylinderGeometry(0.008, 0.008, 0.55, 4), basic(0x222222), { pos: [x, 3.2, 0.4], cast: false, parent: stall });
      M(new THREE.CylinderGeometry(0.035, 0.035, 0.06, 8), MAT.metalDark, { pos: [x, 2.92, 0.4], cast: false, parent: stall });
      M(new THREE.SphereGeometry(0.07, 14, 10), basic(0xfff0b0), { pos: [x, 2.84, 0.4], cast: false, parent: stall });
      makeGlow(0xffb347, 0.9, stall, V(x, 2.84, 0.4), 0.85);
      const pl = new THREE.PointLight(0xffb560, 0.42, 6.5, 1.8);
      pl.position.set(x, 2.7, 0.3);
      stall.add(pl);
    });
  }

  // ------------------------- interactive counter props
  function signPlane(text, color, parent, y, z, w) {
    const tex = plankSign(text, '#fff4e0', color, 256, 104, text.length > 6 ? 46 : 56);
    const s = M(new THREE.PlaneGeometry(w || 0.42, (w || 0.42) * 0.41), basic(0xffffff, { map: tex }), { cast: false, parent });
    s.position.set(0, y, z);
    s.rotation.set(-0.35, Math.PI, 0);
    return s;
  }
  function setInteract(obj, kind, key, hitGeo, hitPos) {
    obj.userData.interact = { kind, key };
    obj.userData.baseScale = obj.scale.x;
    obj.userData.hover = 0;
    if (hitGeo) {
      const h = new THREE.Mesh(hitGeo, MAT.hit);
      if (hitPos) h.position.copy(hitPos);
      obj.add(h);
    }
    interactives.push(obj);
  }

  function buildCounterProps() {
    // steamers
    MOMO_KEYS.forEach((type) => {
      const g = new THREE.Group();
      g.position.copy(LAYOUT.steamers[type]);
      scene.add(g);
      M(new THREE.CylinderGeometry(0.26, 0.28, 0.06, 24), MAT.stove, { pos: [0, 0.03, 0], parent: g });
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * TAU;
        M(new THREE.ConeGeometry(0.025, 0.06, 6), basic(0x5fa8ff, { transparent: true, opacity: 0.85 }), { pos: [Math.cos(a) * 0.18, 0.08, Math.sin(a) * 0.18], cast: false, parent: g });
      }
      M(new THREE.CylinderGeometry(0.29, 0.27, 0.2, 28), MAT.metal, { pos: [0, 0.17, 0], ol: 0.01, parent: g });
      for (let i = 0; i < 2; i++) {
        const y = 0.34 + i * 0.13;
        M(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 28), MAT.metal, { pos: [0, y, 0], ol: 0.01, parent: g });
        M(new THREE.TorusGeometry(0.3, 0.012, 6, 28), MAT.metalDark, { pos: [0, y + 0.06, 0], rot: [Math.PI / 2, 0, 0], cast: false, parent: g });
      }
      // handles
      [-1, 1].forEach((s) => M(new THREE.TorusGeometry(0.05, 0.012, 6, 12, Math.PI), MAT.metalDark, { pos: [s * 0.3, 0.22, 0], rot: [0, 0, s * -Math.PI / 2], parent: g }));
      const lid = new THREE.Group();
      lid.position.set(0, 0.47, 0);
      g.add(lid);
      M(new THREE.SphereGeometry(0.31, 28, 12, 0, TAU, 0, Math.PI / 2), MAT.metal, { scale: [1, 0.45, 1], ol: 0.01, parent: lid });
      M(new THREE.SphereGeometry(0.045, 12, 8), MAT.woodDark, { pos: [0, 0.15, 0], parent: lid });
      // a few momos visible inside top tier when lid is lifted
      for (let i = 0; i < 5; i++) {
        const mo = makeMomo(type);
        const a = (i / 5) * TAU;
        mo.position.set(Math.cos(a) * 0.15, 0.4, Math.sin(a) * 0.15);
        if (i === 4) mo.position.set(0, 0.4, 0);
        mo.rotation.y = rand(0, TAU);
        g.add(mo);
      }
      const label = { veg: 'VEG', paneer: 'PANEER', chicken: 'CHICKEN' }[type];
      signPlane(label, MOMOS[type].tag, g, 0.2, -0.36, 0.46);
      g.userData.lid = lid;
      setInteract(g, 'steamer', type, new THREE.CylinderGeometry(0.36, 0.36, 0.9, 12), V(0, 0.42, 0));
      PROPS.steamers[type] = g;
    });

    // paper plate stack
    const ps = new THREE.Group();
    ps.position.copy(LAYOUT.plates);
    scene.add(ps);
    for (let i = 0; i < 9; i++) M(GEO.plate, MAT.paper, { pos: [rand(-0.008, 0.008), i * 0.016, rand(-0.008, 0.008)], rot: [0, rand(0, TAU), 0], ol: i === 8 ? 0.004 : 0, parent: ps });
    signPlane('PLATES', '#8a5a38', ps, 0.06, -0.36, 0.42);
    setInteract(ps, 'plates', 'plates', new THREE.CylinderGeometry(0.34, 0.34, 0.35, 12), V(0, 0.12, 0));
    PROPS.plates = ps;

    // prep tray (where the order is assembled)
    const tray = M(new THREE.CylinderGeometry(0.4, 0.4, 0.025, 32), toon(0xb87a46), { pos: [LAYOUT.prep.x, COUNTER_Y + 0.012, LAYOUT.prep.z], recv: true, parent: scene });
    const ring = M(new THREE.TorusGeometry(0.38, 0.018, 6, 40), basic(0xfff1a8, { transparent: true, opacity: 0.0 }), { rot: [Math.PI / 2, 0, 0], pos: [LAYOUT.prep.x, COUNTER_Y + 0.03, LAYOUT.prep.z], cast: false, parent: scene });
    PROPS.prepRing = ring;
    void tray;

    // sauce bowls
    const sauceLabel = { red: 'SPICY', mayo: 'MAYO', mint: 'MINT' };
    SAUCE_KEYS.forEach((k) => {
      const g = new THREE.Group();
      g.position.copy(LAYOUT.sauces[k]);
      scene.add(g);
      M(GEO.bowl, MAT.bowl, { ol: 0.006, parent: g });
      M(new THREE.CylinderGeometry(0.182, 0.15, 0.06, 28), MAT['sauce_' + k], { pos: [0, 0.07, 0], parent: g });
      M(GEO.sphere, MAT['sauce_' + k], { pos: [0.02, 0.095, 0.01], scale: [0.11, 0.035, 0.1], parent: g });
      // spoon
      const spoon = new THREE.Group();
      spoon.position.set(0.05, 0.12, 0.02);
      spoon.rotation.set(0, 0.6, -0.55);
      g.add(spoon);
      M(new THREE.CylinderGeometry(0.012, 0.012, 0.28, 6), MAT.metalDark, { pos: [0.0, 0.12, 0], parent: spoon });
      M(GEO.sphere, MAT.metal, { pos: [0, -0.04, 0], scale: [0.045, 0.02, 0.035], parent: spoon });
      signPlane(sauceLabel[k], k === 'mayo' ? '#c08a2a' : SAUCES[k].css, g, 0.05, -0.27, 0.36);
      setInteract(g, 'sauce', k, new THREE.CylinderGeometry(0.24, 0.24, 0.3, 12), V(0, 0.1, 0));
      PROPS.sauces[k] = g;
    });

    // decor: squeeze bottles + cash tin + napkins at counter edges
    [[2.9, 0xd9361f], [3.08, 0x5aaa3c]].forEach(([x, c]) => {
      M(new THREE.CylinderGeometry(0.06, 0.07, 0.28, 12), toon(c), { pos: [x, COUNTER_Y + 0.14, 0.3], ol: 0.008, parent: scene });
      M(new THREE.ConeGeometry(0.05, 0.1, 12), toon(0xfdf6e8), { pos: [x, COUNTER_Y + 0.33, 0.3], parent: scene });
    });
    M(rbox(0.38, 0.16, 0.26, 0.03), toon(0x3f8f8a), { pos: [-2.85, COUNTER_Y + 0.08, 0.3], ol: 0.008, parent: scene });
    M(rbox(0.3, 0.02, 0.2, 0.01), toon(0xf2c14e), { pos: [-2.85, COUNTER_Y + 0.17, 0.3], parent: scene });
  }

  // ------------------------- street / environment
  const swingers = [];
  function buildStreet() {
    const canopyA = toon(0x22433d), canopyB = toon(0x2c5249), trunk = toon(0x3a2619);
    const tree = (x, z, s) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.scale.setScalar(s);
      M(new THREE.CylinderGeometry(0.22, 0.32, 4.2, 10), trunk, { pos: [0, 2.1, 0], parent: g });
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * TAU;
        const r = i === 0 ? 0 : 1.3;
        M(GEO.sphere, i % 2 ? canopyA : canopyB, { pos: [Math.cos(a) * r, 4.8 + rand(-0.3, 0.7), Math.sin(a) * r * 0.7], scale: rand(1.1, 1.6), parent: g });
      }
      scene.add(g);
    };
    tree(-8.5, 9, 1.1); tree(-4.5, 13, 1.3); tree(3.5, 12, 1.2); tree(8.6, 8.5, 1.05); tree(13, 13, 1.4); tree(-13, 6.5, 1.2); tree(0, 17, 1.5);

    // distant stalls with lanterns
    const farStall = (x, z, title, color, ry) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      scene.add(g);
      M(rbox(3.2, 1.0, 1.2, 0.04), toon(color), { pos: [0, 0.5, 0], parent: g });
      M(rbox(3.4, 0.08, 1.4, 0.02), toon(0xd9a066), { pos: [0, 1.04, 0], parent: g });
      M(new THREE.BoxGeometry(3.3, 2.0, 0.08), basic(0xffd59a), { pos: [0, 2.0, -0.6], cast: false, parent: g });
      M(new THREE.BoxGeometry(3.6, 0.1, 1.8), toon(0x7a4a2e), { pos: [0, 3.1, 0], parent: g });
      const tex = plankSign(title, '#fff4e0', '#c2461b', 512, 128, 80);
      M(new THREE.PlaneGeometry(2.4, 0.6), basic(0xffffff, { map: tex }), { pos: [0, 3.5, 0.6], cast: false, parent: g });
      [-1.5, 1.5].forEach((px) => {
        M(new THREE.CylinderGeometry(0.06, 0.06, 3.1, 8), MAT.woodDark, { pos: [px, 1.55, 0.6], parent: g });
        M(new THREE.SphereGeometry(0.22, 14, 10), basic(0xff8a3a), { pos: [px, 2.6, 0.75], scale: [1, 1.25, 1], cast: false, parent: g });
        makeGlow(0xff7a2a, 1.4, g, V(px, 2.6, 0.78), 0.7);
      });
      M(new THREE.CylinderGeometry(0.25, 0.25, 0.4, 14), MAT.metal, { pos: [-0.8, 1.3, 0], parent: g });
      emitters.push({ pos: g.localToWorld(V(-0.8, 1.6, 0)), rate: 0.5, t: 0 });
    };
    farStall(-7.5, 11, 'CHAI', 0x3f8f8a, 0.25);
    farStall(7.2, 11.5, 'PANI PURI', 0xd9482a, -0.3);
    farStall(-0.5, 15.5, 'BHEL PURI', 0x6a7fd0, 0);

    // wooden & plastic stools
    const stool = (x, z, plastic) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = rand(0, TAU);
      scene.add(g);
      const mat = plastic ? toon(pick([0x3f8fd6, 0xd94a3a])) : toon(0x9a6a40);
      M(rbox(0.5, 0.07, 0.5, 0.03), mat, { pos: [0, 0.5, 0], ol: 0.01, parent: g });
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => M(new THREE.CylinderGeometry(0.03, 0.04, 0.5, 6), mat, { pos: [a * 0.19, 0.25, b * 0.19], rot: [b * 0.08, 0, -a * 0.08], parent: g }));
    };
    stool(-4.5, 5.2, false); stool(-3.6, 6.4, false); stool(4.3, 5.5, true); stool(5.4, 6.7, false); stool(-6.2, 6.8, true); stool(2.4, 7.4, false);

    // lamp post
    const lp = new THREE.Group();
    lp.position.set(-5.4, 0, 3.8);
    scene.add(lp);
    M(new THREE.CylinderGeometry(0.07, 0.1, 4.2, 8), toon(0x26302f), { pos: [0, 2.1, 0], parent: lp });
    M(new THREE.CylinderGeometry(0.2, 0.28, 0.35, 8), toon(0x26302f), { pos: [0, 4.3, 0], parent: lp });
    M(new THREE.SphereGeometry(0.17, 12, 8), basic(0xffd27a), { pos: [0, 4.05, 0], cast: false, parent: lp });
    makeGlow(0xffb347, 2.2, lp, V(0, 4.05, 0), 0.75);

    // string lights from the stall to the trees
    const strand = (a, b, n, sag) => {
      const pts = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const p = a.clone().lerp(b, t);
        p.y -= Math.sin(t * Math.PI) * sag;
        pts.push(p);
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      M(new THREE.TubeGeometry(curve, 40, 0.008, 4, false), basic(0x1a1a1a), { cast: false, parent: scene });
      const cols = [0xffd27a, 0xff9a5a, 0xfff0b0, 0xff7a6a];
      for (let i = 1; i < n; i++) {
        const p = pts[i];
        M(new THREE.SphereGeometry(0.05, 8, 6), basic(cols[i % 4]), { pos: [p.x, p.y - 0.06, p.z], cast: false, parent: scene });
        makeGlow(cols[i % 4], 0.5, scene, V(p.x, p.y - 0.06, p.z), 0.6);
      }
    };
    strand(V(3.35, 3.3, 0.62), V(8.0, 4.6, 8.3), 14, 0.8);
    strand(V(-3.35, 3.3, 0.62), V(-8.0, 4.6, 8.8), 14, 0.8);
    strand(V(-8.0, 4.6, 8.8), V(-4.5, 4.8, 12.5), 8, 0.4);
    strand(V(8.0, 4.6, 8.3), V(3.5, 4.8, 11.5), 8, 0.4);
  }
  const emitters = [];

  // ---------------------------------------------------------------- characters
  const SKINS = [0xf3cfa8, 0xe9b98e, 0xd6a072, 0xb98258, 0x93613f];
  const SHIRTS = [0xe35d4f, 0x4f8fd6, 0xf2b33d, 0x6cbf6a, 0xb06cc9, 0xf08aa8, 0x3fb3a8, 0xfdf6e8, 0xff8c42];
  const HAIRS = [0x2b1d17, 0x3b2618, 0x1a1412, 0x5a3a22];
  const PANTS = [0x3a4a6b, 0x2f3a40, 0x6b4a3a, 0x24305a, 0x4a6b5a];

  function makeCharacter() {
    const skin = toon(pick(SKINS)), shirt = toon(pick(SHIRTS)), hair = toon(pick(HAIRS)), pants = toon(pick(PANTS));
    const root = new THREE.Group();
    const body = new THREE.Group();
    root.add(body);
    const OL = 0.012;
    const legs = [-1, 1].map((s) => {
      const piv = new THREE.Group();
      piv.position.set(s * 0.12, 0.42, 0);
      body.add(piv);
      M(GEO.leg, pants, { pos: [0, -0.2, 0], ol: OL, parent: piv });
      M(GEO.sphere, toon(0x2e2422), { pos: [0, -0.4, 0.04], scale: [0.1, 0.06, 0.14], parent: piv });
      return piv;
    });
    M(GEO.torso, shirt, { pos: [0, 0.74, 0], scale: [1, 1, 0.82], ol: OL, parent: body });
    const arms = [-1, 1].map((s) => {
      const piv = new THREE.Group();
      piv.position.set(s * 0.31, 0.95, 0);
      piv.rotation.z = s * 0.18;
      body.add(piv);
      M(GEO.arm, shirt, { pos: [0, -0.16, 0], ol: OL, parent: piv });
      M(GEO.hand, skin, { pos: [0, -0.34, 0], ol: OL, parent: piv });
      return piv;
    });
    const head = new THREE.Group();
    head.position.set(0, 1.36, 0);
    body.add(head);
    M(GEO.head, skin, { scale: [1.06, 0.96, 1], ol: OL, parent: head });
    // ears
    [-1, 1].forEach((s) => M(GEO.sphere, skin, { pos: [s * 0.34, -0.02, 0], scale: [0.05, 0.08, 0.06], parent: head }));

    // hair styles
    const style = Math.floor(Math.random() * 5);
    const cap = M(GEO.hairCap, hair, { rot: [-0.42, 0, 0], ol: OL, parent: head });
    cap.position.y = 0.02;
    M(GEO.sphere, hair, { pos: [0.06, 0.24, 0.2], scale: [0.22, 0.08, 0.12], rot: [0.5, 0, -0.2], parent: head });
    if (style === 1) M(GEO.sphere, hair, { pos: [0, 0.3, -0.18], scale: 0.13, ol: OL, parent: head });
    if (style === 2) M(GEO.sphere, hair, { pos: [0, -0.12, -0.15], scale: [0.33, 0.36, 0.22], ol: OL, parent: head });
    if (style === 3) {
      const hatC = toon(pick([0xe35d4f, 0x4f8fd6, 0xf2b33d, 0x3fb3a8]));
      M(new THREE.SphereGeometry(0.355, 24, 12, 0, TAU, 0, Math.PI / 2), hatC, { pos: [0, 0.05, 0], rot: [-0.25, 0, 0], ol: OL, parent: head });
      M(new THREE.CylinderGeometry(0.2, 0.2, 0.025, 20, 1, false, -Math.PI / 2, Math.PI), hatC, { pos: [0, 0.1, 0.24], rot: [0.15, 0, 0], scale: [1, 1, 1.1], parent: head });
    }
    if (style === 4) [-1, 1].forEach((s) => M(GEO.sphere, hair, { pos: [s * 0.33, 0.05, -0.08], scale: 0.12, ol: OL, parent: head }));

    // face (front is +z)
    const eyes = [-1, 1].map((s) => {
      const e = M(GEO.eye, MAT.eye, { pos: [s * 0.12, 0.0, 0.305], scale: [0.95, 1.25, 0.55], cast: false, parent: head });
      M(GEO.eyeHi, MAT.white, { pos: [0.016, 0.022, 0.035], cast: false, parent: e });
      return e;
    });
    [-1, 1].forEach((s) => M(GEO.blush, MAT.blush, { pos: [s * 0.2, -0.08, 0.27], rot: [0, s * 0.6, 0], cast: false, parent: head }));
    const smile = M(GEO.mouth, MAT.mouth, { pos: [0, -0.09, 0.318], rot: [0, 0, Math.PI], cast: false, parent: head });
    const frown = M(GEO.mouth, MAT.mouth, { pos: [0, -0.15, 0.31], rot: [0.2, 0, 0], cast: false, parent: head });
    const open = M(GEO.mouthO, MAT.mouthO, { pos: [0, -0.12, 0.31], scale: [1, 0.85, 0.5], cast: false, parent: head });
    frown.visible = open.visible = false;

    root.traverse((o) => { if (o.isMesh && !o.userData.isOutline && o.material !== MAT.blush) o.castShadow = true; });
    root.scale.setScalar(1.25);
    return { root, body, legs, arms, head, eyes, mouths: { smile, frown, open }, blink: rand(1, 4) };
  }
  function setMood(ch, mood) {
    ch.mouths.smile.visible = mood === 'happy' || mood === 'neutral';
    ch.mouths.smile.scale.setScalar(mood === 'happy' ? 1.25 : 0.8);
    ch.mouths.frown.visible = mood === 'sad';
    ch.mouths.open.visible = mood === 'wow';
  }
  function animateWalk(ch, t, speed) {
    const s = Math.sin(t * 10 * speed);
    ch.legs[0].rotation.x = s * 0.55;
    ch.legs[1].rotation.x = -s * 0.55;
    ch.arms[0].rotation.x = -s * 0.45;
    ch.arms[1].rotation.x = s * 0.45;
    ch.body.position.y = Math.abs(Math.cos(t * 10 * speed)) * 0.06;
  }
  function animateIdle(ch, t, dt) {
    ch.legs.forEach((l) => (l.rotation.x = lerp(l.rotation.x, 0, dt * 8)));
    ch.body.position.y = lerp(ch.body.position.y, Math.sin(t * 2.2) * 0.012, dt * 8);
  }
  function animateBlink(ch, dt) {
    ch.blink -= dt;
    const closed = ch.blink < 0.12;
    ch.eyes.forEach((e) => (e.scale.y = closed ? 0.15 : 1.25));
    if (ch.blink < 0) ch.blink = rand(1.8, 4.5);
  }

  // ---------------------------------------------------------------- tweens
  const tweens = [];
  function tween(dur, fn, done, ease) {
    const tw = { t: 0, dur, fn, done, ease: ease || easeInOut };
    tweens.push(tw);
    return tw;
  }
  function updateTweens(dt) {
    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i];
      tw.t += dt;
      const k = Math.min(1, tw.t / tw.dur);
      tw.fn(tw.ease(k), k);
      if (k >= 1) { tweens.splice(i, 1); if (tw.done) tw.done(); }
    }
  }
  function flyLocal(obj, to, dur, arc, done, ease) {
    const from = obj.position.clone();
    return tween(dur, (k) => {
      obj.position.lerpVectors(from, to, k);
      obj.position.y += Math.sin(k * Math.PI) * (arc || 0);
    }, done, ease);
  }
  function popOut(obj, done) {
    const s0 = obj.scale.x;
    tween(0.25, (k) => obj.scale.setScalar(s0 * (1 - k)), () => { if (obj.parent) obj.parent.remove(obj); if (done) done(); }, easeInOut);
  }

  // ---------------------------------------------------------------- audio
  let actx = null, muted = localStorage.getItem('momomia_muted') === '1', musicOn = false, musicTimer = 0, musicStep = 0;
  function ac() {
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (actx.state === 'suspended') actx.resume();
    return actx;
  }
  function tone(freq, dur, type, vol, slideTo, delay) {
    if (muted) return;
    const a = ac(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain();
    const t0 = a.currentTime + (delay || 0);
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.15, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(a.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }
  function noise(dur, vol, freq) {
    if (muted) return;
    const a = ac(); if (!a) return;
    const len = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(1, len, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = a.createBufferSource();
    src.buffer = buf;
    const f = a.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = freq || 2000; f.Q.value = 0.7;
    const g = a.createGain();
    g.gain.value = vol || 0.06;
    src.connect(f).connect(g).connect(a.destination);
    src.start();
  }
  const SFX = {
    click: () => tone(720, 0.07, 'sine', 0.12, 900),
    pop: () => tone(420, 0.13, 'sine', 0.2, 880),
    plate: () => { tone(260, 0.09, 'triangle', 0.16, 180); tone(520, 0.06, 'sine', 0.06, null, 0.03); },
    squish: () => tone(260, 0.16, 'sine', 0.16, 110),
    steam: () => noise(0.55, 0.07, 3200),
    whoosh: () => noise(0.22, 0.05, 900),
    coin: () => { tone(988, 0.09, 'square', 0.05); tone(1319, 0.28, 'square', 0.05, null, 0.08); },
    bell: () => { tone(1568, 0.45, 'sine', 0.08); tone(2093, 0.5, 'sine', 0.05, null, 0.06); },
    sad: () => { tone(392, 0.25, 'triangle', 0.12, 330); tone(311, 0.4, 'triangle', 0.12, 220, 0.2); },
    yay: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.09, null, i * 0.08)); },
    err: () => tone(180, 0.18, 'square', 0.05, 140),
  };
  // tiny cheerful background loop (pentatonic)
  const MEL = [0, 2, 4, 7, 9, 7, 4, 2, 4, 7, 9, 12, 9, 7, 4, 2];
  function updateMusic(dt) {
    if (!musicOn || muted || !actx) return;
    musicTimer -= dt;
    if (musicTimer > 0) return;
    musicTimer = 0.26;
    const base = 392;
    const n = MEL[musicStep % MEL.length];
    if (musicStep % 2 === 0 || Math.random() < 0.5) tone(base * Math.pow(2, n / 12), 0.22, 'triangle', 0.028);
    if (musicStep % 4 === 0) tone(base / 2 * Math.pow(2, [0, 5, 7, 5][(musicStep / 4) % 4] / 12), 0.4, 'sine', 0.04);
    musicStep++;
  }

  // ---------------------------------------------------------------- game state
  const G = {
    mode: 'loading', day: 1, coins: 0, total: 0, timeLeft: DAY_LENGTH,
    served: 0, missed: 0, wrong: 0, spawnTimer: 2, customers: [], walkers: [], walkerTimer: 0,
    slots: [null, null, null], busy: 0, time: 0, camT: 0, camFrom: null, camTo: null,
    plate: { type: null, held: null, group: null, plated: false, sauces: [] },
    tutorial: true,
  };
  const goalFor = (d) => 160 + (d - 1) * 60;

  // ---------------------------------------------------------------- customers
  function freeSlots() { return G.slots.map((c, i) => (c ? -1 : i)).filter((i) => i >= 0); }
  function makeOrder() {
    const type = pick(MOMO_KEYS);
    const two = G.day >= 2 && Math.random() < Math.min(0.15 + G.day * 0.08, 0.5);
    const s1 = pick(SAUCE_KEYS);
    const sauces = [s1];
    if (two) sauces.push(pick(SAUCE_KEYS.filter((k) => k !== s1)));
    return { type, sauces };
  }
  function spawnCustomer() {
    const free = freeSlots();
    if (!free.length) return;
    const slot = pick(free);
    const ch = makeCharacter();
    const side = SLOT_X[slot] < 0 ? -1 : SLOT_X[slot] > 0 ? 1 : (Math.random() < 0.5 ? -1 : 1);
    ch.root.position.set(side * 13, 0, STREET_Z + rand(-0.3, 0.3));
    scene.add(ch.root);
    const patience = Math.max(24, 46 - G.day * 3) + rand(-3, 4);
    const c = {
      ch, slot, state: 'walk', t: rand(0, 5), order: makeOrder(), patience, maxPatience: patience,
      name: pick(NAMES), path: [V(SLOT_X[slot], 0, STREET_Z), V(SLOT_X[slot], 0, SLOT_Z)],
      speed: rand(2.4, 3.0), ticket: null, onArrive: null,
    };
    c.onArrive = () => {
      c.state = 'waiting';
      setMood(ch, 'neutral');
      createTicket(c);
      SFX.bell();
    };
    ch.root.userData.customer = c;
    ch.root.userData.interact = { kind: 'customer', key: c };
    ch.root.userData.baseScale = 1.25;
    ch.root.userData.hover = 0;
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.9, 0.8), MAT.hit);
    hit.position.y = 0.95;
    ch.root.add(hit);
    interactives.push(ch.root);
    G.slots[slot] = c;
    G.customers.push(c);
  }
  function customerLeave(c) {
    G.slots[c.slot] = null;
    const side = SLOT_X[c.slot] > 0 ? 1 : SLOT_X[c.slot] < 0 ? -1 : (Math.random() < 0.5 ? -1 : 1);
    c.path = [V(SLOT_X[c.slot], 0, STREET_Z), V(side * 14, 0, STREET_Z + rand(-0.2, 0.4))];
    c.state = 'walk';
    c.onArrive = () => {
      scene.remove(c.ch.root);
      const i = G.customers.indexOf(c);
      if (i >= 0) G.customers.splice(i, 1);
    };
    const ii = interactives.indexOf(c.ch.root);
    if (ii >= 0) interactives.splice(ii, 1);
    removeTicket(c);
  }
  function walkStep(c, dt) {
    const ch = c.ch, target = c.path[0];
    const p = ch.root.position;
    const dx = target.x - p.x, dz = target.z - p.z;
    const dist = Math.hypot(dx, dz);
    const step = c.speed * dt;
    const ang = Math.atan2(dx, dz);
    ch.root.rotation.y = lerpAngle(ch.root.rotation.y, ang, Math.min(1, dt * 10));
    if (dist <= step) {
      p.x = target.x; p.z = target.z;
      c.path.shift();
      if (!c.path.length) { const f = c.onArrive; c.onArrive = null; if (f) f(); }
    } else {
      p.x += (dx / dist) * step;
      p.z += (dz / dist) * step;
    }
    animateWalk(ch, c.t, c.speed / 2.7);
  }
  function lerpAngle(a, b, t) {
    let d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI;
    return a + d * t;
  }
  function updateCustomers(dt, playing) {
    for (const c of G.customers.slice()) {
      c.t += dt;
      animateBlink(c.ch, dt);
      if (c.state === 'walk') walkStep(c, dt);
      else {
        c.ch.root.rotation.y = lerpAngle(c.ch.root.rotation.y, Math.PI, Math.min(1, dt * 8));
        animateIdle(c.ch, c.t, dt);
      }
      if (c.state === 'waiting') {
        if (playing) c.patience -= dt;
        const f = c.patience / c.maxPatience;
        setMood(c.ch, f < 0.3 ? 'sad' : 'neutral');
        c.ch.head.rotation.z = Math.sin(c.t * (f < 0.3 ? 9 : 1.8)) * (f < 0.3 ? 0.08 : 0.05);
        c.ch.arms.forEach((a) => (a.rotation.x = lerp(a.rotation.x, 0, dt * 6)));
        if (c.patience <= 0) {
          c.state = 'leaving';
          G.missed++;
          setMood(c.ch, 'sad');
          floatAt(c.ch.root.position.clone().add(V(0, 2.0, 0)), '😤', 'emote');
          SFX.sad();
          customerLeave(c);
        }
      }
    }
    // ambient street walkers
    G.walkerTimer -= dt;
    if (G.walkerTimer <= 0 && G.walkers.length < 5) {
      G.walkerTimer = rand(2.5, 6);
      const ch = makeCharacter();
      const dir = Math.random() < 0.5 ? -1 : 1;
      const z = rand(4.6, 7.2);
      ch.root.position.set(-dir * 16, 0, z);
      scene.add(ch.root);
      if (Math.random() < 0.5) setMood(ch, 'happy');
      G.walkers.push({ ch, t: rand(0, 3), speed: rand(1.4, 2.2), path: [V(dir * 16, 0, z + rand(-1, 1))], state: 'walk', onArrive: null });
    }
    for (const w of G.walkers.slice()) {
      w.t += dt;
      animateBlink(w.ch, dt);
      if (!w.onArrive) w.onArrive = () => { scene.remove(w.ch.root); G.walkers.splice(G.walkers.indexOf(w), 1); };
      walkStep(w, dt);
    }
  }

  // ---------------------------------------------------------------- tickets / HUD
  function momoSVG(type, w, h) {
    const m = MOMOS[type];
    const body = m.shape === 'crescent'
      ? '<path d="M5 34 C6 14 58 14 59 34 Q32 44 5 34 Z" fill="' + m.css + '" stroke="#5a3424" stroke-width="3" stroke-linejoin="round"/><path d="M10 25 l5 -4 l5 4 l5 -5 l5 4 l5 -5 l5 4 l5 -4 l5 5" fill="none" stroke="#5a3424" stroke-width="2" opacity=".5" stroke-linejoin="round"/>'
      : '<path d="M8 38 C5 22 22 10 32 5 C42 10 59 22 56 38 Q32 45 8 38 Z" fill="' + m.css + '" stroke="#5a3424" stroke-width="3" stroke-linejoin="round"/><path d="M32 5 L25 18 M32 5 L32 19 M32 5 L39 18 M32 5 L20 14 M32 5 L44 14" stroke="#5a3424" stroke-width="2" stroke-linecap="round" opacity=".5"/>';
    const specks = type === 'veg' ? '<circle cx="18" cy="26" r="2" fill="#4f9a35"/><circle cx="46" cy="24" r="2" fill="#4f9a35"/><circle cx="40" cy="36" r="1.8" fill="#4f9a35"/>'
      : type === 'chicken' ? '<circle cx="19" cy="27" r="1.8" fill="#d9692b"/><circle cx="46" cy="27" r="1.8" fill="#d9692b"/>' : '';
    const face = '<circle cx="25" cy="31" r="2.6" fill="#3a2216"/><circle cx="39" cy="31" r="2.6" fill="#3a2216"/><path d="M28 35 Q32 39 36 35" stroke="#3a2216" stroke-width="2" fill="none" stroke-linecap="round"/><ellipse cx="20" cy="35" rx="3" ry="2" fill="#ff8a8a" opacity=".6"/><ellipse cx="44" cy="35" rx="3" ry="2" fill="#ff8a8a" opacity=".6"/>';
    return '<svg viewBox="0 0 64 48" width="' + (w || 56) + '" height="' + (h || 42) + '"><ellipse cx="32" cy="42" rx="24" ry="4" fill="rgba(0,0,0,.12)"/>' + body + specks + face + '</svg>';
  }
  function sauceChip(k) { return '<span class="sauce"><i style="background:' + SAUCES[k].css + '"></i>' + SAUCES[k].short + '</span>'; }
  function createTicket(c) {
    const el = document.createElement('div');
    el.className = 'ticket';
    const m = MOMOS[c.order.type];
    el.innerHTML = '<div class="hook"></div><div class="tname">' + c.name + '</div>' + momoSVG(c.order.type) +
      '<div class="tlabel" style="background:' + m.tag + '">' + m.name + '</div>' +
      '<div class="tsauces">' + c.order.sauces.map(sauceChip).join('') + '</div><div class="pbar"><div class="pfill"></div></div>';
    $('#tickets').appendChild(el);
    c.ticket = el;
    c.pfill = el.querySelector('.pfill');
  }
  function removeTicket(c) {
    if (!c.ticket) return;
    const el = c.ticket;
    c.ticket = null;
    el.classList.add('leave');
    setTimeout(() => el.remove(), 450);
  }
  const _v = new THREE.Vector3();
  function toScreen(p) {
    _v.copy(p).project(camera);
    return { x: (_v.x * 0.5 + 0.5) * window.innerWidth, y: (-_v.y * 0.5 + 0.5) * window.innerHeight, behind: _v.z > 1 };
  }
  function updateTickets() {
    for (const c of G.customers) {
      if (!c.ticket) continue;
      const s = toScreen(c.ch.root.position);
      c.ticket.style.left = clamp(s.x, 70, window.innerWidth - 70) + 'px';
      const f = clamp(c.patience / c.maxPatience, 0, 1);
      c.pfill.style.width = (f * 100) + '%';
      c.pfill.style.background = f > 0.55 ? '#3fbf6a' : f > 0.3 ? '#f0a030' : '#e0442c';
      c.ticket.classList.toggle('urgent', f < 0.25);
      c.ticket.classList.toggle('hover', hovered === c.ch.root);
    }
  }
  const floaters = [];
  function floatAt(worldPos, html, cls) {
    const el = document.createElement('div');
    el.className = 'floater ' + (cls || '');
    el.innerHTML = html;
    $('#floaters').appendChild(el);
    floaters.push({ el, pos: worldPos.clone(), t: 0 });
  }
  function updateFloaters(dt) {
    for (let i = floaters.length - 1; i >= 0; i--) {
      const f = floaters[i];
      f.t += dt;
      f.pos.y += dt * 0.6;
      const s = toScreen(f.pos);
      f.el.style.left = s.x + 'px';
      f.el.style.top = s.y + 'px';
      f.el.style.opacity = String(1 - smooth(0.9, 1.6, f.t));
      f.el.style.transform = 'translate(-50%,-50%) scale(' + (0.6 + Math.min(1, f.t * 6) * 0.4) + ')';
      if (f.t > 1.6) { f.el.remove(); floaters.splice(i, 1); }
    }
  }

  let lastHint = '';
  function setHint(text, flash) {
    const el = $('#hint');
    if (text !== lastHint) { el.textContent = text; lastHint = text; }
    if (flash) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); SFX.err(); }
  }
  function currentStep() {
    const p = G.plate;
    if (!p.type) return 0;
    if (!p.plated) return 1;
    if (!p.sauces.length) return 2;
    return 3;
  }
  function updateHud() {
    const p = G.plate;
    const step = currentStep();
    document.querySelectorAll('.step').forEach((el, i) => {
      el.classList.toggle('done', i < step);
      el.classList.toggle('active', i === step);
    });
    let info = '';
    if (!p.type) info = '<span class="empty">Empty hands</span>';
    else {
      info = momoSVG(p.type, 34, 26) + '<b>' + MOMOS[p.type].name + ' ×5</b>' + (p.plated ? ' on plate' : ' (in tongs)');
      if (p.sauces.length) info += ' + ' + p.sauces.map(sauceChip).join(' ');
    }
    $('#plateInfo').innerHTML = info;
    if (!G.busy) {
      const waiting = G.customers.some((c) => c.state === 'waiting');
      const hints = [
        waiting ? 'Tap a steamer to grab momos 🥟' : (G.timeLeft <= 0 ? 'Closing up…' : 'Waiting for customers… get a head start!'),
        'Tap the paper plates to plate them up 🍽️',
        'Add the chutney they asked for 🥣',
        p.sauces.length < 2 ? 'Tap the customer to serve — or add another chutney' : 'Tap the customer to hand over their order!',
      ];
      setHint(hints[step]);
    }
  }
  function updateTopbar() {
    const t = Math.max(0, Math.ceil(G.timeLeft));
    $('#clock').textContent = String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
    $('#timefill').style.width = (clamp(G.timeLeft / DAY_LENGTH, 0, 1) * 100) + '%';
  }
  function setCoins(v) {
    G.coins = v;
    $('#coins').textContent = v;
    const pill = $('#coins').parentElement;
    pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump');
  }

  // ---------------------------------------------------------------- player actions
  function actSteamer(type) {
    const p = G.plate;
    if (p.plated) return setHint('Plate is ready! Serve it, or toss it 🗑️', true);
    if (p.type === type) return setHint('You already have ' + MOMOS[type].name + ' momos!', true);
    G.busy++;
    const st = PROPS.steamers[type];
    const lid = st.userData.lid;
    SFX.steam();
    emitSteam(st.position.clone().add(V(0, 0.6, 0)), 10, true);
    tween(0.25, (k) => { lid.position.set(-0.12 * k, 0.47 + 0.32 * k, 0); lid.rotation.z = 0.5 * k; }, null, easeOut);
    tween(0.35, () => {}, () => {
      tween(0.3, (k) => { lid.position.set(-0.12 * (1 - k), 0.79 - 0.32 * k, 0); lid.rotation.z = 0.5 * (1 - k); }, () => SFX.plate(), easeInOut);
    });
    // swap out momos already held
    if (p.held) { const old = p.held; popOut(old); }
    const held = new THREE.Group();
    held.position.copy(LAYOUT.prep).add(V(0, 0.42, 0));
    scene.add(held);
    p.held = held;
    p.type = type;
    p.sauces = [];
    const start = st.position.clone().add(V(0, 0.55, 0));
    let landed = 0;
    MOMO_LOCAL.forEach((lp, i) => {
      const mo = makeMomo(type);
      mo.rotation.y = rand(0, TAU);
      held.add(mo);
      mo.position.copy(held.worldToLocal(start.clone()));
      const target = V(lp.x * 0.9, lp.y * 0.9, lp.z * 0.9);
      setTimeout(() => {
        SFX.pop();
        flyLocal(mo, target, 0.38, 0.35, () => { if (++landed === MOMO_LOCAL.length) G.busy--; }, easeInOut);
      }, i * 60);
    });
  }
  function actPlates() {
    const p = G.plate;
    if (!p.type) return setHint('Grab momos from a steamer first! 🥟', true);
    if (p.plated) return setHint('Already plated! Add chutney or serve 🥣', true);
    G.busy++;
    SFX.whoosh();
    const grp = new THREE.Group();
    const top = LAYOUT.plates.clone().add(V(0, 0.16, 0));
    grp.position.copy(top);
    M(GEO.plate, MAT.paper, { ol: 0.004, parent: grp });
    scene.add(grp);
    p.group = grp;
    flyLocal(grp, LAYOUT.prep.clone().add(V(0, 0.03, 0)), 0.35, 0.3, () => {
      SFX.plate();
      const held = p.held;
      const moms = held.children.slice();
      let done = 0;
      moms.forEach((mo, i) => {
        grp.attach(mo);
        setTimeout(() => {
          flyLocal(mo, MOMO_LOCAL[i].clone().add(V(0, 0.01, 0)), 0.22, 0.05, () => {
            SFX.squish();
            if (++done === moms.length) {
              scene.remove(held);
              p.held = null;
              p.plated = true;
              G.busy--;
              emitSteam(grp.position.clone().add(V(0, 0.15, 0)), 4);
            }
          }, easeOut);
        }, i * 50);
      });
    }, easeInOut);
  }
  function actSauce(k) {
    const p = G.plate;
    if (!p.type) return setHint('Momos first, then plate, then chutney!', true);
    if (!p.plated) return setHint('Plate the momos before adding chutney 🍽️', true);
    if (p.sauces.includes(k)) return setHint(SAUCES[k].short + ' is already on the plate!', true);
    if (p.sauces.length >= 2) return setHint('No room for more chutney!', true);
    G.busy++;
    const bowl = PROPS.sauces[k];
    tween(0.3, (kk) => (bowl.children[2].rotation.z = -0.55 + Math.sin(kk * Math.PI) * 0.6), null);
    const d = new THREE.Group();
    M(GEO.dollop, MAT['sauce_' + k], { scale: [1, 0.5, 1], ol: 0.005, parent: d });
    M(GEO.dollopTip, MAT['sauce_' + k], { pos: [0, 0.035, 0], parent: d });
    d.position.copy(bowl.position).add(V(0, 0.15, 0));
    d.scale.setScalar(0.5);
    scene.add(d);
    p.group.attach(d);
    const idx = p.sauces.length;
    p.sauces.push(k);
    SFX.squish();
    flyLocal(d, SAUCE_LOCAL[idx].clone(), 0.4, 0.35, () => { G.busy--; SFX.pop(); }, easeInOut);
    tween(0.4, (kk) => d.scale.setScalar(0.5 + 0.5 * easeOutBack(kk)), null, (t) => t);
  }
  function actServe(c) {
    const p = G.plate;
    if (c.state !== 'waiting') return;
    if (!p.plated) return setHint(p.type ? 'Plate it up first! 🍽️' : 'Make their order first! Start at a steamer 🥟', true);
    if (!p.sauces.length) return setHint('Don\'t forget the chutney! 🥣', true);
    const correct = p.type === c.order.type && p.sauces.length === c.order.sauces.length && c.order.sauces.every((s) => p.sauces.includes(s));
    c.state = 'receiving';
    G.busy++;
    const grp = p.group;
    G.plate = { type: null, held: null, group: null, plated: false, sauces: [] };
    const hand = c.ch.root.localToWorld(V(0, 0.98, 0.45));
    SFX.whoosh();
    c.ch.arms.forEach((a) => tween(0.3, (k) => (a.rotation.x = -1.25 * k), null));
    flyLocal(grp, hand, 0.45, 0.4, () => {
      c.ch.root.attach(grp);
      G.busy--;
      const head = c.ch.root.position.clone().add(V(0, 2.0, 0));
      if (correct) {
        const frac = clamp(c.patience / c.maxPatience, 0, 1);
        const tip = Math.round(frac * 20);
        const price = MOMOS[c.order.type].price + (c.order.sauces.length - 1) * 5;
        setCoins(G.coins + price + tip);
        G.total += price + tip;
        G.served++;
        setMood(c.ch, 'happy');
        floatAt(head, '+₹' + (price + tip), 'good');
        setTimeout(() => floatAt(head.clone().add(V(0.4, 0.1, 0)), pick(['😋', '💖', '🥰', '✨']), 'emote'), 180);
        SFX.coin();
        setTimeout(SFX.yay, 150);
        // happy hop
        tween(0.5, (k) => (c.ch.body.position.y = Math.sin(k * Math.PI * 2) * 0.12 * (1 - k) + Math.abs(Math.sin(k * Math.PI)) * 0.1), null, (t) => t);
      } else {
        G.wrong++;
        setMood(c.ch, 'wow');
        floatAt(head, 'Wrong order!', 'bad');
        setTimeout(() => floatAt(head.clone().add(V(0.4, 0.1, 0)), '😕', 'emote'), 180);
        SFX.sad();
        setTimeout(() => setMood(c.ch, 'sad'), 500);
      }
      setTimeout(() => {
        c.ch.arms.forEach((a) => (a.rotation.x = -1.1));
        customerLeave(c);
      }, 700);
    }, easeInOut);
  }
  function actToss() {
    const p = G.plate;
    if (G.busy || (!p.type && !p.group)) return;
    SFX.whoosh();
    if (p.held) popOut(p.held);
    if (p.group) popOut(p.group);
    G.plate = { type: null, held: null, group: null, plated: false, sauces: [] };
  }

  // ---------------------------------------------------------------- input
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2(0, 0);
  const pointerN = { x: 0, y: 0 };
  let hovered = null;
  function rootOf(o) {
    while (o && !o.userData.interact) o = o.parent;
    return o;
  }
  function pickAt(cx, cy) {
    pointer.set((cx / window.innerWidth) * 2 - 1, -(cy / window.innerHeight) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(interactives, true);
    for (const h of hits) { const r = rootOf(h.object); if (r) return r; }
    return null;
  }
  canvas.addEventListener('pointermove', (e) => {
    pointerN.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointerN.y = (e.clientY / window.innerHeight) * 2 - 1;
    if (G.mode !== 'playing') { hovered = null; canvas.style.cursor = 'default'; return; }
    hovered = pickAt(e.clientX, e.clientY);
    canvas.style.cursor = hovered ? 'pointer' : 'default';
  });
  canvas.addEventListener('pointerdown', (e) => {
    ac();
    if (G.mode !== 'playing' || G.camT < 1) return;
    const r = pickAt(e.clientX, e.clientY);
    if (!r) return;
    if (G.busy) return;
    const it = r.userData.interact;
    r.userData.hover = 1.6; // squish feedback
    if (it.kind === 'steamer') actSteamer(it.key);
    else if (it.kind === 'plates') actPlates();
    else if (it.kind === 'sauce') actSauce(it.key);
    else if (it.kind === 'customer') actServe(it.key);
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || e.key === 'p') { if (G.mode === 'playing') pauseGame(); else if (G.mode === 'paused') resumeGame(); }
    if (G.mode !== 'playing' || G.busy) return;
    const map = { 1: () => actSteamer('veg'), 2: () => actSteamer('paneer'), 3: () => actSteamer('chicken'), q: actPlates, a: () => actSauce('red'), s: () => actSauce('mayo'), d: () => actSauce('mint') };
    if (map[e.key]) map[e.key]();
    if (e.key === 'Backspace' || e.key === 'x') actToss();
  });

  function updateHover(dt) {
    const step = currentStep();
    const waiting = G.customers.some((c) => c.state === 'waiting');
    for (const o of interactives) {
      const d = o.userData;
      const isHover = o === hovered && G.mode === 'playing';
      let suggest = 0;
      if (G.tutorial && G.mode === 'playing' && waiting && !G.busy) {
        const k = d.interact.kind;
        if ((step === 0 && k === 'steamer') || (step === 1 && k === 'plates') || (step === 2 && k === 'sauce') || (step === 3 && k === 'customer')) suggest = 1;
      }
      if (d.hover > 1) d.hover = lerp(d.hover, 1, dt * 10); // squish decay
      const target = isHover ? 1.07 : 1 + suggest * (0.03 + 0.03 * Math.sin(G.time * 6));
      const cur = o.scale.x / (d.baseScale || 1);
      const next = d.hover > 1.05 ? 0.92 : lerp(cur, target, Math.min(1, dt * 12));
      if (d.hover > 1.05) d.hover = lerp(d.hover, 1, dt * 12);
      o.scale.setScalar((d.baseScale || 1) * next);
    }
    // prep ring glows when you can plate
    PROPS.prepRing.material.opacity = (G.mode === 'playing' && step === 1) ? 0.45 + 0.35 * Math.sin(G.time * 6) : 0;
  }

  // ---------------------------------------------------------------- camera
  const POV = { pos: V(0, 2.6, -3.0), look: V(0, 1.45, 1.2) };
  function titleCam(t) {
    const a = Math.sin(t * 0.12) * 0.55 + 0.15;
    const r = 10.5;
    return { pos: V(Math.sin(a) * r, 2.6 + Math.sin(t * 0.2) * 0.3, 1.0 + Math.cos(a) * r), look: V(0, 3.15, 0) };
  }
  const _look = new THREE.Vector3();
  function updateCamera(dt) {
    const tc = titleCam(G.time);
    let pos, look;
    const sway = V(pointerN.x * 0.22, -pointerN.y * 0.1, 0);
    const pov = { pos: POV.pos.clone().add(V(pointerN.x * 0.08, 0, 0)), look: POV.look.clone().add(sway) };
    if (G.camDir === 1) G.camT = Math.min(1, G.camT + dt / 1.8);
    else if (G.camDir === -1) G.camT = Math.max(0, G.camT - dt / 1.6);
    const k = easeInOut(G.camT);
    pos = tc.pos.clone().lerp(pov.pos, k);
    look = tc.look.clone().lerp(pov.look, k);
    // arc upward during transition
    pos.y += Math.sin(k * Math.PI) * 1.2;
    camera.position.copy(pos);
    _look.copy(look);
    camera.lookAt(_look);
  }

  // ---------------------------------------------------------------- flow
  function showScreen(id) {
    ['#title', '#howto', '#pause', '#dayEnd'].forEach((s) => $(s).classList.toggle('hidden', s !== id));
  }
  function buildLogo() {
    const word = 'Momo Mia';
    const el = $('#logo');
    el.innerHTML = '';
    [...word].forEach((ch, i) => {
      const s = document.createElement('span');
      if (ch === ' ') s.className = 'sp';
      else s.textContent = ch;
      s.style.animationDelay = (i * 0.12) + 's';
      el.appendChild(s);
    });
    const best = Number(localStorage.getItem('momomia_best') || 0);
    $('#bestLine').textContent = best ? 'Best savings: ₹' + best : '';
  }
  function clearOrders() {
    for (const c of G.customers) { scene.remove(c.ch.root); removeTicket(c); }
    G.customers = [];
    G.slots = [null, null, null];
    for (let i = interactives.length - 1; i >= 0; i--) if (interactives[i].userData.interact.kind === 'customer') interactives.splice(i, 1);
    const p = G.plate;
    if (p.held) scene.remove(p.held);
    if (p.group) scene.remove(p.group);
    G.plate = { type: null, held: null, group: null, plated: false, sauces: [] };
    G.busy = 0;
    tweens.length = 0;
    $('#tickets').innerHTML = '';
    $('#floaters').innerHTML = '';
    floaters.length = 0;
  }
  function startDay() {
    clearOrders();
    G.timeLeft = DAY_LENGTH;
    G.served = G.missed = G.wrong = 0;
    G.spawnTimer = 2.2;
    setCoins(0);
    $('#day').textContent = G.day;
    $('#goal').textContent = goalFor(G.day);
    G.tutorial = G.day === 1;
    G.mode = 'playing';
    G.camDir = 1;
    showScreen(null);
    $('#hud').classList.remove('hidden');
    musicOn = true;
  }
  function endDay() {
    G.mode = 'dayEnd';
    musicOn = false;
    const goal = goalFor(G.day);
    const stars = G.coins >= goal * 1.4 ? 3 : G.coins >= goal ? 2 : G.coins >= goal * 0.5 ? 1 : 0;
    $('#endTitle').textContent = stars >= 2 ? 'What a day! 🎉' : stars === 1 ? 'Stall closed!' : 'Tough day… 🥲';
    $('#endCoins').textContent = G.coins;
    $('#endServed').textContent = G.served;
    $('#endWrong').textContent = G.wrong;
    $('#endMissed').textContent = G.missed;
    $('#endTotal').textContent = G.total;
    document.querySelectorAll('#stars span').forEach((s, i) => s.classList.toggle('on', i < stars));
    $('#nextBtn').textContent = stars >= 1 ? 'Next Day →' : 'Try Again';
    G.passed = stars >= 1;
    const best = Number(localStorage.getItem('momomia_best') || 0);
    if (G.total > best) localStorage.setItem('momomia_best', String(G.total));
    $('#hud').classList.add('hidden');
    showScreen('#dayEnd');
    SFX.yay();
  }
  function pauseGame() { if (G.mode !== 'playing') return; G.mode = 'paused'; musicOn = false; showScreen('#pause'); }
  function resumeGame() { G.mode = 'playing'; musicOn = true; showScreen(null); }
  function toTitle() {
    clearOrders();
    G.mode = 'title';
    G.camDir = -1;
    musicOn = false;
    $('#hud').classList.add('hidden');
    buildLogo();
    showScreen('#title');
  }

  $('#playBtn').addEventListener('click', () => { ac(); SFX.click(); G.day = 1; G.total = 0; startDay(); });
  $('#howBtn').addEventListener('click', () => { ac(); SFX.click(); showScreen('#howto'); });
  $('#howBack').addEventListener('click', () => { SFX.click(); showScreen(G.mode === 'paused' ? '#pause' : '#title'); });
  $('#pauseBtn').addEventListener('click', () => { SFX.click(); pauseGame(); });
  $('#resumeBtn').addEventListener('click', () => { SFX.click(); resumeGame(); });
  $('#quitBtn').addEventListener('click', () => { SFX.click(); toTitle(); });
  $('#nextBtn').addEventListener('click', () => { SFX.click(); if (G.passed) G.day++; startDay(); });
  $('#menuBtn').addEventListener('click', () => { SFX.click(); toTitle(); });
  $('#tossBtn').addEventListener('click', () => actToss());
  const muteBtn = $('#muteBtn');
  const syncMute = () => (muteBtn.textContent = muted ? '🔇' : '🔊');
  syncMute();
  muteBtn.addEventListener('click', () => { muted = !muted; localStorage.setItem('momomia_muted', muted ? '1' : '0'); syncMute(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });

  // ---------------------------------------------------------------- main loop
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    G.time += dt;
    const playing = G.mode === 'playing';

    if (G.mode !== 'paused') {
      updateTweens(dt);
      updateCustomers(dt, playing);
      updateSteam(dt);
      // ambient steam from steamers and far stalls
      for (const k of MOMO_KEYS) if (Math.random() < dt * 2.2) emitSteam(PROPS.steamers[k].position.clone().add(V(0, 0.65, 0)), 1);
      for (const e of emitters) if (Math.random() < dt * 1.5) emitSteam(e.pos, 1);
      if (G.plate.group && G.plate.plated && Math.random() < dt * 1.5) emitSteam(G.plate.group.position.clone().add(V(0, 0.12, 0)), 1);
      if (G.plate.held && Math.random() < dt * 3) emitSteam(G.plate.held.position.clone().add(V(0, 0.08, 0)), 1);
      // held momos bob
      if (G.plate.held) G.plate.held.position.y = LAYOUT.prep.y + 0.42 + Math.sin(G.time * 4) * 0.02;
      swingers.forEach((s) => (s.rotation.z = Math.sin(G.time * 1.3 + s.userData.swing) * 0.04));
      mascot.rotation.y = Math.sin(G.time * 0.9) * 0.25;
      mascot.position.y = 4.38 + Math.abs(Math.sin(G.time * 2.2)) * 0.08;
    }
    if (playing) {
      G.timeLeft -= dt;
      if (G.timeLeft > 0) {
        G.spawnTimer -= dt;
        const waitingCount = G.customers.filter((c) => c.state !== 'leaving').length;
        if (G.spawnTimer <= 0) {
          if (waitingCount < 3) spawnCustomer();
          G.spawnTimer = Math.max(3.5, rand(7, 11) - G.day * 0.9) * (waitingCount === 0 ? 0.4 : 1);
        }
      } else {
        const remaining = G.customers.some((c) => c.state === 'waiting' || c.state === 'receiving' || (c.state === 'walk' && G.slots[c.slot] === c));
        if (!remaining && !G.busy) endDay();
      }
      updateTopbar();
      updateHud();
      updateTickets();
    }
    updateHover(dt);
    updateFloaters(dt);
    updateMusic(dt);
    updateCamera(dt);
    renderer.render(scene, camera);
  }

  // ---------------------------------------------------------------- boot
  function boot() {
    buildGeometry();
    buildMaterials();
    buildLights();
    buildWorld();
    buildLogo();
    G.mode = 'title';
    G.camDir = 0;
    $('#loading').classList.add('hidden');
    showScreen('#title');
    requestAnimationFrame(frame);
    // debug hooks for automated testing
    window.__momo = { G, actSteamer, actPlates, actSauce, actServe, actToss, spawnCustomer, startDay, endDay };
  }
  const fontReady = (document.fonts && document.fonts.load) ? Promise.race([
    Promise.all([document.fonts.load("700 64px 'Fredoka'"), document.fonts.load("600 32px 'Fredoka'")]),
    new Promise((r) => setTimeout(r, 2500)),
  ]) : Promise.resolve();
  fontReady.then(boot, boot);
})();
