// Run with: node --test tests/rules.test.js
// Plays computer-only games through the real rules engine and checks the outcome.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
global.window = global; for (const f of ['data', 'sim']) (0, eval)(fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8'));
const ai = (team, skill) => ({ team, ctl: 'ai', skill, name: 'x', look: { paddle: 'classic' } });
const make = (wid, a, b, dbl, scoring, extra) => new G.Match({ world: G.world(wid), players: dbl ? [ai(0, a), ai(0, a), ai(1, b), ai(1, b)] : [ai(0, a), ai(1, b)], to: 7, scoring, wx: G.world(wid).wx[0], ...extra });
const finish = m => { while (!m.over && m.t < 4000) m.step(1 / 120); return m; };

test('every world finishes a singles and a doubles game, won by two', () => {
  for (const w of G.WORLDS) for (const d of [false, true]) { const m = finish(make(w.id, .5, .5, d, 'rally', { hazards: true, powers: true })); assert(m.over, w.id); assert(Math.max(...m.score) >= 7); assert(Math.abs(m.score[0] - m.score[1]) >= 2 || Math.max(...m.score) >= 15); }
});
test('traditional scoring: only the serving side scores', () => {
  const m = make('arena', .5, .5, true, 'side'); let s = [0, 0], serving = m.serving;
  while (!m.over && m.t < 4000) { m.step(1 / 120); for (const e of m.events) if (e.e === 'point') { if (e.scored) { assert.equal(e.team, serving); s[e.team]++; } assert.deepEqual(m.score, s); } m.events.length = 0; serving = m.serving; } assert(m.over);
});
test('official rules: to 11, win by two with no limit, only the serving side scores, nothing extra on court', () => {
  for (const d of [false, true]) for (const w of ['arena', 'volcano', 'snow']) {
    const m = make(w, .5, .5, d, 'rally', { hazards: true, powers: true, rules: 'official' }); let serving = m.serving, calls = new Set(); assert.equal(m.haz.length, 0);
    while (!m.over && m.t < 9000) { m.step(1 / 120); calls.add(m.callScore().split(' – ').length); for (const e of m.events) if (e.e === 'point' && e.scored) assert.equal(e.team, serving); m.events.length = 0; serving = m.serving; assert.equal(m.orbs.length, 0); }
    assert(m.over); const hi = Math.max(...m.score), gap = Math.abs(m.score[0] - m.score[1]); assert(hi >= 11 && gap >= 2 && (hi === 11 || gap === 2), m.score.join()); assert.deepEqual([...calls], [d ? 3 : 2]);
  }
  const at = (a, b, rules) => { const m = make('arena', .5, .5, false, 'side', { firstServe: 0, rules }); m.score = [a, b]; m.fault(1, 'Out'); return m.over; };
  assert(!at(10, 10, 'official')); assert(!at(25, 25, 'official')); assert(at(25, 24, 'official')); assert(at(10, 9, 'official')); assert(at(14, 14, 'quick'));
});
test('a much stronger player wins', () => { let w = 0; for (let i = 0; i < 10; i++) w += finish(make('arena', .9, .2, false, 'rally')).winner === 0; assert(w >= 9); });
test('serve faults: into the kitchen and long', () => {
  for (const [pw, why] of [[.05, 'Serve in the kitchen'], [1.1, 'Serve out']]) { const m = make('arena', 1, 1, false, 'rally', { firstServe: 0 }); m.step(1 / 120); m.serve(m.players[0], pw, 0, 0); let got; while (!got) { m.step(1 / 120); got = m.events.find(e => e.e === 'point'); } assert.equal(got.why, why); assert.equal(got.team, 1); }
});
test('volleying from the kitchen, or before two bounces, is a fault', () => {
  const m = make('arena', 1, 1, false, 'rally', { firstServe: 1 }); m.players[0].ctl = 'me'; const p = m.players[0], b = m.ball; Object.assign(b, { live: true, last: 1, bounces: 0, hits: 4, z: 1.5, x: 0 }); p.z = 1.6; assert.equal(m.legal(p), 'kitchen'); p.z = 3; assert.equal(m.legal(p), 'ok'); b.hits = 2; assert.equal(m.legal(p), 'two'); b.bounces = 1; assert.equal(m.legal(p), 'ok');
});
test('stages, dailies and courses are well formed', () => { for (let i = 0; i < 400; i++) { const d = G.dailyFor('2027-' + i); assert.equal(new Set(d.list).size, 3); assert(G.world(d.world).foes.includes(d.foe)); } for (const w of G.WORLDS) assert.equal(w.foes.length, 5); });
test('every serve style lands in the box in every world, and most can be returned', () => {
  for (const w of G.OPEN_WORLDS) for (const st of G.SERVES) for (const pw of [.6, .7, .8]) for (const side of [0, 1]) {
    const m = make(w.id, 1, 1, false, 'rally', { firstServe: 0, wx: ['clear', '', 0] }), p = m.players[0]; m.step(1 / 120); Object.assign(p, { style: st.id, side }); p.x = side ? -1.5 : 1.5; m.serve(p, pw, 0, 0); assert(m.landing && m.serveIn(m.landing.x, m.landing.z), [w.id, st.id, pw, side, JSON.stringify(m.landing)].join(' '));
  }
  let aces = 0, n = 0; for (const st of G.SERVES) for (let i = 0; i < 40; i++) { const m = make('arena', .5, .5, false, 'rally', { firstServe: 0 }), p = m.players[0]; m.step(1 / 120); p.style = st.id; m.serve(p, .7, 0, .1); n++; while (m.state === 'rally' && m.ball.hits < 2) m.step(1 / 120); if (m.ball.hits < 2) aces++; } assert(aces / n < .5, 'aces ' + aces + '/' + n);
});
test('every world has its own special power-up, and only that one turns up there', () => {
  const kinds = new Set(); for (const w of G.WORLDS) { const k = G.worldPower(w.id); assert(k, w.id); kinds.add(k); const seen = new Set(); for (let i = 0; i < 60; i++) { const m = make(w.id, .5, .5, false, 'rally', { powers: true }); m.orbT = -1; m.orbStep(.01); seen.add(m.orbs[0].kind); } assert(seen.has(k), w.id); for (const s of seen) assert(!G.POWERS[s].w || s === k, w.id + ' ' + s); }
  assert.equal(kinds.size, G.WORLDS.length);
});
test('a special decides some rallies but never breaks a match', () => {
  for (const w of G.WORLDS) { const k = G.worldPower(w.id); let won = 0, n = 0; for (let i = 0; i < 14; i++) { const m = make(w.id, .6, .6, i % 2 === 1, 'rally', { hazards: true, powers: true }); let next = 2; while (!m.over && m.t < 4000) { m.step(1 / 120); if (m.t > next) { next = m.t + 6; m.team(0)[0].item = k; m.team(0)[0].itemT = 0; } for (const v of [m.ball.x, m.ball.y, m.ball.z, ...m.players.map(p => p.x + p.z)]) assert(Number.isFinite(v), k); m.events.length = 0; } assert(m.over, k); won += m.winner === 0; n++; } if (process.env.SHOW) console.log(w.id, k, won + '/' + n); assert(won >= 1, k + ' ' + won); }
});
test('ice trips a running player once, and lava slows them', () => {
  for (const [kind, ev] of [['frost', 'slip'], ['lava', 'burn']]) { const m = make('arena', .3, .3, false, 'rally'), p = m.players[0]; p.ctl = 'me'; p.assist = false; m.step(1 / 120); m.server = m.players[1]; m.state = 'rally'; m.ball.live = false; Object.assign(p, { x: -2, z: 4 }); m.patch(kind, 0, 4, 1, 8); p.in.x = 1; let n = 0, fell = false; for (let i = 0; i < 300; i++) { for (const h of m.patches) { h.age += 1 / 120; } m.walk(p, 1 / 120); n += m.events.filter(e => e.e === ev).length; fell = fell || p.stun > 0; m.events.length = 0; } assert.equal(n, 1, kind); assert.equal(fell, kind === 'frost'); assert(p.x > 0, kind + ' ' + p.x); }
});
test('picking a gender keeps the shared styles the player chose', () => {
  const l = G.defaultLook(); G.setGender(l, 'boy'); assert.deepEqual([l.gender, l.hair, l.bottom], ['boy', 'crop', 'shorts']); G.setGender(l, 'girl'); assert.deepEqual([l.hair, l.bottom], ['pony', 'skirt']);
  l.hair = 'afro'; l.bottom = 'joggers'; for (const g of ['none', 'boy', 'girl']) { G.setGender(l, g); assert.deepEqual([l.gender, l.hair, l.bottom], [g, 'afro', 'joggers']); }
});
test('every world has a full outfit, and every outfit a real world', () => { const w = new Set(G.ITEMS.outfit.slice(1).map(o => o.w)); assert.deepEqual([...w].sort(), G.WORLDS.map(x => x.id).sort()); });
test('training tasks, the database rules and the guide agree', () => {
  global.window = global; (0, eval)(fs.readFileSync(path.join(__dirname, '../js/training.js'), 'utf8')); const { TASKS, GROUPS, PROBLEMS } = TRAINING, rules = fs.readFileSync(path.join(__dirname, '../firestore.rules'), 'utf8');
  assert.equal(new Set(TASKS.map(t => t.id)).size, TASKS.length); for (const t of TASKS) { assert(GROUPS.some(g => g[0] === t.g)); assert(t.steps.length && t.want); assert(rules.includes(`d.done.get('${t.id}', 1) is int`), t.id); } for (const [k] of PROBLEMS) assert(rules.includes(`'${k}'`), k);
});

test('girls and boys wear their own hair and clothes, and switching back brings the old ones back', () => {
  const ok = l => { for (const k of Object.keys(G.MATCH)) { const it = G.ITEMS[k].find(i => i.id === (l[k] || 'none')); assert(it, k + ' ' + l[k]); assert(G.fits(l, it), l.gender + ' in ' + it.id); } };
  for (const k in G.MATCH) for (const g in G.MATCH[k]) for (const [a, b] of Object.entries(G.MATCH[k][g])) { const x = G.ITEMS[k].find(i => i.id === a), y = G.ITEMS[k].find(i => i.id === b); assert(x && y, a + ' ' + b); assert(!G.fits({ gender: g }, x) && G.fits({ gender: g }, y), a + ' to ' + b); }
  for (const k in G.MATCH) for (const it of G.ITEMS[k]) for (const g of ['girl', 'boy', 'none']) ok(G.suitUp({ ...G.defaultLook(), gender: g, [k]: it.id }));
  const l = G.defaultLook(), past = {}; G.setGender(l, 'girl', past); Object.assign(l, { hair: 'braids', outfit: 'gown', hat: 'tiara' }); G.setGender(l, 'boy', past); ok(l); assert.equal(l.outfit, 'royal'); l.hair = 'quiff'; G.setGender(l, 'girl', past); assert.deepEqual([l.hair, l.outfit, l.hat], ['braids', 'gown', 'tiara']); G.setGender(l, 'boy', past); assert.equal(l.hair, 'quiff');
  for (const w of G.WORLDS) for (const n of w.foes) { const f = G.foeLook(n, w.id); assert(f.gender); ok(f); }
});

test('trophy groups count past wins, and match what the rules accept', () => {
  for (const f of ['ranks', 'trophies']) (0, eval)(fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8'));
  const S = { career: {}, cups: {} }; assert.equal(G.trophies(S).all, 0); assert.equal(G.group(0), 0);
  S.career.beach = [3, 3, 1, 1, 1]; S.career.jungle = [1, 2, 0, 0, 0]; S.cups.bronze = { gold: 9, silver: 1, bronze: 0 }; S.cups.silver = { gold: 0, silver: 4, bronze: 0 };
  assert.deepEqual(G.trophies(S), { champs: 1, courses: 1, cups: 3, all: 5 }); assert.equal(G.GROUPS[G.group(5)].n, 'Silver'); assert.equal(G.GROUPS[G.group(4)].n, 'Bronze');
  assert(G.GROUPS.at(-1).need <= G.WORLDS.length * 2 + G.CUPS.length * G.CUP_MAX); assert(fs.readFileSync(path.join(__dirname, '../firestore.rules'), 'utf8').includes(`got(d, 'tg', ${G.GROUPS.length - 1})`));
  assert.equal(G.badgeRead({ tg: 3, rk: 2 }).group, '3'); assert.equal(G.badgeRead({ tg: 9 }).group, ''); assert.equal(G.badgeRead({}).group, ''); assert.equal(G.groupIcon(undefined), ''); assert.equal(new Set(G.WINS.map(w => w.id)).size, 23); assert(G.WINS.every(w => w.p.every(p => typeof p === 'string' && !p.includes('NaN')) && w.bg));
});

test('holding a side sends the ball there, and never pulls the player off the ball', () => {
  for (const assist of [true, false]) {
    const m = new G.Match({ world: G.world('beach'), players: [{ team: 0, ctl: 'me', name: 'a', look: {}, skills: {} }, ai(1, 1)], to: 99, scoring: 'rally', wx: G.world('beach').wx[0] }), p = m.players[0], got = { '-1': [], 0: [], 1: [] }; p.assist = assist; let side = 0, seen = -1, miss = 0;
    while (m.t < 1200) {
      const b = m.ball; p.in.x = p.in.z = 0;
      if (m.state === 'serve' && m.server === p) { if (!m.meter) m.press(p); else if (m.meter.v > .62 && m.meter.d > 0) m.release(p); }
      if (m.state === 'rally' && b.live && b.last === 1 && p.plan) {
        if (seen !== m.shots) { seen = m.shots; side = (seen >> 1) % 3 - 1; } const left = p.plan.t - m.t, dx = p.plan.x - p.x, dz = p.plan.z - p.z, d = Math.hypot(dx, dz);
        if (assist ? left < .6 : p.armed > 0) p.in.x = side; else if (!assist && d > .15) { p.in.x = dx / d; p.in.z = dz / d; }
        if (!p.plan.leave && left < .12 && p.armed <= 0) m.press(p);
      }
      m.step(1 / 120); for (const e of m.events) { if (e.e === 'hit' && e.p === p && e.kind === 'drive' && m.landing) got[side].push(m.landing.x); if (e.e === 'point' && e.team === 1) miss++; } m.events.length = 0;
    }
    const near = (a, x) => a.filter(v => Math.abs(v - x) < 1).length / a.length; for (const k of [-1, 0, 1]) { assert(got[k].length > 20, 'hits'); assert(near(got[k], k * 2) > .9, `${assist} ${k} ${near(got[k], k * 2)}`); } const hits = got[-1].length + got[0].length + got[1].length; assert(miss < hits * .2, `${assist} lost ${miss} of ${hits}`);
  }
});
test('doubles: a computer partner plays the balls on their own side', () => {
  let theirs = 0, hit = 0;
  for (let g = 0; g < 12; g++) {
    const m = new G.Match({ world: G.WORLDS[g % 5], players: [{ ...ai(0, .5), ctl: 'me' }, ai(0, .5), ai(1, .4), ai(1, .4)], to: 7, scoring: 'rally', wx: G.WORLDS[g % 5].wx[0] }), [me, pa] = m.players; me.assist = true; let due = false;
    while (!m.over && m.t < 1500) {
      if (m.state === 'serve' && m.server === me) { if (!m.meter) m.press(me, 'drive'); else if (m.meter.v > .62 && m.meter.d > 0) m.release(me); }
      if (m.state === 'rally' && me.plan && !me.plan.leave && me.plan.t - m.t < .15 && me.armed <= 0) m.press(me, 'drive'); m.step(1 / 120);
      for (const e of m.events) if (e.e === 'hit') { if (e.p === pa && due) hit++; const L = m.landing; due = e.p.team === 1 && !!L && m.inCourt(L.x, L.z) && L.x * me.home.x < 0 && Math.abs(L.x) > .4; if (due) theirs++; } m.events.length = 0;
    }
  }
  assert(theirs > 60 && hit / theirs > .7, hit + ' of ' + theirs);
});
test('weekly competition: order, ties, the end of a week, and prizes', () => {
  const real = Date.now; let now = Date.UTC(2026, 11, 28, 5, 59, 0); Date.now = () => now;
  try {
    const S = G.S = { week: { wait: [], medals: [0, 0, 0], pads: 0, free: 0, goal: { id: '', done: [] }, news: null }, set: {}, owned: {}, coins: 0, per: {} }, got = [];
    Object.assign(G, { net: {}, periodId: w => { const d = Math.floor((Date.now() - 216e5) / 864e5); return w === 'd' ? 'd' + d : 'w' + Math.floor((d - 4) / 7); }, addCoins: n => got.push(n), checkTrophies() { }, save() { }, owns: () => false });
    (0, eval)(fs.readFileSync(path.join(__dirname, '../js/week.js'), 'utf8')); const W = G.week, id = W.id();
    assert.equal(W.end() - now, 60000); assert.equal(W.leftText(), '1 minute'); now += 60000; assert.notEqual(W.id(), id); assert(!W.final(id)); now += 36e5; assert(W.final(id)); assert.equal(W.left().d, 6);
    const r = W.sort([{ n: 'a', wins: 3, played: 5 }, { n: 'b', wins: 0, played: 9 }, { n: 'c', wins: 3, played: 3 }, { n: 'd', wins: 8, played: 20 }, { n: 'e', wins: 3, played: 5 }, { n: 'f', wins: 1, played: 1 }]);
    assert.deepEqual(r.map(x => x.n + x.place), ['d1', 'c2', 'a3', 'e3', 'f5']);
    assert.equal(W.award(4), null); W.award(1); W.award(2); W.award(2); W.award(2); W.award(2); W.award(3); assert.deepEqual(got, [500, 300, 300, 300, 450, 150]); assert.deepEqual([S.week.medals, S.week.pads, S.week.free], [[1, 4, 1], 3, 1]);
    assert(W.redeem('dance', { id: 'x', cost: 500 })); assert(!W.redeem('dance', { id: 'y', cost: 500 })); assert.equal(W.pads().length, 3); assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21, 112].map(W.nth).join(' '), '1st 2nd 3rd 4th 11th 12th 13th 21st 112th');
    for (let i = 2970; i < 3000; i++) assert.equal(new Set(W.goals('w' + i).map(g => g.n)).size, 4);
  } finally { Date.now = real; }
});
test('with No powers every paddle plays the same and bought serves are off, with Powers they count', () => {
  const stats = (id, even) => { const p = new G.Match({ world: G.world('arena'), even, players: [{ ...ai(0, .5), ctl: 'me', look: { paddle: id } }, ai(1, .5)] }).players[0]; return [p.reach, p.power, p.control, p.spin].join(); };
  assert.equal(new Set(G.PADDLES.map(p => stats(p.id, true))).size, 1); assert(new Set(G.PADDLES.map(p => stats(p.id, false))).size > 5);
  const serves = even => new G.Match({ world: G.world('arena'), even, players: [{ ...ai(0, .5), serves: ['drop', 'slice'], serve: 'drop' }, ai(1, .5)] }).players[0]; assert.deepEqual(serves(true).serves, ['slice']); assert.equal(serves(true).style, 'slice'); assert.equal(serves(false).style, 'drop');
});

test('wheelchair players: two bounces in Official games only, and the same speed and reach as anyone', () => {
  const chair = { ...ai(0, .6), look: { paddle: 'classic', chair: 'sport' } }, mk = rules => new G.Match({ world: G.world('arena'), players: [chair, ai(1, .6)], to: 11, scoring: 'side', firstServe: 0, rules, wx: G.world('arena').wx[0] });
  for (const [rules, n] of [['official', 2], ['quick', 1]]) {
    const m = mk(rules), [a, b] = m.players; for (const k of ['spd', 'reach', 'power', 'control']) assert.equal(a[k], b[k]); assert.equal(m.maxB(a), n); assert.equal(m.maxB(b), 1);
    // A dead drop nobody reaches: count the bounces before the rally ends.
    for (const T of [0, 1]) { const s = T ? -1 : 1; m.setupPoint(); m.state = 'rally'; m.events.length = 0; Object.assign(m.ball, { live: true, served: true, last: 1 - T, by: m.players[1 - T], bounces: 0, hits: 4, x: 0, y: 1, z: s * 6, vx: 0, vy: 0, vz: s, ax: 0 }); m.players[T].stun = 9; m.predict(); let end; while (!end) { m.step(1 / 120); end = m.events.find(e => e.e === 'point'); } assert.equal(m.events.filter(e => e.e === 'bounce').length, (T ? 1 : n) + 1); assert.equal(end.team, 1 - T); m.players[T].stun = 0; }
  }
  const m = mk('official'), p = m.players[0]; Object.assign(m.ball, { live: true, last: 1, bounces: 2, hits: 4, x: 0, y: .5, z: 6 }); assert.equal(m.legal(p), 'ok'); m.ball.bounces = 3; assert.equal(m.legal(p), 'no');
  // Someone at the controls takes a ball that has already bounced twice, and it goes back over the net.
  const h = mk('official'), q = h.players[0]; q.ctl = 'me'; h.state = 'rally'; Object.assign(h.ball, { live: true, served: true, last: 1, by: h.players[1], bounces: 0, hits: 4, x: .3, y: 1.4, z: 4, vx: 0, vy: 0, vz: 1.6, ax: 0 }); Object.assign(q, { x: 0, z: 6 }); h.predict(); let hit, twice; for (let i = 0; i < 600 && !hit; i++) { h.step(1 / 120); if (h.ball.bounces === 2) twice = 1; if (twice && !q.armed) h.press(q, 'drive'); hit = h.events.find(e => e.e === 'hit'); } assert(twice && hit && h.ball.last === 0 && h.ball.vz < 0);
  // The computer uses the second bounce too. About one game in a hundred never needs it, so look at a few.
  let used = 0; for (let i = 0; i < 5 && !used; i++) { const g = mk('official'); while (!g.over && g.t < 9000) { g.step(1 / 120); for (const e of g.events) if (e.e === 'again') used++; g.events.length = 0; } assert(g.over); } assert(used);
  assert(G.FOE_CHAIR.every(n => G.WORLDS.some(w => w.foes.includes(n)) && G.foeLook(n, 'beach').chair === 'sport')); assert(G.PARTNERS.some(q => G.FOE_CHAIR.includes(q.n)));
});
test('the BG look: its clothes, hats and paddle are free, and one switch takes them all out', () => {
  const src = fs.readFileSync(path.join(__dirname, '../js/brand.js'), 'utf8'), keep = { ITEMS: { ...G.ITEMS }, PADDLES: G.PADDLES }, marked = () => [...Object.values(G.ITEMS).flat(), ...G.PADDLES].filter(i => i.brand);
  (0, eval)(src); assert.equal(G.BRAND.on, true); assert.equal(marked().length, 8); assert(marked().every(i => i.cost === 0 && !i.get));
  const sum = id => G.paddle(id).s.reduce((a, b) => a + b); assert.equal(sum('bg'), sum('classic')); // free, so no stronger than the starter paddle
  const off = src.replace('on: true', 'on: false'); assert.notEqual(off, src); (0, eval)(off); assert.equal(marked().length, 0); assert.equal(G.paddle('bg').id, 'classic'); Object.assign(G, keep); (0, eval)(src);
});
test('the game has one name everywhere it shows', () => {
  const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), n = G.BRAND.full; assert(read('index.html').includes('<title>' + n + '</title>')); assert(read('index.html').includes('property="og:title" content="' + n + '"')); assert.equal(JSON.parse(read('manifest.webmanifest')).name, n); assert(read('guide.html').includes(n));
});
test('every song has its file, and hip hop is ready for matches', () => {
  G.DANCES = []; (0, eval)(fs.readFileSync(path.join(__dirname, '../js/songs.js'), 'utf8')); const M = G.SONGS, all = [M.menu, ...Object.values(M.worlds), ...Object.values(M.dances), ...M.hiphop, ...M.spare];
  for (const s of all) assert(fs.statSync(path.join(__dirname, '../music', s.f + '.mp3')).size < 2.5e6, s.n); assert.equal(new Set(all.map(s => s.f)).size, all.length); assert(M.hiphop.length >= 6); assert.deepEqual(Object.keys(M.worlds).sort(), G.WORLDS.map(w => w.id).sort());
});
test('weekly points and the Road to Gold: what a win is worth, and where the ball goes', () => {
  const real = Date.now, keep = { ...G }; let now = Date.UTC(2026, 11, 29, 18); Date.now = () => now;
  try {
    const per = { d: { id: '' }, w: { id: '', wins: 2, played: 3, pts: 2 } }, S = G.S = { week: { beat: { d: '', u: [] }, road: {} }, set: { share: true }, per }; Object.assign(G, { net: { user: { uid: 'me' } }, period: w => per[w], save() { }, free: () => false });
    for (const f of ['week', 'road']) (0, eval)(fs.readFileSync(path.join(__dirname, '../js/' + f + '.js'), 'utf8')); const W = G.week, R = G.road;
    assert(W.points()); assert(!W.points('w2972')); assert.equal(W.score({ wins: 3, pts: 7 }, 'w2972'), 3); assert.equal(W.score({ wins: 3 }), 3);
    const me = W.me(), worth = (score, place, wins) => W.worth(score ? { score, played: 5, place } : null, wins, me); assert.deepEqual([worth(0, 0, 0), worth(1, 6, 9), worth(5, 4, 9), worth(5, 2, 9), worth(5, 1, 50), worth(0, 0, 80)], [1, 1, 2, 3, 4, 2]);
    const s = { pts: 4, id: W.id(), uids: ['a'] }; per.w.wins++; assert.equal(W.collect(s), 4); assert.equal(per.w.pts, 6); assert.equal(W.collect(s), 0); now += 864e5; assert.equal(W.collect(s), 4); assert.equal(W.collect({ ...s, uids: ['b'], id: 'w1' }), 0);
    const rows = (mine, played) => W.sort([['Ava', 9, 10], ['Ben', 6, 9], ['Cy', 6, 9], ['Di', 2, 4]].map(([name, wins, played]) => ({ uid: name, name, wins, played, pts: wins })).concat(mine ? [{ uid: 'me', me: true, name: 'P', wins: mine, pts: mine, played }] : [])), go = (mine, played, before, seen) => { const r = rows(mine, played); return R.plan(r, { score: mine, played, wins: mine }, { score: before, played: played - 1, wins: before }, r.find(x => x.me)?.place || 0, seen); }, say = (...a) => R.words(go(...a)).join(' | ');
    const up = go(7, 9, 4, 4); assert.deepEqual([up.from, up.to, up.place, up.others.map(o => o.at).join('')], [3, 1, 2, '1224']);
    assert.equal(say(7, 9, 4, 4), 'You passed Ben and Cy! | 4th to 2nd. 3 more points to pass Ava for 1st place.'); assert.equal(say(10, 12, 9, 2), 'You passed Ava! | 2nd to 1st. Ava is 1 point behind you.');
    assert.equal(say(1, 5, 1, 4), 'Di moved ahead of you | 4th to 5th. 2 more points to get back in front of Di.'); assert.equal(say(0, 1, 0, null), 'The road starts here | Win a match to join Di and the others on the road.'); assert.equal(say(7, 9, 7, 2), 'Still in 2nd place | 3 more points to pass Ava for 1st place.');
    assert.deepEqual([go(1, 1, 0, null).from, go(3, 3, 0, 0).from, go(3, 3, 0, 0).to], [4, 4, 3]); assert.equal(R.words(R.plan(rows(3, 3).filter(r => r.me), me, { score: 0 }, 1, null))[0], 'You are on the road in 1st!'); assert(R.words(R.plan([], { score: 0, wins: 0, played: 1 }, { score: 0 }, 0, null))[0].includes('empty'));
  } finally { Date.now = real; for (const k of Object.keys(G)) if (!(k in keep)) delete G[k]; Object.assign(G, keep); }
});
test('a birthday counts once its month is over', () => { const at = (b, y, m, d) => G.ageFrom(b, new Date(y, m - 1, d)); assert.deepEqual([at('2014-05', 2027, 5, 31), at('2014-05', 2027, 6, 1), at('2013-12', 2026, 12, 31), at('2013-12', 2027, 1, 1), at('2014-01', 2027, 1, 31), at('2014-01', 2027, 2, 1)], [12, 13, 12, 13, 12, 13]); });
test('age groups: only under 13 counts as a child', () => { assert.deepEqual([1, 12, 13, 15, 16, 17, 18, 90].map(G.ageGroup), ['under 13', 'under 13', '13-15', '13-15', '16-17', '16-17', '18+', '18+']); });
test('holding Swing hits harder, a tap does not, and only where it is switched on', () => {
  const setup = hold => { const m = make('arena', 1, 1, false, 'rally', { hold, wx: ['clear', '', 0] }), p = m.players[0]; m.step(1 / 120); p.ctl = 'me'; p.assist = true; m.state = 'rally'; Object.assign(p, { x: 0, z: 6.4, control: .95 }); Object.assign(m.ball, { live: true, served: true, last: 1, by: m.players[1], bounces: 0, hits: 4, x: .3, y: 1.4, z: -5, vx: 0, vy: 4.6, vz: 8.6, ax: 0 }); m.predict(); m.think(); return m; };
  const play = (hold, from, to) => { const m = setup(hold), p = m.players[0], t0 = m.t; let up = 0, down = 0, hit; while (!hit && m.t < t0 + 3) { if (!down && m.t - t0 >= from) { m.press(p, 'drive'); down = 1; } if (!up && m.t - t0 >= to) { m.release(p); up = 1; } m.step(1 / 120); hit = m.events.find(e => e.e === 'hit'); } assert(hit, [hold, from, to].join()); assert.equal(p.hold, hold ? null : p.hold); return { pw: hit.pw || 0, q: hit.q, v: Math.hypot(m.ball.vx, m.ball.vz), at: m.t - t0 }; };
  const { at } = play(true, .1, 9); // held until the ball arrives
  const tap = play(true, at - .1, at - .02), some = play(true, at - .55, at - .06), full = play(true, .05, 9), off = play(false, at - .1, at - .02);
  assert.equal(tap.pw, 0); assert(some.pw > .2 && some.pw < .8, some.pw); assert.equal(full.pw, 1); assert(full.v > tap.v + .3, full.v + ' ' + tap.v); assert.equal(off.pw, 0); assert(some.q >= full.q); // letting go in time is cleaner than being caught by the ball
  // Holding never makes a fault by itself: with Run assist off it waits for a ball that must bounce first.
  const m = setup(true), p = m.players[0]; p.assist = false; m.ball.hits = 2; Object.assign(m.ball, { x: p.x + .3, z: p.z, y: 1, vz: .1, vy: 0 }); m.press(p); m.step(1 / 120); assert.equal(m.state, 'rally'); assert(m.ball.live);
});
test('a serve goes toward the side the server points to, for both teams', () => {
  for (const T of [0, 1]) { const land = x => { let s = 0; for (let i = 0; i < 20; i++) { const m = make('arena', 1, 1, false, 'rally', { firstServe: T, wx: ['clear', '', 0] }), p = m.players[T]; m.step(1 / 120); p.ctl = 'me'; p.in.x = x; m.press(p); m.meter.v = .7; m.meter.go = true; m.step(1 / 120); s += m.landing.x; } return s / 20; }; assert(land(1) > land(-1) + 1, 'team ' + T); }
});
test('with the mouse, the player stays with the pointer whatever the ball does', () => {
  for (const assist of [true, false]) for (const last of [0, 1]) { const m = make('arena', 1, 1, false, 'rally', { hold: true, wx: ['clear', '', 0] }), p = m.players[0]; m.step(1 / 120); p.ctl = 'me'; p.assist = assist; m.rally = () => { }; m.state = 'rally'; Object.assign(p, { x: 2, z: 2.6 }); p.in.to = { x: -2, z: 7.5 }; Object.assign(m.ball, { live: true, served: true, last, by: m.players[last], bounces: 0, hits: 4, x: 2, y: 1.4, z: -5, vx: 0, vy: 4.6, vz: 8.6, ax: 0 }); m.predict(); m.think(); for (let i = 0; i < 240; i++) m.step(1 / 120); assert(Math.hypot(p.x + 2, p.z - 7.5) < .2, [assist, last, p.x, p.z].join()); m.state = 'dead'; m.wait = 9; for (let i = 0; i < 120; i++) m.step(1 / 120); assert(Math.hypot(p.x + 2, p.z - 7.5) < .2); }
});
test('the commentator: every line is recorded in both voices, and whole games are called without a gap in the words', () => {
  const keep = { ...G }, now = performance.now, read = f => (0, eval)(fs.readFileSync(path.join(__dirname, '../js/' + f + '.js'), 'utf8')); let clock = 0;
  try {
    for (const f of ['lines', 'cuts', 'caster']) read(f); const C = G.caster, used = new Set(), L = G.LINES;
    for (const [who] of G.VOICES) { if (who === 'duo') continue; const at = G.CUTS[who].at, mine = Object.keys(L).filter(c => !/^[mf]_/.test(c) || c.startsWith({ big: 'm_', wow: 'f_' }[who] || '-')); assert(fs.statSync(path.join(__dirname, '../voice', who + '.mp3')).size < 2.4e6); assert.deepEqual(Object.keys(at), mine); let end = 0; for (const c of mine) { assert.equal(at[c].length, L[c].length, c); for (const [s, n] of at[c]) { assert(s >= end + .2 && n > .2 && n < 5, who + ' ' + c); end = s + n; } } }
    for (const w of G.WORLDS) assert(L['w_' + w.id], w.id); for (const k in G.POWERS) assert(L['p_' + k], k);
    Object.assign(G, { S: { set: { caster: 'her', voice: 80 } }, decodeVoice: () => ({}), voicePlay: bits => { const n = bits.reduce((s, x) => s + x[1], 0); talk = clock + n * 1000; return n; }, voiceStop: () => { talk = 0; } }); let talk = 0; performance.now = () => clock; const real = global.fetch; global.fetch = async () => ({ ok: true, arrayBuffer: async () => 0 });
    C.live = true; return C.load().then(() => {
      global.fetch = real; C.log = [];
      let scored = 0; const go = (m, song, trial) => { const v = { m, vs: 1, me: m.players[0], o: { world: m.w, song, trial } }; scored = 0; C.log.length = 0; m.players[0].ctl = 'ai'; for (let i = 0, end = 600; m.over ? end-- : i < 4e5; i++) { m.step(1 / 120); clock += 1000 / 120; if (i % 2 || m.over) { if (!m.over) scored += m.events.filter(e => e.e === 'point' && e.scored).length; C.watch(v, 1 / 60, m.events); m.events.length = 0; } } C.leave(v); for (const s of C.log) for (const c of s.split(' ')) { assert(L[c], c); used.add(c); } return C.log.slice(); };
      for (const w of G.WORLDS) for (const d of [false, true]) { const log = go(make(w.id, .6, .5, d, d ? 'side' : 'rally', { hazards: true, powers: true })); assert.equal(log[0], 'w_' + w.id); assert(/^(win|winbig|winclose|lose)$/.test(log.at(-1)), log.at(-1)); assert(log.filter(s => /^[at]_/.test(s)).length >= scored && scored > 1, scored + ' ' + log.join()); }
      for (const c of ['ace', 'winner', 'out', 'net', 'sideout', 'second', 'gamepoint', 'long']) assert(used.has(c), c); assert(go(make('arena', .5, .5, false, 'rally', {}), 'final')[0] === 'final');
      // Off for players until live is on, except in a test game, which has its own voice.
      const quiet = () => assert.equal(go(make('arena', .5, .5, false, 'rally', {})).length, 0); C.live = false; quiet(); assert.equal(go(make('arena', .5, .5, false, 'rally', {}), null, { voice: 'her' })[0], 'w_arena'); quiet(); C.live = true; G.S.set.caster = 'off'; quiet();
      // Two announcers: the opening show has a recorded line for whatever the player's numbers are, and the second one joins in during a match.
      const show = (form, stats, cups) => { const l = G.showLines({ form, stats, cups }); for (const c of l) { assert(L[c], c); used.add(c); } assert(l.length >= 7 && l.length <= 8); return l.join(' '); };
      assert.match(show('', {}), /f_first/); assert.match(show('wwwl', { played: 9, wins: 3 }), /f_run3/); assert.match(show('wwwwwwwwww', { played: 200, wins: 150 }), /f_run6 f_win100 m_wow/); assert.match(show('l', { played: 1 }), /f_lost m_kind/); assert.match(show('ll', { played: 2 }), /f_lost2/); assert.match(show('w', { played: 1, wins: 1 }), /f_new m_kind/); assert.match(show('wl', { played: 90, wins: 30, longRally: 25, aces: 40 }, { games: { gold: 1 } }), /f_gold f_win25/);
      global.fetch = async () => ({ ok: true, arrayBuffer: async () => 0 }); return C.load('duo').then(() => { global.fetch = real; G.S.set.caster = 'duo'; const all = []; for (let i = 0; i < 6; i++) all.push(...go(make('beach', .6, .5, false, 'rally', { hazards: true, powers: true }))); for (const c of ['f_yay', 'f_aww', 'f_end']) assert(all.includes(c), c); });
    }).then(() => { if (process.env.SHOW) console.log([...used].join(' '));
    }).finally(done);
  } catch (e) { done(); throw e; }
  function done() { performance.now = now; for (const k of Object.keys(G)) if (!(k in keep)) delete G[k]; Object.assign(G, keep); }
});
test('updates being tried out are off for players and on only for an admin who switched them on', () => {
  G.S = { set: { tests: { power: true } } }; G.net = { admin: false }; (0, eval)(fs.readFileSync(path.join(__dirname, '../js/updates.js'), 'utf8'));
  for (const u of G.UPDATES) if (!u.live) assert.equal(G.update(u.id), false, u.id);
  G.net.admin = true; assert.equal(G.update('power'), true); G.S.set.tests = {}; for (const u of G.UPDATES) if (!u.live) assert.equal(G.update(u.id), false, u.id);
});
test('locked files are locked: nothing in them can be read without the key', () => {
  const dir = path.join(__dirname, '../locked'), all = fs.readdirSync(dir); assert(all.length);
  for (const f of all) { assert.match(f, /^[a-z0-9]+\.bin$/); const b = fs.readFileSync(path.join(dir, f)), n = Array(256).fill(0); for (const x of b) n[x]++; const bits = -n.reduce((s, c) => s + (c ? c / b.length * Math.log2(c / b.length) : 0), 0); assert(bits > 7.99 - 300 / b.length, f + ' ' + bits); assert(!/function|const |=>.{0,40}G\./.test(b.toString('latin1'))); }
});
