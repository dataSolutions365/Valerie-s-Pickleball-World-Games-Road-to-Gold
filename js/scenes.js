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
