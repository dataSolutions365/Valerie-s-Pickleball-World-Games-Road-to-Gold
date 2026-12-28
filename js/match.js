// Draws a Match, connects it to input and the scoreboard, and runs practice drills.
(() => {
  const T = THREE, C = G.COURT, $ = id => document.getElementById(id), mesh = G.mesh, M = G.mat;

  const sfxHint = () => G.sfx('soft');
  // Build the two teams for a match. foes and partner are { name, look, skill }.
  G.myPlayer = (ctl = 'me', team = 0) => ({ team, ctl, name: G.S.name, look: { ...G.S.look }, skills: { ...G.S.skills }, serves: G.myServes(), serve: G.S.serve });
  // Hazards that fall from above, with the colours of their splash.
  const DROPS = { coconut: ['#6b4326', '#d9b98a'], acorn: ['#8a5528', '#f0a030'], stone: ['#8c8468', '#cfc7a4'] };
  G.foe = (name, wid, skill, team = 1) => ({ team, ctl: 'ai', name, look: { ...G.foeLook(name, wid), rank: String(Math.round(G.clamp(skill, 0, 1) * 10)) }, skill: G.clamp(skill + G.difficulty(), 0, 1), serves: G.SERVES.slice(0, 2 + Math.floor(G.clamp(skill, 0, 1) * 5.5)).map(s => s.id) }); // better opponents know more serves
  G.partner = () => { const p = G.PARTNERS.find(x => x.n === G.S.team.partner) || G.PARTNERS[0], l = G.foeLook(p.n, p.w); return { team: 0, ctl: 'ai', name: p.n, look: { ...l, topCol: G.S.team.col, rank: String(Math.round(p.skill * 10)) }, skill: G.clamp(p.skill, 0, 1) }; };

  G.MatchView = class {
    // o: { match, world, wx, custom, viewTeam, onEnd(match), title, drill, online, demo }
    constructor(o) {
      const m = this.m = o.match, w = o.world; this.o = o; this.vs = o.viewTeam === 1 ? -1 : 1;
      const wd = G.buildWorld(w, { weather: o.wx?.[0], wind: () => m.windNow ? m.windNow() : 0, custom: o.custom, crowd: o.custom ? o.custom.crowd !== false : true }); Object.assign(this, G.newScene(wd));
      if (this.vs < 0) wd.userData.dome.rotation.y = wd.userData.court.userData.marks.rotation.y = Math.PI;
      const s = this.scene; this.chars = m.players.map(p => { const c = G.buildChar(p.look); s.add(c.root); c.root.position.set(p.x, 0, p.z); return c; });
      this.me = m.players.find(p => p.ctl === 'me'); this.p2 = m.players.find(p => p.ctl === 'p2');
      if (this.me) { const r = this.meRing = mesh(new T.RingGeometry(.4, .47, 28), M('#ffffff', { basic: 1, p: { transparent: true, opacity: .75, depthWrite: false } }), 0, .02, 0, false); r.rotation.x = -Math.PI / 2; s.add(r); }
      this.ball = mesh(new T.SphereGeometry(C.R + .025, 16, 12), new T.MeshLambertMaterial({ map: G.ballTex(), emissive: '#5a6a00', emissiveIntensity: .55 })); s.add(this.ball);
      const blob = (r, c, op) => { const q = mesh(new T.PlaneGeometry(r, r), new T.MeshBasicMaterial({ map: G.blobTex(), color: c, transparent: true, opacity: op, depthWrite: false }), 0, .025, 0, false); q.rotation.x = -Math.PI / 2; s.add(q); return q; };
      this.shadow = blob(.5, '#000000', .6); this.trail = Array.from({ length: 9 }, (_, i) => { const q = mesh(new T.SphereGeometry(.08 * (1 - i / 11), 8, 6), new T.MeshBasicMaterial({ color: '#f4ff9a', transparent: true, opacity: .4 * (1 - i / 9), depthWrite: false }), 0, -5, 0, false); s.add(q); return q; }); this.tp = [];
      this.land = mesh(new T.RingGeometry(.22, .3, 24), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .85, depthWrite: false }), 0, .03, 0, false); this.land.rotation.x = -Math.PI / 2; s.add(this.land);
      // Where the next shot will go: three rings on the far court, with the chosen one lit.
      this.aims = [-1, 0, 1].map(i => { const g = new T.Group(), ring = (a, b, op) => { const q = mesh(new T.RingGeometry(a, b, 32), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: op, depthWrite: false }), 0, .032, 0, false); q.rotation.x = -Math.PI / 2; g.add(q); return q; }; g.userData = { i, a: ring(.44, .54, .4), b: ring(.02, .4, 0) }; g.visible = false; s.add(g); return g; });
      this.burst = new G.Burst(s); this.hz = new Map(); this.orbs = new Map(); this.cam = { x: 0, z: 0, k: 0 }; this.endT = 0; this.targets = []; this.ground = new Map(); this.decoys = [-1, 1].map(() => { const q = mesh(this.ball.geometry, this.ball.material, 0, -5, 0); s.add(q); return q; });
      if (o.drill) this.setupDrill(); this.hud(); this.camSnap = true;
      this.onKey = (pad, btn, down) => this.key(pad, btn, down); if (!o.demo) G.input.listeners.add(this.onKey);
    }
    dispose() { G.caster.leave(this); G.input.listeners.delete(this.onKey); if (!this.o.demo) { document.body.classList.remove('mouse'); $('pw0').hidden = $('pw1').hidden = true; } if (this.party) { $('skip').hidden = true; $('banner').className = ''; $('banner').textContent = ''; $('hud').classList.remove('party'); } }
    frame(a) { this.camera.fov = a < .7 ? 62 : a < 1.1 ? 52 : 42; this.aspect = a; }
    key(pad, btn, down) {
      if (this.party) { if (down && btn === 'a' && this.party.t > 2.2) this.skipDance(); return; }
      const p = pad ? this.p2 : this.me; if (!p || this.o.watch) return; if (btn === 'p') { if (down) this.o.online && !this.o.drill ? this.o.online.send({ use: 1 }) : this.m.use(p); return; }
      const kind = { a: 'drive', b: 'dink', c: 'lob', j: 'move' }[btn]; if (this.o.online?.guest) { this.o.online.send({ k: down ? kind : null, r: !down }); return; } if (down) this.m.press(p, kind); else this.m.release(p);
    }
    setupDrill() { const d = this.o.drill; this.dr = { t: d.time, score: 0, streak: 0, best: 0 }; if (d.targets) for (let i = 0; i < (d.id === 'serve' ? 2 : 3); i++) this.addTarget(); }
    addTarget() { const d = this.o.drill, g = new T.Group(), c = G.pick(['#ff5a4f', '#ffc531', '#2aa7e0']); for (let i = 0; i < 3; i++) { const q = mesh(new T.CircleGeometry(.72 - i * .22, 26), M(i % 2 ? '#ffffff' : c, { basic: 1 }), 0, .02 + i * .004, 0, false); q.rotation.x = -Math.PI / 2; g.add(q); } const sv = d.id === 'serve'; g.position.set(sv ? -.6 - Math.random() * 1.8 : G.pick([-1, 0, 1]) * 2 + Math.random() * .5 - .25, 0, -(sv ? 3.8 + Math.random() * 2.2 : 1.6 + Math.random() * 4.2)); this.scene.add(g); this.targets.push(g); }

    // ---------- scoreboard ----------
    hud() {
      const o = this.o, m = this.m; if (o.demo) return; $('hud').hidden = false; $('hud').className = o.drill ? 'drill' : ''; $('skip').hidden = true; $('skip').onclick = () => this.skipDance();
      const nm = t => { const tm = m.players.filter(p => p.team === t); return tm.length > 1 ? G.esc(t === (this.vs < 0 ? 1 : 0) && !o.online ? G.S.team.name : tm.map(p => p.name.split(' ')[0]).join(' & ')) : G.esc(tm[0].name) + '<em>' + G.insignia(tm[0].look) + '</em>'; };
      const a = this.vs < 0 ? 1 : 0; $('nA').innerHTML = nm(a); $('nB').innerHTML = nm(1 - a); $('hudTitle').textContent = o.title || ''; $('banner').textContent = ''; $('banner').className = ''; this.refresh(); $('meter').hidden = $('style').hidden = true; $('btnP').hidden = true;
      $('wind').hidden = !m.env.wind; $('controls').className = o.watch ? 'watch' : 'match'; G.input.mouseMap({ left: 'a', right: 'b', up: 'c', down: 'j', press: 'p' }); $('lblA').textContent = 'Swing'; $('lblB').textContent = 'Dink'; $('lblC').textContent = 'Lob';
      const k = G.input.local2 ? 'Player 1: WASD, F swing, G dink, H lob, R jump, T power. Player 2: arrows, comma swing, period dink, slash lob, N jump, M power.' : G.input.mouseSet() ? 'Your player follows the mouse · Left click swing' + (this.m.cfg?.hold ? ', hold for power' : '') + ' · Right click dink · Wheel up lob · Wheel down '+(this.me?.chair ? 'hop' : 'jump') + ' · Click wheel power-up · Esc pause' : 'WASD or arrows move and aim · Space swing' + (this.m.cfg?.hold ? ', hold for power' : '') + ' · K dink · L lob · I ' + (this.me?.chair ? 'hop, reach' : 'jump, dive') + ' or trick · E power-up · Esc pause'; $('keys').textContent = o.watch ? 'The computer plays both sides · Esc pause' : k;
    }
    refresh() { const m = this.m, a = this.vs < 0 ? 1 : 0; if (this.o.drill) { $('sA').textContent = this.dr.score; $('sB').textContent = Math.ceil(this.dr.t); $('nA').textContent = 'Score'; $('nB').textContent = 'Seconds left'; if (this.o.online) $('call').textContent = this.o.online.board(this.dr.score); return; } $('sA').textContent = m.score[a]; $('sB').textContent = m.score[1 - a]; $('srvA').className = m.serving === a ? 'srv on' : 'srv'; $('srvB').className = m.serving !== a ? 'srv on' : 'srv'; $('call').textContent = 'First to ' + m.to + ', win by 2 · Call ' + m.callScore(); }
    say(t, sub = '', cls = '') { const b = $('banner'); b.className = ''; void b.offsetWidth; b.textContent = t; if (sub) { const s = document.createElement('small'); s.textContent = sub; b.append(s); } b.className = 'go ' + cls; }

    // ---------- events from the rules engine ----------
    react(e) {
      const m = this.m, mine = e.p && e.p.team === (this.vs < 0 ? 1 : 0), c = e.p && this.chars[e.p.i], sfx = this.o.demo ? () => { } : G.sfx, cr = this.world.userData.crowd?.userData;
      switch (e.e) {
        case 'style': if (e.p === this.me) { G.S.serve = G.serveStyle(e.style).id; G.save(); } sfx('soft'); break;
        case 'hit': c.swing(e.kind, e.bh); if (e.kind === 'slam') { this.shake = .4; sfx('boom'); this.burst.go(e.x, e.y, e.z, ['#ff5a1f', '#ffc531', '#ffffff'], 46, 3.4, 2.6, 5, .7); if (!this.o.demo) this.say('Fire slam!', e.p === this.me ? '' : e.p.name, mine ? 'good' : 'bad'); } if (e.kind === 'trick' && !this.o.demo) this.say(e.p.chair ? 'Spin shot!' : 'Between the legs!', e.p === this.me ? '' : e.p.name, mine ? 'good' : 'bad'); if (e.kind === 'serve' && e.style && e.style !== 'classic' && !this.o.demo && e.p !== this.me) this.tag(G.serveStyle(e.style).n, .5); sfx(e.kind === 'smash' ? 'smash' : e.kind === 'dink' ? 'soft' : 'hit'); this.burst.go(e.x, e.y, e.z, e.q > .82 ? ['#ffffff', '#e9ff3a', '#ffc531'] : '#ffffff', e.q > .82 ? 14 : 5, 2.2, 1.2, 4, .35); if (e.kind === 'smash') this.shake = .25; else if (e.pw > .4) { this.shake = .12 + e.pw * .1; sfx('smash'); this.burst.go(e.x, e.y, e.z, ['#ffc531', '#ff8a3c', '#ffffff'], 10 + Math.round(e.pw * 16), 2.8, 1.6, 5, .5); } if (e.p === this.me && e.kind !== 'serve' && e.kind !== 'trick' && e.kind !== 'slam' && !this.o.demo) this.tag(e.kind === 'dive' ? (e.p.chair ? 'Great reach' : 'Great dive') : e.over ? 'Too much power!' : e.pw > .4 ? (e.q > .82 ? 'Perfect power shot' : 'Power shot') + ' · ' + Math.round(e.v * 2.237) + ' mph' : e.q > .82 ? (e.bh ? 'Perfect backhand' : 'Perfect') : e.q > .6 ? (e.bh ? 'Good backhand' : 'Good') : e.q > .35 ? 'Off balance' : 'Mistimed', e.q); break;
        case 'bounce': sfx('bounce'); this.burst.go(e.x, .05, e.z, '#ffffff', 5, 1, .8, 5, .3); if (this.o.drill && !e.own) this.drillBounce(e); break;
        case 'again': if (e.p === this.me && !this.o.demo) this.tag('Second bounce, still good', .5); break;
        case 'net': sfx('net'); this.netWob = .5; break; case 'whiff': sfx('whiff'); c.swing('drive'); break;
        case 'ready': this.refresh2 = true; if (!this.o.demo && !this.o.drill && m.server.ctl === 'me') this.say('Your serve', G.input.touch ? 'Hold Swing, let go in the green' : 'Hold ' + (G.input.local2 ? 'F' : G.input.mouseSet() ? 'left click or Space' : 'Space') + ', let go in the green', 'soft'); break;
        case 'point': { if (this.o.drill) { if (e.team === 1) this.dr.streak = 0; break; } this.refresh(); const my = this.vs < 0 ? 1 : 0; if (e.team < 0) { const [a, s] = e.why.split(' · '); this.say(a, s || '', 'soft'); break; } const w0 = e.team === my, two = !!this.p2 && this.p2.team !== this.me.team; if (!this.o.demo) { this.say(e.why.split(' · ')[0], (e.scored ? (two ? (w0 ? this.me : this.p2).name + ' scores' : w0 ? 'Your point' : 'Their point') : e.why.split(' · ')[1] === 'second server' ? 'Second server' : 'Side out') + (e.shots > 9 ? ' · ' + e.shots + '-shot rally' : ''), w0 || two ? 'good' : 'bad'); sfx(w0 || two ? 'point' : 'lose'); if (e.shots > 9) sfx('cheer'); } cr?.cheer(e.shots > 9 ? 1 : .5); m.players.forEach((p, i) => { if (p.team === e.team && e.scored) this.chars[i].st.cheer = 1; }); break; }
        case 'let': sfx('orb'); break; case 'ace': sfx('cheer'); break;
        case 'leap': sfx('jump'); if (e.kind !== 'trick') this.burst.go(c.root.position.x, .05, c.root.position.z, '#ffffff', 7, 1.2, .8, 5, .35); break;
        case 'land': sfx('soft'); this.burst.go(c.root.position.x, .05, c.root.position.z, '#ffffff', 6, 1.4, .5, 5, .3); break; case 'flop': sfx('stun'); this.burst.go(c.root.position.x, .05, c.root.position.z, '#ffffff', 14, 1.8, .9, 5, .5); break;
        case 'bump': sfx('stun'); c.st.stun = .8; this.burst.go(c.root.position.x, 1.4, c.root.position.z, '#ffc531', 10, 1.6, 1.5, 4, .6); break;
        case 'slip': sfx('stun'); c.st.fall = 1.2; c.st.stun = 1.2; this.burst.go(c.root.position.x, .2, c.root.position.z, ['#ffffff', '#bfe4ff'], 22, 2, 1.8, 6, .7); if (!this.o.demo) this.say(e.p === this.me ? (e.p.chair ? 'You skidded!' : 'You slipped!') : e.p.name + (e.p.chair ? ' skidded!' : ' slipped!'), '', mine ? 'bad' : 'good'); break;
        case 'burn': sfx('stun'); c.st.stun = .6; this.burst.go(c.root.position.x, .3, c.root.position.z, ['#ff5a1f', '#ffc531'], 20, 1.2, 3, 5, .7); if (!this.o.demo) this.tag(e.p.chair ? 'Hot ground!' : 'Hot feet!', .5); break;
        case 'wave': sfx('boom'); for (let i = 0; i < 9; i++) this.burst.go((i - 4) * .8, .4, e.z * 2, ['#25a9c9', '#ffffff', '#8fe0f0'], 12, 1.4, 3, 6, .9); this.shake = .15; break;
        case 'warp': sfx('power'); for (const x of [e.x, e.x + e.d]) this.burst.go(x, e.y, e.z, ['#e23fd0', '#3ff0e0'], 18, 2, 2, 2, .5); break;
        case 'patch': sfx('orb'); break; case 'gold': sfx('win'); this.burst.go(c.root.position.x, 1.6, c.root.position.z, ['#ffc531', '#ffffff'], 40, 3, 4, 6, 1.1); break;
        case 'erupt': sfx('boom'); this.burst.go(e.x, .1, e.z, DROPS[e.model] ? DROPS[e.model] : ['#ff5a1f', '#ffc531', '#ff8a3c'], 34, 1.6, 6, 9, .9); this.shake = .18; break; case 'warn': sfx('warn'); break;
        case 'deflect': { const k = G.SOLID[e.model], o = this.hz.get(e.h); if (o) o.hop = .45; if (!k) break; sfx(k.e > .8 ? 'boing' : k.e < .3 && e.model !== 'lava' ? 'thud' : 'knock'); this.burst.go(e.x, e.y, e.z, DROPS[e.model] || (e.model === 'lava' ? ['#ff5a1f', '#ffc531'] : ['#ffffff', '#ffe27a']), 16, 2.6, 1.8, 5, .45); if (e.play) { this.ping(e.x, e.y, e.z); if (!this.o.demo) this.say('Off the ' + k.n + '!', '', 'soft'); } break; }
        case 'trip': { const k = G.SOLID[e.model]?.n || 'thing', o = this.hz.get(e.h); if (o) o.hop = .45; sfx('stun'); c.st.trip = .75; c.st.stun = .75; this.burst.go(c.root.position.x, .15, c.root.position.z, ['#ffffff', '#ffc531'], 16, 1.8, 1.4, 5, .5); if (!this.o.demo && e.p === this.me) { this.shake = .15; this.say(e.p.chair ? 'Bumped!' : 'Tripped!', (e.p.chair ? 'Hop over the ' : 'Jump over the ') + k, 'bad'); } break; }
        case 'bonk': { const o = this.hz.get(e.h); if (o) o.hop = .45; if (e.p !== this.me && e.p !== this.p2) break; sfx(e.model === 'gummy' || e.model === 'jelly' ? 'boing' : 'thud'); this.burst.go(c.root.position.x, .7, c.root.position.z, '#ffffff', 8, 1.5, .8, 5, .35); break; }
        case 'clear': if (e.p === this.me && !this.o.demo) this.tag('Cleared it!', .9); break;
        case 'orb': sfx('orb'); break; case 'grab': sfx('orb'); this.burst.go(c.root.position.x, 1, c.root.position.z, G.POWERS[e.kind].c, 18, 2, 2.4, 5, .6); break;
        case 'power': sfx('power'); this.burst.go(c.root.position.x, 1, c.root.position.z, G.POWERS[e.kind].c, 30, 3, 3, 5, .8); if (!this.o.demo) this.say(G.POWERS[e.kind].n, mine ? G.POWERS[e.kind].d : e.p.name + ' used a power-up', mine ? 'good' : 'bad'); break;
        case 'over': if (!this.o.demo) { sfx(e.team === (this.vs < 0 ? 1 : 0) || this.p2 ? 'win' : 'lose'); sfx('cheer'); } cr?.cheer(3); this.celebrate(e.team); break;
      }
    }
    // A ring at the spot where the ball struck something, so the bounce is easy to follow.
    ping(x, y, z) { if (!this.pg) { this.pg = mesh(new T.RingGeometry(.2, .27, 28), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, side: T.DoubleSide }), 0, 0, 0, false); this.scene.add(this.pg); } this.pg.position.set(x, y, z); this.pgT = .45; }
    tag(t, q) { const el = $('tag'); el.textContent = t; el.className = ''; void el.offsetWidth; el.className = q > .82 ? 'go perfect' : 'go'; }
    drillBounce(e) {
      const d = this.o.drill; if (e.last !== 0 || !e.first) return;
      if (d.targets) for (const g of this.targets) if (Math.hypot(g.position.x - e.x, g.position.z - e.z) < .95) { const close = Math.hypot(g.position.x - e.x, g.position.z - e.z) < .35; this.dr.score += close ? 3 : 1; G.sfx('coin'); this.say(close ? 'Bullseye' : 'Hit', '+' + (close ? 3 : 1), 'good'); this.burst.go(e.x, .1, e.z, ['#ff5a4f', '#ffc531', '#ffffff'], 24, 2.4, 3, 8, .7); if (!this.o.free) G.bump('targets'); this.scene.remove(g); this.targets.splice(this.targets.indexOf(g), 1); this.addTarget(); break; }
      if (d.id === 'dink') { if (Math.abs(e.z) < C.K && Math.abs(e.x) < C.HW) { this.dr.score++; G.sfx('coin'); this.tag('In the kitchen', 1); } else this.tag('Too deep', .4); }
      if (d.id === 'rally') { this.dr.score++; }
    }

    // The winners stand together, face the camera and do their victory dance. A win on this device can be skipped.
    celebrate(team) {
      const o = this.o, m = this.m, win = m.players.map((p, i) => i).filter(i => m.players[i].team === team), mine = team === (this.vs < 0 ? 1 : 0) || !!this.p2, at = win.map(i => m.players[i]), n = win.length;
      if (o.demo) { win.forEach(i => { this.chars[i].st.cheer = 6; }); this.endT = 3; return; }
      const cx = G.clamp(at.reduce((s, p) => s + p.x, 0) / n, -2.2, 2.2), side = team ? -1 : 1, cz = side * G.clamp(Math.abs(at.reduce((s, p) => s + p.z, 0) / n), 2.6, 5.5);
      this.party = { win, cx, cz, side, t: 0, mine, skip: !o.cup, id: at[0].look.dance, seat: win.map((_, k) => n > 1 ? (k ? 1 : -1) * 1.05 : 0) }; const me = this.me && this.me.team === team ? this.me : at[0]; this.party.id = G.danceOf(me.look.dance).id; this.endT = mine ? o.cup ? 5 : 8 : 3.6;
      win.forEach((i, k) => { this.party.seat[k] *= at[0].x <= (at[1]?.x ?? at[0].x) ? 1 : -1; this.chars[i].st.near = n > 1; }); $('hud').classList.add('party'); $('skip').hidden = true; for (const id of ['btnP', 'meter', 'style']) $(id).hidden = true;
      this.party.title = mine && !this.p2 ? 'You win!' : at.map(p => p.name.split(' ')[0]).join(' and ') + (n > 1 ? ' win!' : ' wins!');
    }
    skipDance() { const q = this.party; if (q?.skip && q.t > 1.5) this.endT = 0; }
    // Places a winner on their spot. Returns true once they are dancing.
    dance(i, c, dt) {
      const q = this.party, k = q ? q.win.indexOf(i) : -1; if (k < 0) return false; const p = this.m.players[i], r = c.root, go = Math.min(1, q.t / .7), e = go * go * (3 - 2 * go), tx = q.cx + q.seat[k], face = q.side > 0 ? 0 : Math.PI, turn = ((face - r.rotation.y) % 6.2832 + 9.4248) % 6.2832 - 3.1416;
      if (q.from?.[i] === undefined) (q.from = q.from || {})[i] = [r.position.x, r.position.z]; const [fx, fz] = q.from[i], far = Math.hypot(tx - fx, q.cz - fz); r.position.set(fx + (tx - fx) * e, 0, fz + (q.cz - fz) * e); r.rotation.y += turn * Math.min(1, dt * 9); c.parts.paddle.scale.setScalar(1); if (q.t > .7) c.st.dance = G.danceOf(p.look.dance).id; c.update(dt, { speed: go < 1 && far > .3 ? .8 : 0 }); return true;
    }
    partyStep(dt) {
      const q = this.party; if (!q) return; const me0 = this.me && q.win.includes(this.me.i) ? this.me : this.m.players[q.win[0]]; this.ball.visible = this.shadow.visible = false; for (const s of [...this.trail, ...this.decoys]) s.visible = false; const was = q.t; q.t += dt; G.groove(q.id); if (was <= .9 && q.t > .9) { this.refresh(); const b = $('banner'); b.className = ''; b.textContent = q.title; const s = document.createElement('small'); s.textContent = G.danceName(G.danceOf(q.id), me0?.look); b.append(s); void b.offsetWidth; b.className = 'hold ' + (q.mine ? 'good' : ''); } if (was <= 1.5 && q.t > 1.5) $('skip').hidden = !q.skip;
      if (q.mine && Math.floor(was * 1.6) !== Math.floor(q.t * 1.6)) { const a = Math.random() * 6.28; this.burst.go(q.cx + Math.cos(a) * 1.8, 2.4, q.cz - q.side * 1.4 + Math.sin(a) * .5, G.COLS, 26, 2.4, 3, 6, 1.3); }
    }

    // A wheelchair rolls the way it points, forward or backward, so it lines up with the movement while the player keeps facing the net.
    steerChair(p, c, face, sp) {
      if (sp < .16) return sp < .06 ? face : c.wy ?? face; const wrap = a => (a % 6.2832 + 9.4248) % 6.2832 - 3.1416, d = wrap(Math.atan2(p.vx, p.vz) - face), now = wrap(c.root.rotation.y - face), o = [d, wrap(d + Math.PI)].filter(a => Math.abs(a) < 1.85).sort((a, b) => Math.abs(a - now) - Math.abs(b - now))[0] ?? 0; return c.wy = face + o;
    }

    // ---------- every frame ----------
    update(dt, t) {
      const m = this.m, vs = this.vs, I = G.input.pads;
      if (!this.o.demo) this.mouseStep(dt); for (const [p, k] of [[this.me, 0], [this.p2, 1]]) if (p?.hold && !I[k].on.a) m.release(p); // let go while paused
      if (!this.o.demo) { if (this.o.online?.guest) this.o.online.frame(dt, I[0], vs); else { if (this.me) { this.me.in.x = I[0].x * vs; this.me.in.z = I[0].z * vs; this.me.in.a = I[0].a; this.me.in.to = I[0].to; } if (this.p2) { this.p2.in.x = I[1].x; this.p2.in.z = I[1].z; } } }
      m.update(dt); this.o.online?.host && this.o.online.push(dt);
      for (const e of m.events) this.react(e); G.caster.watch(this, dt, m.events); m.events.length = 0;
      const b = m.ball, far = this.o.drill;
      m.players.forEach((p, i) => {
        const c = this.chars[i], s = p.team === 0 ? 1 : -1, sp = Math.hypot(p.vx, p.vz) / 4.4, run = sp > .55 && (!p.armed || p.hold), face = s > 0 ? Math.PI : 0; let yaw = face; if (run) { const mv = Math.atan2(p.vx, p.vz); let d = ((mv - face + 9.4248) % 6.2832) - 3.1416; yaw = face + G.clamp(d, -1.05, 1.05); }
        const mk = p.mv?.k, down = mk === 'dive' || p.down > .3, trick = mk === 'trick'; if (mk === 'dive') c.dyaw = Math.atan2(p.mv.vx ?? p.vx, p.mv.vz ?? p.vz); if (down) yaw = c.dyaw ?? face; else if (p.chair) yaw = this.steerChair(p, c, face, sp); else if (trick) yaw = face + Math.PI;
        const side = (b.x - p.x) * s, near = m.state === 'rally' && b.live && b.last !== p.team && Math.abs(b.z - p.z) < 5; c.bh = near && (c.bh ? side < 0 : side < -.25); // gets the paddle ready on the side the ball is coming to
        if (this.dance(i, c, dt)) return;
        const r = c.root, turn = ((yaw - r.rotation.y) % 6.2832 + 9.4248) % 6.2832 - 3.1416; r.position.set(p.x, p.y || 0, p.z); r.rotation.y += turn * Math.min(1, dt * (down || trick && !p.chair ? 22 : 12)); const twist = p.chair && !down ? G.clamp(((face - r.rotation.y) % 6.2832 + 9.4248) % 6.2832 - 3.1416, -1.2, 1.2) : 0; c.update(dt, { twist, air: p.y > .05 && mk !== 'dive', leap: true, dive: down, trick, bh: c.bh, speed: trick ? .5 : sp, ready: m.state !== 'over' && !m.over && sp < .5, look: G.clamp(-(b.x - p.x) * s * .12, -.6, .6) }); c.parts.paddle.scale.setScalar(p.fx.big ? 1.9 : 1); if (p.fx.shoes && sp > .3) this.burst.go(p.x, .1, p.z, '#3fb95a', 1, .4, .6, 2, .4); if (p.fx.fire) this.burst.go(p.x - s * -.4, 1, p.z, '#ff6a2a', 1, .3, 1, -1, .4); if (p.fx.next || p.fx.gold || p.fx.crowd) this.burst.go(p.x - s * -.4, 1, p.z, G.POWERS[p.fx.next || (p.fx.gold ? 'gold' : 'crowd')]?.c || '#ffffff', 1, .3, 1, -1, .4); if (p.slow) this.burst.go(p.x, 1, p.z, '#bfe4ff', 1, .5, .3, 3, .5);
      });
      this.ball.position.set(b.x, Math.max(C.R, b.y), b.z); this.ball.rotation.x += b.vz * dt * 3; this.ball.rotation.z -= b.vx * dt * 3; this.shadow.position.set(b.x, .03, b.z); this.shadow.scale.setScalar(1 + Math.max(0, b.y) * .22); this.shadow.material.opacity = .65 / (1 + Math.max(0, b.y) * .4);
      this.tp.unshift([b.x, b.y, b.z]); this.tp.length = Math.min(this.tp.length, 20); this.trail.forEach((q, i) => { const p = this.tp[(i + 1) * 2 - 1]; if (p && m.state === 'rally') q.position.set(...p); else q.position.y = -5; q.material.color.set(b.fire ? '#ff6a2a' : G.POWERS[b.sp]?.c || '#f4ff9a'); }); this.special(b, dt); if (b.fire && b.live) this.burst.go(b.x, b.y, b.z, ['#ff5a1f', '#ffc531'], 2, .6, .6, 1, .4);
      const L = m.landing, mineSide = L && b.live && Math.sign(L.z) === vs && b.last !== (vs < 0 ? 1 : 0); this.land.visible = !!mineSide && !b.bounces && !this.o.demo; if (this.land.visible) { this.land.position.set(L.x, .035, L.z); this.land.scale.setScalar(1 + .2 * Math.sin(t * 10)); this.land.material.color.set(m.inCourt(L.x, L.z) ? '#e9ff3a' : '#ff5a4f'); }
      if (this.me) { this.meRing.position.set(this.me.x, .028, this.me.z); }
      this.partyStep(dt); this.aimStep(t); this.drawHazards(t, dt); this.burst.tick(dt); this.world.userData.tick(t, dt);
      const nt = this.world.userData.court.userData.net; this.netWob = Math.max(0, (this.netWob || 0) - dt); nt.rotation.x = Math.sin(t * 40) * .12 * this.netWob;
      this.camStep(dt, t); if (!this.o.demo) this.hudStep(dt);
      if (this.o.drill && !this.done) { this.dr.t -= dt; if (this.dr.t <= 0) { this.done = true; this.o.onEnd?.(this); } }
      if (m.over && !this.done) { if (this.o.demo) { this.done = true; this.o.onEnd?.(m); } else { this.endT -= dt; if (this.endT <= 0 && this.endT > -90) { this.done = true; this.o.onEnd?.(m); } } }
    }
    // The player always runs to where the pointer touches the ground, or up to the kitchen line when it points across the net.
    // Moving the mouse left or right as you hit picks the side, like pushing a stick. A blue ring shows the best place to stand.
    mouseStep(dt) {
      const I = G.input, M = I.mouse, ok = I.mouseOk() && !this.party, me = this.me, m = this.m, vs = this.vs; let s = null; const g = ok && me && M.on && this.camera && this.ray(M.x, M.y);
      const u = M.x / G.stage.w, f = this.flick = this.flick || { u, side: 0, t: 0 }; f.u += (u - f.u) * (1 - Math.exp(-dt * 9)); f.t = Math.max(0, f.t - dt); if (Math.abs(u - f.u) > .035) { f.side = Math.sign(u - f.u) * vs; f.t = .5; }
      if (g) {
        const z = g.z * vs, to = { x: G.clamp(g.x, -C.HW - 1.8, C.HW + 1.8), z: vs * (z > 0 ? G.clamp(z, .5, C.HL + 2.5) : C.K + .3) }, off = to.x - me.x, side = Math.abs(off) > .9 ? Math.sign(off) : f.t ? f.side : 0; s = { x: 0, z: 0, a: side * .8, to };
        if (m.state === 'serve' && m.server === me) { const dx = me.side === 0 ? -vs : vs; if (z < 0) s.x = G.clamp((g.x - dx * C.HW / 2) / .95, -1, 1) * vs; } // aims the serve across the box
      }
      I.steerMouse(ok, s);
      if (!this.spot) { this.spot = mesh(new T.RingGeometry(.3, .4, 28), new T.MeshBasicMaterial({ color: '#7fd0ff', transparent: true, opacity: .95, depthWrite: false }), 0, .034, 0, false); this.spot.rotation.x = -Math.PI / 2; this.scene.add(this.spot); }
      const p = s && m.state === 'rally' && m.ball.live && m.ball.last !== me.team && me.plan; this.spot.visible = !!p && !p.leave; if (this.spot.visible) this.spot.position.set(p.x, .034, p.z);
    }
    ray(px, py) { const r = $('c').getBoundingClientRect(), c = this.camera, v = (this.rv = this.rv || new T.Vector3()).set((px - r.left) / r.width * 2 - 1, 1 - (py - r.top) / r.height * 2, .5); c.updateMatrixWorld(); v.unproject(c).sub(c.position); const k = v.y < -.0001 ? Math.min(60, -c.position.y / v.y) : 60; return { x: c.position.x + v.x * k, z: c.position.z + v.z * k }; }
    // The power bar floats over the head of whoever is holding Swing.
    powerBar(p, el) {
      const c = p?.hold && !this.m.over ? this.m.charge(p) : 0; el.hidden = !c; if (!c) return; const v = (this.pv = this.pv || new T.Vector3()).set(p.x, (p.y || 0) + 2.15, p.z).project(this.camera), st = G.stage; el.style.left = G.clamp((v.x + 1) / 2 * st.w, 60, st.w - 60) + 'px'; el.style.top = Math.max(110, (1 - v.y) / 2 * st.h) + 'px'; el.firstElementChild.style.width = c * 100 + '%'; el.className = 'pw' + (c > G.HOLD.SAFE ? ' hot' : '');
    }
    // Shown while the ball is on its way to a player on this device. Two on one keyboard: it belongs to whoever is nearer.
    aimStep(t) {
      const m = this.m, b = m.ball, on = !this.o.demo && m.state === 'rally' && b.live && !m.over && this.o.drill?.id !== 'serve', near = p => Math.hypot(p.x - b.x, p.z - b.z), p = on && [this.me, this.p2].filter(p => p && p.team !== b.last).sort((a, c) => near(a) - near(c))[0];
      if (!p) { for (const g of this.aims) g.visible = false; return; }
      const pad = G.input.pads[p === this.p2 ? 1 : 0], v = p === this.p2 ? 1 : this.vs, x = pad.a !== null && p === this.me ? pad.a : G.aimSide(pad.x * v), far = p.team === 0 ? -1 : 1, kind = p.armed > 0 ? p.kind : 'drive', z = kind === 'dink' ? 1.25 : kind === 'lob' ? 5.5 : 5;
      for (const g of this.aims) { const u = g.userData, hit = Math.sign(x) === u.i, k = hit ? 1 + .08 * Math.sin(t * 9) : .8; g.visible = true; g.position.set(u.i * 2, 0, far * z); g.scale.setScalar(k); u.a.material.color.set(hit ? '#e9ff3a' : '#ffffff'); u.a.material.opacity = hit ? .95 : .3; u.b.material.color.set('#e9ff3a'); u.b.material.opacity = hit ? .4 : 0; }
    }
    // World specials in flight: hidden by leaves, joined by two mirages, or trailing their own sparks.
    special(b, dt) {
      const fly = b.live && !b.bounces && b.sp, over = fly && Math.sign(b.z) !== (b.last === 0 ? 1 : -1), hide = over && b.sp === 'leaf'; this.ball.visible = !hide; this.trail.forEach(q => q.visible = !hide);
      const near = over && b.sp === 'mirage' ? Math.min(1.3, Math.abs(b.z) * .55) : 0; this.decoys.forEach((q, i) => { q.visible = near > 0; if (near) q.position.set(b.x + (i ? near : -near), this.ball.position.y, b.z); });
      if (fly && (!hide || Math.random() < .5)) this.burst.go(b.x + (hide ? Math.random() - .5 : 0), b.y, b.z + (hide ? Math.random() - .5 : 0), hide ? ['#e0742a', '#c9452a', '#f0b030'] : [G.POWERS[b.sp]?.c || '#ffffff', '#ffffff'], hide ? 3 : 1, .8, .5, 1.5, .5);
    }
    drawGround(t) {
      const m = this.m, live = new Set();
      for (const h of m.patches || []) {
        live.add(h.id); let o = this.ground.get(h.id);
        if (!o) {
          const c = { frost: ['#d9f3ff', '#ffffff'], lava: ['#ff4a14', '#ffc531'], vines: ['#256b35', '#5fbf57'], whirl: ['#0f8f9c', '#bff6ff'] }[h.kind]; o = new T.Group(); const flat = (g, col, y, op) => { const q = mesh(g, new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false }), 0, y, 0, false); q.rotation.x = -Math.PI / 2; o.add(q); return q; };
          flat(new T.CircleGeometry(h.r, 28), c[0], .02, .78); flat(new T.RingGeometry(h.r - .07, h.r, 32), c[1], .024, .9);
          if (h.kind === 'whirl') for (let i = 0; i < 6; i++) flat(new T.RingGeometry(h.r * (.2 + i * .13), h.r * (.24 + i * .13), 20, 1, i * 1.1, 3.6), c[1], .026, .6); else for (let i = 0; i < 9; i++) { const a = i * 2.4, d = h.r * (.25 + (i % 3) * .28), q = h.kind === 'frost' ? mesh(new T.ConeGeometry(.05, .16 + (i % 3) * .07, 5), M('#eafaff', { flat: 1 }), Math.cos(a) * d * 1.1, .08, Math.sin(a) * d * 1.1) : h.kind === 'lava' ? mesh(new T.SphereGeometry(.09, 8, 6), M(c[1], { basic: 1 }), Math.cos(a) * d, .03, Math.sin(a) * d, false) : mesh(new T.TorusGeometry(.17, .035, 6, 10, 3.6), M(i % 2 ? c[0] : c[1]), Math.cos(a) * d, .04, Math.sin(a) * d); q.rotation.y = a; o.add(q); }
          this.scene.add(o); this.ground.set(h.id, o); o.scale.setScalar(.01);
        }
        o.position.set(h.x, 0, h.z); const k = Math.min(1, h.life / .6); o.scale.setScalar(o.scale.x + (Math.max(.01, k) - o.scale.x) * .2); if (h.kind === 'whirl') o.rotation.y = -t * 3; if (h.kind === 'lava' && Math.random() < .15) this.burst.go(h.x + Math.random() - .5, .1, h.z + Math.random() - .5, '#ff8a3c', 1, .3, 1.4, 1, .6);
      }
      for (const [id, o] of this.ground) if (!live.has(id)) { this.scene.remove(o); G.dispose(o); this.ground.delete(id); }
    }
    drawHazards(t, dt) {
      const m = this.m, s = this.scene; this.drawGround(t); if (this.pg) { this.pgT = Math.max(0, this.pgT - dt); const k = 1 - this.pgT / .45; this.pg.visible = this.pgT > 0; this.pg.scale.setScalar(.7 + k * 2.4); this.pg.material.opacity = 1 - k; this.pg.quaternion.copy(this.camera.quaternion); }
      m.haz.forEach((h, i) => {
        let o = this.hz.get(i); if (!o) {
          if (h.t === 'roam' || h.t === 'air') o = G.hazardModel(h.model, h.r);
          else if (h.t === 'vent') { const g = new T.Group(), d = mesh(new T.CircleGeometry(h.r, 26), new T.MeshBasicMaterial({ color: DROPS[h.model] ? '#000000' : '#ff5a1f', transparent: true, opacity: .3, depthWrite: false }), 0, .02, 0, false), r = mesh(new T.RingGeometry(h.r - .06, h.r, 28), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false }), 0, .024, 0, false); d.rotation.x = r.rotation.x = -Math.PI / 2; g.add(d, r); let co = null; if (DROPS[h.model]) { co = G.hazardModel(h.model).root; s.add(co); } o = { root: g, d, r, co, tick() { } }; }
          else { const c = h.t === 'pad' ? '#3ff0e0' : m.w.id === 'forest' ? '#e0742a' : '#dff4ff', d = mesh(new T.CircleGeometry(h.r, 24), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: .6, depthWrite: false }), 0, .018, 0, false); d.rotation.x = -Math.PI / 2; const g = new T.Group(); g.add(d); if (h.t === 'pad') for (let k = 0; k < 2; k++) { const a = mesh(new T.CircleGeometry(.24, 3), M('#1d2440', { basic: 1 }), 0, .022, k * .3 - .1, false); a.rotation.set(-Math.PI / 2, 0, Math.PI / 2); g.add(a); } o = { root: g, tick() { } }; }
          s.add(o.root); this.hz.set(i, o);
        }
        o.root.position.set(h.x, h.t === 'air' ? h.y : 0, h.z); if (this.party) o.root.visible = Math.hypot(h.x - this.party.cx, h.z - this.party.cz) > 3; if (h.t === 'roam') o.root.rotation.y = Math.atan2(h.vx, h.vz); if (o.hop > 0) { o.hop = Math.max(0, o.hop - dt); const q = Math.sin((1 - o.hop / .45) * Math.PI); if (h.t === 'roam') o.root.position.y = q * .28; o.root.scale.set(1 + q * .16, 1 - q * .16, 1 + q * .16); } o.tick(t);
        if (h.t === 'vent') { const k = h.state === 1 ? .35 + .35 * Math.sin(t * 22) : .12; o.d.material.opacity = h.state === 1 ? .55 : .22; o.r.material.opacity = h.state ? k + .3 : .15; o.r.scale.setScalar(h.state === 1 ? .3 + .7 * (1 - G.clamp(h.ph / 1.3, 0, 1)) : 1); if (o.co) { o.co.visible = h.state > 0; o.co.position.set(h.x, h.state === 1 ? .2 + h.ph * 7 : .2, h.z); } }
      });
      const live = new Set(); for (const q of m.orbs) { live.add(q.id); let o = this.orbs.get(q.id); if (!o) { o = G.orbModel(q.kind); s.add(o); this.orbs.set(q.id, o); } o.position.set(q.x, .7 + Math.sin(t * 3 + q.id) * .1, q.z); o.visible = q.life > 3 || Math.sin(t * 18) > 0; } for (const [id, o] of this.orbs) if (!live.has(id)) { s.remove(o); this.orbs.delete(id); }
    }
    camStep(dt, t) {
      const c = this.camera, vs = this.vs, a = this.aspect || 1.6, me = this.me || { x: 0, z: 6 };
      if (this.o.demo) { const q = t * .07; c.position.set(Math.sin(q) * 13, 5.5 + Math.sin(q * 1.7) * 1.2, Math.cos(q) * 13); c.lookAt(0, .6, 0); return; }
      if (this.party) { const q = this.party, port = a < .8, low = G.stage.h < 480, two = q.win.length > 1, s = Math.sin(q.t * .55) * .42, d = (port ? 4.3 : 5) + (two ? port ? 1.9 : .5 : 0), k = Math.min(1, dt * 3.4); c.position.lerp(new T.Vector3(q.cx + Math.sin(s) * d, port ? 1.75 : 1.6, q.cz + Math.cos(s) * d * q.side), k); this.lk.lerp(new T.Vector3(q.cx, port ? 1.15 : low ? 1.3 : 1.02, q.cz), Math.min(1, dt * 4)); c.lookAt(this.lk); return; }
      if (this.m.over) { const w = this.m.players.find(p => p.team === this.m.winner), q = t * .5; c.position.lerp(new T.Vector3(w.x + Math.sin(q) * 3.4, 1.9, w.z + Math.cos(q) * 3.4), Math.min(1, dt * 2.5)); this.lk = (this.lk || new T.Vector3()).lerp(new T.Vector3(w.x, 1, w.z), Math.min(1, dt * 4)); c.lookAt(this.lk); return; }
      const port = a < .8, tx = me.x * (port ? .5 : .32), y = port ? 9.2 : a < 1.2 ? 6.8 : 5.3, z = port ? 15 : a < 1.2 ? 14.4 : 13.9, k = this.camSnap ? 1 : 1 - Math.exp(-dt * 4); this.camSnap = false;
      this.cam.x += (tx - this.cam.x) * k; this.cam.z += ((me.z * vs - 6) * .16 - this.cam.z) * k; this.shake = Math.max(0, (this.shake || 0) - dt); const sh = G.S.set.shake ? this.shake * .35 : 0;
      c.position.set(this.cam.x + (Math.random() - .5) * sh, y + (Math.random() - .5) * sh, vs * (z + this.cam.z)); this.lk = this.lk || new T.Vector3(); this.lk.set(this.cam.x * .8, port ? -.2 : .3, vs * (port ? 1.9 : 1.6)); c.lookAt(this.lk);
      // soft frame when the menu overlays the court
    }
    hudStep(dt) {
      const m = this.m, me = this.me, mt = m.meter; if (m.charge) { this.powerBar(me, $('pw0')); this.powerBar(this.p2, $('pw1')); } if (this.o.drill) this.refresh(); else if (this.refresh2) { this.refresh2 = false; this.refresh(); }
      const show = !!mt && (m.server.ctl === 'me' || m.server.ctl === 'p2'); $('meter').hidden = !show; if (show) $('needle').style.left = mt.v * 100 + '%';
      const sv = m.state === 'serve' && ['me', 'p2'].includes(m.server.ctl) ? m.server : null, el = $('style'); el.hidden = !sv || !!mt; if (sv) { const key = sv.style + sv.ctl + G.input.touch; if (el.dataset.k !== key) { el.dataset.k = key; el.firstChild.textContent = G.serveStyle(sv.style).n; el.lastChild.textContent = G.input.touch ? 'Tap Serve style to change' : G.input.mouseSet() ? 'Roll the wheel up to change' : 'Press ' + (sv.ctl === 'p2' ? 'slash' : G.input.local2 ? 'H' : 'L') + ' to change'; } }
      const lc = sv && sv === me && !mt ? 'Serve style' : 'Lob'; if (this.lc !== lc) { this.lc = lc; $('lblC').textContent = lc; }
      const b = $('btnP'); if (me) { b.hidden = !me.item; if (me.item && b.dataset.k !== me.item) { b.dataset.k = me.item; b.style.background = G.POWERS[me.item].c; $('pIcon').setAttribute('d', G.POWER_PATHS[me.item]); $('lblP').textContent = G.POWERS[me.item].n; } if (!me.item) b.dataset.k = '';
        const k = m.moveFor(me).k || (this.jk === 'slam' || this.jk === 'dive' || this.jk === 'trick' ? '' : 'jump'), j = $('btnJ'); this.jk = k; const ch = me.chair; j.style.visibility = m.state === 'serve' ? 'hidden' : ''; const hot = k && k !== 'jump', n = { slam: 'Fire slam', dive: ch ? 'Reach' : 'Dive', trick: 'Trick shot' }[k] || (ch ? 'Hop' : 'Jump'); if (j.dataset.k !== n) { j.dataset.k = n; $('lblJ').textContent = n; j.classList.toggle('hot', !!hot); if (hot && !this.p2) sfxHint(); } }
      if (m.env.wind) { const w = m.windNow() * this.vs; $('windArrow').style.transform = `rotate(${w < 0 ? 180 : 0}deg) scaleX(${G.clamp(Math.abs(w) * .6, .3, 1.5)})`; $('windTxt').textContent = Math.abs(w).toFixed(1) + ' wind'; }
    }
  };

  // ---------- practice drills ----------
  G.DRILLS = [
    { id: 'target', n: 'Target practice', d: 'Land shots on the rings. Bullseyes score 3.', time: 60, targets: true, coin: 4 },
    { id: 'serve', n: 'Serve school', d: 'Serve onto the rings in the service box.', time: 60, targets: true, coin: 4 },
    { id: 'dink', n: 'Kitchen dinks', d: 'Drop soft shots inside the kitchen.', time: 60, coin: 3 },
    { id: 'rally', n: 'Endless rally', d: 'Keep the ball going as long as you can.', time: 90, coin: 1 },
  ];
  G.makeDrill = (d, world, even = false, hold = true) => {
    const coach = { team: 1, ctl: 'ai', name: 'Coach Dilly', look: { ...G.foeLook('Coach Dilly', 'beach'), hat: 'visor', hatCol: '#3fb95a', topCol: '#3fb95a', top: 'polo' }, skill: 1 };
    const m = new G.Match({ world, players: [G.myPlayer(), coach], to: 99, practice: true, even, hold: hold && G.update('power'), solo: hold, firstServe: d.id === 'serve' ? 0 : 1 }); m.players[0].assist = G.S.set.assist;
    if (d.id === 'serve') { const th = m.think.bind(m); m.think = () => { th(); m.players[1].plan = null; }; }
    const st = m.aiStrike.bind(m); m.aiStrike = p => d.id === 'dink' ? m.hit(p, 'dink', Math.random() * .8 - .4, 0, 1) : d.id === 'rally' ? st(p) : m.hit(p, 'drive', Math.random() - .5, -.6, .9); return m;
  };
})();
