// Everything that gets drawn: characters, paddles, courts and world scenery.
(() => {
  const T = THREE, geo = {}, mats = {};
  const V = (x, y, z) => new T.Vector3(x, y, z);
  // Shared materials and geometry keep draw setup cheap on phones.
  const M = G.mat = (c, o = {}) => { const k = c + JSON.stringify(o); return mats[k] || (mats[k] = o.basic ? new T.MeshBasicMaterial({ color: c, ...(o.p || {}) }) : new T.MeshLambertMaterial({ color: c, emissive: o.glow ? c : 0, emissiveIntensity: o.glow || 0, flatShading: !!o.flat, ...(o.p || {}) })); };
  const GG = (k, f) => geo[k] || (geo[k] = f());
  const sph = (r, s = 16) => GG('s' + r + s, () => new T.SphereGeometry(r, s, Math.max(6, s * .7 | 0)));
  const box = (x, y, z) => GG('b' + [x, y, z], () => new T.BoxGeometry(x, y, z));
  const cyl = (a, b, h, s = 14, open = false) => GG('c' + [a, b, h, s, open], () => new T.CylinderGeometry(a, b, h, s, 1, open));
  const cap = (r, l) => GG('p' + [r, l], () => new T.CapsuleGeometry(r, l, 5, 12));
  const tor = (r, t, a = Math.PI * 2, s = 20) => GG('t' + [r, t, a, s], () => new T.TorusGeometry(r, t, 8, s, a));
  const cone = (r, h, s = 12) => GG('k' + [r, h, s], () => new T.ConeGeometry(r, h, s));
  const mesh = G.mesh = (g, m, x = 0, y = 0, z = 0, sh = true) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = sh; return o; };
  G.shapes = { sph, box, cyl, cap, tor, cone };
  const add = (p, ...c) => { p.add(...c); return c[0]; };
  const grp = (p, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); p && p.add(g); return g; };
  const shade = G.shade = (c, k) => '#' + new T.Color(c).multiplyScalar(k).getHexString();

  // ================= paddle =================
  G.buildPaddle = (id, word, rank) => {
    const p = G.paddle(id), art = G.padArt(word), g = new T.Group();
    const s = GG('paddle', () => { const a = new T.Shape(), w = .135, h = .3, r = .07; a.moveTo(-w + r, 0); a.lineTo(w - r, 0); a.quadraticCurveTo(w, 0, w, r); a.lineTo(w, h - r); a.quadraticCurveTo(w, h, w - r, h); a.lineTo(-w + r, h); a.quadraticCurveTo(-w, h, -w, h - r); a.lineTo(-w, r); a.quadraticCurveTo(-w, 0, -w + r, 0); const e = new T.ExtrudeGeometry(a, { depth: .02, bevelEnabled: true, bevelSize: .012, bevelThickness: .008, bevelSegments: 2 }); e.translate(0, .1, -.01); return e; });
    const glow = ['magma', 'neon', 'gold', 'comet'].includes(id) ? .45 : 0;
    if (art) { // the player's own design, painted on both faces
      const face = canvasTex(128, 144, x => G.paintPad(x, art, rank)); face.encoding = T.sRGBEncoding; const m = new T.MeshLambertMaterial({ map: face, transparent: true }), pl = GG('padface', () => new T.PlaneGeometry(.286, .322));
      add(g, mesh(s, M(art.trim)), mesh(cyl(.022, .026, .16, 8), M('#1d2440'), 0, .03, 0)); for (const q of [1, -1]) { const f = mesh(pl, m, 0, .25, q * .0205, false); if (q < 0) f.rotation.y = Math.PI; g.add(f); } return g;
    }
    if (id === 'bg' && G.BRAND.on) { const pl = GG('padface', () => new T.PlaneGeometry(.286, .322)); add(g, mesh(s, M('#ffc531', { glow: .15 })), mesh(cyl(.022, .026, .16, 8), M('#17171c'), 0, .03, 0)); for (const q of [1, -1]) { const f = mesh(pl, G.BRAND.mat('paddle'), 0, .25, q * .0205, false); if (q < 0) f.rotation.y = Math.PI; g.add(f); } return g; }
    add(g, mesh(s, M(p.c[0], { glow })), mesh(box(.27, .05, .045), M(p.c[1], { glow }), 0, .25, 0), mesh(cyl(.055, .055, .046, 18), M(p.c[1], { glow }), 0, .17, 0), mesh(cyl(.022, .026, .16, 8), M('#1d2440'), 0, .03, 0));
    g.children[2].rotation.x = Math.PI / 2; return g;
  };

  // ================= outfits =================
  // Full outfits to suit the worlds. Many are rebuilt from Brynny's dress up game with this game's shapes and small painted fabrics.
  const fabrics = {
    gingham: x => { x.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 128; i += 32) { x.fillRect(i, 0, 16, 128); x.fillRect(0, i, 128, 16); } },
    plaid: x => { x.fillStyle = 'rgba(20,20,30,.45)'; x.fillRect(0, 40, 128, 26); x.fillRect(40, 0, 26, 128); x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(0, 96, 128, 6); x.fillRect(96, 0, 6, 128); },
    denim: x => { x.fillStyle = 'rgba(255,255,255,.1)'; for (let i = 0; i < 128; i += 8) x.fillRect(i, 0, 3, 128); },
    stripes: x => { x.fillStyle = '#ffffff'; for (let i = 0; i < 128; i += 32) x.fillRect(i, 0, 16, 128); },
    bands: x => { x.fillStyle = '#ffffff'; for (let i = 0; i < 128; i += 32) x.fillRect(0, i, 128, 14); },
    flowers: (x, r) => { for (let i = 0; i < 9; i++) { const X = 20 + i % 3 * 43, Y = 20 + (i / 3 | 0) * 43, t = r() * 6; x.fillStyle = i % 2 ? '#ffd23f' : '#ffffff'; for (let k = 0; k < 5; k++) { const a = k * 1.257 + t; x.beginPath(); x.arc(X + Math.cos(a) * 8, Y + Math.sin(a) * 8, 6, 0, 7); x.fill(); } x.fillStyle = '#ff8a3c'; x.beginPath(); x.arc(X, Y, 4.5, 0, 7); x.fill(); } },
    leaves: (x, r) => { x.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 12; i++) { x.beginPath(); x.ellipse(16 + i % 4 * 32, 21 + (i / 4 | 0) * 43, 12, 5, r() * 6, 0, 7); x.fill(); } },
    wraps: (x, r) => { for (let y = 5; y < 128; y += 21) { const d = r() * 14 - 7; x.strokeStyle = 'rgba(105,85,55,.5)'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, y); x.quadraticCurveTo(64, y + d, 128, y); x.stroke(); } },
    camo: (x, r) => { for (let i = 0; i < 22; i++) { x.fillStyle = ['#8a7a4c', '#2e3a1a', '#6f7d3f'][i % 3]; x.beginPath(); const X = r() * 128, Y = r() * 128; for (let k = 0; k < 3; k++) x.ellipse(X + r() * 24 - 12, Y + r() * 16 - 8, 8 + r() * 10, 5 + r() * 6, r() * 3, 0, 7); x.fill(); } },
    stars: (x, r) => { for (let i = 0; i < 30; i++) { x.fillStyle = ['#ffffff', '#ffe27a', '#ffb3e6'][i % 3]; x.beginPath(); x.arc(4 + r() * 120, 4 + r() * 120, i % 5 ? 1.8 : 4, 0, 7); x.fill(); } },
    scales: x => { x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 2.5; for (let j = 0; j < 9; j++) for (let i = -1; i < 9; i++) { x.beginPath(); x.arc(i * 16 + j % 2 * 8, j * 16 - 8, 8, 0, 3.15); x.stroke(); } },
  };
  const fabric = (kind, c) => { const k = 'fabric' + kind + c; if (mats[k]) return mats[k]; const t = canvasTex(128, 128, x => { x.fillStyle = c; x.fillRect(0, 0, 128, 128); fabrics[kind](x, G.rng(G.hash(kind))); }); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; const m = mats[k] = new T.MeshLambertMaterial({ map: t, side: T.DoubleSide }); m.userData.cloth = 1; return m; };
  // Lays a pattern on at the same scale everywhere, so it never stretches: around the piece, and up it by real height.
  const lay = root => root.traverse(o => { if (!o.material?.userData.cloth) return; const g = o.geometry; o.geometry = GG('cloth' + g.uuid, () => { const n = g.clone(), p = n.attributes.position, u = n.attributes.uv; g.computeBoundingBox(); const turns = Math.max(1, Math.round(g.boundingBox.max.x * 6.283 / .27)); for (let i = 0; i < p.count; i++) u.setXY(i, u.getX(i) * turns, p.getY(i) / .27); return n; }); });
  const tulle = c => M(c, { p: { transparent: true, opacity: .8, side: T.DoubleSide } }), soft = c => M(c, { p: { side: T.DoubleSide } }), white = () => M('#ffffff'), steel = () => M('#d9dde6'), gold = () => M('#ffc531', { glow: .15 });
  // D holds torso details and stretches with the body. P has the limbs. Every piece stays clear of the knees, so running and swinging still read well.
  const ring = (g, m, r, t, y, z = .82) => { const o = add(g, mesh(tor(r, t), m, 0, y, 0)); o.rotation.x = Math.PI / 2; o.scale.y = z; return o; };
  // A patch that follows the curve of the body: x is how far round from the middle, y the height.
  const patch = (D, m, w, h, x, y, r = .196) => { const a = w / r, o = add(D, mesh(GG('patch' + [w, h, x, r], () => new T.CylinderGeometry(r, r, h, 10, 1, true, x / r - a / 2, a)), m, 0, y, 0)); o.scale.z = .82; return o; };
  const band = (D, m, h, y, r = .196) => { const o = add(D, mesh(cyl(r, r, h, 24, true), m, 0, y, 0)); o.scale.z = .82; return o; };
  const collar = (D, m) => ring(D, m, .137, .02, .432), zip = (D, r) => patch(D, steel(), .014, .32, 0, .16, r), belt = (P, m) => add(P.hips, mesh(cyl(.2, .2, .04, 22), m, 0, .035, 0)).scale.z = .84;
  const buttons = (D, m, x = 0) => { for (const y of [.09, .18, .27]) add(D, mesh(sph(.013, 8), m, x, y, .82 * Math.sqrt(.193 * .193 - x * x))); };
  const both = (P, f) => { for (const s of [-1, 1]) f(s, P[s < 0 ? 'aL' : 'aR'], P[s < 0 ? 'eL' : 'eR'], P[s < 0 ? 'lL' : 'lR'], P[s < 0 ? 'kL' : 'kR']); };
  const sideStripes = (P, m) => both(P, (s, a, e, l, k) => { add(a, mesh(box(.014, .13, .034), m, .053 * s, -.1, 0)); add(e, mesh(box(.014, .1, .03), m, .046 * s, -.08, 0)); add(l, mesh(box(.014, .2, .036), m, .086 * s, -.14, 0)); add(k, mesh(box(.014, .15, .034), m, .076 * s, -.1, 0)); });
  const cuffs = (P, m) => both(P, (s, a, e) => add(e, mesh(cyl(.055, .055, .04, 14), m, 0, -.14, 0)));
  const ankles = (P, m) => both(P, (s, a, e, l, k) => add(k, mesh(cyl(.088, .088, .045, 14), m, 0, -.185, 0)));
  // A skirt with soft folds: r0 waist, r1 hem, len, how many folds and how deep.
  const skirt = (P, m, r1, len, folds = 9, deep = .06, bend = .75, y = .06, r0 = .188) => { const o = add(P.hips, mesh(GG('skirt' + [r1, len, folds, deep, bend, r0], () => { const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new T.Vector2(r0 + (r1 - r0) * Math.pow(t, bend), -len * t)); } const g = new T.LatheGeometry(pts, 54), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), t = -p.getY(i) / len, k = 1 + Math.cos(Math.atan2(z, x) * folds) * deep * t; p.setX(i, x * k); p.setZ(i, z * k * (.86 + .1 * t)); } g.computeVertexNormals(); return g; }), m, 0, y, 0)); return o; };
  const strap = (D, m, s) => { const o = add(D, mesh(tor(.17, .013, Math.PI), m, .085 * s, .305, 0)); o.rotation.y = Math.PI / 2; o.scale.x = .82; };
  // shoe: worn until the player picks a shoe colour. sleeve: 0 none, 1 short, 2 long. legs: shorts, joggers, leggings or '' for bare legs under a skirt.
  // BG team clothes: the logo on the chest and back, gold edges, and black BG wristbands. The logo itself comes from brand.js.
  const crest = (D, w, y, back = 1) => { const m = G.BRAND.mat('logo'); patch(D, m, w, w / 2, 0, y, .2); if (back) patch(D, m, w, w / 2, Math.PI * .2, y, .2); };
  const hem = (D, m) => band(D, m, .024, .006, .206), wrists = P => both(P, (s, a, e) => { const o = add(e, mesh(GG('wrist', () => new T.CylinderGeometry(.057, .057, .062, 18, 1, true)), G.BRAND.mat('wrist'), 0, -.13, 0)); o.rotation.y = .4 * s; });
  const bgShorts = (P, m) => both(P, (s, a, e, l) => { add(l, mesh(box(.012, .2, .035), m, .117 * s, -.13, 0)); add(l, mesh(cyl(.1235, .1245, .02, 14), m, 0, -.238, 0)); });
  const WEAR = G.WEAR = {
    bgtank: () => ({ shoe: '#ffffff', top: M('#101014'), bot: M('#101014'), sleeve: 0, legs: 'shorts', trim(P, D) { const g = gold(); ring(D, g, .137, .014, .432); for (const s of [-1, 1]) { const q = patch(D, g, .018, .3, .155 * s, .17, .199); q.rotation.z = -.1 * s; patch(D, M('#f2f2f4'), .03, .3, .3 * s, .16); } crest(D, .24, .25); bgShorts(P, g); hem(D, g); wrists(P); } }),
    bgtee: () => ({ shoe: '#ffffff', top: M('#101014'), arm: M('#f2f2f4'), bot: M('#101014'), sleeve: 1, legs: 'shorts', trim(P, D) { const g = gold(), w = M('#f2f2f4'); ring(D, g, .137, .016, .432); for (const s of [-1, 1]) { patch(D, w, .09, .33, .3 * s, .16); patch(D, g, .014, .33, .245 * s, .16, .199); } both(P, (s, a) => add(a, mesh(cyl(.0785, .0795, .018, 14), g, 0, -.1, 0))); crest(D, .26, .25); bgShorts(P, g); hem(D, M('#2a2a31')); wrists(P); } }),
    bgwhite: () => ({ shoe: '#17171c', top: M('#f4f4f6'), bot: M('#101014'), sleeve: 0, legs: 'shorts', trim(P, D) { const k = M('#101014'); ring(D, k, .137, .015, .432); for (const s of [-1, 1]) { patch(D, k, .05, .33, .3 * s, .16); patch(D, gold(), .012, .33, .265 * s, .16, .199); } crest(D, .26, .24); bgShorts(P, gold()); hem(D, k); wrists(P); } }),
    bgdress: () => ({ shoe: '#ffc531', top: M('#101014'), bot: M('#101014'), sleeve: 0, legs: '', trim(P, D) { const g = gold(); skirt(P, soft('#ffc531'), .322, .298, 14, .07); skirt(P, soft('#101014'), .318, .272, 14, .07, .75, .064, .19); ring(D, g, .137, .014, .432); for (const s of [-1, 1]) patch(D, g, .03, .32, .29 * s, .16); crest(D, .25, .25); hem(D, g); wrists(P); } }),
    tracksuit: () => ({ shoe: '#ffffff', top: M('#d62839'), bot: M('#d62839'), sleeve: 2, legs: 'joggers', trim(P, D) { collar(D, white()); zip(D); sideStripes(P, white()); patch(D, white(), .07, .02, .085, .27); cuffs(P, white()); } }),
    courtdress: () => ({ shoe: '#1457d9', top: M('#ffffff'), bot: M('#ffffff'), sleeve: 0, legs: '', trim(P, D) { const n = M('#1457d9'); skirt(P, soft('#ffffff'), .315, .29, 16, .07); collar(D, n); for (const s of [-1, 1]) patch(D, n, .05, .32, .28 * s, .16); belt(P, n); } }),
    courtkit: () => ({ shoe: '#1457d9', top: M('#ffffff'), bot: M('#1457d9'), sleeve: 1, legs: 'shorts', trim(P, D) { const n = M('#1457d9'); collar(D, n); patch(D, n, .03, .11, 0, .35); for (const s of [-1, 1]) patch(D, n, .045, .32, .28 * s, .16); both(P, (s, a, e, l) => add(l, mesh(box(.012, .2, .035), white(), .117 * s, -.13, 0))); belt(P, white()); } }),
    varsity: () => ({ shoe: '#ffffff', top: M('#c4242f'), arm: M('#f4f1e6'), bot: fabric('denim', '#3a5bd9'), sleeve: 2, legs: 'joggers', trim(P, D) { const w = M('#f4f1e6'); patch(D, w, .05, .36, 0, .17); for (const s of [-1, 1]) { patch(D, steel(), .012, .33, .034 * s, .16, .199); for (const y of [.1, .19, .28]) add(D, mesh(sph(.011, 8), w, .06 * s, y, .162)); } const v = patch(D, w, .06, .075, .1, .27, .2); v.rotation.y = 0; band(D, w, .025, .025, .2); band(D, w, .012, .06, .2); ring(D, w, .137, .02, .432); cuffs(P, M('#c4242f')); } }),
    suit: () => ({ shoe: '#1d1a1f', top: M('#26304d'), bot: M('#26304d'), sleeve: 2, legs: 'joggers', trim(P, D) { const w = white(), l = M('#1b2338'); patch(D, w, .1, .17, 0, .29); patch(D, M('#c4242f'), .026, .16, 0, .285, .199); for (const s of [-1, 1]) { const q = patch(D, l, .034, .19, .056 * s, .28, .2); q.rotation.z = -.14 * s; } for (const y of [.09, .15]) add(D, mesh(sph(.012, 8), l, 0, y, .162)); patch(D, w, .04, .016, .11, .27, .2); ring(D, w, .128, .018, .432); both(P, (s, a, e) => add(e, mesh(cyl(.05, .05, .025, 14), w, 0, -.155, 0))); belt(P, l); } }),
    hawaiian: () => ({ shoe: '#c98f4e', top: fabric('flowers', '#2fa3d6'), bot: fabric('leaves', '#17a398'), sleeve: 1, legs: 'shorts', trim(P, D) { collar(D, M('#2389b5')); buttons(D, white()); } }),
    island: () => ({ shoe: '#ffd23f', top: fabric('flowers', '#e8456b'), bot: M('#e8456b'), sleeve: 0, legs: '', trim(P, D) { skirt(P, fabric('flowers', '#e8456b'), .3, .28, 7); belt(P, M('#ffd23f')); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; add(D, mesh(sph(.032, 8), M(['#ffffff', '#ffc531', '#ff9ec4'][i % 3]), Math.sin(a) * .125, .4 - Math.cos(a) * .035, Math.cos(a) * .115)); } } }),
    gingham: () => ({ shoe: '#e8456b', top: fabric('gingham', '#4fb6ff'), bot: M('#4fb6ff'), sleeve: 1, legs: '', trim(P, D) { skirt(P, fabric('gingham', '#4fb6ff'), .31, .29, 9); belt(P, white()); collar(D, white()); } }),
    overalls: () => ({ shoe: '#3f7d3a', top: fabric('bands', '#ffc531'), bot: fabric('denim', '#3f6fc4'), sleeve: 1, legs: 'joggers', trim(P, D) { const d = fabric('denim', '#3f6fc4'); band(D, d, .1, .03, .197); patch(D, d, .2, .22, 0, .17, .197); patch(D, d, .2, .24, .619, .18, .197); patch(D, M('#a9c4ff'), .1, .012, 0, .235, .2); patch(D, M('#345da6'), .1, .07, 0, .2, .199); for (const s of [-1, 1]) { strap(D, d, s); add(D, mesh(sph(.016, 8), gold(), .08 * s, .27, .149)); } ankles(P, M('#a9c4ff')); } }),
    utility: () => ({ shoe: '#4a2c1a', top: M('#5d6b3a'), arm: M('#ececec'), bot: M('#a08c5b'), sleeve: 1, legs: 'joggers', trim(P, D) { const d = M('#46522b'); collar(D, d); zip(D); for (const s of [-1, 1]) { patch(D, d, .085, .07, .095 * s, .265, .199); patch(D, d, .1, .08, .1 * s, .11, .199); } both(P, (s, a, e, l) => add(l, mesh(box(.03, .1, .09), M('#8a7748'), .085 * s, -.17, 0))); belt(P, M('#3a2a1e')); } }),
    field: () => ({ shoe: '#8a7a4c', top: fabric('camo', '#4b5a2a'), bot: fabric('camo', '#4b5a2a'), sleeve: 2, legs: 'joggers', trim(P, D) { const d = M('#3a4720'); collar(D, d); zip(D); for (const s of [-1, 1]) { patch(D, d, .085, .012, .095 * s, .31, .199); patch(D, M('#8a7a4c'), .07, .02, .095 * s, .335, .199); } both(P, (s, a, e, l) => add(l, mesh(box(.03, .1, .09), d, .085 * s, -.17, 0))); belt(P, M('#2b2a22')); cuffs(P, d); ankles(P, M('#8a7a4c')); } }),
    flight: () => ({ shoe: '#1d1d22', top: M('#5f6b46'), bot: M('#5f6b46'), sleeve: 2, legs: 'joggers', trim(P, D) { const d = M('#4b5636'), red = M('#d8452e'); collar(D, d); for (const s of [-1, 1]) patch(D, steel(), .012, .34, .05 * s, .16, .198); patch(D, red, .06, .045, .11, .29, .2); patch(D, white(), .06, .045, -.11, .29, .2); both(P, (s, a, e, l) => { add(a, mesh(cyl(.058, .058, .04, 14), red, 0, -.09, 0)); add(l, mesh(box(.026, .1, .08), d, .086 * s, -.17, 0)); }); belt(P, d); cuffs(P, d); } }),
    parade: () => ({ shoe: '#1d1d22', top: M('#1b2a4e'), bot: M('#e9ecf2'), sleeve: 2, legs: 'joggers', trim(P, D) { const w = white(), g = gold(), red = M('#b5272d'); patch(D, w, .075, .12, 0, .32); patch(D, red, .02, .11, 0, .31, .199); for (const s of [-1, 1]) buttons(D, g, .05 * s); for (const [i, c] of ['#b5272d', '#ffc531', '#2aa7e0', '#3fb95a', '#ffffff', '#6a4bd6'].entries()) patch(D, M(c), .026, .018, .075 + i % 3 * .028, .275 - (i > 2 ? .022 : 0), .2); belt(P, w); cuffs(P, g); both(P, (s, a, e, l, k) => { add(a, mesh(sph(.074, 14), g, .01 * s, .032, 0)).scale.set(1.1, .4, 1); add(l, mesh(box(.012, .2, .03), red, .087 * s, -.14, 0)); add(k, mesh(box(.012, .15, .028), red, .077 * s, -.1, 0)); }); } }),
    flannel: () => ({ shoe: '#8a5a2b', top: fabric('plaid', '#c0392b'), bot: fabric('denim', '#3a5bd9'), sleeve: 2, legs: 'joggers', trim(P, D) { patch(D, white(), .1, .36, 0, .17); for (const s of [-1, 1]) patch(D, M('#8f2a1f'), .016, .36, .055 * s, .17, .199); ring(D, white(), .137, .016, .432); cuffs(P, M('#8f2a1f')); ankles(P, M('#a9c4ff')); } }),
    fairy: () => ({ shoe: '#3f7d3a', top: M('#6fcf73'), bot: M('#6fcf73'), sleeve: 0, legs: '', trim(P, D) { skirt(P, soft('#4fae58'), .3, .28, 6, .2); skirt(P, soft('#a6ecaa'), .29, .2, 6, .24, .7, .062, .19); ring(P.hips, M('#ffc531'), .192, .014, .055, .86); for (let i = 0; i < 5; i++) { const a = (i / 4 - .5) * 1.7; add(D, mesh(sph(.024, 8), M(i % 2 ? '#ffffff' : '#ff9ec4'), Math.sin(a) * .13, .385 - Math.cos(a) * .02, Math.cos(a) * .117)); } } }),
    puffer: () => ({ shoe: '#ffc531', top: M('#2aa7e0'), bot: M('#1d2440'), sleeve: 2, legs: 'joggers', trim(P, D) { const m = M('#2aa7e0'); for (const y of [0, .08, .16, .24, .32]) ring(D, m, y > .3 ? .158 : .165, .042, y); add(D, mesh(cyl(.1, .115, .09, 18), m, 0, .44, 0)); patch(D, white(), .02, .36, 0, .17, .211); both(P, (s, a, e) => { for (const y of [-.05, -.13]) ring(a, m, .042, .03, y, 1); for (const y of [-.03, -.1]) ring(e, m, .038, .027, y, 1); }); ankles(P, M('#2aa7e0')); } }),
    skisuit: () => ({ shoe: '#ff8a3c', top: M('#ff8a3c'), bot: M('#1d2440'), sleeve: 2, legs: 'joggers', trim(P, D) { band(D, white(), .07, .25); band(D, M('#1d2440'), .025, .2); collar(D, M('#1d2440')); zip(D, .199); belt(P, white()); cuffs(P, M('#1d2440')); both(P, (s, a, e, l, k) => add(k, mesh(cyl(.09, .1, .1, 14), white(), 0, -.17, 0))); } }),
    trekker: () => ({ shoe: '#6b4a2b', top: M('#ead9ab'), bot: M('#9c7f4c'), sleeve: 1, legs: 'shorts', trim(P, D) { const d = M('#cdb77f'), red = M('#d62839'); for (const s of [-1, 1]) patch(D, d, .075, .07, .095 * s, .25, .199); buttons(D, M('#6b4a2b')); ring(D, red, .14, .026, .428); const k = add(D, mesh(cone(.075, .11, 3), red, 0, .365, .115)); k.rotation.x = Math.PI + .25; k.scale.z = .35; belt(P, M('#4a2c1a')); } }),
    mummy: () => ({ shoe: '#efe6cf', top: fabric('wraps', '#efe6cf'), bot: fabric('wraps', '#efe6cf'), sleeve: 2, legs: 'joggers', trim(P, D) { const m = M('#dccfae'); for (const [y, r] of [[.26, .16], [.13, -.18], [.03, .1]]) band(D, m, .035, y, .2).rotation.z = r; ring(D, m, .137, .02, .432); both(P, (s, a, e, l, k) => { add(e, mesh(cyl(.053, .053, .03, 12), m, 0, -.07, 0)).rotation.z = .25 * s; add(l, mesh(cyl(.094, .094, .035, 12), m, 0, -.16, 0)).rotation.z = .2 * s; add(k, mesh(cyl(.084, .084, .03, 12), m, 0, -.11, 0)).rotation.z = -.2 * s; }); } }),
    toga: () => ({ shoe: '#c9962e', top: M('#ffffff'), bot: M('#ffffff'), sleeve: 0, legs: '', trim(P, D) { skirt(P, soft('#f4f0e6'), .285, .3, 11, .05); const o = band(D, M('#c0392b'), .075, .19, .2); o.rotation.z = .62; o.scale.set(1.2, 1, .86); belt(P, gold()); ring(D, gold(), .137, .014, .432); both(P, (s, a, e) => add(e, mesh(cyl(.056, .056, .05, 14), gold(), 0, -.13, 0))); } }),
    moto: () => ({ shoe: '#ff6a2a', top: M('#2d2d3a'), bot: M('#1d1a1f'), sleeve: 2, legs: 'joggers', trim(P, D) { const hot = M('#ff6a2a', { glow: .5 }); patch(D, steel(), .014, .33, .035, .155); for (const s of [-1, 1]) patch(D, M('#4a4a5e'), .055, .1, .055 * s, .27, .199); collar(D, M('#4a4a5e')); belt(P, steel()); cuffs(P, M('#4a4a5e')); both(P, (s, a, e, l, k) => { add(a, mesh(cyl(.056, .056, .03, 14), hot, 0, -.11, 0)); add(l, mesh(box(.014, .2, .03), hot, .087 * s, -.14, 0)); add(k, mesh(box(.014, .15, .028), hot, .077 * s, -.1, 0)); }); } }),
    firefighter: () => ({ shoe: '#2d2d3a', top: M('#c9a45a'), bot: M('#c9a45a'), sleeve: 2, legs: 'joggers', trim(P, D) { const y = M('#e9ff3a', { glow: .25 }), n = M('#8d95a8'); band(D, y, .07, .1); band(D, steel(), .025, .1, .199); patch(D, n, .02, .33, 0, .16, .201); collar(D, M('#2d2d3a')); both(P, (s, a, e, l, k) => { add(e, mesh(cyl(.055, .055, .035, 14), y, 0, -.1, 0)); add(k, mesh(cyl(.086, .086, .045, 14), y, 0, -.13, 0)); add(k, mesh(cyl(.088, .088, .016, 14), steel(), 0, -.13, 0)); }); } }),
    windbreaker: () => ({ shoe: '#3ff0e0', top: M('#3a5bd9'), bot: M('#1d2440'), sleeve: 2, legs: 'joggers', trim(P, D) { const neon = M('#3ff0e0', { glow: .6 }); band(D, neon, .06, .25); band(D, M('#e23fd0', { glow: .5 }), .022, .2); add(D, mesh(cyl(.09, .105, .09, 18), M('#3a5bd9'), 0, .44, 0)); sideStripes(P, neon); cuffs(P, M('#1d2440')); } }),
    basketball: () => ({ shoe: '#ffc531', top: M('#6a4bd6'), bot: M('#6a4bd6'), sleeve: 0, legs: 'shorts', trim(P, D) { const y = M('#ffc531'); ring(D, y, .137, .015, .432); patch(D, white(), .03, .13, .03, .19); patch(D, white(), .03, .13, -.03, .19); for (const s of [-1, 1]) patch(D, y, .035, .32, .29 * s, .16); both(P, (s, a, e, l) => { add(l, mesh(cyl(.125, .126, .025, 14), y, 0, -.235, 0)); add(l, mesh(box(.012, .2, .035), y, .117 * s, -.13, 0)); }); belt(P, y); } }),
    starry: () => ({ shoe: '#d9dde6', top: fabric('stars', '#3b2fa0'), bot: M('#3b2fa0'), sleeve: 0, legs: '', trim(P, D) { skirt(P, fabric('stars', '#3b2fa0'), .325, .3, 8, .07); belt(P, steel()); } }),
    astronaut: () => ({ shoe: '#c6cede', top: M('#f2f4f8'), bot: M('#f2f4f8'), sleeve: 2, legs: 'joggers', trim(P, D) { const o = M('#ff8a3c'), n = M('#1457d9'); ring(D, o, .146, .034, .428); add(D, mesh(box(.17, .12, .05), M('#c6cede'), 0, .2, .165)); [['#ff5a4f', -.05], ['#ffc531', 0], ['#3fb95a', .05]].forEach(([c, x]) => add(D, mesh(sph(.016, 8), M(c, { glow: .6 }), x, .225, .19))); add(D, mesh(box(.12, .025, .02), n, 0, .175, .185)); both(P, (s, a, e, l, k) => { add(a, mesh(cyl(.058, .058, .035, 14), n, 0, -.1, 0)); add(l, mesh(cyl(.094, .094, .035, 14), n, 0, -.17, 0)); }); cuffs(P, o); ankles(P, o); belt(P, M('#c6cede')); } }),
    ballerina: () => ({ shoe: '#ff5f9e', top: M('#ff9ec4'), bot: M('#ffd9e7'), sleeve: 0, legs: 'leggings', trim(P, D) { ['#ff9ec4', '#ffd3e5', '#ffb3d1'].forEach((c, i) => skirt(P, tulle(c), .35 - i * .035, .1 + i * .035, 14, .06, .5, .05)); belt(P, M('#ff5f9e')); for (const s of [-1, 1]) add(D, mesh(sph(.026, 10), M('#ff5f9e'), .026 * s, .33, .147)).scale.set(1.2, .8, .6); } }),
    candystripe: () => ({ shoe: '#2bb7c9', top: fabric('stripes', '#ff5a8a'), bot: M('#ffffff'), sleeve: 1, legs: 'shorts', trim(P, D) { collar(D, white()); buttons(D, M('#2bb7c9')); for (const s of [-1, 1]) { const b = add(D, mesh(cone(.035, .07, 8), M('#2bb7c9'), .035 * s, .375, .135)); b.rotation.z = s * Math.PI / 2; b.scale.z = .5; } belt(P, M('#2bb7c9')); } }),
    mermaid: () => ({ shoe: '#7fe6dc', top: fabric('scales', '#17a398'), bot: M('#17a398'), sleeve: 0, legs: '', trim(P, D) { skirt(P, soft('#7fe6dc'), .32, .31, 8, .14, 2.6, .06, .195); skirt(P, fabric('scales', '#17a398'), .235, .22, 6, .02, .8, .062, .195); belt(P, gold()); for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * 2.6; add(D, mesh(sph(.017, 8), white(), Math.sin(a) * .115, .41 - Math.cos(a) * .03, Math.cos(a) * .115)); } } }),
    wetsuit: () => ({ shoe: '#2bd1c5', top: M('#1d2440'), bot: M('#1d2440'), sleeve: 2, legs: 'leggings', trim(P, D) { const t = M('#2bd1c5'); for (const s of [-1, 1]) patch(D, t, .09, .33, .25 * s, .16); zip(D); ring(D, t, .137, .016, .432); both(P, (s, a, e, l, k) => { add(a, mesh(cyl(.055, .055, .05, 14), t, 0, -.12, 0)); add(l, mesh(cyl(.073, .073, .06, 14), t, 0, -.17, 0)); }); } }),
    gown: () => ({ shoe: '#ffffff', top: gold(), bot: gold(), sleeve: 0, legs: '', trim(P, D) { skirt(P, M('#ffc531', { glow: .15, p: { side: T.DoubleSide } }), .345, .32, 10, .06, .65); skirt(P, tulle('#fff2b8'), .335, .2, 10, .08, .6, .062, .195); belt(P, white()); both(P, (s, a) => add(a, mesh(sph(.085, 14), M('#ffe27a'), 0, -.02, 0))); add(D, mesh(sph(.028, 10), M('#2aa7e0', { glow: .3 }), 0, .33, .148)); } }),
    royal: () => ({ shoe: '#1d1a1f', top: M('#26348c'), bot: M('#ffffff'), sleeve: 2, legs: 'joggers', trim(P, D) { collar(D, gold()); for (const s of [-1, 1]) buttons(D, gold(), .055 * s); patch(D, gold(), .012, .33, 0, .16); belt(P, gold()); cuffs(P, gold()); both(P, (s, a, e, l, k) => { add(a, mesh(sph(.078, 14), gold(), .012 * s, .035, 0)).scale.set(1.1, .45, 1); add(l, mesh(box(.012, .2, .03), gold(), .087 * s, -.14, 0)); add(k, mesh(box(.012, .15, .028), gold(), .077 * s, -.1, 0)); }); } }),
  };

  // ================= characters =================
  // Chibi athlete: big head, bendy limbs, everything built from capsules.
  // Body size and muscles: how wide (x), how deep in front and behind, at each height above the hips, and how thick the limbs are.
  const bell = (y, m, s) => Math.exp(-(((y - m) / s) ** 2));
  const shapeOf = L => {
    const boy = L.gender === 'boy', girl = L.gender === 'girl', m = +L.mus || 0, i = { slim: -1, big: 1, xl: 2 }[L.bod] || 0, b = i < 0 ? .89 : 1 + i * .165;
    const sh = (boy ? .13 : girl ? -.02 : .04) + m * (girl ? .035 : .06), waist = (boy ? .02 : girl ? .07 : .02) + (i < 1 ? m * .012 : 0), belly = Math.max(0, i) * .065;
    return {
      x: y => b * (1 + sh * bell(y, .4, .17) - waist * bell(y, .13, .1) + belly * bell(y, .14, .15)), neck: 1 + m * .06 + Math.max(0, i) * .08,
      front: y => b * (1 + m * .035 * bell(y, .33, .11) + (boy ? .05 : 0) + belly * 2.1 * bell(y, .14, .15)), back: y => b * (1 + m * .02 * bell(y, .36, .12) + belly * .5 * bell(y, .12, .15)),
      arm: (i < 0 ? .9 : 1 + i * .16) * (boy ? 1.06 : girl ? .95 : 1) + m * .09, leg: (i < 0 ? .91 : 1 + i * .12) * (boy ? 1.04 : 1) + m * .05, bulge: m, key: [L.gender, m, i].join(),
    };
  };
  // Bends everything worn on the body to the chosen shape, so clothes always fit. Tall pieces get extra points first, or they would cut through the curves.
  const cut = g => {
    let s = g.index ? g.toNonIndexed() : g.clone(); const names = ['position', 'normal', 'uv'].filter(n => s.attributes[n]);
    for (let pass = 0; pass < 3; pass++) {
      const P = s.attributes.position, out = names.map(() => []), size = names.map(n => s.attributes[n].itemSize); let did = false;
      const at = (i, j) => names.map((n, k) => { const a = s.attributes[n].array, z = size[k], v = []; for (let c = 0; c < z; c++) v.push(j === undefined ? a[i * z + c] : (a[i * z + c] + a[j * z + c]) / 2); return v; }), put = (...vs) => vs.forEach(v => v.forEach((q, k) => out[k].push(...q)));
      for (let t = 0; t < P.count; t += 3) {
        const long = [0, 1, 2].map(e => Math.abs(P.getY(t + e) - P.getY(t + (e + 1) % 3)) > .055), n = long.filter(Boolean).length, a = at(t), b = at(t + 1), c = at(t + 2); if (!n) { put(a, b, c); continue; } did = true;
        const ab = long[0] && at(t, t + 1), bc = long[1] && at(t + 1, t + 2), ca = long[2] && at(t + 2, t);
        if (n === 3) put(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca); else if (n === 1) ab ? put(a, ab, c, ab, b, c) : bc ? put(a, b, bc, a, bc, c) : put(a, b, ca, b, c, ca);
        else if (!ab) put(c, ca, bc, ca, a, bc, a, b, bc); else if (!bc) put(a, ab, ca, ab, b, ca, b, c, ca); else put(b, bc, ab, bc, c, ab, c, a, ab);
      }
      if (!did) break; const q = new T.BufferGeometry(); names.forEach((n, k) => q.setAttribute(n, new T.Float32BufferAttribute(out[k], size[k]))); s = q;
    } return s;
  };
  // What hangs from the torso stays on it, so shirts lean and turn with the arms and head.
  const bodyFit = (hips, skip, f, torso) => {
    const v = new T.Vector3(), n = new T.Vector3(), N = new T.Matrix3(), todo = []; hips.updateMatrixWorld(true); const inv = hips.matrixWorld.clone().invert();
    const walk = o => { if (skip.includes(o)) return; if (o.isMesh) todo.push(o); o.children.forEach(walk); }; walk(hips);
    for (const o of todo) {
      const m = inv.clone().multiply(o.matrixWorld), k = 'fit' + f.key + o.geometry.uuid + m.elements.map(e => e.toFixed(3)).join();
      const g = GG(k, () => { const q = o.geometry.clone().applyMatrix4(m), c = cut(q), p = c.attributes.position, w = c.attributes.normal; if (m.determinant() < 0) for (let i = 0; i < p.count; i += 3) for (const a of Object.values(c.attributes)) for (let j = 0; j < a.itemSize; j++) { const x = a.array[(i + 1) * a.itemSize + j]; a.array[(i + 1) * a.itemSize + j] = a.array[(i + 2) * a.itemSize + j]; a.array[(i + 2) * a.itemSize + j] = x; } for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); n.fromBufferAttribute(w, i); const y = v.y < 0 ? 0 : v.y, sx = f.x(y), t = Math.max(0, Math.min(1, v.z / .16 + .5)), sz = f.back(y) + (f.front(y) - f.back(y)) * t; p.setXYZ(i, v.x * sx, v.y, v.z * sz); n.set(n.x / sx, n.y, n.z / sz).normalize(); w.setXYZ(i, n.x, n.y, n.z); } return c; });
      const r = mesh(g, o.material, 0, 0, 0, o.castShadow); r.renderOrder = o.renderOrder; r.receiveShadow = o.receiveShadow; let up = o.parent; while (up !== hips && up !== torso) up = up.parent; if (up === torso) r.position.copy(torso.position).negate(); o.parent.remove(o); up.add(r);
    }
  };
  // Thicker or thinner arms and legs. Sleeves, cuffs and stripes go with them. Hands, feet and joints stay as they are.
  const limbFit = (joint, k, keep) => { const g = grp(joint); for (const o of [...joint.children]) if (o !== g && o.isMesh && !keep.includes(o)) g.add(o); g.scale.set(k, 1, k); };

  // ---------- boys' hair ----------
  // Hair that follows the head with a real hairline: forehead, temples, sideburns, clear ears and a neat neck. thick(dir, up) says how far it stands off the head.
  const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const hairline = c => .5 * smooth(.45, .8, c) - .42 * smooth(.05, -.5, c) + .2 * (1 - smooth(.45, .8, c)) * smooth(-.35, .1, c) - .3 * bell(c, .34, .13) - .06 * bell(c, .95, .2);
  // Rings run from the hairline up to the crown, so the edge stays clean.
  const shell = (key, thick, line = 0) => GG('hair' + key, () => { const A = 72, R = 26, pos = [], ix = [], d = new T.Vector3(); for (let r = 0; r <= R; r++) for (let a = 0; a <= A; a++) { const q = a / A * Math.PI * 2, h = Math.asin(hairline(Math.cos(q)) + line), u = Math.max(0, r - 1) / (R - 1), e = h + (Math.PI / 2 - h) * Math.pow(u, 1.25); d.set(Math.sin(q) * Math.cos(e), Math.sin(e), Math.cos(q) * Math.cos(e)); const t = r ? .001 + smooth(0, .22, u) * (.003 + thick(d, smooth(0, .5, u))) + .006 * smooth(0, .06, u) : -.02; pos.push(d.x * (.267 + t), d.y * (.257 + t), d.z * (.254 + t)); if (r < R && a < A) { const k = r * (A + 1) + a; ix.push(k, k + 1, k + A + 1, k + 1, k + A + 2, k + A + 1); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); const n = g.attributes.normal; for (let r = 0; r <= R; r++) { const a = r * (A + 1), b = a + A; for (const c of ['X', 'Y', 'Z']) { const m = (n['get' + c](a) + n['get' + c](b)) / 2; n['set' + c](a, m); n['set' + c](b, m); } } return g; });
  const wave = (d, n) => Math.sin(d.x * n + Math.sin(d.z * n * .5)) * .5 + .5;
  const BOYHAIR = {
    buzz: () => 0, crop: (d, u) => .012 + .032 * smooth(.35, .8, d.y) + .006 * wave(d, 46) * u,
    side: (d, u) => .012 + smooth(.3, .75, d.y) * (.036 + .034 * smooth(-.35, .5, d.x) * smooth(-.4, .6, d.z) - .034 * bell(d.x, -.36, .045) * smooth(-.6, .1, d.z)) + .005 * wave(d, 40) * u,
    quiff: (d, u) => .011 + smooth(.4, .8, d.y) * (.03 + .085 * smooth(0, .75, d.z) * (1 - Math.abs(d.x) * .75)) + .007 * wave(d, 38) * u,
    curls: (d, u) => .012 + .03 * smooth(.4, .75, d.y), spiky: (d, u) => .012 + .022 * smooth(.35, .7, d.y), afro: (d, u) => .03 + u * .085 + .008 * wave(d, 30) * wave({ x: d.y, z: d.x }, 30),
  };
  const boyHair = (H, L, flat) => {
    const k = L.hair, hm = M(L.hairCol), f = BOYHAIR[k] || BOYHAIR.crop, tight = M('#' + new T.Color(L.hairCol).lerp(new T.Color(L.skin), k === 'buzz' ? .3 : .2).getHexString());
    if (k !== 'afro' || flat) add(H, mesh(shell('base', () => .008), tight)); if (k === 'buzz') return;
    add(H, mesh(flat ? shell('flat' + k, d => .014, .1) : shell(k, f, k === 'afro' ? 0 : .1), hm)); if (flat) return;
    if (k === 'curls') { const r = G.rng(5); for (let i = 0; i < 34; i++) { const y = 1 - (i + .5) / 34 * .48, a = i * 2.4, q = Math.sqrt(1 - y * y), z = Math.sin(a) * q; if (z > .62 && y < .72) continue; add(H, mesh(sph(.05 + (i % 3) * .006, 10), hm, Math.cos(a) * q * .287, y * .285, z * .275)); } }
    if (k === 'spiky') for (let i = 0; i < 19; i++) { const y = 1 - (i + .3) / 19 * .42, a = i * 2.4, q = Math.sqrt(1 - y * y), d = new T.Vector3(Math.cos(a) * q, y, Math.sin(a) * q); const c = add(H, mesh(cone(.05, .13, 6), hm, d.x * .305, d.y * .3, d.z * .295)); d.y += .5; d.z += .35; c.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); }
  };
  G.buildChar = look => {
    const L = Object.assign(G.defaultLook(), look), W = (G.BRAND.on || !/^bg/.test(L.outfit)) && WEAR[L.outfit]?.(), root = new T.Group(), rig = grp(root), skin = M(L.skin), dark = M('#1b1718');
    if (W) { L.top = ''; L.bottom = W.legs; }
    const topM = W ? W.top : L.top === 'gold' ? M('#ffc531', { glow: .25 }) : M(L.top === 'tux' ? '#1d2440' : L.topCol), botM = W ? W.bot : M(L.botCol), armM = W?.arm || topM, shoeM = M(W && L.shoeCol === G.defaultLook().shoeCol ? W.shoe || '#ffffff' : L.shoeCol), P = { rig }, girl = L.gender === 'girl', boy = L.gender === 'boy', form = shapeOf(L), wide = 1;
    rig.scale.setScalar((L.size || 1) * ({ short: .92, tall: 1.09 }[L.tall] || 1));
    const hips = P.hips = grp(rig, 0, .62, 0);
    // legs
    const long = L.bottom === 'joggers' || L.bottom === 'jeans', legCol = L.bottom === 'leggings' || long ? botM : L.top === 'space' ? topM : skin;
    for (const s of [-1, 1]) {
      const th = grp(hips, .1 * s * (.55 + .45 * form.x(0)), 0, 0), kn = grp(th, 0, -.27, 0), fat = long || L.top === 'space' ? .088 : .07;
      add(th, mesh(cap(fat, .18), legCol, 0, -.13, 0)); add(kn, mesh(cap(fat - .01, .16), legCol, 0, -.12, 0), mesh(sph(.09, 12), shoeM, 0, -.265, .045), mesh(box(.15, .035, .25), M('#ffffff'), 0, -.33, .035), mesh(cyl(.066, .066, .05, 10), M('#ffffff'), 0, -.19, 0));
      kn.children[1].scale.set(.85, .75, 1.35);
      if (['', 'skirt', 'tutu'].includes(L.bottom)) add(th, mesh(cyl(.08, .078, .15, 14), M('#' + new T.Color(L.bottom ? L.botCol : '#26304f').multiplyScalar(.72).getHexString()), 0, -.07, 0)); // short tights under every skirt, for flips and spins
      if (L.bottom === 'shorts') add(th, mesh(cyl(.105, .122, .26, 14), botM, 0, -.12, 0));
      if (L.bottom === 'cargo') { const d = M(shade(L.botCol, .8)); add(th, mesh(cyl(.105, .12, .3, 14), botM, 0, -.13, 0), mesh(box(.035, .11, .1), d, .108 * s, -.15, 0), mesh(box(.04, .03, .106), botM, .108 * s, -.1, 0)); }
      if (L.bottom === 'jeans') add(kn, mesh(cyl(.09, .092, .04, 14), M(shade(L.botCol, 1.35)), 0, -.18, 0));
      P[s < 0 ? 'lL' : 'lR'] = th; P[s < 0 ? 'kL' : 'kR'] = kn;
    }
    const pants = ['shorts', 'cargo', 'jeans', 'joggers', 'leggings'].includes(L.bottom); if (pants) add(hips, mesh(cyl(.186, L.bottom === 'shorts' || L.bottom === 'cargo' ? .208 : long ? .188 : .172, .15, 20), botM, 0, -.025, 0)).scale.z = .84;
    if (L.bottom === 'skirt') add(hips, mesh(cyl(.17, .3, .22, 18), botM, 0, -.03, 0));
    if (L.bottom === 'tutu') for (let i = 0; i < 3; i++) add(hips, mesh(cyl(.17, .4 - i * .05, .05, 24), i % 2 ? M(shade(L.botCol, .85)) : botM, 0, .02 - i * .045, 0));
    add(hips, mesh(sph(.185, 14), botM, 0, .02, 0)).scale.set(pants ? .96 : girl ? 1.04 : 1, pants ? .5 : .7, pants ? .8 : .85);
    // torso
    const tor0 = P.torso = grp(hips, 0, .04, 0), body = add(tor0, mesh(cap(.185, .2), topM, 0, .21, 0)), D = grp(tor0); body.scale.set(1.02, 1, .82); // D: details that sit on the shirt
    const second = M(shade(L.topCol, .68)), white = M('#ffffff');
    add(D, mesh(cyl(.189, .201, .125, 40), topM, 0, .055, 0)).scale.z = .83; // a straight hem
    if (L.top === 'jersey') for (const y of [.12, .24]) add(D, mesh(cyl(.194, .194, .05, 18), white, 0, y, 0)).scale.z = .82;
    if (L.top === 'polo') add(D, mesh(tor(.09, .028), white, 0, .43, 0)).rotation.x = Math.PI / 2;
    if (L.top === 'hoodie') { add(D, mesh(sph(.15, 12), second, 0, .42, -.1)).scale.set(1.1, .7, .7); add(D, mesh(box(.2, .1, .04), second, 0, .1, .15)); }
    if (L.top === 'tux') { add(D, mesh(cone(.1, .28, 3), white, 0, .27, .125)).rotation.set(Math.PI, 0, 0); add(D, mesh(box(.1, .04, .04), M('#ff5a4f'), 0, .4, .15)); }
    if (L.top === 'space') { add(D, mesh(box(.18, .12, .05), white, 0, .25, .15), mesh(sph(.025, 8), M('#ff5a4f', { glow: .8 }), -.04, .27, .18), mesh(sph(.025, 8), M('#3ff0e0', { glow: .8 }), .04, .27, .18), mesh(box(.26, .32, .12), white, 0, .25, -.2)); }
    if (L.top === 'gold') { add(D, mesh(cyl(.193, .193, .045, 18), white, 0, .16, 0)).scale.z = .82; add(D, mesh(cyl(.06, .06, .03, 5), white, 0, .3, .15)).rotation.x = Math.PI / 2; }
    // arms
    const sleeve = W ? W.sleeve : { tank: 0, tee: 1, polo: 1, jersey: 1, gold: 1, hoodie: 2, tux: 2, space: 2 }[L.top] ?? 1;
    for (const s of [-1, 1]) {
      const sh = grp(tor0, (.2 * form.x(.4) + (form.arm - 1) * .03) * s, .36, 0), el = grp(sh, 0, -.2, 0);
      add(sh, mesh(cap(.052, .14), sleeve > 1 ? armM : skin, 0, -.09, 0)); add(sh, mesh(sph(sleeve ? .068 : .06, 12), sleeve ? armM : skin)); if (form.bulge && !(W && sleeve > 1)) add(sh, mesh(sph(.049, 14), sleeve > 1 ? armM : skin, 0, -.095, .004 + form.bulge * .003)).scale.set(1 + form.bulge * .05, 1.75, 1 + form.bulge * .08); if (sleeve === 1) add(sh, mesh(cyl(.066, .078, .13, 12), armM, 0, -.04, 0));
      add(el, mesh(cap(.046, .12), sleeve > 1 ? armM : skin, 0, -.08, 0), mesh(sph(.062, 12), skin, 0, -.19, 0));
      if (L.extra === 'bands') add(el, mesh(cyl(.058, .058, .05, 12), M(L.extraCol), 0, -.13, 0));
      if (L.extra === 'bgbands' && G.BRAND.on && !/^bg/.test(L.outfit)) add(el, mesh(GG('wrist', () => new T.CylinderGeometry(.057, .057, .062, 18, 1, true)), G.BRAND.mat('wrist'), 0, -.13, 0)).rotation.y = .4 * s;
      P[s < 0 ? 'aL' : 'aR'] = sh; P[s < 0 ? 'eL' : 'eR'] = el;
    }
    if (W) { W.trim(P, D); lay(root); }
    for (const q of ['L', 'R']) { const hand = P['e' + q].children.find(o => o.geometry === sph(.062, 12)), feet = P['k' + q].children.filter(o => o.isMesh && o.position.y < -.25); limbFit(P['a' + q], form.arm, []); limbFit(P['e' + q], form.arm * .5 + .5, [hand]); limbFit(P['l' + q], form.leg, []); limbFit(P['k' + q], form.leg * .7 + .3, feet); }
    P.spread = Math.max(0, form.x(.14) - 1.06) * .5 + form.bulge * .035;
    // Model faces +z, so its right hand is at -x.
    const hold = P.hold = grp(P.eL, 0, -.19, .02); hold.rotation.x = Math.PI * .8; const pad = P.paddle = G.buildPaddle(L.paddle, L.padArt, L.rank); hold.add(pad);
    // head
    const head = P.head = grp(tor0, 0, .5, 0); const neck = grp(tor0, 0, .43, 0); add(neck, mesh(cyl(.06, .07, .1, 10), skin)); neck.scale.set(form.neck * (boy ? 1.12 : 1), 1, form.neck);
    const H = grp(head, 0, .23, 0); add(H, mesh(boy ? GG('boyhead', () => { const g = sph(.265, 32).clone(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / .265, k = 1 + .075 * bell(y, -.62, .3); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * (1 + .04 * bell(y, -.62, .3))); p.setY(i, p.getY(i) * (y < 0 ? .985 : 1)); } g.computeVertexNormals(); return g; }) : sph(.265, 24), skin)).scale.set(1, .96, .95); // boys get a squarer jaw
    for (const s of [-1, 1]) {
      const eye = add(H, mesh(sph(.036, 12), dark, .095 * s, .015, .233, false)); eye.scale.set(boy ? .8 : .85, boy ? 1.15 : 1.35, .5);
      add(H, mesh(sph(.012, 8), M('#ffffff', { basic: 1 }), .095 * s + .012, .035, .253, false), mesh(sph(.055, 10), skin, .262 * s, -.01, 0));
      if (girl && L.face !== 'lashes') for (const k of [0, 1]) add(H, mesh(box(.032, .01, .012), dark, (.124 + k * .008) * s, .056 - k * .02, .236, false)).rotation.z = (.65 - k * .3) * s;
      const br = add(H, mesh(box(boy ? .088 : .075, boy ? .027 : .016, .02), M(L.hair === 'bald' ? '#4a2c1a' : shade(L.hairCol, .7)), .095 * s, .1, .232, false)); br.rotation.z = (L.face === 'fierce' ? .38 : -.1) * s;
      if (!boy) add(H, mesh(sph(.04, 10), M('#ff7f73', { p: { transparent: true, opacity: .35 } }), .155 * s, -.065, .195, false)).scale.z = .3;
      if (L.face === 'freckles') for (let i = 0; i < 3; i++) add(H, mesh(sph(.007, 6), M(shade(L.skin, .6)), (.12 + i * .022) * s, -.04 - (i % 2) * .02, .222 - i * .006, false));
      if (L.face === 'lashes') { const la = add(H, mesh(box(.04, .012, .012), dark, .132 * s, .06, .235, false)); la.rotation.z = .5 * s; }
    }
    const mouth = P.mouth = add(H, mesh(tor(.05, .011, Math.PI, 12), M(boy ? shade(L.skin, .42) : '#8c2f2f'), 0, boy ? -.085 : -.075, boy ? .24 : .238, false)); mouth.rotation.set(-.2, 0, L.face === 'fierce' ? Math.PI + .25 : Math.PI);
    add(H, mesh(sph(.022, 8), M(shade(L.skin, .92)), 0, -.025, .262, false));
    // hair
    const hm = M(L.hairCol), cover = L.hat === 'helmet';
    if (L.hair !== 'bald' && !cover && (boy || BOYHAIR[L.hair] && !['spiky', 'afro'].includes(L.hair))) boyHair(H, L, L.hair === 'afro' && L.hat !== 'none' || !['none', 'headband', 'visor', 'horns', 'antenna', 'crown', 'laurel', 'unicorn', 'tiara', 'halo', 'flowers', 'party'].includes(L.hat));
    else if (L.hair !== 'bald' && !cover) {
      const capHair = add(H, mesh(GG('hair', () => new T.SphereGeometry(.285, 24, 14, 0, Math.PI * 2, 0, Math.PI * .56)), hm, 0, .012, -.022)); capHair.rotation.x = -.32;
      if (L.hair === 'bob') { for (const s of [-1, 1]) add(H, mesh(cap(.075, .15), hm, .235 * s, -.06, -.03)); add(H, mesh(sph(.24, 16), hm, 0, -.08, -.1)).scale.set(1.08, .9, .75); }
      if (L.hair === 'pony') { P.tail = grp(H, 0, .12, -.27); add(P.tail, mesh(sph(.05, 10), M(L.topCol)), mesh(sph(.105, 12), hm, 0, -.05, -.09), mesh(cap(.075, .2), hm, 0, -.2, -.12)); }
      if (L.hair === 'buns') for (const s of [-1, 1]) add(H, mesh(sph(.105, 12), hm, .19 * s, .24, -.05));
      if (L.hair === 'afro') { add(H, mesh(sph(.37, 16), hm, 0, .13, -.1)).scale.set(1, .92, .85); }
      if (L.hair === 'long') { P.tail = grp(H, 0, .05, -.18); add(P.tail, mesh(cap(.17, .34), hm, 0, -.2, -.02)).scale.set(1.25, 1, .55); for (const s of [-1, 1]) add(H, mesh(cap(.05, .22), hm, .245 * s, -.1, .02)); }
      if (L.hair === 'spiky') for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, c = add(H, mesh(cone(.085, .22, 7), hm, Math.cos(a) * .15, .27, Math.sin(a) * .15 - .04)); c.rotation.set(Math.sin(a) * .7, 0, -Math.cos(a) * .7); }
      if (L.hair === 'braids') for (const s of [-1, 1]) for (let i = 0; i < 4; i++) add(H, mesh(sph(.062 - i * .006, 10), i === 3 ? M(L.topCol) : hm, (.25 + i * .012) * s, -.06 - i * .09, -.02));
    }
    // hats
    const hc = M(L.hatCol), gold = M('#ffc531', { glow: .3 }), hat = grp(H, 0, .1, -.02); hat.rotation.x = -.12;
    const brim = (r, m, y = 0) => mesh(cyl(r, r, .022, 26), m, 0, y, 0), dome = (m, r = .295) => mesh(GG('dome' + r, () => new T.SphereGeometry(r, 22, 10, 0, 7, 0, Math.PI * .5)), m);
    const bill = m => { const b = mesh(GG('bill', () => new T.CylinderGeometry(.24, .24, .02, 20, 1, false, -Math.PI / 2, Math.PI)), m, 0, .02, .2); b.scale.z = .9; return b; };
    ({
      headband: () => add(hat, mesh(cyl(.283, .29, .06, 24, true), M(L.hatCol, { p: { side: T.DoubleSide } }), 0, .02, 0)),
      bgband: () => { if (!G.BRAND.on) return; add(hat, mesh(cyl(.284, .291, .075, 28, true), M('#17171c', { p: { side: T.DoubleSide } }), 0, .02, 0), mesh(cyl(.2845, .285, .01, 28, true), M('#ffc531'), 0, .056, 0), mesh(cyl(.2905, .2925, .01, 28, true), M('#ffc531'), 0, -.016, 0)); add(hat, mesh(GG('bandlogo', () => new T.CylinderGeometry(.287, .294, .07, 10, 1, true, -.24, .48)), G.BRAND.mat('logo'), 0, .02, 0, false)); },
      bgcap: () => { if (!G.BRAND.on) return; add(hat, dome(M('#17171c')), bill(M('#ffc531')), mesh(sph(.025, 8), M('#ffc531'), 0, .3, 0)); add(hat, mesh(GG('capfront', () => new T.CylinderGeometry(.262, .3, .16, 20, 1, true, -.75, 1.5)), M('#17171c'), 0, .1, .003, false), mesh(GG('caplogo', () => new T.CylinderGeometry(.262, .3, .15, 14, 1, true, -.54, 1.08)), G.BRAND.mat('logo'), 0, .105, .01, false)); },
      visor: () => add(hat, mesh(cyl(.29, .294, .06, 24, true), M(L.hatCol, { p: { side: T.DoubleSide } }), 0, .02, 0), bill(hc)),
      cap: () => add(hat, dome(hc), bill(M(shade(L.hatCol, .8))), mesh(sph(.025, 8), hc, 0, .3, 0)),
      vetcap: () => { const n = M('#141a2c'), t = tex('vetcap', 256, 96, x => { x.clearRect(0, 0, 256, 96); x.fillStyle = '#ffc531'; x.font = '800 44px Figtree, Arial, sans-serif'; x.textAlign = 'center'; x.fillText('VETERAN', 128, 44); [['#d62839', 58], ['#ffffff', 68], ['#1457d9', 78]].forEach(([c, y]) => { x.fillStyle = c; x.fillRect(38, y, 180, 8); }); }); add(hat, dome(n), bill(M('#0c1120')), mesh(sph(.025, 8), M('#ffc531'), 0, .3, 0)); const f = add(hat, mesh(GG('capfront', () => new T.CylinderGeometry(.262, .3, .16, 20, 1, true, -.75, 1.5)), new T.MeshBasicMaterial({ map: t, transparent: true }), 0, .1, .008, false)); f.renderOrder = 1; },
      bucket: () => { add(hat, mesh(cyl(.25, .292, .2, 26), hc, 0, .1, 0)); const b = add(hat, mesh(cyl(.295, .39, .09, 28, true), M(shade(L.hatCol, .85), { p: { side: T.DoubleSide } }), 0, -.01, 0)); b.scale.z = 1; add(hat, mesh(cyl(.288, .294, .03, 26, true), M(shade(L.hatCol, .7)), 0, .045, 0)); },
      captain: () => { add(hat, mesh(cyl(.35, .29, .1, 28), M('#ffffff'), 0, .13, -.01), mesh(cyl(.29, .29, .08, 28, true), M('#10264a'), 0, .045, 0), bill(M('#10264a')), mesh(sph(.036, 10), M('#ffc531', { glow: .2 }), 0, .1, .3)); add(hat, mesh(cyl(.293, .293, .014, 28, true), M('#ffc531'), 0, .015, 0)); },
      beret: () => { add(hat, mesh(cyl(.288, .292, .05, 24, true), M('#1d1d22', { p: { side: T.DoubleSide } }), 0, .02, 0)); const d = add(hat, mesh(sph(.32, 22), hc, -.05, .09, -.01)); d.scale.set(1.08, .42, 1.05); d.rotation.z = .16; add(hat, mesh(GG('beretstar', () => new T.CylinderGeometry(.045, .045, .02, 5)), gold, .1, .1, .29)).rotation.x = Math.PI / 2; },
      party: () => add(hat, mesh(cone(.16, .4, 18), hc, 0, .4, 0), mesh(sph(.05, 10), gold, 0, .6, 0)),
      sunhat: () => add(hat, dome(M('#f0d28c'), .29), brim(.5, M('#f0d28c')), mesh(cyl(.297, .297, .06, 24), M('#ff5a4f'), 0, .05, 0)),
      flowers: () => { add(hat, mesh(tor(.285, .02), M('#3fae58'), 0, .03, 0)).rotation.x = Math.PI / 2; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, x = Math.cos(a) * .3, z = Math.sin(a) * .3; add(hat, mesh(sph(.055, 8), M(['#ff9ec4', '#ffffff', '#ffc531', '#b57be0'][i % 4]), x, .04, z), mesh(sph(.024, 6), M(i % 4 === 2 ? '#8a5528' : '#ffc531'), x * 1.17, .05, z * 1.17)); } },
      acorn: () => { const d = add(hat, dome(M('#8a5528', { flat: 1 }), .31), mesh(tor(.3, .035), M('#a86b3f'), 0, .01, 0), mesh(cyl(.02, .035, .14, 7), M('#4a2c1a'), .02, .37, 0)); hat.children[1].rotation.x = Math.PI / 2; },
      headdress: () => { add(hat, mesh(cyl(.292, .296, .08, 24, true), M('#ffc531', { glow: .3, p: { side: T.DoubleSide } }), 0, .03, 0), mesh(sph(.05, 10), M('#17a398', { glow: .4 }), 0, .06, .29)); for (let i = 0; i < 7; i++) { const a = (i / 6 - .5) * 2.2, f = add(hat, mesh(sph(.075, 8), M(['#17a398', '#ef4b3f', '#ffc531'][i % 3]), Math.sin(a) * .3, .12 + Math.cos(a) * .24, -.12)); f.scale.set(.7, 2.3, .25); f.rotation.z = -a; } },
      explorer: () => add(hat, dome(M('#b08a52'), .29), brim(.42, M('#a07a45')), mesh(cyl(.297, .297, .05, 24), M('#4a2c1a'), 0, .04, 0)),
      beanie: () => add(hat, dome(hc), mesh(cyl(.3, .3, .09, 22), white, 0, .02, 0), mesh(sph(.09, 12), white, 0, .33, 0)),
      fedora: () => add(hat, mesh(cyl(.22, .28, .24, 20), M('#8a5528'), 0, .13, 0), brim(.43, M('#8a5528')), mesh(cyl(.287, .29, .05, 20), dark, 0, .04, 0)),
      horns: () => { for (const s of [-1, 1]) { const h = add(hat, mesh(cone(.07, .3, 10), M('#ff6a2a', { glow: .5 }), .2 * s, .25, .02)); h.rotation.z = -.5 * s; } },
      antenna: () => { add(hat, mesh(cyl(.288, .292, .05, 24, true), M('#1d2440', { p: { side: T.DoubleSide } }), 0, .02, 0)); for (const s of [-1, 1]) add(hat, mesh(cyl(.01, .01, .24, 6), white, .13 * s, .32, 0), mesh(sph(.045, 10), M('#3ff0e0', { glow: 1 }), .13 * s, .46, 0)); },
      helmet: () => { add(hat, mesh(sph(.38, 24), M('#cfefff', { p: { transparent: true, opacity: .28, depthWrite: false } }), 0, -.08, .02, false), mesh(tor(.27, .045), white, 0, -.36, 0)).renderOrder = 3; hat.children[1].rotation.x = Math.PI / 2; },
      crown: () => { add(hat, mesh(cyl(.25, .23, .12, 20, true), M('#ffc531', { glow: .3, p: { side: T.DoubleSide } }), 0, .2, 0)); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; add(hat, mesh(cone(.05, .13, 6), gold, Math.cos(a) * .235, .31, Math.sin(a) * .235), mesh(sph(.024, 8), M('#ff5a4f', { glow: .4 }), Math.cos(a) * .245, .2, Math.sin(a) * .245)); } },
      laurel: () => { for (let i = 0; i < 14; i++) { const a = i / 14 * 5.2 - 1.03, l = add(hat, mesh(sph(.05, 8), gold, Math.cos(a) * .29, .03, -Math.sin(a) * .29)); l.scale.set(.5, 1.2, .8); l.rotation.y = a; } },
      unicorn: () => { const h = add(hat, mesh(cone(.055, .34, 10), M('#fff2b8', { glow: .25 }), 0, .26, .2)); h.rotation.x = .5; for (const s of [-1, 1]) add(hat, mesh(cone(.06, .13, 8), white, .16 * s, .24, .02)); },
      tiara: () => { for (let i = 0; i < 7; i++) { const a = (i / 6 - .5) * 1.8, c = add(hat, mesh(cone(.032, .12 + (3 - Math.abs(i - 3)) * .045, 7), M('#ff7f73', { glow: .15 }), Math.sin(a) * .28, .12, Math.cos(a) * .28)); } },
      halo: () => { const h = P.halo = add(hat, mesh(tor(.2, .026), M('#ffe27a', { glow: 1 }), 0, .4, 0)); h.rotation.x = Math.PI / 2; },
    })[L.hat]?.();
    // glasses
    const lens = (m, g) => { for (const s of [-1, 1]) add(H, mesh(g, m, .1 * s, .015, .262, false)); add(H, mesh(box(.05, .014, .014), dark, 0, .02, .275, false)); for (const s of [-1, 1]) add(H, mesh(box(.012, .014, .24), dark, .215 * s, .02, .15, false)); };
    if (L.glasses === 'round') lens(dark, tor(.066, .01)); if (L.glasses === 'shades') lens(dark, box(.14, .085, .02));
    if (L.glasses === 'star') { lens(M('#ff5f9e', { glow: .3 }), GG('star', () => { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + 1.571, r = i % 2 ? .045 : .095; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new T.ExtrudeGeometry(s, { depth: .015, bevelEnabled: false }); })); }
    if (L.glasses === 'goggles') { add(H, mesh(cap(.07, .2), M('#3ff0e0', { p: { transparent: true, opacity: .55 } }), 0, .02, .235, false)).rotation.z = Math.PI / 2; add(H, mesh(cyl(.275, .275, .04, 24, true), dark, 0, .02, 0)); }
    // back and neck
    const xm = M(L.extraCol, { p: { side: T.DoubleSide } });
    if (L.extra === 'scarf') { add(tor0, mesh(tor(.1, .045), xm, 0, .43, 0)).rotation.x = Math.PI / 2; add(tor0, mesh(box(.08, .24, .03), xm, .08, .3, .16)); }
    if (L.extra === 'backpack') add(tor0, mesh(box(.26, .32, .15), xm, 0, .24, -.22), mesh(box(.18, .12, .05), M(shade(L.extraCol, .7)), 0, .17, -.31));
    if (L.extra === 'cape') { P.cape = grp(tor0, 0, .42, -.13); const c = add(P.cape, mesh(GG('cape', () => { const p = new T.PlaneGeometry(.5, .72, 4, 4), a = p.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i); a.setX(i, a.getX(i) * (.62 + (.36 - y) * .75)); a.setZ(i, -Math.abs(a.getX(i)) * -.25); } p.translate(0, -.36, -.05); p.computeVertexNormals(); return p; }), xm)); }
    if (L.extra === 'wings') { P.wings = []; for (const s of [-1, 1]) { const w = grp(tor0, .05 * s, .3, -.16); for (const [x, y, r] of [[.26, .16, .22], [.2, -.12, .15]]) { const q = add(w, mesh(sph(r, 14), M(L.extraCol, { glow: .2, p: { transparent: true, opacity: .8 } }), x * s, y, 0)); q.scale.z = .08; } P.wings.push(w); } }
    if (L.extra === 'jetpack') for (const s of [-1, 1]) add(tor0, mesh(cap(.075, .22), M('#d5dbe8'), .09 * s, .24, -.22), mesh(cone(.06, .1, 10), M('#ff8a3c', { glow: .8 }), .09 * s, .02, -.22));
    if (L.extra === 'medal' || L.medal) G.hangMedal(tor0, L.medal || '#ffc531');
    if (P.cape) { P.cape.position.z *= form.back(.42); P.cape.scale.x = form.x(.4); }
    tor0.userData.front = form.front(.22); bodyFit(hips, [P.lL, P.lR, P.aL, P.aR, P.head, neck, P.cape, ...(P.wings || [])], form, tor0); if (G.inChair(L)) G.buildChair(P, L, form);

    const st = { run: Math.random() * 6, sw: 0, swT: 0, kind: 'drive', cheer: 0, stun: 0, fall: 0, lean: 0, jump: 0 };
    return {
      root, parts: P, look: L, st,
      swing(kind = 'drive', bh = false) { st.bh = !!bh; st.sw = st.swT = kind === 'serve' ? .5 : kind === 'trick' ? .42 : .32; st.kind = kind; },
      dispose() { root.parent?.remove(root); },
      // s: { speed 0..1+, back (moving backward), idle, crouch, air, slide, ready }
      update(dt, s = {}) {
        const sp = s.speed || 0, t = st.run += dt * (sp > .05 ? 9 + sp * 5 : 2.2), k = Math.min(1, sp), sn = Math.sin(t), P_ = P;
        const ease = 1 - Math.exp(-dt * 16), set = (o, x, y = 0, z = 0) => { o.rotation.x += (x - o.rotation.x) * ease; o.rotation.y += (y - o.rotation.y) * ease; o.rotation.z += (z - o.rotation.z) * ease; };
        if (st.dance) { G.danceStep(P_, st, dt, form); if (P_.tail) P_.tail.rotation.x = -.15 + Math.sin(st.beat * 3.14) * .16; if (P_.cape) P_.cape.rotation.x = .2 + Math.sin(st.beat * 3.14) * .14; if (P_.wings) P_.wings.forEach((w, i) => w.rotation.y = (i ? -1 : 1) * (.35 + Math.sin(st.beat * 3.14) * .35)); return; } if (st.danced) G.danceStop(P_, st);
        const ready = s.ready ? 1 : 0, bend = ready * .32 * (1 - k * .5); st.stun = Math.max(0, st.stun - dt); st.cheer = Math.max(0, st.cheer - dt);
        if (P_.chair) G.chairBody(P_, st, dt, s, set);
        else if (s.dive) { set(P_.lL, .25, 0, -.12); set(P_.lR, -.1, 0, .12); set(P_.kL, .5); set(P_.kR, .15); set(P_.torso, -.25); P_.hips.position.y += (.62 - P_.hips.position.y) * ease; }
        else if (s.trick) { set(P_.lL, -.35, 0, -.42); set(P_.lR, -.35, 0, .42); set(P_.kL, .6); set(P_.kR, .6); set(P_.torso, .95); P_.hips.position.y += (.52 - P_.hips.position.y) * ease; }
        else if (s.air && s.leap) { set(P_.lL, .55, 0, -.1); set(P_.lR, -.35, 0, .1); set(P_.kL, 1.5); set(P_.kR, .9); set(P_.torso, -.12); P_.hips.position.y += (.62 - P_.hips.position.y) * ease; }
        else if (s.slide) { set(P_.lL, -1.5); set(P_.lR, -1.35); set(P_.kL, .1); set(P_.kR, .3); P_.hips.position.y += (.2 - P_.hips.position.y) * ease; set(P_.torso, -.7); }
        else if (s.air) { set(P_.lL, -1.1); set(P_.lR, .5); set(P_.kL, 1.2); set(P_.kR, 1); set(P_.torso, .15); P_.hips.position.y += (.62 - P_.hips.position.y) * ease; }
        else { set(P_.lL, sn * .95 * k - bend, 0, -ready * .12); set(P_.lR, -sn * .95 * k - bend, 0, ready * .12); set(P_.kL, Math.max(0, -Math.cos(t)) * 1.1 * k + bend * 2); set(P_.kR, Math.max(0, Math.cos(t)) * 1.1 * k + bend * 2); const y = .62 - bend * .16 + (k ? Math.abs(sn) * .05 * k : Math.sin(t) * .008); P_.hips.position.y += (y - P_.hips.position.y) * Math.min(1, ease * 2); set(P_.torso, k * .16 + bend * .5, sn * .1 * k); }
        if (st.cheer > 0) { const b = Math.abs(Math.sin(t * 2.2)); set(P_.aL, 0, 0, -2.7 - b * .2); set(P_.aR, 0, 0, 2.7 + b * .2); set(P_.eL, 0); set(P_.eR, 0); if (!P_.chair) P_.rig.position.y = b * .18; }
        else {
          if (!P_.chair) P_.rig.position.y *= .8;
          if (st.sw > 0) { // paddle arm: wind up then whip through
            st.sw -= dt; const q = 1 - Math.max(0, st.sw) / st.swT, a = P_.aL, e = P_.eL, c = q < .3 ? q / .3 : 1, f = q < .3 ? 0 : Math.min(1, (q - .3) / .4), u = 1 - Math.pow(1 - f, 2);
            if (st.kind === 'smash' || st.kind === 'slam') { a.rotation.set(-2.9 + u * 2.6, 0, -.3); e.rotation.set(-.9 * c + u * .8, 0, 0); P_.torso.rotation.x = -.15 + u * .5; }
            else if (st.kind === 'lob' && !st.bh || st.kind === 'serve') { a.rotation.set(.9 * c - u * 3, 0, -.25); e.rotation.set(-.2, 0, 0); P_.torso.rotation.y = -.3 + u * .5; }
            else if (st.kind === 'trick') { a.rotation.set(-1.1 + u * 1.35, 0, .35); e.rotation.set(-.1, 0, 0); }
            else if (st.kind === 'dive') { a.rotation.set(-2.7, 0, -.7 + u * 1.2); e.rotation.set(-.1, 0, 0); }
            else if (st.bh) { // backhand: the paddle starts across the body and opens out, with the other hand helping
              const soft = st.kind === 'dink' ? .45 : 1, up = st.kind === 'lob' ? .9 * u : 0, c = Math.max(.6, q / .3 > 1 ? 1 : q / .3); P_.torso.rotation.y = (.85 * c - u * 1.1) * soft; a.rotation.set(-1.05 - up, 0, .95 * c - u * 1.75 * soft); e.rotation.set(-.55 * c + u * .4, 0, 0); P_.aR.rotation.set(-1.05 + u * .5, 0, -.35 * c + u * .9); P_.eR.rotation.set(-.7, 0, 0);
            }
            else if (st.kind === 'dink') { a.rotation.set(.1 * c - u * .9, 0, -.2); e.rotation.set(-.3, 0, 0); }
            else { a.rotation.set(-.7, -.9 * c + u * 1.9, -1.1 * c + u * .5); e.rotation.set(-.35, 0, 0); P_.torso.rotation.y = -.7 * c + u * 1.3; }
            if (P_.chair) G.chairHand(P_, st, 1, dt);
          } else if (s.dive) { set(P_.aL, -2.8, 0, -.15); set(P_.eL, -.1); set(P_.aR, -2.3, 0, .5); set(P_.eR, -.2); }
          else if (s.trick) { set(P_.aL, -1.1, 0, .2); set(P_.eL, -.1); set(P_.aR, -.4, 0, .9); set(P_.eR, -.5); }
          else if (s.air && s.leap) { set(P_.aL, -2.9, 0, -.3); set(P_.eL, -.9); set(P_.aR, -1.9, 0, .5); set(P_.eR, -.2); }
          else if (s.show) { set(P_.aL, -.6, 0, -1.05); set(P_.eL, -1.35); set(P_.aR, 0, 0, .2); set(P_.eR, -.3); }
          else if (s.wave) { set(P_.aR, 0, 0, 2.5 + Math.sin(t * 3) * .3); set(P_.eR, 0, 0, .3); set(P_.aL, -.5, 0, -.25); set(P_.eL, -.7); }
          else if (P_.chair && s.slide) { G.chairHand(P_, st, -1, dt); G.chairHand(P_, st, 1, dt); }
          else if (P_.chair && !s.show && !s.wave && !s.trick && !s.air) { // the free hand works its wheel; the paddle hand joins in on the move and is up and ready near the net play
            G.chairHand(P_, st, 1, dt); if (s.bh && st.pace < .75) { set(P_.aL, -1, 0, .7); set(P_.eL, -.7); } else if (s.ready) { set(P_.aL, -.8, 0, -.24 - P_.spread); set(P_.eL, -1); } else G.chairHand(P_, st, -1, dt);
          }
          else if (s.bh) { set(P_.aL, -1, 0, .7); set(P_.eL, -.7); set(P_.aR, -1, 0, -.15); set(P_.eR, -.9); P_.torso.rotation.y += (.4 - P_.torso.rotation.y) * ease; }
          else { set(P_.aL, ready ? -.75 : -sn * .7 * k - .15, 0, -.22 - k * .1 - P_.spread); set(P_.eL, ready ? -1 : -.5 - k * .6); set(P_.aR, ready ? -.6 : sn * .7 * k, 0, .22 + k * .1 + P_.spread); set(P_.eR, ready ? -1 : -.25 - k * .9); }
        }
        if (P_.chair) G.chairTilt(P_, st, dt, s);
        else if (st.fall > 0) { // feet go up, lands on the back, then gets up again
          st.fall = Math.max(0, st.fall - dt); const f = Math.min(1, (1.2 - st.fall) / .2, st.fall / .35), q = Math.sin(t * 5) * .25; P_.rig.rotation.x = -1.42 * f; P_.rig.position.y = .14 * f; P_.lL.rotation.x = -1.1 * f + q * f; P_.lR.rotation.x = -.8 * f - q * f; P_.aL.rotation.set(0, 0, -1.5 * f); P_.aR.rotation.set(0, 0, 1.5 * f);
        } else { const g = st.dv = (st.dv || 0) + ((s.dive ? 1 : 0) - (st.dv || 0)) * Math.min(1, dt * (s.dive ? 16 : 9)); P_.rig.rotation.x = 1.38 * g; if (g > .01) { P_.rig.position.y = .2 * g; P_.rig.position.z = -.45 * g; } else P_.rig.position.z = 0; }
        if (!P_.chair && st.trip > 0) { // a toe catches: pitched forward, arms wheeling, then back upright
          st.trip = Math.max(0, st.trip - dt); const f = Math.min(1, (.75 - st.trip) / .14, st.trip / .3), q = t * 17; P_.rig.rotation.x = .85 * f; P_.rig.position.y = .1 * f; P_.lL.rotation.x = -1.15 * f; P_.lR.rotation.x = .75 * f; P_.aL.rotation.set(-1.7 * f + Math.sin(q) * .7 * f, 0, -.7 * f); P_.aR.rotation.set(-1.7 * f - Math.sin(q) * .7 * f, 0, .7 * f);
        }
        if (st.stun > 0) { P_.head.rotation.z = Math.sin(t * 6) * .3; } else { P_.head.rotation.z *= .8; P_.head.rotation.x = s.dive ? -.7 : -P_.torso.rotation.x * .7; P_.head.rotation.y += ((s.look || 0) - P_.head.rotation.y) * ease; }
        if (P_.tail) P_.tail.rotation.x = -.15 - k * .55 + Math.sin(t * 2) * .1 * k; if (P_.cape) P_.cape.rotation.x = .1 + k * .75 + Math.sin(t * 1.5) * .06;
        if (P_.wings) P_.wings.forEach((w, i) => w.rotation.y = (i ? -1 : 1) * (.35 + Math.sin(t * 1.4) * .35));
      },
    };
  };
  G.hangMedal = (torso, c) => { const r = mesh(tor(.12, .014), M('#1457d9'), 0, .36, .05); r.scale.set(1, 1.35, 1); r.rotation.x = -.35; const d = mesh(cyl(.065, .065, .022, 20), M(c, { glow: .35 }), 0, .19, .185 * (torso.userData.front || 1)); d.rotation.x = Math.PI / 2; torso.add(r, d); };

  // ================= textures =================
  const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); return t; };
  const cache = {}; const tex = (k, w, h, d) => cache[k] || (cache[k] = canvasTex(w, h, d));
  G.blobTex = () => tex('blob', 64, 64, (x) => { const g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.5, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  G.ballTex = () => tex('ball', 128, 64, (x) => { x.fillStyle = '#e9ff3a'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#7d9400'; for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(i * 14.2 + (r % 2) * 7 + 4, 10 + r * 15, 3.4, 0, 7); x.fill(); } });
  const netTex = () => tex('net', 128, 64, (x) => { x.clearRect(0, 0, 128, 64); x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 2; for (let i = 0; i <= 128; i += 8) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 64); x.stroke(); } for (let i = 0; i <= 64; i += 8) { x.beginPath(); x.moveTo(0, i); x.lineTo(128, i); x.stroke(); } });
  const windowTex = seed => tex('win' + seed, 64, 128, (x) => { const r = G.rng(seed * 77 + 5); x.fillStyle = '#161a44'; x.fillRect(0, 0, 64, 128); const cs = ['#3ff0e0', '#ff5fc0', '#ffd98a', '#9fb4ff']; for (let j = 0; j < 16; j++) for (let i = 0; i < 6; i++) if (r() < .55) { x.fillStyle = cs[Math.floor(r() * 4)]; x.globalAlpha = .35 + r() * .65; x.fillRect(4 + i * 10, 4 + j * 8, 6, 4); } });

  // ================= court =================
  const HW = 3.05, HL = 6.7, K = 2.13;
  G.buildCourt = o => { // o: {court, kitchen, line, apron, net, night}
    const g = new T.Group(), flat = (w, l, c, x, y, z) => { const m = mesh(new T.PlaneGeometry(w, l), new T.MeshLambertMaterial({ color: c }), x, y, z, false); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; g.add(m); return m; };
    const base = mesh(new T.BoxGeometry(HW * 2 + 5, .3, HL * 2 + 6.4), new T.MeshLambertMaterial({ color: o.apron }), 0, -.16, 0, false); base.receiveShadow = true; g.add(base);
    flat(HW * 2, HL * 2, o.court, 0, .004, 0); flat(HW * 2, K * 2, o.kitchen, 0, .008, 0);
    const line = (w, l, x, z) => { const m = flat(w, l, o.line, x, .013, z); m.material = new T.MeshBasicMaterial({ color: o.line }); };
    for (const s of [-1, 1]) { line(.06, HL * 2 + .06, s * HW, 0); line(HW * 2 + .06, .06, 0, s * HL); line(HW * 2, .06, 0, s * K); line(.06, HL - K, 0, s * (HL + K) / 2); }
    const nt = netTex(); nt.wrapS = nt.wrapT = T.RepeatWrapping; const tx = nt.clone(); tx.needsUpdate = true; tx.repeat.set(5, 1);
    const net = mesh(new T.PlaneGeometry(HW * 2 + .5, .8), new T.MeshBasicMaterial({ map: tx, color: o.net, transparent: true, side: T.DoubleSide, depthWrite: false }), 0, .46, 0, false), tape = mesh(box(HW * 2 + .5, .06, .03), M('#ffffff'), 0, .88, 0); g.add(net, tape);
    for (const s of [-1, 1]) g.add(mesh(cyl(.045, .045, .98, 10), M(o.post || '#1d2440'), s * (HW + .28), .49, 0), mesh(sph(.07, 10), M('#ffc531', { glow: o.night ? .6 : 0 }), s * (HW + .28), 1, 0));
    // The logo on the apron: behind the far baseline and beside the near half, away from the lines and the ball's path. A match turns the group to face its player.
    const marks = g.userData.marks = grp(g); G.BRAND.onFloor(marks, 0, -HL - 1.6, 5); for (const s of [-1, 1]) G.BRAND.onFloor(marks, s * (HW + 1.35), 3.4, 2);
    g.userData.net = net; return g;
  };

  // ================= crowd: one instanced body, one instanced head =================
  G.buildCrowd = (n, place, seed = 1) => {
    const g = new T.Group(), r = G.rng(seed), b = new T.InstancedMesh(new T.CapsuleGeometry(.2, .3, 3, 8), new T.MeshLambertMaterial(), n), h = new T.InstancedMesh(new T.SphereGeometry(.2, 10, 8), new T.MeshLambertMaterial(), n), m = new T.Matrix4(), c = new T.Color(), pts = [];
    for (let i = 0; i < n; i++) { const p = place(i, r); pts.push([p[0], p[1], p[2], r() * 6.28, .6 + r()]); b.setColorAt(i, c.set(G.pick(G.COLS, r))); h.setColorAt(i, c.set(G.pick(G.SKINS, r))); }
    let hype = 0; g.add(b, h);
    g.userData = { cheer: v => hype = Math.max(hype, v), tick(t, dt) { hype = Math.max(0, hype - dt * .5); for (let i = 0; i < n; i++) { const p = pts[i], y = p[1] + Math.abs(Math.sin(t * (2 + hype * 5) * p[4] + p[3])) * (.03 + hype * .35); m.makeTranslation(p[0], y + .35, p[2]); b.setMatrixAt(i, m); m.makeTranslation(p[0], y + .82, p[2]); h.setMatrixAt(i, m); } b.instanceMatrix.needsUpdate = h.instanceMatrix.needsUpdate = true; } };
    b.frustumCulled = h.frustumCulled = false; return g;
  };

  // ================= scenery =================
  // Scatter one design many times as instanced meshes.
  // parts: [geometry, material, x,y,z, sx,sy,sz, rx,ry,rz]
  function scatter(root, parts, spots) {
    const m = new T.Matrix4(), q = new T.Quaternion(), L = new T.Matrix4(), e = new T.Euler();
    for (const [g, mt, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0] of parts) {
      const im = new T.InstancedMesh(g, mt, spots.length); L.compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(sx, sy, sz));
      spots.forEach((s, i) => { q.setFromEuler(e.set(0, s.r, 0)); m.compose(V(s.x, s.y || 0, s.z), q, V(s.s, s.s, s.s)).multiply(L); im.setMatrixAt(i, m); });
      im.castShadow = false; im.frustumCulled = false; root.add(im);
    }
  }
  const fl = (c, o) => M(c, { flat: 1, ...o });
  const PROPS = {
    palm: () => { const p = []; for (let i = 0; i < 5; i++) p.push([cyl(.14 - i * .012, .17 - i * .012, .85, 8), fl(i % 2 ? '#a8763f' : '#96663a'), Math.sin(i * .35) * .5, .4 + i * .8, 0, 1, 1, 1, 0, 0, -.12 * i]); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; p.push([sph(1, 8), fl(i % 2 ? '#3fae58' : '#2f9150'), .5 + Math.cos(a) * .95, 4 - .15, Math.sin(a) * .95, 1.05, .07, .3, 0, -a, 0]); } for (let i = 0; i < 3; i++) p.push([sph(.15, 8), fl('#6b4326'), .5 + Math.cos(i * 2.1) * .2, 3.75, Math.sin(i * 2.1) * .2]); return p; },
    umbrella: () => [[cyl(.04, .04, 2, 6), M('#ffffff'), 0, 1, 0], [cone(1.2, .5, 8), fl('#ff5a4f'), 0, 2.1, 0], [box(.7, .12, 1.7), M('#2aa7e0'), .9, .22, .2], [box(.7, .1, .7), M('#2aa7e0'), .9, .42, -.55, 1, 1, 1, .7]],
    castle: () => [[box(1.2, .6, 1.2), fl('#e9c07a'), 0, .3, 0], ...[[-.6, -.6], [.6, -.6], [-.6, .6], [.6, .6]].flatMap(([x, z]) => [[cyl(.24, .28, 1, 10), fl('#dcb06a'), x, .5, z], [cone(.3, .4, 10), fl('#ff8a3c'), x, 1.2, z]])],
    tree: () => [[cyl(.3, .5, 5, 8), fl('#6b4a2c'), 0, 2.5, 0], [sph(2, 9), fl('#2f7d3f'), 0, 5.6, 0, 1.1, .8, 1.1], [sph(1.5, 9), fl('#3c9650'), 1.3, 4.9, .4, 1, .75, 1], [sph(1.5, 9), fl('#27693a'), -1.3, 5, -.3, 1, .75, 1], [cyl(.04, .04, 2.4, 5), fl('#4f9a45'), 1.6, 3, .6], [cyl(.04, .04, 1.8, 5), fl('#4f9a45'), -1.5, 3.4, .7]],
    fern: () => Array.from({ length: 6 }, (_, i) => { const a = i / 6 * 6.283; return [sph(.6, 7), fl(i % 2 ? '#4fae4a' : '#2f8a45'), Math.cos(a) * .45, .35, Math.sin(a) * .45, 1, .12, .32, 0, -a, .5]; }),
    ruin: () => [[box(2.2, .5, 2.2), fl('#8d9a80'), 0, .25, 0], [box(1.6, .5, 1.6), fl('#98a58a'), 0, .75, 0], [box(1, 2.2, .9), fl('#8d9a80'), 0, 2, 0], [box(1.3, .35, 1.2), fl('#a9b59a'), 0, 3.2, 0], [sph(.14, 8), M('#ffc531', { glow: .5 }), -.22, 2.4, .46], [sph(.14, 8), M('#ffc531', { glow: .5 }), .22, 2.4, .46]],
    pine: () => [[cyl(.18, .25, 1, 7), fl('#5c4028'), 0, .5, 0], ...[[1.5, 1.6, 1.5], [1.15, 1.5, 2.5], [.8, 1.4, 3.5]].flatMap(([r, h, y]) => [[cone(r, h, 9), fl('#2f6b57'), 0, y, 0], [cone(r * .72, h * .55, 9), fl('#ffffff'), 0, y + h * .27, 0]])],
    snowman: () => [[sph(.6, 12), M('#ffffff'), 0, .5, 0], [sph(.42, 12), M('#ffffff'), 0, 1.3, 0], [sph(.3, 12), M('#ffffff'), 0, 1.9, 0], [cone(.06, .35, 7), M('#ff8a3c'), 0, 1.9, .4, 1, 1, 1, 1.57], [cyl(.25, .25, .3, 12), M('#1d2440'), 0, 2.3, 0], [cyl(.38, .38, .04, 12), M('#1d2440'), 0, 2.16, 0], [tor(.3, .07), M('#ff5a4f'), 0, 1.64, 0, 1, 1, 1, 1.57], [sph(.04, 6), M('#1d2440'), -.1, 1.98, .28], [sph(.04, 6), M('#1d2440'), .1, 1.98, .28]],
    cabin: () => [[box(3, 1.8, 2.6), fl('#8a5a34'), 0, .9, 0], [cyl(1.9, 1.9, 3.5, 3), fl('#f4f9ff'), 0, 2.2, 0, .62, 1, 1.1, 0, 0, 1.571], [box(.6, 1.1, .1), M('#4a2c1a'), 0, .55, 1.32], [box(.5, .5, .1), M('#ffd98a', { glow: .7 }), -.9, 1.05, 1.32], [box(.5, .5, .1), M('#ffd98a', { glow: .7 }), .9, 1.05, 1.32]],
    cactus: () => [[cap(.32, 2.2), fl('#4c9a55'), 0, 1.4, 0], [cap(.2, .5), fl('#4c9a55'), .7, 1.9, 0], [cap(.17, .35), fl('#4c9a55'), .45, 1.5, 0, 1, 1, 1, 0, 0, 1.57], [cap(.18, .4), fl('#439050'), -.62, 1.5, 0], [cap(.15, .3), fl('#439050'), -.4, 1.15, 0, 1, 1, 1, 0, 0, 1.57], [sph(.14, 8), M('#ff5f9e'), 0, 2.85, 0]],
    mesa: () => [[cyl(3, 4, 3, 9), fl('#b5642f'), 0, 1.5, 0], [cyl(2.6, 3, 1.4, 9), fl('#cf7c3e'), 0, 3.7, 0], [cyl(2.7, 2.6, .5, 9), fl('#e09a55'), 0, 4.6, 0]],
    rock: () => [[GG('ico', () => new T.IcosahedronGeometry(.8, 0)), fl('#4a383c'), 0, .4, 0, 1.2, .9, 1], [GG('ico', () => new T.IcosahedronGeometry(.8, 0)), fl('#5a4448'), .7, .2, .4, .5, .5, .6]],
    spike: () => [[cone(.6, 2.8, 6), fl('#2d2024'), 0, 1.4, 0], [cone(.36, 1.7, 6), fl('#3a2a2e'), .6, .8, .2], [sph(.4, 8), M('#ff6a2a', { glow: 1 }), .1, .05, .5, 1.5, .15, 1]],
    lamp: () => [[cyl(.06, .08, 3.6, 7), M('#0f1230'), 0, 1.8, 0], [box(.9, .1, .2), M('#3ff0e0', { glow: 1 }), .35, 3.6, 0], [cyl(.3, .36, .18, 8), M('#e0379a', { glow: .8 }), 0, .1, 0]],
    crater: () => [[tor(1.5, .35, 6.2832, 18), fl('#9c9eac'), 0, 0, 0, 1, 1, .5, 1.571], [cyl(1.35, 1.35, .05, 18), fl('#6d6f7d'), 0, .02, 0]],
    crystal: () => [[cone(.35, 2, 5), fl('#7fd6d0', { glow: .35 }), 0, 1, 0], [cone(.25, 1.3, 5), fl('#9a7bff', { glow: .35 }), .4, .6, .1, 1, 1, 1, 0, 0, -.35], [cone(.22, 1.1, 5), fl('#7fd6d0', { glow: .35 }), -.35, .5, .1, 1, 1, 1, 0, 0, .4]],
    flag: () => G.BRAND.on ? [[cyl(.05, .05, 5, 7), M('#ffffff'), 0, 2.5, 0], [box(1.9, .95, .04), M('#17171c'), 1, 4.4, 0], [GG('flagface', () => new T.PlaneGeometry(1.9, .95)), G.BRAND.mat('flag'), 1, 4.4, .025], [GG('flagface'), G.BRAND.mat('flag'), 1, 4.4, -.025, 1, 1, 1, 0, Math.PI]] : [[cyl(.05, .05, 5, 7), M('#ffffff'), 0, 2.5, 0], [box(1.5, .9, .04), M('#ffc531'), .8, 4.4, 0], [box(1.5, .3, .05), M('#ff5a4f'), .8, 4.4, 0]],
    lolly: () => [[cyl(.09, .09, 3, 8), M('#ffffff'), 0, 1.5, 0], [cyl(1, 1, .28, 24), M('#ff5f9e'), 0, 3.6, 0, 1, 1, 1, 1.571], [tor(.62, .12), M('#ffffff'), 0, 3.6, .12], [tor(.26, .1), M('#ffffff'), 0, 3.6, .12]],
    cane: () => [...Array.from({ length: 8 }, (_, i) => [cyl(.16, .16, .36, 10), M(i % 2 ? '#ff5a4f' : '#ffffff'), 0, .18 + i * .36, 0]), [tor(.45, .16, Math.PI, 14), M('#ff5a4f'), .45, 2.9, 0]],
    gumdrop: () => [[sph(.8, 14), M('#7fe0c8', { p: { transparent: true, opacity: .92 } }), 0, .3, 0], [sph(.55, 14), M('#ffc531'), 1.1, .2, .5], [sph(.45, 14), M('#b57be0'), -.9, .15, .7]],
    column: () => [[cyl(.62, .7, .3, 14), fl('#d9e8dc'), 0, .15, 0], [cyl(.42, .5, 3.6, 12), fl('#cfe2d6'), 0, 2.1, 0], [cyl(.68, .55, .3, 14), fl('#e6f1e8'), 0, 4, 0]],
    coral: () => [[cap(.13, .8), M('#ff7f73'), 0, .6, 0], [cap(.1, .6), M('#ff7f73'), .35, .8, 0, 1, 1, 1, 0, 0, -.6], [cap(.1, .5), M('#ff9ec4'), -.3, .7, .1, 1, 1, 1, 0, 0, .6], [sph(.5, 10), M('#ffc531'), .8, .15, .6], [cyl(.25, .16, .7, 9), M('#9a7bff'), -.7, .35, .5]],
    weed: () => [[cap(.09, 1.8), M('#2f9a5a'), 0, 1, 0, 1, 1, .5, 0, 0, .1], [cap(.08, 1.3), M('#45b56a'), .3, .7, .1, 1, 1, .5, 0, 0, -.14], [cap(.08, 1.5), M('#268050'), -.25, .8, .2, 1, 1, .5]],
    goldtree: () => [[cyl(.16, .28, 2.2, 8), fl('#9a6a3a'), 0, 1.1, 0], [sph(1.1, 9), fl('#ffc531', { glow: .15 }), 0, 2.9, 0, 1.1, .9, 1.1], [sph(.8, 9), fl('#ffd96a', { glow: .15 }), .8, 2.5, .3], [sph(.8, 9), fl('#f0a92e', { glow: .1 }), -.8, 2.6, -.2]],
    temple: () => [[box(5, .4, 4), fl('#ffffff'), 0, .2, 0], ...[-2, -.7, .7, 2].flatMap(x => [[cyl(.22, .26, 2.6, 10), fl('#fff7e0'), x, 1.7, 1.6], [cyl(.22, .26, 2.6, 10), fl('#fff7e0'), x, 1.7, -1.6]]), [box(5.2, .3, 4.2), fl('#ffc531'), 0, 3.15, 0], [cone(3.3, 1.2, 4), fl('#ffd96a'), 0, 3.9, 0, 1, 1, .8, 0, .785]],
  };
  const leafy = (h, cs) => [[cyl(.18, .3, h, 8), fl('#5c4028'), 0, h / 2, 0], ...[[0, h + 1, 0, 1.7], [1.1, h + .3, .3, 1.2], [-1.1, h + .4, -.2, 1.2], [.1, h + .2, 1, 1.1]].map(([x, y, z, s], i) => [sph(1, 9), fl(cs[i % cs.length]), x, y, z, s, s * .85, s])];
  Object.assign(PROPS, {
    maple: () => leafy(3.5, ['#e0642a', '#f08a2e', '#d94f2a']), birch: () => { const p = leafy(3.9, ['#f2b632', '#ffd052', '#e89a28']); p[0][1] = fl('#efe9dc'); for (let i = 0; i < 4; i++) p.push([box(.3, .07, .3), M('#3a3330'), 0, .6 + i * .75, 0]); return p; },
    bench: () => [[box(1.7, .1, .5), M('#a8703a'), 0, .5, 0], [box(1.7, .4, .08), M('#a8703a'), 0, .85, -.24], [box(.1, .5, .45), M('#2a2f3a'), -.7, .25, 0], [box(.1, .5, .45), M('#2a2f3a'), .7, .25, 0]],
    pumpkins: () => [[sph(.45, 12), fl('#f0802a'), 0, .34, 0, 1, .78, 1], [cyl(.04, .06, .2, 6), M('#4f7a35'), 0, .76, 0], [sph(.3, 12), fl('#e06a1c'), .65, .22, .25, 1, .78, 1], [cyl(.03, .05, .14, 6), M('#4f7a35'), .65, .5, .25]],
    leafpile: () => [[sph(.8, 8), fl('#e0742a'), 0, 0, 0, 1.2, .4, 1], [sph(.5, 8), fl('#f2b632'), .5, .05, .4, 1, .45, 1]],
    oak: () => leafy(3.5, ['#4f9e45', '#5fb050', '#3f8a3c']),
    flowers: () => Array.from({ length: 7 }, (_, i) => { const a = i * 2.4, d = .25 + i * .12; return [[cyl(.015, .015, .36, 4), M('#4f9a45'), Math.cos(a) * d, .18, Math.sin(a) * d], [sph(.09, 7), M(['#ffffff', '#ff9ec4', '#ffc531', '#b57be0'][i % 4]), Math.cos(a) * d, .4, Math.sin(a) * d]]; }).flat(),
    hay: () => [[cyl(.7, .7, 1.1, 16), fl('#e8c25a'), 0, .7, 0, 1, 1, 1, 0, 0, 1.571], [cyl(.45, .45, 1.12, 16), fl('#d4a93f'), 0, .7, 0, 1, 1, 1, 0, 0, 1.571]],
    fence: () => [...[-1.3, 0, 1.3].map(x => [box(.14, 1, .14), M('#f4efe2'), x, .5, 0]), [box(3, .13, .07), M('#f4efe2'), 0, .75, 0], [box(3, .13, .07), M('#f4efe2'), 0, .4, 0]],
    block: () => [[box(1.5, .7, 1.1), fl('#8c8468'), 0, .35, 0], [box(.9, .6, .9), fl('#a09878'), .2, 1, 0, 1, 1, 1, 0, .4, 0], [box(.7, .5, .6), fl('#7c7a58'), -1.1, .25, .5, 1, 1, 1, 0, .7, 0], [sph(.5, 7), fl('#5f8a3f'), -.4, .68, .2, 1, .25, 1]],
    pillar: () => [[box(1.3, .3, 1.3), fl('#8c8468'), 0, .15, 0], ...[0, 1, 2].map(i => [cyl(.42, .46, 1, 9), fl(i % 2 ? '#a09878' : '#968e70'), i * .03, .8 + i, 0]), [sph(.45, 7), fl('#5f8a3f'), .1, 3.3, 0, 1, .3, 1]],
    idol: () => [[box(1.7, .5, 1.5), fl('#8c8468'), 0, .25, 0], [box(1.2, 1.9, 1), fl('#a09878'), 0, 1.45, 0], [box(1.5, .3, 1.2), fl('#8c8468'), 0, 2.5, 0], [box(.5, .5, .3), fl('#968e70'), 0, 1.5, .55], [sph(.12, 8), M('#17a398', { glow: .6 }), -.3, 1.95, .5], [sph(.12, 8), M('#17a398', { glow: .6 }), .3, 1.95, .5]],
  });
  const DECOR = {
    forest: [['maple', 30, 10], ['birch', 22, 10], ['bench', 5, 9], ['pumpkins', 9, 8], ['leafpile', 26, 8]], meadow: [['oak', 14, 13], ['flowers', 60, 8], ['hay', 9, 10], ['fence', 12, 11]], ruins: [['pillar', 14, 9], ['block', 14, 9], ['idol', 4, 12], ['tree', 20, 15], ['fern', 34, 8]],
    beach: [['palm', 24, 9], ['umbrella', 12, 9], ['castle', 5, 9]], jungle: [['tree', 34, 10], ['fern', 46, 8], ['ruin', 4, 12]], snow: [['pine', 40, 10], ['snowman', 5, 9], ['cabin', 4, 14]], desert: [['cactus', 24, 9], ['mesa', 8, 24], ['palm', 5, 11]],
    volcano: [['spike', 26, 10], ['rock', 30, 8]], city: [['lamp', 20, 9]], space: [['crater', 14, 11], ['crystal', 20, 9]], arena: [['flag', 14, 13]], candy: [['lolly', 20, 9], ['cane', 14, 9], ['gumdrop', 18, 8]], atlantis: [['column', 14, 9], ['coral', 26, 8], ['weed', 30, 8]], golden: [['goldtree', 26, 9], ['temple', 3, 16], ['flag', 6, 10]],
  };
  const DAY = w => !w.night && w.id !== 'volcano' && w.id !== 'atlantis';

  // ---------- detailed models ----------
  // Reads models/<id>.glb: one mesh with a colour picture, sizes as made by the art tools. Returns a group at once,
  // `h` metres tall and standing on the ground, that fills in when the file arrives. Without it the game just goes on.
  const files = {};
  const readModel = async id => {
    const res = await fetch('models/' + id + '.glb'); if (!res.ok) throw new Error(id); const buf = await res.arrayBuffer(), dv = new DataView(buf), jl = dv.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))), at = 28 + jl;
    const pr = j.meshes[0].primitives[0], K = { 5120: Int8Array, 5123: Uint16Array }, geom = new T.BufferGeometry(), node = j.nodes[0];
    const read = (i, n) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], A = K[a.componentType], st = (v.byteStride || n * A.BYTES_PER_ELEMENT) / A.BYTES_PER_ELEMENT, src = new A(buf, at + v.byteOffset, v.byteLength / A.BYTES_PER_ELEMENT); return st === n ? new T.BufferAttribute(src, n, !!a.normalized) : new T.InterleavedBufferAttribute(new T.InterleavedBuffer(src, st), n, 0, !!a.normalized); };
    geom.setAttribute('position', read(pr.attributes.POSITION, 3)); geom.setAttribute('normal', read(pr.attributes.NORMAL, 3)); geom.setAttribute('uv', read(pr.attributes.TEXCOORD_0, 2)); geom.setIndex(read(pr.indices, 1));
    const iv = j.bufferViews[j.images[0].bufferView], url = URL.createObjectURL(new Blob([new Uint8Array(buf, at + iv.byteOffset, iv.byteLength)], { type: j.images[0].mimeType })), map = await new T.TextureLoader().loadAsync(url); URL.revokeObjectURL(url); map.flipY = false; map.anisotropy = 4;
    return { geom, map, node, size: new T.Vector3().fromArray(j.accessors[pr.attributes.POSITION].max).multiplyScalar(node.scale[0]) };
  };
  G.model = (id, h, glow = 0, tint = '#ffffff') => {
    const g = new T.Group(); (files[id] = files[id] || readModel(id).catch(e => { delete files[id]; throw e; })).then(({ geom, map, node, size }) => { const m = mesh(geom, new T.MeshLambertMaterial({ map, color: tint, emissive: glow ? '#ffffff' : 0, emissiveMap: glow ? map : null, emissiveIntensity: glow })), k = h / size.y; m.scale.setScalar(node.scale[0] * k); m.position.set(node.translation[0] * k, 0, node.translation[2] * k); g.add(m); g.onReady?.(); }).catch(() => { });
    return g;
  };
  // Landmarks beside the court: [model, height, x, z, turn, room around it, glow]
  const LANDMARKS = { volcano: ['statue', 3.5, 7.5, -12.6, -.35, 2.4, .5], space: ['rover', 2.6, -6, -14.5, .7, 2, .15] };

  // opts: {court, weather, crowd, clear(x,z) keep area free, radius, custom}
  G.buildWorld = (w, o = {}) => {
    const g = new T.Group(), ticks = [], r = G.rng(G.hash(w.id) + (o.seed || 0)), R = o.radius || 70, col = [], ST = o.strip || 0; // strip: length of a running track along -z
    // sky
    const sky = new T.SphereGeometry(190, 24, 16), ca = [], a = new T.Color(w.sky[0]), b = new T.Color(w.sky[1]), c = new T.Color(), sp = sky.attributes.position;
    for (let i = 0; i < sp.count; i++) { const h = G.clamp(sp.getY(i) / 190 * 1.7, 0, 1); c.copy(b).lerp(a, Math.pow(h, .75)); ca.push(c.r, c.g, c.b); }
    sky.setAttribute('color', new T.Float32BufferAttribute(ca, 3)); const dome = mesh(sky, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false }), 0, 0, 0, false); dome.renderOrder = -2; g.add(dome); g.userData.dome = dome;
    const thick = { mist: .5, blizzard: .55, sand: .5, storm: .8, ash: .8 }[o.weather] || 1; g.userData.fog = new T.Fog(w.fog, 26 * thick, (w.id === 'atlantis' ? 70 : 130) * thick);
    // lights
    const hemi = new T.HemisphereLight(w.hemi[0], w.hemi[1], .66 * w.light), sun = new T.DirectionalLight(w.sun, .48 * w.light); sun.position.set(-9, 17, 8); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 13, bottom: -13, near: 1, far: 50 }); sun.shadow.bias = -.0012; g.add(hemi, sun, sun.target); g.userData.sun = sun;
    // ground, gently rolling away from play
    const gg = new T.PlaneGeometry(320, 320 + ST, 64, ST ? 100 : 64), gp = gg.attributes.position; gg.rotateX(-Math.PI / 2); if (ST) gg.translate(0, 0, -ST / 2); const clear = o.clear || ((x, z) => Math.abs(x) < 7.5 && Math.abs(z) < 12.5), amp = { meadow: 1.9, forest: 1.5, ruins: .8, beach: .5, desert: 2.6, snow: 2, jungle: 1.1, volcano: 1.6, space: 1.2, golden: 1.4, candy: 2, atlantis: 1.6, city: 0, arena: 0 }[w.id];
    const hgt = g.userData.height = (x, z) => { const d = ST ? Math.max(0, Math.abs(x) - 9) / 14 : Math.max(0, Math.hypot(x, z) - (o.flat || 16)) / 26; return Math.min(1.6, d) * amp * (.5 + .5 * Math.sin(x * .13 + 1.7) * Math.cos(z * .11) + .35 * Math.sin(x * .29 + z * .21)); };
    const lm = LANDMARKS[w.id]; if (lm && !ST) { const [id, h, x, z, turn, room, glow] = lm, m = G.model(id, h, glow); m.position.set(x, hgt(x, z) - .05, z); m.rotation.y = turn; g.add(m); col.push({ x, z, r: room, hide: room }); }
    for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), z = gp.getZ(i); let y = hgt(x, z) - .05; if (w.id === 'beach') y -= Math.max(0, ST ? -15 - x : -26 - z) * .12; if (ST && Math.abs(x) < 8) y = -.12; gp.setY(i, y); } gg.computeVertexNormals();
    const ground = mesh(gg, new T.MeshLambertMaterial({ color: w.ground, flatShading: amp > 0 }), 0, 0, 0, false); ground.receiveShadow = true; g.add(ground);
    // props
    const spots = (n, near) => { const L = []; let guard = 0; while (L.length < n && guard++ < n * 30) { if (ST) { const x = (r() < .5 ? -1 : 1) * (near * .7 + Math.pow(r(), 1.6) * 34), z = 12 - r() * (ST + 40); if (Math.abs(x) < 6.5 || (w.id === 'beach' && x < -15) || col.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 1.4)) continue; L.push({ x, z, y: hgt(x, z) - .05, r: r() * 6.283, s: .8 + r() * .5 }); continue; } const an = r() * 6.283, d = near + Math.pow(r(), 1.4) * (R - near) * .75, x = Math.cos(an) * d, z = Math.sin(an) * d; if (clear(x, z) || (o.camSide !== false && z > 9 && Math.abs(x) < 9 + (z - 9) * .3) || (w.id === 'beach' && z < -24) || col.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 1.4)) continue; L.push({ x, z, y: hgt(x, z) - .05, r: r() * 6.283, s: .8 + r() * .5 }); } return L; };
    for (const [k, n, near] of DECOR[w.id]) { const L = spots(Math.round(n * (o.density || 1)), near); if (L.length) scatter(g, PROPS[k](), L); const cr = { maple: .7, birch: .7, bench: 1, pumpkins: .9, leafpile: 0, oak: .7, flowers: 0, hay: 1, fence: 1.5, block: 1.5, pillar: 1, idol: 1.4, palm: .5, umbrella: 1.1, castle: 1.1, tree: .8, fern: 0, ruin: 1.7, pine: .8, snowman: .8, cabin: 2.4, cactus: .6, mesa: 4.6, rock: 1.1, spike: .9, lamp: .5, crater: 0, crystal: .6, flag: .3, lolly: .4, cane: .4, gumdrop: 1.2, column: .9, coral: .7, weed: .2, goldtree: .5, temple: 3.4 }[k]; if (cr) L.forEach(s => col.push({ x: s.x, z: s.z, r: cr * s.s, hide: /maple|birch|oak|tree|pine/.test(k) ? 2.4 : k === 'cabin' ? 3 : 0 })); }
    // landmarks and life; on a running track they stay on the horizon with the runner
    const F = ST ? grp(g, 0, 0, -40) : g; g.userData.far = ST ? F : null;
    const cloud = (x, y, z, s, cc = '#ffffff') => { const q = grp(F, x, y, z); for (const [cx, cy, cr] of [[0, 0, 1], [1.1, -.15, .75], [-1.1, -.2, .7], [.45, .4, .7]]) q.add(mesh(sph(cr, 10), M(cc, { p: { fog: false } }), cx, cy, 0, false)); q.scale.set(s * 1.5, s * .8, s); ticks.push(t => q.position.x = ((x + t * .4 + 90) % 180) - 90); };
    if (DAY(w)) for (let i = 0; i < 9; i++) cloud((r() - .5) * 170, 24 + r() * 16, -55 - r() * 45, 3 + r() * 3, w.id === 'desert' ? '#ffeccb' : w.id === 'candy' ? G.pick(['#ffffff', '#ffd3e6', '#d9f7ee'], r) : '#ffffff');
    if (DAY(w)) F.add(mesh(sph(7, 20), M(w.sun, { basic: 1, p: { fog: false } }), -55, 46, -120, false));
    const water = (y, z, cc, op = .85) => { const pg = new T.PlaneGeometry(320, 120, 40, 14); pg.rotateX(-Math.PI / 2); const m = mesh(pg, new T.MeshLambertMaterial({ color: cc, transparent: true, opacity: op, flatShading: true }), 0, y, z, false), p = pg.attributes.position; F.add(m); let last = 0; ticks.push(t => { if (t - last < .06) return; last = t; for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(p.getX(i) * .22 + t * 1.3) * .22 + Math.cos(p.getZ(i) * .4 + t) * .18); p.needsUpdate = true; }); return m; };
    if (w.id === 'beach') { const sea = water(-.55, -86, '#25a9c9'); if (ST) { sea.rotation.y = Math.PI / 2; sea.position.set(-78, -.55, 0); sea.scale.x = 1.4; } for (let i = 0; i < 4; i++) { const bp = ST ? grp(F) : F; if (ST) bp.rotation.y = Math.PI / 2; const b0 = grp(bp, -45 + i * 28, .2, -48 - r() * 20); b0.add(mesh(cyl(1.6, .9, 1, 4), M('#ffffff'), 0, .4, 0, false), mesh(cyl(.06, .06, 5, 6), M('#7a4a2a'), 0, 3, 0, false)); const s0 = mesh(cone(1.7, 4, 3), M(G.COLS[i * 2]), .1, 3.2, 0, false); s0.scale.z = .1; b0.add(s0); ticks.push(t => { b0.position.x = ((-45 + i * 28 + t * .6 + 70) % 140) - 70; b0.rotation.z = Math.sin(t + i) * .06; }); } }
    if (w.id === 'jungle') { const f = mesh(new T.PlaneGeometry(9, 26), M('#c9f4f5', { basic: 1, p: { transparent: true, opacity: .9 } }), 14, 12, -52, false); const cl = mesh(box(44, 26, 10), fl('#5c6b46'), 14, 12, -58, false); F.add(cl, f); for (let i = 0; i < 12; i++) { const m = mesh(box(.5, 5, .1), M('#ffffff', { basic: 1 }), 11 + r() * 7, 10, -51.8, false), o0 = r() * 26; F.add(m); ticks.push(t => m.position.y = 24 - ((t * 9 + o0) % 26)); } for (let i = 0; i < 5; i++) { const bd = grp(F), cc = G.COLS[i * 2]; bd.add(mesh(sph(.25, 8), M(cc), 0, 0, 0, false)); const wl = mesh(box(.9, .04, .35), M(shade(cc, .8)), 0, .05, 0, false); bd.add(wl); ticks.push(t => { const q = t * .25 + i * 1.3; bd.position.set(Math.cos(q) * 22, 9 + Math.sin(t + i) * 1.4, Math.sin(q) * 18 - 14); bd.rotation.y = -q; wl.rotation.z = Math.sin(t * 9 + i) * .7; }); } }
    const peak = (x, z, h, rr, c1, c2) => { const q = grp(F, x, -1, z); q.add(mesh(new T.ConeGeometry(rr, h, 7), fl(c1), 0, h / 2, 0, false)); if (c2) q.add(mesh(new T.ConeGeometry(rr * .42, h * .42, 7), fl(c2), 0, h * .795, 0, false)); q.rotation.y = r() * 3; return q; };
    if (w.id === 'snow') for (let i = 0; i < 9; i++) peak(-85 + i * 21, -70 - r() * 25, 30 + r() * 26, 17 + r() * 8, i % 2 ? '#7f9ec4' : '#8fb0d6', '#ffffff');
    if (w.id === 'forest') for (let i = 0; i < 11; i++) { const q = mesh(sph(14, 12), fl(['#c9622a', '#dd8a30', '#b5502a', '#e0a63a'][i % 4]), -95 + i * 19, -4, -72 - r() * 22, false); q.scale.set(1.3, .7 + r() * .5, 1); F.add(q); }
    if (w.id === 'meadow') { for (let i = 0; i < 8; i++) { const q = mesh(sph(20, 14), fl(['#8cc957', '#79b94b', '#9ad265'][i % 3]), -105 + i * 30, -9, -80 - r() * 20, false); q.scale.set(1.5, .7, 1); F.add(q); }
      for (const [x, z, s] of [[-24, -40, 1.5], [5, -58, 1.9], [30, -46, 1.6]]) { const q = grp(F, x, -.5, z); q.scale.setScalar(s); q.add(mesh(cyl(1.3, 2.1, 7, 8), fl('#fbf6ea'), 0, 3.5, 0, false), mesh(cone(1.7, 1.7, 8), fl('#c9503a'), 0, 7.8, 0, false), mesh(box(.9, 1.7, .2), M('#7a4a2a'), 0, .9, 1.95, false)); const v = grp(q, 0, 6.6, 1.9); v.add(mesh(sph(.28, 9), M('#7a4a2a'), 0, 0, 0, false)); for (let i = 0; i < 4; i++) { const a = grp(v); a.rotation.z = i * Math.PI / 2; a.add(mesh(box(.12, 4.4, .1), M('#7a4a2a'), 0, 2.2, 0, false), mesh(box(.95, 3.3, .05), M('#ffffff'), .5, 2.6, 0, false)); } const sp = .5 + (o.wind ? .5 : 0); ticks.push(t => v.rotation.z = -t * sp - x); } }
    if (w.id === 'ruins') { const q = grp(F, 0, 0, -44), st = ['#8c8468', '#a09878', '#968e70']; for (let i = 0; i < 5; i++) q.add(mesh(box(38 - i * 6.4, 3.4, 15 - i * 2.4), fl(st[i % 3]), 0, 1.7 + i * 3.4, 0, false)); q.add(mesh(box(6, 16, 3), fl('#a59d7c'), 0, 8, 7, false), mesh(box(3, 4.6, .4), M('#1f2a22'), 0, 18.8, 5.2, false), mesh(box(8, 6, 6), fl('#968e70'), 0, 19.8, 2, false), mesh(box(9.6, 1.4, 7.4), fl('#a09878'), 0, 23.4, 2, false), mesh(tor(1.7, .35), M('#ffc531', { glow: .4 }), 0, 13, 8.7, false)); for (let i = 0; i < 9; i++) { const v = mesh(sph(1.6, 8), fl('#5f8a3f'), (r() - .5) * 30, 3.6 + Math.floor(r() * 3) * 3.4, 6.4 - r() * 3, false); v.scale.set(1.5, .5, .8); q.add(v); } for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const b0 = mesh(new T.CylinderGeometry(.9, 3.4, 42, 10, 1, true), M('#fff6c8', { basic: 1, p: { transparent: true, opacity: .07, side: T.DoubleSide, depthWrite: false } }), s * (12 + i * 9), 18, -26 - i * 5, false); b0.rotation.z = -.25; F.add(b0); } }
    if (w.id === 'golden') { for (let i = 0; i < 7; i++) peak(-80 + i * 26, -78 - r() * 20, 22 + r() * 24, 14 + r() * 8, '#f2dca0', '#ffffff'); for (let i = 0; i < 6; i++) { const q = grp(F, (r() - .5) * 100, 9 + r() * 14, -34 - r() * 26); q.add(mesh(cone(4, 5, 7), fl('#b98a4a'), 0, -2.5, 0, false), mesh(cyl(4, 4, .8, 9), fl('#ffd96a'), 0, .2, 0, false), mesh(sph(1.2, 9), fl('#ffc531'), 0, 2, 0, false)); q.children[0].rotation.x = Math.PI; const y0 = q.position.y; ticks.push(t => q.position.y = y0 + Math.sin(t * .6 + i) * .7); } }
    if (w.id === 'desert') for (const [x, z, s] of [[-34, -62, 17], [2, -80, 25], [40, -66, 14]]) { const p0 = mesh(new T.ConeGeometry(s, s * 1.1, 4), fl('#e0a254'), x, s * .5, z, false); p0.rotation.y = .6; F.add(p0); }
    if (w.id === 'volcano') { const v = grp(F, 8, -1, -78); v.add(mesh(new T.CylinderGeometry(7, 40, 40, 11), fl('#2e2024'), 0, 20, 0, false), mesh(cyl(7.1, 7.1, 1, 11), M('#ff6a2a', { basic: 1, p: { fog: false } }), 0, 40, 0, false)); for (let i = 0; i < 4; i++) { const s = mesh(box(1.6 + r() * 1.6, 36, .6), M('#ff7a2e', { basic: 1 }), 0, 20, 0, false), q = grp(v); s.position.set(0, 20, 23.7); s.rotation.x = -.69; q.rotation.y = -.7 + i * .45; q.add(s); } const lake = water(-.12, -86, '#ff5a1f', 1); lake.material = M('#ff5a1f', { basic: 1 }); lake.scale.set(1, 1, .55); lake.position.z = -58; ticks.push(t => lake.material.color.setHSL(.045 + Math.sin(t) * .012, 1, .54)); }
    if (w.id === 'city') { for (let i = 0; i < (ST ? 90 : 46); i++) { const side = ST ? 1 + i % 2 : i % 3, h = 10 + r() * 34, bw = 5 + r() * 5, x = side === 0 ? (r() - .5) * 120 : (side === 1 ? -1 : 1) * (20 + r() * 34), z = side === 0 ? -36 - r() * 40 : ST ? 20 - r() * (ST + 90) : -30 + r() * 60; if (clear(x, z)) continue; const m = mesh(box(1, 1, 1), new T.MeshBasicMaterial({ map: windowTex(i % 5) }), x, h / 2, z, false); m.scale.set(bw, h, bw); g.add(m); col.push({ x, z, r: bw * .7 }); if (i % 4 === 0) g.add(mesh(box(bw * .8, 1.6, .3), M(G.pick(['#ff5fc0', '#3ff0e0', '#ffc531'], r), { basic: 1 }), x, h * .7, z + bw / 2 + .2, false)); } for (let i = 0; i < 14; i++) { const q = grp(F); q.add(mesh(box(2, .5, 1), M(G.pick(G.COLS, r)), 0, 0, 0, false), mesh(box(.2, .3, .9), M('#ffffff', { basic: 1 }), 1, 0, 0, false), mesh(box(.2, .3, .9), M('#ff3a3a', { basic: 1 }), -1, 0, 0, false)); const y = 9 + (i % 4) * 4, z = -22 - (i % 5) * 7, v = (6 + r() * 6) * (i % 2 ? 1 : -1); q.scale.x = Math.sign(v); ticks.push(t => q.position.set(((t * v + i * 17) % 130 + 195) % 130 - 65, y, z)); } }
    if (w.id === 'space' || w.id === 'city') { const n = 700, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a0 = r() * 6.283, h = r() ** .7; p.set([Math.cos(a0) * 170 * Math.sqrt(1 - h * h * .9), h * 160, Math.sin(a0) * 170 * Math.sqrt(1 - h * h * .9)], i * 3); } const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(p, 3)); F.add(new T.Points(bg, new T.PointsMaterial({ color: '#ffffff', size: 1.6, sizeAttenuation: false, fog: false }))); }
    if (w.id === 'space') { const e = grp(F, -42, 40, -110); e.add(mesh(sph(17, 28), M('#2f7fd6', { p: { fog: false } }), 0, 0, 0, false)); for (let i = 0; i < 9; i++) { const d = V(r() - .5, r() - .5, r() * .8 + .1).normalize().multiplyScalar(15.2), m = mesh(sph(4, 9), M(i % 3 ? '#4fae5a' : '#ffffff', { p: { fog: false } }), d.x, d.y, d.z, false); m.scale.set(1.2, .7, 1); e.add(m); } ticks.push(t => e.rotation.y = t * .02); const s = grp(F, 46, 34, -100); s.add(mesh(sph(8, 22), M('#e8a45c', { p: { fog: false } }), 0, 0, 0, false)); const ring = mesh(new T.RingGeometry(10.5, 16, 40), M('#ffd9a0', { basic: 1, p: { side: T.DoubleSide, transparent: true, opacity: .75, fog: false } }), 0, 0, 0, false); ring.rotation.x = 1.25; s.add(ring); const dome2 = mesh(new T.SphereGeometry(6, 18, 9, 0, 7, 0, 1.571), M('#cfe6ff', { p: { transparent: true, opacity: .45 } }), -19, 0, -20, false); F.add(dome2, mesh(cyl(6.2, 6.4, .8, 18), M('#d5dbe8'), -19, .2, -20, false)); col.push({ x: -19, z: -20, r: 6.6 }); }
    if (w.id === 'candy') { const q = grp(F, 0, 0, -88); ['#ff5a4f', '#ff8a3c', '#ffc531', '#3fb95a', '#2aa7e0', '#6a4bd6'].forEach((cc, i) => q.add(mesh(new T.TorusGeometry(52 - i * 2.4, 1.25, 6, 40, Math.PI), M(cc, { basic: 1, p: { fog: false } }), 0, -4, 0, false))); const cs = grp(F, 24, 0, -48); [[0, 0, 4, 14, '#ffd3e6'], [-7, 1, 2.6, 10, '#d9f7ee'], [7, 1, 2.6, 10, '#fff2b8']].forEach(([x, z, rr, h, cc]) => cs.add(mesh(new T.CylinderGeometry(rr, rr, h, 14), M(cc), x, h / 2, z, false), mesh(new T.ConeGeometry(rr * 1.3, h * .5, 14), M('#ff5f9e'), x, h * 1.25, z, false))); }
    if (w.id === 'atlantis') { for (let i = 0; i < 6; i++) { const b0 = mesh(new T.CylinderGeometry(1.2, 5, 60, 10, 1, true), M('#d8fff6', { basic: 1, p: { transparent: true, opacity: .06, side: T.DoubleSide, depthWrite: false } }), -34 + i * 14, 26, -24 - (i % 2) * 10, false); b0.rotation.z = .2; F.add(b0); } for (let i = 0; i < 26; i++) { const f = grp(F), cc = G.COLS[i % 7]; f.add(mesh(sph(.35, 8), M(cc), 0, 0, 0, false)); f.children[0].scale.set(1.3, .8, .4); const tl = mesh(cone(.25, .4, 5), M(cc), -.6, 0, 0, false); tl.rotation.z = -1.571; f.add(tl); const rr = 14 + r() * 18, y = 4 + r() * 9, v = .12 + r() * .12, o0 = r() * 6; ticks.push(t => { const q = t * v + o0; f.position.set(Math.cos(q) * rr, y + Math.sin(t + i) * .5, Math.sin(q) * rr * .7 - 12); f.rotation.y = -q - 1.571; }); } const tp = grp(F, ST ? -30 : 0, 0, -46); scatter(tp, PROPS.temple(), [{ x: 0, z: 0, y: 0, r: 0, s: 4 }]); }
    if (w.id === 'arena' && o.court !== false) { const stand = new T.MeshLambertMaterial({ color: '#1b346f', side: T.DoubleSide }); for (let i = 0; i < 7; i++) { const s = mesh(new T.CylinderGeometry(19 + i * 2, 19 + i * 2, 1.2 + i * 1.3, 40, 1, true), i % 2 ? stand : M('#23428a', { p: { side: T.DoubleSide } }), 0, (1.2 + i * 1.3) / 2, 0, false), f = mesh(new T.RingGeometry(17 + i * 2, 19 + i * 2, 40), M('#2c4f9e', { p: { side: T.DoubleSide } }), 0, i * 1.3 + (i ? -.1 : .1), 0, false); f.rotation.x = -Math.PI / 2; if (i) F.add(f); F.add(s); s.scale.z = f.scale.y = 1.25; }
      for (const [x, z] of [[-26, -26], [26, -26]]) { F.add(mesh(cyl(.3, .4, 26, 8), M('#c9d3e6'), x, 13, z, false), mesh(box(5, 3, .6), M('#fffbe8', { basic: 1, p: { fog: false } }), x, 26, z, false)); } const fl0 = grp(F, 0, 11, -38); fl0.add(mesh(cyl(2.4, 1, 1.6, 14), M('#ffc531', { glow: .3 }), 0, 0, 0, false)); const fire = [0, 1, 2].map(i => { const m = mesh(cone(1.4 - i * .4, 3.4 - i * .7, 9), M(['#ff5a1f', '#ff9a2e', '#fff2a8'][i], { basic: 1, p: { fog: false } }), 0, 2.2, i * .3, false); fl0.add(m); return m; }); ticks.push(t => fire.forEach((m, i) => { m.scale.y = 1 + Math.sin(t * 9 + i * 2) * .18; m.rotation.y = t * 2; })); }
    if (w.id === 'arena' && ST) { const n = 420, cr = G.buildCrowd(n, (i, q) => { const row = i % 4; return [(i % 8 < 4 ? 1 : -1) * (8.2 + row * 1.3), .5 + row * .8, 8 - q() * (ST + 20)]; }, 5); g.add(cr); g.userData.crowd = cr; ticks.push((t, dt) => cr.userData.tick(t, dt)); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) g.add(mesh(new T.BoxGeometry(1.3, .5 + k * .8, ST + 30), M(k % 2 ? '#1b346f' : '#23428a'), s * (8.2 + k * 1.3), (.5 + k * .8) / 2, -ST / 2, false)); }
    // court and crowd
    if (o.court !== false) {
      const cs = o.custom || {}; const ct = G.buildCourt({ court: cs.court || w.court, kitchen: cs.kitchen || w.kitchen, line: cs.line || '#ffffff', apron: cs.apron || w.apron, net: cs.net || '#ffffff', night: w.night }); g.add(ct); g.userData.court = ct;
      if (G.BRAND.on) for (const [x, z] of [[-6.5, -9.9], [5.2, -9.9], [-6.5, 9.9], [5.2, 9.9]]) { const f = G.BRAND.flag(); f.root.position.set(x, 0, z); g.add(f.root); ticks.push(f.tick); }
      if (o.crowd !== false) {
        const big = w.id === 'arena', n = big ? 420 : 72, cr = G.buildCrowd(n, big ? (i, q) => { const row = 1 + Math.floor(q() * 6), an = Math.PI + q() * Math.PI + (q() - .5) * .9, rr = 18 + row * 2; return [Math.cos(an) * rr, row * 1.3, Math.sin(an) * rr * 1.25]; } : (i, q) => { const s = i % 2 ? 1 : -1, row = i % 3; return [s * (7.1 + row * .8), .15 + row * .5, -5.5 + Math.floor(i / 6) * .95 + q() * .3]; }, 9); g.add(cr); g.userData.crowd = cr; ticks.push((t, dt) => cr.userData.tick(t, dt));
        if (!big) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) g.add(mesh(box(.8, .5 + k * .5, 12.4), M(k % 2 ? shade(w.apron, .75) : shade(w.apron, .9)), s * (7.1 + k * .8), (.5 + k * .5) / 2 - .1, .2, false));
      }
    }
    // weather
    const wx = { leaves: [170, ['#e0642a', '#f2b632', '#d94f2a', '#f08a2e'], .9, .24], petals: [320, ['#ffffff', '#ff9ec4', '#ffd3e6'], 1, .16], rain: [700, '#cfe9ff', 26, .05], storm: [1200, '#cfe9ff', 32, .05], snow: [500, '#ffffff', 2.4, .16], blizzard: [1300, '#ffffff', 7, .17], sand: [900, '#ffd28a', 1.5, .15], ash: [420, '#ffb27a', 1.2, .12], eruption: [800, '#ff8a3c', 2.4, .14], sprinkle: [420, null, 2.2, .16], bubbles: [240, '#dffcff', -1.6, .17], solar: [260, '#ffe9a8', .2, .1], meteor: [80, '#ffc9a0', 14, .2] }[o.weather];
    if (wx) {
      const [n, cc, v, size] = wx, p = new Float32Array(n * 3), cl = new Float32Array(n * 3), wind = o.wind || (() => 0); for (let i = 0; i < n; i++) { p.set([(r() - .5) * 34, r() * 14, (r() - .5) * 34], i * 3); c.set(typeof cc === 'string' ? cc : G.pick(cc || G.COLS, r)); cl.set([c.r, c.g, c.b], i * 3); }
      const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(p, 3)); bg.setAttribute('color', new T.BufferAttribute(cl, 3)); const pts = new T.Points(bg, new T.PointsMaterial({ vertexColors: true, size, transparent: true, opacity: .8, map: G.blobTex(), depthWrite: false })); pts.frustumCulled = false; g.add(pts); g.userData.rainPts = pts;
      const flash = o.weather === 'storm'; let nextF = 4; ticks.push((t, dt) => { const wv = wind() * 2.2 + (o.weather === 'sand' || o.weather === 'blizzard' ? 5 : o.weather === 'solar' ? 7 : 0); for (let i = 0; i < n; i++) { const k = i * 3; p[k + 1] -= v * dt * (.7 + (i % 7) * .09); p[k] += (wv + Math.sin(t + i) * .4) * dt; if (p[k + 1] < 0) p[k + 1] += 14; if (p[k + 1] > 14) p[k + 1] -= 14; if (p[k] > 17) p[k] -= 34; if (p[k] < -17) p[k] += 34; } bg.attributes.position.needsUpdate = true; if (flash && t > nextF) { nextF = t + 5 + Math.random() * 7; hemi.intensity = 2; } hemi.intensity += (.66 * w.light - hemi.intensity) * Math.min(1, dt * 6); });
    }
    g.userData.colliders = col; g.userData.tick = (t, dt) => { for (const f of ticks) f(t, dt); };
    return g;
  };
  // Free per-scene geometry and materials (shared cached ones stay).
  G.dispose = root => { const keepG = new Set(Object.values(geo)), keepM = new Set(Object.values(mats)); root.traverse(o => { if (o.geometry && !keepG.has(o.geometry)) o.geometry.dispose(); if (o.material && !keepM.has(o.material)) o.material.dispose?.(); if (o.isInstancedMesh) o.dispose?.(); }); root.parent?.remove(root); };

  // ================= hazard and pickup models =================
  G.hazardModel = (kind, r = .4) => {
    const g = new T.Group(), a = (...x) => add(g, ...x), legs = []; let spin = null;
    if (kind === 'crab') { const b = a(mesh(sph(.24, 12), M('#ff5a4f'), 0, .2, 0)); b.scale.set(1.25, .7, .9); for (const s of [-1, 1]) { a(mesh(sph(.1, 9), M('#ff5a4f'), .38 * s, .3, .16), mesh(cyl(.015, .015, .14, 5), M('#ff5a4f'), .09 * s, .4, .1), mesh(sph(.04, 8), M('#1d2440'), .09 * s, .48, .1)); for (let i = 0; i < 3; i++) { const l = a(mesh(box(.2, .03, .03), M('#d8443a'), .32 * s, .1, -.12 + i * .12)); l.rotation.z = -.5 * s; legs.push(l); } } }
    if (kind === 'penguin') { const b = a(mesh(cap(.2, .22), M('#1d2440'), 0, .34, 0), mesh(sph(.17, 12), M('#ffffff'), 0, .3, .08), mesh(cone(.04, .12, 7), M('#ff8a3c'), 0, .5, .22)); g.children[2].rotation.x = 1.57; for (const s of [-1, 1]) a(mesh(sph(.025, 6), M('#ffffff', { basic: 1 }), .07 * s, .56, .17), mesh(box(.12, .03, .16), M('#ff8a3c'), .1 * s, .03, .06), mesh(box(.04, .24, .12), M('#1d2440'), .21 * s, .33, 0)); }
    if (kind === 'tumble') { spin = grp(g, 0, r, 0); for (let i = 0; i < 6; i++) { const q = mesh(tor(r * .92, .03, 6.2832, 14), M(i % 2 ? '#a87a3f' : '#8a6230')); q.rotation.set(i * .55, i * 1.1, i * .4); spin.add(q); } }
    if (kind === 'asteroid') { spin = grp(g); const q = mesh(new T.IcosahedronGeometry(r, 0), fl('#a08f8a')); spin.add(q, mesh(new T.IcosahedronGeometry(r * .4, 0), fl('#7d6f70'), r * .6, r * .4, 0)); }
    if (kind === 'drone') { a(mesh(box(.42, .16, .42), M('#e9eefc')), mesh(sph(.08, 10), M('#ff5fc0', { glow: 1 }), 0, 0, .22), mesh(box(.26, .2, .26), M('#c98a3c'), 0, -.2, 0)); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const q = a(mesh(cyl(.17, .17, .015, 12), M('#3ff0e0', { glow: .6, p: { transparent: true, opacity: .6 } }), x * .3, .1, z * .3)); } }
    if (kind === 'jelly') { const b = a(mesh(new T.SphereGeometry(r, 16, 8, 0, 7, 0, 1.7), M('#ff9ec4', { glow: .35, p: { transparent: true, opacity: .8, side: T.DoubleSide } }))); for (let i = 0; i < 5; i++) { const l = a(mesh(cap(.02, .4), M('#ffd3e6', { glow: .3 }), Math.cos(i * 1.257) * r * .5, -.25, Math.sin(i * 1.257) * r * .5)); legs.push(l); } }
    if (kind === 'gummy') { const m = M(G.pick(['#ff5a4f', '#3fb95a', '#ffc531', '#2aa7e0']), { p: { transparent: true, opacity: .85 } }); a(mesh(sph(.24, 14), m, 0, .28, 0), mesh(sph(.18, 14), m, 0, .62, 0)); for (const s of [-1, 1]) a(mesh(sph(.07, 9), m, .13 * s, .78, 0), mesh(sph(.09, 9), m, .22 * s, .36, .06), mesh(sph(.1, 9), m, .13 * s, .08, .06), mesh(sph(.022, 6), M('#1d2440'), .06 * s, .65, .165)); }
    if (kind === 'sheep') { for (const [x, y, z, s] of [[0, .4, 0, .27], [0, .45, .16, .2], [0, .44, -.17, .21], [.12, .5, 0, .18], [-.12, .5, 0, .18]]) a(mesh(sph(s, 9), fl('#fffaf0'), x, y, z)); a(mesh(sph(.13, 10), M('#3a3330'), 0, .56, .36)).scale.z = 1; for (const s of [-1, 1]) { a(mesh(sph(.05, 7), M('#3a3330'), .15 * s, .6, .32), mesh(sph(.025, 6), M('#ffffff', { basic: 1 }), .055 * s, .6, .47)); for (const z of [-.14, .14]) legs.push(a(mesh(cyl(.035, .035, .24, 6), M('#3a3330'), .13 * s, .12, z))); } }
    if (kind === 'scarab') { a(mesh(sph(.26, 12), M('#17a398', { glow: .15 }), 0, .2, -.04)).scale.set(.95, .6, 1.15); a(mesh(sph(.14, 10), M('#ffc531', { glow: .3 }), 0, .2, .28), mesh(box(.02, .02, .5), M('#ffc531', { glow: .3 }), 0, .355, -.05)); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const l = a(mesh(box(.22, .03, .03), M('#0f5e58'), .3 * s, .1, -.18 + i * .16)); l.rotation.z = -.4 * s; legs.push(l); } }
    if (kind === 'pumpkin') { spin = grp(g, 0, r * .8, 0); const q = mesh(sph(r * .85, 12), fl('#f0802a')); q.scale.y = .8; spin.add(q, mesh(cyl(.04, .07, .2, 6), M('#4f7a35'), 0, r * .75, 0)); }
    if (kind === 'acorn') { const q = a(mesh(sph(.17, 12), M('#c98a3c'))); q.scale.y = 1.25; a(mesh(sph(.18, 10), fl('#6b4326'), 0, .12, 0)).scale.y = .6; a(mesh(cyl(.015, .02, .1, 5), M('#4a2c1a'), 0, .26, 0)); }
    if (kind === 'stone') a(mesh(box(.42, .34, .38), fl('#a09878')), mesh(box(.3, .1, .3), fl('#5f8a3f'), .03, .2, 0));
    if (kind === 'coconut') a(mesh(sph(.19, 12), M('#6b4326')), mesh(sph(.03, 6), M('#2d1a0f'), .05, .1, .15), mesh(sph(.03, 6), M('#2d1a0f'), -.05, .1, .15));
    if (kind === 'rockfall') { spin = grp(g); spin.add(mesh(new T.IcosahedronGeometry(.26, 0), M('#ff6a2a', { glow: .7, flat: 1 }))); }
    return { root: g, tick(t, sp) { if (spin) { spin.rotation.x = t * 3; spin.rotation.z = t * 1.7; } legs.forEach((l, i) => l.rotation.x = Math.sin(t * 14 + i) * .35); if (kind === 'penguin' || kind === 'gummy') g.rotation.z = Math.sin(t * 9) * .14; if (kind === 'jelly') g.scale.y = 1 + Math.sin(t * 3) * .14; } };
  };
  G.iconTex = kind => tex('pw' + kind, 128, 128, x => { const p = G.POWERS[kind]; x.fillStyle = p.c; x.beginPath(); x.arc(64, 64, 60, 0, 7); x.fill(); x.lineWidth = 7; x.strokeStyle = '#fff'; x.stroke(); x.fillStyle = '#fff'; const P = new Path2D(G.POWER_PATHS[kind]); x.translate(20, 20); x.scale(3.67, 3.67); x.fill(P); });
  // 24x24 solid glyphs, shared by the 3D orbs and the on-screen button
  G.POWER_PATHS = {
    fire: 'M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-2 1-4 2-5 0 2 1 3 2 3 0-4 0-7 2-10z', big: 'M8 2h8a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-2v5h-4v-5H8a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4z', shoes: 'M3 8h5l3 4 8 2c2 .6 3 2 3 4H3zM2 3h7v2H2z',
    ice: 'M11 2h2v7l6-4 1 2-6 4v2l6 4-1 2-6-4v7h-2v-7l-6 4-1-2 6-4v-2L4 7l1-2 6 4z', curve: 'M4 5c10-2 16 4 13 12l3 1-6 4-3-7 3 1c2-6-2-9-10-8z', shield: 'M12 2l8 3v6c0 5-3 9-8 11-5-2-8-6-8-11V5z', slow: 'M6 2h12v4l-4 6 4 6v4H6v-4l4-6-4-6z',
    wave: 'M2 15C3 7 9 3 15 5c4 1 6 4 6 7-2-2-5-3-7-1 1 3 4 4 8 4v5H2z', twirl: 'M11 11L8 2l7 3zM13 11l9-3-3 7zM13 13l3 9-7-3zM11 13l-9 3 3-7z', vines: 'M11 22c0-6-1-8-4-10-3 0-5-2-5-6 4 0 6 1 7 4 1-5 4-8 11-8 0 7-3 9-7 10v10z', leaf: 'M20 3C9 2 3 8 5 16L2 21l2 1 3-4c8 2 14-4 13-15z',
    frost: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM11 6v3.500L8 7.800 7 9.500 10 11.300v1.400L7 14.500l1 1.700 3-1.700V18h2v-3.500l3 1.700 1-1.700-3-1.800v-1.400l3-1.800-1-1.700-3 1.700V6z', mirage: 'M6 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM12 5a5.500 7 0 0 1 3 13 8 8 0 0 0 0-12zM18 8a4 4 0 1 1 0 8 6 6 0 0 0 0-8z', stone: 'M8 3h8l5 6-2 9-6 3H8l-5-5V9z', lava: 'M12 2c2 5 7 8 7 13a7 7 0 0 1-14 0c0-3 1-5 3-7 0 3 1 4 2 4 1-3 0-6 2-10zM3 21h18v2H3z',
    warp: 'M3 6h8v4H3zM3 14h8v4H3zM13 5l8 7-8 7z', hang: 'M12 2l6 7h-4v6h4l-6 7-6-7h4V9H6z', crowd: 'M3 9h4l8-6v18l-8-6H3zM17 8l4-3 1 2-4 2zM17 13h5v2h-5zM17 17l1-1 4 3-1 2z', gum: 'M12 2a7 7 0 0 1 2 13.700L16 22H8l2-6.300A7 7 0 0 1 12 2z', whirl: 'M12 2a10 10 0 1 1-9 6l3 1a7 7 0 1 0 6-4 6 6 0 1 0 6 6 5 5 0 1 1-6-4 3 3 0 1 0 3 4c1 4-6 5-7 0-1-5 4-9 9-6-2-2-4-3-5-3z', gold: 'M12 1l3 6.500 7 .8-5 5L18.200 21 12 17.500 5.800 21 7 13.300l-5-5 7-.8z',
  };
  G.orbModel = kind => { const g = new T.Group(), s = new T.Sprite(new T.SpriteMaterial({ map: G.iconTex(kind) })); s.scale.setScalar(.62); const ring = mesh(tor(.4, .02), M(G.POWERS[kind].c, { glow: 1 })); ring.rotation.x = 1.571; ring.position.y = -.45; g.add(s, ring); return g; };
  G.coinModel = () => { const g = new T.Group(), c = mesh(cyl(.22, .22, .05, 18), M('#ffc531', { glow: .35 })); c.rotation.x = 1.571; const i = mesh(cyl(.14, .14, .06, 5), M('#fff2b8', { glow: .3 })); i.rotation.x = 1.571; g.add(c, i); return g; };
})();
