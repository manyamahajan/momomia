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
  // extra cooking steps unlocked in the shop
  const MODS = {
    fried:    { name: 'Fried',    price: 15, station: 'kadhai' },
    tandoori: { name: 'Tandoori', price: 20, station: 'tandoor' },
    jhol:     { name: 'Jhol',     price: 15, station: 'jhol' },
  };
  const CHAI_PRICE = 20;
  const STATION_KEYS = ['kadhai', 'jhol', 'tandoor', 'chai'];
  const NAMES = ['Priya', 'Arjun', 'Meera', 'Kabir', 'Ananya', 'Rohan', 'Zoya', 'Dev', 'Ishaan', 'Tara',
    'Neha', 'Vikram', 'Sana', 'Aditya', 'Riya', 'Kunal', 'Pooja', 'Aarav', 'Diya', 'Sameer', 'Nisha', 'Tenzin', 'Pema', 'Karan',
    'Asha', 'Farhan', 'Gauri', 'Imran', 'Jaya', 'Lakshmi', 'Manav', 'Noor', 'Om', 'Rhea', 'Sonam', 'Uday', 'Vani', 'Yash'];

  // shop catalogue
  const SHOP = {
    upgrades: [
      { id: 'steamer', icon: '♨️', name: 'Big Steamers', price: 150, desc: 'Steamers hold 5 servings and refill twice as fast.' },
      { id: 'wok', icon: '🥘', name: 'Second Wok', price: 150, desc: 'A second wok on the fire — noodles & spring rolls restock much faster.' },
      { id: 'fan', icon: '🌀', name: 'Table Fan', price: 120, desc: 'A cool breeze keeps customers patient 30% longer.' },
      { id: 'tipjar', icon: '🫙', name: 'Tip Jar', price: 90, desc: 'Happy customers tip 50% more.' },
      { id: 'radio', icon: '📻', name: 'Cute Radio', price: 80, desc: 'A full band joins the music! Customers are 10% more patient.' },
    ],
    menu: [
      { id: 'chai', icon: '☕', name: 'Masala Chai', price: 120, desc: 'A bubbling kettle. Customers add a chai to their order — or just want chai!' },
      { id: 'jhol', icon: '🍲', name: 'Jhol Soup Pot', price: 180, desc: 'Tangy hot broth: serve Jhol Momos and Thukpa noodle soup. (Free on rainy days!)' },
      { id: 'kadhai', icon: '🔥', name: 'Frying Kadhai', price: 220, desc: 'Crispy, golden Fried Momos.' },
      { id: 'tandoor', icon: '🌶️', name: 'Mini Tandoor', price: 300, desc: 'Smoky, spicy Tandoori Momos.' },
    ],
    decor: [
      { id: 'awning', icon: '⛱️', name: 'Awning Colour', price: 50, choice: true },
      { id: 'lanterns', icon: '🏮', name: 'Lantern Style', price: 60, choice: true },
      { id: 'neon', icon: '💡', name: 'Neon Sign', price: 100, desc: 'A glowing pink neon heart sign on the awning.' },
      { id: 'plants', icon: '🪴', name: 'Potted Plants', price: 60, desc: 'Leafy friends and hanging planters around the stall.' },
      { id: 'cat', icon: '🐱', name: 'Stall Cat', price: 80, desc: 'The sleepy street cat moves onto your counter. Customers love her (+₹2 per order).' },
    ],
  };
  const AWNINGS = { orange: ['#ee8a32', 'Orange'], pink: ['#f27fa8', 'Pink'], mint: ['#45b98f', 'Mint'], sky: ['#4f98e0', 'Sky'], berry: ['#9a58c4', 'Berry'] };
  const LANTERNS = {
    classic: { name: 'Classic', cols: [0xe8402a, 0xff9a3a], css: 'linear-gradient(90deg,#e8402a,#ff9a3a)' },
    pastel: { name: 'Pastel', cols: [0xf79ac4, 0x8fd2f5], css: 'linear-gradient(90deg,#f79ac4,#8fd2f5)' },
    golden: { name: 'Golden', cols: [0xffc83a, 0xffa82a], css: 'linear-gradient(90deg,#ffd75a,#ffa82a)' },
    rainbow: { name: 'Rainbow', cols: null, css: 'linear-gradient(90deg,#f55,#fc3,#5c5,#5af,#a5f)' },
  };

  // ---------------------------------------------------------------- save game
  const SAVE_KEY = 'momomia_save2';
  const freshSave = () => ({ day: 1, wallet: 0, total: 0, own: {}, decor: { awning: 'orange', lanterns: 'classic', neon: false, plants: false, cat: false }, regulars: [], started: false });
  let S = freshSave();
  try { const j = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (j && j.day) S = Object.assign(freshSave(), j, { decor: Object.assign(freshSave().decor, j.decor || {}) }); } catch (e) { /* ignore */ }
  function saveGame() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } }
  const has = (id) => !!S.own[id];

  // The player stands behind the counter looking toward +z, so screen-left is +x.
  // Back row (customer side): cooking stations. Front row (your side): plates, prep, chutneys, chai.
  const COUNTER_Y = 1.19;
  const FAR_Z = -0.6, NEAR_Z = -1.26;
  const LAYOUT = {
    food: {
      veg: V(2.86, COUNTER_Y, FAR_Z), paneer: V(2.3, COUNTER_Y, FAR_Z), chicken: V(1.74, COUNTER_Y, FAR_Z),
      springroll: V(1.1, COUNTER_Y, FAR_Z), noodles: V(0.43, COUNTER_Y, FAR_Z),
    },
    stations: { kadhai: V(-0.24, COUNTER_Y, FAR_Z), jhol: V(-0.9, COUNTER_Y, FAR_Z), tandoor: V(-1.55, COUNTER_Y, FAR_Z), chai: V(-2.2, COUNTER_Y, FAR_Z) },
    plates: V(2.12, COUNTER_Y, NEAR_Z),
    prep: V(1.2, COUNTER_Y, NEAR_Z),
    sauces: { red: V(0.22, COUNTER_Y, NEAR_Z), mayo: V(-0.3, COUNTER_Y, NEAR_Z), mint: V(-0.82, COUNTER_Y, NEAR_Z) },
    chaiSpot: V(-1.42, COUNTER_Y, NEAR_Z),
    tipjar: V(-2.02, COUNTER_Y, NEAR_Z),
    cat: V(-2.86, COUNTER_Y, FAR_Z),
    radio: V(3.12, COUNTER_Y, -0.05),
    fan: V(-3.1, COUNTER_Y, -0.08),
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
  const BOWL_MOMO = [V(0.07, 0.05, -0.06), V(0.07, 0.05, 0.07), V(-0.06, 0.05, -0.07), V(-0.06, 0.05, 0.06), V(0.0, 0.1, 0.0)];
  const BOWL_NOODLE = [V(0, 0.04, 0)];
  const pieceLayout = (type, bowl) => bowl ? (FOODS[type].kind === 'noodles' ? BOWL_NOODLE : BOWL_MOMO) : ({ momo: MOMO_LOCAL, roll: ROLL_LOCAL, noodles: NOODLE_LOCAL })[FOODS[type].kind];
  const SAUCE_LOCAL = [V(-0.15, 0.012, -0.07), V(-0.15, 0.012, 0.09)];

  // which festival / weather a day gets
  function themeFor(d) {
    if (d % 7 === 4) return 'holi';
    if (d % 7 === 0) return 'diwali';
    if (d % 3 === 2) return 'rain';
    return 'clear';
  }
  const THEMES = {
    clear: { title: 'A lovely evening', sub: 'Watch the sun set over the street ✨', icon: '🌇' },
    rain: { title: 'Monsoon Day!', sub: 'Rainy days mean hot jhol soup & chai ☔ (soup pot is free today)', icon: '☔' },
    holi: { title: 'Happy Holi!', sub: 'Colours everywhere — festive tips +25% 🎨', icon: '🎨' },
    diwali: { title: 'Happy Diwali!', sub: 'Diyas, fireworks — festive tips +25% 🪔', icon: '🪔' },
  };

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
    MAT.momo_fried = mat(0xffffff, { map: painted('#e3a246', 60), roughness: 0.42 });
    MAT.momo_tandoori = mat(0xffffff, { map: painted('#d4592a', 70), roughness: 0.55 });
    MAT.clay = mat(0xffffff, { map: painted('#b9673a', 40), roughness: 0.9 });
    MAT.clayD = mat(0x7a3e22, { roughness: 0.9 });
    MAT.broth = mat(0xd8652c, { roughness: 0.18, metalness: 0.05 });
    MAT.oil = mat(0xe9b24a, { roughness: 0.12, metalness: 0.25 });
    MAT.chai = mat(0xa2622f, { roughness: 0.25 });
    MAT.brass = mat(0xd9a441, { roughness: 0.3, metalness: 0.85 });
    MAT.iron = mat(0x2b2626, { roughness: 0.4, metalness: 0.7, side: THREE.DoubleSide });
    MAT.glass = mat(0xe8f6ff, { transparent: true, opacity: 0.32, roughness: 0.08, metalness: 0.1, depthWrite: false });
    MAT.gold = mat(0xf2c14e, { roughness: 0.3, metalness: 0.9 });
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
    // paper soup bowl for jhol momos / thukpa
    GEO.soupBowl = new THREE.LatheGeometry([[0, 0], [0.13, 0], [0.17, 0.04], [0.21, 0.12], [0.225, 0.15], [0.215, 0.15], [0.2, 0.12], [0.16, 0.045], [0.12, 0.01], [0, 0.01]].map((a) => new THREE.Vector2(a[0], a[1])), 40);
    GEO.broth = new THREE.CircleGeometry(0.195, 32); GEO.broth.rotateX(-Math.PI / 2);
    // clay kulhad cup for chai
    GEO.kulhad = new THREE.LatheGeometry([[0, 0], [0.05, 0], [0.062, 0.02], [0.074, 0.13], [0.066, 0.13], [0.058, 0.025], [0, 0.02]].map((a) => new THREE.Vector2(a[0], a[1])), 24);
    GEO.chaiTop = new THREE.CircleGeometry(0.066, 20); GEO.chaiTop.rotateX(-Math.PI / 2);
    GEO.umbrella = new THREE.SphereGeometry(0.72, 16, 6, 0, TAU, 0, 1.05);
    GEO.splat = new THREE.CircleGeometry(0.065, 9);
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
  function makePiece(type, i, mod) {
    const k = FOODS[type].kind;
    if (k === 'momo') { const m = makeMomo(type, i === 4, mod); m.rotation.y = i === 4 ? Math.PI : rand(0, TAU); return m; }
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

  function makeMomo(type, face, mod) {
    const def = FOODS[type];
    const g = new THREE.Group();
    const m = M(def.shape === 'crescent' ? GEO.crescentMomo : GEO.roundMomo, (mod === 'fried' || mod === 'tandoori') ? MAT['momo_' + mod] : MAT['momo_' + type], { parent: g });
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
    for (let i = 0; i < 200; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, transparent: true, opacity: 0, depthWrite: false }));
      s.visible = false; s.raycast = () => {}; s.userData = { alive: false };
      scene.add(s); steam.push(s);
    }
  }
  function emitSteam(pos, n, big, color) {
    for (let i = 0; i < n; i++) {
      const s = steam.find((p) => !p.userData.alive);
      if (!s) return;
      const d = s.userData;
      s.material.color.setHex(color || 0xffffff);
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
    LIGHTS.hemi = new THREE.HemisphereLight(0xb4bcff, 0x6b5040, 0.32);
    scene.add(LIGHTS.hemi);
    // warm stall light spilling forward onto customers' faces
    const spill = new THREE.DirectionalLight(0xffd2a0, 0.55);
    spill.position.set(0.5, 5, -7); spill.target.position.set(0, 1, 2);
    scene.add(spill, spill.target);
    LIGHTS.spill = spill;
    // cool rim light from the street side so silhouettes pop
    const rim = new THREE.DirectionalLight(0x8fa8ff, 0.45);
    rim.position.set(4, 6, 12);
    scene.add(rim);
    LIGHTS.rim = rim;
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
    LIGHTS.sun = sun;
  }

  // ---------------------------------------------------------------- environment: time of day, weather, festivals
  const ENV = { tod: 1, rain: 0 };
  const LIGHTS = {};
  const EMISSIVE = [], GLOWS = [], POINTS = [];
  const PAL = {
    eve: { top: 0x4f6fc4, mid: 0xffa47e, bot: 0x5a3a5e, hemiS: 0xffdcc0, hemiI: 0.62, sunC: 0xffb070, sunI: 1.5, spill: 0.3, rimC: 0xffc9a0, rimI: 0.35, glowA: 0xffc89a },
    night: { top: 0x12142e, mid: 0x3b3466, bot: 0x1d1830, hemiS: 0xb4bcff, hemiI: 0.32, sunC: 0xffe6c8, sunI: 1.0, spill: 0.55, rimC: 0x8fa8ff, rimI: 0.45, glowA: 0x000000 },
    rainEve: { top: 0x55617a, mid: 0x939db0, bot: 0x3a4252, hemiS: 0xc8d2e2, hemiI: 0.55, sunC: 0xc8d0e0, sunI: 0.65, glowA: 0x000000 },
    rainNight: { top: 0x0e121c, mid: 0x283042, bot: 0x151a25, hemiS: 0x9fb0d0, hemiI: 0.3, sunC: 0xb8c4e0, sunI: 0.55, glowA: 0x000000 },
  };
  let sky, starPts, moon, moonGlow;
  const clouds = [], fireflies = [], pools = [], splashes = [], fireworks = [];
  let rainLines, puddles, holiGroup, diwaliGroup, diyaFlames = [];
  const _ca = new THREE.Color(), _cb = new THREE.Color(), _cc = new THREE.Color();
  function pal(key) {
    // base (clear) palette by time of day, blended toward the rain palette
    const t = ENV.tod, r = ENV.rain;
    const a = _ca.setHex(PAL.eve[key]).lerp(_cb.setHex(PAL.night[key]), t);
    if (r > 0 && PAL.rainEve[key] !== undefined) a.lerp(_cb.setHex(PAL.rainEve[key]).lerp(_cc.setHex(PAL.rainNight[key]), t), r);
    return a;
  }
  const palN = (key) => {
    const t = ENV.tod, r = ENV.rain;
    let v = lerp(PAL.eve[key], PAL.night[key], t);
    if (PAL.rainEve[key] !== undefined) v = lerp(v, lerp(PAL.rainEve[key], PAL.rainNight[key], t), r);
    return v;
  };
  function buildSky() {
    sky = new THREE.Mesh(new THREE.SphereGeometry(120, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, glowDir: { value: V(0.25, 0.06, 1).normalize() } },
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; uniform vec3 glow; uniform vec3 glowDir; varying vec3 vD;' +
        'void main(){ float h = vD.y; vec3 c = h > 0.0 ? mix(mid, top, pow(clamp(h * 1.6, 0.0, 1.0), 0.7)) : mix(mid, bot, clamp(-h * 3.0, 0.0, 1.0));' +
        ' float s = max(dot(normalize(vD), glowDir), 0.0); c += glow * (pow(s, 6.0) * 0.55 + pow(s, 60.0) * 0.9);' +
        ' gl_FragColor = vec4(pow(c, vec3(0.4545)), 1.0); }',
    }));
    sky.renderOrder = -10;
    sky.raycast = () => {};
    scene.add(sky);
    scene.background = null;
    // soft clouds
    const cloudTex = canvasTex(256, 128, (x) => {
      for (let i = 0; i < 14; i++) {
        const cx = 40 + srand() * 176, cy = 60 + srand() * 34, r = 22 + srand() * 30;
        const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
        g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.65, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill();
      }
    });
    for (let i = 0; i < 14; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, transparent: true, depthWrite: false, fog: false }));
      const front = i % 2 === 0;
      s.position.set(rand(-60, 60), rand(10, 26), front ? rand(45, 75) : rand(-75, -45));
      s.scale.set(rand(22, 34), rand(9, 13), 1);
      s.raycast = () => {};
      s.userData.v = rand(0.3, 0.8);
      scene.add(s); clouds.push(s);
    }
  }
  function registerEnvLights() {
    scene.traverse((o) => {
      if (o.userData.noEnv) return;
      if (o.isMesh && o.material && o.material.emissiveIntensity > 0 && o.material.emissive && o.material.emissive.getHex() !== 0 && !EMISSIVE.some((e) => e.m === o.material)) EMISSIVE.push({ m: o.material, base: o.material.emissiveIntensity });
      if (o.isSprite && o.material.blending === THREE.AdditiveBlending && !o.userData.noEnv) GLOWS.push({ s: o, base: o.material.opacity });
      if (o.isPointLight) POINTS.push({ l: o, base: o.intensity });
    });
  }
  function radialTex(inner) {
    return canvasTex(128, 128, (x) => {
      const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, inner); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    });
  }
  function buildAtmosphere() {
    // warm pools of light on the ground under lamps & the stall
    const pt = radialTex('rgba(255,200,130,.9)');
    [[-5, 0.6, 3.2], [5, 0.6, 3.2], [0, 0.6, 5.5], [0, 0.3, 7]].forEach(([x, z, s]) => {
      const m = M(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: pt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.35 }), { pos: [x, 0.075, z], rot: [-Math.PI / 2, 0, 0], cast: false, recv: false });
      m.raycast = () => {}; pools.push({ m, base: 0.35 });
    });
    [-6.3, -3, 0.35, 3.7, 6.75].forEach((x) => {
      const m = M(new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshBasicMaterial({ map: pt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.3 }), { parent: opposite, pos: [x - 0.4, 0.08, -1.2], rot: [-Math.PI / 2, 0, 0], cast: false, recv: false });
      m.raycast = () => {}; pools.push({ m, base: 0.3 });
    });
    // fireflies by the grass
    const ft = radialTex('rgba(230,255,140,1)');
    for (let i = 0; i < 26; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ft, color: 0xe8ff9a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      const side = i % 3;
      s.userData = { noEnv: true, home: side === 0 ? V(rand(-8, -4.5), rand(0.4, 1.8), rand(-4, 0.5)) : side === 1 ? V(rand(4.5, 8), rand(0.4, 1.8), rand(-4, 0.5)) : V(rand(-8, 8), rand(0.4, 1.6), rand(5.4, 7.6)), ph: rand(0, TAU) };
      s.scale.setScalar(0.16);
      s.raycast = () => {};
      scene.add(s); fireflies.push(s);
    }
    // rain
    const N = 1500, pos = new Float32Array(N * 6);
    for (let i = 0; i < N; i++) { const x = rand(-11, 11), y = rand(0, 15), z = rand(-6, 13); pos.set([x, y, z, x + 0.06, y + 0.38, z], i * 6); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    rainLines = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xd2e2ff, transparent: true, opacity: 0, depthWrite: false }));
    rainLines.frustumCulled = false; rainLines.visible = false; rainLines.raycast = () => {};
    scene.add(rainLines);
    const ringGeo = new THREE.RingGeometry(0.03, 0.05, 16); ringGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 40; i++) {
      const m = M(ringGeo, new THREE.MeshBasicMaterial({ color: 0xdde8ff, transparent: true, opacity: 0, depthWrite: false }), { cast: false, recv: false });
      m.visible = false; m.raycast = () => {}; m.userData.t = rand(0, 1);
      splashes.push(m);
    }
    puddles = new THREE.Group(); scene.add(puddles);
    const pm = mat(0x8fa4c8, { roughness: 0.05, metalness: 0.75, transparent: true, opacity: 0, depthWrite: false });
    [[-3.6, 2.2, 1.3, 0.6], [1.2, 3.4, 1.0, 0.5], [4.6, 2.6, 0.8, 0.45], [-1.4, 4.1, 0.9, 0.4], [6.3, 3.9, 0.7, 0.35], [-6.4, 3.0, 0.9, 0.45], [2.8, 1.9, 0.6, 0.3]].forEach(([x, z, sx, sz]) => {
      const m = M(new THREE.CircleGeometry(1, 24), pm, { parent: puddles, pos: [x, 0.072, z], rot: [-Math.PI / 2, 0, rand(0, 3)], scale: [sx, sz, 1], cast: false });
      m.raycast = () => {};
    });
    puddles.userData.m = pm;
    // ---- Holi: powder splats on the street
    holiGroup = new THREE.Group(); scene.add(holiGroup);
    const splatTex = (hex) => canvasTex(128, 128, (x) => {
      x.fillStyle = hex;
      for (let i = 0; i < 18; i++) { x.globalAlpha = 0.25 + srand() * 0.5; x.beginPath(); x.arc(64 + (srand() - 0.5) * 70, 64 + (srand() - 0.5) * 70, 6 + srand() * 22, 0, TAU); x.fill(); }
    });
    ['#ff4fa0', '#3fd06a', '#ffd23a', '#4fa8ff', '#b05fff', '#ff7a2a'].forEach((h, i) => {
      const tx = splatTex(h);
      for (let k = 0; k < 3; k++) {
        const m = M(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false }), { parent: holiGroup, pos: [rand(-7, 7), 0.074 + i * 0.001, rand(1.0, 4.6)], rot: [-Math.PI / 2, 0, rand(0, 3)], scale: rand(0.7, 1.4), cast: false });
        m.raycast = () => {};
      }
    });
    holiGroup.visible = false;
    // ---- Diwali: diyas along the counter & street, rangoli, extra fairy lights
    diwaliGroup = new THREE.Group(); scene.add(diwaliGroup);
    const diyaGeo = new THREE.LatheGeometry([[0, 0], [0.05, 0], [0.075, 0.03], [0.08, 0.045], [0.07, 0.045], [0.055, 0.025], [0, 0.02]].map((a) => new THREE.Vector2(a[0], a[1])), 16);
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd25a, toneMapped: false });
    const diya = (x, y, z) => {
      const g = new THREE.Group(); g.position.set(x, y, z); diwaliGroup.add(g);
      M(diyaGeo, MAT.clay, { parent: g });
      const f = M(new THREE.SphereGeometry(0.022, 8, 6), flameMat, { parent: g, pos: [0, 0.07, 0], scale: [1, 1.8, 1], cast: false });
      const gl = glow(V(0, 0.08, 0), 0xffb040, 0.45, 0, g); gl.userData.noEnv = true;
      diyaFlames.push({ f, ph: rand(0, TAU) });
    };
    for (let i = 0; i < 9; i++) diya(-3.0 + i * 0.75, COUNTER_Y, 0.02);
    for (let i = 0; i < 12; i++) diya(-6.6 + i * 1.2, 0.07, 0.35);
    [-6.3, -3, 0.35, 3.7, 6.75].forEach((x) => { diya(x - 0.9, 0.07, 5.4); diya(x + 0.9, 0.07, 5.4); });
    const rangoli = canvasTex(512, 512, (x) => {
      const c = 256;
      const ring = (r, n, col, s) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; x.fillStyle = col; x.beginPath(); x.ellipse(c + Math.cos(a) * r, c + Math.sin(a) * r, s, s * 0.55, a, 0, TAU); x.fill(); } };
      x.fillStyle = '#ffffff'; x.beginPath(); x.arc(c, c, 236, 0, TAU); x.fill();
      x.fillStyle = '#e8402a'; x.beginPath(); x.arc(c, c, 226, 0, TAU); x.fill();
      ring(196, 24, '#ffd23a', 26); ring(150, 16, '#ff4fa0', 30); ring(104, 12, '#3fd06a', 26); ring(62, 8, '#4fa8ff', 22);
      x.fillStyle = '#fff4e0'; x.beginPath(); x.arc(c, c, 34, 0, TAU); x.fill();
      x.fillStyle = '#ff9a3a'; x.beginPath(); x.arc(c, c, 20, 0, TAU); x.fill();
    });
    const rm = M(new THREE.CircleGeometry(0.95, 40), mat(0xffffff, { map: rangoli, roughness: 1 }), { parent: diwaliGroup, pos: [0, 0.075, 3.35], rot: [-Math.PI / 2, 0, 0], cast: false });
    rm.raycast = () => {};
    diwaliGroup.visible = false;
    // firework sparks
    for (let i = 0; i < 260; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      s.visible = false; s.raycast = () => {}; s.userData = { alive: false, noEnv: true };
      scene.add(s); fireworks.push(s);
    }
  }
  let fwTimer = 2, holiTimer = 1;
  function launchFirework() {
    const front = G.camT > 0.5;
    const origin = V(rand(-14, 14), rand(9, 15), front ? rand(16, 28) : rand(-28, -16));
    const col = new THREE.Color().setHSL(Math.random(), 0.9, 0.62);
    const col2 = new THREE.Color().setHSL(Math.random(), 0.9, 0.7);
    let n = 0;
    for (const s of fireworks) {
      if (s.userData.alive) continue;
      const d = s.userData;
      const v = V(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(rand(3.2, 4.4));
      d.alive = true; d.life = 0; d.max = rand(1.1, 1.6); d.v = v;
      s.position.copy(origin);
      s.material.color.copy(n % 3 ? col : col2);
      s.visible = true;
      if (++n >= 44) break;
    }
    setTimeout(() => SFX.boom(), 120);
  }
  function updateEnv(dt) {
    const inDay = G.mode === 'playing' || G.mode === 'paused';
    const tTod = inDay ? smooth(0, 1, 1 - G.timeLeft / DAY_LENGTH) : (G.mode === 'dayEnd' ? 1 : 0.92);
    ENV.tod += clamp(tTod - ENV.tod, -dt * 0.7, dt * 0.7);
    const tRain = G.theme === 'rain' ? 1 : 0;
    ENV.rain += clamp(tRain - ENV.rain, -dt * 0.5, dt * 0.5);
    const t = ENV.tod, r = ENV.rain;
    // sky
    sky.position.copy(camera.position);
    const u = sky.material.uniforms;
    u.top.value.copy(pal('top')); u.mid.value.copy(pal('mid')); u.bot.value.copy(pal('bot'));
    u.glow.value.copy(pal('glowA')).multiplyScalar(1 - r);
    // lights
    LIGHTS.hemi.color.copy(pal('hemiS')); LIGHTS.hemi.intensity = palN('hemiI');
    LIGHTS.sun.color.copy(pal('sunC')); LIGHTS.sun.intensity = palN('sunI');
    LIGHTS.sun.position.set(lerp(-13, -6, t), lerp(6.5, 12, t), lerp(5, 8, t));
    LIGHTS.spill.intensity = lerp(PAL.eve.spill, PAL.night.spill, t);
    LIGHTS.rim.color.copy(_ca.setHex(PAL.eve.rimC).lerp(_cb.setHex(PAL.night.rimC), t));
    LIGHTS.rim.intensity = lerp(PAL.eve.rimI, PAL.night.rimI, t);
    // lamps, lanterns & windows glow brighter as it gets dark
    const lf = lerp(0.35, 1, t) + r * 0.15;
    EMISSIVE.forEach((e) => (e.m.emissiveIntensity = e.base * lf));
    GLOWS.forEach((g) => (g.s.material.opacity = g.base * lf));
    POINTS.forEach((p) => (p.l.intensity = p.base * lf));
    pools.forEach((p) => (p.m.material.opacity = p.base * smooth(0.25, 1, t)));
    starPts.material.opacity = 0.85 * smooth(0.45, 1, t) * (1 - r);
    moon.material.opacity = smooth(0.35, 0.9, t) * (1 - r * 0.8); moon.material.transparent = true;
    moonGlow.material.opacity = 0.8 * smooth(0.35, 0.9, t) * (1 - r);
    clouds.forEach((c) => {
      c.position.x += c.userData.v * dt; if (c.position.x > 70) c.position.x = -70;
      c.material.color.copy(_ca.setHex(0xffc8b8).lerp(_cb.setHex(0x3a3658), t)).lerp(_cb.setHex(t > 0.5 ? 0x2a3040 : 0x9aa2b2), r);
      c.material.opacity = lerp(0.85, 0.45, t) + r * 0.45;
    });
    fireflies.forEach((f) => {
      const d = f.userData, k = G.time * 0.6 + d.ph;
      f.position.set(d.home.x + Math.sin(k) * 0.6, d.home.y + Math.sin(k * 1.7) * 0.25, d.home.z + Math.cos(k * 0.8) * 0.5);
      f.material.opacity = smooth(0.6, 1, t) * (1 - r) * (0.5 + 0.5 * Math.sin(G.time * 3 + d.ph * 3));
      f.visible = f.material.opacity > 0.01;
    });
    // rain
    rainLines.visible = r > 0.01;
    if (rainLines.visible) {
      rainLines.material.opacity = 0.42 * r;
      const a = rainLines.geometry.attributes.position.array;
      for (let i = 0; i < a.length; i += 6) {
        let y = a[i + 1] - 15 * dt, x = a[i] - 1.0 * dt;
        if (y < 0) { y += 15; x = rand(-11, 11); a[i + 2] = a[i + 5] = rand(-6, 13); }
        a[i] = x; a[i + 1] = y; a[i + 3] = x + 0.06; a[i + 4] = y + 0.38;
      }
      rainLines.geometry.attributes.position.needsUpdate = true;
    }
    splashes.forEach((m) => {
      const d = m.userData;
      d.t += dt * 2.2;
      if (d.t >= 1) {
        d.t = 0;
        if (Math.random() < 0.5) m.position.set(rand(-7.5, 7.5), 0.08, rand(0.4, 5.2));
        else m.position.set(rand(-3.2, 3.2), COUNTER_Y + 0.08, rand(-1.8, 0.1));
        if (m.position.y > 1 && Math.random() < 0.7) m.position.set(rand(-7.5, 7.5), 0.08, rand(0.4, 5.2)); // the awning keeps most rain off the counter
      }
      m.visible = r > 0.05;
      m.scale.setScalar(0.5 + d.t * 2.2);
      m.material.opacity = (1 - d.t) * 0.6 * r;
    });
    puddles.userData.m.opacity = 0.5 * r;
    LIGHTS.streetMat.roughness = lerp(0.85, 0.32, r);
    LIGHTS.streetMat.color.setHex(0xffffff).lerp(_cb.setHex(0x9aa2b6), r * 0.8);
    // festivals
    holiGroup.visible = G.theme === 'holi';
    diwaliGroup.visible = G.theme === 'diwali';
    if (diwaliGroup.visible) {
      diyaFlames.forEach((d) => { const k = 1 + Math.sin(G.time * 13 + d.ph) * 0.15 + Math.sin(G.time * 7.3 + d.ph * 2) * 0.1; d.f.scale.set(k, 1.8 * k, k); });
      fwTimer -= dt;
      if (fwTimer <= 0) { fwTimer = rand(0.9, 2.2) * (G.mode === 'playing' ? 1.3 : 1); launchFirework(); }
    }
    for (const s of fireworks) {
      const d = s.userData;
      if (!d.alive) continue;
      d.life += dt;
      const k = d.life / d.max;
      if (k >= 1) { d.alive = false; s.visible = false; continue; }
      d.v.multiplyScalar(1 - dt * 1.6); d.v.y -= 2.2 * dt;
      s.position.addScaledVector(d.v, dt);
      s.scale.setScalar(lerp(0.9, 0.25, k));
      s.material.opacity = (1 - k) * (0.7 + 0.3 * Math.sin(d.life * 40));
    }
    if (G.theme === 'holi') {
      holiTimer -= dt;
      if (holiTimer <= 0) {
        holiTimer = rand(1.0, 2.4);
        const c = pick(HOLI);
        emitSteam(V(rand(-6.5, 6.5), rand(0.6, 1.4), rand(3.4, 4.8)), 10, true, c);
        if (Math.random() < 0.5) setTimeout(() => SFX.poof(), 30);
      }
    }
  }

  // ---------------------------------------------------------------- world
  const interactives = [];
  const PROPS = { food: {}, sauces: {}, plates: null, prepRing: null };
  let opposite;
  const swingers = [];
  const AWNING_MATS = [], LANTERN_REFS = [];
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
    buildSky();
    buildAtmosphere();
  }

  function buildBase() {
    const tiles = canvasTex(256, 256, (x) => {
      x.fillStyle = '#6e665c'; x.fillRect(0, 0, 256, 256);
      const cols = ['#a9a294', '#9d9586', '#b3ab9b', '#958d7e'];
      for (let r = 0; r < 4; r++) for (let c = -1; c < 4; c++) { x.fillStyle = cols[(r * 3 + c + 8) % 4]; rr(x, c * 64 + (r % 2) * 32 + 3, r * 64 + 3, 58, 58, 8); x.fill(); }
    }, [8, 3]);
    M(rbox(17, 1.2, 12.6, 0.25), mat(C.earth, { map: painted('#5a3a2a', 30) }), { pos: [0, -0.62, 1.4] });
    M(rbox(17.2, 0.22, 12.8, 0.1), mat(C.grass, { map: painted('#98ad48', 30) }), { pos: [0, -0.06, 1.4] });
    LIGHTS.streetMat = mat(0xffffff, { map: tiles });
    M(new THREE.PlaneGeometry(15.6, 4.2), LIGHTS.streetMat, { rot: [-Math.PI / 2, 0, 0], pos: [0, 0.06, 2.35], cast: false });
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
      const m1 = mat(col, { map: painted(i % 2 ? '#fbeed3' : '#ee8a32', 18) }), m2 = mat(col);
      if (!(i % 2)) AWNING_MATS.push(m1, m2);
      M(rbox(0.82, 0.08, 2.4, 0.03), m1, { parent: aw, pos: [-3.28 + i * 0.82, 0, 0] });
      M(new THREE.CylinderGeometry(0.41, 0.41, 0.08, 16, 1, false, 0, Math.PI), m2, { parent: aw, pos: [-3.28 + i * 0.82, 0, 1.2], rot: [0, Math.PI / 2, 0], scale: [1, 1, 0.6] });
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
    M(rbox(6.6, 1.05, 1.8, 0.07), mat(C.orange, { map: painted('#ee8a32', 22) }), { ...P, pos: [0, 0.55, -0.9] });
    M(new THREE.PlaneGeometry(4.2, 0.82), mat(0xffffff, { map: signTex('Momo Mia', 1024, 200, '#fbeed3', '#e2621f', 120, true) }), { ...P, pos: [0, 0.55, 0.012], cast: false });
    const top = canvasTex(512, 128, (x) => {
      for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? '#e0a463' : '#e8ae6e'; x.fillRect(0, i * 22, 512, 21); x.fillStyle = 'rgba(110,60,25,.45)'; x.fillRect(0, i * 22 + 21, 512, 1); }
    });
    M(rbox(6.9, 0.14, 2.05, 0.05), mat(0xffffff, { map: top }), { ...P, pos: [0, 1.12, -0.9] });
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
    M(new THREE.PlaneGeometry(6.5, 0.98), mat(0xffffff, { map: cab, roughness: 0.8 }), { ...P, pos: [0, 0.55, -1.812], rot: [0, Math.PI, 0], cast: false });
    // lanterns + hanging bulb
    lantern(-3.25, 2.75, -1.55, 0xe8402a, stall);
    lantern(3.25, 2.75, -1.55, 0xff9a3a, stall);
    [-2.2, -1.1, 1.1, 2.2].forEach((x, i) => lantern(x, 3.02, -1.62, i % 2 ? 0xff9a3a : 0xe8402a, stall, 0.45));
    M(new THREE.CylinderGeometry(0.008, 0.008, 0.6, 4), mat(0x222222), { ...P, pos: [-1.14, 3.55, -2.4], cast: false });
    M(new THREE.SphereGeometry(0.09, 12, 10), mat(0xfff0b0, { emissive: 0xffe08a, emissiveIntensity: 2 }), { ...P, pos: [-1.14, 3.22, -2.4], cast: false });
    glow(V(-1.14, 3.22, -2.4), 0xffc070, 1.4, 2.0, stall);
  }
  function lantern(x, y, z, color, parent, size) {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    g.scale.setScalar(size || 1);
    M(new THREE.CylinderGeometry(0.01, 0.01, 0.5, 4), mat(0x222222), { parent: g, pos: [0, 0.55, 0], cast: false });
    const lm = mat(color, { emissive: color, emissiveIntensity: 0.9 });
    M(new THREE.SphereGeometry(0.28, 16, 12), lm, { parent: g, scale: [1, 1.2, 1], cast: false });
    for (let k = 0; k < 4; k++) M(new THREE.TorusGeometry(0.285, 0.008, 4, 24), mat(0x3a2216), { parent: g, rot: [0, k * Math.PI / 4, 0], scale: [1, 1.2, 1], cast: false });
    [-1, 1].forEach((k) => M(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 12), mat(0x3a2216), { parent: g, pos: [0, k * 0.33, 0], cast: false }));
    M(new THREE.CylinderGeometry(0.006, 0.006, 0.22, 4), mat(0xd9482a), { parent: g, pos: [0, -0.47, 0], cast: false });
    const gl = glow(V(0, 0, 0), color, 2.2, 2.2, g);
    LANTERN_REFS.push({ m: lm, g: gl, light: g.children.find((o) => o.isPointLight), i: LANTERN_REFS.length });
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
    labelBox(w, w * 0.4, 0.04, t, C.creamD, { parent, pos: [0, y + (zFront === null ? 0 : 0.07), zBack + (zFront === null ? 0 : 0.04)], rot: [0.25, Math.PI, 0] });
    if (zFront !== null) labelBox(w, w * 0.4, 0.04, t, C.creamD, { parent, pos: [0, y, zFront], rot: [-0.2, 0, 0] });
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
      g.userData.pile = pile;
      // the shop's "Second Wok": a smaller wok tucked behind
      const w2 = new THREE.Group(); w2.position.set(-0.05, 0.26, 0.36); w2.scale.setScalar(0.7); g.add(w2);
      M(new THREE.CylinderGeometry(0.25, 0.27, 0.3, 16), MAT.stove, { parent: w2, pos: [0, -0.2, 0] });
      M(new THREE.LatheGeometry(wp, 24), MAT.wok, { parent: w2 });
      const p2 = makePiece('noodles', 0); p2.position.set(0, -0.085, 0); p2.scale.setScalar(1.2); w2.add(p2);
      w2.visible = false;
      g.userData.wok2 = w2;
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
    propLabels('PLATES', '#8a5a38', ps, 0.05, -0.36, null, 0.44);
    setInteract(ps, 'plates', 'plates', new THREE.CylinderGeometry(0.34, 0.34, 0.35, 12), V(0, 0.12, 0));
    PROPS.plates = ps;

    // prep tray + guide ring
    M(new THREE.CylinderGeometry(0.34, 0.34, 0.025, 28), mat(0xffffff, { map: painted('#d9a46a', 24) }), { pos: [LAYOUT.prep.x, COUNTER_Y + 0.013, LAYOUT.prep.z] });
    M(new THREE.TorusGeometry(0.34, 0.016, 6, 40), mat(0xa86b3e), { rot: [Math.PI / 2, 0, 0], pos: [LAYOUT.prep.x, COUNTER_Y + 0.026, LAYOUT.prep.z] });
    PROPS.prepRing = M(new THREE.TorusGeometry(0.32, 0.018, 6, 40), basic(0xfff1a8, { transparent: true, opacity: 0 }), { rot: [Math.PI / 2, 0, 0], pos: [LAYOUT.prep.x, COUNTER_Y + 0.04, LAYOUT.prep.z], cast: false });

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
      propLabels(sl[k][0], sl[k][1], g, 0.06, -0.28, null, 0.38);
      setInteract(g, 'sauce', k, new THREE.CylinderGeometry(0.24, 0.24, 0.3, 12), V(0, 0.1, 0));
      PROPS.sauces[k] = g;
    });

    // vendor (you!) — visible in the diorama, hidden once you step behind the counter
    buildStations();
    buildDecorProps();
    vendor = makeCharacter({ skin: 0xc98d62, shirt: 0xee8a32, hair: 0x1a1412, style: 'band', apron: true });
    vendor.root.position.set(-0.3, 0.3, -2.45);
    vendor.root.scale.setScalar(1.15);
    setMood(vendor, 'happy');
    scene.add(vendor.root);
  }

  // ------------------------- unlockable stations (kadhai, jhol pot, tandoor, chai)
  function stove(g, r) {
    M(new THREE.CylinderGeometry(r, r + 0.02, 0.08, 20), MAT.stove, { parent: g, pos: [0, 0.04, 0] });
    flames(g, r * 0.72);
  }
  function buildStations() {
    PROPS.stations = {};
    // frying kadhai with bubbling oil
    {
      const g = new THREE.Group(); g.position.copy(LAYOUT.stations.kadhai); scene.add(g);
      stove(g, 0.25);
      const k = new THREE.Group(); k.position.y = 0.19; g.add(k);
      const kp = [[0, -0.1], [0.1, -0.095], [0.19, -0.05], [0.25, 0.03], [0.26, 0.06], [0.25, 0.06], [0.24, 0.035], [0.18, -0.04], [0.1, -0.083], [0, -0.087]].map((a) => new THREE.Vector2(a[0], a[1]));
      M(new THREE.LatheGeometry(kp, 32), MAT.iron, { parent: k });
      [-1, 1].forEach((sx) => M(new THREE.TorusGeometry(0.05, 0.014, 6, 12), MAT.iron, { parent: k, pos: [sx * 0.28, 0.05, 0], rot: [0, 0, Math.PI / 2] }));
      M(new THREE.CircleGeometry(0.215, 28), MAT.oil, { parent: k, pos: [0, 0.01, 0], rot: [-Math.PI / 2, 0, 0], cast: false });
      const bubbles = new THREE.Group(); k.add(bubbles);
      for (let i = 0; i < 9; i++) M(new THREE.SphereGeometry(0.014, 6, 4), mat(0xfff0b8, { roughness: 0.1 }), { parent: bubbles, pos: [Math.cos(i * 2.4) * rand(0.03, 0.17), 0.015, Math.sin(i * 2.4) * rand(0.03, 0.17)], cast: false });
      propLabels('FRY', '#c8641e', g, 0.08, -0.33, 0.33, 0.4);
      g.userData.pan = k; g.userData.bubbles = bubbles;
      setInteract(g, 'station', 'kadhai', new THREE.CylinderGeometry(0.34, 0.34, 0.45, 12), V(0, 0.2, 0));
      PROPS.stations.kadhai = g;
    }
    // jhol soup pot
    {
      const g = new THREE.Group(); g.position.copy(LAYOUT.stations.jhol); scene.add(g);
      stove(g, 0.25);
      M(new THREE.CylinderGeometry(0.27, 0.24, 0.34, 28, 1, true), MAT.bowl, { parent: g, pos: [0, 0.26, 0] });
      M(new THREE.CylinderGeometry(0.24, 0.24, 0.02, 28), MAT.metalD, { parent: g, pos: [0, 0.1, 0] });
      M(new THREE.TorusGeometry(0.27, 0.018, 6, 28), MAT.metalD, { parent: g, pos: [0, 0.43, 0], rot: [Math.PI / 2, 0, 0] });
      M(new THREE.CircleGeometry(0.262, 28), MAT.broth, { parent: g, pos: [0, 0.38, 0], rot: [-Math.PI / 2, 0, 0], cast: false });
      for (let i = 0; i < 6; i++) M(new THREE.SphereGeometry(0.03, 6, 4), mat(i % 2 ? 0x5aaa3c : 0xf2cf6a), { parent: g, pos: [Math.cos(i * 1.9) * 0.15, 0.385, Math.sin(i * 1.9) * 0.15], scale: [1, 0.4, 1], cast: false });
      const ladle = new THREE.Group(); ladle.position.set(0.08, 0.38, 0.05); ladle.rotation.set(0.2, 0, -0.5); g.add(ladle);
      M(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 6), MAT.metalD, { parent: ladle, pos: [0, 0.2, 0] });
      M(new THREE.SphereGeometry(0.06, 12, 8, 0, TAU, Math.PI / 2, Math.PI / 2), MAT.bowl, { parent: ladle, pos: [0, -0.02, 0] });
      propLabels('JHOL', '#c8461e', g, 0.08, -0.34, 0.34, 0.42);
      g.userData.ladle = ladle;
      setInteract(g, 'station', 'jhol', new THREE.CylinderGeometry(0.34, 0.34, 0.6, 12), V(0, 0.28, 0));
      PROPS.stations.jhol = g;
    }
    // mini clay tandoor
    {
      const g = new THREE.Group(); g.position.copy(LAYOUT.stations.tandoor); scene.add(g);
      const tp = [[0, 0], [0.2, 0], [0.26, 0.12], [0.26, 0.26], [0.2, 0.42], [0.15, 0.46], [0.13, 0.45], [0.16, 0.4], [0.19, 0.26], [0.18, 0.08], [0, 0.07]].map((a) => new THREE.Vector2(a[0], a[1]));
      M(new THREE.LatheGeometry(tp, 32), MAT.clay, { parent: g });
      M(new THREE.TorusGeometry(0.14, 0.022, 6, 24), MAT.clayD, { parent: g, pos: [0, 0.46, 0], rot: [Math.PI / 2, 0, 0] });
      M(new THREE.TorusGeometry(0.262, 0.016, 6, 28), MAT.clayD, { parent: g, pos: [0, 0.2, 0], rot: [Math.PI / 2, 0, 0] });
      const ember = M(new THREE.CircleGeometry(0.13, 20), mat(0xff7a2a, { emissive: 0xff5a10, emissiveIntensity: 1.6 }), { parent: g, pos: [0, 0.4, 0], rot: [-Math.PI / 2, 0, 0], cast: false });
      ember.userData.noEnv = true;
      glow(V(0, 0.5, 0), 0xff7a30, 0.9, 0, g);
      [[-0.05, 0.4], [0.06, -0.35]].forEach(([x, r]) => M(new THREE.CylinderGeometry(0.007, 0.007, 0.5, 4), MAT.metalD, { parent: g, pos: [x, 0.58, 0], rot: [0, 0, r] }));
      propLabels('TANDOOR', '#b8461e', g, 0.08, -0.3, 0.3, 0.46);
      g.userData.ember = ember;
      setInteract(g, 'station', 'tandoor', new THREE.CylinderGeometry(0.32, 0.32, 0.65, 12), V(0, 0.3, 0));
      PROPS.stations.tandoor = g;
    }
    // chai kettle + clay cups
    {
      const g = new THREE.Group(); g.position.copy(LAYOUT.stations.chai); scene.add(g);
      stove(g, 0.18);
      const kettle = new THREE.Group(); kettle.position.set(0.02, 0.1, 0); g.add(kettle);
      M(GEO.sphere, MAT.brass, { parent: kettle, pos: [0, 0.14, 0], scale: [0.17, 0.15, 0.17] });
      M(new THREE.CylinderGeometry(0.09, 0.12, 0.05, 18), MAT.brass, { parent: kettle, pos: [0, 0.28, 0] });
      M(new THREE.SphereGeometry(0.03, 10, 8), MAT.wood, { parent: kettle, pos: [0, 0.32, 0] });
      M(new THREE.CylinderGeometry(0.018, 0.03, 0.2, 8), MAT.brass, { parent: kettle, pos: [-0.19, 0.2, 0], rot: [0, 0, 0.9] });
      M(new THREE.TorusGeometry(0.11, 0.014, 6, 16, Math.PI), MAT.wood, { parent: kettle, pos: [0, 0.3, 0], rot: [0, Math.PI / 2, 0] });
      for (let i = 0; i < 3; i++) M(GEO.kulhad, MAT.clay, { parent: g, pos: [0.22, i * 0.03, 0.12 - i * 0.002], rot: [0, i, 0] });
      M(GEO.kulhad, MAT.clay, { parent: g, pos: [0.22, 0, -0.1] });
      propLabels('CHAI', '#8a4a2a', g, 0.08, -0.3, 0.3, 0.4);
      g.userData.kettle = kettle;
      emitters.push({ pos: g.position.clone().add(V(-0.2, 0.42, 0)), rate: 0.9, station: g });
      setInteract(g, 'station', 'chai', new THREE.BoxGeometry(0.62, 0.55, 0.5), V(0.04, 0.25, 0));
      PROPS.stations.chai = g;
    }
  }

  // ------------------------- shop decor & upgrades that live on / around the stall
  const DECO = {};
  function buildDecorProps() {
    // table fan facing the customers
    {
      const g = new THREE.Group(); g.position.copy(LAYOUT.fan); scene.add(g);
      const fm = mat(0x7fc8c0, { roughness: 0.4 });
      M(new THREE.CylinderGeometry(0.13, 0.15, 0.04, 18), fm, { parent: g, pos: [0, 0.02, 0] });
      M(new THREE.CylinderGeometry(0.02, 0.02, 0.32, 8), fm, { parent: g, pos: [0, 0.18, 0] });
      const head = new THREE.Group(); head.position.y = 0.4; g.add(head);
      M(GEO.sphere, fm, { parent: head, scale: [0.06, 0.06, 0.08], pos: [0, 0, -0.04] });
      M(new THREE.TorusGeometry(0.17, 0.008, 4, 28), MAT.metal, { parent: head, pos: [0, 0, 0.05] });
      for (let k = 0; k < 6; k++) M(new THREE.TorusGeometry(0.17, 0.004, 3, 20, Math.PI), MAT.metal, { parent: head, pos: [0, 0, 0.04], rot: [0, Math.PI / 2, k * Math.PI / 6], scale: [1, 1, 0.25] });
      const rotor = new THREE.Group(); rotor.position.z = 0.05; head.add(rotor);
      for (let k = 0; k < 3; k++) M(new THREE.SphereGeometry(1, 10, 6), mat(0xfff6e6), { parent: rotor, pos: [Math.cos(k * TAU / 3) * 0.08, Math.sin(k * TAU / 3) * 0.08, 0], scale: [0.075, 0.04, 0.008], rot: [0, 0, k * TAU / 3] });
      M(new THREE.SphereGeometry(0.025, 8, 6), fm, { parent: rotor });
      g.userData = { head, rotor };
      DECO.fan = g;
    }
    // retro radio
    {
      const g = new THREE.Group(); g.position.copy(LAYOUT.radio); g.rotation.y = 0.5; scene.add(g);
      M(rbox(0.36, 0.22, 0.14, 0.04), mat(0xd9482a, { map: painted('#d9482a', 30) }), { parent: g, pos: [0, 0.11, 0] });
      [-1, 1].forEach((k) => M(new THREE.CircleGeometry(0.065, 18), mat(0x3a2a22), { parent: g, pos: [k * 0.09, 0.11, 0.072], cast: false }));
      [-1, 1].forEach((k) => M(new THREE.CircleGeometry(0.065, 18), mat(0x3a2a22), { parent: g, pos: [k * 0.09, 0.11, -0.072], rot: [0, Math.PI, 0], cast: false }));
      M(new THREE.CylinderGeometry(0.004, 0.004, 0.3, 4), MAT.metalD, { parent: g, pos: [0.12, 0.35, 0], rot: [0, 0, -0.4] });
      M(rbox(0.22, 0.03, 0.06, 0.01), mat(0xfbeed3), { parent: g, pos: [0, 0.235, 0] });
      DECO.radio = g;
    }
    // tip jar with coins that pile up
    {
      const g = new THREE.Group(); g.position.copy(LAYOUT.tipjar); scene.add(g);
      const jarMat = mat(0xbfe6ff, { transparent: true, opacity: 0.45, roughness: 0.05, metalness: 0.2, depthWrite: false, side: THREE.DoubleSide });
      M(new THREE.CylinderGeometry(0.11, 0.1, 0.26, 18, 1, true), jarMat, { parent: g, pos: [0, 0.13, 0], cast: false });
      M(new THREE.CylinderGeometry(0.1, 0.1, 0.01, 18), jarMat, { parent: g, pos: [0, 0.005, 0], cast: false });
      M(new THREE.TorusGeometry(0.11, 0.016, 6, 18), mat(0xd9a441, { metalness: 0.7, roughness: 0.3 }), { parent: g, pos: [0, 0.26, 0], rot: [Math.PI / 2, 0, 0], cast: false });
      M(new THREE.TorusGeometry(0.06, 0.012, 6, 14), mat(0xd9482a), { parent: g, pos: [0, 0.2, 0.0], rot: [Math.PI / 2, 0, 0], scale: [1.6, 1, 1], cast: false });
      const coins = new THREE.Group(); g.add(coins);
      for (let i = 0; i < 24; i++) { const c = M(new THREE.CylinderGeometry(0.03, 0.03, 0.008, 10), MAT.gold, { parent: coins, pos: [rand(-0.06, 0.06), 0.01 + Math.floor(i / 4) * 0.012, rand(-0.06, 0.06)], rot: [rand(-0.4, 0.4), 0, rand(-0.4, 0.4)] }); c.visible = false; }
      labelBox(0.26, 0.1, 0.02, signTex('TIPS', 256, 100, '#fff6e6', '#c08a2a', 54), C.creamD, { parent: g, pos: [0, 0.12, -0.115], rot: [0, Math.PI, 0] });
      g.userData.coins = coins;
      DECO.tipjar = g;
    }
    // the stall cat, curled up on a cushion
    {
      const g = new THREE.Group(); g.position.copy(LAYOUT.cat); g.rotation.y = Math.PI + 0.5; scene.add(g);
      M(new THREE.CylinderGeometry(0.24, 0.26, 0.06, 20), mat(0xd9482a, { map: painted('#d9482a', 30) }), { parent: g, pos: [0, 0.03, 0] });
      const cat = makeCat(); cat.position.y = 0.04; g.add(cat);
      g.userData.cat = cat;
      DECO.cat = g;
    }
    // neon heart sign hanging from the awning
    {
      const g = new THREE.Group(); g.position.set(0, 3.2, -1.6); g.scale.setScalar(0.85); scene.add(g);
      const neonTex = (flip) => canvasTex(512, 160, (x, w, h) => {
        if (flip) { x.translate(w, 0); x.scale(-1, 1); }
        x.font = `700 92px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.shadowColor = '#ff4fa8'; x.shadowBlur = 26; x.lineWidth = 9; x.strokeStyle = '#ff7cc4';
        x.save(); if (flip) { x.translate(w, 0); x.scale(-1, 1); }
        x.strokeText('momo', 220, 84); x.fillStyle = '#fff0fa'; x.fillText('momo', 220, 84);
        x.restore();
        x.fillStyle = '#ff5aa8'; x.beginPath(); const hx = flip ? 70 : 440, hy = 80; x.moveTo(hx, hy + 34); x.bezierCurveTo(hx - 60, hy - 6, hx - 26, hy - 54, hx, hy - 18); x.bezierCurveTo(hx + 26, hy - 54, hx + 60, hy - 6, hx, hy + 34); x.fill();
      });
      M(rbox(1.3, 0.42, 0.04, 0.02), mat(0x2a1f2e), { parent: g });
      M(new THREE.PlaneGeometry(1.24, 0.39), new THREE.MeshBasicMaterial({ map: neonTex(false), transparent: true, toneMapped: false }), { parent: g, pos: [0, 0, 0.025], cast: false });
      M(new THREE.PlaneGeometry(1.24, 0.39), new THREE.MeshBasicMaterial({ map: neonTex(true), transparent: true, toneMapped: false }), { parent: g, pos: [0, 0, -0.025], rot: [0, Math.PI, 0], cast: false });
      [-0.5, 0.5].forEach((x) => M(new THREE.CylinderGeometry(0.005, 0.005, 0.2, 4), mat(0x222222), { parent: g, pos: [x, 0.3, 0], cast: false }));
      const pl = new THREE.PointLight(0xff5aa8, 1.4, 4, 1.6); pl.position.z = 0.3; g.add(pl);
      glow(V(0, 0, 0.05), 0xff5aa8, 1.8, 0, g);
      DECO.neon = g;
    }
    // potted plants & hanging planters
    {
      const g = new THREE.Group(); scene.add(g);
      const pot = (x, z, s, c) => {
        const p = new THREE.Group(); p.position.set(x, 0, z); p.scale.setScalar(s); g.add(p);
        M(new THREE.CylinderGeometry(0.26, 0.2, 0.4, 14), mat(c, { map: painted('#' + c.toString(16).padStart(6, '0'), 30) }), { parent: p, pos: [0, 0.2, 0] });
        for (let i = 0; i < 7; i++) M(new THREE.SphereGeometry(0.2, 10, 8), mat(i % 2 ? 0x4f9a35 : 0x6cbf4a), { parent: p, pos: [Math.cos(i * 0.9) * 0.15, 0.5 + (i % 3) * 0.12, Math.sin(i * 0.9) * 0.15] });
        M(new THREE.SphereGeometry(0.05, 8, 6), mat(0xf27fa8), { parent: p, pos: [0.1, 0.78, 0.08] });
      };
      pot(4.05, -0.7, 1, 0x4f8fd6); pot(-4.0, -1.5, 0.8, 0xe8b23a); pot(4.0, -3.4, 1.2, 0xd9482a); pot(-4.3, -3.3, 1.1, 0x5fb3a3);
      pot(-7.6, 4.9, 0.9, 0xc8642a); pot(7.5, 5.0, 0.9, 0x4f8fd6);
      [-3.5, 3.5].forEach((x) => {
        const h = new THREE.Group(); h.position.set(x, 2.25, 0.06); g.add(h);
        M(new THREE.CylinderGeometry(0.004, 0.004, 0.5, 4), mat(0x3a2a22), { parent: h, pos: [0, 0.25, 0], cast: false });
        M(new THREE.SphereGeometry(0.18, 12, 8, 0, TAU, Math.PI / 2, Math.PI / 2), mat(0xa86b3e, { side: THREE.DoubleSide }), { parent: h });
        for (let i = 0; i < 8; i++) M(new THREE.SphereGeometry(0.09, 8, 6), mat(i % 2 ? 0x4f9a35 : 0x6cbf4a), { parent: h, pos: [Math.cos(i * 0.8) * 0.16, -0.05 - (i % 3) * 0.12, Math.sin(i * 0.8) * 0.16], scale: [1, 1.3, 1] });
        swingers.push(h); h.userData.swing = rand(0, TAU);
      });
      DECO.plants = g;
    }
  }
  function makeCat() {
    const cat = new THREE.Group();
    const fur = mat(0xe8a35a, { map: painted('#e8a35a', 30) });
    M(GEO.sphere, fur, { parent: cat, scale: [0.24, 0.13, 0.17], pos: [0, 0.12, 0] });
    const head = new THREE.Group(); head.position.set(0.2, 0.15, 0.04); cat.add(head);
    M(GEO.sphere, fur, { parent: head, scale: 0.12 });
    [-1, 1].forEach((k) => M(new THREE.ConeGeometry(0.04, 0.08, 4), fur, { parent: head, pos: [0.02, 0.12, k * 0.06], rot: [k * 0.3, 0, -0.2] }));
    const tail = new THREE.Group(); tail.position.set(-0.18, 0.08, 0.06); cat.add(tail);
    M(new THREE.TorusGeometry(0.14, 0.03, 6, 12, Math.PI * 1.2), fur, { parent: tail, rot: [Math.PI / 2, 0, 0.5] });
    const shut = [-1, 1].map((k) => M(new THREE.TorusGeometry(0.018, 0.006, 4, 8, Math.PI), MAT.eye, { parent: head, pos: [0.1, 0.01, k * 0.045], rot: [0, Math.PI / 2, Math.PI] }));
    const open = [-1, 1].map((k) => M(new THREE.SphereGeometry(0.02, 8, 6), MAT.eye, { parent: head, pos: [0.105, 0.015, k * 0.045], cast: false }));
    open.forEach((o) => (o.visible = false));
    M(new THREE.SphereGeometry(0.012, 6, 4), mat(0xf27fa8), { parent: head, pos: [0.12, -0.02, 0], cast: false });
    cat.userData = { head, tail, shut, open, wake: 0 };
    return cat;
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
    const cat = makeCat(); cat.position.set(4.5, 0.5, -2.3); cat.rotation.y = -0.6; scene.add(cat);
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
    starPts = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xfff4d6, size: 0.25, sizeAttenuation: true, transparent: true, opacity: 0.85, depthWrite: false, fog: false }));
    scene.add(starPts);
    moon = M(new THREE.SphereGeometry(2.2, 24, 16), basic(0xfff1c8, { transparent: true }), { pos: [-16, 24, 40], cast: false, recv: false });
    moonGlow = glow(moon.position, 0xffe7b0, 14);
    moonGlow.userData.noEnv = true;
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
    const look = Object.assign({ skin: pick(SKINS), shirt: pick(SHIRTS), hair: pick(HAIRS), pants: pick(PANTS), style: pick(STYLES), cap: pick([0xd9482a, 0x4f8fd6, 0xf2b33d, 0x3fb3a8]), glasses: Math.random() < 0.18 }, o || {});
    o = look;
    const skin = mat(look.skin, { roughness: 0.8 });
    const shirt = mat(look.shirt);
    const hair = mat(look.hair, { roughness: 0.9 });
    const pants = mat(look.pants);
    const style = look.style;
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
      const cm = mat(look.cap);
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
    if (look.glasses) {
      [-1, 1].forEach((k) => M(new THREE.TorusGeometry(0.075, 0.012, 6, 18), MAT.eye, { parent: head, pos: [k * 0.14, 0.0, 0.395], cast: false }));
      M(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 4), MAT.eye, { parent: head, pos: [0, 0.02, 0.405], rot: [0, 0, Math.PI / 2], cast: false });
    }
    root.traverse((m) => { if (m.isMesh && m.material !== MAT.blush) m.castShadow = true; });
    return { root, body, legs, arms, head, eyes, mouths: { smile, frown, open }, blink: rand(1, 4), look };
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
  // Everything is synthesised with WebAudio: SFX, a street ambience bed, and a little scheduled tune.
  let actx = null, muted = localStorage.getItem('momomia_muted') === '1', musicOn = false;
  let master, sfxBus, musicBus, ambBus, noiseBuf;
  const AMB = {};
  function ac() {
    if (!actx) {
      try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
      const comp = actx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.005; comp.release.value = 0.2;
      comp.connect(actx.destination);
      master = actx.createGain(); master.gain.value = muted ? 0 : 1; master.connect(comp);
      sfxBus = actx.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(master);
      musicBus = actx.createGain(); musicBus.gain.value = 0.5; musicBus.connect(master);
      ambBus = actx.createGain(); ambBus.gain.value = 0.9; ambBus.connect(master);
      noiseBuf = actx.createBuffer(1, actx.sampleRate * 2, actx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      startAmbience();
    }
    if (actx.state === 'suspended') actx.resume();
    return actx;
  }
  function setMuted(m) {
    muted = m;
    localStorage.setItem('momomia_muted', m ? '1' : '0');
    if (master) master.gain.setTargetAtTime(m ? 0 : 1, actx.currentTime, 0.05);
  }
  function tone(freq, dur, type, vol, slideTo, delay, bus) {
    if (muted || !actx) return;
    const a = actx;
    const o = a.createOscillator(), g = a.createGain();
    const t0 = a.currentTime + (delay || 0);
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.15, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(bus || sfxBus);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function noise(dur, vol, freq, ftype, delay, bus, q) {
    if (muted || !actx) return;
    const a = actx, t0 = a.currentTime + (delay || 0);
    const src = a.createBufferSource(); src.buffer = noiseBuf; src.playbackRate.value = rand(0.8, 1.2);
    const f = a.createBiquadFilter(); f.type = ftype || 'bandpass'; f.frequency.value = freq || 2000; f.Q.value = q || 0.7;
    const g = a.createGain();
    g.gain.setValueAtTime(vol || 0.06, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f).connect(g).connect(bus || sfxBus);
    src.start(t0, rand(0, 1)); src.stop(t0 + dur + 0.05);
  }
  function crackle(dur, rate, vol) { const n = Math.floor(dur * rate); for (let i = 0; i < n; i++) noise(0.012, (vol || 0.05) * rand(0.4, 1), rand(3000, 7000), 'highpass', rand(0, dur)); }
  const SFX = {
    click: () => tone(720, 0.07, 'sine', 0.12, 900),
    pop: () => tone(420, 0.13, 'sine', 0.2, 880),
    plate: () => { tone(260, 0.09, 'triangle', 0.16, 180); tone(520, 0.06, 'sine', 0.06, null, 0.03); },
    squish: () => tone(260, 0.16, 'sine', 0.16, 110),
    steam: () => noise(0.6, 0.08, 4200, 'highpass'),
    hiss: () => { noise(0.8, 0.045, 6000, 'highpass'); tone(1568, 0.3, 'sine', 0.03, null, 0.1); },
    ding: () => { tone(1319, 0.25, 'sine', 0.05); tone(1760, 0.3, 'sine', 0.03, null, 0.07); },
    whoosh: () => noise(0.22, 0.05, 900),
    fry: (d) => { d = d || 0.6; noise(d, 0.07, 4500, 'highpass'); crackle(d, 40, 0.06); },
    splash: () => { noise(0.25, 0.08, 700, 'lowpass'); tone(320, 0.18, 'sine', 0.08, 140); },
    pour: () => { if (muted || !actx) return; const a = actx, t0 = a.currentTime; const src = a.createBufferSource(); src.buffer = noiseBuf; const f = a.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 4; f.frequency.setValueAtTime(700, t0); f.frequency.linearRampToValueAtTime(1500, t0 + 0.7); const g = a.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.12, t0 + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.75); src.connect(f).connect(g).connect(sfxBus); src.start(t0); src.stop(t0 + 0.8); },
    meow: () => { if (muted || !actx) return; const a = actx, t0 = a.currentTime; const o = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter(); o.type = 'sawtooth'; f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 2; o.frequency.setValueAtTime(560, t0); o.frequency.linearRampToValueAtTime(880, t0 + 0.12); o.frequency.linearRampToValueAtTime(520, t0 + 0.45); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.09, t0 + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.5); o.connect(f).connect(g).connect(sfxBus); o.start(t0); o.stop(t0 + 0.55); },
    coin: () => { tone(988, 0.09, 'square', 0.05); tone(1319, 0.28, 'square', 0.05, null, 0.08); },
    bell: () => { tone(1568, 0.45, 'sine', 0.08); tone(2093, 0.5, 'sine', 0.05, null, 0.06); },
    sad: () => { tone(392, 0.25, 'triangle', 0.12, 330); tone(311, 0.4, 'triangle', 0.12, 220, 0.2); },
    yay: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.09, null, i * 0.08)); },
    chime: () => { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.5, 'sine', 0.07, null, i * 0.11)); },
    buy: () => { [659, 880, 1319].forEach((f, i) => tone(f, 0.18, 'square', 0.04, null, i * 0.06)); tone(1760, 0.4, 'sine', 0.05, null, 0.2); },
    err: () => tone(180, 0.18, 'square', 0.05, 140),
    boom: () => { noise(0.9, 0.16, 260, 'lowpass', 0, ambBus); crackle(0.8, 30, 0.035); },
    poof: () => noise(0.35, 0.05, 1200, 'bandpass', 0, ambBus),
  };
  // looping noise beds: street chatter, wok sizzle, rain
  function loopBed(ftype, freq, q, ftype2, freq2) {
    const src = actx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = actx.createBiquadFilter(); f.type = ftype; f.frequency.value = freq; f.Q.value = q;
    let last = f;
    if (ftype2) { const f2 = actx.createBiquadFilter(); f2.type = ftype2; f2.frequency.value = freq2; f.connect(f2); last = f2; }
    const g = actx.createGain(); g.gain.value = 0;
    last.connect(g).connect(ambBus);
    src.connect(f); src.start();
    return g;
  }
  function startAmbience() {
    AMB.chatter = loopBed('bandpass', 520, 0.9, 'lowpass', 1300);
    // wobble the chatter so it sounds like a murmuring crowd
    [0.37, 0.91, 1.7].forEach((hz, i) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = hz; g.gain.value = 0.006 - i * 0.0015;
      o.connect(g).connect(AMB.chatter.gain); o.start();
    });
    AMB.sizzle = loopBed('highpass', 3200, 0.7);
    AMB.rain = loopBed('lowpass', 2600, 0.5, 'highpass', 380);
    AMB.horn = rand(4, 9);
  }
  function horn() {
    const pan = actx.createStereoPanner ? actx.createStereoPanner() : null;
    const out = actx.createGain(); out.gain.value = 1;
    if (pan) { pan.pan.value = rand(-0.8, 0.8); out.connect(pan).connect(ambBus); } else out.connect(ambBus);
    const t0 = actx.currentTime;
    if (Math.random() < 0.6) {
      // autorickshaw "peep-peep"
      const n = Math.random() < 0.5 ? 2 : 3, f = rand(560, 700);
      for (let i = 0; i < n; i++) {
        const o = actx.createOscillator(), g = actx.createGain(), bp = actx.createBiquadFilter();
        o.type = 'square'; o.frequency.value = f; bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 1.4;
        const s = t0 + i * 0.2;
        g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.035, s + 0.02); g.gain.setValueAtTime(0.035, s + 0.11); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.14);
        o.connect(bp).connect(g).connect(out); o.start(s); o.stop(s + 0.16);
      }
    } else {
      // bicycle bell "tring-tring"
      for (let i = 0; i < 2; i++) [2350, 2950].forEach((f) => {
        const o = actx.createOscillator(), g = actx.createGain(); const s = t0 + i * 0.18;
        o.frequency.value = f; g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.02, s + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.5);
        o.connect(g).connect(out); o.start(s); o.stop(s + 0.55);
      });
    }
  }
  function updateAudio(dt) {
    if (!actx || !AMB.chatter) return;
    const t = actx.currentTime;
    const playing = G.mode === 'playing';
    AMB.chatter.gain.setTargetAtTime(G.mode === 'paused' ? 0.004 : playing ? 0.022 : 0.014, t, 0.4);
    AMB.sizzle.gain.setTargetAtTime(playing ? 0.006 : 0, t, 0.3);
    AMB.rain.gain.setTargetAtTime(ENV.rain * (G.mode === 'paused' ? 0.02 : 0.07), t, 0.4);
    if (playing && !muted && Math.random() < dt * 9) noise(0.01, rand(0.01, 0.03), rand(3500, 7000), 'highpass');
    if (ENV.rain > 0.5 && !muted && Math.random() < dt * 3) tone(rand(900, 1600), 0.06, 'sine', 0.01, rand(400, 700), 0, ambBus);
    AMB.horn -= dt;
    if (AMB.horn <= 0 && !muted && G.mode !== 'paused') { AMB.horn = rand(8, 20); horn(); }
    updateMusic();
  }
  // ---- music: a bouncy D-major tune with tabla, bass and chords; the radio adds a fuller band
  const BPM = 108, EIGHTH = 60 / BPM / 2;
  const MEL_A = [7, -1, 9, 7, 4, -1, 2, 4, 7, -1, 9, 11, 9, -1, 7, -1, 4, -1, 7, 9, 11, -1, 9, 7, 4, 2, 4, -1, 2, -1, -1, -1];
  const MEL_B = [12, -1, 11, 9, 7, -1, 9, -1, 11, -1, 9, 7, 4, -1, 7, -1, 9, -1, 7, 4, 2, -1, 4, 7, 9, 7, 4, 2, 0, -1, -1, -1];
  const SONG = [MEL_A, MEL_A, MEL_B, MEL_A];
  const CHORDS = [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14], [0, 4, 7]];
  const ROOTS = [0, 5, 7, 0, 9, 5, 7, 0];
  const TABLA = ['dha', '', 'na', 'dha', 'na', '', 'dha', 'na'];
  const D4 = 293.66;
  let nextNote = 0, songStep = 0, wasOn = false;
  function note(t, freq, dur, type, vol, attack) {
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + (attack || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(musicBus);
    o.start(t); o.stop(t + dur + 0.05);
    return o;
  }
  function drum(t, kind, full) {
    if (kind === 'dha' || kind === 'ge') {
      const o = actx.createOscillator(), g = actx.createGain();
      o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.22);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(full ? 0.16 : 0.11, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      o.connect(g).connect(musicBus); o.start(t); o.stop(t + 0.32);
    }
    if (kind === 'dha' || kind === 'na') {
      note(t, kind === 'na' ? 620 : 540, 0.12, 'sine', full ? 0.06 : 0.045);
      const src = actx.createBufferSource(); src.buffer = noiseBuf;
      const f = actx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = 1.2;
      const g = actx.createGain(); g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
      src.connect(f).connect(g).connect(musicBus); src.start(t, rand(0, 1)); src.stop(t + 0.05);
    }
  }
  function shaker(t, vol) {
    const src = actx.createBufferSource(); src.buffer = noiseBuf;
    const f = actx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000;
    const g = actx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    src.connect(f).connect(g).connect(musicBus); src.start(t, rand(0, 1)); src.stop(t + 0.07);
  }
  function scheduleStep(t, s) {
    const full = has('radio');
    const section = SONG[Math.floor(s / 32) % SONG.length];
    const i = s % 32, bar = Math.floor(s / 8) % 8, beat = s % 8;
    const n = section[i];
    if (n >= 0) {
      const f = D4 * Math.pow(2, n / 12);
      note(t, f, EIGHTH * 1.7, 'triangle', 0.07);
      note(t, f * 2, EIGHTH * 0.9, 'sine', 0.018);
      if (full) { note(t, f / 2, EIGHTH * 1.6, 'square', 0.012, 0.03); if (section === MEL_B) note(t + EIGHTH * 0.5, f * 2, EIGHTH, 'sine', 0.025); }
    }
    const root = D4 / 2 * Math.pow(2, ROOTS[bar] / 12);
    if (beat === 0 || beat === 3 || beat === 4 || beat === 6) note(t, (beat === 6 ? root : root / 2) * (beat === 3 ? 1.5 : 1), EIGHTH * 1.4, 'triangle', 0.09);
    if (beat === 0) CHORDS[bar].forEach((c) => note(t, D4 / 2 * Math.pow(2, c / 12), EIGHTH * 7, 'sine', 0.018, 0.12));
    if (full && (beat === 2 || beat === 6)) CHORDS[bar].forEach((c) => note(t, D4 * Math.pow(2, c / 12), 0.12, 'triangle', 0.012));
    const k = TABLA[beat];
    if (k) drum(t, k, full);
    if (full) { shaker(t, 0.012); shaker(t + EIGHTH / 2, 0.007); }
    else if (beat % 2 === 1) shaker(t, 0.006);
  }
  function updateMusic() {
    const on = musicOn && !muted;
    if (on && !wasOn) { nextNote = actx.currentTime + 0.08; }
    wasOn = on;
    if (!on) return;
    while (nextNote < actx.currentTime + 0.18) { scheduleStep(nextNote, songStep++); nextNote += EIGHTH; }
  }

  // ---------------------------------------------------------------- game state
  const emptyPlate = () => ({ type: null, mod: null, held: null, group: null, plated: false, bowl: false, sauces: [] });
  const G = {
    mode: 'loading', day: S.day, coins: 0, timeLeft: DAY_LENGTH,
    served: 0, missed: 0, wrong: 0, spawnTimer: 2, customers: [], walkers: [], walkerTimer: 0,
    slots: [null, null, null], busy: 0, time: 0, camT: 0, camDir: 0, shopT: 0, gen: 0,
    plate: emptyPlate(), chai: null, tutorial: true, theme: 'clear', combo: 0, bestCombo: 0, newRegulars: 0,
    stock: {}, used: {},
  };
  const goalFor = (d) => 150 + (d - 1) * 55;
  const jholOn = () => has('jhol') || G.theme === 'rain';
  const stationOn = (k) => (k === 'jhol' ? jholOn() : has(k));
  const festive = () => G.theme === 'holi' || G.theme === 'diwali';
  // timers that die with the day (so a quit mid-animation never leaves things half done)
  function later(fn, ms) { const g = G.gen; setTimeout(() => { if (g === G.gen) fn(); }, ms); }
  function unbusy() { G.busy = Math.max(0, G.busy - 1); }

  // ---------------------------------------------------------------- stock: steamers & woks refill over time
  function stockCfg(k) {
    if (FOODS[k].kind === 'momo') return has('steamer') ? { max: 5, refill: 3.2 } : { max: 3, refill: 6.5 };
    return has('wok') ? { max: 4, refill: 3 } : { max: 2, refill: 6 };
  }
  function resetStock() { FOOD_KEYS.forEach((k) => (G.stock[k] = { n: stockCfg(k).max, t: 0 })); syncStockVisuals(); }
  function updateStock(dt) {
    FOOD_KEYS.forEach((k) => {
      const st = G.stock[k], cfg = stockCfg(k);
      if (!st) return;
      if (st.n >= cfg.max) { st.t = 0; return; }
      st.t += dt;
      if (st.t >= cfg.refill) {
        st.t = 0; st.n++;
        const pos = PROPS.food[k].position;
        if (FOODS[k].kind === 'momo') { SFX.hiss(); emitSteam(pos.clone().add(V(0, 0.7, 0)), 5, true); } else { SFX.ding(); if (k === 'noodles') emitSteam(pos.clone().add(V(0, 0.35, 0)), 3, true); }
        syncStockVisuals();
      }
    });
  }
  function syncStockVisuals() {
    const r = PROPS.food.springroll.userData.rolls;
    const sr = G.stock.springroll;
    const f = sr ? sr.n / stockCfg('springroll').max : 1;
    r.children.forEach((c, i) => (c.visible = i < Math.ceil(f * r.children.length)));
    const nd = G.stock.noodles;
    PROPS.food.noodles.userData.pile.visible = !nd || nd.n > 0;
    if (PROPS.food.noodles.userData.wok2) PROPS.food.noodles.userData.wok2.visible = has('wok');
  }
  const badges = {};
  function buildBadges() {
    FOOD_KEYS.forEach((k) => {
      const el = document.createElement('div');
      el.className = 'badge';
      $('#badges').appendChild(el);
      badges[k] = { el, key: '' };
    });
  }
  function updateBadges() {
    $('#badges').style.opacity = smooth(0.9, 1, G.camT);
    FOOD_KEYS.forEach((k) => {
      const b = badges[k], st = G.stock[k];
      if (!b || !st) return;
      const cfg = stockCfg(k);
      const prog = st.n < cfg.max ? Math.floor(st.t / cfg.refill * 12) : 12;
      const key = st.n + '/' + cfg.max + '/' + prog;
      if (key !== b.key) {
        b.key = key;
        let h = '';
        for (let i = 0; i < cfg.max; i++) h += '<i class="' + (i < st.n ? 'on' : '') + '"></i>';
        if (st.n < cfg.max) h += '<em style="--p:' + (prog / 12 * 360) + 'deg"></em>';
        b.el.innerHTML = h;
        b.el.classList.toggle('empty', st.n === 0);
      }
      const s = toScreen(LAYOUT.food[k].clone().add(V(0, 0.02, -0.5)));
      b.el.style.left = s.x + 'px';
      b.el.style.top = s.y + 'px';
    });
  }

  // ---------------------------------------------------------------- orders
  const STEP_LABEL = { food: 'Food', fried: 'Fry', tandoori: 'Tandoor', jhol: 'Jhol', plate: 'Plate', sauce: 'Chutney', chai: 'Chai', serve: 'Serve' };
  function makeOrder() {
    const rain = G.theme === 'rain';
    if (has('chai') && Math.random() < (rain ? 0.16 : 0.1)) return { type: null, mod: null, sauces: [], chai: true };
    const type = pick(FOOD_KEYS);
    const kind = FOODS[type].kind;
    let mod = null;
    if (kind !== 'roll' && jholOn() && Math.random() < (rain ? 0.5 : 0.18)) mod = 'jhol';
    else if (kind === 'momo') {
      const opts = [];
      if (has('kadhai')) opts.push('fried');
      if (has('tandoor')) opts.push('tandoori');
      if (opts.length && Math.random() < 0.2 * opts.length + 0.1) mod = pick(opts);
    }
    let sauces = [];
    if (mod !== 'jhol') {
      const two = G.day >= 2 && Math.random() < Math.min(0.15 + G.day * 0.06, 0.45);
      const s1 = pick(SAUCE_KEYS);
      sauces = [s1];
      if (two) sauces.push(pick(SAUCE_KEYS.filter((k) => k !== s1)));
    }
    const chai = has('chai') && Math.random() < (rain ? 0.4 : 0.2);
    return { type, mod, sauces, chai };
  }
  const orderValid = (o) => o && (!o.mod || stationOn(MODS[o.mod].station)) && (!o.chai || has('chai')) && (o.type || o.chai);
  function orderPrice(o) {
    let v = 0;
    if (o.type) v += FOODS[o.type].price + (o.mod ? MODS[o.mod].price : 0) + Math.max(0, o.sauces.length - 1) * 5;
    if (o.chai) v += CHAI_PRICE;
    return v;
  }
  function dishLabel(o) {
    if (!o.type) return 'Masala Chai';
    if (o.type === 'noodles' && o.mod === 'jhol') return 'Thukpa';
    const f = FOODS[o.type];
    return o.mod ? MODS[o.mod].name + ' ' + (f.kind === 'momo' ? f.short : f.short) : f.short;
  }
  function dishColor(o) {
    if (!o.type) return '#8a4a2a';
    return ({ fried: '#d08a2a', tandoori: '#c4471c', jhol: '#c8461e' })[o.mod] || FOODS[o.type].tag;
  }
  function recipe(o) {
    const s = [];
    if (o.type) {
      s.push('food');
      if (o.mod === 'fried' || o.mod === 'tandoori') s.push(o.mod);
      s.push(o.mod === 'jhol' ? 'jhol' : 'plate');
      if (o.sauces.length) s.push('sauce');
    }
    if (o.chai) s.push('chai');
    s.push('serve');
    return s;
  }
  function stepDone(step, o) {
    const p = G.plate;
    switch (step) {
      case 'food': return !!p.type;
      case 'fried': case 'tandoori': return p.mod === step;
      case 'plate': return p.plated && !p.bowl;
      case 'jhol': return p.plated && p.bowl;
      case 'sauce': return o.sauces.every((s) => p.sauces.includes(s));
      case 'chai': return !!G.chai;
      default: return false;
    }
  }
  function plateMismatch(o) {
    const p = G.plate;
    if (!p.type || !o.type) return false;
    if (p.type !== o.type) return true;
    if (p.mod && p.mod !== o.mod) return true;
    if (p.plated && p.bowl !== (o.mod === 'jhol')) return true;
    if (p.plated && !p.bowl && (o.mod === 'fried' || o.mod === 'tandoori') && p.mod !== o.mod) return true;
    return p.sauces.some((s) => !o.sauces.includes(s));
  }
  // the waiting customer your current plate is most likely for
  function focusCustomer() {
    const w = G.customers.filter((c) => c.state === 'waiting');
    if (!w.length) return null;
    const p = G.plate;
    const score = (c) => {
      const o = c.order;
      let s = c.patience / c.maxPatience;
      if (p.type) {
        if (o.type === p.type) s -= 2;
        if ((o.mod || null) === (p.mod || null)) s -= 0.5;
        if (p.sauces.length && p.sauces.every((x) => o.sauces.includes(x))) s -= 0.5;
        if (plateMismatch(o)) s += 1;
      } else if (G.chai && o.chai && !o.type) s -= 1.5;
      return s;
    };
    return w.slice().sort((a, b) => score(a) - score(b))[0];
  }

  // ---------------------------------------------------------------- customers & walkers
  function freeSlots() { return G.slots.map((c, i) => (c ? -1 : i)).filter((i) => i >= 0); }
  function lerpAngle(a, b, t) { const d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI; return a + d * t; }
  function spawnCustomer() {
    const free = freeSlots();
    if (!free.length) return;
    const slot = pick(free);
    let reg = null;
    if (S.regulars.length && G.day > 1 && Math.random() < 0.3) {
      const present = new Set(G.customers.map((c) => c.name));
      const opts = S.regulars.filter((r) => !present.has(r.name));
      if (opts.length) reg = pick(opts);
    }
    const ch = makeCharacter(reg ? reg.look : null);
    dressForTheme(ch);
    const side = SLOT_X[slot] > 0 ? 1 : SLOT_X[slot] < 0 ? -1 : (Math.random() < 0.5 ? -1 : 1);
    ch.root.position.set(side * EDGE_X, 0.06, STREET_Z + rand(-0.2, 0.2));
    ch.root.scale.setScalar(0.01);
    scene.add(ch.root);
    let order = makeOrder();
    if (reg && orderValid(reg.fav)) order = JSON.parse(JSON.stringify(reg.fav));
    const patMul = (has('fan') ? 1.3 : 1) * (has('radio') ? 1.1 : 1);
    const patience = (Math.max(22, 40 - G.day * 2.2) + rand(-3, 4) + recipe(order).length * 2.5) * patMul;
    const taken = new Set(G.customers.map((c) => c.name));
    const c = {
      ch, slot, state: 'walk', t: 0, order, patience, maxPatience: patience, scale: CUST_SCALE, age: 0,
      name: reg ? reg.name : pick(NAMES.filter((n) => !taken.has(n))), regular: reg, whined: false,
      path: [V(SLOT_X[slot], 0, STREET_Z), V(SLOT_X[slot], 0, SLOT_Z)],
      speed: rand(2.4, 3.0), ticket: null, onArrive: null, bubble: null,
    };
    c.onArrive = () => { c.state = 'waiting'; setMood(ch, reg ? 'happy' : 'neutral'); createTicket(c); SFX.bell(); say(c, arrivalLine(c), 2.8); };
    ch.root.userData.interact = { kind: 'customer', key: c };
    ch.root.userData.baseScale = CUST_SCALE;
    ch.root.userData.hover = 0;
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.6, 0.8), MAT.hit);
    hit.position.y = 0.8;
    ch.root.add(hit);
    interactives.push(ch.root);
    G.slots[slot] = c;
    G.customers.push(c);
  }
  function arrivalLine(c) {
    const o = c.order;
    if (c.regular) return pick(['Back again! The usual 😄', 'Hi again! You know my order 😉', 'Couldn\'t stay away! 💛', 'My favourite stall! ⭐']);
    const L = [];
    if (G.theme === 'holi') L.push('Happy Holi! 🎨', 'Bura na mano, Holi hai! 💦');
    if (G.theme === 'diwali') L.push('Happy Diwali! 🪔', 'Shubh Deepavali! ✨');
    if (G.theme === 'rain') L.push('Brrr… something hot please ☔', 'Perfect weather for soup! 🍲');
    if (o.sauces.includes('red')) L.push('Extra spicy please! 🌶️', 'Make it SPICY! 🔥');
    if (o.sauces.includes('mayo')) L.push('Lots of mayo, please! 🤍');
    if (o.sauces.includes('mint')) L.push('Ooh, mint chutney! 🌿');
    if (o.chai) L.push(o.type ? 'And a cutting chai! ☕' : 'Just a chai, please ☕');
    if (o.mod === 'fried') L.push('Crispy ones please! ✨');
    if (o.mod === 'tandoori') L.push('Smoky tandoori, yes! 🔥');
    if (o.mod === 'jhol') L.push('Something soupy! 🍲');
    if (o.type === 'noodles') L.push('Noodles, noodles! 🍜');
    L.push('Sooo hungry! 🤤', 'Momos, momos, momos!', 'Hello bhaiya! 👋', 'One plate please! 🙏', 'Smells amazing here!');
    return pick(L);
  }
  function say(c, text, dur) {
    if (c.bubble) c.bubble.el.remove();
    const el = document.createElement('div');
    el.className = 'bubble';
    el.textContent = text;
    $('#bubbles').appendChild(el);
    c.bubble = { el, t: dur || 2.4 };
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
        c.ch.root.rotation.y = lerpAngle(c.ch.root.rotation.y, Math.PI, Math.min(1, dt * 8));
        animateIdle(c.ch, c.t, dt);
      }
      if (c.bubble) { c.bubble.t -= dt; if (c.bubble.t <= 0) { const el = c.bubble.el; el.classList.add('out'); setTimeout(() => el.remove(), 250); c.bubble = null; } }
      if (c.state === 'waiting') {
        if (playing) c.patience -= dt;
        const f = c.patience / c.maxPatience;
        setMood(c.ch, f < 0.3 ? 'sad' : (c.regular ? 'happy' : 'neutral'));
        c.ch.head.rotation.z = Math.sin(c.t * (f < 0.3 ? 9 : 1.8)) * (f < 0.3 ? 0.08 : 0.05);
        c.ch.arms.forEach((a, i) => (a.rotation.x = lerp(a.rotation.x, c.ch.umbrella && i === 1 ? -0.5 : 0, dt * 6)));
        if (f < 0.3 && !c.whined) { c.whined = true; say(c, pick(['Hurry pleeease… 🥺', 'Is it ready yet? ⏳', 'Tummy rumbling… 😩']), 2.2); }
        if (c.patience <= 0) {
          c.state = 'leaving';
          G.missed++; G.combo = 0;
          setMood(c.ch, 'sad');
          say(c, pick(['Hmph! Too slow 😤', 'I\'ll come back… maybe 😔']), 2);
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
      dressForTheme(ch);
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
      if (w.ch.umbrella) w.ch.arms[1].rotation.x = -0.5;
    }
  }
  // umbrellas on rainy days, colour splashes at Holi
  const umbMats = {};
  function umbrellaMat(a, b) {
    const k = a + b;
    if (!umbMats[k]) umbMats[k] = mat(0xffffff, { side: THREE.DoubleSide, roughness: 0.6, map: canvasTex(128, 16, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? b : a; x.fillRect(i * 16, 0, 16, h); } }) });
    return umbMats[k];
  }
  const HOLI = [0xff4fa0, 0x3fd06a, 0xffd23a, 0x4fa8ff, 0xb05fff, 0xff7a2a];
  const holiMats = {};
  function dressForTheme(ch) {
    if (G.theme === 'rain' && Math.random() < 0.85) {
      const u = new THREE.Group(); u.position.set(0.3, 0.45, 0.05); u.rotation.z = 0.17; ch.body.add(u);
      M(new THREE.CylinderGeometry(0.012, 0.012, 1.62, 6), MAT.metalD, { parent: u, pos: [0, 0.81, 0] });
      M(new THREE.TorusGeometry(0.045, 0.014, 6, 10, Math.PI), MAT.wood, { parent: u, pos: [0.045, 0, 0], rot: [0, 0, Math.PI] });
      const cols = pick([['#e8402a', '#fff4e0'], ['#4f98e0', '#ffd23a'], ['#f27fa8', '#fff4e0'], ['#45b98f', '#fff4e0'], ['#9a58c4', '#ffd23a'], ['#ffd23a', '#e8742a']]);
      M(GEO.umbrella, umbrellaMat(cols[0], cols[1]), { parent: u, pos: [0, 1.62 - 0.44, 0], scale: [1, 0.62, 1] });
      M(new THREE.SphereGeometry(0.025, 6, 4), MAT.metalD, { parent: u, pos: [0, 1.66, 0] });
      ch.umbrella = u;
    }
    if (G.theme === 'holi') {
      const n = 3 + Math.floor(Math.random() * 4);
      for (let i = 0; i < n; i++) {
        const c = pick(HOLI);
        const m = holiMats[c] || (holiMats[c] = mat(c, { roughness: 1, transparent: true, opacity: 0.9, depthWrite: false }));
        const onHead = i < n - 2;
        const s = M(GEO.splat, m, { parent: onHead ? ch.head : ch.body, cast: false, recv: false, scale: rand(0.7, 1.3) });
        if (onHead) {
          const d = V(rand(-0.75, 0.75), rand(-0.35, 0.55), 1).normalize();
          s.position.set(d.x * 0.43 * 1.08, d.y * 0.43 * 0.94, d.z * 0.43);
          s.quaternion.setFromUnitVectors(V(0, 0, 1), d);
        } else s.position.set(rand(-0.13, 0.13), rand(0.4, 0.62), 0.2);
      }
    }
  }
  function addRegular(c, head) {
    if (c.regular) { c.regular.visits = (c.regular.visits || 1) + 1; return; }
    if (S.regulars.some((r) => r.name === c.name)) return;
    S.regulars.push({ name: c.name, look: c.ch.look, fav: c.order, visits: 1 });
    if (S.regulars.length > 10) S.regulars.shift();
    G.newRegulars++;
    later(() => floatAt(head.clone().add(V(0, 0.45, 0)), '⭐ New regular!', 'good small'), 450);
  }

  // ---------------------------------------------------------------- tickets / HUD
  function foodSVG(type, w, h, mod) {
    const wrap = (inner) => '<svg viewBox="0 0 64 48" width="' + (w || 56) + '" height="' + (h || 42) + '"><ellipse cx="32" cy="43" rx="24" ry="4" fill="rgba(0,0,0,.12)"/>' + inner + '</svg>';
    const face = (cx, cy, r) => '<circle cx="' + (cx - 7) + '" cy="' + cy + '" r="' + (r || 2.6) + '" fill="#3a2216"/><circle cx="' + (cx + 7) + '" cy="' + cy + '" r="' + (r || 2.6) + '" fill="#3a2216"/><path d="M' + (cx - 4) + ' ' + (cy + 4) + ' Q' + cx + ' ' + (cy + 8) + ' ' + (cx + 4) + ' ' + (cy + 4) + '" stroke="#3a2216" stroke-width="2" fill="none" stroke-linecap="round"/><ellipse cx="' + (cx - 12) + '" cy="' + (cy + 4) + '" rx="3" ry="2" fill="#ff8a8a" opacity=".6"/><ellipse cx="' + (cx + 12) + '" cy="' + (cy + 4) + '" rx="3" ry="2" fill="#ff8a8a" opacity=".6"/>';
    if (!type) {
      return wrap('<path d="M18 12 L46 12 L42 42 L22 42 Z" fill="#b9673a" stroke="#5a3424" stroke-width="3" stroke-linejoin="round"/><ellipse cx="32" cy="13" rx="14" ry="3.5" fill="#a2622f" stroke="#5a3424" stroke-width="2.5"/><path d="M26 8 q-3 -4 0 -7 M34 8 q-3 -4 0 -7" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".85"/>' + face(32, 25, 2.2));
    }
    const m = FOODS[type];
    if (mod === 'jhol') {
      const inner = m.kind === 'noodles'
        ? '<path d="M14 20 q4 -7 8 0 t8 0 t8 0 t8 0 t6 0" stroke="#d9a630" stroke-width="3" fill="none"/><path d="M18 16 q4 -6 8 0 t8 0 t8 0" stroke="#f2cf6a" stroke-width="3" fill="none"/>'
        : '<path d="M14 22 C14 12 24 10 24 10 C24 10 34 12 34 22 Z" fill="' + m.css + '" stroke="#5a3424" stroke-width="2.5"/><path d="M30 22 C30 12 40 10 40 10 C40 10 50 12 50 22 Z" fill="' + m.css + '" stroke="#5a3424" stroke-width="2.5"/>';
      return wrap(inner + '<path d="M5 22 Q32 54 59 22 Z" fill="#fffaf0" stroke="#5a3424" stroke-width="3" stroke-linejoin="round"/><ellipse cx="32" cy="22" rx="27" ry="5" fill="#d8652c" stroke="#5a3424" stroke-width="3"/><circle cx="20" cy="22" r="2" fill="#5aaa3c"/><circle cx="44" cy="21" r="2" fill="#5aaa3c"/>' + face(32, 32, 2.2));
    }
    if (m.kind === 'roll') {
      return wrap('<rect x="6" y="26" width="44" height="13" rx="6.5" fill="#d9973c" stroke="#5a3424" stroke-width="3" transform="rotate(-8 28 32)"/>' +
        '<rect x="14" y="13" width="44" height="14" rx="7" fill="#e5a64a" stroke="#5a3424" stroke-width="3" transform="rotate(6 36 20)"/>' +
        '<path d="M22 16 l3 8 M32 16 l3 8 M42 17 l3 8" stroke="#a8641e" stroke-width="2" opacity=".6"/>' + face(36, 19, 2));
    }
    if (m.kind === 'noodles') {
      return wrap('<path d="M6 30 Q32 48 58 30 Z" fill="#fffaf0" stroke="#5a3424" stroke-width="3" stroke-linejoin="round"/>' +
        '<path d="M12 30 C14 12 50 12 52 30 Z" fill="#f2cf6a" stroke="#5a3424" stroke-width="3" stroke-linejoin="round"/>' +
        '<path d="M16 26 q4 -6 8 0 t8 0 t8 0 t8 0 M18 20 q4 -6 8 0 t8 0 t8 0" stroke="#c99a2e" stroke-width="2" fill="none"/>' +
        '<rect x="20" y="15" width="5" height="3" fill="#5aaa3c"/><rect x="40" y="17" width="5" height="3" fill="#e8742a"/>' + face(32, 24, 2));
    }
    const fill = mod === 'fried' ? '#e3a246' : mod === 'tandoori' ? '#d4592a' : m.css;
    const body = m.shape === 'crescent'
      ? '<path d="M5 34 C6 14 58 14 59 34 Q32 44 5 34 Z" fill="' + fill + '" stroke="#5a3424" stroke-width="3" stroke-linejoin="round"/><path d="M10 25 l5 -4 l5 4 l5 -5 l5 4 l5 -5 l5 4 l5 -4 l5 5" fill="none" stroke="#5a3424" stroke-width="2" opacity=".5" stroke-linejoin="round"/>'
      : '<path d="M8 38 C5 22 22 10 32 5 C42 10 59 22 56 38 Q32 45 8 38 Z" fill="' + fill + '" stroke="#5a3424" stroke-width="3" stroke-linejoin="round"/><path d="M32 5 L25 18 M32 5 L32 19 M32 5 L39 18 M32 5 L20 14 M32 5 L44 14" stroke="#5a3424" stroke-width="2" stroke-linecap="round" opacity=".5"/>';
    let specks = type === 'veg' ? '<circle cx="18" cy="26" r="2" fill="#4f9a35"/><circle cx="46" cy="24" r="2" fill="#4f9a35"/><circle cx="40" cy="36" r="1.8" fill="#4f9a35"/>'
      : type === 'chicken' ? '<circle cx="19" cy="27" r="1.8" fill="#d9692b"/><circle cx="46" cy="27" r="1.8" fill="#d9692b"/>' : '';
    if (mod === 'tandoori') specks += '<path d="M14 30 l6 -3 M44 22 l6 3 M38 36 l5 -2" stroke="#5a2a14" stroke-width="2.5" stroke-linecap="round"/>';
    if (mod === 'fried') specks += '<path d="M15 24 l3 2 M48 28 l-3 2 M30 12 l2 3" stroke="#fff3c0" stroke-width="2" stroke-linecap="round"/>';
    const mface = '<circle cx="25" cy="31" r="2.6" fill="#3a2216"/><circle cx="39" cy="31" r="2.6" fill="#3a2216"/><path d="M28 35 Q32 39 36 35" stroke="#3a2216" stroke-width="2" fill="none" stroke-linecap="round"/><ellipse cx="20" cy="35" rx="3" ry="2" fill="#ff8a8a" opacity=".6"/><ellipse cx="44" cy="35" rx="3" ry="2" fill="#ff8a8a" opacity=".6"/>';
    return wrap(body + specks + mface);
  }
  function sauceChip(k) { return '<span class="sauce"><i style="background:' + SAUCES[k].css + '"></i>' + SAUCES[k].short + '</span>'; }
  const chaiChip = '<span class="sauce chai"><i></i>Chai</span>';
  function createTicket(c) {
    const el = document.createElement('div');
    el.className = 'ticket' + (c.regular ? ' regular' : '');
    const o = c.order;
    const extras = (o.mod === 'jhol' ? '<span class="sauce soup">🍲 in jhol</span>' : o.sauces.map(sauceChip).join('')) + (o.chai && o.type ? chaiChip : '');
    el.innerHTML = '<div class="hook"></div>' + (c.regular ? '<div class="regStar">⭐</div>' : '') + '<div class="tname">' + c.name + '</div>' + foodSVG(o.type, 56, 42, o.mod) +
      '<div class="tlabel" style="background:' + dishColor(o) + '">' + dishLabel(o) + '</div>' +
      '<div class="tsauces">' + extras + '</div><div class="pbar"><div class="pfill"></div></div>';
    $('#tickets').appendChild(el);
    c.ticket = el;
    c.pfill = el.querySelector('.pfill');
  }
  function removeTicket(c) {
    if (c.bubble && c.state === 'gone') { c.bubble.el.remove(); c.bubble = null; }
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
    const focus = focusCustomer();
    for (const c of G.customers) {
      if (c.bubble) {
        const s = toScreen(c.ch.root.position.clone().add(V(0, 1.95, 0)));
        // keep the bubble below the hanging ticket so they never overlap
        const tb = c.ticket ? c.ticket.offsetTop + c.ticket.offsetHeight + c.bubble.el.offsetHeight + 12 : 0;
        c.bubble.el.style.left = s.x + 'px';
        c.bubble.el.style.top = Math.max(s.y, tb) + 'px';
      }
      if (!c.ticket) continue;
      const s = toScreen(c.ch.root.position);
      c.ticket.style.left = clamp(s.x, 70, window.innerWidth - 70) + 'px';
      const f = clamp(c.patience / c.maxPatience, 0, 1);
      c.pfill.style.width = (f * 100) + '%';
      c.pfill.style.background = f > 0.55 ? '#6cc04a' : f > 0.3 ? '#f0a030' : '#e0442c';
      c.ticket.classList.toggle('urgent', f < 0.25);
      c.ticket.classList.toggle('hover', hovered === c.ch.root);
      c.ticket.classList.toggle('focus', c === focus && !!G.plate.type);
    }
  }
  const floaters = [];
  function floatAt(worldPos, html, cls) {
    const el = document.createElement('div');
    el.className = 'floater ' + (cls || '');
    el.innerHTML = html;
    $('#floaters').appendChild(el);
    floaters.push({ el, pos: worldPos.clone(), t: 0, vx: (cls || '').includes('heart') ? rand(-0.5, 0.5) : 0 });
  }
  function updateFloaters(dt) {
    for (let i = floaters.length - 1; i >= 0; i--) {
      const f = floaters[i];
      f.t += dt;
      f.pos.y += dt * 0.6;
      f.pos.x += f.vx * dt;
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
  const FOOD_WORD = { veg: 'VEG steamer', paneer: 'PANEER steamer', chicken: 'CHICKEN steamer', springroll: 'ROLLS tray', noodles: 'NOODLES wok' };
  let stepsKey = '';
  let G_target = null; // { step, cust }
  function updateHud() {
    const p = G.plate;
    const focus = focusCustomer();
    const steps = focus ? recipe(focus.order) : ['food', 'plate', 'sauce', 'serve'];
    let active = steps.length - 1;
    if (focus) { for (let i = 0; i < steps.length; i++) if (!stepDone(steps[i], focus.order)) { active = i; break; } }
    else active = !p.type ? 0 : !p.plated ? 1 : !p.sauces.length && !p.bowl ? 2 : 3;
    const key = steps.join(',') + '|' + active;
    if (key !== stepsKey) {
      stepsKey = key;
      $('#steps').innerHTML = steps.map((s, i) => '<div class="step' + (i < active || (focus && i !== active && stepDone(s, focus.order)) ? ' done' : '') + (i === active ? ' active' : '') + '"><b>' + (i + 1) + '</b>' + STEP_LABEL[s] + '</div>').join('');
    }
    let info;
    if (!p.type) info = '<span class="empty">Empty hands</span>';
    else {
      const o = { type: p.type, mod: p.mod };
      info = foodSVG(p.type, 34, 26, p.mod) + '<b>' + dishLabel(o) + ' ' + FOODS[p.type].count + '</b>' + (p.plated ? (p.bowl ? ' in a bowl' : ' on plate') : ' (in tongs)');
      if (p.sauces.length) info += ' + ' + p.sauces.map(sauceChip).join(' ');
    }
    if (G.chai) info += ' <span class="chaiReady">☕ chai ready</span>';
    $('#plateInfo').innerHTML = info;
    G_target = focus ? { step: steps[active], cust: focus } : null;
    if (G.busy) return;
    if (!focus) { setHint(G.timeLeft <= 0 ? 'Closing up… 🌙' : 'Waiting for customers… ✨'); return; }
    const o = focus.order, n = focus.name;
    if (plateMismatch(o)) return setHint('That\'s not ' + n + '\'s order — serve someone else, or toss it 🗑️');
    const st = steps[active];
    const H = {
      food: () => (G.stock[o.type] && G.stock[o.type].n === 0 ? 'The ' + FOOD_WORD[o.type].split(' ')[1] + ' is restocking… ⏳' : 'Tap the ' + FOOD_WORD[o.type] + ' for ' + n + ' 🥢'),
      fried: () => 'Fry them golden in the kadhai 🔥',
      tandoori: () => 'Pop them in the tandoor 🌶️',
      jhol: () => 'Ladle them into a bowl of jhol 🍲',
      plate: () => 'Tap the paper plates 🍽️',
      sauce: () => 'Add ' + o.sauces.filter((s) => !p.sauces.includes(s)).map((s) => SAUCES[s].short).join(' + ') + ' chutney 🥣',
      chai: () => 'Pour a chai from the kettle ☕',
      serve: () => 'Tap ' + n + ' to hand it over! 💁',
    };
    setHint(H[st]());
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
    if (p.type === type && !p.mod) return setHint('You already have ' + FOODS[type].name + '!', true);
    const stock = G.stock[type];
    if (stock && stock.n <= 0) { SFX.err(); return setHint(FOODS[type].kind === 'momo' ? 'Still steaming… wait for the next batch ⏳' : 'Cooking the next batch… ⏳', true); }
    if (stock) { stock.n--; syncStockVisuals(); }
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
      SFX.pop(); SFX.fry(0.4);
      const rolls = st.userData.rolls;
      tween(0.4, (k) => (rolls.position.y = Math.sin(k * Math.PI) * 0.08), null, (t) => t);
    } else {
      SFX.fry(0.7); SFX.whoosh();
      emitSteam(st.position.clone().add(V(0, 0.4, 0)), 8, true);
      const wok = st.userData.wok;
      tween(0.5, (k) => { wok.rotation.x = Math.sin(k * Math.PI * 2) * 0.35; wok.position.y = 0.2 + Math.sin(k * Math.PI) * 0.08; }, null, (t) => t);
    }
    if (p.held) popOut(p.held);
    const held = new THREE.Group();
    held.position.copy(LAYOUT.prep).add(V(0, 0.42, 0));
    scene.add(held);
    p.held = held; p.type = type; p.mod = null; p.sauces = [];
    const start = st.position.clone().add(V(0, kind === 'momo' ? 0.55 : 0.3, 0));
    let landed = 0;
    const layout = pieceLayout(type);
    layout.forEach((lp, i) => {
      const mo = makePiece(type, i);
      held.add(mo);
      mo.position.copy(held.worldToLocal(start.clone()));
      const target = V(lp.x * 0.9, lp.y * 0.9, lp.z * 0.9);
      later(() => {
        SFX.pop();
        flyLocal(mo, target, 0.38, 0.35, () => { if (++landed === layout.length) unbusy(); });
      }, i * 60);
    });
  }
  function actStation(key) {
    if (!stationOn(key)) return;
    if (key === 'chai') return actChai();
    if (key === 'jhol') return actJhol();
    const mod = key === 'kadhai' ? 'fried' : 'tandoori';
    const p = G.plate;
    if (!p.type) return setHint('Pick up some momos first! 🥟', true);
    if (FOODS[p.type].kind !== 'momo') return setHint('Only momos go in the ' + (mod === 'fried' ? 'kadhai' : 'tandoor') + '!', true);
    if (p.plated) return setHint('Already plated! Cook them before plating 🍽️', true);
    if (p.mod) return setHint('These are already ' + MODS[p.mod].name.toLowerCase() + '!', true);
    G.busy++; G.used[key] = 1;
    const st = PROPS.stations[key];
    const held = p.held;
    const pieces = held.children.slice();
    const home = pieces.map((m) => m.position.clone());
    const into = st.position.clone().add(V(0, key === 'kadhai' ? 0.24 : 0.52, 0));
    SFX.whoosh();
    pieces.forEach((m, i) => later(() => flyLocal(m, held.worldToLocal(into.clone().add(V(rand(-0.07, 0.07), 0, rand(-0.07, 0.07)))), 0.3, 0.25), i * 40));
    later(() => {
      if (key === 'kadhai') { SFX.fry(1.0); const b = st.userData.bubbles; tween(1.0, (k) => b.children.forEach((s, i) => (s.position.y = 0.015 + Math.abs(Math.sin(k * 20 + i)) * 0.02))); }
      else { SFX.whoosh(); tween(0.8, (k) => (st.userData.ember.material.emissiveIntensity = 1.6 + Math.sin(k * Math.PI) * 2.5)); }
      for (let n = 0; n < 6; n++) later(() => emitSteam(into.clone().add(V(0, 0.05, 0)), 2, true, key === 'tandoor' ? 0x8a7a72 : 0xfff6e0), n * 120);
      pieces.forEach((m) => m.traverse((o) => { if (o.material === MAT['momo_' + p.type]) o.material = MAT['momo_' + mod]; }));
      p.mod = mod;
    }, 380);
    later(() => {
      let landed = 0;
      pieces.forEach((m, i) => later(() => { SFX.pop(); flyLocal(m, home[i], 0.32, 0.3, () => { if (++landed === pieces.length) unbusy(); }); }, i * 50));
    }, 1250);
  }
  function actJhol() {
    const p = G.plate;
    if (!p.type) return setHint('Pick up momos or noodles first, then ladle them into jhol 🍲', true);
    if (FOODS[p.type].kind === 'roll') return setHint('Spring rolls don\'t go in soup! 🙃', true);
    if (p.plated) return setHint('Already served up! Toss it to start again 🗑️', true);
    if (p.mod) return setHint(MODS[p.mod].name + ' momos don\'t go in jhol!', true);
    G.busy++; G.used.jhol = 1;
    const st = PROPS.stations.jhol;
    const ladle = st.userData.ladle;
    tween(0.5, (k) => (ladle.rotation.z = -0.5 + Math.sin(k * Math.PI) * 0.8));
    SFX.splash();
    const grp = new THREE.Group();
    grp.position.copy(st.position).add(V(0, 0.5, 0));
    M(GEO.soupBowl, MAT.paper, { parent: grp });
    M(new THREE.TorusGeometry(0.218, 0.009, 4, 40), MAT.sauce_red, { parent: grp, pos: [0, 0.148, 0], rot: [Math.PI / 2, 0, 0], cast: false });
    M(GEO.broth, MAT.broth, { parent: grp, pos: [0, 0.11, 0], cast: false });
    for (let i = 0; i < 5; i++) M(GEO.bit, i % 2 ? MAT.green : MAT.orangeSpeck, { parent: grp, pos: [Math.cos(i * 1.3) * 0.13, 0.114, Math.sin(i * 1.3) * 0.13], rot: [0, i, 0] });
    scene.add(grp);
    p.group = grp; p.bowl = true; p.mod = 'jhol';
    emitSteam(grp.position.clone().add(V(0, 0.2, 0)), 4, true);
    flyLocal(grp, LAYOUT.prep.clone().add(V(0, 0.035, 0)), 0.4, 0.3, () => {
      SFX.plate();
      const moms = p.held.children.slice();
      let done = 0;
      moms.forEach((mo, i) => {
        grp.attach(mo);
        later(() => flyLocal(mo, pieceLayout(p.type, true)[i].clone(), 0.22, 0.05, () => {
          SFX.splash();
          if (++done === moms.length) { scene.remove(p.held); p.held = null; p.plated = true; unbusy(); emitSteam(grp.position.clone().add(V(0, 0.2, 0)), 5); }
        }, easeOut), i * 50);
      });
    });
  }
  function actChai() {
    if (G.chai) return setHint('A chai is already poured ☕ — serve it!', true);
    G.busy++; G.used.chai = 1;
    const st = PROPS.stations.chai, kettle = st.userData.kettle;
    const cup = new THREE.Group();
    M(GEO.kulhad, MAT.clay, { parent: cup });
    const top = M(GEO.chaiTop, MAT.chai, { parent: cup, pos: [0, 0.115, 0], cast: false });
    top.visible = false;
    cup.position.copy(st.position).add(V(0.22, 0.1, 0.12));
    scene.add(cup);
    const under = st.position.clone().add(V(-0.36, 0, 0.02));
    SFX.whoosh();
    flyLocal(cup, under, 0.3, 0.2, () => {
      tween(0.25, (k) => (kettle.rotation.z = 0.5 * k));
      const stream = M(new THREE.CylinderGeometry(0.011, 0.011, 0.09, 6), MAT.chai, { pos: [under.x + 0.02, under.y + 0.16, under.z], cast: false });
      stream.visible = false;
      later(() => { stream.visible = true; SFX.pour(); }, 220);
      later(() => {
        scene.remove(stream);
        top.visible = true;
        tween(0.25, (k) => (kettle.rotation.z = 0.5 * (1 - k)));
        emitSteam(under.clone().add(V(0, 0.2, 0)), 3);
        flyLocal(cup, LAYOUT.chaiSpot.clone(), 0.35, 0.3, () => { G.chai = cup; unbusy(); SFX.pop(); });
      }, 950);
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
    p.group = grp; p.bowl = false;
    flyLocal(grp, LAYOUT.prep.clone().add(V(0, 0.035, 0)), 0.35, 0.3, () => {
      SFX.plate();
      const held = p.held;
      const moms = held.children.slice();
      let done = 0;
      moms.forEach((mo, i) => {
        grp.attach(mo);
        later(() => {
          flyLocal(mo, pieceLayout(p.type)[i].clone().add(V(0, 0.01, 0)), 0.22, 0.05, () => {
            SFX.squish();
            if (++done === moms.length) {
              scene.remove(held);
              p.held = null; p.plated = true;
              unbusy();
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
    if (!p.plated) return setHint('Plate it up before adding chutney 🍽️', true);
    if (p.bowl) return setHint('Jhol doesn\'t need chutney — serve it! 🍲', true);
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
    flyLocal(d, SAUCE_LOCAL[idx].clone(), 0.4, 0.35, () => { unbusy(); SFX.pop(); });
    tween(0.4, (kk) => d.scale.setScalar(0.5 + 0.5 * easeOutBack(kk)), null, (t) => t);
  }
  const YUM = ['Yummm! 😋', 'Best momos in town!', 'So good!! 💖', 'Wah! Perfect! 👌', 'Mmm, delicious!', 'Exactly what I wanted!', '10/10 ✨'];
  function actServe(c) {
    const p = G.plate, o = c.order;
    if (c.state !== 'waiting') return;
    if (o.type) {
      if (!p.plated) return setHint(p.type ? (FOODS[p.type].kind === 'momo' || p.type === 'noodles' ? 'Plate it up (or jhol it) first! 🍽️' : 'Plate it up first! 🍽️') : 'Make ' + c.name + '\'s order first — start with the ' + FOOD_WORD[o.type] + ' 🥢', true);
      if (!p.bowl && o.sauces.length && !p.sauces.length) return setHint('Don\'t forget the chutney! 🥣', true);
    }
    if (o.chai && !G.chai) return setHint(o.type ? c.name + ' wants a chai too! Tap the kettle ☕' : 'Pour ' + c.name + ' a chai ☕', true);
    const foodOk = !o.type || (p.type === o.type && (p.mod || null) === (o.mod || null) && p.sauces.length === o.sauces.length && o.sauces.every((s) => p.sauces.includes(s)));
    c.state = 'receiving';
    G.busy++;
    const items = [];
    if (o.type) { items.push(p.group); G.plate = emptyPlate(); }
    if (o.chai) { items.push(G.chai); G.chai = null; }
    SFX.whoosh();
    c.ch.arms.forEach((a) => tween(0.3, (k) => (a.rotation.x = -1.3 * k)));
    let landed = 0;
    items.forEach((grp, i) => {
      const hand = c.ch.root.localToWorld(i === 0 && o.type ? V(0, 0.82, 0.42) : V(-0.3, 0.8, 0.38));
      flyLocal(grp, hand, 0.45, 0.4, () => { c.ch.root.attach(grp); if (++landed === items.length) finish(); });
    });
    function finish() {
      unbusy();
      const head = c.ch.root.position.clone().add(V(0, 2.0, 0));
      if (foodOk) {
        const frac = clamp(c.patience / c.maxPatience, 0, 1);
        const tip = Math.round(frac * 20 * (has('tipjar') ? 1.5 : 1) * (festive() ? 1.25 : 1));
        G.combo++; G.bestCombo = Math.max(G.bestCombo, G.combo);
        const combo = G.combo >= 3 ? Math.min(20, 5 * (G.combo - 2)) : 0;
        const bonus = (c.regular ? 10 : 0) + (S.decor.cat && has('cat') ? 2 : 0) + combo;
        const price = orderPrice(o);
        const earned = price + tip + bonus;
        setCoins(G.coins + earned);
        S.wallet += earned; S.total += earned;
        G.served++;
        setMood(c.ch, 'happy');
        floatAt(head, '+₹' + earned, 'good');
        if (combo) later(() => floatAt(head.clone().add(V(-0.5, 0.3, 0)), 'Combo ×' + G.combo + '!', 'good small'), 250);
        for (let h = 0; h < 3; h++) later(() => floatAt(head.clone().add(V(rand(-0.4, 0.4), rand(-0.2, 0.2), 0)), pick(['💖', '💕', '✨', '🥰']), 'emote heart'), 120 + h * 140);
        say(c, o.type ? pick(YUM) : 'Ahh, perfect chai ☕', 1.8);
        if (has('tipjar') && tip > 0) dropTipCoin();
        if (frac > 0.4) addRegular(c, head);
        catReact();
        SFX.coin();
        later(SFX.yay, 150);
        tween(0.5, (k) => (c.ch.body.position.y = Math.abs(Math.sin(k * Math.PI * 2)) * 0.15 * (1 - k)), null, (t) => t);
      } else {
        G.wrong++; G.combo = 0;
        setMood(c.ch, 'wow');
        floatAt(head, 'Wrong order!', 'bad');
        say(c, pick(['Hmm… this isn\'t what I ordered 😕', 'Wait, that\'s not mine!', 'Oh no… wrong one 🥲']), 2);
        SFX.sad();
        later(() => setMood(c.ch, 'sad'), 500);
      }
      later(() => { c.ch.arms.forEach((a) => (a.rotation.x = -1.1)); customerLeave(c); }, 700);
    }
  }
  function actToss() {
    const p = G.plate;
    if (G.busy || (!p.type && !p.group)) return;
    SFX.whoosh();
    if (p.held) popOut(p.held);
    if (p.group) popOut(p.group);
    G.plate = emptyPlate();
  }
  function dropTipCoin() {
    const coins = DECO.tipjar.userData.coins.children;
    const next = coins.find((c) => !c.visible);
    if (next) { next.visible = true; next.scale.setScalar(0.01); tween(0.3, (k) => next.scale.setScalar(easeOutBack(k))); }
  }
  function catReact() {
    if (!(S.decor.cat && has('cat'))) return;
    const cat = DECO.cat.userData.cat;
    cat.userData.wake = 2.2;
    if (Math.random() < 0.5) SFX.meow();
  }

  // ---------------------------------------------------------------- input
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let hovered = null;
  function rootOf(o) { while (o && !o.userData.interact) o = o.parent; return o; }
  function pickAt(cx, cy) {
    pointer.set((cx / window.innerWidth) * 2 - 1, -(cy / window.innerHeight) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(interactives.filter((o) => o.visible), true);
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
    else if (it.kind === 'station') actStation(it.key);
    else if (it.kind === 'customer') actServe(it.key);
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || e.key === 'p') { if (G.mode === 'playing') pauseGame(); else if (G.mode === 'paused') resumeGame(); }
    if (G.mode !== 'playing' || G.busy) return;
    const map = {
      1: () => actFood('veg'), 2: () => actFood('paneer'), 3: () => actFood('chicken'), 4: () => actFood('springroll'), 5: () => actFood('noodles'),
      q: actPlates, a: () => actSauce('red'), s: () => actSauce('mayo'), d: () => actSauce('mint'),
      f: () => actStation('kadhai'), t: () => actStation('tandoor'), j: () => actStation('jhol'), c: () => actStation('chai'),
    };
    if (map[e.key]) map[e.key]();
    if (e.key === 'Backspace' || e.key === 'x') actToss();
    if (e.key === ' ' || e.key === 'Enter') { const f = focusCustomer(); if (f) actServe(f); }
  });

  function updateHover(dt) {
    const tgt = G_target;
    let targets = [];
    if (tgt && G.mode === 'playing' && !G.busy) {
      const o = tgt.cust.order;
      const stationStep = { fried: 'kadhai', tandoori: 'tandoor', jhol: 'jhol', chai: 'chai' }[tgt.step];
      const newStation = stationStep && !G.used[stationStep];
      if (G.tutorial || newStation) {
        if (tgt.step === 'food') targets = [PROPS.food[o.type]];
        else if (stationStep) targets = [PROPS.stations[stationStep]];
        else if (tgt.step === 'plate') targets = [PROPS.plates];
        else if (tgt.step === 'sauce') targets = o.sauces.filter((s) => !G.plate.sauces.includes(s)).map((s) => PROPS.sauces[s]);
        else if (tgt.step === 'serve') targets = [tgt.cust.ch.root];
      }
    }
    for (const o of interactives) {
      const d = o.userData;
      const isCust = d.interact.kind === 'customer';
      if (isCust && d.interact.key.age < 0.35) continue; // still popping in
      const isHover = o === hovered && G.mode === 'playing';
      const suggest = targets.includes(o) ? 1 : 0;
      const target = isHover ? 1.07 : 1 + suggest * (0.035 + 0.035 * Math.sin(G.time * 6));
      const cur = o.scale.x / (d.baseScale || 1);
      let next = lerp(cur, target, Math.min(1, dt * 12));
      if (d.hover > 1.05) { next = 0.92; d.hover = lerp(d.hover, 1, dt * 12); }
      o.scale.setScalar((d.baseScale || 1) * next);
    }
    const plateStep = tgt && (tgt.step === 'plate' || tgt.step === 'jhol');
    PROPS.prepRing.material.opacity = (G.mode === 'playing' && plateStep) ? 0.45 + 0.35 * Math.sin(G.time * 6) : 0;
  }

  // ---------------------------------------------------------------- camera
  // title: narrow-lens diorama view that gently sways; play: behind the counter
  const DIO_DIR = V(6, 11, 14).normalize();
  const DIO_LOOK = V(0, 3.6, -0.2);
  const POV = { pos: V(0, 3.22, -3.92), look: V(0, 1.02, 1.25) };
  function titleCam(t) {
    const yaw = Math.sin(t * 0.12) * 0.35;
    const dir = DIO_DIR.clone().applyAxisAngle(V(0, 1, 0), yaw);
    const look = DIO_LOOK.clone().lerp(V(0, 2.4, -0.4), G.shopT);
    return { pos: look.clone().add(dir.multiplyScalar(CAM.titleDist * lerp(1, 0.8, G.shopT))), look };
  }
  const _look = new THREE.Vector3();
  let viewOff = 0;
  function updateCamera(dt) {
    if (G.camDir === 1) G.camT = Math.min(1, G.camT + dt / 2.0);
    else if (G.camDir === -1) G.camT = Math.max(0, G.camT - dt / 1.8);
    G.shopT += clamp((G.mode === 'shop' ? 1 : 0) - G.shopT, -dt * 1.5, dt * 1.5);
    const k = easeInOut(G.camT);
    const tc = titleCam(G.time);
    // the view stays fixed while serving (no mouse sway)
    const pos = tc.pos.clone().lerp(POV.pos, k);
    pos.x += Math.sin(k * Math.PI) * 7; // swing around the side of the stall instead of through the awning
    camera.position.copy(pos);
    _look.copy(tc.look).lerp(POV.look, k);
    camera.lookAt(_look);
    const fov = lerp(CAM.titleFov, CAM.povFov, smooth(0.1, 0.9, G.camT));
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    // in the shop, slide the diorama to the left so the shop panel fits on the right
    const off = easeInOut(G.shopT) * (window.innerWidth > 760 ? 0.22 : 0);
    if (Math.abs(off - viewOff) > 0.0005 || (off === 0 && viewOff !== 0)) {
      viewOff = off;
      const w = window.innerWidth, h = window.innerHeight;
      if (off > 0) camera.setViewOffset(w, h, w * off, 0, w, h); else camera.clearViewOffset();
    }
    // you are the vendor: hide your own model once the camera is behind the counter
    vendor.root.visible = G.camT < 0.6;
    const pop = smooth(0.45, 1, G.camT);
    opposite.visible = pop > 0.01;
    opposite.scale.y = Math.max(0.001, easeOutBack(pop));
  }

  // ---------------------------------------------------------------- loadout: unlocks, upgrades & decor
  function applyLoadout() {
    STATION_KEYS.forEach((k) => (PROPS.stations[k].visible = stationOn(k)));
    DECO.fan.visible = has('fan');
    DECO.radio.visible = has('radio');
    DECO.tipjar.visible = has('tipjar');
    DECO.neon.visible = has('neon') && S.decor.neon;
    DECO.plants.visible = has('plants') && S.decor.plants;
    const catHome = has('cat') && S.decor.cat;
    DECO.cat.visible = catHome;
    G.cat.visible = !catHome;
    const aw = AWNINGS[S.decor.awning] || AWNINGS.orange;
    AWNING_MATS.forEach((m, i) => { m.color.set(aw[0]); if (i % 2 === 0) m.map = painted(aw[0], 18); m.needsUpdate = true; });
    syncStockVisuals();
  }
  function updateDecor(dt) {
    if (DECO.fan.visible) {
      const u = DECO.fan.userData;
      u.rotor.rotation.z += dt * 22;
      u.head.rotation.y = Math.sin(G.time * 0.8) * 0.6;
    }
    if (DECO.cat.visible) {
      const cu = DECO.cat.userData.cat.userData;
      cu.tail.rotation.y = Math.sin(G.time * 1.4) * 0.25;
      cu.wake = Math.max(0, cu.wake - dt);
      const awake = cu.wake > 0;
      cu.shut.forEach((e) => (e.visible = !awake));
      cu.open.forEach((e) => (e.visible = awake));
      cu.head.rotation.z = awake ? 0.25 : Math.sin(G.time * 0.7) * 0.03;
      DECO.cat.userData.cat.scale.y = 1 + Math.sin(G.time * 2) * 0.04;
    }
    if (DECO.radio.visible && musicOn && !muted) {
      DECO.radio.scale.setScalar(1 + Math.abs(Math.sin(G.time * Math.PI * BPM / 60)) * 0.04);
      if (Math.random() < dt * 0.8) floatAt(DECO.radio.position.clone().add(V(rand(-0.1, 0.1), 0.45, 0)), pick(['♪', '♫']), 'note');
    }
    const L = LANTERNS[S.decor.lanterns] || LANTERNS.classic;
    LANTERN_REFS.forEach((r) => {
      const c = L.cols ? _ca.setHex(L.cols[r.i % 2]) : _ca.setHSL((G.time * 0.08 + r.i * 0.17) % 1, 0.85, 0.58);
      r.m.color.copy(c); r.m.emissive.copy(c);
      if (r.g) r.g.material.color.copy(c);
      if (r.light) r.light.color.copy(c);
    });
  }

  // ---------------------------------------------------------------- flow
  function showScreen(id) { ['#title', '#howto', '#pause', '#dayEnd', '#shop'].forEach((s) => $(s).classList.toggle('hidden', s !== id)); }
  function buildLogo() {
    const el = $('#logo');
    el.innerHTML = '';
    [...'Momo Mia'].forEach((ch, i) => {
      const s = document.createElement('span');
      if (ch === ' ') s.className = 'sp'; else s.textContent = ch;
      s.style.animationDelay = (i * 0.12) + 's';
      el.appendChild(s);
    });
    $('#playBtn').textContent = S.started ? 'Continue · Day ' + S.day : 'Open the Stall!';
    $('#newBtn').classList.toggle('hidden', !S.started);
    $('#titleShopBtn').classList.toggle('hidden', !S.started);
    $('#newBtn').textContent = 'New Stall';
    $('#bestLine').textContent = S.started ? 'Savings: ₹' + S.wallet + (S.regulars.length ? ' · ' + S.regulars.length + ' regular' + (S.regulars.length > 1 ? 's' : '') + ' ⭐' : '') : '';
    const th = THEMES[themeFor(S.day)];
    $('#themeLine').textContent = S.started ? th.icon + ' Next: ' + th.title : '';
  }
  function clearOrders() {
    G.gen++;
    for (const c of G.customers) { scene.remove(c.ch.root); removeTicket(c); if (c.bubble) c.bubble.el.remove(); }
    G.customers = [];
    G.slots = [null, null, null];
    for (let i = interactives.length - 1; i >= 0; i--) if (interactives[i].userData.interact.kind === 'customer') interactives.splice(i, 1);
    const p = G.plate;
    if (p.held) scene.remove(p.held);
    if (p.group) scene.remove(p.group);
    if (G.chai) scene.remove(G.chai);
    G.chai = null;
    G.plate = emptyPlate();
    G.busy = 0;
    tweens.length = 0;
    // put lids/woks back where they belong in case an animation was cut short
    STEAMER_KEYS.forEach((k) => { const lid = PROPS.food[k].userData.lid; lid.position.set(0, 0.4, 0); lid.rotation.set(0, 0, 0); });
    PROPS.food.noodles.userData.wok.rotation.x = 0; PROPS.food.noodles.userData.wok.position.y = 0.2;
    PROPS.stations.chai.userData.kettle.rotation.z = 0;
    $('#tickets').innerHTML = '';
    $('#floaters').innerHTML = '';
    $('#bubbles').innerHTML = '';
    floaters.length = 0;
  }
  function showBanner() {
    const th = THEMES[G.theme];
    $('#bDay').textContent = 'Day ' + G.day;
    $('#bTitle').textContent = th.icon + ' ' + th.title;
    let sub = G.day === 1 ? 'Serve momos to hungry customers! Goal: ₹' + goalFor(G.day) : th.sub;
    if (S.fresh && S.fresh.length) sub = 'New today: ' + S.fresh.join(', ') + ' ✨';
    $('#bSub').textContent = sub;
    const b = $('#banner');
    b.classList.remove('hidden', 'show'); void b.offsetWidth; b.classList.add('show');
    clearTimeout(showBanner.t);
    showBanner.t = setTimeout(() => b.classList.add('hidden'), 3800);
    setTimeout(SFX.chime, 300);
  }
  function startDay() {
    clearOrders();
    G.day = S.day;
    G.theme = themeFor(G.day);
    G.timeLeft = DAY_LENGTH;
    G.served = G.missed = G.wrong = 0;
    G.combo = 0; G.bestCombo = 0; G.newRegulars = 0;
    G.spawnTimer = 3.2;
    G.dayStartWallet = S.wallet;
    setCoins(0);
    $('#day').textContent = G.day;
    $('#goal').textContent = goalFor(G.day);
    G.tutorial = G.day === 1;
    S.started = true;
    DECO.tipjar.userData.coins.children.forEach((c) => (c.visible = false));
    applyLoadout();
    resetStock();
    G.mode = 'playing';
    G.camDir = 1;
    showScreen(null);
    $('#hud').classList.remove('hidden');
    musicOn = true;
    showBanner();
    S.fresh = [];
    saveGame();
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
    $('#endCombo').textContent = G.bestCombo;
    $('#endRegs').textContent = G.newRegulars;
    $('#endTotal').textContent = S.wallet;
    document.querySelectorAll('#stars span').forEach((s, i) => s.classList.toggle('on', i < stars));
    G.passed = stars >= 1;
    $('#nextBtn').textContent = G.passed ? 'Next Day →' : 'Try Again';
    if (G.passed) S.day = G.day + 1;
    const best = Number(localStorage.getItem('momomia_best') || 0);
    if (S.total > best) localStorage.setItem('momomia_best', String(S.total));
    saveGame();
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
    G.day = S.day;
    G.theme = themeFor(S.day);
    applyLoadout();
    $('#hud').classList.add('hidden');
    buildLogo();
    showScreen('#title');
  }

  // ---------------------------------------------------------------- shop
  let shopTab = 'upgrades', shopFrom = 'title';
  function openShop(from) {
    shopFrom = from || 'title';
    clearOrders();
    G.mode = 'shop';
    G.camDir = -1;
    musicOn = false;
    G.day = S.day;
    G.theme = themeFor(S.day);
    applyLoadout();
    $('#hud').classList.add('hidden');
    showScreen('#shop');
    renderShop();
  }
  const isToggle = (id) => id === 'neon' || id === 'plants' || id === 'cat';
  function renderShop(flashId) {
    $('#wallet').textContent = S.wallet;
    $('#shopStart').textContent = 'Start Day ' + S.day + ' →';
    document.querySelectorAll('#shopTabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === shopTab));
    const html = SHOP[shopTab].map((it) => {
      if (it.choice) {
        const opts = it.id === 'awning' ? Object.entries(AWNINGS).map(([k, v]) => [k, v[1], v[0]]) : Object.entries(LANTERNS).map(([k, v]) => [k, v.name, v.css]);
        const def = it.id === 'awning' ? 'orange' : 'classic';
        return '<div class="card choice"><div class="ic">' + it.icon + '</div><div class="txt"><b>' + it.name + '</b><div class="swatches">' + opts.map(([k, name, css]) => {
          const owned = k === def || has(it.id + ':' + k), on = S.decor[it.id] === k;
          return '<button class="swatch' + (on ? ' on' : '') + (owned ? ' owned' : '') + '" data-buy="' + it.id + ':' + k + '"><i style="background:' + css + '"></i><span>' + name + '</span><em>' + (on ? '✓' : owned ? 'Use' : '₹' + it.price) + '</em></button>';
        }).join('') + '</div></div></div>';
      }
      const owned = has(it.id);
      let btn;
      if (!owned) btn = '<button class="buy' + (S.wallet < it.price ? ' poor' : '') + '" data-buy="' + it.id + '">₹' + it.price + '</button>';
      else if (isToggle(it.id)) btn = '<button class="buy toggle' + (S.decor[it.id] ? ' on' : '') + '" data-buy="' + it.id + '">' + (S.decor[it.id] ? 'On ✓' : 'Off') + '</button>';
      else btn = '<button class="buy owned" disabled>Owned ✓</button>';
      return '<div class="card' + (owned ? ' owned' : '') + (flashId === it.id ? ' flash' : '') + '"><div class="ic">' + it.icon + '</div><div class="txt"><b>' + it.name + '</b><p>' + it.desc + '</p></div>' + btn + '</div>';
    }).join('');
    $('#shopItems').innerHTML = html;
  }
  function itemName(id) { for (const k in SHOP) { const f = SHOP[k].find((x) => x.id === id); if (f) return f.name; } return id; }
  function buy(code) {
    const [id, key] = code.split(':');
    const item = SHOP.upgrades.concat(SHOP.menu, SHOP.decor).find((x) => x.id === id);
    if (!item) return false;
    const ownKey = key ? id + ':' + key : id;
    const def = id === 'awning' ? 'orange' : id === 'lanterns' ? 'classic' : null;
    const owned = key ? (key === def || has(ownKey)) : has(id);
    if (owned) {
      if (key) S.decor[id] = key;
      else if (isToggle(id)) S.decor[id] = !S.decor[id];
      else return false;
      SFX.click();
    } else {
      if (S.wallet < item.price) { SFX.err(); const w = $('#walletPill'); w.classList.remove('shake'); void w.offsetWidth; w.classList.add('shake'); return false; }
      S.wallet -= item.price;
      S.own[ownKey] = 1;
      if (key) S.decor[id] = key;
      if (isToggle(id)) S.decor[id] = true;
      if (SHOP.menu.some((x) => x.id === id) || SHOP.upgrades.some((x) => x.id === id)) { S.fresh = (S.fresh || []).concat(itemName(id)); }
      SFX.buy();
    }
    saveGame();
    applyLoadout();
    renderShop(id);
    return true;
  }

  $('#playBtn').addEventListener('click', () => { ac(); SFX.click(); startDay(); });
  $('#newBtn').addEventListener('click', () => {
    ac(); SFX.click();
    const b = $('#newBtn');
    if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Sure? Tap again'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'New Stall'; }, 2500); return; }
    delete b.dataset.sure;
    S = freshSave(); saveGame(); toTitle();
  });
  $('#howBtn').addEventListener('click', () => { ac(); SFX.click(); showScreen('#howto'); });
  $('#howBack').addEventListener('click', () => { SFX.click(); showScreen(G.mode === 'paused' ? '#pause' : '#title'); });
  $('#pauseBtn').addEventListener('click', () => { SFX.click(); pauseGame(); });
  $('#resumeBtn').addEventListener('click', () => { SFX.click(); resumeGame(); });
  $('#quitBtn').addEventListener('click', () => { SFX.click(); toTitle(); });
  $('#nextBtn').addEventListener('click', () => { SFX.click(); startDay(); });
  $('#shopBtn').addEventListener('click', () => { SFX.click(); openShop('dayEnd'); });
  $('#titleShopBtn').addEventListener('click', () => { ac(); SFX.click(); openShop('title'); });
  $('#menuBtn').addEventListener('click', () => { SFX.click(); toTitle(); });
  $('#shopStart').addEventListener('click', () => { SFX.click(); startDay(); });
  $('#shopBack').addEventListener('click', () => { SFX.click(); toTitle(); });
  $('#shopTabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; SFX.click(); shopTab = b.dataset.tab; renderShop(); });
  $('#shopItems').addEventListener('click', (e) => { const b = e.target.closest('[data-buy]'); if (b) buy(b.dataset.buy); });
  $('#tossBtn').addEventListener('click', () => actToss());
  const muteBtn = $('#muteBtn');
  const syncMute = () => (muteBtn.textContent = muted ? '🔇' : '🔊');
  syncMute();
  muteBtn.addEventListener('click', () => { ac(); setMuted(!muted); syncMute(); });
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
      if (PROPS.stations.jhol.visible && Math.random() < dt * 1.6) emitSteam(PROPS.stations.jhol.position.clone().add(V(0, 0.48, 0)), 1);
      if (PROPS.stations.tandoor.visible && Math.random() < dt * 0.9) emitSteam(PROPS.stations.tandoor.position.clone().add(V(0, 0.6, 0)), 1, false, 0xb0a49c);
      for (const e of emitters) if ((!e.station || e.station.visible) && Math.random() < dt * (e.rate || 1.5)) emitSteam(e.pos, 1);
      if (G.plate.group && G.plate.plated && Math.random() < dt * 1.5) emitSteam(G.plate.group.position.clone().add(V(0, 0.12, 0)), 1);
      if (G.plate.held && Math.random() < dt * 3) emitSteam(G.plate.held.position.clone().add(V(0, 0.08, 0)), 1);
      if (G.chai && Math.random() < dt * 1.5) emitSteam(G.chai.position.clone().add(V(0, 0.14, 0)), 1);
      if (G.plate.held) G.plate.held.position.y = LAYOUT.prep.y + 0.42 + Math.sin(G.time * 4) * 0.02;
      if (PROPS.stations.kadhai.visible) PROPS.stations.kadhai.userData.bubbles.children.forEach((b, i) => (b.position.y = 0.012 + Math.max(0, Math.sin(G.time * 5 + i * 1.7)) * 0.012));
      animateStreetLife(dt);
      updateDecor(dt);
      swingers.forEach((s) => (s.rotation.z = Math.sin(G.time * 1.3 + s.userData.swing) * 0.06));
      mascot.rotation.y = Math.sin(G.time * 0.9) * 0.3;
      mascot.position.y = 4.85 + Math.abs(Math.sin(G.time * 2.2)) * 0.08;
      if (vendor.root.visible) { animateBlink(vendor, dt); vendor.body.position.y = Math.abs(Math.sin(G.time * 2)) * 0.03; vendor.arms[1].rotation.z = -0.35 - Math.abs(Math.sin(G.time * 2.4)) * 1.6; }
    }
    if (playing) {
      G.timeLeft -= dt;
      updateStock(dt);
      if (G.timeLeft > 0) {
        G.spawnTimer -= dt;
        const active = G.customers.filter((c) => c.state !== 'leaving' && c.state !== 'gone').length;
        if (G.spawnTimer <= 0 && G.camT >= 1) {
          if (active < 3) spawnCustomer();
          G.spawnTimer = Math.max(3.5, rand(7, 11) - G.day * 0.6) * (active === 0 ? 0.4 : 1);
        }
      } else {
        const remaining = G.customers.some((c) => c.state === 'waiting' || c.state === 'receiving' || (c.state === 'walk' && G.slots[c.slot] === c));
        if (!remaining && !G.busy) endDay();
      }
      updateTopbar();
      updateHud();
      updateTickets();
      updateBadges();
    }
    updateHover(dt);
    updateFloaters(dt);
    updateEnv(dt);
    updateAudio(dt);
    updateCamera(dt);
    renderer.render(scene, camera);
  }

  // ---------------------------------------------------------------- boot
  function boot() {
    buildGeometry();
    buildMaterials();
    buildLights();
    buildWorld();
    registerEnvLights();
    buildBadges();
    G.theme = themeFor(S.day);
    ENV.rain = G.theme === 'rain' ? 1 : 0;
    ENV.tod = 0.92;
    applyLoadout();
    resetStock();
    buildLogo();
    G.mode = 'title';
    $('#loading').classList.add('hidden');
    showScreen('#title');
    requestAnimationFrame(frame);
    window.__momo = { G, get S() { return S; }, ENV, actFood, actPlates, actSauce, actServe, actToss, actStation, spawnCustomer, startDay, endDay, openShop, buy, applyLoadout, toTitle, focusCustomer };
  }
  const fontReady = (document.fonts && document.fonts.load) ? Promise.race([
    Promise.all([document.fonts.load("700 64px 'Fredoka'"), document.fonts.load("600 32px 'Fredoka'")]),
    new Promise((r) => setTimeout(r, 2500)),
  ]) : Promise.resolve();
  fontReady.then(boot, boot);
})();
