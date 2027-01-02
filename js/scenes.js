// Menu backdrop (your character on a court) and the medal ceremony.
(() => {
  const T = THREE, mesh = G.mesh, M = G.mat, S = G.shapes;
  G.MenuView = class {
    constructor(wid = 'beach', o = {}) {
      this.wid = wid; const w = G.world(wid); this.custom = o.custom; Object.assign(this, G.newScene(G.buildWorld(w, { weather: o.weather || (wid === 'candy' || wid === 'golden' ? 'sprinkle' : null), custom: o.custom, crowd: false }))); this.t0 = 0; this.spin = 0; this.mode = o.mode || 'char'; this.setLook(G.S.look);
      this.ball = mesh(new T.SphereGeometry(.12, 16, 12), new T.MeshLambertMaterial({ map: G.ballTex(), emissive: '#5a6a00', emissiveIntensity: .5 })); this.scene.add(this.ball);
    }
    setLook(look) { this.c?.dispose(); this.c = G.buildChar(look); this.scene.add(this.c.root); this.c.root.position.set(0, 0, 4.4); }
    frame(a) { this.a = a; const w = G.stage.w, h = G.stage.h, c = this.camera, open = G.ui?.panelOpen; c.fov = a < .9 ? 44 : 34; // leave the side or the bottom free for the menu panel
      if (a < .9) c.setViewOffset(w, h, 0, h * (open ? .3 : .16), w, h); else c.setViewOffset(w, h, -w * (open ? .3 : .25), 0, w, h); }
    update(dt, t) {
      this.t0 += dt; this.world.userData.tick(t, dt); const c = this.c, cam = this.camera, dn = this.showDance; if ((c.st.dance || '') !== (dn || '')) { c.st.dance = dn || ''; if (dn) c.st.danced = ''; } if (dn) { G.groove(dn); c.st.sw = 0; } c.root.rotation.y = this.spin + Math.sin(t * .5) * .18; c.update(dt, { speed: 0, wave: this.t0 < 2.6 && !this.showPad, show: this.showPad });
      const h = c.parts.hold; if (this.showPad) { c.root.updateMatrixWorld(true); h.quaternion.copy(h.parent.getWorldQuaternion(new T.Quaternion()).invert()); h.scale.setScalar(1.4); } else if (h.scale.x > 1) { h.rotation.set(Math.PI * .8, 0, 0); h.scale.setScalar(1); }
     
      if (this.mode === 'court') { const q = t * .16; cam.position.set(Math.sin(q) * 11, 8, Math.cos(q) * 13); cam.lookAt(0, 0, 0); c.root.visible = this.ball.visible = false; return; }
      const by = Math.abs(Math.sin(t * 2.6)); this.ball.visible = !dn; this.ball.position.set(.95, .12 + by * 1.1, 4.7); this.ball.rotation.x = t * 3; if (!this.showPad && !dn && this.t0 > 3 && Math.floor(t / 5) !== this.lastS) { this.lastS = Math.floor(t / 5); c.swing(G.pick(['drive', 'lob', 'smash'])); }
      const far = (dn || c.parts.chair && G.ui?.panelOpen) && this.a < .9; // a phone shows little above the menu, so step back to fit the dance, or the wheelchair
      cam.position.set(Math.sin(t * .12) * .5, far ? 1.9 : 1.65, far ? 14.4 : 10.2); cam.lookAt(0, far ? .75 : .98, 4.4);
    }
  };
  // The opening show: two announcers at a desk by the court talk about the player, then the camera goes over the net and the match begins.
  G.DeskView = class {
    // o: { world, wx, lines: cues for G.caster.tell, onLine(words, who, i), onEnd() }
    constructor(o) {
      this.o = o; Object.assign(this, G.newScene(G.buildWorld(o.world, { weather: o.wx?.[0] }))); const s = this.scene, add = (...m) => s.add(...m), Z = this.z = 11.6; this.t0 = 0; this.i = -1; this.next = .9; this.who = -1; this.k = 0; this.ready = false;
      const LOOK = [{ gender: 'boy', skin: '#c98d5f', hair: 'side', hairCol: '#2b1b12', top: 'tux', bottom: 'jeans', botCol: '#1d2440', bod: 'big' }, { gender: 'girl', skin: '#8d5a3a', hair: 'bob', hairCol: '#1b1210', top: 'polo', topCol: '#c4263a', bottom: 'jeans', botCol: '#1d2440', face: 'lashes' }];
      this.cs = LOOK.map((l, i) => {
        const c = G.buildChar(l), P = c.parts, H = P.mouth.parent, black = M('#15171f'); c.root.position.set(i ? .62 : -.62, .3, Z - .75); P.hold.visible = false; add(c.root);
        const band = mesh(S.tor(.285, .022), black, 0, .02, -.02), arm = mesh(S.box(.012, .012, .17), black, -.24, -.09, .15), tip = mesh(S.sph(.026, 10), black, -.16, -.115, .25), open = this['m' + i] = mesh(S.sph(.05, 14), M('#5a1a1a', { basic: 1 }), 0, -.09, .232, false); arm.rotation.y = .5; H.add(band, arm, tip, open); for (const k of [-1, 1]) { const q = mesh(S.cyl(.07, .07, .05, 16), black, .275 * k, -.01, 0); q.rotation.z = Math.PI / 2; H.add(q); } open.visible = false; return c;
      });
      const floor = mesh(S.box(4.4, .3, 2.6), M('#1b346f'), 0, .15, Z - .4); floor.receiveShadow = true; add(floor, mesh(S.box(2.9, .74, .6), M('#10264a'), 0, .67, Z), mesh(S.box(3.1, .07, .78), M('#ffffff'), 0, 1.06, Z), mesh(S.box(2.92, .05, .62), M('#ffc531', { glow: .5 }), 0, .36, Z + .01));
      if (G.BRAND.on) { const q = mesh(new T.PlaneGeometry(1.1, .55), new T.MeshBasicMaterial({ map: G.BRAND.tex.logo(), transparent: true }), 0, .7, Z + .31, false); add(q); }
      G.caster.load('duo').finally(() => { this.ready = true; }); G.crowdLoad().then(() => { if (!this.off) { G.crowdBed(.5); G.crowd('big', .5); } });
    }
    dispose() { G.caster.leave(this); G.caster.quiet(); G.crowdBed(0); this.off = true; }
    frame(a) { this.a = a; this.camera.fov = a < .9 ? 46 : 34; }
    // Straight to the match.
    skip() { if (this.off) return; this.off = true; G.caster.quiet(); this.o.onEnd(); }
    update(dt, t) {
      this.t0 += dt; this.world.userData.tick(t, dt); const cam = this.camera, ph = this.a < .9, Z = this.z;
      // Waits a little for the voices. If they are slow, the show goes on with the words alone.
      if (!this.off && !this.fly && (this.ready || this.t0 > 7) && (this.next -= dt) <= 0) {
        if (++this.i < this.o.lines.length) { const l = G.caster.tell(this.o.lines[this.i]); this.who = l.who; this.talk = l.len; this.next = l.len + .22; this.o.onLine(l.text, l.who, this.i); } else { this.fly = .001; this.who = -1; G.crowd('big', 1); this.o.onLine('', -1, this.i); }
      }
      this.talk = Math.max(0, (this.talk || 0) - dt);
      this.cs.forEach((c, i) => {
        const on = i === this.who && this.talk > .25, P = c.parts, s = i ? -1 : 1; c.update(dt, { speed: 0, look: on ? s * .12 : s * (this.who < 0 ? .1 : .62) });
        const o = on ? Math.abs(Math.sin(t * 13) * .6 + Math.sin(t * 21.7) * .4) : 0, m = this['m' + i]; m.visible = o > .12; P.mouth.visible = !m.visible; m.scale.set(.85 - o * .25, .25 + o * .75, .35);
        // Hands on the desk. The one talking moves them.
        const g = on ? Math.sin(t * 4.3) * .3 : 0; P.aL.rotation.set(-.95 - Math.max(0, g), 0, .12); P.eL.rotation.set(-.55 - Math.max(0, g) * 1.2, 0, 0); P.aR.rotation.set(-.95 + Math.min(0, g), 0, -.12); P.eR.rotation.set(-.55 + Math.min(0, g) * 1.2, 0, 0); if (on) P.head.rotation.x += Math.sin(t * 6) * .05;
      });
      // The camera holds both, or moves in on whoever has just had a turn or two.
      const near = this.who >= 0 && this.i > 1 && this.i < this.o.lines.length - 1; this.k += ((near ? 1 : 0) - this.k) * Math.min(1, dt * 3); this.x = (this.x || 0) + ((near ? this.who ? .62 : -.62 : 0) - (this.x || 0)) * Math.min(1, dt * 4);
      const d = (ph ? 7.4 : 5.6) - this.k * (ph ? 2.3 : 1.7), y = ph ? 1.05 : 1.22; cam.position.set(this.x * .75 + Math.sin(t * .3) * .12, 1.75, Z + d); cam.lookAt(this.x, y, Z - .7);
      if (this.fly) { this.fly += dt; const q = Math.min(1, this.fly / 1.5), e = q * q * (3 - 2 * q); cam.position.set(0, 1.75 + Math.sin(e * Math.PI * .6) * 3.4, Z + d - e * 7); cam.lookAt(0, y * (1 - e), Z - .7 - e * 10); if (q >= 1) this.skip(); }
    }
  };
  G.CeremonyView = class {
    // o: { world, title, podium:[{name,look,me}] gold first, onEnd }
    constructor(o) {
      this.o = o; const w = o.world; Object.assign(this, G.newScene(G.buildWorld(w, { weather: 'sprinkle' }))); this.world.userData.court.visible = false; const s = this.scene, hs = [1.15, .8, .5], xs = [0, -1.75, 1.75], cs = ['#ffc531', '#cfd8e4', '#c9803f']; this.t0 = 0;
      const carpet = mesh(new T.PlaneGeometry(2.6, 16), M('#c4263a'), 0, .03, 5, false); carpet.rotation.x = -1.571; carpet.receiveShadow = true; const pad = mesh(S.cyl(5.4, 5.7, .3, 40), M('#1457d9'), 0, .02, 0); pad.receiveShadow = true; s.add(carpet, pad);
      this.pc = o.podium.slice(0, 3).map((p, i) => { const b = mesh(S.box(1.6, hs[i], 1.5), M('#ffffff'), xs[i], hs[i] / 2 + .15, 0); b.receiveShadow = true; s.add(b, mesh(S.box(1.64, .1, 1.54), M(cs[i], { glow: .25 }), xs[i], hs[i] + .12, 0)); const n = mesh(new T.PlaneGeometry(.7, .4 + 0), new T.MeshBasicMaterial({ map: this.num(i + 1, cs[i]), transparent: true }), xs[i], hs[i] * .5 + .12, .77, false); s.add(n); const c = G.buildChar({ ...p.look, medal: cs[i] }); c.root.position.set(xs[i], hs[i] + .17, 0); c.root.visible = false; s.add(c.root); if (G.inChair(p.look)) this.ramp(xs[i], hs[i] + .15, cs[i], n); return c; });
      const cup = this.cup = new T.Group(), g = M('#ffc531', { glow: .35 }); cup.add(mesh(S.cyl(.2, .26, .1, 18), M('#1d2440'), 0, .05, 0), mesh(S.cyl(.05, .09, .25, 12), g, 0, .22, 0), mesh(S.cyl(.26, .1, .36, 20), g, 0, .5, 0), mesh(S.sph(.09, 14), M('#e9ff3a', { glow: .5 }), 0, .76, 0)); for (const q of [-1, 1]) { const h = mesh(S.tor(.13, .026), g, .27 * q, .52, 0); cup.add(h); } cup.visible = false; s.add(cup); this.flags = G.BRAND.on ? [-4.6, 2.5].map(x => { const f = G.BRAND.flag(3.2, 1.6); f.root.position.set(x, .15, -2.4); s.add(f.root); return f; }) : []; const real = G.model('trophy', 1.05, .1, '#ffdc7a'), basic = cup.children.slice(); cup.add(real); G.BRAND.plinth(cup); if (G.BRAND.on) cup.scale.setScalar(.86); real.onReady = () => cup.remove(...basic);
      this.burst = new G.Burst(s, 900); this.next = 1; G.sfx('cheer');
    }
    // A ramp up the front of the step, for a medal winner in a wheelchair. The place number moves onto it.
    ramp(x, h, col, num) {
      const l = h * 1.9, w = .62, g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-w, 0, l, w, 0, l, w, h, 0, -w, h, 0, -w, 0, 0, w, 0, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 0, 3, 1, 5, 2]); const q = g.toNonIndexed(); q.computeVertexNormals(); const o = new T.Group(); o.position.set(x, .05, .76); this.scene.add(o); o.add(mesh(q, M('#eef2fa'), 0, 0, 0)); const a = Math.atan2(h, l), len = Math.hypot(h, l);
      for (const s of [-1, 1]) { const e = mesh(S.box(.06, .07, len), M(col, { glow: .25 }), s * w, h / 2 + .03, l / 2); e.rotation.x = a; o.add(e); } num.position.set(x, .05 + h * .45 + .03, .76 + l * .55); num.rotation.x = a - Math.PI / 2; num.renderOrder = 1;
    }
    num(n, c) { const k = document.createElement('canvas'); k.width = 112; k.height = 64; const x = k.getContext('2d'); x.fillStyle = c; x.font = '700 60px "Lilita One", sans-serif'; x.textAlign = 'center'; x.fillText(n, 56, 54); return new T.CanvasTexture(k); }
    dispose() { G.caster.leave(this); }
    frame(a) { this.camera.fov = a < .8 ? 58 : 40; }
    update(dt, t) {
      const q = this.t0 += dt; G.caster.watch(this, dt); this.world.userData.tick(t, dt); this.burst.tick(dt); for (const f of this.flags) f.tick(t); this.world.userData.crowd?.userData.cheer(1.5);
      [2, 1, 0].forEach((i, k) => { const c = this.pc[i]; if (c && !c.root.visible && q > 1 + k * 1.5) { c.root.visible = true; if (i) c.st.cheer = 99; else { c.st.near = true; c.st.dance = G.danceOf(this.o.podium[0].look.dance).id; } G.sfx(i ? 'point' : 'win'); this.burst.go(c.root.position.x, 1.6, .4, G.COLS, 40, 2.6, 4, 7, 1); this.o.reveal?.(i); if (!i) { this.cup.visible = true; G.sfx('cheer'); } } }); this.pc.forEach(c => c.update(dt, { speed: 0 })); if (this.pc[0]?.st.dance) G.groove(this.pc[0].st.dance); this.cup.position.set(0, (G.BRAND.on ? 3.66 : 3.4) + Math.sin(q * 2) * .06, .2); this.cup.rotation.y = q;
      if (q > 3.8 && q > this.next) { this.next = q + .45 + Math.random() * .7; const x = (Math.random() - .5) * 22, y = 9 + Math.random() * 6, c = G.pick(G.COLS); G.sfx('firework'); for (let k = 0; k < 2; k++) this.burst.go(x, y, -14, [c, '#ffffff'], 60, 6, 4 - k * 6, 3, 1.3); }
      const a = Math.sin(q * .22) * .55, r = 10 - Math.min(2.1, q * .6), cam = this.camera; cam.position.set(Math.sin(a) * r, 2.7, Math.cos(a) * r); cam.lookAt(0, G.stage.h < 480 ? 1.45 : 1.75, 0);
    }
  };
})();
