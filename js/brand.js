// The BG Paddleventure look. This is the only place that knows the logo.
// To swap the logo, change drawLogo. To take the branding out everywhere, set `on` to false:
// the old title picture comes back, courts, flags and the cup are plain, and BG clothes and paddle leave the Locker.
(() => {
  const B = G.BRAND = { on: true, name: 'BG' };
  // The game's name, as shown on the menu and in the browser tab. To rename the game, change it here and in index.html,
  // manifest.webmanifest and guide.html, which are read before any script runs. A test checks that they all match.
  B.top = (B.on ? 'BG ' : '') + 'Paddleventure'; B.title = 'Road to Gold Adventure'; B.full = B.top + ': ' + B.title;
  // The address players share. Always the live game, even from a test copy.
  B.url = 'https://valerie-pickleball.datasolutions365.com/';

  // ---------- the logo ----------
  // Drawn as shapes, so it stays sharp at any size. The numbers are a 980 by 460 sheet.
  const LEFT = 38, TOP = 50, WIDE = 888, HIGH = 361;
  const letters = () => {
    const g = new Path2D(`M925 58 L874 136 L704 136 C642 136 607 170 588 226 L574 272 C564 306 584 327 618 327 L738 327 L768 257 L652 270 L695 195 L893 192 L803 408 L566 408 C508 408 478 374 490 330 L497 282 C499 262 490 246 478 238 C510 224 534 196 543 162 C560 100 612 62 684 62 Z`), b = new Path2D(`M160 52 L436 52 C508 52 545 96 528 150 C519 186 488 212 452 226 C492 244 502 284 485 326 C464 380 418 410 364 410 L38 410 L183 76 Z
      M224 240 L180 327 L342 327 C364 327 390 304 389 284 C388 268 376 262 358 262 L232 262 Z`);
    for (const [x, y] of [[286, 113], [356, 104], [427, 117], [259, 173], [342, 165], [411, 170], [296, 217], [361, 218]]) { b.moveTo(x + 18, y); b.arc(x, y, 18, 0, 7); }
    return [g, b];
  };
  // Paints the logo w wide, centred on cx, cy. flat: one plain colour instead of gold.
  const drawLogo = (x, cx, cy, w, flat) => {
    const k = w / WIDE; x.save(); x.translate(cx, cy); x.scale(k, k); x.translate(-LEFT - WIDE / 2, -TOP - HIGH / 2); x.lineJoin = 'round';
    let fill = flat; if (!flat) { const g = x.createLinearGradient(0, TOP, 0, TOP + HIGH); g.addColorStop(0, '#ffe88a'); g.addColorStop(.45, '#ffc531'); g.addColorStop(1, '#e08f12'); fill = g; }
    for (const p of letters()) { if (!flat) { x.strokeStyle = '#15110a'; x.lineWidth = 34; x.stroke(p); } x.fillStyle = fill; x.fill(p, 'evenodd'); if (!flat) { x.strokeStyle = '#fff3b8'; x.lineWidth = 6; x.stroke(p); } } x.restore();
  };

  // The logo in black on a small canvas, for the gold cup on the Road to Gold screen.
  B.badge = c => drawLogo(c.getContext('2d'), c.width / 2, c.height / 2, c.width * .94, '#17171c');

  // The gold logo on a canvas of its own shape, for the loading screen.
  B.gold = c => drawLogo(c.getContext('2d'), c.width / 2, c.height / 2, c.width * .94);

  // The logo in black, or in color c, w wide, on any canvas. Used on the small coin.
  B.mark = (x, cx, cy, w, c = '#17171c') => drawLogo(x, cx, cy, w, c);

  // ---------- the same logo on black cloth, as a badge and so on ----------
  const made = {}, sheet = (k, w, h, draw) => made[k] || (made[k] = (() => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; })());
  B.tex = {
    logo: () => sheet('logo', 512, 256, (x, w, h) => drawLogo(x, w / 2, h / 2, w * .9)),
    flag: () => sheet('flag', 512, 256, (x, w, h) => { x.fillStyle = '#17171c'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffc531'; x.fillRect(0, 0, w, 14); x.fillRect(0, h - 14, w, 14); drawLogo(x, w / 2, h / 2, w * .74); }),
    wrist: () => sheet('wrist', 512, 64, (x, w, h) => { x.fillStyle = '#17171c'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffc531'; x.fillRect(0, 0, w, 5); x.fillRect(0, h - 5, w, 5); for (let i = 0; i < 4; i++) drawLogo(x, (i + .5) * w / 4, h / 2, 88, '#ffc531'); }),
    paddle: () => sheet('paddle', 256, 288, (x, w, h) => {
      const r = 58; x.beginPath(); x.moveTo(r, 6); x.arcTo(w - 6, 6, w - 6, h - 6, r); x.arcTo(w - 6, h - 6, 6, h - 6, r); x.arcTo(6, h - 6, 6, 6, r); x.arcTo(6, 6, w - 6, 6, r); x.closePath(); x.clip(); x.fillStyle = '#1b1b20'; x.fillRect(0, 0, w, h);
      x.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < w; i += 8) for (let j = i / 8 % 2 * 6; j < h; j += 12) x.fillRect(i, j, 6, 6); x.strokeStyle = '#ffc531'; for (const [a, l] of [[0, 14], [26, 8]]) { x.lineWidth = l; x.beginPath(); x.moveTo(110 + a, h); x.lineTo(w, h - 105 + a * .8); x.stroke(); } drawLogo(x, w / 2, h * .42, w * .8);
    }),
  };
  const mats = {}; B.mat = k => mats[k] || (mats[k] = new THREE.MeshLambertMaterial({ map: B.tex[k](), ...(k === 'logo' ? { alphaTest: .45 } : k === 'paddle' ? { transparent: true } : {}) }));

  // Paint on the ground: soft, so the ball and the lines always stand out.
  B.onFloor = (g, x, z, w, op = .7) => {
    if (!B.on) return; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), new THREE.MeshLambertMaterial({ map: B.tex.logo(), transparent: true, opacity: op, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, .011, z); m.receiveShadow = true; g.add(m);
  };
  // A waving flag on a pole. Reads the right way round from both sides. Returns { root, tick }.
  B.flag = (h = 3.4, w = 1.7) => {
    const root = new THREE.Group(), M = G.mat; root.add(G.mesh(G.shapes.cyl(.04, .05, h, 8), M('#e9ecf2'), 0, h / 2, 0), G.mesh(G.shapes.sph(.075, 10), M('#ffc531', { glow: .2 }), 0, h + .04, 0));
    const N = 9, front = new THREE.PlaneGeometry(w, w / 2, N, 1), back = front.clone(), u = back.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i)); back.setIndex([...back.index.array].reverse()); const nb = back.attributes.normal; for (let i = 0; i < nb.count; i++) nb.setZ(i, -1);
    const m = B.on ? B.mat('flag') : M('#ffc531'), x0 = w / 2 + .04, y0 = h - w / 4 - .05; for (const q of [front, back]) root.add(G.mesh(q, m, x0, y0, 0)); const P = [front.attributes.position, back.attributes.position], o = Math.random() * 6;
    return { root, tick(t) { for (const p of P) { for (let i = 0; i < p.count; i++) { const k = p.getX(i) / w + .5; p.setZ(i, Math.sin(t * 4 + o - k * 5) * .13 * k); } p.needsUpdate = true; } } };
  };
  // The championship cup's black base, with the logo front and back.
  B.plinth = cup => {
    if (!B.on) return; const S = G.shapes, M = G.mat, b = new THREE.Group(); b.position.y = -.14; cup.add(b); b.add(G.mesh(S.cyl(.36, .4, .28, 32), M('#17171c')), G.mesh(S.cyl(.37, .37, .03, 32), M('#ffc531', { glow: .3 }), 0, .14, 0), G.mesh(S.cyl(.415, .415, .035, 32), M('#ffc531', { glow: .3 }), 0, -.13, 0));
    const g = new THREE.CylinderGeometry(.372, .405, .235, 14, 1, true, -.62, 1.24), m = new THREE.MeshBasicMaterial({ map: B.tex.logo(), alphaTest: .4 }); for (const a of [0, Math.PI]) { const p = G.mesh(g, m, 0, .005, 0, false); p.rotation.y = a; b.add(p); }
  };

  // With the branding off, its clothes and paddle go and the title screen is the earlier one.
  if (!B.on) {
    for (const k in G.ITEMS) G.ITEMS[k] = G.ITEMS[k].filter(i => !i.brand); G.PADDLES = G.PADDLES.filter(p => !p.brand);
    const t = globalThis.document?.getElementById('title'); if (t) { t.querySelector('source').remove(); t.querySelector('img').src = 'art/title.webp'; t.className = 'plain'; }
  }
})();
