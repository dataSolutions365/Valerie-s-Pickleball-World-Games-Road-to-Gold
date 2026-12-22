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
test('a much stronger player wins', () => { let w = 0; for (let i = 0; i < 10; i++) w += finish(make('arena', .9, .2, false, 'rally')).winner === 0; assert(w >= 9); });
test('serve faults: into the kitchen and long', () => {
  for (const [pw, why] of [[.05, 'Serve in the kitchen'], [1.1, 'Serve out']]) { const m = make('arena', 1, 1, false, 'rally', { firstServe: 0 }); m.step(1 / 120); m.serve(m.players[0], pw, 0, 0); let got; while (!got) { m.step(1 / 120); got = m.events.find(e => e.e === 'point'); } assert.equal(got.why, why); assert.equal(got.team, 1); }
});
test('volleying from the kitchen, or before two bounces, is a fault', () => {
  const m = make('arena', 1, 1, false, 'rally', { firstServe: 1 }); m.players[0].ctl = 'me'; const p = m.players[0], b = m.ball; Object.assign(b, { live: true, last: 1, bounces: 0, hits: 4, z: 1.5, x: 0 }); p.z = 1.6; assert.equal(m.legal(p), 'kitchen'); p.z = 3; assert.equal(m.legal(p), 'ok'); b.hits = 2; assert.equal(m.legal(p), 'two'); b.bounces = 1; assert.equal(m.legal(p), 'ok');
});
test('stages, dailies and courses are well formed', () => { for (let i = 0; i < 400; i++) { const d = G.dailyFor('2027-' + i); assert.equal(new Set(d.list).size, 3); assert(G.world(d.world).foes.includes(d.foe)); } for (const w of G.WORLDS) assert.equal(w.foes.length, 5); });
