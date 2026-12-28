// The rules and physics of pickleball, with no drawing code, so it can be
// tested in Node and run by an online host. Units are metres and seconds.
// Team 0 plays at +z (nearest the camera), team 1 at -z.
(() => {
  // People hit to the left, the middle or the right of the court: whichever way they hold as the paddle meets the ball.
  G.aimSide = x => Math.abs(x) > .35 ? Math.sign(x) * .8 : 0;
  const HW = 3.05, HL = 6.7, K = 2.13, NET = .88, R = .09, STEP = 1 / 120;
  G.COURT = { HW, HL, K, NET, R };
  // How solid each world's hazards are, matched to their models: r wide, centred from height a to height b. The ball bounces off with e of its speed
  // and leaves the ground at `up` or more, so it can be played. Players trip on `trip` things unless they jump, and cannot pass through the rest.
  G.SOLID = {
    crab: { n: 'crab', r: .34, a: .2, b: .2, e: .6, up: 3.3, trip: 1 }, scarab: { n: 'scarab', r: .31, a: .18, b: .18, e: .65, up: 3.3, trip: 1 }, penguin: { n: 'penguin', r: .22, a: .2, b: .46, e: .55, up: 3.2, trip: 1 },
    sheep: { n: 'sheep', r: .38, a: .38, b: .45, e: .2, up: 2.6 }, gummy: { n: 'gummy bear', r: .27, a: .26, b: .64, e: .9, up: 4.2 }, tumble: { n: 'tumbleweed', r: .45, a: .45, b: .45, e: .25, up: 2.8 },
    asteroid: { n: 'space rock', r: .4, a: 0, b: 0, e: .65, up: 2 }, drone: { n: 'drone', r: .32, a: -.18, b: 0, e: .5, up: 2 }, jelly: { n: 'jellyfish', r: .36, a: -.3, b: .05, e: .9, up: 3 },
    coconut: { n: 'coconut', r: .19, a: 0, b: 0, e: .6, up: 3.2, trip: 1 }, acorn: { n: 'acorn', r: .2, a: 0, b: 0, e: .6, up: 3.2, trip: 1 }, stone: { n: 'falling stone', r: .25, a: 0, b: 0, e: .5, up: 3, trip: 1 }, lava: { n: 'lava', r: .5, a: 0, b: 1.8, e: 0, up: 6 },
  };
  // Holding Swing: a tap shorter than TAP is a normal shot, then the power bar fills over FILL seconds. Past SAFE the ball is easier to hit out.
  // A full bar makes the ball SPEED faster, plus STR for each point of the hitter's own power (Strength skill and paddle). DIP is the topspin that
  // brings such a fast ball down inside the lines. MISS is how much likelier the computer is to miss it.
  const HOLD = G.HOLD = { TAP: .18, FILL: .7, SAFE: .7, SPEED: .4, STR: .09, DIP: 1.3, RISK: .34, MISS: .04 };
  const BODY = .24, TALL = 1.6; // how wide and tall a player is
  const { clamp } = G, rand = (a = 1) => (Math.random() * 2 - 1) * a;

  class Match {
    // cfg: { world, players:[{team,ctl,look,name,skill?,paddle?,skills?}], to, scoring:'rally'|'side', wx, hazards, powers, mod, skill, rules:'quick'|'official', even: no powers, so every paddle plays the same and serves sold for coins are off, hold: people can hold Swing to hit harder, solo: nobody is online }
    constructor(cfg) {
      if (cfg.rules === 'official') cfg = { ...cfg, ...G.OFFICIAL };
      this.cfg = cfg; const w = cfg.world, m = cfg.mod || {}; this.w = w;
      this.twice = cfg.rules === 'official'; // the real rule: a wheelchair player may let the ball bounce twice
      this.env = { g: m.g || w.g, bounce: m.bounce || w.bounce, grip: m.grip || w.grip, speed: w.speed * (m.speed || 1), wind: (m.wind ?? cfg.wx?.[2] ?? 0) };
      if (['rain', 'storm', 'snow', 'blizzard'].includes(cfg.wx?.[0]) && !m.grip) this.env.grip *= .7;
      this.to = cfg.to || 7; this.scoring = cfg.scoring || 'rally'; this.score = [0, 0]; this.t = 0; this.events = []; this.over = false; this.shots = 0; this.stats = { aces: 0, longRally: 0, perfects: 0, dinks: 0, smashes: 0, lobs: 0, powers: 0, points: 0, slams: 0, dives: 0, tricks: 0, left: 0, right: 0 };
      this.players = cfg.players.map((p, i) => {
        const pad = cfg.even ? G.EVEN_PADDLE : G.paddle(p.look?.paddle).s, sk = p.skills || {}, ai = p.ctl === 'ai', q = clamp(p.skill ?? .5, 0, 1);
        const mine = (p.serves || []).filter(id => !cfg.even || !G.serveStyle(id).cost), serves = mine.length ? mine : ['classic']; return { chair: !!p.look?.chair && p.look.chair !== 'none', serves, style: serves.includes(p.serve) ? p.serve : serves[0], str: ai ? 0 : sk.power || 0, i, team: p.team, ctl: p.ctl, name: p.name, look: p.look, skill: q, x: 0, z: 0, vx: 0, vz: 0, side: 0, stun: 0, slow: 0, item: null, fx: {}, armed: 0, y: 0, vy: 0, mv: null, down: 0, kind: 'drive', in: { x: 0, z: 0 }, plan: null, home: { x: 0, z: 0 },
          spd: ai ? 2.7 + q * 2.7 : 4.5 + (sk.speed || 0) * .13, reach: .95 + pad[3] * .06 + (sk.reach || 0) * .025 + (ai ? .1 : .18), power: pad[0] * .5 + (sk.power || 0) * .2 + (ai ? q * 3 : 0), control: clamp(.3 + pad[1] * .09 + (sk.control || 0) * .03 + (ai ? (q - .4) * .3 : 0), 0, .95), spin: pad[2] };
      });
      for (const T of [0, 1]) this.team(T).forEach((p, k) => p.side = k);
      this.doubles = this.players.length > 2;
      this.ball = { x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, ax: 0, live: false, last: 0, bounces: 0, hits: 0, served: false, fire: 0, trail: 0 };
      this.serving = cfg.firstServe ?? (Math.random() < .5 ? 0 : 1); this.serverNo = 2; this.server = null; this.state = 'pre'; this.wait = cfg.practice ? .4 : 1.2; this.meter = null; this.landing = null;
      this.haz = []; this.patches = []; this.rate = 1; this.orbs = []; this.orbT = 5; if (cfg.hazards) this.makeHazards(m.hazRate || 1);
      this.setupPoint();
    }
    team(T) { return this.players.filter(p => p.team === T); }
    emit(e, d) { this.events.push({ e, ...d }); }
    sgn(T) { return T === 0 ? 1 : -1; }
    // How many bounces this player may let the ball take before hitting it.
    maxB(p) { return this.twice && p.chair ? 2 : 1; }
    windNow() { const w = this.env.wind; if (!w) return 0; const id = this.cfg.wx?.[0]; return w * (id === 'breeze' || id === 'solar' ? .8 + .2 * Math.sin(this.t * .7) : Math.sin(this.t * .37 + 1) + .35 * Math.sin(this.t * 1.3)); }

    // ---------- point set-up ----------
    setupPoint() {
      const T = this.serving, tm = this.team(T); this.state = 'serve'; this.meter = null; this.landing = null; this.shots = 0; this.serveWait = 1.1 + Math.random() * .5;
      const even = this.score[T] % 2 === 0;
      if (!this.doubles) { this.server = tm[0]; this.server.side = even ? 0 : 1; this.team(1 - T)[0].side = this.server.side; }
      else this.server = this.pickServer(T);
      const b = this.ball; Object.assign(b, { live: false, off: null, served: false, bounces: 0, hits: 0, ax: 0, fire: 0, kick: null, vx: 0, vy: 0, vz: 0, last: T });
      for (const p of this.players) {
        const s = this.sgn(p.team), sx = s * (p.side === 0 ? 1 : -1) * 1.5; let z = HL + .35;
        if (this.doubles && p.team !== T && p.side !== this.server.side) z = K + .45; // receiver's partner starts at the kitchen
        if (p === this.server) z = HL + .45; p.home = { x: this.doubles || p === this.server || p.team !== T ? sx : 0, z: s * z }; p.plan = null; p.armed = 0; p.hold = null; p.pw = 0; p.fault = 0; p.mv = null; p.down = 0;
        if (this.t < .05) { p.x = p.home.x; p.z = p.home.z; }
      }
      this.emit('ready', { team: T });
    }
    pickServer(T) {
      const tm = this.team(T);
      if (this.scoring === 'rally') return tm.find(p => p.side === (this.score[T] % 2 === 0 ? 0 : 1)) || tm[0];
      if (this.serverNo === 1 || !this.lastServer || this.lastServer.team !== T) return this.lastServer = tm.find(p => p.side === 0);
      return this.lastServer;
    }
    callScore() { const s = this.serving, a = this.score[s], b = this.score[1 - s]; return this.doubles && this.scoring === 'side' ? a + ' – ' + b + ' – ' + this.serverNo : a + ' – ' + b; }

    // ---------- shots ----------
    // Solve a flight from the ball to (tx, tz) that lasts T seconds and clears the net.
    launch(tx, tz, T, o = {}) {
      const b = this.ball, dip = b.dip = o.dip || 1, g = this.env.g * dip, comp = o.comp ?? .5, ax = (o.curve || 0), wind = this.windNow() * comp, need = o.clear ?? .16; let vy, tn;
      for (let n = 0; n < 70; n++) { vy = (R - b.y) / T + g * T / 2; const vz = (tz - b.z) / T; tn = vz ? -b.z / vz : -1; if (tn <= 0 || tn >= T) break; if (b.y + vy * tn - g * tn * tn / 2 >= NET + R + need) break; T += .035; }
      b.vx = (tx - b.x) / T - (ax + wind) * T / 2; b.vz = (tz - b.z) / T; b.vy = vy * (o.sag || 1); b.ax = ax; return T;
    }
    hit(p, kind, ax, az, q) {
      const b = this.ball, s = this.sgn(p.team), foe = this.team(1 - p.team), first = b.hits === 0; let tx, tz, T, o = { comp: p.ctl === 'ai' ? .92 : .6, clear: .14 + (1 - q) * .12 };
      const mv = p.mv?.k; if (p.mv) p.mv.hit = p.mv.t;
      if (p.y > .1 && b.y > 1.35 && Math.abs(b.z) < 5.6 && (kind === 'drive' || kind === 'smash')) kind = 'slam'; else if (mv === 'trick') kind = 'trick'; else if (mv === 'dive' && kind === 'drive') kind = 'dive';
      if (kind === 'drive' && b.y > 1.45 && Math.abs(b.z) < 5) kind = 'smash'; const sure = p.fx.crowd > 0; if (sure) { p.fx.crowd--; q = 1; this.flub = null; }
      const bh = (kind === 'drive' || kind === 'dink' || kind === 'lob') && (b.x - p.x) * s < -.1; // everyone is right-handed: a ball on the left is a backhand. It changes the swing you see, not the shot.
      const spread = (1 - q) * (1.05 - p.control) * 1.7;
      const pw = kind === 'drive' || kind === 'smash' ? p.pw || 0 : 0; p.pw = 0; p.hold = null;
      tx = clamp(ax, -1, 1) * (kind === 'dink' ? 2.3 : 2.5);
      const dist = z => Math.hypot(tx - b.x, z - b.z);
      if (kind === 'dink') { tz = -s * (1.25 - az * .5); T = .62 + Math.abs(b.z) * .1; o.clear = .1; }
      else if (kind === 'lob') { tz = -s * (5.5 + az * .6); T = 1.55 * Math.sqrt(9.8 / this.env.g) ** .5; o.clear = 1.6; }
      else if (kind === 'smash') { tz = -s * (4.6 + az * 1.1); T = dist(tz) / (14.5 + p.power * .6); o.clear = .05; }
      else if (kind === 'slam') { tz = -s * (4.5 + az * 1.1); T = dist(tz) / (17 + p.power * .6); o.clear = .05; }
      else if (kind === 'trick') { tz = -s * (4.8 + az); if (!az && !ax) tx = -Math.sign(foe[0].x || rand()) * 1.9; T = dist(tz) / (9.6 + p.power * .5); }
      else if (kind === 'dive') { tz = -s * (4.7 + az * .8); T = 1.2; o.clear = .5; } // just gets it back, high enough to buy time
      else { tz = -s * (5 + az * 1.05); T = dist(tz) / (8.6 + p.power * .62 + q * 1.1); }
      if (pw) { T /= 1 + pw * (HOLD.SPEED + p.power * HOLD.STR); o.dip = 1 + pw * HOLD.DIP; }
      const over = !sure && !this.flub && pw > HOLD.SAFE && Math.random() < (pw - HOLD.SAFE) / (1 - HOLD.SAFE) * HOLD.RISK * (1.25 - p.control); if (over) this.flub = 'out';
      if (p.fx.fire) { T *= kind === 'slam' ? .85 : .62; p.fx.fire = 0; b.fire = 1; this.emit('fire', { p }); } else b.fire = kind === 'slam' ? 1 : 0;
      if (!b.bounces && (b.sp === 'frost' || b.sp === 'lava')) this.patch(b.sp, p.x, p.z, .95, 8); // volleyed: it lands at the hitter's feet instead
      const sp = b.sp = p.fx.next || 0; p.fx.next = 0; if (sp === 'lava') T *= .82; if (sp === 'stone' || sp === 'gum') T *= 1.08;
      if (p.fx.curve) { o.curve = (Math.random() < .5 ? -1 : 1) * 7; p.fx.curve--; } else if (kind === 'drive') o.curve = clamp(-p.vx * .25, -1, 1) * p.spin * .28;
      tx += rand(spread); tz += rand(spread * 1.1);
      if (p.ctl === 'ai' && !sure && Math.random() < .008 + (1 - p.skill) * .1 + Math.max(0, b.hits - 6) * .006 * (1.2 - p.skill)) { if (Math.random() < .5) { o.sag = .6; o.clear = 0; } else if (Math.random() < .5) tz = -s * (HL + .25 + Math.random()); else tx = Math.sign(tx || 1) * (HW + .25 + Math.random() * .7); } // unforced error, likelier as rallies wear on
      if (q < .22 && Math.random() < .5) o.sag = .8; // badly mistimed: may find the net
      if (this.flub) { if (this.flub === 'net') { o.sag = .6; o.clear = 0; } else tz = -s * (HL + .3 + Math.random()); this.flub = null; }
      T = this.launch(tx, tz, T, o); b.off = null; b.wob = sp === 'twirl' ? { t: 0, T, a: Math.random() < .5 ? -.85 : .85 } : null; b.hang = 0;
      Object.assign(b, { last: p.team, by: p, bounces: 0, hits: b.hits + 1, live: true, kick: null, dull: false, netted: false, kind, pw });
      this.shots++; p.armed = 0; this.predict(); this.emit('hit', { p, kind, q, bh, pw, over, v: Math.hypot(b.vx, b.vz), x: b.x, y: b.y, z: b.z }); this.think();
      if (p.ctl !== 'ai' && !first) { const st = this.stats, k = { dink: 'dinks', lob: 'lobs', smash: 'smashes', slam: 'slams', trick: 'tricks', dive: 'dives' }[kind]; if (k) st[k]++; if (kind === 'slam') st.smashes++; if (q > .82) st.perfects++; if (Math.abs(ax) > .5) st[ax * s > 0 ? 'right' : 'left']++; if (p.assist) p.settle = .35; }
    }
    serve(p, pw, aim, spread = .25) { // pw 0..1: short lands in the kitchen, long goes out
      const s = this.sgn(p.team), b = this.ball, dx = p.side === 0 ? -s : s; Object.assign(b, { x: p.x + s * .3, y: .75, z: p.z - s * .3 });
      const v = G.serveStyle(p.style), tx = dx * (HW / 2 + aim * .95 * 1) + rand(spread), tz = -s * (.9 + pw * 6.3 - (v.short || 0)) + rand(spread * .6);
      this.launch(clamp(tx, -HW + (pw < 1 ? .1 : 0), HW - .1), tz, 1.05 * v.time * (1 - p.str * .012) * Math.sqrt(Math.sqrt(9.8 / this.env.g)), { comp: p.ctl === 'ai' ? 1 : .8, clear: v.time < 1 ? .1 : .28, curve: dx * (v.curve || 0) });
      Object.assign(b, { sp: 0, wob: null, off: null, hang: 0, pw: 0, netted: false, kick: v.kick ? { x: dx * v.kick[0], y: v.kick[1], z: v.kick[2] } : null, fire: v.fire || 0, live: true, served: true, last: p.team, by: p, bounces: 0, hits: 1, box: dx, kind: 'serve' }); this.state = 'rally'; this.shots = 1; this.meter = null; this.predict(); this.emit('hit', { p, kind: 'serve', style: p.style, q: pw > .5 && pw < .86 ? 1 : .5, x: b.x, y: b.y, z: b.z }); this.think();
    }
    // Copy of the flight, used for the landing ring and for AI planning.
    predict() {
      const b = { ...this.ball, wob: this.ball.wob && { ...this.ball.wob } }, w = this.windNow(), e = this.env, path = [], lim = Math.max(...this.team(1 - this.ball.last).map(p => this.maxB(p))) + 1; let land = null;
      for (let t = 0, n = 0; t < 4 && b.bounces < lim; t += 1 / 60, n++) { this.move(b, 1 / 60, w, e); if (b.y <= R && b.vy < 0) { b.bounces++; if (!land) land = { x: b.x, z: b.z, t }; this.rebound(b, e); } if (n % 2 === 0) path.push({ t, x: b.x, y: b.y, z: b.z, b: b.bounces }); }
      this.path = path; this.pathT = this.t; this.landing = land;
    }
    move(b, dt, w, e) { b.vy -= e.g * (b.bounces ? 1 : b.dip || 1) * dt; b.vx += ((b.bounces ? 0 : b.ax) + w) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.wob && !b.bounces) { const o = b.wob, w0 = Math.sin(6.2832 * o.t / o.T); o.t += dt; b.x += o.a * (Math.sin(6.2832 * Math.min(1, o.t / o.T)) - w0); } }
    rebound(b, e) { b.y = R; b.vy = -b.vy * e.bounce; b.vx *= .72; b.vz *= .72; if (b.sp && !b.dull) { // special balls bounce their own way, once
        const k = { frost: [.35, 1.25], stone: [.4, .3], gum: [1.7, 1.35], lava: [.9, 1] }[b.sp]; if (k) { b.vy *= k[0]; b.vx *= k[1]; b.vz *= k[1]; } b.dull = true;
      } if (b.kick) { b.vx += b.kick.x; b.vy *= b.kick.y; b.vz *= b.kick.z; b.kick = null; } }
    inCourt(x, z, m = .05) { return Math.abs(x) <= HW + m && Math.abs(z) <= HL + m; }

    // Is it legal for this player to strike right now?
    legal(p, volley = this.ball.bounces === 0) {
      const b = this.ball; if (!b.live || b.last === p.team || Math.sign(b.z) !== this.sgn(p.team) || b.bounces > this.maxB(p)) return 'no';
      if (volley && b.hits < 3) return 'two'; if (volley && Math.abs(p.z) < K + .02 && Math.abs(p.x) < HW + .1 || volley && p.mv?.kit) return 'kitchen'; return 'ok';
    }

    // ---------- AI ----------
    think() { // plan where everyone goes after each strike
      const b = this.ball, T = 1 - b.last, tm = this.team(T), L = this.landing; let best = null;
      for (const p of this.players) p.plan = null;
      for (const p of tm) { const pl = this.planFor(p); if (pl && (!best || pl.cost < best.pl.cost)) best = { p, pl }; }
      if (best) {
        const p = best.p, out = L && (b.hits === 1 ? !this.serveIn(L.x, L.z) : !this.inCourt(L.x, L.z, .08)); p.plan = best.pl; p.react = this.t + (p.ctl === 'ai' ? .34 - p.skill * .28 : .06);
        if (out && !b.off && Math.random() < .35 + p.skill * .65) best.pl.leave = true;
        if (p.ctl === 'ai' && !best.pl.leave && !this.cfg.practice) this.showOff(p, best.pl);
        best.pl.miss = !(p.fx.crowd > 0) && Math.random() < (1 - p.skill) * .05 + Math.max(0, b.hits - 8) * .002 + (b.kind === 'slam' ? .2 * (1 - p.skill * .4) : b.kind === 'trick' ? .13 : b.fire ? .22 : (b.pw || 0) * HOLD.MISS * (1 - p.skill * .5)) + ({ leaf: .28, mirage: .28, twirl: .14, warp: .12, hang: .24, gum: .3, lava: .2 }[b.sp] || 0) + (b.kind === 'smash' ? .16 * (1 - p.skill * .5) : 0);
      }
      const up = b.hits >= 3; // after the third shot, good teams move to the kitchen line
      for (const p of this.players) { const s = this.sgn(p.team), adv = p.ctl !== 'ai' || p.skill > .22 || this.doubles; let z = HL - .2, x = this.doubles ? p.side === 0 ? s * 1.45 : -s * 1.45 : b.last === p.team ? clamp((L ? L.x : 0) * .25, -.8, .8) : 0; if (up && adv && (this.doubles || b.kind === 'dink' || Math.abs(b.z) < 3.6)) z = K + .4; if (b.hits === 1 && p.team !== b.last && this.doubles && p.side !== this.server.side) z = K + .4; p.home = { x, z: s * z }; }
    }
    // In doubles each partner looks after their own half, and only the receiver returns a serve. A ball just over the middle goes to whoever gets there
    // more easily, and a partner covers the other half when its owner is too late.
    planFor(p) {
      if (this.doubles && this.ball.hits === 1 && p.side !== this.server.side) return null;
      const half = this.doubles ? this.sgn(p.team) * (p.side === 0 ? 1 : -1) : 0, spd = p.spd * this.env.speed, s = this.sgn(p.team), b = this.ball, react = p.ctl === 'ai' ? .34 - p.skill * .28 : .06; let best = null;
      for (const q of this.path) {
        if (Math.sign(q.z) !== s || q.b > this.maxB(p) || q.y < .22 || q.y > 2.15 || Math.abs(q.z) > HL + 4) continue; const volley = q.b === 0; if (volley && b.hits < 3) continue;
        let pz = q.z + s * .18; if (volley && Math.abs(pz) < K + .15) { if (Math.abs(q.z) < K - .8) continue; pz = s * (K + .15); }
        const off = (q.x > p.x ? -1 : 1) * .45, px = q.x + off, need = Math.max(0, Math.hypot(px - p.x, pz - p.z) - .35) / spd + react, late = need - q.t, cost = q.t * .5 + Math.abs(q.y - .95) * .45 + (late > 0 ? 4 + late * 6 : 0) + (volley && p.skill < .3 ? .4 : 0) + (half ? Math.min(2, Math.max(0, -q.x * half) * 1.2) + need * .15 : 0);
        if (!best || cost < best.cost) best = { cost, x: px, z: pz, t: this.t + q.t, y: q.y, rush: clamp(1 + late * 1.6, 0, 1), volley };
      }
      return best;
    }
    // Better opponents jump for high balls and now and then play one between the legs.
    // A computer player in a wheelchair who misses the ball can still turn, chase it and take it after its second bounce.
    second(p) {
      if (this.maxB(p) < 2 || Math.random() > .2 + p.skill * .4) return false; const s = this.sgn(p.team), now = this.t - this.pathT, spd = p.spd * this.env.speed;
      const q = this.path.find(q => q.b === 2 && q.y > .24 && q.t > now + .15 && Math.sign(q.z) === s && Math.max(0, Math.hypot(q.x - p.x, q.z - p.z) - .5) / spd < q.t - now); if (!q) return false;
      p.plan = { x: q.x + (q.x > p.x ? -.45 : .45), z: q.z + s * .18, t: this.pathT + q.t, y: q.y, rush: .5, cost: 0 }; return true;
    }
    showOff(p, pl) {
      const s = this.sgn(p.team), b = this.ball, k = p.skill, spd = p.spd * this.env.speed;
      if (b.hits >= 3 && Math.random() < k * .75) for (const q of this.path) { if (q.b || q.y < 1.75 || q.y > 2.6 || Math.sign(q.z) !== s || Math.abs(q.z) > 5.2 || Math.abs(q.z) < K - .4) continue; const x = q.x + (q.x > p.x ? -.4 : .4), z = s * Math.max(K + .15, Math.abs(q.z) + .18); if (q.t > .4 && Math.hypot(x - p.x, z - p.z) / spd + p.react - this.t < q.t - .1) return Object.assign(pl, { x, z, t: this.t + q.t, y: q.y, rush: .2, volley: true, slam: 1 }); }
      if (!pl.volley && pl.y < .95 && Math.hypot(pl.x - p.x, pl.z - p.z) > 1.3 && Math.random() < k * .16) pl.trick = 1;
    }
    aiStrike(p) {
      const b = this.ball, s = this.sgn(p.team), foe = this.team(1 - p.team), k = p.skill, r = Math.random(), foeUp = foe.some(f => Math.abs(f.z) < 3.6), meUp = Math.abs(p.z) < 3.4; let kind = 'drive';
      if (b.y > 1.5 && Math.abs(b.z) < 4.6 && r < .5 + k * .5) kind = 'smash'; else if (meUp && b.y < 1) kind = r < .35 + k * .4 ? 'dink' : r > .9 ? 'lob' : 'drive'; else if (foeUp && r < .12 + k * .1) kind = 'lob'; else if (foeUp && r < .3 * k + .1) kind = 'dink';
      const open = foe.length > 1 ? (Math.random() < .5 ? -1 : 1) * Math.random() : -Math.sign(foe[0].x || rand()) * (.25 + Math.random() * .75); const ax = Math.random() < .25 + k * .7 ? open * (.45 + k * .5) : rand(.7);
      const q = clamp(.42 + k * .5 + rand(.16) - (p.plan?.rush || 0) * (.35 - k * .2), .05, 1); if (this.cfg.hold && !this.cfg.practice && kind === 'drive' && Math.random() < k * .4) p.pw = (.2 + Math.random() * .4) * k; this.hit(p, kind, ax, rand(.6) + k * .3, q);
    }

    // ---------- jumps, dives and trick shots ----------
    // One button does it all: the path of the ball decides which move fits. Returns { k, t: seconds to contact, x, z }.
    moveFor(p) {
      if (this.state !== 'rally' || this.over || p.stun || p.down || p.mv) return { k: '' };
      const b = this.ball, s = this.sgn(p.team), now = this.t - this.pathT, spd = p.spd * this.env.speed * (p.slow ? .5 : 1), reach = p.reach + (p.fx.big ? .55 : 0), quick = s * p.vz > 1.6 || Math.abs(p.vx) > 3.1; let slam, trick, dive, near = false;
      if (b.live && b.last !== p.team) for (const q of this.path || []) {
        const t = q.t - now; if (t < .02) continue; if (q.b > this.maxB(p)) break; if (Math.sign(q.z) !== s || !q.b && (b.hits < 3 || Math.abs(p.z) < K + .02)) continue; const d = Math.hypot(q.x - p.x, q.z - p.z), o = { t, x: q.x, z: q.z };
        if (q.y < 2.1 && d < reach * .9 + spd * t * .8) near = true; if (t > .62) continue;
        if (!slam && q.y > 1.4 && q.y < 2.6 && t > .1 && t < .48 && d < reach + .4 && Math.abs(q.z) < 5.4) slam = { k: 'slam', ...o };
        if (!trick && quick && q.b && q.y > .12 && q.y < .9 && t < .42 && d < reach + .2) trick = { k: 'trick', ...o };
        if (q.y < 1.3 && t > .08 && t < .5 && d > reach * .8 && d < reach + 2 && (!dive || q.b)) dive = { k: 'dive', ...o };
      }
      return slam || this.ahead(p) && { k: 'jump' } || trick || (!near && dive) || { k: 'jump' };
    }
    leap(p, m = this.moveFor(p)) {
      if (!m.k || p.mv || p.y > 0) return; p.hold = null; p.pw = 0; const kit = Math.abs(p.z) < K + .02 && Math.abs(p.x) < HW + .1; p.pressT = this.t;
      if (m.k === 'dive') { const dx = m.x - p.x, dz = m.z - p.z, d = Math.hypot(dx, dz) || 1; p.mv = { k: 'dive', t: 0, T: .44, kit, vx: dx / d, vz: dz / d, sp: clamp((d - .4) / Math.max(.12, m.t), 2, 6.8) }; p.vy = 1.6; }
      else if (m.k === 'trick') p.mv = { k: 'trick', t: 0, T: .6, kit };
      else { const tp = clamp(m.t || .34, .24, .4); p.vy = this.lift() * tp; p.mv = { k: m.k, t: 0, T: 2 * tp, kit, tp, x: m.x, z: m.z }; }
      p.armed = m.k === 'jump' ? 0 : p.mv.T; p.kind = 'drive'; p.run = null; this.emit('leap', { p, kind: m.k });
    }
    lift() { return clamp(this.env.g, 6, 9.8); }

    // ---------- power-ups ----------
    use(p) {
      const k = p.item; if (!k || this.over) return; p.item = null; const foes = this.team(1 - p.team);
      if (k === 'fire') p.fx.fire = 1; if (k === 'curve') p.fx.curve = 3; if (k === 'big') p.fx.big = 10; if (k === 'shoes') p.fx.shoes = 10; if (k === 'shield') p.fx.shield = 1; if (k === 'slow') p.fx.slow = 7; if (k === 'ice') foes.forEach(f => f.slow = 5);
      // World specials. Some charge the next shot, the rest act at once.
      const far = -this.sgn(p.team); if (['twirl', 'leaf', 'frost', 'mirage', 'stone', 'lava', 'warp', 'hang', 'gum'].includes(k)) p.fx.next = k; if (k === 'crowd') p.fx.crowd = 3; if (k === 'gold') p.fx.gold = 1;
      if (k === 'wave') { foes.forEach(f => f.push = .65); this.emit('wave', { z: far }); } if (k === 'whirl') this.patch('whirl', 0, far * 3.9, 2.3, 7); if (k === 'vines') for (let i = 0; i < 3; i++) { const f = foes[i % foes.length]; this.patch('vines', i < foes.length ? f.x + rand(.6) : rand(2.4), i < foes.length ? f.z + rand(.6) : far * (2.4 + Math.random() * 3.6), .9, 8); }
      if (p.ctl !== 'ai') this.stats.powers++; this.emit('power', { p, kind: k });
    }

    patch(kind, x, z, r, life) { this.patches.push({ id: this.patchN = (this.patchN || 0) + 1, kind, x: clamp(x, -HW, HW), z: Math.sign(z) * clamp(Math.abs(z), .6, HL), r, life, age: 0 }); if (this.patches.length > 6) this.patches.shift(); this.emit('patch', { x, z }); }
    // Ground left behind by specials: ice trips, lava burns, vines hold, a whirlpool pulls.
    ground(p, dt) {
      let k = 1; p.icy = false;
      for (const h of this.patches) {
        const dx = h.x - p.x, dz = h.z - p.z, d = Math.hypot(dx, dz); if (d > h.r || h.age < .5) continue;
        if (h.kind === 'vines') k = Math.min(k, .35); if (h.kind === 'whirl' && d > .15) { const f = 2.1 * dt / d; p.x += dx * f; p.z += dz * f; k = Math.min(k, .75); }
        if (h.kind === 'frost') { p.icy = true; if (!p.safe && !p.stun && Math.hypot(p.vx, p.vz) > .9) { p.stun = 1.2; p.safe = 3; this.emit('slip', { p }); } }
        if (h.kind === 'lava' && !p.safe) { p.slow = 2.2; p.safe = 3; this.emit('burn', { p }); }
      }
      return k;
    }

    // ---------- hazards ----------
    makeHazards(rate) {
      const id = this.w.hazard, H = this.haz, many = (n, f) => { for (let i = 0; i < Math.round(n * rate); i++) H.push(f(i)); }, side = i => i % 2 ? 1 : -1;
      const roam = (model, v, r = .32) => i => ({ t: 'roam', model, x: rand(3), z: side(i) * (1 + Math.random() * 4.5), y: 0, vx: side(i) * v, vz: rand(v * .4), r });
      const air = (model, y, v, r) => i => ({ t: 'air', model, x: rand(3), z: rand(1.4), y, y0: y, vx: side(i) * v, vz: 0, r, cd: 0 });
      const vent = (model, every) => i => ({ t: 'vent', model, x: rand(2.4), z: side(i) * (1 + Math.random() * 4.8), r: .75, every, ph: 2 + i * every / 3, state: 0 });
      const wx = this.cfg.wx?.[0];
      const piles = (n, r) => many(n, i => ({ t: 'slick', x: rand(2.2), z: side(i) * (2.6 + Math.random() * 3), r: r + Math.random() * .3 }));
      ({ sheep: () => many(2, roam('sheep', .8, .4)), acorns: () => { many(2, vent('acorn', 5.5)); piles(2, .65); }, stones: () => { many(2, vent('stone', 5)); many(1, roam('scarab', 1.7)); },
        crabs: () => many(2, roam('crab', 1.1)), coconuts: () => many(2, vent('coconut', 5.5)), ice: () => { many(4, i => ({ t: 'slick', x: rand(2.2), z: side(i) * (2.6 + Math.random() * 3), r: .8 + Math.random() * .35 })); many(2, roam('penguin', 1.3)); }, tumbleweeds: () => many(2, roam('tumble', 2.3, .45)), vents: () => many(wx === 'eruption' ? 5 : 3, vent('lava', wx === 'eruption' ? 3.6 : 6)),
        drones: () => { many(wx === 'storm' ? 3 : 2, air('drone', 1.95, 1.2, .32)); many(2, i => ({ t: 'pad', x: rand(2), z: side(i) * 4.4, r: .6 })); }, asteroids: () => many(wx === 'meteor' ? 4 : 2, air('asteroid', 2, .8, .36)), gummies: () => many(3, roam('gummy', .9, .34)), jellies: () => many(2, air('jelly', 2.05, .5, .36)),
        mixed: () => { many(1, roam('crab', 1.2)); many(2, vent('lava', 6)); many(1, air('jelly', 1.9, .6, .36)); many(2, i => ({ t: 'pad', x: rand(2), z: side(i) * 4.4, r: .6 })); } })[id]?.();
    }
    // Where a hazard is solid right now, or null while there is nothing there to touch.
    solid(h) {
      const S = G.SOLID[h.model]; if (!S) return null; let y = 0;
      if (h.t === 'air') y = h.y; else if (h.t === 'vent') { if (h.model === 'lava' ? h.state !== 2 || h.ph < -.4 : !h.state) return null; y = h.model === 'lava' ? 0 : .2 + Math.max(0, h.ph) * 7; } else if (h.t !== 'roam') return null;
      return { S, x: h.x, z: h.z, a: y + S.a, b: y + S.b, r: S.r };
    }
    // Something small on the ground just ahead of a running player: time to jump.
    ahead(p) {
      const v = Math.hypot(p.vx, p.vz); if (v < 1) return false;
      return this.haz.some(h => { const o = this.solid(h); if (!o?.S.trip || o.a > .7) return false; const dx = o.x - p.x, dz = o.z - p.z, al = (dx * p.vx + dz * p.vz) / v; return al > 0 && al < 1.5 && Math.abs(dx * p.vz - dz * p.vx) / v < o.r + BODY + .1; });
    }
    hazards(dt) {
      this.haz.forEach((h, i) => {
        h.cd = Math.max(0, (h.cd || 0) - dt);
        if (h.t === 'roam') {
          h.x += h.vx * dt; h.z += h.vz * dt; const v = Math.hypot(h.vx, h.vz); if (Math.abs(h.x) > 3.9) { h.x = 3.9 * Math.sign(h.x); h.vx = -Math.sign(h.x) * v * .95; h.vz = rand(v * .4); } if (Math.abs(h.z) > 6.4 || Math.abs(h.z) < .5) { h.vz *= -1; h.z = clamp(Math.abs(h.z), .5, 6.4) * Math.sign(h.z || 1); }
        } else if (h.t === 'vent') {
          h.ph -= dt; const was = h.state; h.state = h.ph > 1.3 ? 0 : h.ph > 0 ? 1 : 2; if (h.state === 1 && !was) this.emit('warn', { x: h.x, z: h.z });
          if (h.state === 2 && was === 1) { this.emit('erupt', { x: h.x, z: h.z, model: h.model }); for (const p of this.players) if (!p.safe && Math.hypot(p.x - h.x, p.z - h.z) < h.r + .12) { p.stun = .9; p.safe = 2.6; this.emit('bump', { p }); } }
          if (h.ph < -.7) { h.ph = h.every * (.8 + Math.random() * .5); h.state = 0; const s = Math.sign(h.z); h.x = rand(2.5); h.z = s * (.8 + Math.random() * 5.2); }
        } else if (h.t === 'air') {
          h.dip = (h.dip || 0) * Math.exp(-dt * 1.6); h.vz *= Math.exp(-dt * 1.2); h.z = clamp(h.z + h.vz * dt, -1.6, 1.6); h.x += h.vx * dt; h.y = h.y0 + Math.sin(this.t * 1.1 + h.vx * 3) * .3 - h.dip; if (Math.abs(h.x) > 3.4) { h.x = 3.4 * Math.sign(h.x); h.vx *= -1; h.z = rand(1.4); }
        }
        this.ballOff(h, i);
      });
    }
    // The ball bounces off whatever it touches. In a rally this never costs anyone the point: see fault().
    ballOff(h, i) {
      const b = this.ball, play = this.state === 'rally' && b.live; if (h.cd || !play && this.state !== 'dead') return; const o = this.solid(h); if (!o) return;
      const cy = clamp(b.y, o.a, o.b); let nx = b.x - o.x, ny = b.y - cy, nz = b.z - o.z, d = Math.hypot(nx, ny, nz); if (d > o.r + R) return; if (d < .01) { ny = d = 1; } nx /= d; ny /= d; nz /= d;
      const S = o.S, v = Math.hypot(b.vx, b.vz), zip = Math.hypot(v, b.vy), vn = b.vx * nx + b.vy * ny + b.vz * nz, up = S.up * Math.sqrt(this.env.g / 9.8), was = Math.sign(b.vz); if (S.e && vn >= 0) return; h.cd = h.t === 'air' ? 1 : .5;
      b.x = o.x + nx * (o.r + R + .01); b.z = o.z + nz * (o.r + R + .01); b.y = Math.max(R, cy + ny * (o.r + R + .01)); b.wob = null; b.ax = 0; b.kick = null;
      if (play && h.t === 'air' && !b.bounces) { // struck in mid-air: it pops up and drops in on the far side, towards the side of the thing it hit
        const s = this.sgn(b.last), first = b.hits === 1, side = Math.sign(nx || 1); this.launch(first ? b.box * (.7 + Math.random() * 1.4) : clamp(b.x + side * (.5 + Math.random() * 1.2), -2.2, 2.2), -s * (first ? 3 + Math.random() * 2 : 2.4 + Math.random() * 2.4), 1.3, { comp: 1, clear: .2 });
      } else {
        const k = (1 + S.e) * Math.min(0, vn); b.vx = (b.vx - k * nx) * .6; b.vz = (b.vz - k * nz) * .6; b.vy = Math.max(b.vy - k * ny, up); const n = Math.hypot(b.vx, b.vz), top = 1.2 + v * .4; if (n > top) { b.vx *= top / n; b.vz *= top / n; }
        if (!play) b.vy = Math.min(b.vy, up * .6);
        else if (Math.sign(b.z) !== this.sgn(b.last)) { // keeps it on the receiver's side and inside the lines, so it can be played
          const g = this.env.g, T = (b.vy + Math.sqrt(b.vy * b.vy + 2 * g * Math.max(0, b.y - R))) / g, w = this.windNow() * T * T / 2; b.vx = (clamp(b.x + b.vx * T + w, .3 - HW, HW - .3) - w - b.x) / T; b.vz = (Math.sign(b.z) * clamp(Math.abs(b.z + b.vz * T), .8, HL - .4) - b.z) / T;
        }
      }
      if (h.t === 'air') { h.vz = was * 1.8; h.dip = .22; h.vx = Math.abs(h.vx) * -Math.sign(nx || 1); } else if (h.t === 'roam') this.shoo(h, b.x, b.z);
      if (play) { b.off = S.n; this.predict(); this.think(); } this.emit('deflect', { x: b.x, y: b.y, z: b.z, h: i, model: h.model, q: clamp(zip / 12, .3, 1), play: play ? 1 : 0 });
    }
    // Creatures turn and hurry away from whatever bumped them.
    shoo(h, x, z) { const dx = h.x - x, dz = h.z - z, d = Math.hypot(dx, dz) || 1, v = clamp(Math.hypot(h.vx, h.vz), .7, 2.4); h.vx = dx / d * v; h.vz = dz / d * v; }
    // Players trip over small things and are stopped by big ones. After a trip they are safe for a moment, and the thing scurries aside.
    bumps(p) {
      this.haz.forEach((h, i) => {
        const o = this.solid(h); if (!o || h.model === 'lava' || h.t === 'vent' && h.state !== 2) return; const S = o.S; let dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz); const gap = o.r + BODY; if (d >= gap || o.a - o.r * .8 > p.y + TALL || p.y > o.b + o.r) return;
        if (d < .01) { dx = 0; dz = this.sgn(p.team); d = 1; } dx /= d; dz /= d; const into = -(p.vx * dx + p.vz * dz);
        if (S.trip) {
          if (p.y > .1 || p.mv || p.down) { if (p.y > .1 && p.mv?.k === 'jump' && !p.mv.over) { p.mv.over = 1; this.emit('clear', { p }); } return; }
          if (this.state === 'rally' && !p.safe && into > .9) { p.stun = .6; p.safe = 2.6; p.armed = 0; const v = Math.hypot(p.vx, p.vz); p.vx *= Math.min(1, 2.4 / v); p.vz *= Math.min(1, 2.4 / v); this.emit('trip', { p, h: i, model: h.model }); }
          if (h.t === 'roam') { this.shoo(h, p.x, p.z); h.x = clamp(p.x - dx * gap, -3.9, 3.9); h.z = Math.sign(h.z) * clamp(Math.abs(p.z - dz * gap), .5, 6.4); }
          return;
        }
        p.x = o.x + dx * gap; p.z = o.z + dz * gap; if (into > 0) { p.vx += dx * into; p.vz += dz * into; } if (h.t === 'roam') this.shoo(h, p.x, p.z); else if (p.vy > 0) p.vy = 0;
        if (into > 1.4 && !(p.bonk > this.t)) { p.bonk = this.t + 1; this.emit('bonk', { p, h: i, model: h.model }); }
      });
    }
    // Feet that look after themselves (Run assist and the computer) curve around things in the way.
    steer(p, g, tx, tz, room) {
      for (const h of this.haz) {
        const o = this.solid(h); if (!o || h.model === 'lava' || o.a - o.r > TALL) continue; const x = o.x + (h.vx || 0) * .2, z = o.z + (h.vz || 0) * .2, hx = x - p.x, hz = z - p.z, hd = Math.hypot(hx, hz), gap = o.r + BODY; if (hd > gap + room || hd < .01 || hx * tx + hz * tz <= 0) continue;
        if (Math.hypot(g.x - x, g.z - z) < gap) { if (hd < gap + .12) tx = tz = 0; continue; } // it is standing right where we want to go: wait beside it
        if (Math.abs(tx * hz - tz * hx) / (Math.hypot(tx, tz) || 1) > gap + .12) continue; const c = Math.sign(tx * hz - tz * hx) || 1, l0 = Math.hypot(tx, tz); tx += hz / hd * c * 1.3; tz -= hx / hd * c * 1.3; const l = Math.hypot(tx, tz) || 1; tx *= l0 / l; tz *= l0 / l;
      }
      return [tx, tz];
    }
    orbStep(dt) {
      if (!this.cfg.powers) return; this.orbT -= dt * (this.cfg.mod?.powerRate || 1);
      if (this.orbT < 0 && this.orbs.length < 3) { this.orbT = 7 + Math.random() * 5; const s = Math.random() < .5 ? 1 : -1, mine = G.worldPower(this.w.id), k = mine && Math.random() < .45 ? mine : G.pick(Object.keys(G.POWERS).filter(q => !G.POWERS[q].w)); this.orbs.push({ id: this.orbN = (this.orbN || 0) + 1, kind: k, x: rand(2.5), z: s * (2.4 + Math.random() * 3.4), life: 14 }); this.emit('orb', {}); }
      this.orbs = this.orbs.filter(o => { o.life -= dt; for (const p of this.players) if (!p.item && Math.hypot(p.x - o.x, p.z - o.z) < .7) { p.item = o.kind; p.itemT = this.t + 1.5 + Math.random() * 4; this.emit('grab', { p, kind: o.kind }); return false; } return o.life > 0; });
    }

    // ---------- main step ----------
    update(dt) { this.acc = Math.min(.12, (this.acc || 0) + dt); while (this.acc >= STEP) { this.acc -= STEP; this.step(STEP); } }
    step(dt) {
      this.t += dt; if (this.over) { this.coast(dt); return; }
      if (this.state === 'pre') this.state = 'serve';
      if (!this.cfg.practice || this.cfg.hazards) this.hazards(dt); this.orbStep(dt); if (this.patches.length) this.patches = this.patches.filter(h => { h.age += dt; return (h.life -= dt) > 0; });
      if (this.state === 'serve') this.serveStep(dt);
      for (const p of this.players) this.walk(p, dt);
      if (this.state === 'rally') this.rally(dt); else if (this.state === 'dead') { this.coast(dt); this.wait -= dt; if (this.wait <= 0) this.next(); }
    }
    serveStep(dt) {
      const p = this.server, s = this.sgn(p.team), b = this.ball; b.x = p.x + s * .3; b.y = .8; b.z = p.z - s * .25;
      const set = Math.hypot(p.x - p.home.x, p.z - p.home.z) < .35; this.serveWait -= dt;
      if (this.meter) { const m = this.meter; m.v += m.d * dt * .95 * G.serveStyle(p.style).meter; if (m.v > 1) { m.v = 1; m.d = -1; } if (m.v < 0) { m.v = 0; m.d = 1; } if (m.go) this.serve(p, m.v, p.in.x * (p.side === 0 ? -s : s), p.ctl === 'ai' ? 0 : .12); }
      else if (p.ctl === 'ai' && set && this.serveWait < 0) { const bad = Math.random() < (1 - p.skill) * .07; p.style = Math.random() < p.skill * .55 ? G.pick(p.serves) : 'classic'; this.serve(p, bad ? (Math.random() < .5 ? .1 : 1.06) : .55 + Math.random() * .27, rand(.3 + p.skill * .55), .15); }
    }
    // Human input: press starts the serve meter or arms a swing; release lets the serve go. Lob before a serve changes its style.
    press(p, kind = 'drive') {
      if (this.over) return; if (kind === 'move') { if (this.state === 'rally') this.leap(p); return; } if (this.state === 'serve') { if (p !== this.server) return; if (kind === 'lob' && !this.meter && p.serves.length > 1) { p.style = p.serves[(p.serves.indexOf(p.style) + 1) % p.serves.length]; this.emit('style', { p, style: p.style }); return; } if (!this.meter) { this.meter = { v: 0, d: 1, at: this.t }; this.emit('meter', {}); } else this.meter.go = true; return; }
      if (this.state === 'rally' && !p.stun && !p.down) { if (p.armed <= 0) { p.pressT = this.t; p.run = p.assist ? null : { x: p.in.x, z: p.in.z }; } p.armed = .42; p.kind = kind; p.pw = 0; p.hold = this.cfg.hold && kind === 'drive' && !p.mv ? { at: this.t } : null; }
    }
    // How full the power bar is, 0 to 1, for a player who is holding Swing.
    charge(p) { return p.hold ? clamp((this.t - p.hold.at - HOLD.TAP) / HOLD.FILL, 0, 1) : 0; }
    // Letting go swings. After a real hold the timing counts from here, not from when the button went down.
    letGo(p) { const c = this.charge(p); p.hold = null; if (!c) return; p.pw = c; p.pressT = this.t; p.armed = .42; p.run = p.assist ? null : { x: p.in.x, z: p.in.z }; }
    release(p) { if (p.hold) return this.letGo(p);  if (this.state === 'serve' && this.meter && p === this.server && this.t - this.meter.at > .22) this.meter.go = true; }
    walk(p, dt) {
      p.stun = Math.max(0, p.stun - dt); p.safe = Math.max(0, (p.safe || 0) - dt); p.slow = Math.max(0, p.slow - dt); for (const k of ['big', 'shoes', 'slow']) if (p.fx[k]) p.fx[k] = Math.max(0, p.fx[k] - dt);
      p.down = Math.max(0, p.down - dt); if (p.y > 0 || p.vy > 0) { p.vy -= this.lift() * dt; p.y += p.vy * dt; if (p.y <= 0) { p.y = p.vy = 0; if (p.mv?.k !== 'dive') { if (p.mv?.k === 'slam') p.armed = 0; p.mv = null; this.emit('land', { p }); } } }
      const z0 = p.z, mv = p.mv; if (mv) { mv.t += dt; if (mv.t >= mv.T && p.y <= 0 || mv.k === 'trick' && mv.hit < mv.t - .3) { if (mv.k === 'dive') { p.down = .62; this.emit('flop', { p }); } p.mv = null; p.armed = 0; } }
      if (p.hold) { if (p.stun || p.down || this.state !== 'rally') { p.hold = null; p.armed = 0; } else { p.armed = Math.max(p.armed, .2); if (this.charge(p)) p.run = null; } }
      const s = this.sgn(p.team), b = this.ball; let tx = 0, tz = 0, mx = p.in.x, mz = p.in.z, len = Math.hypot(mx, mz); if (len > 1) { mx /= len; mz /= len; len = 1; }
      p.settle = Math.max(0, (p.settle || 0) - dt);
      const ai = p.ctl === 'ai', serving = this.state === 'serve', mine = b.live && b.last !== p.team && Math.sign(b.vz || b.z) === s, to = !ai && !(serving && p === this.server) && p.in.to || null, auto = !to && (ai || serving || this.state === 'dead' || (p.assist && (len < .2 || p.armed > 0 && p.plan) && (p.plan || len < .2)));
      // Steering and aiming share one stick. With Run assist, the feet look after themselves just before a hit and for a moment after it, so the
      // stick only aims. Without it, they keep going the way they were when the button was pressed, so the stick can move to the side you want.
      // With the mouse (`to`), the player goes where the pointer is, always. Run assist only nudges them the last step when they are
      // already close. Doing all the running is harder, so they are a fifth quicker, but not online, where everyone runs at the same speed.
      const left = p.plan ? p.plan.t - this.t : 9, lining = !ai && !to && p.assist && this.state === 'rally' && !p.mv && (p.settle > 0 || mine && p.plan && !p.plan.leave && left < .75 && Math.hypot(p.plan.x - p.x, p.plan.z - p.z) < p.reach * .7 + p.spd * this.env.speed * Math.max(0, left));
      if (!auto && !lining && p.armed > 0 && p.run && len > .2) { mx = p.run.x; mz = p.run.z; }
      if (auto || lining || to) {
        let g = p.home; if (to) g = p.assist && mine && p.plan && !p.plan.leave && left < .5 && Math.hypot(p.plan.x - to.x, p.plan.z - to.z) < 1.3 ? p.plan : to; else if (p.plan && !p.plan.leave && this.t >= (p.react || 0) && this.state === 'rally') g = p.plan; else if (ai && !serving && p.team === b.last && this.cfg.powers && !p.item && p.skill > .3) { const o = this.orbs.find(o => Math.sign(o.z) === s && Math.hypot(o.x - p.x, o.z - p.z) < 2.6); if (o) g = o; }
        const dx = g.x - p.x, dz = g.z - p.z, d = Math.hypot(dx, dz); if (d > .05) { const k = Math.min(1, d * 4); tx = dx / d * k; tz = dz / d * k; }
        if (this.patches.length && (to ? p.assist : !ai || p.skill > .55)) for (const h of this.patches) { // careful feet go around ice and lava when they can
          if (h.kind !== 'frost' && h.kind !== 'lava' || Math.hypot(g.x - h.x, g.z - h.z) < h.r + .1) continue; const hx = h.x - p.x, hz = h.z - p.z, hd = Math.hypot(hx, hz); if (hd < h.r + .7 && hd > .01 && hx * tx + hz * tz > 0) { const c = Math.sign(tx * hz - tz * hx) || 1; tx += hz / hd * -c * -1.2; tz += hx / hd * -c * 1.2; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; }
        }
        if (!p.mv && this.haz.length && (!to || p.assist)) [tx, tz] = this.steer(p, g, tx, tz, ai ? .15 + p.skill * .75 : .8);
      } else { tx = mx; tz = mz; if (p.assist && len > .2 && !p.mv && !p.y && this.haz.length) [tx, tz] = this.steer(p, { x: p.x + tx * 3, z: p.z + tz * 3 }, tx, tz, .7); }
      let sp = p.spd * (to && this.cfg.solo ? 1.2 : 1) * this.env.speed * (p.fx.shoes ? 1.5 : 1) * (p.slow ? .5 : 1) * (p.stun || p.down ? 0 : 1) * (serving || this.state === 'dead' ? .85 : 1), grip = this.env.grip; sp *= this.ground(p, dt); if (p.icy) grip = Math.min(grip, .9); if (p.push > 0) { p.push -= dt; p.z += s * 4.6 * dt; }
      for (const h of this.haz) { if (h.t === 'slick' && Math.hypot(p.x - h.x, p.z - h.z) < h.r) grip = Math.min(grip, 1.1); if (h.t === 'pad' && Math.hypot(p.x - h.x, p.z - h.z) < h.r) sp *= 1.6; }
      if (mv?.k === 'jump' || mv?.k === 'slam') { grip = mv.k === 'slam' ? 9 : 1.2; if (mv.k === 'slam' && mv.hit === undefined) { const l = Math.max(.08, mv.tp - mv.t), dx = mv.x + Math.sign(p.x - mv.x || 1) * .35 - p.x, dz = mv.z + s * .2 - p.z, k = Math.min(1, 1 / (l * sp || 1)); tx = dx * k; tz = dz * k; const n = Math.hypot(tx, tz); if (n > 1) { tx /= n; tz /= n; } } }
      if (mv?.k === 'dive') { p.vx = tx = mv.vx * mv.sp; p.vz = tz = mv.vz * mv.sp; sp = 1; }
      const f = 1 - Math.exp(-grip * dt * 1.4); p.vx += (tx * sp - p.vx) * f; p.vz += (tz * sp - p.vz) * f; p.x = clamp(p.x + p.vx * dt, -HW - 2.1, HW + 2.1); p.z += p.vz * dt; p.z = s * clamp(s * p.z, .35, HL + (this.maxB(p) > 1 ? 4.2 : 2.7));
      if (mv && !mv.kit && Math.abs(z0) >= K + .03 && (mv.vol || b.live && b.last !== p.team && !b.bounces)) p.z = s * Math.max(Math.abs(p.z), K + .04); // no volley may carry a player into the kitchen
      if (p.assist && this.state === 'rally' && !b.bounces && b.live && b.last !== p.team && Math.abs(p.z) < K + .1) p.z = s * Math.max(Math.abs(p.z), Math.min(K + .1, Math.abs(p.z) + dt * 3)); // ease out of the kitchen before a volley
      if (this.haz.length) { this.bumps(p); p.x = clamp(p.x, -HW - 2.1, HW + 2.1); p.z = s * clamp(s * p.z, .35, HL + (this.maxB(p) > 1 ? 4.2 : 2.7)); }
      if (p.item && ai && this.t > p.itemT && this.state === 'rally') this.use(p);
      p.armed = Math.max(0, p.armed - dt);
    }
    rally(dt) {
      const b = this.ball, z0 = b.z, y0 = b.y, recv = this.team(1 - b.last), slow = recv.some(p => p.fx.slow) && Math.sign(b.vz) === this.sgn(1 - b.last); if (b.hang > 0) b.hang -= dt; this.rate = (slow ? .55 : 1) * (b.hang > 0 ? .3 : b.sp === 'hang' && b.hang < 0 && !b.bounces ? 1.8 : 1); dt *= this.rate;
      this.move(b, dt, this.windNow(), this.env);
      if (z0 * b.z < 0 || (z0 !== 0 && b.z === 0)) { // crossing the net
        const y = (y0 + b.y) / 2; if (Math.abs(b.x) < HW + .3 && y < NET + R * .6) { if (y > NET - .05) { b.vz *= .55; b.vy = Math.max(b.vy, 1); this.emit('net', { cord: 1 }); this.predict(); this.think(); } else { b.z = z0; b.vz *= -.12; b.vx *= .3; b.netted = true; this.emit('net', {}); } }
        if (!b.netted && b.sp === 'hang') b.hang = .8;
        if (!b.netted && b.sp === 'warp' && this.landing) { const L = this.landing.x, d = Math.abs(L) < .4 ? (Math.random() < .5 ? -1 : 1) * 1.6 : -Math.sign(L) * (1.2 + Math.abs(L) * .5); b.sp = 0; this.emit('warp', { x: b.x, y: b.y, z: b.z, d }); b.x += d; this.predict(); this.think(); }
      }
      if (b.y <= R && b.vy < 0) {
        const own = Math.sign(b.z) === this.sgn(b.last); this.emit('bounce', { x: b.x, z: b.z, own, last: b.last, first: b.bounces === 0 });
        if (b.bounces === 0) {
          if (own) return this.fault(b.last, b.netted ? 'Into the net' : 'Short'); 
          if (b.hits === 1 && !this.serveIn(b.x, b.z)) return this.fault(b.last, Math.abs(b.z) <= K + .03 && Math.abs(b.x) < HW ? 'Serve in the kitchen' : 'Serve out');
          if (b.hits > 1 && !this.inCourt(b.x, b.z)) return this.fault(b.last, 'Out');
          b.bounces = 1; if (b.sp === 'frost') this.patch('frost', b.x, b.z, 1, 10); if (b.sp === 'lava') this.patch('lava', b.x, b.z, .95, 8); this.rebound(b, this.env); this.landing = null;
        } else if (recv.some(p => b.bounces < this.maxB(p))) { b.bounces++; this.rebound(b, this.env); this.emit('again', { p: recv.find(p => p.chair) }); // may land anywhere, even past the lines
        } else { if (b.hits === 1) { this.emit('ace', { p: b.by }); if (b.by.ctl !== 'ai') this.stats.aces++; } return this.fault(1 - b.last, b.hits === 1 ? 'Ace!' : 'Double bounce', true); }
      }
      if (Math.abs(b.x) > 14 || Math.abs(b.z) > 20) return this.fault(b.bounces ? 1 - b.last : b.last, b.bounces ? 'Winner!' : 'Out', !!b.bounces);
      for (const p of recv) {
        const mv = p.mv, reach = p.reach + (p.fx.big ? .55 : 0) + (mv?.k === 'dive' ? .3 : 0), d = Math.hypot(b.x - p.x, b.z - p.z), can = d < reach && b.y < 2.35 + p.y && !p.stun && !p.down;
        if (p.ctl === 'ai') {
          const pl = p.plan, left = pl ? pl.t - this.t : 9;
          if (pl && !pl.leave && !mv && !p.down && !p.stun && !pl.tried && left < .34) {
            if (pl.slam) { pl.tried = 1; this.leap(p, { k: 'slam', t: Math.max(.05, left), x: b.x + b.vx * left, z: b.z + b.vz * left }); } else if (pl.trick && left < .28 && this.legal(p, false) === 'ok') { pl.tried = 1; this.leap(p, { k: 'trick' }); }
            else if (left > .05 && !this.cfg.practice && Math.hypot(pl.x - p.x, pl.z - p.z) > p.reach * .6 + p.spd * left) { pl.tried = 1; if (Math.random() < .15 + p.skill * .55) this.leap(p, { k: 'dive', t: left, x: pl.x, z: pl.z }); }
          }
          if (!pl || pl.leave || !can || this.legal(p) !== 'ok') continue; if (this.t < pl.t - .06 && !(b.bounces && b.vy < -3 && b.y < .5)) continue;
          if (pl.miss) { if (!this.second(p)) pl.leave = true; this.emit('whiff', { p }); continue; } if (mv && !b.bounces) mv.vol = 1; this.aiStrike(p); return;
        }
        if (p.armed <= 0 || !can) continue; const L = this.legal(p);
        if (L === 'no') continue; if (L !== 'ok') { if (mv && mv.k !== 'jump') continue; if (p.hold) continue; if (p.assist) { p.armed = Math.max(p.armed, .12); continue; } p.armed = 0; this.emit('hit', { p, kind: 'drive', q: .3, x: b.x, y: b.y, z: b.z }); return this.fault(p.team, L === 'two' ? 'Must bounce first' : 'Kitchen volley'); }
        const vn = (b.x - p.x) * (b.vx - p.vx) + (b.z - p.z) * (b.vz - p.vz); if (vn < 0 && d > .55 && p.armed > .05 && b.y > .3) continue; // let the ball come in
        if (mv?.k === 'slam' && b.y > 1.95 + p.y) continue;
        if (p.hold) p.pw = this.charge(p); // the ball got here before they let go: it is hit anyway, a little less cleanly
        const lead = this.t - p.pressT, time = p.hold && p.pw ? .85 : lead < .22 ? 1 : clamp(1 - (lead - .22) * 2.2, .3, 1), str = clamp(1.25 - d / reach * .7, .4, 1), low = b.y < .28 ? .75 : 1, stunt = mv && mv.k !== 'jump' ? mv.k : ''; const s = this.sgn(p.team), aim = p.in.a ?? G.aimSide(p.in.x), pace = Math.max(0, Math.hypot(b.vx, b.vz) - 7) * .05 * (1.25 - p.control), run = Math.min(1, Math.hypot(p.vx, p.vz) / 4.5) * .2 * (1.2 - p.control), q0 = clamp(time * str * low + (p.assist ? .06 : 0) - pace * (stunt ? .5 : 1) - (stunt ? 0 : run), .05, 1), q = stunt === 'dive' ? Math.min(q0, .6) : stunt === 'trick' ? Math.max(q0, .62) : q0; let az = clamp(-p.in.z * s, -1, 1), ax = aim;
        // Rushed or stretched shots can miss, more so with a wild aim.
        const risk = (Math.max(0, .72 - q) * .55 + Math.max(0, Math.abs(aim || 0) - .8) * .15) * (this.cfg.practice ? .3 : 1) + (stunt === 'trick' ? .1 * (1.2 - p.control) : 0); if (Math.random() < risk) this.flub = Math.random() < .5 ? 'net' : 'out'; if (mv && !b.bounces) mv.vol = 1; this.hit(p, p.kind, ax, az, q); return;
      }
    }
    serveIn(x, z) { const b = this.ball; return Math.sign(z) !== this.sgn(b.last) && Math.abs(z) > K + .03 && Math.abs(z) <= HL + .05 && Math.abs(x) <= HW + .05 && x * b.box > -.05; }
    coast(dt) { const b = this.ball; if (!b.served) return; this.move(b, dt, 0, this.env); if (b.y < R) { this.rebound(b, this.env); if (Math.abs(b.vy) < .4) b.vy = 0; } if (Math.abs(b.z) < .1 && b.y < NET) b.vz *= -.2; }

    // ---------- scoring ----------
    fault(T, why, winner) { // team T lost the rally
      const b = this.ball, W = 1 - T; b.live = false; this.landing = null; this.state = 'dead'; this.wait = 1.7; this.stats.longRally = Math.max(this.stats.longRally, this.shots);
      // A ball that came off a crab, a rock or the like and was not played again: nobody's fault, so the point is played over.
      if (b.off && !this.cfg.practice && !['Kitchen volley', 'Must bounce first'].includes(why)) { this.emit('point', { team: -1, why: 'Play it again · The ' + b.off + ' got in the way' }); b.off = null; return; }
      const sh = this.team(T).find(p => p.fx.shield); if (sh && !this.cfg.practice) { sh.fx.shield = 0; this.emit('let', { p: sh }); this.emit('point', { team: -1, why: 'Second chance: replay' }); return; }
      if (this.cfg.practice) { this.emit('point', { team: W, why, practice: true }); this.wait = .7; return; }
      let scored = false, out = why; const was = this.serving;
      if (this.scoring === 'rally') { this.score[W]++; scored = true; if (was === W) { if (this.doubles) this.swap(W); } this.serving = W; }
      else if (W === was) { this.score[W]++; scored = true; if (this.doubles) this.swap(W); }
      else if (this.doubles && this.serverNo === 1) { this.serverNo = 2; this.lastServer = this.team(was).find(p => p !== this.server); out += ' · second server'; }
      else { this.serving = W; this.serverNo = 1; this.lastServer = null; out += ' · side out'; }
      const lucky = scored && this.team(W).find(p => p.fx.gold); if (lucky) { lucky.fx.gold = 0; this.score[W]++; out += ' · double'; this.emit('gold', { p: lucky }); }
      if (scored && this.players.some(p => p.team === W && p.ctl === 'me')) this.stats.points++;
      this.emit('point', { team: W, why: out, scored, winner, shots: this.shots });
      const [a, c] = this.score, hi = Math.max(a, c); if (scored && hi >= this.to && Math.abs(a - c) >= 2 || hi >= this.to + 8 && this.cfg.rules !== 'official') { this.over = true; this.winner = a > c ? 0 : 1; this.emit('over', { team: this.winner }); }
    }
    swap(T) { this.team(T).forEach(p => p.side = 1 - p.side); }
    next() { if (!this.over) this.setupPoint(); }
  }
  G.Match = Match;
})();
