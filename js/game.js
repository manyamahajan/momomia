/* =========================================================================
   MOMO MIA — a cosy 3D Indian street-food stall game
   Style: storybook diorama (soft rounded 3D, warm cream/orange palette,
   hand-painted textures, glowing lanterns on a floating chunk of street).
   Title screen = diorama view. Gameplay = behind the counter, serving.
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
  let seed = 11;
  const srand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---------------------------------------------------------------- game data
  const FOODS = {
    veg:        { name: 'Veg Momos',     short: 'Veg',     count: '×5', price: 30, color: 0xe9f2cc, css: '#e9f2cc', tag: '#4f9a35', kind: 'momo', shape: 'round' },
    paneer:     { name: 'Paneer Momos',  short: 'Paneer',  count: '×5', price: 50, color: 0xfff0c2, css: '#fff0c2', tag: '#e39a1f', kind: 'momo', shape: 'crescent' },
    chicken:    { name: 'Chicken Momos', short: 'Chicken', count: '×5', price: 40, color: 0xf2cfae, css: '#f2cfae', tag: '#cf3f25', kind: 'momo', shape: 'round' },
    springroll: { name: 'Spring Rolls',  short: 'Spring Rolls', count: '×3', price: 40, color: 0xe0a046, css: '#e5a64a', tag: '#c8781e', kind: 'roll' },
    noodles:    { name: 'Hakka Noodles', short: 'Noodles', count: '', price: 60, color: 0xf2cf6a, css: '#f2cf6a', tag: '#8a5a38', kind: 'noodles' },
  };
  const FOOD_KEYS = Object.keys(FOODS);
  const STEAMER_KEYS = ['veg', 'paneer', 'chicken'];
  const SAUCES = {
    red:  { name: 'Spicy Red Chutney', short: 'Spicy Red', color: 0xd9361f, css: '#d9361f' },
    mayo: { name: 'Creamy Mayo',       short: 'Mayo',      color: 0xfbf2d6, css: '#fbf1d2' },
    mint: { name: 'Mint Chutney',      short: 'Mint',      color: 0x5aaa3c, css: '#5aaa3c' },
  };
  const SAUCE_KEYS = Object.keys(SAUCES);
  const NAMES = ['Priya', 'Arjun', 'Meera', 'Kabir', 'Ananya', 'Rohan', 'Zoya', 'Dev', 'Ishaan', 'Tara',
    'Neha', 'Vikram', 'Sana', 'Aditya', 'Riya', 'Kunal', 'Pooja', 'Aarav', 'Diya', 'Sameer', 'Nisha', 'Tenzin', 'Pema', 'Karan'];

  // The player stands behind the counter looking toward +z, so screen-left is +x.
  const COUNTER_Y = 1.19;
  const LAYOUT = {
    food: {
      veg: V(2.78, COUNTER_Y, -0.7), paneer: V(2.22, COUNTER_Y, -0.7), chicken: V(1.66, COUNTER_Y, -0.7),
      springroll: V(1.02, COUNTER_Y, -0.7), noodles: V(0.32, COUNTER_Y, -0.7),
    },
    plates: V(-0.42, COUNTER_Y, -0.74),
    prep: V(-1.14, COUNTER_Y, -0.55),
    sauces: { red: V(-1.86, COUNTER_Y, -0.74), mayo: V(-2.34, COUNTER_Y, -0.74), mint: V(-2.82, COUNTER_Y, -0.74) },
  };
  const SLOT_X = [1.8, 0, -1.8]; // screen left → right from behind the counter
  const SLOT_Z = 1.2;
  const STREET_Z = 2.9;
  const EDGE_X = 7.4;           // where people appear / disappear on the diorama
  const CUST_SCALE = 1.12;
  const DAY_LENGTH = 120;
  const MOMO_LOCAL = [V(0.13, 0, -0.07), V(0.13, 0, 0.09), V(0.0, 0, -0.12), V(0.0, 0, 0.12), V(0.05, 0.075, 0.01)];
  const ROLL_LOCAL = [V(0.17, 0.045, 0), V(0.06, 0.045, 0), V(0.115, 0.13, 0)];
  const NOODLE_LOCAL = [V(0.07, 0.005, 0)];
  const pieceLayout = (type) => ({ momo: MOMO_LOCAL, roll: ROLL_LOCAL, noodles: NOODLE_LOCAL })[FOODS[type].kind];
  const SAUCE_LOCAL = [V(-0.15, 0.012, -0.07), V(-0.15, 0.012, 0.09)];

  // ---------------------------------------------------------------- renderer
  THREE.ColorManagement.legacyMode = false;
  const canvas = $('#c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1f1b2e);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);

  const CAM = { povFov: 60, titleFov: 22, titleDist: 34 };
  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // gameplay: keep the whole counter in view horizontally
    const hfov = 96 * Math.PI / 180;
    CAM.povFov = clamp(2 * Math.atan(Math.tan(hfov / 2) / camera.aspect) * 180 / Math.PI, 52, 88);
    // title: fit the diorama (≈17 units wide) in a narrow-lens view
    const tHalf = Math.atan(Math.tan(CAM.titleFov * Math.PI / 360) * camera.aspect);
    CAM.titleDist = 1.12 * Math.max(30, 9.2 / Math.tan(tHalf), 6.5 / Math.tan(CAM.titleFov * Math.PI / 360));
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  // ---------------------------------------------------------------- materials & mesh helpers
  const mat = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.85, metalness: 0 }, o || {}));
  const basic = (c, o) => new THREE.MeshBasicMaterial(Object.assign({ color: c }, o || {}));
  function M(geo, m, p) {
    p = p || {};
    const o = new THREE.Mesh(geo, m);
    if (p.pos) o.position.set(p.pos[0], p.pos[1], p.pos[2]);
    if (p.rot) o.rotation.set(p.rot[0], p.rot[1], p.rot[2]);
    if (p.scale !== undefined) { if (Array.isArray(p.scale)) o.scale.set(p.scale[0], p.scale[1], p.scale[2]); else o.scale.setScalar(p.scale); }
    o.castShadow = p.cast !== false;
    o.receiveShadow = p.recv !== false;
    (p.parent || scene).add(o);
    return o;
  }
  // chunky box with every edge softly rounded
  function rbox(w, h, d, r) {
    r = Math.min(r === undefined ? 0.06 : r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
    const c = Math.min(r, (w - 2 * r) / 2 - 0.001, (h - 2 * r) / 2 - 0.001);
    const W = w / 2 - r, H = h / 2 - r;
    const s = new THREE.Shape();
    if (c > 0.002) {
      s.moveTo(-W + c, -H); s.lineTo(W - c, -H); s.absarc(W - c, -H + c, c, -Math.PI / 2, 0);
      s.lineTo(W, H - c); s.absarc(W - c, H - c, c, 0, Math.PI / 2);
      s.lineTo(-W + c, H); s.absarc(-W + c, H - c, c, Math.PI / 2, Math.PI);
      s.lineTo(-W, -H + c); s.absarc(-W + c, -H + c, c, Math.PI, Math.PI * 1.5);
    } else { s.moveTo(-W, -H); s.lineTo(W, -H); s.lineTo(W, H); s.lineTo(-W, H); }
    const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 3, curveSegments: 5 });
    g.translate(0, 0, -(d - 2 * r) / 2);
    g.computeVertexNormals();
    return g;
  }

  // ---------------------------------------------------------------- canvas textures
  const FONT = "'Fredoka', 'Baloo 2', system-ui, sans-serif";
  function canvasTex(w, h, draw, rep) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
    return t;
  }
  // gouache-like speckle so flat colours feel hand painted
  const paintCache = {};
  function painted(base, amt) {
    const k = base + (amt || 18);
    if (paintCache[k]) return paintCache[k];
    const w = 128;
    return (paintCache[k] = canvasTex(w, w, (x) => {
      x.fillStyle = base; x.fillRect(0, 0, w, w);
      for (let i = 0; i < 900; i++) {
        const v = (srand() - 0.5) * (amt || 18);
        x.fillStyle = v > 0 ? `rgba(255,240,220,${v / 255 * 2.2})` : `rgba(0,0,20,${-v / 255 * 2.2})`;
        x.fillRect(srand() * w, srand() * w, 2 + srand() * 6, 1 + srand() * 3);
      }
    }, [1, 1]));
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
  function doodle(x, cx, cy, s, fill) {
    x.save(); x.translate(cx, cy); x.scale(s, s);
    x.fillStyle = fill || '#fff6e6'; x.strokeStyle = '#4a2a1c'; x.lineWidth = 5; x.lineJoin = 'round';
    x.beginPath(); x.moveTo(-34, 22); x.bezierCurveTo(-38, -6, -12, -26, 0, -32); x.bezierCurveTo(12, -26, 38, -6, 34, 22); x.quadraticCurveTo(0, 30, -34, 22); x.fill(); x.stroke();
    x.lineWidth = 3; [[-10, -12], [0, -10], [10, -12]].forEach(([a, b]) => { x.beginPath(); x.moveTo(0, -32); x.lineTo(a, b); x.stroke(); });
    x.fillStyle = '#4a2a1c'; x.beginPath(); x.arc(-11, 6, 4, 0, TAU); x.arc(11, 6, 4, 0, TAU); x.fill();
    x.beginPath(); x.arc(0, 10, 6, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke();
    x.fillStyle = 'rgba(255,120,120,.6)'; x.beginPath(); x.arc(-20, 13, 5, 0, TAU); x.arc(20, 13, 5, 0, TAU); x.fill();
    x.restore();
  }
  function signTex(text, w, h, bg, fg, size, doodles) {
    return canvasTex(w, h, (x) => {
      rr(x, 8, 8, w - 16, h - 16, Math.min(26, h / 4)); x.fillStyle = bg; x.fill();
      x.lineWidth = Math.max(6, h / 24); x.strokeStyle = '#4a2a1c'; x.stroke();
      x.font = `700 ${size}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
      x.lineWidth = size * 0.16; x.strokeStyle = '#4a2a1c'; x.strokeText(text, w / 2, h / 2 + 4);
      x.fillStyle = fg; x.fillText(text, w / 2, h / 2 + 4);
      if (doodles) { doodle(x, h * 0.55, h / 2 + 4, h / 120); doodle(x, w - h * 0.55, h / 2 + 4, h / 120, '#fff0c2'); }
    });
  }
  // a rounded board with a printed face (texture on a plane so UVs are clean)
  function labelBox(w, h, d, t, back, p) {
    const g = new THREE.Group();
    if (p.pos) g.position.set(p.pos[0], p.pos[1], p.pos[2]);
    if (p.rot) g.rotation.set(p.rot[0], p.rot[1], p.rot[2]);
    (p.parent || scene).add(g);
    M(rbox(w, h, d, Math.min(0.05, d / 2.2)), mat(back), { parent: g });
    M(new THREE.PlaneGeometry(w * 0.96, h * 0.92), mat(0xffffff, { map: t, roughness: 0.9 }), { parent: g, pos: [0, 0, d / 2 + 0.003], cast: false });
    if (p.both) M(new THREE.PlaneGeometry(w * 0.96, h * 0.92), mat(0xffffff, { map: t, roughness: 0.9 }), { parent: g, pos: [0, 0, -d / 2 - 0.003], rot: [0, Math.PI, 0], cast: false });
    return g;
  }

  // ---------------------------------------------------------------- palette
  const C = {
    cream: 0xfbeed3, creamD: 0xead6b0, orange: 0xee8a32, orangeD: 0xc8642a, wood: 0x6b4026, woodL: 0xa86b3e,
    grass: 0x98ad48, grassD: 0x7a9638, earth: 0x5a3a2a, metal: 0xc9d5d9, red: 0xd9482a,
  };
  const MAT = {};
  function buildMaterials() {
    MAT.wood = mat(C.wood, { map: painted('#6b4026', 26) });
    MAT.cream = mat(C.cream, { map: painted('#fbeed3', 16) });
    MAT.metal = mat(0xd6e0e4, { roughness: 0.28, metalness: 0.85 });
    MAT.metalD = mat(0x9aaab0, { roughness: 0.35, metalness: 0.8 });
    MAT.wok = mat(0x2b2626, { roughness: 0.35, metalness: 0.7, side: THREE.DoubleSide });
    MAT.roll = mat(0xffffff, { map: painted('#d9973c', 50), roughness: 0.55 });
    MAT.noodle = mat(0xf0c95c, { roughness: 0.5 });
    MAT.stove = mat(0x2e2a2a);
    MAT.paper = mat(0xfffaf0, { side: THREE.DoubleSide, roughness: 0.95 });
    MAT.bowl = mat(0xd6e0e4, { side: THREE.DoubleSide, metalness: 0.85, roughness: 0.25 });
    MAT.eye = mat(0x1e1410, { roughness: 0.3 });
    MAT.mouth = mat(0x5a2318);
    MAT.mouthO = mat(0x7a2a20);
    MAT.blush = mat(0xff8f8f, { transparent: true, opacity: 0.55, depthWrite: false });
    MAT.green = mat(0x4f9a35);
    MAT.orangeSpeck = mat(0xd9692b);
    MAT.hit = new THREE.MeshBasicMaterial({ visible: false });
    STEAMER_KEYS.forEach((k) => (MAT['momo_' + k] = mat(FOODS[k].color, { roughness: 0.6 })));
    SAUCE_KEYS.forEach((k) => (MAT['sauce_' + k] = mat(SAUCES[k].color, { roughness: 0.35 })));
  }

  // ---------------------------------------------------------------- shared geometry
  const GEO = {};
  function buildGeometry() {
    // round pleated momo
    const pts = [new THREE.Vector2(0, 0)];
    for (let i = 0; i <= 22; i++) {
      const t = i / 22, k = (t - 0.3) / (t < 0.3 ? 0.42 : 0.7);
      pts.push(new THREE.Vector2(Math.max(0.135 * Math.sqrt(Math.max(0, 1 - k * k)), 0.01), 0.2 * t));
    }
    pts.push(new THREE.Vector2(0, 0.205));
    const round = new THREE.LatheGeometry(pts, 40);
    const p = round.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const s = smooth(0.32, 0.95, y / 0.2);
      let a = Math.atan2(z, x);
      const r = Math.hypot(x, z) * (1 + 0.12 * s * Math.sin(a * 9));
      a += s * 0.55;
      p.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r);
    }
    round.computeVertexNormals();
    GEO.roundMomo = round;

    // crescent momo (paneer)
    const cres = new THREE.SphereGeometry(0.13, 36, 18);
    const cp = cres.attributes.position;
    for (let i = 0; i < cp.count; i++) {
      let x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i);
      x *= 1.5; z *= 0.78;
      y = y < 0 ? y * 0.32 : y * 0.95;
      z += 2.2 * x * x - 0.04;
      y += 0.014 * smooth(0.07, 0.12, y) * Math.sin(x * 75);
      cp.setXYZ(i, x, y + 0.042, z);
    }
    cres.computeVertexNormals();
    GEO.crescentMomo = cres;

    // fluted paper plate
    const pp = [[0, 0], [0.2, 0], [0.225, 0.006], [0.265, 0.03], [0.3, 0.042], [0.305, 0.04], [0.3, 0.036], [0.262, 0.024], [0.22, 0.003], [0, 0.003]]
      .map((a) => new THREE.Vector2(a[0], a[1]));
    const plate = new THREE.LatheGeometry(pp, 56);
    const pl = plate.attributes.position;
    for (let i = 0; i < pl.count; i++) {
      const x = pl.getX(i), y = pl.getY(i), z = pl.getZ(i), r = Math.hypot(x, z);
      if (r > 0.215) {
        const a = Math.atan2(z, x), f = Math.sin(a * 40) * smooth(0.215, 0.3, r);
        pl.setXYZ(i, Math.cos(a) * r * (1 + 0.012 * f), y + 0.004 * f, Math.sin(a) * r * (1 + 0.012 * f));
      }
    }
    plate.computeVertexNormals();
    GEO.plate = plate;

    const bp = [[0, 0], [0.12, 0], [0.16, 0.03], [0.19, 0.08], [0.2, 0.11], [0.19, 0.11], [0.18, 0.08], [0.15, 0.035], [0.11, 0.012], [0, 0.012]]
      .map((a) => new THREE.Vector2(a[0], a[1]));
    GEO.bowl = new THREE.LatheGeometry(bp, 32);

    // chibi body parts
    GEO.leg = new THREE.CapsuleGeometry(0.08, 0.12, 4, 8);
    GEO.torso = new THREE.CapsuleGeometry(0.22, 0.18, 6, 14);
    GEO.arm = new THREE.CapsuleGeometry(0.065, 0.14, 4, 8);
    GEO.hand = new THREE.SphereGeometry(0.07, 10, 8);
    GEO.head = new THREE.SphereGeometry(0.42, 28, 20);
    GEO.hairCap = new THREE.SphereGeometry(0.45, 28, 14, 0, TAU, 0, Math.PI * 0.5);
    GEO.eye = new THREE.CapsuleGeometry(0.03, 0.04, 4, 8);
    GEO.blush = new THREE.CircleGeometry(0.055, 14);
    GEO.mouth = new THREE.TorusGeometry(0.04, 0.012, 6, 12, Math.PI);
    GEO.mouthO = new THREE.SphereGeometry(0.035, 10, 8);
    GEO.sphere = new THREE.SphereGeometry(1, 20, 14);
    GEO.speck = new THREE.SphereGeometry(0.012, 6, 4);
    GEO.dollop = new THREE.SphereGeometry(0.06, 18, 10);
    GEO.dollopTip = new THREE.ConeGeometry(0.03, 0.05, 10);
    // spring roll: chunky capsule lying along z, with crimped ends
    GEO.roll = new THREE.CapsuleGeometry(0.048, 0.2, 6, 14);
    GEO.roll.rotateX(Math.PI / 2);
    // noodles: a tangle of tubes merged into one geometry
    const tubes = [];
    for (let i = 0; i < 26; i++) {
      const pts = [];
      const a0 = srand() * TAU, r0 = 0.03 + srand() * 0.1;
      for (let k = 0; k < 7; k++) {
        const a = a0 + k * (0.9 + srand() * 0.6), r = r0 + Math.sin(k * 1.7 + i) * 0.04;
        pts.push(V(Math.cos(a) * r, 0.015 + Math.max(0, 0.11 - r * 0.7) * (k / 6) + srand() * 0.04, Math.sin(a) * r));
      }
      tubes.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.009, 5, false));
    }
    GEO.noodles = mergeGeos(tubes);
    GEO.bit = new THREE.BoxGeometry(0.035, 0.012, 0.02);
  }
  function mergeGeos(list) {
    const pos = [], nor = [];
    list.forEach((g) => {
      const n = g.index ? g.toNonIndexed() : g;
      pos.push(...n.attributes.position.array);
      nor.push(...n.attributes.normal.array);
    });
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    return out;
  }
  // one serving piece of any food (momo / spring roll / noodle pile)
  function makePiece(type, i) {
    const k = FOODS[type].kind;
    if (k === 'momo') { const m = makeMomo(type, i === 4); m.rotation.y = i === 4 ? Math.PI : rand(0, TAU); return m; }
    const g = new THREE.Group();
    if (k === 'roll') {
      M(GEO.roll, MAT.roll, { parent: g });
      [-1, 1].forEach((s) => M(new THREE.TorusGeometry(0.036, 0.012, 6, 12), MAT.roll, { parent: g, pos: [0, 0, s * 0.13] }));
      g.rotation.y = rand(-0.12, 0.12);
      if (i === 2) {
        [-1, 1].forEach((s) => M(new THREE.SphereGeometry(0.008, 6, 4), MAT.eye, { parent: g, pos: [s * 0.022, 0.03, 0.15], cast: false }));
        g.rotation.y = 0;
      }
      return g;
    }
    // noodles
    M(GEO.noodles, MAT.noodle, { parent: g, scale: [1.25, 1.1, 1.25] });
    const bits = [0x5aaa3c, 0xe8742a, 0xd9361f, 0x5aaa3c, 0xe8742a, 0x8fcf5a];
    bits.forEach((c, j) => M(GEO.bit, mat(c), { parent: g, pos: [Math.cos(j * 1.1) * 0.08, 0.07 + (j % 3) * 0.025, Math.sin(j * 1.1) * 0.08], rot: [rand(0, 3), rand(0, 3), 0] }));
    M(new THREE.CylinderGeometry(0.005, 0.005, 0.05, 4), mat(0x5aaa3c), { parent: g, pos: [0, 0.15, 0], rot: [0.3, 0, 0.2] });
    return g;
  }

  function makeMomo(type, face) {
    const def = FOODS[type];
    const g = new THREE.Group();
    const m = M(def.shape === 'crescent' ? GEO.crescentMomo : GEO.roundMomo, MAT['momo_' + type], { parent: g });
    if (type === 'veg') {
      for (let i = 0; i < 4; i++) { const a = i * 1.7 + 0.4; M(GEO.speck, MAT.green, { pos: [Math.cos(a) * 0.112, 0.06 + (i % 2) * 0.03, Math.sin(a) * 0.112], cast: false, parent: g }); }
    } else if (type === 'chicken') {
      m.scale.set(1.06, 0.98, 1.06);
      for (let i = 0; i < 3; i++) { const a = i * 2.1 + 1; M(GEO.speck, MAT.orangeSpeck, { pos: [Math.cos(a) * 0.118, 0.07, Math.sin(a) * 0.118], cast: false, parent: g }); }
    }
    if (face) {
      [-1, 1].forEach((k) => {
        M(new THREE.SphereGeometry(0.014, 8, 6), MAT.eye, { parent: g, pos: [k * 0.035, 0.07, 0.115], cast: false });
        M(new THREE.CircleGeometry(0.018, 10), MAT.blush, { parent: g, pos: [k * 0.07, 0.055, 0.112], rot: [0, k * 0.5, 0], cast: false });
      });
    }
    g.scale.setScalar(0.8);
    return g;
  }

  // ---------------------------------------------------------------- glow & steam sprites
  let glowTex, steamTex;
  function glow(pos, color, size, light, parent) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.8 }));
    s.position.copy(pos); s.scale.setScalar(size); s.raycast = () => {};
    (parent || scene).add(s);
    if (light) { const pl = new THREE.PointLight(color, light, 6, 1.6); pl.position.copy(pos); (parent || scene).add(pl); }
    return s;
  }
  const steam = [];
  function steamPool() {
    for (let i = 0; i < 110; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, transparent: true, opacity: 0, depthWrite: false }));
      s.visible = false; s.raycast = () => {}; s.userData = { alive: false };
      scene.add(s); steam.push(s);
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
      d.op = big ? 0.5 : rand(0.25, 0.4);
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

  // ---------------------------------------------------------------- lights
  function buildLights() {
    // soft image-based light: a dusky sky dome with warm lantern glows, baked into reflections
    const pm = new THREE.PMREMGenerator(renderer);
    const es = new THREE.Scene();
    const skyT = canvasTex(16, 256, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#3a3466'); g.addColorStop(0.45, '#6a5a8a'); g.addColorStop(0.55, '#b0805a'); g.addColorStop(1, '#4a3428');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    });
    es.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide })));
    [[6, 4, 8, 0xffb060], [-7, 5, 4, 0xffd090], [0, 9, -6, 0xffe0b0], [-4, 3, -9, 0xff9050]].forEach(([x, y, z, c]) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(1.6, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(2.2) }));
      b.position.set(x, y, z); es.add(b);
    });
    scene.environment = pm.fromScene(es, 0.04).texture;
    scene.add(new THREE.HemisphereLight(0xb4bcff, 0x6b5040, 0.32));
    // warm stall light spilling forward onto customers' faces
    const spill = new THREE.DirectionalLight(0xffd2a0, 0.55);
    spill.position.set(0.5, 5, -7); spill.target.position.set(0, 1, 2);
    scene.add(spill, spill.target);
    // cool rim light from the street side so silhouettes pop
    const rim = new THREE.DirectionalLight(0x8fa8ff, 0.45);
    rim.position.set(4, 6, 12);
    scene.add(rim);
    const sun = new THREE.DirectionalLight(0xffe6c8, 1.0);
    sun.position.set(-6, 12, 8);
    sun.target.position.set(0, 0, 0);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.radius = 4;
    Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 45 });
    sun.shadow.mapSize.set(4096, 4096);
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.03;
    scene.add(sun, sun.target);
  }

  // ---------------------------------------------------------------- world
  const interactives = [];
  const PROPS = { food: {}, sauces: {}, plates: null, prepRing: null };
  let opposite;
  const swingers = [];
  const emitters = [];
  let mascot, vendor;

  function buildWorld() {
    glowTex = canvasTex(64, 64, (x) => {
      const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    });
    steamTex = canvasTex(64, 64, (x) => {
      const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.6, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    });
    steamPool();
    buildBase();
    buildStall();
    buildCounterProps();
    buildStreet();
  }

  function buildBase() {
    const tiles = canvasTex(256, 256, (x) => {
      x.fillStyle = '#6e665c'; x.fillRect(0, 0, 256, 256);
      const cols = ['#a9a294', '#9d9586', '#b3ab9b', '#958d7e'];
      for (let r = 0; r < 4; r++) for (let c = -1; c < 4; c++) { x.fillStyle = cols[(r * 3 + c + 8) % 4]; rr(x, c * 64 + (r % 2) * 32 + 3, r * 64 + 3, 58, 58, 8); x.fill(); }
    }, [8, 3]);
    M(rbox(17, 1.2, 12.6, 0.25), mat(C.earth, { map: painted('#5a3a2a', 30) }), { pos: [0, -0.62, 1.4] });
    M(rbox(17.2, 0.22, 12.8, 0.1), mat(C.grass, { map: painted('#98ad48', 30) }), { pos: [0, -0.06, 1.4] });
    M(new THREE.PlaneGeometry(15.6, 4.2), mat(0xffffff, { map: tiles }), { rot: [-Math.PI / 2, 0, 0], pos: [0, 0.06, 2.35], cast: false });
    // grass tufts & flowers around the edges
    for (let i = 0; i < 70; i++) {
      const x = rand(-8.2, 8.2), z = rand(-4.6, 7.4);
      if ((z > 0.15 && z < 4.55) || (Math.abs(x) < 3.9 && z < 0.4) || z > 5.2) continue;
      M(new THREE.ConeGeometry(0.09, 0.28, 5), mat(srand() < 0.5 ? C.grassD : 0x9fd05a), { pos: [x, 0.18, z], rot: [rand(-0.3, 0.3), 0, rand(-0.3, 0.3)] });
      if (srand() < 0.25) M(new THREE.SphereGeometry(0.07, 8, 6), mat(srand() < 0.5 ? 0xfff6e6 : 0xf6a6b8), { pos: [x + 0.1, 0.12, z + 0.1] });
    }
  }

  function buildStall() {
    const stall = new THREE.Group();
    scene.add(stall);
    const P = { parent: stall };
    // vendor platform
    const planks = canvasTex(256, 64, (x) => {
      for (let i = 0; i < 8; i++) { x.fillStyle = ['#a86b3e', '#b5774a', '#9c6237'][i % 3]; x.fillRect(i * 32, 0, 32, 64); x.fillStyle = 'rgba(60,30,15,.5)'; x.fillRect(i * 32 + 30, 0, 2, 64); }
    }, [3, 1]);
    M(rbox(7.4, 0.3, 3.6, 0.08), mat(C.woodL, { map: planks }), { ...P, pos: [0, 0.15, -2.3] });
    // half-timbered back wall
    M(rbox(6.8, 3.2, 0.3, 0.06), MAT.cream, { ...P, pos: [0, 1.9, -3.95] });
    [[-3.25, 1.9, 0.26, 3.4], [3.25, 1.9, 0.26, 3.4], [0, 3.45, 6.9, 0.26], [0, 0.42, 6.9, 0.22], [-1.1, 1.9, 0.18, 3.2], [1.1, 1.9, 0.18, 3.2]]
      .forEach(([x, y, w, h]) => M(rbox(w, h, 0.38, 0.05), MAT.wood, { ...P, pos: [x, y, -3.9] }));
    // shelves
    M(rbox(1.8, 0.1, 0.45, 0.03), MAT.wood, { ...P, pos: [-2.2, 2.2, -3.6] });
    [0xd9482a, 0x6cbf4a, 0xf2b33d].forEach((c, i) => {
      M(new THREE.CylinderGeometry(0.15, 0.15, 0.36, 14), mat(0xe8f2f4, { transparent: true, opacity: 0.55, roughness: 0.2 }), { ...P, pos: [-2.75 + i * 0.5, 2.45, -3.6] });
      M(new THREE.CylinderGeometry(0.13, 0.13, 0.24, 14), mat(c), { ...P, pos: [-2.75 + i * 0.5, 2.4, -3.6] });
      M(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 14), MAT.wood, { ...P, pos: [-2.75 + i * 0.5, 2.65, -3.6] });
    });
    M(rbox(1.8, 0.1, 0.45, 0.03), MAT.wood, { ...P, pos: [2.2, 2.2, -3.6] });
    for (let k = 0; k < 3; k++) M(rbox(0.6, 0.18, 0.4, 0.03), mat(0xfdf6e8), { ...P, pos: [1.7, 2.35 + k * 0.19, -3.6] });
    M(new THREE.CylinderGeometry(0.18, 0.13, 0.28, 12), mat(0x4f8fd6), { ...P, pos: [2.65, 2.4, -3.6] });
    for (let i = 0; i < 5; i++) M(new THREE.SphereGeometry(0.14, 10, 8), mat(0x5aa83a), { ...P, pos: [2.65 + Math.cos(i * 1.3) * 0.12, 2.65 + (i % 2) * 0.1, -3.6 + Math.sin(i * 1.3) * 0.12], scale: [1, 0.7, 1] });
    // front posts
    [-3.5, 3.5].forEach((x) => M(rbox(0.26, 2.0, 0.26, 0.06), MAT.wood, { ...P, pos: [x, 1.1, -0.15] }));
    // striped scalloped awning
    const aw = new THREE.Group();
    aw.position.set(0, 3.75, -2.75); aw.rotation.x = 0.38; stall.add(aw);
    for (let i = 0; i < 9; i++) {
      const col = i % 2 ? C.cream : C.orange;
      M(rbox(0.82, 0.08, 2.4, 0.03), mat(col, { map: painted(i % 2 ? '#fbeed3' : '#ee8a32', 18) }), { parent: aw, pos: [-3.28 + i * 0.82, 0, 0] });
      M(new THREE.CylinderGeometry(0.41, 0.41, 0.08, 16, 1, false, 0, Math.PI), mat(col), { parent: aw, pos: [-3.28 + i * 0.82, 0, 1.2], rot: [0, Math.PI / 2, 0], scale: [1, 1, 0.6] });
    }
    // sign + mascot
    labelBox(4.4, 1.0, 0.16, signTex('MOMO MIA', 1024, 240, '#ee8a32', '#fff6e6', 140, true), C.orangeD, { ...P, pos: [0, 4.35, -3.7] });
    mascot = new THREE.Group();
    const mm = makeMomo('veg', true);
    mm.scale.setScalar(3.2);
    mascot.add(mm);
    mascot.position.set(2.55, 4.85, -3.65);
    stall.add(mascot);
    // counter
    M(rbox(6.6, 1.05, 1.1, 0.07), mat(C.orange, { map: painted('#ee8a32', 22) }), { ...P, pos: [0, 0.55, -0.55] });
    M(new THREE.PlaneGeometry(4.2, 0.82), mat(0xffffff, { map: signTex('Momo Mia', 1024, 200, '#fbeed3', '#e2621f', 120, true) }), { ...P, pos: [0, 0.55, 0.012], cast: false });
    const top = canvasTex(512, 128, (x) => {
      for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#e0a463' : '#e8ae6e'; x.fillRect(0, i * 32, 512, 31); x.fillStyle = 'rgba(110,60,25,.45)'; x.fillRect(0, i * 32 + 31, 512, 1); }
    });
    M(rbox(6.9, 0.14, 1.35, 0.05), mat(0xffffff, { map: top }), { ...P, pos: [0, 1.12, -0.55] });
    // vendor-side cabinet (what you see under the counter while serving)
    const cab = canvasTex(1024, 160, (x, w, h) => {
      x.fillStyle = '#8a5434'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 6; i++) {
        const X = 14 + i * 168;
        rr(x, X, 14, 154, h - 28, 10); x.fillStyle = i % 2 ? '#a8693f' : '#9e6239'; x.fill();
        x.strokeStyle = '#5a3424'; x.lineWidth = 5; x.stroke();
        x.fillStyle = '#f2c14e'; x.beginPath(); x.arc(X + (i % 2 ? 20 : 134), h / 2, 7, 0, TAU); x.fill();
        x.strokeStyle = 'rgba(255,220,170,.18)'; x.lineWidth = 3;
        for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(X + 10, 34 + k * 24); x.lineTo(X + 144, 30 + k * 24); x.stroke(); }
      }
    });
    M(new THREE.PlaneGeometry(6.5, 0.98), mat(0xffffff, { map: cab, roughness: 0.8 }), { ...P, pos: [0, 0.55, -1.112], rot: [0, Math.PI, 0], cast: false });
    // lanterns + hanging bulb
    lantern(-3.25, 2.75, -1.55, 0xe8402a, stall);
    lantern(3.25, 2.75, -1.55, 0xff9a3a, stall);
    M(new THREE.CylinderGeometry(0.008, 0.008, 0.6, 4), mat(0x222222), { ...P, pos: [-1.14, 3.55, -2.4], cast: false });
    M(new THREE.SphereGeometry(0.09, 12, 10), mat(0xfff0b0, { emissive: 0xffe08a, emissiveIntensity: 2 }), { ...P, pos: [-1.14, 3.22, -2.4], cast: false });
    glow(V(-1.14, 3.22, -2.4), 0xffc070, 1.4, 2.0, stall);
  }
  function lantern(x, y, z, color, parent) {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    M(new THREE.CylinderGeometry(0.01, 0.01, 0.5, 4), mat(0x222222), { parent: g, pos: [0, 0.55, 0], cast: false });
    M(new THREE.SphereGeometry(0.28, 16, 12), mat(color, { emissive: color, emissiveIntensity: 0.9 }), { parent: g, scale: [1, 1.2, 1], cast: false });
    [-1, 1].forEach((k) => M(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 12), mat(0x3a2216), { parent: g, pos: [0, k * 0.33, 0], cast: false }));
    glow(V(0, 0, 0), color, 2.2, 2.2, g);
    g.userData.swing = rand(0, TAU);
    swingers.push(g);
  }

  // ------------------------- interactive counter props
  function setInteract(obj, kind, key, hitGeo, hitPos) {
    obj.userData.interact = { kind, key };
    obj.userData.baseScale = obj.scale.x;
    obj.userData.hover = 0;
    if (hitGeo) { const h = new THREE.Mesh(hitGeo, MAT.hit); if (hitPos) h.position.copy(hitPos); obj.add(h); }
    interactives.push(obj);
  }
  // labels: one facing the vendor (−z, readable while playing) and one facing the street
  function propLabels(text, color, parent, y, zBack, zFront, w) {
    const t = signTex(text, 256, 100, '#fff6e6', color, text.length > 6 ? 42 : text.length > 5 ? 46 : 54);
    labelBox(w, w * 0.4, 0.04, t, C.creamD, { parent, pos: [0, y, zBack], rot: [0.25, Math.PI, 0] });
    labelBox(w, w * 0.4, 0.04, t, C.creamD, { parent, pos: [0, y, zFront], rot: [-0.2, 0, 0] });
  }

  function flames(g, r) {
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU;
      M(new THREE.ConeGeometry(0.025, 0.06, 6), basic(0x5fa8ff, { transparent: true, opacity: 0.85 }), { parent: g, pos: [Math.cos(a) * r, 0.1, Math.sin(a) * r], cast: false });
    }
  }
  function buildCounterProps() {
    const labels = { veg: 'VEG', paneer: 'PANEER', chicken: 'CHICKEN' };
    STEAMER_KEYS.forEach((type) => {
      const g = new THREE.Group();
      g.position.copy(LAYOUT.food[type]);
      scene.add(g);
      g.scale.setScalar(0.88);
      M(new THREE.CylinderGeometry(0.27, 0.29, 0.08, 20), MAT.stove, { parent: g, pos: [0, 0.04, 0] });
      flames(g, 0.19);
      for (let i = 0; i < 2; i++) {
        M(new THREE.CylinderGeometry(0.3, 0.3, 0.15, 24), MAT.metal, { parent: g, pos: [0, 0.16 + i * 0.16, 0] });
        M(new THREE.TorusGeometry(0.3, 0.016, 6, 24), MAT.metalD, { parent: g, pos: [0, 0.235 + i * 0.16, 0], rot: [Math.PI / 2, 0, 0] });
      }
      // a few momos sitting in the top tier (seen when the lid lifts)
      for (let i = 0; i < 5; i++) {
        const mo = makeMomo(type);
        const a = (i / 5) * TAU;
        mo.position.set(i === 4 ? 0 : Math.cos(a) * 0.15, 0.4, i === 4 ? 0 : Math.sin(a) * 0.15);
        mo.rotation.y = rand(0, TAU);
        g.add(mo);
      }
      const lid = new THREE.Group();
      lid.position.set(0, 0.4, 0);
      g.add(lid);
      M(new THREE.CylinderGeometry(0.3, 0.3, 0.15, 24), MAT.metal, { parent: lid, pos: [0, 0.08, 0] });
      M(new THREE.TorusGeometry(0.3, 0.016, 6, 24), MAT.metalD, { parent: lid, pos: [0, 0.155, 0], rot: [Math.PI / 2, 0, 0] });
      M(new THREE.SphereGeometry(0.31, 24, 10, 0, TAU, 0, Math.PI / 2), MAT.metal, { parent: lid, pos: [0, 0.155, 0], scale: [1, 0.45, 1] });
      M(new THREE.SphereGeometry(0.05, 10, 8), MAT.wood, { parent: lid, pos: [0, 0.3, 0] });
      propLabels(labels[type], FOODS[type].tag, g, 0.12, -0.38, 0.38, 0.5);
      g.userData.lid = lid;
      setInteract(g, 'food', type, new THREE.CylinderGeometry(0.36, 0.36, 0.9, 12), V(0, 0.42, 0));
      PROPS.food[type] = g;
    });

    // spring roll fry tray
    {
      const g = new THREE.Group();
      g.position.copy(LAYOUT.food.springroll);
      scene.add(g);
      M(rbox(0.52, 0.08, 0.44, 0.03), MAT.metal, { parent: g, pos: [0, 0.04, 0] });
      M(new THREE.PlaneGeometry(0.44, 0.36), mat(0xfff6e0, { roughness: 1 }), { parent: g, pos: [0, 0.085, 0], rot: [-Math.PI / 2, 0, 0.08] });
      const rolls = new THREE.Group(); g.add(rolls);
      [[-0.12, 0.13], [0, 0.13], [0.12, 0.13], [-0.06, 0.22], [0.06, 0.22]].forEach(([x, y]) => {
        const r = makePiece('springroll', 0); r.position.set(x, y - 0.0, 0); r.rotation.y = rand(-0.08, 0.08); rolls.add(r);
      });
      propLabels('ROLLS', FOODS.springroll.tag, g, 0.06, -0.3, 0.3, 0.42);
      g.userData.rolls = rolls;
      setInteract(g, 'food', 'springroll', new THREE.BoxGeometry(0.6, 0.45, 0.55), V(0, 0.18, 0));
      PROPS.food.springroll = g;
    }
    // noodle wok on a burner
    {
      const g = new THREE.Group();
      g.position.copy(LAYOUT.food.noodles);
      scene.add(g);
      M(new THREE.CylinderGeometry(0.25, 0.27, 0.08, 20), MAT.stove, { parent: g, pos: [0, 0.04, 0] });
      flames(g, 0.15);
      const wok = new THREE.Group(); wok.position.set(0, 0.2, 0); g.add(wok);
      const wp = [[0, -0.1], [0.08, -0.095], [0.17, -0.06], [0.24, 0.0], [0.27, 0.05], [0.265, 0.055], [0.235, 0.005], [0.165, -0.05], [0.08, -0.083], [0, -0.087]].map((a) => new THREE.Vector2(a[0], a[1]));
      M(new THREE.LatheGeometry(wp, 32), MAT.wok, { parent: wok });
      M(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 8), MAT.wood, { parent: wok, pos: [0, 0.04, -0.42], rot: [Math.PI / 2 - 0.25, 0, 0] });
      M(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 6), MAT.metalD, { parent: wok, pos: [0, 0.035, -0.29], rot: [Math.PI / 2, 0, 0] });
      const pile = makePiece('noodles', 0); pile.position.set(0, -0.085, 0); pile.scale.setScalar(1.25); wok.add(pile);
      propLabels('NOODLES', FOODS.noodles.tag, g, 0.1, -0.33, 0.33, 0.46);
      g.userData.wok = wok;
      setInteract(g, 'food', 'noodles', new THREE.CylinderGeometry(0.34, 0.34, 0.5, 12), V(0, 0.2, 0));
      PROPS.food.noodles = g;
    }

    // paper plate stack
    const ps = new THREE.Group();
    ps.position.copy(LAYOUT.plates);
    scene.add(ps);
    for (let i = 0; i < 9; i++) M(GEO.plate, MAT.paper, { parent: ps, pos: [rand(-0.006, 0.006), i * 0.017, rand(-0.006, 0.006)], rot: [0, i, 0] });
    propLabels('PLATES', '#8a5a38', ps, 0.05, -0.36, 0.36, 0.44);
    setInteract(ps, 'plates', 'plates', new THREE.CylinderGeometry(0.34, 0.34, 0.35, 12), V(0, 0.12, 0));
    PROPS.plates = ps;

    // prep tray + guide ring
    M(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 28), mat(0xb87a46), { pos: [LAYOUT.prep.x, COUNTER_Y + 0.015, LAYOUT.prep.z] });
    PROPS.prepRing = M(new THREE.TorusGeometry(0.4, 0.018, 6, 40), basic(0xfff1a8, { transparent: true, opacity: 0 }), { rot: [Math.PI / 2, 0, 0], pos: [LAYOUT.prep.x, COUNTER_Y + 0.04, LAYOUT.prep.z], cast: false });

    // chutney bowls
    const sl = { red: ['SPICY', '#d9361f'], mayo: ['MAYO', '#c08a2a'], mint: ['MINT', '#4f9a35'] };
    SAUCE_KEYS.forEach((k) => {
      const g = new THREE.Group();
      g.position.copy(LAYOUT.sauces[k]);
      scene.add(g);
      M(GEO.bowl, MAT.bowl, { parent: g });
      M(new THREE.CylinderGeometry(0.182, 0.15, 0.06, 24), MAT['sauce_' + k], { parent: g, pos: [0, 0.07, 0] });
      M(GEO.sphere, MAT['sauce_' + k], { parent: g, pos: [0.02, 0.095, 0.01], scale: [0.11, 0.035, 0.1] });
      const spoon = new THREE.Group();
      spoon.position.set(0.05, 0.12, 0.02);
      spoon.rotation.set(0, 0.6, -0.55);
      g.add(spoon);
      M(new THREE.CylinderGeometry(0.012, 0.012, 0.28, 6), MAT.metalD, { parent: spoon, pos: [0, 0.12, 0] });
      M(GEO.sphere, MAT.metal, { parent: spoon, pos: [0, -0.04, 0], scale: [0.045, 0.02, 0.035] });
      g.userData.spoon = spoon;
      propLabels(sl[k][0], sl[k][1], g, 0.06, -0.28, 0.3, 0.38);
      setInteract(g, 'sauce', k, new THREE.CylinderGeometry(0.24, 0.24, 0.3, 12), V(0, 0.1, 0));
      PROPS.sauces[k] = g;
    });

    // vendor (you!) — visible in the diorama, hidden once you step behind the counter
    vendor = makeCharacter({ skin: 0xc98d62, shirt: 0xee8a32, hair: 0x1a1412, style: 'band', apron: true });
    vendor.root.position.set(-0.3, 0.3, -1.85);
    vendor.root.scale.setScalar(1.15);
    setMood(vendor, 'happy');
    scene.add(vendor.root);
  }

  // ------------------------- street dressing
  function buildStreet() {
    const stool = (x, z, c) => {
      const g = new THREE.Group(); g.position.set(x, 0.05, z); g.rotation.y = rand(0, 1); scene.add(g);
      M(rbox(0.55, 0.09, 0.55, 0.04), mat(c), { parent: g, pos: [0, 0.5, 0] });
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => M(new THREE.CylinderGeometry(0.035, 0.045, 0.48, 6), mat(c), { parent: g, pos: [a * 0.2, 0.24, b * 0.2] }));
    };
    stool(-5.0, 4.75, 0xa86b3e); stool(-6.3, 4.85, 0x4f8fd6); stool(5.2, 4.75, 0xa86b3e); stool(6.5, 4.85, 0xd94a3a);
    // trash bin
    M(new THREE.CylinderGeometry(0.26, 0.22, 0.6, 16, 1, true), mat(0x5fb3a3, { side: THREE.DoubleSide }), { pos: [4.0, 0.35, -0.3] });
    // potted plant
    M(new THREE.CylinderGeometry(0.3, 0.22, 0.45, 14), mat(0xc8642a), { pos: [-4.1, 0.28, -0.5] });
    for (let i = 0; i < 6; i++) M(new THREE.SphereGeometry(0.22, 10, 8), mat(i % 2 ? 0x5aa83a : 0x6cbf4a), { pos: [-4.1 + Math.cos(i) * 0.18, 0.65 + (i % 3) * 0.1, -0.5 + Math.sin(i) * 0.18] });
    // veg crates
    [[4.5, -1.5], [4.5, -2.3]].forEach(([x, z], i) => {
      M(rbox(0.7, 0.45, 0.6, 0.04), MAT.wood, { pos: [x, 0.28, z] });
      for (let k = 0; k < 4; k++) M(new THREE.SphereGeometry(0.13, 10, 8), mat(i ? 0x9ccf6a : 0xc98a9a), { pos: [x - 0.2 + (k % 2) * 0.4, 0.55, z - 0.12 + Math.floor(k / 2) * 0.24] });
    });
    // little trees at the back corners
    [[-6.6, -3.2], [6.6, -3.4], [-7.2, -1.0]].forEach(([x, z]) => {
      M(new THREE.CylinderGeometry(0.12, 0.16, 1.4, 8), MAT.wood, { pos: [x, 0.7, z] });
      for (let i = 0; i < 5; i++) M(new THREE.SphereGeometry(rand(0.45, 0.6), 12, 10), mat(i % 2 ? 0x5f8f3a : 0x739f45), { pos: [x + Math.cos(i * 1.3) * 0.35, 1.7 + (i % 2) * 0.3, z + Math.sin(i * 1.3) * 0.3] });
    });
    // chai cart in the corner
    const cart = new THREE.Group(); cart.position.set(-6.2, 0, 1.6); cart.rotation.y = 0.5; scene.add(cart);
    M(rbox(1.3, 0.7, 0.8, 0.05), mat(0x3f8f8a, { map: painted('#3f8f8a', 20) }), { parent: cart, pos: [0, 0.6, 0] });
    [-0.45, 0.45].forEach((x) => M(new THREE.TorusGeometry(0.22, 0.05, 8, 16), mat(0x2e2a2a), { parent: cart, pos: [x, 0.24, 0.42] }));
    M(new THREE.CylinderGeometry(0.16, 0.14, 0.3, 14), MAT.metal, { parent: cart, pos: [-0.3, 1.1, 0] });
    labelBox(1.0, 0.32, 0.06, signTex('CHAI', 256, 90, '#fff6e6', '#c2461b', 60), 0xc8642a, { parent: cart, pos: [0.2, 1.2, 0], both: true });
    emitters.push({ pos: cart.localToWorld(V(-0.3, 1.3, 0)) });
    // lamp post + string lights
    M(new THREE.CylinderGeometry(0.07, 0.1, 3.8, 8), mat(0x2e2a36), { pos: [-5.0, 1.9, 0.6] });
    M(new THREE.SphereGeometry(0.2, 12, 10), mat(0xfff0b0, { emissive: 0xffd27a, emissiveIntensity: 1.5 }), { pos: [-5.0, 3.85, 0.6], cast: false });
    glow(V(-5.0, 3.85, 0.6), 0xffb347, 2.4, 1.6);
    M(new THREE.CylinderGeometry(0.07, 0.1, 3.8, 8), mat(0x2e2a36), { pos: [5.0, 1.9, 0.6] });
    M(new THREE.SphereGeometry(0.2, 12, 10), mat(0xfff0b0, { emissive: 0xffd27a, emissiveIntensity: 1.5 }), { pos: [5.0, 3.85, 0.6], cast: false });
    glow(V(5.0, 3.85, 0.6), 0xffb347, 2.4, 1.6);
    const strand = (a, b) => {
      const pts = [];
      for (let i = 0; i <= 8; i++) { const t = i / 8, p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * 0.45; pts.push(p); }
      M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.01, 4), mat(0x222222), { cast: false });
      pts.slice(1, -1).forEach((p, i) => {
        const c = [0xffd27a, 0xff9a5a, 0xfff0b0][i % 3];
        M(new THREE.SphereGeometry(0.05, 8, 6), mat(c, { emissive: c, emissiveIntensity: 1.5 }), { pos: [p.x, p.y - 0.06, p.z], cast: false });
        glow(V(p.x, p.y - 0.06, p.z), c, 0.5);
      });
    };
    buildStreetLife();
    buildOpposite();
    strand(V(-3.5, 2.1, -0.15), V(-5.0, 3.6, 0.6));
    strand(V(3.5, 2.1, -0.15), V(5.0, 3.6, 0.6));
  }

  // people eating on stools, a sleepy cat, a parked scooter, stars & moon
  const eaters = [];
  function buildStreetLife() {
    [[-5.0, 4.75, 'veg'], [5.2, 4.75, 'noodles']].forEach(([x, z, food]) => {
      const ch = makeCharacter();
      ch.root.position.set(x, 0.38, z);
      ch.root.rotation.y = Math.PI + (x < 0 ? 0.35 : -0.35);
      ch.root.scale.setScalar(1.1);
      ch.legs.forEach((l) => (l.rotation.x = -1.35));
      setMood(ch, 'happy');
      scene.add(ch.root);
      const plate = new THREE.Group(); plate.position.set(0, 0.62, 0.32); ch.root.add(plate);
      M(GEO.plate, MAT.paper, { parent: plate, scale: 0.7 });
      pieceLayout(food).forEach((lp, i) => { const m = makePiece(food, i); m.position.copy(lp).multiplyScalar(0.7); m.scale.multiplyScalar(0.7); plate.add(m); });
      ch.arms.forEach((a) => (a.rotation.x = -0.9));
      eaters.push({ ch, t: rand(0, 5) });
    });
    // sleepy cat on the veg crate
    const cat = new THREE.Group(); cat.position.set(4.5, 0.62, -2.3); cat.rotation.y = -0.6; scene.add(cat);
    const fur = mat(0xe8a35a, { map: painted('#e8a35a', 30) });
    M(GEO.sphere, fur, { parent: cat, scale: [0.24, 0.13, 0.17], pos: [0, 0.12, 0] });
    M(GEO.sphere, fur, { parent: cat, scale: 0.12, pos: [0.2, 0.15, 0.04] });
    [-1, 1].forEach((k) => M(new THREE.ConeGeometry(0.04, 0.08, 4), fur, { parent: cat, pos: [0.22, 0.27, 0.04 + k * 0.06], rot: [k * 0.3, 0, -0.2] }));
    M(new THREE.TorusGeometry(0.14, 0.03, 6, 12, Math.PI * 1.2), fur, { parent: cat, pos: [-0.18, 0.08, 0.06], rot: [Math.PI / 2, 0, 0.5] });
    [-1, 1].forEach((k) => M(new THREE.TorusGeometry(0.018, 0.006, 4, 8, Math.PI), MAT.eye, { parent: cat, pos: [0.3, 0.16, 0.04 + k * 0.045], rot: [0, Math.PI / 2, Math.PI] }));
    G.cat = cat;
    // parked scooter
    const sc = new THREE.Group(); sc.position.set(-6.9, 0.06, 3.2); sc.rotation.y = 1.3; scene.add(sc);
    const scm = mat(0x5fb3a3, { roughness: 0.35, metalness: 0.2 });
    M(rbox(0.9, 0.35, 0.36, 0.12), scm, { parent: sc, pos: [0, 0.45, 0] });
    M(rbox(0.45, 0.1, 0.32, 0.05), mat(0x3a2a22), { parent: sc, pos: [-0.12, 0.66, 0] });
    M(rbox(0.12, 0.6, 0.3, 0.05), scm, { parent: sc, pos: [0.42, 0.62, 0], rot: [0, 0, -0.25] });
    M(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 6), MAT.metalD, { parent: sc, pos: [0.5, 0.95, 0], rot: [Math.PI / 2, 0, 0] });
    [-0.35, 0.42].forEach((x) => M(new THREE.TorusGeometry(0.14, 0.055, 8, 16), mat(0x222222), { parent: sc, pos: [x, 0.17, 0] }));
    M(new THREE.SphereGeometry(0.06, 8, 6), mat(0xfff0b0, { emissive: 0xffe08a, emissiveIntensity: 1.2 }), { parent: sc, pos: [0.52, 0.8, 0], cast: false });
    // stars + moon
    const sp = [];
    for (let i = 0; i < 260; i++) {
      const a = rand(-1.2, 1.2) + Math.PI / 2, e = rand(0.15, 1.1), r = 60;
      sp.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r * 0.8 + 4, Math.sin(a) * Math.cos(e) * r * 0.9 + (srand() < 0.5 ? 10 : -30));
    }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xfff4d6, size: 0.25, sizeAttenuation: true, transparent: true, opacity: 0.85, depthWrite: false })));
    const moon = M(new THREE.SphereGeometry(2.2, 24, 16), basic(0xfff1c8), { pos: [-16, 24, 40], cast: false, recv: false });
    glow(moon.position, 0xffe7b0, 14);
  }
  function animateStreetLife(dt) {
    eaters.forEach((e) => {
      e.t += dt;
      animateBlink(e.ch, dt);
      const bite = Math.max(0, Math.sin(e.t * 1.6));
      e.ch.arms[1].rotation.x = -0.9 - bite * 1.1;
      e.ch.head.rotation.x = -0.25 + bite * 0.12;
    });
    if (G.cat) G.cat.scale.y = 1 + Math.sin(G.time * 2) * 0.04;
  }

  // shops across the street — they pop up like a storybook page when you step behind the counter
  function buildOpposite() {
    opposite = new THREE.Group();
    opposite.position.set(0, 0, 6.1);
    scene.add(opposite);
    const shops = [
      { x: -6.3, w: 3.0, h: 3.6, wall: '#f3dcb0', aw: [0xd9482a, 0xfbeed3], sign: 'CHAI', sc: '#3f8f8a' },
      { x: -3.0, w: 3.2, h: 4.3, wall: '#e9c9a0', aw: [0x4f8fd6, 0xfbeed3], sign: 'SWEETS', sc: '#c2461b' },
      { x: 0.35, w: 3.2, h: 3.8, wall: '#f6e3c0', aw: [0x5aaa3c, 0xfbeed3], sign: 'PAAN', sc: '#4f9a35' },
      { x: 3.7, w: 3.2, h: 4.5, wall: '#ecd0a8', aw: [0xf2b33d, 0xfbeed3], sign: 'BOOKS', sc: '#6a5ad0' },
      { x: 6.75, w: 2.6, h: 3.4, wall: '#f3dcb0', aw: [0xb06cc9, 0xfbeed3], sign: 'TAILOR', sc: '#b0389a' },
    ];
    shops.forEach((o, si) => {
      const g = new THREE.Group(); g.position.set(o.x, 0, 0); opposite.add(g);
      M(rbox(o.w, o.h, 1.2, 0.06), mat(0xffffff, { map: painted(o.wall, 18) }), { parent: g, pos: [0, o.h / 2, 0.2] });
      // dark timber frame on the street-facing (−z) side
      [[-o.w / 2 + 0.08, o.h / 2, 0.16, o.h], [o.w / 2 - 0.08, o.h / 2, 0.16, o.h], [0, o.h - 0.08, o.w, 0.16], [0, 2.15, o.w, 0.14]]
        .forEach(([x, y, w, h]) => M(rbox(w, h, 0.12, 0.03), MAT.wood, { parent: g, pos: [x, y, -0.42] }));
      // roof
      M(rbox(o.w + 0.3, 0.22, 1.6, 0.06), mat(si % 2 ? 0x7a4a6a : 0x5a4a7a, { map: painted(si % 2 ? '#7a4a6a' : '#5a4a7a', 20) }), { parent: g, pos: [0, o.h + 0.08, 0.2], rot: [0.12, 0, 0] });
      // glowing shop window + door
      const win = M(rbox(o.w * 0.5, 1.2, 0.08, 0.03), mat(0xffd28a, { emissive: 0xffb050, emissiveIntensity: 0.9 }), { parent: g, pos: [-o.w * 0.15, 1.15, -0.4], cast: false });
      void win;
      for (let k = 0; k < 3; k++) M(new THREE.SphereGeometry(0.1, 8, 6), mat([0xd9482a, 0x5aaa3c, 0xf2b33d][k]), { parent: g, pos: [-o.w * 0.15 - 0.4 + k * 0.4, 0.75, -0.48] });
      M(rbox(0.7, 1.5, 0.08, 0.03), mat(0x6b4026, { map: painted('#6b4026', 24) }), { parent: g, pos: [o.w * 0.28, 0.8, -0.4] });
      M(new THREE.SphereGeometry(0.035, 8, 6), mat(0xf2c14e, { metalness: 0.8, roughness: 0.3 }), { parent: g, pos: [o.w * 0.28 - 0.22, 0.8, -0.46] });
      // upstairs window with warm light
      M(rbox(0.7, 0.6, 0.08, 0.03), mat(0xffe0a0, { emissive: 0xffc070, emissiveIntensity: 0.7 }), { parent: g, pos: [0, 2.85, -0.4], cast: false });
      M(rbox(0.86, 0.08, 0.2, 0.02), MAT.wood, { parent: g, pos: [0, 2.52, -0.48] });
      for (let k = 0; k < 3; k++) M(new THREE.SphereGeometry(0.09, 8, 6), mat(0x5aa83a), { parent: g, pos: [-0.25 + k * 0.25, 2.62, -0.5] });
      // striped awning
      const aw = new THREE.Group(); aw.position.set(0, 2.1, -0.55); aw.rotation.x = -0.45; g.add(aw);
      const n = Math.round(o.w / 0.5);
      for (let k = 0; k < n; k++) M(rbox(o.w / n, 0.05, 0.8, 0.02), mat(o.aw[k % 2]), { parent: aw, pos: [-o.w / 2 + (k + 0.5) * o.w / n, 0, -0.35] });
      // sign
      labelBox(Math.min(1.8, o.w * 0.6), 0.45, 0.08, signTex(o.sign, 512, 128, '#fff6e6', o.sc, 72), 0x6b4026, { parent: g, pos: [0, 2.32 + 0.0, -0.5], rot: [0, Math.PI, 0] });
      glow(V(-o.w * 0.15, 1.2, -0.7), 0xffb050, 1.6, 0, g);
    });
    // bunting across the shop fronts
    const cols = [0xd9482a, 0xf2b33d, 0x5aaa3c, 0x4f8fd6, 0xfbeed3, 0xb06cc9];
    const flagGeo = new THREE.BufferGeometry();
    flagGeo.setAttribute('position', new THREE.Float32BufferAttribute([-0.12, 0, 0, 0.12, 0, 0, 0, -0.24, 0], 3));
    flagGeo.computeVertexNormals();
    for (let row = 0; row < 2; row++) {
      const y0 = 3.35 + row * 0.25, zz = -0.75 - row * 0.15;
      const pts = [];
      for (let i = 0; i <= 40; i++) { const t = i / 40; pts.push(V(-7.8 + t * 15.6, y0 - Math.abs(Math.sin(t * Math.PI * 3)) * 0.35, zz)); }
      M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.008, 4), mat(0x3a2a22), { parent: opposite, cast: false });
      pts.forEach((p, i) => { if (i % 2) return; M(flagGeo, mat(cols[(i / 2 + row) % cols.length], { side: THREE.DoubleSide }), { parent: opposite, pos: [p.x, p.y, p.z], cast: false }); });
    }
    opposite.scale.y = 0.001;
    opposite.visible = false;
  }

  // ---------------------------------------------------------------- chibi characters
  const SKINS = [0xf3cfa8, 0xe9b98e, 0xd6a072, 0xb98258, 0x93613f];
  const SHIRTS = [0xe35d4f, 0x4f8fd6, 0xf2b33d, 0x6cbf6a, 0xb06cc9, 0xf08aa8, 0x3fb3a8, 0xfdf6e8];
  const HAIRS = [0x2b1d17, 0x3b2618, 0x1a1412, 0x5a3a22];
  const PANTS = [0x3a4a6b, 0x2f3a40, 0x6b4a3a, 0x24305a, 0x4a6b5a];
  const STYLES = ['short', 'bun', 'long', 'cap', 'band', 'pigtails'];

  function makeCharacter(o) {
    o = o || {};
    const skin = mat(o.skin || pick(SKINS), { roughness: 0.8 });
    const shirt = mat(o.shirt || pick(SHIRTS));
    const hair = mat(o.hair || pick(HAIRS), { roughness: 0.9 });
    const pants = mat(o.pants || pick(PANTS));
    const style = o.style || pick(STYLES);
    const root = new THREE.Group();
    const body = new THREE.Group();
    root.add(body);
    const legs = [-1, 1].map((k) => {
      const piv = new THREE.Group(); piv.position.set(k * 0.1, 0.26, 0); body.add(piv);
      M(GEO.leg, pants, { parent: piv, pos: [0, -0.1, 0] });
      M(GEO.sphere, mat(0x2e2422), { parent: piv, pos: [0, -0.21, 0.04], scale: [0.09, 0.054, 0.117] });
      return piv;
    });
    M(GEO.torso, shirt, { parent: body, pos: [0, 0.5, 0], scale: [1, 1, 0.85] });
    if (o.apron) M(rbox(0.34, 0.36, 0.05, 0.02), mat(0xfff6e6), { parent: body, pos: [0, 0.46, 0.18] });
    const arms = [-1, 1].map((k) => {
      const piv = new THREE.Group(); piv.position.set(k * 0.25, 0.62, 0); piv.rotation.z = k * 0.35; body.add(piv);
      M(GEO.arm, shirt, { parent: piv, pos: [0, -0.1, 0] });
      M(GEO.hand, skin, { parent: piv, pos: [0, -0.22, 0] });
      return piv;
    });
    const head = new THREE.Group();
    head.position.set(0, 1.08, 0);
    head.rotation.x = -0.25;
    body.add(head);
    M(GEO.head, skin, { parent: head, scale: [1.08, 0.94, 1] });
    [-1, 1].forEach((k) => M(GEO.sphere, skin, { parent: head, pos: [k * 0.44, -0.02, 0], scale: [0.048, 0.08, 0.064] }));
    // hair
    M(GEO.hairCap, hair, { parent: head, pos: [0, 0.02, -0.04], rot: [-0.75, 0, 0], scale: [1.08, 1, 1] });
    M(GEO.sphere, hair, { parent: head, pos: [0.1, 0.33, 0.2], scale: [0.26, 0.08, 0.12], rot: [0.4, 0, -0.2] });
    if (style === 'bun') M(GEO.sphere, hair, { parent: head, pos: [0, 0.42, -0.2], scale: 0.16 });
    if (style === 'long') M(GEO.sphere, hair, { parent: head, pos: [0, -0.15, -0.18], scale: [0.42, 0.4, 0.24] });
    if (style === 'pigtails') [-1, 1].forEach((k) => M(GEO.sphere, hair, { parent: head, pos: [k * 0.43, 0.05, -0.12], scale: 0.14 }));
    if (style === 'band') M(new THREE.TorusGeometry(0.44, 0.04, 6, 24), mat(0xd9482a), { parent: head, pos: [0, 0.16, 0], rot: [Math.PI / 2 - 0.25, 0, 0], scale: [1.08, 1, 1] });
    if (style === 'cap') {
      const cm = mat(pick([0xd9482a, 0x4f8fd6, 0xf2b33d, 0x3fb3a8]));
      M(new THREE.SphereGeometry(0.46, 24, 12, 0, TAU, 0, Math.PI / 2), cm, { parent: head, pos: [0, 0.05, 0], rot: [-0.2, 0, 0], scale: [1.08, 1, 1] });
      M(new THREE.CylinderGeometry(0.26, 0.26, 0.03, 18, 1, false, -Math.PI / 2, Math.PI), cm, { parent: head, pos: [0, 0.12, 0.34], rot: [0.2, 0, 0] });
    }
    // face
    const eyes = [-1, 1].map((k) => M(GEO.eye, MAT.eye, { parent: head, pos: [k * 0.14, 0, 0.385], cast: false }));
    [-1, 1].forEach((k) => M(GEO.blush, MAT.blush, { parent: head, pos: [k * 0.24, -0.1, 0.35], rot: [0, k * 0.55, 0], cast: false }));
    const smile = M(GEO.mouth, MAT.mouth, { parent: head, pos: [0, -0.1, 0.39], rot: [0, 0, Math.PI], cast: false });
    const frown = M(GEO.mouth, MAT.mouth, { parent: head, pos: [0, -0.15, 0.385], rot: [0.2, 0, 0], cast: false });
    const open = M(GEO.mouthO, MAT.mouthO, { parent: head, pos: [0, -0.13, 0.385], scale: [1, 1.1, 0.5], cast: false });
    frown.visible = open.visible = false;
    root.traverse((m) => { if (m.isMesh && m.material !== MAT.blush) m.castShadow = true; });
    return { root, body, legs, arms, head, eyes, mouths: { smile, frown, open }, blink: rand(1, 4) };
  }
  function setMood(ch, mood) {
    ch.mouths.smile.visible = mood === 'happy' || mood === 'neutral';
    ch.mouths.smile.scale.setScalar(mood === 'happy' ? 1.3 : 0.85);
    ch.mouths.frown.visible = mood === 'sad';
    ch.mouths.open.visible = mood === 'wow';
  }
  function animateWalk(ch, t, speed) {
    const s = Math.sin(t * 11 * speed);
    ch.legs[0].rotation.x = s * 0.6;
    ch.legs[1].rotation.x = -s * 0.6;
    ch.arms[0].rotation.x = -s * 0.5;
    ch.arms[1].rotation.x = s * 0.5;
    ch.body.position.y = Math.abs(Math.cos(t * 11 * speed)) * 0.05;
  }
  function animateIdle(ch, t, dt) {
    ch.legs.forEach((l) => (l.rotation.x = lerp(l.rotation.x, 0, dt * 8)));
    ch.body.position.y = lerp(ch.body.position.y, Math.abs(Math.sin(t * 2.2)) * 0.02, dt * 8);
  }
  function animateBlink(ch, dt) {
    ch.blink -= dt;
    const closed = ch.blink < 0.12;
    ch.eyes.forEach((e) => (e.scale.y = closed ? 0.15 : 1));
    if (ch.blink < 0) ch.blink = rand(1.8, 4.5);
  }

  // ---------------------------------------------------------------- tweens
  const tweens = [];
  function tween(dur, fn, done, ease) { const tw = { t: 0, dur, fn, done, ease: ease || easeInOut }; tweens.push(tw); return tw; }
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
    return tween(dur, (k) => { obj.position.lerpVectors(from, to, k); obj.position.y += Math.sin(k * Math.PI) * (arc || 0); }, done, ease);
  }
  function popOut(obj, done) {
    const s0 = obj.scale.x;
    tween(0.25, (k) => obj.scale.setScalar(s0 * (1 - k)), () => { if (obj.parent) obj.parent.remove(obj); if (done) done(); });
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
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function noise(dur, vol, freq) {
    if (muted) return;
    const a = ac(); if (!a) return;
    const len = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(1, len, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = a.createBufferSource(); src.buffer = buf;
    const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 2000; f.Q.value = 0.7;
    const g = a.createGain(); g.gain.value = vol || 0.06;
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
  const MEL = [0, 2, 4, 7, 9, 7, 4, 2, 4, 7, 9, 12, 9, 7, 4, 2];
  function updateMusic(dt) {
    if (!musicOn || muted || !actx) return;
    musicTimer -= dt;
    if (musicTimer > 0) return;
    musicTimer = 0.26;
    const n = MEL[musicStep % MEL.length];
    if (musicStep % 2 === 0 || Math.random() < 0.5) tone(392 * Math.pow(2, n / 12), 0.22, 'triangle', 0.028);
    if (musicStep % 4 === 0) tone(196 * Math.pow(2, [0, 5, 7, 5][(musicStep / 4) % 4] / 12), 0.4, 'sine', 0.04);
    musicStep++;
  }

  // ---------------------------------------------------------------- game state
  const emptyPlate = () => ({ type: null, held: null, group: null, plated: false, sauces: [] });
  const G = {
    mode: 'loading', day: 1, coins: 0, total: 0, timeLeft: DAY_LENGTH,
    served: 0, missed: 0, wrong: 0, spawnTimer: 2, customers: [], walkers: [], walkerTimer: 0,
    slots: [null, null, null], busy: 0, time: 0, camT: 0, camDir: 0,
    plate: emptyPlate(), tutorial: true,
  };
  const goalFor = (d) => 160 + (d - 1) * 60;

  // ---------------------------------------------------------------- customers & walkers
  function freeSlots() { return G.slots.map((c, i) => (c ? -1 : i)).filter((i) => i >= 0); }
  function makeOrder() {
    const type = pick(FOOD_KEYS);
    const two = G.day >= 2 && Math.random() < Math.min(0.15 + G.day * 0.08, 0.5);
    const s1 = pick(SAUCE_KEYS);
    const sauces = [s1];
    if (two) sauces.push(pick(SAUCE_KEYS.filter((k) => k !== s1)));
    return { type, sauces };
  }
  function lerpAngle(a, b, t) { const d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI; return a + d * t; }
  function spawnCustomer() {
    const free = freeSlots();
    if (!free.length) return;
    const slot = pick(free);
    const ch = makeCharacter();
    const side = SLOT_X[slot] > 0 ? 1 : SLOT_X[slot] < 0 ? -1 : (Math.random() < 0.5 ? -1 : 1);
    ch.root.position.set(side * EDGE_X, 0.06, STREET_Z + rand(-0.2, 0.2));
    ch.root.scale.setScalar(0.01);
    scene.add(ch.root);
    const patience = Math.max(24, 46 - G.day * 3) + rand(-3, 4);
    const c = {
      ch, slot, state: 'walk', t: 0, order: makeOrder(), patience, maxPatience: patience, scale: CUST_SCALE, age: 0,
      name: pick(NAMES), path: [V(SLOT_X[slot], 0, STREET_Z), V(SLOT_X[slot], 0, SLOT_Z)],
      speed: rand(2.4, 3.0), ticket: null, onArrive: null,
    };
    c.onArrive = () => { c.state = 'waiting'; setMood(ch, 'neutral'); createTicket(c); SFX.bell(); };
    ch.root.userData.interact = { kind: 'customer', key: c };
    ch.root.userData.baseScale = CUST_SCALE;
    ch.root.userData.hover = 0;
    ch.root.userData.noHover = true; // scale handled by enter/exit animation too
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.6, 0.8), MAT.hit);
    hit.position.y = 0.8;
    ch.root.add(hit);
    interactives.push(ch.root);
    G.slots[slot] = c;
    G.customers.push(c);
  }
  function customerLeave(c) {
    G.slots[c.slot] = null;
    const side = SLOT_X[c.slot] > 0 ? 1 : SLOT_X[c.slot] < 0 ? -1 : (Math.random() < 0.5 ? -1 : 1);
    c.path = [V(SLOT_X[c.slot], 0, STREET_Z), V(side * EDGE_X, 0, STREET_Z + rand(-0.2, 0.4))];
    c.state = 'walk';
    c.onArrive = () => {
      c.state = 'gone';
      popOut(c.ch.root, () => { const i = G.customers.indexOf(c); if (i >= 0) G.customers.splice(i, 1); });
    };
    const ii = interactives.indexOf(c.ch.root);
    if (ii >= 0) interactives.splice(ii, 1);
    removeTicket(c);
  }
  function walkStep(c, dt) {
    const ch = c.ch, target = c.path[0];
    if (!target) return;
    const p = ch.root.position;
    const dx = target.x - p.x, dz = target.z - p.z;
    const dist = Math.hypot(dx, dz);
    const step = c.speed * dt;
    ch.root.rotation.y = lerpAngle(ch.root.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 10));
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
  function updateCustomers(dt, playing) {
    for (const c of G.customers.slice()) {
      c.t += dt; c.age += dt;
      animateBlink(c.ch, dt);
      if (c.age < 0.35) c.ch.root.scale.setScalar(c.scale * easeOutBack(c.age / 0.35));
      if (c.state === 'walk') walkStep(c, dt);
      else if (c.state !== 'gone') {
        // face the vendor while waiting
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
    // ambient people strolling along the street
    G.walkerTimer -= dt;
    if (G.walkerTimer <= 0 && G.walkers.length < 5) {
      G.walkerTimer = rand(2, 5);
      const ch = makeCharacter();
      const dir = Math.random() < 0.5 ? -1 : 1;
      const z = rand(3.7, 4.3);
      ch.root.position.set(-dir * EDGE_X, 0.06, z);
      ch.root.scale.setScalar(0.01);
      scene.add(ch.root);
      if (Math.random() < 0.5) setMood(ch, 'happy');
      const w = { ch, t: rand(0, 3), age: 0, scale: 1.15, speed: rand(1.3, 1.9), path: [V(dir * EDGE_X, 0, z + rand(-0.3, 0.3))], state: 'walk', onArrive: null };
      w.onArrive = () => { w.state = 'gone'; popOut(ch.root, () => G.walkers.splice(G.walkers.indexOf(w), 1)); };
      G.walkers.push(w);
    }
    for (const w of G.walkers.slice()) {
      w.t += dt; w.age += dt;
      animateBlink(w.ch, dt);
      if (w.age < 0.35) w.ch.root.scale.setScalar(w.scale * easeOutBack(w.age / 0.35));
      if (w.state === 'walk') walkStep(w, dt);
    }
  }

  // ---------------------------------------------------------------- tickets / HUD
  function foodSVG(type, w, h) {
    const m = FOODS[type];
    const face = (cx, cy) => '<circle cx="' + (cx - 7) + '" cy="' + cy + '" r="2.6" fill="#3a2216"/><circle cx="' + (cx + 7) + '" cy="' + cy + '" r="2.6" fill="#3a2216"/><path d="M' + (cx - 4) + ' ' + (cy + 4) + ' Q' + cx + ' ' + (cy + 8) + ' ' + (cx + 4) + ' ' + (cy + 4) + '" stroke="#3a2216" stroke-width="2" fill="none" stroke-linecap="round"/><ellipse cx="' + (cx - 12) + '" cy="' + (cy + 4) + '" rx="3" ry="2" fill="#ff8a8a" opacity=".6"/><ellipse cx="' + (cx + 12) + '" cy="' + (cy + 4) + '" rx="3" ry="2" fill="#ff8a8a" opacity=".6"/>';
    const wrap = (inner) => '<svg viewBox="0 0 64 48" width="' + (w || 56) + '" height="' + (h || 42) + '"><ellipse cx="32" cy="42" rx="24" ry="4" fill="rgba(0,0,0,.12)"/>' + inner + '</svg>';
    if (m.kind === 'roll') {
      return wrap('<rect x="6" y="26" width="44" height="13" rx="6.5" fill="#d9973c" stroke="#5a3424" stroke-width="3" transform="rotate(-8 28 32)"/>' +
        '<rect x="14" y="13" width="44" height="14" rx="7" fill="#e5a64a" stroke="#5a3424" stroke-width="3" transform="rotate(6 36 20)"/>' +
        '<path d="M22 16 l3 8 M32 16 l3 8 M42 17 l3 8" stroke="#a8641e" stroke-width="2" opacity=".6"/>' + face(36, 19).replace(/r="2.6"/g, 'r="2"'));
    }
    if (m.kind === 'noodles') {
      return wrap('<path d="M6 30 Q32 48 58 30 Z" fill="#fffaf0" stroke="#5a3424" stroke-width="3" stroke-linejoin="round"/>' +
        '<path d="M12 30 C14 12 50 12 52 30 Z" fill="#f2cf6a" stroke="#5a3424" stroke-width="3" stroke-linejoin="round"/>' +
        '<path d="M16 26 q4 -6 8 0 t8 0 t8 0 t8 0 M18 20 q4 -6 8 0 t8 0 t8 0" stroke="#c99a2e" stroke-width="2" fill="none"/>' +
        '<rect x="20" y="15" width="5" height="3" fill="#5aaa3c"/><rect x="40" y="17" width="5" height="3" fill="#e8742a"/>' + face(32, 24).replace(/r="2.6"/g, 'r="2"'));
    }
    const body = m.shape === 'crescent'
      ? '<path d="M5 34 C6 14 58 14 59 34 Q32 44 5 34 Z" fill="' + m.css + '" stroke="#5a3424" stroke-width="3" stroke-linejoin="round"/><path d="M10 25 l5 -4 l5 4 l5 -5 l5 4 l5 -5 l5 4 l5 -4 l5 5" fill="none" stroke="#5a3424" stroke-width="2" opacity=".5" stroke-linejoin="round"/>'
      : '<path d="M8 38 C5 22 22 10 32 5 C42 10 59 22 56 38 Q32 45 8 38 Z" fill="' + m.css + '" stroke="#5a3424" stroke-width="3" stroke-linejoin="round"/><path d="M32 5 L25 18 M32 5 L32 19 M32 5 L39 18 M32 5 L20 14 M32 5 L44 14" stroke="#5a3424" stroke-width="2" stroke-linecap="round" opacity=".5"/>';
    const specks = type === 'veg' ? '<circle cx="18" cy="26" r="2" fill="#4f9a35"/><circle cx="46" cy="24" r="2" fill="#4f9a35"/><circle cx="40" cy="36" r="1.8" fill="#4f9a35"/>'
      : type === 'chicken' ? '<circle cx="19" cy="27" r="1.8" fill="#d9692b"/><circle cx="46" cy="27" r="1.8" fill="#d9692b"/>' : '';
    const mface = '<circle cx="25" cy="31" r="2.6" fill="#3a2216"/><circle cx="39" cy="31" r="2.6" fill="#3a2216"/><path d="M28 35 Q32 39 36 35" stroke="#3a2216" stroke-width="2" fill="none" stroke-linecap="round"/><ellipse cx="20" cy="35" rx="3" ry="2" fill="#ff8a8a" opacity=".6"/><ellipse cx="44" cy="35" rx="3" ry="2" fill="#ff8a8a" opacity=".6"/>';
    return wrap(body + specks + mface);
  }
  function sauceChip(k) { return '<span class="sauce"><i style="background:' + SAUCES[k].css + '"></i>' + SAUCES[k].short + '</span>'; }
  function createTicket(c) {
    const el = document.createElement('div');
    el.className = 'ticket';
    const m = FOODS[c.order.type];
    el.innerHTML = '<div class="hook"></div><div class="tname">' + c.name + '</div>' + foodSVG(c.order.type) +
      '<div class="tlabel" style="background:' + m.tag + '">' + m.short + '</div>' +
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
    return { x: (_v.x * 0.5 + 0.5) * window.innerWidth, y: (-_v.y * 0.5 + 0.5) * window.innerHeight };
  }
  function updateTickets() {
    for (const c of G.customers) {
      if (!c.ticket) continue;
      const s = toScreen(c.ch.root.position);
      c.ticket.style.left = clamp(s.x, 70, window.innerWidth - 70) + 'px';
      const f = clamp(c.patience / c.maxPatience, 0, 1);
      c.pfill.style.width = (f * 100) + '%';
      c.pfill.style.background = f > 0.55 ? '#6cc04a' : f > 0.3 ? '#f0a030' : '#e0442c';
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
    document.querySelectorAll('.step').forEach((el, i) => { el.classList.toggle('done', i < step); el.classList.toggle('active', i === step); });
    let info;
    if (!p.type) info = '<span class="empty">Empty hands</span>';
    else {
      info = foodSVG(p.type, 34, 26) + '<b>' + FOODS[p.type].name + ' ' + FOODS[p.type].count + '</b>' + (p.plated ? ' on plate' : ' (in tongs)');
      if (p.sauces.length) info += ' + ' + p.sauces.map(sauceChip).join(' ');
    }
    $('#plateInfo').innerHTML = info;
    if (!G.busy) {
      const waiting = G.customers.some((c) => c.state === 'waiting');
      const hints = [
        waiting ? 'Tap the food they ordered 🥟🍜' : (G.timeLeft <= 0 ? 'Closing up…' : 'Waiting for customers… get a head start!'),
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
  function actFood(type) {
    const p = G.plate;
    if (p.plated) return setHint('Plate is ready! Serve it, or toss it 🗑️', true);
    if (p.type === type) return setHint('You already have ' + FOODS[type].name + '!', true);
    G.busy++;
    const st = PROPS.food[type];
    const kind = FOODS[type].kind;
    if (kind === 'momo') {
      const lid = st.userData.lid;
      SFX.steam();
      emitSteam(st.position.clone().add(V(0, 0.6, 0)), 10, true);
      tween(0.25, (k) => { lid.position.set(0.14 * k, 0.4 + 0.32 * k, 0.05 * k); lid.rotation.z = -0.5 * k; }, null, easeOut);
      tween(0.35, () => {}, () => {
        tween(0.3, (k) => { lid.position.set(0.14 * (1 - k), 0.72 - 0.32 * k, 0.05 * (1 - k)); lid.rotation.z = -0.5 * (1 - k); }, () => SFX.plate());
      });
    } else if (kind === 'roll') {
      SFX.pop(); noise(0.4, 0.05, 5000);
      const rolls = st.userData.rolls;
      tween(0.4, (k) => (rolls.position.y = Math.sin(k * Math.PI) * 0.08), null, (t) => t);
    } else {
      noise(0.7, 0.08, 4500); SFX.whoosh();
      emitSteam(st.position.clone().add(V(0, 0.4, 0)), 8, true);
      const wok = st.userData.wok;
      tween(0.5, (k) => { wok.rotation.x = Math.sin(k * Math.PI * 2) * 0.35; wok.position.y = 0.2 + Math.sin(k * Math.PI) * 0.08; }, null, (t) => t);
    }
    if (p.held) popOut(p.held);
    const held = new THREE.Group();
    held.position.copy(LAYOUT.prep).add(V(0, 0.42, 0));
    scene.add(held);
    p.held = held; p.type = type; p.sauces = [];
    const start = st.position.clone().add(V(0, kind === 'momo' ? 0.55 : 0.3, 0));
    let landed = 0;
    const layout = pieceLayout(type);
    layout.forEach((lp, i) => {
      const mo = makePiece(type, i);
      held.add(mo);
      mo.position.copy(held.worldToLocal(start.clone()));
      const target = V(lp.x * 0.9, lp.y * 0.9, lp.z * 0.9);
      setTimeout(() => {
        SFX.pop();
        flyLocal(mo, target, 0.38, 0.35, () => { if (++landed === layout.length) G.busy--; });
      }, i * 60);
    });
  }
  function actPlates() {
    const p = G.plate;
    if (!p.type) return setHint('Pick up the food first! 🥟🍜', true);
    if (p.plated) return setHint('Already plated! Add chutney or serve 🥣', true);
    G.busy++;
    SFX.whoosh();
    const grp = new THREE.Group();
    grp.position.copy(LAYOUT.plates).add(V(0, 0.17, 0));
    M(GEO.plate, MAT.paper, { parent: grp });
    scene.add(grp);
    p.group = grp;
    flyLocal(grp, LAYOUT.prep.clone().add(V(0, 0.035, 0)), 0.35, 0.3, () => {
      SFX.plate();
      const held = p.held;
      const moms = held.children.slice();
      let done = 0;
      moms.forEach((mo, i) => {
        grp.attach(mo);
        setTimeout(() => {
          flyLocal(mo, pieceLayout(p.type)[i].clone().add(V(0, 0.01, 0)), 0.22, 0.05, () => {
            SFX.squish();
            if (++done === moms.length) {
              scene.remove(held);
              p.held = null; p.plated = true;
              G.busy--;
              emitSteam(grp.position.clone().add(V(0, 0.15, 0)), 4);
            }
          }, easeOut);
        }, i * 50);
      });
    });
  }
  function actSauce(k) {
    const p = G.plate;
    if (!p.type) return setHint('Food first, then plate, then chutney!', true);
    if (!p.plated) return setHint('Plate the momos before adding chutney 🍽️', true);
    if (p.sauces.includes(k)) return setHint(SAUCES[k].short + ' is already on the plate!', true);
    if (p.sauces.length >= 2) return setHint('No room for more chutney!', true);
    G.busy++;
    const bowl = PROPS.sauces[k];
    const spoon = bowl.userData.spoon;
    tween(0.3, (kk) => (spoon.rotation.z = -0.55 + Math.sin(kk * Math.PI) * 0.6));
    const d = new THREE.Group();
    M(GEO.dollop, MAT['sauce_' + k], { parent: d, scale: [1, 0.5, 1] });
    M(GEO.dollopTip, MAT['sauce_' + k], { parent: d, pos: [0, 0.035, 0] });
    d.position.copy(bowl.position).add(V(0, 0.15, 0));
    d.scale.setScalar(0.5);
    scene.add(d);
    p.group.attach(d);
    const idx = p.sauces.length;
    p.sauces.push(k);
    SFX.squish();
    flyLocal(d, SAUCE_LOCAL[idx].clone(), 0.4, 0.35, () => { G.busy--; SFX.pop(); });
    tween(0.4, (kk) => d.scale.setScalar(0.5 + 0.5 * easeOutBack(kk)), null, (t) => t);
  }
  function actServe(c) {
    const p = G.plate;
    if (c.state !== 'waiting') return;
    if (!p.plated) return setHint(p.type ? 'Plate it up first! 🍽️' : 'Make their order first! Start with the food 🥟🍜', true);
    if (!p.sauces.length) return setHint('Don\'t forget the chutney! 🥣', true);
    const correct = p.type === c.order.type && p.sauces.length === c.order.sauces.length && c.order.sauces.every((s) => p.sauces.includes(s));
    c.state = 'receiving';
    G.busy++;
    const grp = p.group;
    G.plate = emptyPlate();
    const hand = c.ch.root.localToWorld(V(0, 0.82, 0.42));
    SFX.whoosh();
    c.ch.arms.forEach((a) => tween(0.3, (k) => (a.rotation.x = -1.3 * k)));
    flyLocal(grp, hand, 0.45, 0.4, () => {
      c.ch.root.attach(grp);
      G.busy--;
      const head = c.ch.root.position.clone().add(V(0, 2.0, 0));
      if (correct) {
        const frac = clamp(c.patience / c.maxPatience, 0, 1);
        const tip = Math.round(frac * 20);
        const price = FOODS[c.order.type].price + (c.order.sauces.length - 1) * 5;
        setCoins(G.coins + price + tip);
        G.total += price + tip;
        G.served++;
        setMood(c.ch, 'happy');
        floatAt(head, '+₹' + (price + tip), 'good');
        setTimeout(() => floatAt(head.clone().add(V(0.4, 0.1, 0)), pick(['😋', '💖', '🥰', '✨']), 'emote'), 180);
        SFX.coin();
        setTimeout(SFX.yay, 150);
        tween(0.5, (k) => (c.ch.body.position.y = Math.abs(Math.sin(k * Math.PI * 2)) * 0.15 * (1 - k)), null, (t) => t);
      } else {
        G.wrong++;
        setMood(c.ch, 'wow');
        floatAt(head, 'Wrong order!', 'bad');
        setTimeout(() => floatAt(head.clone().add(V(0.4, 0.1, 0)), '😕', 'emote'), 180);
        SFX.sad();
        setTimeout(() => setMood(c.ch, 'sad'), 500);
      }
      setTimeout(() => { c.ch.arms.forEach((a) => (a.rotation.x = -1.1)); customerLeave(c); }, 700);
    });
  }
  function actToss() {
    const p = G.plate;
    if (G.busy || (!p.type && !p.group)) return;
    SFX.whoosh();
    if (p.held) popOut(p.held);
    if (p.group) popOut(p.group);
    G.plate = emptyPlate();
  }

  // ---------------------------------------------------------------- input
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let hovered = null;
  function rootOf(o) { while (o && !o.userData.interact) o = o.parent; return o; }
  function pickAt(cx, cy) {
    pointer.set((cx / window.innerWidth) * 2 - 1, -(cy / window.innerHeight) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(interactives, true);
    for (const h of hits) { const r = rootOf(h.object); if (r) return r; }
    return null;
  }
  canvas.addEventListener('pointermove', (e) => {
    if (G.mode !== 'playing') { hovered = null; canvas.style.cursor = 'default'; return; }
    hovered = pickAt(e.clientX, e.clientY);
    canvas.style.cursor = hovered ? 'pointer' : 'default';
  });
  canvas.addEventListener('pointerdown', (e) => {
    ac();
    if (G.mode !== 'playing' || G.camT < 1 || G.busy) return;
    const r = pickAt(e.clientX, e.clientY);
    if (!r) return;
    const it = r.userData.interact;
    r.userData.hover = 1.6;
    if (it.kind === 'food') actFood(it.key);
    else if (it.kind === 'plates') actPlates();
    else if (it.kind === 'sauce') actSauce(it.key);
    else if (it.kind === 'customer') actServe(it.key);
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || e.key === 'p') { if (G.mode === 'playing') pauseGame(); else if (G.mode === 'paused') resumeGame(); }
    if (G.mode !== 'playing' || G.busy) return;
    const map = { 1: () => actFood('veg'), 2: () => actFood('paneer'), 3: () => actFood('chicken'), 4: () => actFood('springroll'), 5: () => actFood('noodles'), q: actPlates, a: () => actSauce('red'), s: () => actSauce('mayo'), d: () => actSauce('mint') };
    if (map[e.key]) map[e.key]();
    if (e.key === 'Backspace' || e.key === 'x') actToss();
  });

  function updateHover(dt) {
    const step = currentStep();
    const waiting = G.customers.some((c) => c.state === 'waiting');
    for (const o of interactives) {
      const d = o.userData;
      const isCust = d.interact.kind === 'customer';
      if (isCust && d.interact.key.age < 0.35) continue; // still popping in
      const isHover = o === hovered && G.mode === 'playing';
      let suggest = 0;
      if (G.tutorial && G.mode === 'playing' && waiting && !G.busy) {
        const k = d.interact.kind;
        if ((step === 0 && k === 'food') || (step === 1 && k === 'plates') || (step === 2 && k === 'sauce') || (step === 3 && k === 'customer')) suggest = 1;
      }
      const target = isHover ? 1.07 : 1 + suggest * (0.03 + 0.03 * Math.sin(G.time * 6));
      const cur = o.scale.x / (d.baseScale || 1);
      let next = lerp(cur, target, Math.min(1, dt * 12));
      if (d.hover > 1.05) { next = 0.92; d.hover = lerp(d.hover, 1, dt * 12); }
      o.scale.setScalar((d.baseScale || 1) * next);
    }
    PROPS.prepRing.material.opacity = (G.mode === 'playing' && step === 1) ? 0.45 + 0.35 * Math.sin(G.time * 6) : 0;
  }

  // ---------------------------------------------------------------- camera
  // title: narrow-lens diorama view that gently sways; play: behind the counter
  const DIO_DIR = V(6, 11, 14).normalize();
  const DIO_LOOK = V(0, 3.6, -0.2);
  const POV = { pos: V(0, 3.0, -3.5), look: V(0, 1.12, 1.25) };
  function titleCam(t) {
    const yaw = Math.sin(t * 0.12) * 0.35;
    const dir = DIO_DIR.clone().applyAxisAngle(V(0, 1, 0), yaw);
    return { pos: DIO_LOOK.clone().add(dir.multiplyScalar(CAM.titleDist)), look: DIO_LOOK.clone() };
  }
  const _look = new THREE.Vector3();
  function updateCamera(dt) {
    if (G.camDir === 1) G.camT = Math.min(1, G.camT + dt / 2.0);
    else if (G.camDir === -1) G.camT = Math.max(0, G.camT - dt / 1.8);
    const k = easeInOut(G.camT);
    const tc = titleCam(G.time);
    // the view stays fixed while serving (no mouse sway)
    const povPos = POV.pos;
    const povLook = POV.look;
    // swing around the side of the stall instead of passing through the awning
    const pos = tc.pos.clone().lerp(povPos, k);
    pos.x += Math.sin(k * Math.PI) * 7;
    camera.position.copy(pos);
    _look.copy(tc.look).lerp(povLook, k);
    camera.lookAt(_look);
    const fov = lerp(CAM.titleFov, CAM.povFov, smooth(0.1, 0.9, G.camT));
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    // you are the vendor: hide your own model once the camera is behind the counter
    vendor.root.visible = G.camT < 0.6;
    const pop = smooth(0.45, 1, G.camT);
    opposite.visible = pop > 0.01;
    opposite.scale.y = Math.max(0.001, easeOutBack(pop));
  }

  // ---------------------------------------------------------------- flow
  function showScreen(id) { ['#title', '#howto', '#pause', '#dayEnd'].forEach((s) => $(s).classList.toggle('hidden', s !== id)); }
  function buildLogo() {
    const el = $('#logo');
    el.innerHTML = '';
    [...'Momo Mia'].forEach((ch, i) => {
      const s = document.createElement('span');
      if (ch === ' ') s.className = 'sp'; else s.textContent = ch;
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
    G.plate = emptyPlate();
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
    G.spawnTimer = 2.4;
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
      for (const k of STEAMER_KEYS) if (Math.random() < dt * 2.2) emitSteam(PROPS.food[k].position.clone().add(V(0, 0.65, 0)), 1);
      if (Math.random() < dt * 1.2) emitSteam(PROPS.food.noodles.position.clone().add(V(0, 0.3, 0)), 1);
      for (const e of emitters) if (Math.random() < dt * 1.5) emitSteam(e.pos, 1);
      if (G.plate.group && G.plate.plated && Math.random() < dt * 1.5) emitSteam(G.plate.group.position.clone().add(V(0, 0.12, 0)), 1);
      if (G.plate.held && Math.random() < dt * 3) emitSteam(G.plate.held.position.clone().add(V(0, 0.08, 0)), 1);
      if (G.plate.held) G.plate.held.position.y = LAYOUT.prep.y + 0.42 + Math.sin(G.time * 4) * 0.02;
      animateStreetLife(dt);
      swingers.forEach((s) => (s.rotation.z = Math.sin(G.time * 1.3 + s.userData.swing) * 0.06));
      mascot.rotation.y = Math.sin(G.time * 0.9) * 0.3;
      mascot.position.y = 4.85 + Math.abs(Math.sin(G.time * 2.2)) * 0.08;
      if (vendor.root.visible) { animateBlink(vendor, dt); vendor.body.position.y = Math.abs(Math.sin(G.time * 2)) * 0.03; vendor.arms[1].rotation.z = -0.35 - Math.abs(Math.sin(G.time * 2.4)) * 1.6; }
    }
    if (playing) {
      G.timeLeft -= dt;
      if (G.timeLeft > 0) {
        G.spawnTimer -= dt;
        const active = G.customers.filter((c) => c.state !== 'leaving' && c.state !== 'gone').length;
        if (G.spawnTimer <= 0 && G.camT >= 1) {
          if (active < 3) spawnCustomer();
          G.spawnTimer = Math.max(3.5, rand(7, 11) - G.day * 0.9) * (active === 0 ? 0.4 : 1);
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
    $('#loading').classList.add('hidden');
    showScreen('#title');
    requestAnimationFrame(frame);
    window.__momo = { G, actFood, actPlates, actSauce, actServe, actToss, spawnCustomer, startDay, endDay };
  }
  const fontReady = (document.fonts && document.fonts.load) ? Promise.race([
    Promise.all([document.fonts.load("700 64px 'Fredoka'"), document.fonts.load("600 32px 'Fredoka'")]),
    new Promise((r) => setTimeout(r, 2500)),
  ]) : Promise.resolve();
  fontReady.then(boot, boot);
})();
