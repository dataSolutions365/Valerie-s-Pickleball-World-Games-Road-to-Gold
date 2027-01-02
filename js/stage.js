// Renderer, frame loop, and input from keyboard, touch and gamepad.
(() => {
  const T = THREE, S = G.S; let renderer, cur = null, scr = null, first = 0, drawn = 0, last = 0, slowFrames = 0, frames = 0; const $ = id => document.getElementById(id);
  const stage = G.stage = {
    t: 0, w: 1, h: 1, paused: false, get cur() { return cur; },
    init(canvas) {
      renderer = stage.renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; stage.quality(); addEventListener('resize', stage.resize); stage.resize(); requestAnimationFrame(loop);
    },
    quality(low = S.set.quality === 'low') { stage.low = low; renderer.setPixelRatio(low ? 1 : Math.min(devicePixelRatio || 1, 2)); renderer.shadowMap.enabled = !low; if (cur) { cur.scene.traverse(o => { if (o.isDirectionalLight) o.castShadow = !low; if (o.material) o.material.needsUpdate = true; }); } stage.resize(); },
    resize() { const el = renderer.domElement.parentElement, w = stage.w = el.clientWidth || innerWidth, h = stage.h = el.clientHeight || innerHeight; renderer.setSize(w, h, false); if (cur) { cur.camera.aspect = w / h; cur.frame?.(w / h); cur.camera.updateProjectionMatrix(); } },
    // scene object: { scene, camera, update(dt,t), frame(aspect), dispose() }
    set(o) { if (cur && cur !== o) { cur.dispose?.(); if (cur.scene) G.dispose(cur.scene); } cur = o; stage.paused = false; if (o) stage.resize(); slowFrames = frames = 0; curtain(o); },
    tick(dt) { if (!cur) return; if (!stage.paused) { stage.t += dt; pad(); cur.update?.(dt, stage.t); } renderer.render(cur.scene, cur.camera); lift(); },
  };
  // The loading screen over the start of a game. It gets a moment to appear, then the new world is drawn behind it, and it goes once that has worked.
  // A view with ready: false keeps it up until it is ready, for 7 seconds at most.
  const MOMENT = 450, curtain = o => { scr?.close(); scr = null; if (!o || o instanceof G.MenuView || !G.loading.on()) return; scr = G.loading.game(o); first = performance.now() + MOMENT; drawn = 0; const h = scr; setTimeout(() => h.close(), 9000); };
  const lift = () => { if (!scr || ++drawn < 3 || cur.ready === false && performance.now() - first < 7000) return; scr.close(); scr = null; };
  function loop(ms) {
    requestAnimationFrame(loop); if (stage.manual) return; const dt = Math.min(.05, (ms - last) / 1000 || .016); last = ms; if (document.hidden || scr && ms < first) return; stage.tick(dt);
    if (S.set.quality === 'auto' && !stage.low && !stage.paused) { frames++; if (dt > .034) slowFrames++; if (frames > 150) { if (slowFrames > 95) stage.quality(true); frames = slowFrames = 0; } }
  }
  G.newScene = world => { const s = new T.Scene(); s.add(world); s.fog = world.userData.fog; const c = new T.PerspectiveCamera(45, 1, .1, 420); return { scene: s, camera: c, world }; };

  // ---------- input ----------
  // Two virtual pads. a = main action, b/c = alternates, p = power, j = jump, dive or trick shot, moves in x (right) and z (toward camera).
  const P = () => ({ x: 0, z: 0, kx: 0, kz: 0, sx: 0, sz: 0, gx: 0, gz: 0, mx: 0, mz: 0, a: null, to: null, on: {} }), pads = [P(), P()], keys = {};
  const inp = G.input = { pads, local2: false, listeners: new Set(), touch: matchMedia('(pointer:coarse)').matches };
  const MAP1 = { KeyJ: 'a', Space: 'a', KeyK: 'b', KeyL: 'c', KeyE: 'p', KeyI: 'j', KeyQ: 'j' }, MAP2A = { KeyF: 'a', Space: 'a', KeyG: 'b', KeyH: 'c', KeyT: 'p', KeyR: 'j' }, MAP2B = { Comma: 'a', Period: 'b', Slash: 'c', KeyM: 'p', KeyN: 'j', Enter: 'p' };
  inp.fire = (pad, btn, down) => { if (!!pads[pad].on[btn] === down) return; pads[pad].on[btn] = down; if (!stage.paused) for (const f of inp.listeners) f(pad, btn, down); };
  const merge = p => { p.x = G.clamp(p.kx + p.sx + p.gx + p.mx, -1, 1); p.z = G.clamp(p.kz + p.sz + p.gz + p.mz, -1, 1); };
  const dirs = () => { const k = c => keys[c] ? 1 : 0, two = inp.local2, a = pads[0], b = pads[1]; a.kx = k('KeyD') - k('KeyA') + (two ? 0 : k('ArrowRight') - k('ArrowLeft')); a.kz = k('KeyS') - k('KeyW') + (two ? 0 : k('ArrowDown') - k('ArrowUp')); b.kx = two ? k('ArrowRight') - k('ArrowLeft') : 0; b.kz = two ? k('ArrowDown') - k('ArrowUp') : 0; merge(a); merge(b); };
  const typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  addEventListener('keydown', e => {
    if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return; G.audioStart(); if (e.code === 'Escape' || e.code === 'KeyP') { G.onPause?.(); return; }
    if (!inp.active) return; const m1 = inp.local2 ? MAP2A : MAP1, c = e.code; if (m1[c] || MAP2B[c] || /^Arrow|^Key[WASD]$/.test(c)) e.preventDefault(); if (keys[c]) return; keys[c] = true; if (/^Arrow|^Key[WASD]$/.test(c)) mouse.on = false; else if (m1[c] && performance.now() - mouse.t > 6000) mouse.on = false; if (m1[c]) inp.fire(0, m1[c], true); if (inp.local2 && MAP2B[c]) inp.fire(1, MAP2B[c], true); dirs();
  });
  addEventListener('keyup', e => { const c = e.code, m1 = inp.local2 ? MAP2A : MAP1; keys[c] = false; if (m1[c]) inp.fire(0, m1[c], false); if (inp.local2 && MAP2B[c]) inp.fire(1, MAP2B[c], false); dirs(); });
  inp.clear = () => { for (const k in keys) keys[k] = false; pads.forEach(p => { Object.assign(p, P()); }); Object.assign(mouse, { on: false, from: null }); const kn = $('knob'); if (kn) kn.style.transform = ''; }; addEventListener('blur', inp.clear);
  addEventListener('pointerdown', e => { G.audioStart(); if (e.pointerType === 'touch' && !inp.touch) { inp.touch = true; document.body.classList.add('touch'); } else if (e.pointerType === 'mouse' && inp.touch && G.update('mouse') && !matchMedia('(pointer:coarse)').matches) { inp.touch = false; document.body.classList.remove('touch'); } });
  function pad() { let gs = []; try { gs = navigator.getGamepads?.() || []; } catch (e) { return; } let n = 0; for (const g of gs) { if (!g || n > 1) continue; const p = pads[n], dz = v => Math.abs(v) > .22 ? v : 0; p.gx = dz(g.axes[0] || 0); p.gz = dz(g.axes[1] || 0); merge(p); if (inp.active) [['a', 0], ['b', 2], ['c', 3], ['p', 1], ['j', 5]].forEach(([b, i]) => { const d = !!g.buttons[i]?.pressed, k = 'g' + b; if (d !== !!p[k]) { p[k] = d; inp.fire(n, b, d); } }); n++; } }
  // ---------- mouse, on a computer ----------
  // Each view with a mouseStep turns the pointer into movement, and says with mouseMap which action each mouse button and wheel direction plays.
  // The pointer only takes over once it has been moved on purpose, and steering with the keys takes over again.
  const mouse = inp.mouse = { on: false, x: 0, y: 0, t: 0, from: null, map: {}, held: {}, wheel: 0 }, HAND = ['left', 'press', 'right'], SAYS = { left: 'Left click', right: 'Right click', press: 'Click wheel', up: 'Wheel up', down: 'Wheel down' };
  inp.mouseSet = () => G.update('mouse') && S.set.mouse && !inp.local2 && !inp.touch; inp.mouseOk = () => !!(inp.active && cur?.mouseStep && !cur.o.demo && !cur.o.watch && inp.mouseSet());
  inp.mouseMap = m => { mouse.map = m; for (const b of document.querySelectorAll('[data-btn]')) b.dataset.m = SAYS[Object.keys(m).find(k => m[k] === b.dataset.btn)] || ''; };
  const court = e => !(e.target.closest && e.target.closest('button,a,input,select,label,#ui>*,[role=alertdialog],#toasts')), at = e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.t = performance.now(); };
  addEventListener('mousemove', e => {
    if (!e.movementX && !e.movementY) return; at(e); if (!inp.mouseOk() || mouse.on) return;
    if (!mouse.from) mouse.from = [e.clientX, e.clientY]; else if (Math.hypot(e.clientX - mouse.from[0], e.clientY - mouse.from[1]) > 14) { mouse.on = true; mouse.from = null; }
  });
  addEventListener('mousedown', e => { const b = mouse.map[HAND[e.button]]; if (!inp.mouseOk() || !b || !court(e)) return; e.preventDefault(); G.audioStart(); at(e); mouse.held[e.button] = b; mouse.on = true; inp.fire(0, b, true); });
  addEventListener('mouseup', e => { const b = mouse.held[e.button]; if (b) { mouse.held[e.button] = ''; inp.fire(0, b, false); } });
  addEventListener('contextmenu', e => { if (inp.mouseOk()) e.preventDefault(); });
  addEventListener('auxclick', e => { if (inp.mouseOk()) e.preventDefault(); });
  // One roll of the wheel is one shot, however many steps it sends.
  addEventListener('wheel', e => {
    if (!inp.mouseOk() || e.target.closest?.('#ui>*,[role=alertdialog]')) return; e.preventDefault(); const b = e.deltaY && mouse.map[e.deltaY < 0 ? 'up' : 'down'], n = performance.now(), fresh = n - mouse.wheel > 180; mouse.wheel = n;
    if (b && fresh) { G.audioStart(); inp.fire(0, b, true); pads[0].on[b] = false; }
  }, { passive: false });
  // Called every frame by the view: steers with { x, z } like a stick, `a` picks a side to hit to and `to` is a place on the court to run to.
  inp.steerMouse = (ok, s) => { document.body.classList.toggle('mouse', ok); const p = pads[0]; p.mx = s?.x || 0; p.mz = s?.z || 0; p.a = s?.a ?? null; p.to = s?.to || null; merge(p); };
  // floating stick on the left, buttons on the right
  inp.bindTouch = () => {
    // A phone sometimes never says that a finger was lifted. So the stick always follows the newest finger, and lets go once the phone's own
    // list of touches has none left on it. downs: where each finger on the stick started.
    const zone = $('stickzone'), base = $('stick'), knob = $('knob'), downs = new Map(); let id = null; const p = pads[0];
    const still = () => { p.sx = p.sz = 0; merge(p); knob.style.transform = ''; };
    const free = () => { downs.clear(); if (id === null) return; id = null; still(); base.classList.remove('on'); base.style.left = base.style.top = ''; };
    const take = (i, [x, y]) => { id = i; still(); const r = zone.getBoundingClientRect(); base.style.left = x - r.left + 'px'; base.style.top = y - r.top + 'px'; base.classList.add('on'); };
    zone.addEventListener('pointerdown', e => { e.preventDefault(); const o = [e.clientX, e.clientY]; downs.set(e.pointerId, o); take(e.pointerId, o); try { zone.setPointerCapture(e.pointerId); } catch (q) { } });
    addEventListener('pointermove', e => { if (e.pointerId !== id) return; const [ox, oy] = downs.get(id); let x = (e.clientX - ox) / 46, y = (e.clientY - oy) / 46; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } p.sx = x; p.sz = y; merge(p); knob.style.transform = `translate(${x * 34}px,${y * 34}px)`; });
    // With two fingers on the stick, lifting the newest gives it back to the other one.
    const up = e => { if (!downs.delete(e.pointerId) || e.pointerId !== id) return; const o = [...downs].pop(); if (o) take(...o); else free(); }; for (const e of ['pointerup', 'pointercancel']) addEventListener(e, up);
    for (const t of ['touchstart', 'touchend', 'touchcancel']) addEventListener(t, e => { if (downs.size && ![...e.touches].some(f => zone.contains(f.target))) free(); }, { capture: true, passive: true });
    for (const b of document.querySelectorAll('[data-btn]')) { const k = b.dataset.btn, d = e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); b.classList.add('down'); inp.fire(0, k, true); }, u = () => { b.classList.remove('down'); inp.fire(0, k, false); }; b.addEventListener('pointerdown', d); b.addEventListener('pointerup', u); b.addEventListener('pointercancel', u); b.addEventListener('contextmenu', e => e.preventDefault()); }
  };

  // Two thumbs on the screen can zoom the whole page on a phone, which pushes the buttons and the score out of sight. While a
  // game is being played the page stays still, and a page that is zoomed anyway goes back to full size when a game starts, pauses or ends. Menus can still be zoomed.
  {
    const vv = window.visualViewport, meta = document.querySelector('meta[name=viewport]'), css = document.createElement('style'); let act = !!inp.active, busy = 0;
    css.textContent = 'html.still,html.still body,html.still #stage,html.still #hud,html.still #hud *{touch-action:none!important}'; document.head.append(css);
    const unzoom = () => { if (busy || !vv || vv.scale < 1.02) return; const was = meta.content; busy = 1; meta.content = 'width=device-width,initial-scale=1,minimum-scale=1,maximum-scale=1,viewport-fit=cover,user-scalable=no'; setTimeout(() => { meta.content = was; scrollTo(0, 0); setTimeout(() => { busy = 0; }, 700); }, 300); };
    const set = v => { act = !!v; document.documentElement.classList.toggle('still', act); unzoom(); }; inp.still = unzoom; Object.defineProperty(inp, 'active', { get: () => act, set, configurable: true }); set(act);
    const stop = e => { if (act && e.cancelable && (e.type !== 'touchmove' || e.touches.length > 1)) e.preventDefault(); }; for (const e of ['gesturestart', 'gesturechange', 'touchmove', 'dblclick']) document.addEventListener(e, stop, { passive: false }); vv?.addEventListener('resize', () => act && unzoom());
  }

  // ---------- particle bursts, shared by every scene ----------
  G.Burst = class {
    constructor(scene, n = 260) { this.n = n; this.i = 0; this.p = new Float32Array(n * 3).fill(-99); this.c = new Float32Array(n * 3); this.v = Array.from({ length: n }, () => [0, 0, 0, 0, 9]); const g = this.g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(this.p, 3)); g.setAttribute('color', new T.BufferAttribute(this.c, 3)); this.m = new T.Points(g, new T.PointsMaterial({ size: .17, vertexColors: true, transparent: true, map: G.blobTex(), depthWrite: false })); this.m.frustumCulled = false; scene.add(this.m); this.tmp = new T.Color(); }
    go(x, y, z, cols, n = 14, sp = 3, up = 2, g = 9, life = .7) { for (let k = 0; k < n; k++) { const i = this.i = (this.i + 1) % this.n, a = Math.random() * 6.283, u = Math.random(); this.p.set([x, y, z], i * 3); this.v[i] = [Math.cos(a) * sp * u, up * (.4 + Math.random()), Math.sin(a) * sp * u, life * (.6 + Math.random() * .8), g]; this.tmp.set(Array.isArray(cols) ? G.pick(cols) : cols); this.c.set([this.tmp.r, this.tmp.g, this.tmp.b], i * 3); } this.g.attributes.color.needsUpdate = true; }
    tick(dt) { for (let i = 0; i < this.n; i++) { const v = this.v[i]; if (v[3] <= 0) continue; v[3] -= dt; if (v[3] <= 0) { this.p[i * 3 + 1] = -99; continue; } v[1] -= v[4] * dt; this.p[i * 3] += v[0] * dt; this.p[i * 3 + 1] = v[4] > 5 ? Math.max(.03, this.p[i * 3 + 1] + v[1] * dt) : this.p[i * 3 + 1] + v[1] * dt; this.p[i * 3 + 2] += v[2] * dt; } this.g.attributes.position.needsUpdate = true; }
  };
})();
