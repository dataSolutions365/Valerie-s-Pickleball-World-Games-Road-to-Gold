// The sports wheelchair: the model, and how a player in it pushes, turns, swings, leans, spins and dances.
// How they play (speed, reach, shots) is in sim.js and is the same for everyone.
(() => {
  const T = THREE, PI = Math.PI, sin = Math.sin, cos = Math.cos, { clamp } = G, mesh = G.mesh, M = G.mat;
  const SEAT = .5, R = .31, AXLE = -.03, FRONT = .3, CAMBER = .15, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const cache = {}, geo = (k, f) => cache[k] || (cache[k] = f()), up = new T.Vector3(0, 1, 0), v = new T.Vector3(), u = new T.Vector3(), h0 = new T.Vector3(), q0 = new T.Quaternion();
  const ring = (r, t) => geo('r' + [r, t], () => new T.TorusGeometry(r, t, 8, 36).rotateY(PI / 2)), box = (x, y, z) => geo('b' + [x, y, z], () => new T.BoxGeometry(x, y, z)), wheelPart = (r, w) => geo('w' + [r, w], () => new T.CylinderGeometry(r, r, w, 18).rotateZ(PI / 2));
  // All the spokes of a wheel in one piece: crossed pairs from the hub to the rim.
  const spokes = () => geo('spokes', () => {
    const pos = [], nor = [], idx = [], one = new T.CylinderGeometry(.0045, .0045, .262, 5), m = new T.Matrix4(), n = 16;
    for (let i = 0; i < n; i++) { const g = one.clone().translate(0, .131, 0), a = i / n * 2 * PI; m.makeRotationX(a + (i % 2 ? .16 : -.16)); g.applyMatrix4(m); g.translate(i % 2 ? .012 : -.012, 0, 0); const at = pos.length / 3; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (const k of g.index.array) idx.push(k + at); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
  });
  const tube = (p, m, a, b, r = .014) => { v.set(...a); u.set(...b).sub(v); const l = u.length(), o = mesh(geo('t' + [r, l.toFixed(3)], () => new T.CylinderGeometry(r, r, l, 9)), m, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); o.quaternion.setFromUnitVectors(up, u.normalize()); p.add(o); return o; };

  G.inChair = look => !!look?.chair && look.chair !== 'none';

  // Seats a finished character in the chair. P holds the character's joints.
  G.buildChair = (P, L, form) => {
    const g = new T.Group(), black = M('#1b1d24'), paint = M(L.chairCol), steel = M('#c9d1de'), pad = M('#2a2d37'), w = Math.max(.265, .2 * form.x(0) + .08), s0 = w - .075, wheels = [], casters = [];
    for (const s of [-1, 1]) {
      const hub = new T.Group(), spin = new T.Group(); hub.position.set(s * w, R, AXLE); hub.rotation.z = s * CAMBER; hub.add(spin); g.add(hub);
      const rim = mesh(ring(.25, .008), steel); rim.position.x = s * .034; spin.add(mesh(ring(.288, .022), black), mesh(ring(.264, .012), paint), rim, mesh(spokes(), steel, 0, 0, 0, false), mesh(wheelPart(.034, .06), paint)); wheels.push(spin);
      const cs = mesh(wheelPart(.045, .026), black, s * s0 * .72, .045, FRONT); casters.push(cs); g.add(cs); tube(g, paint, [s * s0 * .72, .07, FRONT], [s * s0 * .8, .36, FRONT - .07], .012);
      tube(g, paint, [s * s0, .385, -.2], [s * s0, .385, .19]); tube(g, paint, [s * s0, .385, .19], [s * .1, .1, .4]); tube(g, paint, [s * s0, .385, -.2], [s * (s0 + .01), .66, -.235]); tube(g, paint, [s * s0, .385, AXLE], [s * w * .96, R, AXLE], .017);
      const guard = mesh(box(.012, .15, .26), pad, s * (s0 + .012), .47, -.03); g.add(guard);
    }
    tube(g, paint, [-w, R, AXLE], [w, R, AXLE], .018); tube(g, paint, [-.1, .1, .4], [.1, .1, .4]);
    g.add(mesh(box(.24, .018, .14), black, 0, .112, .37), mesh(box(1, .05, .36), pad, 0, .405, -.01), mesh(box(1, .2, .03), pad, 0, .58, -.232), mesh(box(1, .03, .034), paint, 0, .69, -.236)); g.children.slice(-3).forEach((o, i) => { o.scale.x = 2 * s0 - (i ? .01 : .03); if (i) o.rotation.x = -.12; });
    tube(g, paint, [0, .3, -.06], [0, .12, -.24], .011); const tip = mesh(wheelPart(.03, .03), black, 0, .1, -.25); casters.push(tip); g.add(tip); // small wheel that stops it tipping over backward
    P.rig.add(g); P.rig.rotation.order = 'YXZ'; const tw = P.twist = new T.Group(); P.hips.add(tw); tw.add(P.torso); P.hips.position.y = SEAT;
    P.chair = { g, w, wheels, casters, seat: SEAT, lap: Math.max(1, form.leg) };
    // Skirts and long hems lie over the lap instead of hanging down.
    P.hips.children.forEach(o => { if (!o.isMesh) return; let a = o.geometry; a.computeBoundingBox(); const bb = a.boundingBox; if (bb.min.z < -.19) { a = o.geometry = a.clone(); const z = a.attributes.position; for (let i = 0; i < z.count; i++) z.setZ(i, Math.max(-.19, z.getZ(i))); } if (bb.max.x < .2 * form.x(0) + .03 || bb.min.y > -.02) return; const n = o.geometry = a.clone(), p = n.attributes.position, w = n.attributes.normal, top = bb.max.y, len = top - bb.min.y; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = (top - y) / len, f = Math.max(0, z / (Math.hypot(x, z) || 1)), lap = t * f; p.setY(i, top - len * t * (.42 - .36 * f) + .035 * sin(PI * t) * f); p.setX(i, x * (1 - .24 * t * (1 - f * .4))); p.setZ(i, z * (z < 0 ? 1 - .3 * t : 1) + lap * .13); v.set(w.getX(i), w.getY(i) + f * (w.getX(i) * x + w.getZ(i) * z < 0 ? -1.6 : 1.6), w.getZ(i)).normalize(); w.setXYZ(i, v.x, v.y, v.z); } });
    legs(P);
  };
  const legs = (P, k = 0) => { P.lL.rotation.set(-1.46, 0, .03 + k); P.lR.rotation.set(-1.46, 0, -.03 + k); P.kL.rotation.set(1.34, 0, 0); P.kR.rotation.set(1.34, 0, 0); };

  // Turns the wheels by exactly as far as the player rolled and turned since the last frame.
  G.chairRoll = (P, st) => {
    const c = P.chair, r = P.rig.parent, k = r.scale.x || 1, ry = r.rotation.y, px = P.rig.position.x, pz = P.rig.position.z, x = r.position.x + (px * cos(ry) + pz * sin(ry)) * k, z = r.position.z + (pz * cos(ry) - px * sin(ry)) * k, yaw = ry + P.rig.rotation.y, o = st.at || { x, z, yaw }; st.at = { x, z, yaw };
    const dx = x - o.x, dz = z - o.z; let dy = (yaw - o.yaw) % (2 * PI); if (dy > PI) dy -= 2 * PI; if (dy < -PI) dy += 2 * PI; if (Math.hypot(dx, dz) > .9) return st.roll = [0, 0]; const f = (dx * sin(yaw) + dz * cos(yaw)) / P.rig.scale.y;
    const go = [f + c.w * dy, f - c.w * dy]; c.wheels.forEach((q, i) => q.rotation.x += go[i] / R); c.casters.forEach(q => q.rotation.x += f / .045); return st.roll = go;
  };

  // Puts a hand on a spot given in the chair's own space.
  const hand = (P, q, x, y, z, k) => {
    const a = .2, b = .19, sh = P['a' + q], el = P['e' + q]; P.torso.updateWorldMatrix(true, false); P.rig.localToWorld(v.set(x, y, z)); P.torso.worldToLocal(v); v.sub(sh.position); const d = clamp(v.length(), .14, .384), e = Math.acos(clamp((d * d - a * a - b * b) / (2 * a * b), -1, 1));
    h0.set(0, -a - b * cos(e), b * sin(e)).normalize(); q0.setFromUnitVectors(h0, v.normalize()); sh.quaternion.slerp(q0, k); el.rotation.x += (-e - el.rotation.x) * k; el.rotation.y *= 1 - k; el.rotation.z *= 1 - k;
  };
  const onRim = (P, s, a, out, k) => { const c = P.chair, r = .262 + out; hand(P, s < 0 ? 'L' : 'R', s * (c.w + .02 + out * .5 - cos(a) * r * CAMBER), R + r * cos(a), AXLE + r * sin(a), k); };
  // One hand's push: grip behind the top of the wheel, drive it forward, let go low and swing back.
  G.chairHand = (P, st, s, dt) => {
    const ease = 1 - Math.exp(-dt * 22), go = st.pace > .06, back = st.roll?.[s < 0 ? 0 : 1] < 0, f = st.push % 1; if (!go) return onRim(P, s, .22, .012, ease * .5);
    const g = back ? 1 - f : f; if (g < .52) onRim(P, s, -.55 + ss(0, .52, g) * 1.75, 0, ease); else { const t = ss(.52, 1, g); onRim(P, s, 1.2 - 1.75 * t, .1 * sin(PI * t), ease); }
  };

  // Body, before the arms. s is what the character was asked to do (see update in art.js).
  G.chairBody = (P, st, dt, s, set) => {
    const ease = 1 - Math.exp(-dt * 16), k = Math.min(1, s.speed || 0); G.chairRoll(P, st); st.pace = Math.max(k, Math.min(1, Math.abs((st.roll[0] - st.roll[1]) / Math.max(dt, .004)) * .5)); st.push = (st.push || 0) + dt * (st.pace > .06 ? 1.05 + st.pace * .8 : 0);
    legs(P); P.hips.rotation.set(0, 0, 0); P.hips.position.y = SEAT; P.twist.rotation.y += ((s.twist || 0) - P.twist.rotation.y) * ease; const f = st.push % 1, work = f < .52 ? sin(f / .52 * PI) : 0;
    if (s.dive) set(P.torso, 1.02, 0, 0); else if (s.slide) set(P.torso, 1.32); else if (s.trick) set(P.torso, .3, -.35, -.3); else if (s.air) set(P.torso, s.leap ? -.16 : .12); else set(P.torso, s.ready ? .2 : k * .2 + work * .16 * st.pace + sin(st.run) * .01, 0, 0);
  };
  // The chair itself, after the arms: wheelies, leans, spins and bumps. Nobody falls out.
  G.chairTilt = (P, st, dt, s) => {
    const rig = P.rig, e = 1 - Math.exp(-dt * 13); let rx = 0, rz = 0, yaw = 0;
    if (st.cheer > 0) rx = -.26 - .1 * sin(st.run * 2.2); else if (s.air) rx = -.2; else if (s.dive) { rx = .14; rz = .1; }
    if (s.trick && !(st.spin > 0)) st.spin = .55; if (st.spin > 0) { st.spin = Math.max(0, st.spin - dt); yaw = 2 * PI * ss(0, 1, 1 - st.spin / .55); }
    if (s.dive) { P.aL.rotation.set(-2.05, 0, st.sw > 0 ? -.5 + (1 - st.sw / st.swT) * .8 : -.15); P.eL.rotation.set(-.08, 0, 0); onRim(P, 1, .7, 0, .6); }
    if (st.fall > 0) { st.fall = Math.max(0, st.fall - dt); const q = 1 - st.fall / 1.2; yaw = 4 * PI * (1 - (1 - q) * (1 - q)); rz = .13 * sin(q * 14) * (1 - q); P.torso.rotation.z = -rz * 2; onRim(P, -1, .1, .02, .5); onRim(P, 1, .1, .02, .5); }
    if (st.trip > 0) { st.trip = Math.max(0, st.trip - dt); const q = Math.min(1, (.75 - st.trip) / .12, st.trip / .35); rx = .3 * q; P.torso.rotation.x = .2 + .55 * q; onRim(P, -1, .5, 0, .5); onRim(P, 1, .5, 0, .5); }
    st.rx = (st.rx || 0) + (rx - (st.rx || 0)) * e; st.rz = (st.rz || 0) + (rz - (st.rz || 0)) * e; tilt(P, st.rx, yaw, st.rz);
  };
  // Leans back on the big wheels, or forward on the small ones, with the wheels staying on the ground.
  const tilt = (P, rx, yaw, rz, x = 0, y = 0, z = 0) => { const rig = P.rig, k = rig.scale.y, a = Math.abs(rx), dy = (rx < 0 ? R * (1 - cos(a)) - AXLE * sin(a) : FRONT * sin(a)) + P.chair.w * Math.abs(sin(rz)), dz = rx < 0 ? R * sin(a) : FRONT * (1 - cos(a)); rig.rotation.set(rx, yaw, rz); rig.position.set(x + sin(yaw) * dz * k, y + dy * k, z + cos(yaw) * dz * k); };

  // ---------- dances ----------
  // The upper body keeps its moves. Steps become rolls and turns, hops become wheelies, and the acrobatics get their own version.
  const OWN = {
    run(b, p) { p.z = .16 * sin(PI * b); p.torso[0] = .2 + .1 * cos(PI * b); },
    swing(b, p) { p.yaw = .5 * sin(PI * b / 2); },
    bus(b, p) { const t = b % 20; p.yaw = t >= 16 ? 2 * PI * ss(16, 19.4, t) : p.yaw; },
    skip(b, p) { p.yaw = .4 * sin(PI * b / 2); },
    strut(b, p) { p.yaw = .3 * sin(PI * b / 4); },
    afro(b, p) { p.yaw = .35 * sin(PI * b / 2); },
    shuffle(b, p) { const t = b % 8; p.yaw = t < 4 ? .9 * sin(PI * t / 2) : 2 * PI * ss(4, 7.6, t); },
    cart(b, p) { const t = b % 8, s = t < 4 ? 1 : -1, f = t % 4, k = ss(.4, 3.2, f), o = ss(.1, .7, f) * (1 - ss(3.3, 4, f)); p.yaw = s * 4 * PI * k; arms(p, 0, .5 + 1.05 * o, -.3 * (1 - o)); p.torso = [.05, 0, -s * .16 * o]; p.head = [0, 0, 0]; },
    flip(b, p) { const t = b % 6, on = ss(.5, 1.1, t) * (1 - ss(4.6, 5.2, t)); p.rx = -.5 * on - .05 * sin(PI * 2 * b) * on; p.yaw = 2 * PI * ss(1.4, 4.4, t); arms(p, mix(-.3, 0, on), mix(.3, 1.5 + .12 * sin(PI * b), on), mix(-.7, -.05, on)); if (t > 5.1) arms(p, 0, 2.7, 0); p.torso = [.28 * on, 0, 0]; p.head = [0, 0, 0]; },
    break(b, p) { const t = b % 13, on = ss(8, 8.8, t) * (1 - ss(11.9, 12.8, t)); p.yaw = t < 3.4 ? .6 * sin(PI * t) : 8 * PI * ss(3.4, 8.4, t); p.rx = -.55 * on; if (t >= 3.4) arms(p, mix(-.9, 0, on), mix(.15, 2.55, on), mix(-1.5, 0, on)); p.torso = [t < 3.4 ? .15 : mix(.4, .25, on), 0, .12 * sin(PI * b) * on]; p.head = [0, 0, 0]; },
  };
  const mix = (a, b, k) => a + (b - a) * k, arms = (p, x, z, e) => { p.aL = [x, 0, -z]; p.aR = [x, 0, z]; p.eL = [e, 0, 0]; p.eR = [e, 0, 0]; };
  G.seatDance = (id, b, p) => {
    const hop = p.y; p.rx = p.rz = p.hy = 0; if (OWN[id]) OWN[id](b, p); else p.yaw += p.x * (p.yaw ? 0 : .95) + p.hip[1] * .55; if (!p.rx) p.rx = -Math.min(.34, hop * 1.7);
    const d = p.x * sin(p.yaw) + p.z * cos(p.yaw); p.x = d * sin(p.yaw); p.z = d * cos(p.yaw); p.y = 0;
    p.torso[0] = clamp(p.torso[0], -.3, 1); p.torso[1] = clamp(p.torso[1] + p.hip[1] * .4, -1, 1); p.torso[2] = clamp(p.torso[2] * 1.15 + p.hip[2], -.5, .5); p.hip = [0, 0, 0]; const w = .05 * sin(PI * b); p.lL = [-1.46, 0, .03 + w]; p.lR = [-1.46, 0, -.03 + w]; p.kL = [1.34, 0, 0]; p.kR = [1.34, 0, 0];
  };
  G.seatPlace = (P, st, p, near) => { P.twist.rotation.y *= .8; tilt(P, p.rx * st.on, p.yaw, 0, p.x * near * st.on, 0, p.z * near * st.on); G.chairRoll(P, st); };
  // What the Locker says about dances that change in a wheelchair.
  G.SEAT_DANCE = { hop: 'Arms up and pop the front wheels for joy.', side: 'Turn, together, clap.', twist: 'Swivel side to side with the beat.', bus: 'The 70s line dance: rolls, turns, a full spin and a chicken flap.', swing: 'Shoot style: rock side to side and wave an arm.', run: 'Pump your arms and rock the wheels.', two: 'Quick, quick, slow, slow, then tip your hat.', dembow: 'Reggaeton style: loose shoulders and rolling hands.', fiesta: 'Latin party style: turn, spin and get every hand in the air.', afro: 'Afrobeats style: loose shoulders and quick turns.', piano: 'Amapiano style: easy shoulders and smooth turns.', strut: 'Sharp arms, like a parade leader.', skip: 'Griddy style: swing your arms, pop the front wheels, show off.', shuffle: 'Turn side to side, then spin.', glide: 'Roll backward as if the floor were ice.', bang: 'Hard rock: fists up, hair flying.', cart: 'Full-speed spins, one way and then the other.', flip: 'Balance on two wheels and turn all the way around.', break: 'Fast spins, then freeze on two wheels.' };
  G.danceInfo = (d, look) => G.inChair(look) && G.SEAT_DANCE[d.id] || d.d; G.danceName = (d, look) => G.inChair(look) && { cart: 'Wheel spins', flip: 'Wheelie turn' }[d.id] || d.n;
})();
