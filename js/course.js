// Obstacle course: a run down a themed track against rivals (or friends' times).
(() => {
  const T = THREE, mesh = G.mesh, M = G.mat, S = G.shapes, W = 3.1, $ = id => document.getElementById(id);
  // Seeded layout so every run of a course is the same.
  G.courseLayout = (wid, lvl = 0, seed = 0) => {
    const r = G.rng(G.hash('course' + wid) + seed), wi = G.world(wid)?.lv || 0, hard = G.clamp(wi / 10 + lvl * .1, 0, 1), rows = [], n = 17 + Math.round(hard * 7), gap = 8.6 - hard * 1.2; let z = 14, last = '';
    const kinds = ['hurdle', 'bar', 'crates', 'pit', 'roller', 'wall', 'hurdle', 'hammer', 'crates'];
    for (let i = 0; i < n; i++) { let k; do k = i < 5 ? ['hurdle', 'crates', 'bar', 'pit', 'wall'][i] : G.pick(kinds, r); while (k === last); last = k; const o = { k, z, i }; if (k === 'crates') { o.open = Math.floor(r() * 3); } if (k === 'roller') { o.v = (1.6 + hard * 1.8) * (r() < .5 ? -1 : 1); o.x = (r() - .5) * 4; } if (k === 'hammer') o.ph = r() * 6; if (k === 'pit') o.len = 1.9 + hard * .8; rows.push(o); const lane = Math.floor(r() * 3) - 1; o.coins = [0, 1, 2].map(j => ({ x: (k === 'crates' ? o.open - 1 : lane) * 1.9, z: z + 2.8 + j * 1.2 })); if (r() < .22) o.boost = { x: (Math.floor(r() * 3) - 1) * 1.9, z: z + 4 }; z += gap; }
    const len = z + 6; return { rows, len, gold: len / 7.5 + 1.2, silver: len / 6.5 + 1.5, bronze: len / 5 };
  };
  const LANE = [-1.9, 0, 1.9], RAMP = [1.5, .2];

  G.CourseView = class {
    // o: { world, layout, rivals:[{name,look,skill}], title, onEnd({time,place,coins,medal}), look, name }
    constructor(o) {
      this.o = o; const w = this.w = o.world, L = this.L = o.layout; this.low = w.g < 6;
      const wd = G.buildWorld(w, { court: false, weather: w.wx[1][0], strip: L.len, density: 2.2 }); Object.assign(this, G.newScene(wd)); const sc = this.scene; this.wd = wd;
      this.trackG = new T.Group(); sc.add(this.trackG); const edge = M(w.kitchen), bed = new T.MeshLambertMaterial({ color: w.court });
      let z = -8; const seg = (a, b) => { if (b - a < .1) return; const q = mesh(new T.BoxGeometry(W * 2, .5, b - a), bed, 0, -.22, -(a + b) / 2, false); q.receiveShadow = true; this.trackG.add(q); for (const s of [-1, 1]) this.trackG.add(mesh(new T.BoxGeometry(.18, .62, b - a), edge, s * (W + .08), -.19, -(a + b) / 2, false)); };
      this.dyn = []; this.coins = []; this.boosts = [];
      for (const r of L.rows) {
        r.hit = {}; const g = new T.Group(); g.position.z = -r.z; this.trackG.add(g); r.g = g; const pole = (x, h, c = '#1d2440') => g.add(mesh(S.cyl(.07, .07, h, 8), M(c), x, h / 2, 0));
        if (r.k === 'hurdle') { for (const x of [-W, 0, W]) pole(x, .62); for (let i = 0; i < 6; i++) g.add(mesh(S.box(W / 3, .2, .1), M(i % 2 ? '#ffffff' : '#ff5a4f'), -W + W / 6 + i * W / 3, .58, 0)); }
        if (r.k === 'bar') { for (const x of [-W, W]) pole(x, 2.4); for (let i = 0; i < 6; i++) g.add(mesh(S.box(W / 3, .8, .16), M(i % 2 ? '#ffc531' : '#1d2440'), -W + W / 6 + i * W / 3, 1.5, 0)); g.add(mesh(S.box(W * 2, .1, .2), M('#ffffff'), 0, 1.08, 0)); }
        if (r.k === 'crates' || r.k === 'wall') r.boxes = LANE.map((x, i) => { if (r.k === 'crates' && i === r.open) return null; const b = new T.Group(); b.position.x = x; b.add(mesh(S.box(1.65, 1.5, .9), M('#c98a4a', { flat: 1 }), 0, .75, 0), mesh(S.box(1.72, .16, .96), M('#8a5a2c'), 0, 1.45, 0), mesh(S.box(1.72, .16, .96), M('#8a5a2c'), 0, .08, 0)); const d = mesh(S.cyl(.42, .42, .05, 20), M('#ff5a4f'), 0, .78, .46); d.rotation.x = 1.571; const e = mesh(S.cyl(.2, .2, .06, 18), M('#ffffff'), 0, .78, .47); e.rotation.x = 1.571; b.add(d, e); g.add(b); return b; });
        if (r.k === 'pit') { seg(z, r.z - r.len / 2); z = r.z + r.len / 2; const q = mesh(new T.PlaneGeometry(W * 2, r.len), M({ meadow: '#4aa3d8', forest: '#5a3417', ruins: '#2f6a5a', volcano: '#ff5a1f', beach: '#25a9c9', snow: '#7fb6e6', atlantis: '#04304f', space: '#05060f', candy: '#ff5f9e' }[w.id] || '#1d1a2e', { basic: 1 }), 0, -.42, 0, false); q.rotation.x = -1.571; g.add(q); for (const s of [-1, 1]) g.add(mesh(S.box(W * 2, .06, .16), M('#ffc531', { basic: 1 }), 0, .04, s * (r.len / 2 + .1), false)); }
        if (r.k === 'roller') { const m = G.hazardModel(({ meadow: 'sheep', forest: 'pumpkin', ruins: 'scarab', beach: 'crab', snow: 'penguin', candy: 'gummy', space: 'asteroid', atlantis: 'jelly', city: 'drone' })[w.id] || 'tumble', .6); m.root.scale.setScalar(({ asteroid: 1, tumble: 1 })[0] || 1.7); if (w.id === 'space' || w.id === 'city' || w.id === 'atlantis') m.root.position.y = .9; g.add(m.root); r.m = m; }
        if (r.k === 'hammer') { for (const x of [-W, W]) pole(x, 4.4); g.add(mesh(S.box(W * 2, .18, .18), M('#1d2440'), 0, 4.4, 0)); const h = r.arm = new T.Group(); h.position.y = 4.4; h.add(mesh(S.cyl(.05, .05, 3.2, 8), M('#8d95a8'), 0, -1.6, 0)); const pd = G.buildPaddle('classic'); pd.scale.set(6, 4.6, 6); pd.rotation.x = Math.PI; pd.position.y = -1.9; h.add(pd); g.add(h); }
        for (const c of r.coins) { const m = G.coinModel(); m.position.set(c.x, .75, -c.z); this.trackG.add(m); this.coins.push({ ...c, m }); }
        if (r.boost) { const m = new T.Group(); for (let i = 0; i < 3; i++) { const a = mesh(new T.CircleGeometry(.6, 3), M('#3ff0e0', { basic: 1 }), 0, .05, i * -.6, false); a.rotation.set(-1.571, 0, 1.571); m.add(a); } m.position.set(r.boost.x, 0, -r.boost.z); this.trackG.add(m); this.boosts.push(r.boost); }
      }
      seg(z, L.len + 14);
      const gate = (z0, txt) => { const g = new T.Group(); g.position.z = -z0; for (const s of [-1, 1]) g.add(mesh(S.cyl(.16, .2, 4.4, 10), M('#ffffff'), s * (W + .4), 2.2, 0)); for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) g.add(mesh(S.box(.6, .45, .2), M((i + j) % 2 ? '#ffffff' : '#1d2440'), -3.3 + i * .6, 4 + j * .45, 0)); for (let i = 0; i < 11; i++) { const q = mesh(new T.PlaneGeometry(.56, .6), M(i % 2 ? '#ffffff' : '#1d2440', { basic: 1 }), -2.8 + i * .56, .035, 0, false); q.rotation.x = -1.571; g.add(q); } this.trackG.add(g); if (G.BRAND.on) for (const s of [-1, 1]) { const f = G.BRAND.flag(3.6, 1.8); f.root.position.set(s < 0 ? -W - 2.6 : W + .9, 0, .6); g.add(f.root); this.flags.push(f); } }; this.flags = []; gate(0); gate(L.len);
      const mk = (look, name, lane, ai) => { const c = G.buildChar(look); sc.add(c.root); c.root.rotation.y = Math.PI; return { c, name, ai, x: lane, y: 0, d: -1.2, v: 0, vy: 0, slide: 0, stun: 0, boost: 0, inv: 0, done: 0, swing: 0, lane, net: 0 }; };
      this.run = [mk(o.look || G.S.look, o.name || G.S.name, o.lane || 0, 0)]; (o.rivals || []).forEach((r, i) => { const p = mk(r.look, r.name, r.lane ?? [-1.9, 1.9, -.95][i], r.skill || 0); p.net = r.net ? { i: r.i } : 0; this.run.push(p); }); this.me = this.run[0]; if (this.run.some(p => G.inChair(p.c.look))) this.addRamps();
      this.burst = new G.Burst(sc); this.time = 0; this.count = 3.6; this.got = 0; this.camX = 0;
      $('hud').hidden = false; $('hud').className = 'course'; $('hudTitle').textContent = o.title || ''; $('nA').textContent = 'Time'; $('nB').textContent = this.run.length > 1 ? 'Place' : 'Coins'; $('meter').hidden = $('style').hidden = true; $('btnP').hidden = true; $('wind').hidden = true; $('controls').className = 'course'; G.input.mouseMap({ left: 'a', right: 'b', up: 'c', down: 'c', press: 'c' }); const ch = G.inChair(this.me.c.look); $('lblA').textContent = ch ? 'Hop' : 'Jump'; $('lblB').textContent = ch ? 'Duck' : 'Slide'; $('lblC').textContent = 'Smash'; $('call').textContent = 'Gold under ' + L.gold.toFixed(1) + ' s'; $('keys').textContent = G.input.mouseSet() ? 'Your player follows the mouse · Left click ' + (ch ? 'hop · Right click duck' : 'jump · Right click slide') + ' · Roll the wheel to smash crates · Esc pause' : 'A and D or arrows steer · Space ' + (ch ? 'hop · K duck' : 'jump · K slide') + ' · L or J smash crates · Esc pause'; $('banner').className = '';
      this.onKey = (p, b, d) => { if (p || !d || this.count > 0) return; if (b === 'a') this.jump(this.me); if (b === 'b') this.slide(this.me); if (b === 'c') this.swing(this.me); }; G.input.listeners.add(this.onKey); this.extra = e => { if (e.code === 'KeyJ' && G.input.active) { e.stopImmediatePropagation(); this.count <= 0 && this.swing(this.me); } }; window.addEventListener('keydown', this.extra, true);
    }
    // With a wheelchair in the race, low ramps lead up to every hurdle and gap. They are for show: the jump and its timing are the same for everyone.
    addRamps() {
      const g = new T.BufferGeometry(), h = RAMP[1], l = RAMP[0], w = W - .02, P = [-w, 0, 0, w, 0, 0, w, h, -l, -w, h, -l, -w, 0, -l, w, 0, -l]; g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 0, 3, 1, 5, 2, 5, 4, 3, 5, 3, 2]); const q = g.toNonIndexed(); q.computeVertexNormals(); const line = new T.PlaneGeometry(W * 2 - .04, .1);
      for (const r of this.L.rows) { if (r.k !== 'hurdle' && r.k !== 'pit') continue; r.ramp = r.z - (r.k === 'pit' ? r.len / 2 + .2 : .75); const m = mesh(q, M('#2aa7e0'), 0, .03, l, false); m.receiveShadow = true; const o = new T.Group(); o.position.z = -r.ramp; o.add(m); for (const [a, c] of [[.12, '#ffffff'], [.93, '#ffc531']]) { const s = mesh(line, M(c, { basic: 1 }), 0, .045 + h * a, l * (1 - a), false); s.rotation.x = -Math.PI / 2 + Math.atan(h / l); o.add(s); } this.trackG.add(o); }
    }
    // How high the ramp is under this point of the track.
    rise(d) { for (const r of this.L.rows) if (r.ramp && d <= r.ramp && d > r.ramp - RAMP[0]) return .03 + RAMP[1] * (d - r.ramp + RAMP[0]) / RAMP[0]; return 0; }
    place(p) { const v = p.vx || 0, y = Math.max(p.y, this.rise(p.d)); p.vis = y > (p.vis || 0) ? y : Math.max(y, (p.vis || 0) - .03); p.c.root.position.set(p.x, p.vis, -p.d); p.c.root.rotation.y = Math.PI - (p.c.parts.chair ? Math.atan2(v, Math.max(3, p.v)) * .8 : v * .07); }
    dispose() { G.caster.leave(this); $('hud').classList.remove('party'); G.input.listeners.delete(this.onKey); window.removeEventListener('keydown', this.extra, true); document.body.classList.remove('mouse'); }
    // The runner heads for the pointer, side to side. The track does the rest.
    mouseStep() {
      const I = G.input, M = I.mouse, ok = I.mouseOk() && !this.end, me = this.me; let s = null;
      if (ok && M.on) { const c = this.camera; c.updateMatrixWorld(); const v = (this.rv = this.rv || new T.Vector3()).set(M.x / G.stage.w * 2 - 1, 1 - M.y / G.stage.h * 2, .5).unproject(c).sub(c.position), k = (-me.d - c.position.z) / v.z, x = G.clamp(c.position.x + v.x * k, -W + .35, W - .35), d = x - me.x; s = { x: G.clamp(d * 1.5 - (me.vx || 0) * .1, -1, 1), z: -1 }; }
      I.steerMouse(ok, s);
    }
    frame(a) { this.camera.fov = a < .7 ? 68 : 54; this.asp = a; }
    jump(p) { if (p.y <= 0.01 && !p.stun) { p.vy = this.low ? 5.2 : 6.4; p.slide = 0; if (p === this.me) G.sfx('jump'); } }
    slide(p) { if (p.y <= .01 && !p.stun) { p.slide = .75; if (p === this.me) G.sfx('whiff'); } else p.vy = Math.min(p.vy, -6); }
    swing(p) { if (p.stun) return; p.swing = .34; p.c.swing('drive'); if (p === this.me) G.sfx('whiff'); }
    trip(p, t = .75) { if (p.inv > 0) return; p.stun = t; p.inv = t + 1; p.v = .6; p.c.st.stun = t; if (p === this.me) { G.sfx('stun'); this.shake = .25; this.burst.go(p.x, 1.2, -p.d, '#ffc531', 14, 2, 2, 6, .6); } }
    update(dt, t) {
      this.mouseStep(); const L = this.L, me = this.me; this.wd.userData.tick(t, dt); this.burst.tick(dt); for (const f of this.flags) f.tick(t); for (const c of this.coins) c.m.rotation.y = t * 3;
      if (this.count > 0) { const a = Math.ceil(this.count - .6); this.count -= dt; const b = Math.ceil(this.count - .6); if (b < a) { if (b > 0) { G.sfx('count'); this.say(b); } else { G.sfx('go'); this.say('Go!'); this.count = 0; } } else if (a === 3 && !this.said) { this.said = 1; G.sfx('count'); this.say(3); } } else if (!this.end) this.time += dt;
      for (const r of L.rows) { if (r.m) { r.x += r.v * dt; if (Math.abs(r.x) > W - .6) { r.x = Math.sign(r.x) * (W - .6); r.v *= -1; } r.m.root.position.x = r.x; r.m.root.rotation.y = r.v > 0 ? 1.571 : -1.571; r.m.tick(t); } if (r.arm) { r.a = Math.sin(t * 1.9 + r.ph) * .85; r.arm.rotation.z = r.a; r.x = Math.sin(r.a) * 3.6; } }
      const I = G.input.pads[0]; for (const p of this.run) p.net ? this.follow(p, dt) : this.move(p, dt, I, t); this.o.online?.push?.(me, dt);
      const rank = 1 + this.run.filter(p => p !== me && (me.done ? p.done && p.done < me.done : p.d > me.d)).length; this.rank = rank;
      $('sA').textContent = (me.done || this.time).toFixed(1); $('sB').textContent = this.run.length > 1 ? rank + ' of ' + this.run.length : this.got; $('call').textContent = 'Gold under ' + L.gold.toFixed(1) + ' s · ' + Math.round(G.clamp(me.d / L.len, 0, 1) * 100) + '%';
      if (me.done && !this.end) { const medal = me.done <= L.gold ? 3 : me.done <= L.silver ? 2 : me.done <= L.bronze ? 1 : 0; this.medal = medal; this.end = medal && !this.o.online ? 5.4 : 2.4; this.say(['Finished!', 'Bronze!', 'Silver!', 'Gold!'][medal]); G.sfx('win'); G.sfx('cheer'); me.c.st.cheer = 5; for (let i = 0; i < 5; i++) this.burst.go((i - 2) * 1.2, 3, -L.len - 1, G.COLS, 26, 3, 4, 6, 1.4); }
      if (this.end && this.medal) { this.fin = (this.fin || 0) + dt; if (this.fin > .7) { const st = me.c.st, r = me.c.root; st.near = true; st.dance = G.danceOf(me.c.look.dance).id; me.v = 0; if (this.finYaw === undefined) { this.finYaw = Math.PI; $('hud').classList.add('party'); } r.rotation.y = this.finYaw *= Math.exp(-dt * 7); G.groove(st.dance); } }
      G.caster.watch(this, dt); if (this.end) { this.end -= dt; if (this.end <= 0 && !this.over) { this.over = true; this.o.onEnd({ time: me.done, place: rank, of: this.run.length, coins: this.got, medal: this.medal }); } }
      const c = this.camera, port = (this.asp || 1.6) < .8; this.camX += (me.x * .55 - this.camX) * Math.min(1, dt * 5); this.shake = Math.max(0, (this.shake || 0) - dt); const sh = G.S.set.shake ? this.shake * .4 : 0; const q = G.clamp(((this.fin || 0) - .7) * 1.2, 0, 1), e = q * q * (3 - 2 * q), mx = (a, b) => a + (b - a) * e; c.position.set(mx(this.camX, me.x) + (Math.random() - .5) * sh, mx((port ? 4.8 : 3.6) + me.y * .3, 1.9), -me.d + mx(port ? 6.6 : 5.4, port ? 5.2 : 4.6)); c.lookAt(mx(this.camX * .9, me.x), 1 + me.y * .2, -me.d - mx(5, 0));
      // carry sky, sun, weather and scenery along with the runner
      const z = -me.d; this.wd.userData.dome.position.z = z; this.wd.userData.far.position.z = z - 40; const sun = this.wd.userData.sun; sun.position.z = z + 6; sun.target.position.z = z - 4; if (this.wd.userData.rainPts) this.wd.userData.rainPts.position.z = z - 4;
    }
    say(t) { const b = $('banner'); b.className = ''; void b.offsetWidth; b.textContent = t; b.className = 'go'; }
    move(p, dt, I, t) {
      const L = this.L, run = this.count <= 0, me = p === this.me; p.stun = Math.max(0, p.stun - dt); p.inv = Math.max(0, p.inv - dt); p.slide = Math.max(0, p.slide - dt); p.swing = Math.max(0, p.swing - dt); p.boost = Math.max(0, p.boost - dt); let steer = 0;
      if (me) steer = I.x; else if (run && !p.done) steer = this.brain(p, dt);
      const top = (me ? 8.2 + (G.S.skills.speed || 0) * .03 + (I.z < -.4 ? .5 : 0) : 5.9 + p.ai * 2.2) * (p.boost ? 1.5 : 1) * (p.done ? .25 : 1); p.v += ((run && !p.stun ? top : 0) - p.v) * (1 - Math.exp(-dt * (p.stun ? 8 : 3.4))); const old = p.d; p.d += p.v * dt; if (p.done) p.d = Math.min(p.d, L.len + 5 + this.run.indexOf(p));
      const slick = this.w.grip < 4 ? 3.5 : 11; p.vx = (p.vx || 0) + (steer * 5.6 - (p.vx || 0)) * (1 - Math.exp(-dt * slick)); if (run) p.x = G.clamp(p.x + p.vx * dt, -W + .35, W - .35);
      const g = this.low ? 9.5 : 17; if (p.y > 0 || p.vy > 0) { p.vy -= g * dt; p.y += p.vy * dt; if (p.y <= 0) { p.y = 0; p.vy = 0; } }
      if (run && !p.done) for (const r of L.rows) {
        if (Math.abs(r.z - p.d) > 4) continue; const near = old < r.z + .3 && p.d >= r.z - .45, id = this.run.indexOf(p);
        if (r.k === 'hurdle' && near && !r.hit[id]) { if (p.d > r.z - .2) { r.hit[id] = 1; if (p.y < .5) this.trip(p); } }
        if (r.k === 'bar' && near && !r.hit[id] && p.d > r.z - .2) { r.hit[id] = 1; if (!p.slide) this.trip(p, .9); }
        if (r.boxes && !r.hit[id]) r.boxes.forEach((b, i) => { if (!b || !b.visible || Math.abs(p.x - LANE[i]) > 1.05) return; const dz = r.z - p.d; if (p.swing > 0 && dz > -.2 && dz < 1.9) { this.crack(r, b, i, me); if (r.k === 'wall') r.boxes.forEach((q, j) => { if (q?.visible) this.crack(r, q, j, false); }); } else if (dz < .75 && dz > -.3) { this.trip(p, .7); this.crack(r, b, i, me); if (r.k === 'wall') r.hit[id] = 1; } });
        if (r.k === 'pit' && p.d > r.z - r.len / 2 + .15 && p.d < r.z + r.len / 2 - .15 && p.y <= .02 && !p.inv) { this.trip(p, 1); p.d = r.z + r.len / 2 + .3; p.y = 1.6; p.vy = 1; if (me) G.sfx('boom'); }
        if (r.k === 'roller' && Math.abs(r.z - p.d) < .6 && Math.abs(r.x - p.x) < .72 && p.y < .9) this.trip(p); if (r.k === 'hammer' && Math.abs(r.z - p.d) < .5 && Math.abs(r.x - p.x) < .85) this.trip(p, .9);
      }
      if (me && run) { for (const c of this.coins) if (c.m.visible && Math.abs(c.z - p.d) < .6 && Math.abs(c.x - p.x) < .7 && p.y < 1.4) { c.m.visible = false; this.got++; G.sfx('coin'); this.burst.go(c.x, .8, -c.z, '#ffc531', 6, 1.4, 1.6, 5, .4); } }
      for (const b of this.boosts) if (Math.abs(b.z - p.d) < .8 && Math.abs(b.x - p.x) < .85 && p.y < .3 && !p.boost) { p.boost = 1.1; if (me) G.sfx('power'); }
      if (!p.done && p.d >= L.len) p.done = this.time;
      this.place(p); p.c.update(dt, { speed: p.v / 6.5, air: p.y > .05, slide: p.slide > 0, ready: !run });
    }
    // Another person's runner, placed from what their device reports.
    follow(p, dt) {
      const q = p.net; if (q.d !== undefined) { q.d += q.v * dt; const k = 1 - Math.exp(-dt * 12), x = p.x; p.d += (q.d - p.d) * k; p.x += (q.x - p.x) * k; p.y += (q.y - p.y) * k; p.v = q.v; p.vx = dt ? (p.x - x) / dt : 0; p.c.st.stun = q.stun ? .2 : 0; if (q.swing && !p.swing) p.c.swing('drive'); p.swing = q.swing; }
      this.place(p); p.c.update(dt, { speed: p.v / 6.5, air: p.y > .05, slide: !!q.slide, ready: this.count > 0 });
    }
    crack(r, b, i, me) { b.visible = false; this.burst.go(LANE[i], .8, -r.z, ['#c98a4a', '#8a5a2c', '#ffffff'], me ? 26 : 10, 3, 3, 9, .7); if (me) { G.sfx('smashcrate'); this.shake = .12; } }
    brain(p, dt) { // rivals read the next row and sometimes fluff it
      const r = this.L.rows.find(r => r.z > p.d - .2); if (!r) return 0; const dz = r.z - p.d, key = r.i; if (p.plan !== key) { p.plan = key; p.ok = Math.random() < .62 + p.ai * .34; p.tx = r.k === 'crates' ? LANE[r.open] + (Math.random() - .5) * .5 : p.lane * (Math.random() < .5 ? 1 : .5); p.did = false; }
      if (!p.did && p.ok) { if (r.k === 'hurdle' && dz < 2.1 || r.k === 'pit' && dz < r.len / 2 + .9 || r.k === 'roller' && dz < 2.4 && Math.abs(r.x - p.x) < 1.3) { this.jump(p); p.did = true; } if (r.k === 'bar' && dz < 2.4) { this.slide(p); p.did = true; } if (r.k === 'wall' && dz < 1.8) { this.swing(p); p.did = true; } }
      if (r.k === 'hammer' && dz < 4) return r.x > p.x ? -1 : 1; return G.clamp((p.tx - p.x) * 2, -1, 1);
    }
  };
})();
