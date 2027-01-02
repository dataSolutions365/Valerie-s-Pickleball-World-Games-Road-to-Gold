// Starts every kind of game and hands out rewards when it ends.
(() => {
  const S = G.S, ui = () => G.ui, play = G.play = {};
  const enter = view => { G.road.clear(); G.ui.clear(); G.stage.set(view); G.input.clear(); G.input.active = true; };
  const leave = () => { document.getElementById('hud').hidden = true; G.input.active = false; G.input.local2 = false; G.input.clear(); };
  Object.assign(play, { enter, leave, retry: null, quit: null });

  // Preston: crabs should not be in every match, and the same goes for every world. With this update, matches that can have hazards get them one time in three.
  // They always come where the player picked them: the Hazard match in Career, the Hazard havoc day and an own court with hazards on.
  const RARE = 1 / 3; play.hazards = o => !!o.haz && (o.sure || !!o.custom || o.mod?.hazRate > 1 || !G.update('rarehaz') || Math.random() < RARE);
  // o: { world, foes, doubles, coop, versus, to, wx, haz, sure, powers, mod, rules, custom, title, onEnd(win, match), quit() }
  play.match = o => {
    const me = G.myPlayer(); let pl;
    if (o.versus) { me.name = S.name; pl = [me, { ...G.foe(o.foes[0], o.fw || o.world.id, .5), ctl: 'p2', name: 'Player 2', serves: me.serves }]; }
    else if (o.doubles) { const pa = G.partner(); if (o.coop) { pa.ctl = 'p2'; pa.name = 'Player 2'; pa.serves = me.serves; } me.look.topCol = S.team.col; pl = [me, pa, ...o.foes.map(n => G.foe(n, o.fw || o.world.id, o.skill))]; if (pl.length < 4) pl.push(G.foe('Partner ' + o.foes[0], o.fw || o.world.id, o.skill)); }
    else pl = [me, G.foe(o.foes[0], o.fw || o.world.id, o.skill)];
    G.input.local2 = !!(o.versus || o.coop);
    const m = new G.Match({ world: o.world, players: pl, to: o.to || 7, scoring: S.set.scoring, wx: o.wx, hazards: play.hazards(o), powers: o.powers ?? o.haz, mod: o.mod, rules: o.rules, hold: G.update('power'), solo: true }); m.players.forEach(p => { if (p.ctl !== 'ai') p.assist = S.set.assist; });
    play.retry = () => play.match(o); play.quit = o.quit || (() => ui().show('menu'));
    enter(new G.MatchView({ match: m, world: o.world, wx: o.wx, custom: o.custom, title: o.title, song: o.song, onEnd: () => { leave(); const win = m.winner === 0; if (!o.versus) commit(m, win, o); o.onEnd(win, m); } })); G.music(o.song || o.world); G.tipOnce?.(); if (o.rules === 'official') G.train.hit('official');
  };
  // The last ten results, newest first. The announcers talk about them.
  const result = win => { S.form = ((win ? 'w' : 'l') + (S.form || '')).slice(0, 10); };
  const wonToday = () => { const n = G.period('d').wins; return { when: 'd', k: 'wins', v: n, t: n + (n === 1 ? ' match' : ' matches') + ' won today' }; };
  function commit(m, win, o) {
    G.road.arm(); G.did(win ? 'win' : 'play', o.world.id); result(win); const was = S.stats.longRally || 0; G.hs = [];
    const s = m.stats; for (const k of ['aces', 'perfects', 'dinks', 'smashes', 'lobs', 'powers', 'points', 'slams', 'dives', 'tricks', 'left', 'right']) if (s[k]) G.bump(k, s[k]); G.bump('longRally', s.longRally, 'max'); G.bump('played'); if (win) { G.bump('wins'); if (o.doubles) G.bump('doublesWins'); if (m.score[1] === 0 && m.to >= 5) G.bump('flawless'); }
    G.train.hit('match'); if (!S.set.assist) G.train.hit('steer'); G.train.stats();
    if (s.longRally > was && s.longRally >= 5) G.hs.push({ when: 'all', k: 'rally', v: s.longRally, best: true, t: 'Longest rally: ' + s.longRally + ' shots' }); else if (win) G.hs.push(wonToday());
  }
  const reward = (win, m, skill, k = 1) => { const c = Math.round((win ? 40 + skill * 90 + m.to * 4 : 12 + m.score[0] * 2) * k), x = Math.round((win ? 50 + skill * 60 : 20) * k); G.addCoins(c); G.addXP(x); return { coins: c, xp: x }; };
  const lines = m => [['Longest rally', m.stats.longRally + ' shots'], ['Perfect shots', m.stats.perfects], ['Aces', m.stats.aces]];

  // ---------- career ----------
  play.stage = (wid, si) => {
    const w = G.world(wid), wi = w.lv, st = G.STAGES[si], sk = G.stageSkill(wi, si), quit = () => ui().show('world', { id: wid });
    if (st.mode === 'course') return play.course({ world: w, title: w.name + ' course', quit, onEnd: r => { if (r.medal) G.setStars(wid, si, r.medal); after({ stars: r.medal, wid, si, ...r }); } });
    const f = { singles: [w.foes[[0, 0, 1, 3, 4][si]]], doubles: [w.foes[1], w.foes[2]] }[st.mode];
    play.match({ world: w, foes: f, doubles: st.mode === 'doubles', to: st.to, skill: sk, wx: w.wx[st.wx], haz: st.haz, sure: st.sure, rules: S.set.rules, title: st.t, quit, onEnd: (win, m) => {
      const d = m.score[0] - m.score[1], stars = !win ? 0 : d >= Math.ceil(m.to * .6) ? 3 : d >= 3 ? 2 : 1, first = win && !G.stars(wid, si), r = reward(win, m, sk, st.boss ? 2 : 1); if (win) G.setStars(wid, si, stars);
      const next = () => ui().result({ title: win ? 'You win!' : 'So close', score: m.score.join(' – '), stars, coins: r.coins, xp: r.xp, lines: lines(m), sub: win ? (first && si < 4 ? 'Next stage unlocked' : '') : f.join(' and ') + ' took this one. Try again.', again: () => play.stage(wid, si), next: win && si < 4 ? () => play.stage(wid, si + 1) : null, home: quit });
      if (win && st.boss) G.did('champ', wid); if (win && st.boss) play.ceremony({ world: w, title: w.name + ' champion', podium: [{ name: S.name, look: S.look }, { name: f[0], look: G.foeLook(f[0], wid) }, { name: w.foes[3], look: G.foeLook(w.foes[3], wid) }], done: next }); else next();
    } });
    function after(r) { ui().result({ title: ['Out of the medals', 'Bronze', 'Silver', 'Gold'][r.stars], score: r.time.toFixed(1) + ' s', stars: r.stars, coins: r.coins, xp: r.xp, lines: r.lines, sub: r.stars ? '' : 'Finish faster to earn a medal and open the next stage.', again: () => play.stage(wid, si), next: r.stars && si < 4 ? () => play.stage(wid, si + 1) : null, home: quit }); }
  };

  // ---------- obstacle courses ----------
  const rivals = (w, sk) => [0, 1, 2].map(i => ({ name: w.foes[i], look: G.foeLook(w.foes[i], w.id), skill: G.clamp(sk + (i - 1) * .12, 0, 1) }));
  play.course = o => {
    const w = o.world, L = o.layout || G.courseLayout(w.id), wi = w.lv, sk = G.clamp(.15 + wi * .08 + G.difficulty(), 0, 1), riv = o.solo ? [] : rivals(w, sk);
    play.retry = () => play.course(o); play.quit = o.quit || (() => ui().show('courses'));
    enter(new G.CourseView({ world: w, layout: L, rivals: riv, title: o.title, look: o.look, name: o.name, onEnd: r => {
      leave(); if (o.party) return o.onEnd(r); const secs = Math.round(r.time * 100) / 100; G.hs = []; if (!o.layout) { const rec = G.courseTime(w.id, secs); G.did('course', w.id, secs); G.hs.push({ when: 'all', k: 't:' + w.id, v: S.times[w.id], best: rec, t: (rec ? '' : 'Your best: ') + S.times[w.id].toFixed(2) + ' s on this course' }); } const was = S.bestCourse[w.id], best = !was || r.time < was; if (best) S.bestCourse[w.id] = Math.round(r.time * 100) / 100; G.bump('courses'); G.train.hit('course'); if (r.medal === 3) G.bump('courseGolds');
      const c = r.coins * 2 + [10, 25, 45, 70][r.medal] + (r.place === 1 ? 25 : 0), xp = 25 + r.medal * 15; G.addCoins(c); G.addXP(xp); G.save(); o.onEnd({ ...r, coins: c, xp, lines: [['Place', r.place + ' of ' + r.of], ['Gold time', L.gold.toFixed(1) + ' s'], [best ? 'New best' : 'Your best', S.bestCourse[w.id].toFixed(1) + ' s']] });
    } })); G.music(w);
  };
  play.freeCourse = wid => { const w = G.world(wid), home = () => ui().show('courses'); play.course({ world: w, title: w.name + ' course', quit: home, onEnd: r => { if (r.medal && G.stageOpen(wid, 1)) G.setStars(wid, 1, r.medal); ui().result({ title: ['Finished', 'Bronze', 'Silver', 'Gold'][r.medal], score: r.time.toFixed(1) + ' s', stars: r.medal, coins: r.coins, xp: r.xp, lines: r.lines, again: () => play.freeCourse(wid), home }); } }); };
  // Pass and play: 2 to 4 people take turns on one device.
  play.party = (wid, n) => {
    const w = G.world(wid), seed = Math.floor(Math.random() * 1e6), L = G.courseLayout(wid, 0, seed), res = [], home = () => ui().show('multi'); const turn = i => ui().modal({ title: 'Player ' + (i + 1), text: i ? 'Pass the device to player ' + (i + 1) + '. Beat ' + Math.min(...res.map(r => r.time)).toFixed(1) + ' s.' : 'Same course for everyone. Fastest time wins.', yes: 'Start run', go: () => play.course({ world: w, layout: L, solo: true, party: true, name: 'Player ' + (i + 1), title: 'Player ' + (i + 1), look: i ? { ...G.foeLook('party' + i, 'beach') } : S.look, quit: home, onEnd: r => { res.push({ n: 'Player ' + (i + 1), time: r.time }); if (i + 1 < n) turn(i + 1); else { const o = res.slice().sort((a, b) => a.time - b.time); ui().result({ title: o[0].n + ' wins', score: o[0].time.toFixed(1) + ' s', lines: o.map((q, k) => [(k + 1) + '. ' + q.n, q.time.toFixed(1) + ' s']), again: () => play.party(wid, n), home }); } } }), no: home });
    turn(0);
  };

  // ---------- tournaments: 8 entrants, 3 rounds ----------
  play.newCup = (id, doubles) => { const c = G.CUPS.find(x => x.id === id), pool = G.OPEN_WORLDS.flatMap(w => w.foes.slice(0, 4).map(n => [n, w.id])).concat(id === 'games' ? G.OPEN_WORLDS.map(w => [w.foes[4], w.id]) : []), names = []; while (names.length < 7) { const p = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; names.push(p); } S.cup = { id, doubles, rules: S.set.rules, round: 0, R: [[null, ...names]], scores: [], skills: names.map((n, i) => G.clamp(c.skill + (i - 3) * .035, .02, .98)) }; G.save(); };
  const seedOf = (c, e) => e === null ? .5 : c.skills[c.R[0].findIndex(x => x && x[0] === e[0]) - 1];
  play.cupMatch = () => {
    const c = S.cup, cup = G.CUPS.find(x => x.id === c.id), foe = c.R[c.round][1], final = c.round === 2, w = G.world(final || cup.id === 'games' ? cup.w : foe[1]), home = () => ui().show('cup'), sk = G.clamp(seedOf(c, foe) + c.round * .05, 0, 1);
    play.match({ world: w, fw: foe[1], foes: c.doubles ? [foe[0], G.world(foe[1]).foes.find(n => n !== foe[0])] : [foe[0]], doubles: c.doubles, to: cup.to, skill: sk, wx: w.wx[final ? 0 : 1], haz: cup.id !== 'games' && c.round > 0, rules: c.rules, song: final && cup.id === 'games' ? 'final' : null, title: cup.n + ' · ' + ['Quarter-final', 'Semi-final', 'Final'][c.round], quit: home, onEnd: (win, m) => {
      G.train.hit('cup'); const r = reward(win, m, sk), cur = c.R[c.round], nx = [win ? null : foe], sc = [m.score.join('–')]; for (let i = 2; i < cur.length; i += 2) { const a = cur[i], b = cur[i + 1], pa = .5 + (seedOf(c, a) - seedOf(c, b)) * 2.4, aw = Math.random() < pa, lo = Math.floor(Math.random() * (m.to - 1)); nx.push(aw ? a : b); sc.push(aw ? m.to + '–' + lo : lo + '–' + m.to); } c.scores[c.round] = sc; c.R.push(nx); c.round++;
      const place = win ? (final ? 'gold' : '') : final ? 'silver' : c.round === 2 ? 'bronze' : 'out';
      if (!place) { G.save(); return ui().result({ title: 'Through!', score: m.score.join(' – '), coins: r.coins, xp: r.xp, lines: lines(m), sub: final ? '' : 'Next up: ' + ['', 'the semi-final', 'the final'][c.round], next: () => ui().show('cup'), nextLabel: 'See the bracket', home }); }
      c.over = place; const T = S.cups[c.id] = S.cups[c.id] || { gold: 0, silver: 0, bronze: 0 }, prize = { gold: cup.prize, silver: Math.round(cup.prize * .45), bronze: Math.round(cup.prize * .2), out: 0 }[place];
      if (place !== 'out') G.watchUnlocks(() => { T[place]++; }); G.addCoins(prize); if (place === 'gold') { G.did('cup', '', G.CUPS.indexOf(cup)); G.bump('cups'); if (c.id === 'games') G.bump('games'); G.addXP(200); } G.save();
      const end = () => ui().result({ title: { gold: 'Champion!', silver: 'Silver medal', bronze: 'Bronze medal', out: 'Knocked out' }[place], score: m.score.join(' – '), coins: r.coins + prize, xp: r.xp, lines: lines(m), sub: place === 'gold' ? cup.n + ' winner' : place === 'out' ? 'Win one round to reach the medals.' : '', again: () => { play.newCup(c.id, c.doubles); ui().show('cup'); }, againLabel: 'Enter again', home: () => ui().show('cups') });
      if (place === 'out') return end(); const meP = { name: S.name, look: S.look }, fl = e => ({ name: e[0], look: G.foeLook(e[0], e[1]) }), others = c.R[1].filter(e => e && e[0] !== foe[0]); const pod = place === 'gold' ? [meP, fl(foe), fl(others[0])] : place === 'silver' ? [fl(foe), meP, fl(others[0])] : [fl(foe), fl(c.R[2][1] || others[0]), meP];
      play.ceremony({ world: G.world('arena'), title: cup.n, podium: pod, done: end });
    } });
  };
  play.ceremony = o => { G.ui.clear(); G.stage.set(new G.CeremonyView({ ...o, reveal: i => G.ui.ceremonyName(o, i) })); G.music(G.world('arena')); G.ui.ceremony(o); };

  // ---------- quick, custom, daily, practice ----------
  play.quick = (wid, o = {}) => { const w = G.world(wid), foe = o.foe || G.pick(w.foes), wi = w.lv, sk = o.skill ?? G.stageSkill(wi, 2), wx = o.wx || G.pick(w.wx), home = o.home || (() => ui().show('multi')); play.match({ world: w, foes: o.doubles ? [foe, w.foes.find(n => n !== foe)] : [foe], doubles: o.doubles, versus: o.versus, coop: o.coop, to: o.to || 7, skill: sk, wx, haz: o.haz ?? true, powers: o.powers, mod: o.mod, rules: o.rules, custom: o.custom, title: o.title || w.name, quit: home, onEnd: (win, m) => { const r = o.versus ? { coins: 0, xp: 0 } : reward(win, m, sk, o.k || 1); if (o.done?.(win, m)) return; ui().result({ title: o.versus ? (win ? S.name : 'Player 2') + ' wins' : win ? 'You win!' : 'So close', score: m.score.join(' – '), coins: r.coins, xp: r.xp, lines: lines(m), again: () => play.quick(wid, o), home }); } }); };
  play.daily = () => { const d = G.dailyFor(G.today()), D = G.daily(); play.quick(d.world, { foe: d.foe, mod: d.mod, to: 7, haz: true, skill: .3 + Math.min(.45, G.totalStars() / 200), title: 'Daily match: ' + d.mod.n, home: () => ui().show('daily'), done: win => { if (win && !D.match) { D.match = true; G.addCoins(150); G.toast('Daily match won', '150 coins', 'sun'); G.save(); } } }); };
  play.court = c => { const w = G.world(c.world); play.quick(c.world, { custom: c, wx: w.wx[c.wx], haz: c.haz, powers: c.powers, mod: { g: [4.6, null, 14][c.grav] || undefined, bounce: [.55, null, .92][c.bounce] || undefined }, title: c.name, k: .8, skill: G.clamp(.2 + G.totalStars() / G.MAX_STARS, .2, .9), home: () => ui().show('courts') }); };
  play.drill = id => { const d = G.DRILLS.find(x => x.id === id), w = G.world('beach'), m = G.makeDrill(d, w), home = () => ui().show('practice'); play.retry = () => play.drill(id); play.quit = home; enter(new G.MatchView({ match: m, world: w, drill: d, title: d.n, onEnd: v => { leave(); const n = v.dr.score, coins = Math.min(120, n * d.coin); G.hs = []; if (id === 'target' && n) { const rec = n > S.bestTarget; S.bestTarget = Math.max(S.bestTarget, n); G.tally('target', n, true); G.did('target', '', n); G.hs.push({ when: 'all', k: 'target', v: S.bestTarget, best: rec, t: (rec ? '' : 'Your best: ') + S.bestTarget + ' in Target practice' }); } S.bestDrill = S.bestDrill || {}; const best = n > (S.bestDrill[id] || 0); if (best) S.bestDrill[id] = n; if (m.stats.dinks) G.bump('dinks', m.stats.dinks); if (id === 'target') G.train.hit('drill'); G.train.stats(); G.addCoins(coins); G.addXP(10 + Math.min(40, n)); G.save(); ui().result({ title: best && n ? 'New best' : 'Time!', score: String(n), coins, xp: 10 + Math.min(40, n), lines: [['Your best', S.bestDrill[id] || 0]], again: () => play.drill(id), home }); } })); G.music(w); G.tipOnce?.(); };

  // ---------- testing the commentator ----------
  // Real games started from the Commentating tab on the Admin screen. t: { voice, world, kind }. They give nothing and are not counted anywhere: no coins, stats, bests or high scores.
  play.trial = (t, show = t.show) => {
    const w = G.world(t.world), home = () => ui().show('admin', { tab: 'voices' }), o = { world: w, trial: t, title: 'Commentator test' }, end = (title, score) => { leave(); G.hs = null; ui().result({ title, score, sub: 'Only a test, so it doesn’t count for anything.', again: () => play.trial(t, false), againLabel: 'Test again', home }); };
    // The opening show first. Start again and Test again go straight to the game.
    if (show && (t.kind === 'match' || t.kind === 'watch')) return play.opening({ world: w, wx: w.wx[0], foe: w.foes[1], done: () => play.trial(t, false) });
    play.retry = () => play.trial(t, false); play.quit = home; G.input.local2 = false; let v;
    if (t.kind === 'course') v = new G.CourseView({ ...o, layout: G.courseLayout(w.id), rivals: rivals(w, .3), onEnd: r => end(['Finished', 'Bronze', 'Silver', 'Gold'][r.medal], r.time.toFixed(1) + ' s') });
    else if (t.kind === 'drill') { const d = G.DRILLS.find(x => x.id === 'target'); v = new G.MatchView({ ...o, match: G.makeDrill(d, w), drill: d, free: true, onEnd: q => end('Time!', String(q.dr.score)) }); }
    else {
      const watch = t.kind === 'watch', me = G.myPlayer(), wx = w.wx[0], m = new G.Match({ world: w, players: [{ ...me, skill: .55 }, G.foe(w.foes[1], w.id, watch ? .5 : .25)], to: 5, scoring: 'rally', wx, hazards: true, powers: true, hold: G.update('power'), solo: true }); m.players[0].assist = S.set.assist;
      v = new G.MatchView({ ...o, match: m, wx, watch, onEnd: () => end(m.winner ? 'You lost this one' : 'You won', m.score.join(' – ')) }); if (watch) m.players[0].ctl = 'ai';
    }
    enter(v); G.music(w);
  };
  // o: { world, wx, foe, done() }
  play.opening = o => { G.ui.clear(); const lines = G.showLines(S), v = new G.DeskView({ ...o, lines, onLine: (words, who, i) => G.ui.openingLine(words, who, i >= 2 && i < lines.length - 1), onEnd: o.done }); G.stage.set(v); G.music(o.world); G.ui.opening(o, () => v.skip()); };

  // ---------- adventure ----------
  play.explore = (wid, at) => { const w = G.world(wid), home = () => ui().back(() => ui().show('adventure')); play.retry = null; play.quit = home; enter(new G.ExploreView({ world: w, at, onLeave: () => { leave(); home(); }, onQuest: (q, v) => { G.stage.paused = true; G.input.active = false; const done = G.adv(wid).quests.includes(q.id), cont = () => { G.stage.paused = false; G.input.active = true; ui().clear(); }, back = v.pos, ret = () => play.explore(wid, back);
      ui().modal({ title: q.n, text: q.ask + (done ? ' (Already done. Replay for a smaller reward.)' : ''), yes: 'Let’s go', no: cont, noLabel: 'Not now', go: () => { if (q.id === 'balls') { cont(); v.startHunt(); } if (q.id === 'rival') play.quick(wid, { to: 3, haz: false, powers: false, foe: w.foes[2], skill: G.stageSkill(w.lv, 1), title: 'Pick-up game', home: ret, done: win => { if (win) G.questDone(wid, 'rival'); } }); if (q.id === 'run') play.course({ world: w, layout: G.courseLayout(wid, 0, 99), title: 'Trail race', quit: ret, onEnd: r => { if (r.medal) G.questDone(wid, 'run'); ui().result({ title: ['No medal yet', 'Bronze', 'Silver', 'Gold'][r.medal], score: r.time.toFixed(1) + ' s', stars: r.medal, coins: r.coins, xp: r.xp, lines: r.lines, again: play.retry, home: ret }); } }); } }); } })); G.music(w); };

  // ---------- online head to head ----------
  // Friends on their own devices. P: the connected net.Party. c: what the host sent, see net.cleanStart.
  play.together = (P, c) => {
    const w = G.world(c.w), you = P.host ? 0 : c.you, pl = c.players, me = pl[you], others = pl.map((q, i) => i).filter(i => i !== you && !pl[i].ai), out = () => ui().show(c.friends ? 'online' : 'multi'), again = c.friends ? () => G.friends.again(c, you) : null;
    let ended = false, view; const end = () => { ended = true; P.close(); G.friends.done(); }, quit = () => { end(); out(); };
    const begin = v => { view = v; play.retry = null; play.quit = quit; enter(v); G.music(w); G.stage.paused = true; const b = document.getElementById('banner'); b.textContent = 'Waiting for ' + (others.length > 1 ? 'everyone' : pl[others[0]].name); b.className = 'soft'; P.ready(() => { if (ended || G.stage.cur !== v) return; b.textContent = ''; b.className = ''; G.stage.paused = false; }); };
    const pay = win => { const coins = win ? 100 : 40, xp = win ? 90 : 40; G.addCoins(coins); G.addXP(xp); return { coins, xp }; };

    // Between tournament matches: the table so far, then the host deals the next pairs. After three, medals.
    const standings = m => {
      ended = true; const T = P.cup = c.r && P.cup || pl.map(() => ({ w: 0, p: 0 })); pl.forEach((q, i) => { T[i].w += m.winner === q.team; T[i].p += m.score[q.team] - m.score[1 - q.team]; }); const o = pl.map((q, i) => i).sort((a, b) => T[b].w - T[a].w || T[b].p - T[a].p), won = i => T[i].w + (T[i].w === 1 ? ' win' : ' wins');
      const fin = () => { P.close(); G.friends.done(); };
      if (c.r === 2) { fin(); G.train.together(c); const at = o.indexOf(you); G.did(at ? 'online' : 'cup', w.id, 99); return play.ceremony({ world: w, title: 'Friends’ tournament', podium: o.slice(0, 3).map(i => ({ name: pl[i].name, look: pl[i].look })), done: () => ui().result({ title: at ? pl[o[0]].name + ' wins the tournament' : 'Champion!', score: won(you), sub: o.map((i, k) => (k + 1) + '. ' + (i === you ? 'You' : pl[i].name) + ' ' + won(i)).join(' · '), ...pay(!at), again, home: out }) }); }
      let timer = 0; const stop = () => { clearTimeout(timer); fin(); };
      ui().modal({ title: 'After match ' + (c.r + 1) + ' of 3', text: 'New partners next. It starts by itself.', html: `<table><tbody>${o.map((i, k) => `<tr class="${i === you ? 'me' : ''}"><td>${k + 1}</td><td>${G.esc(pl[i].name)}${i === you ? ' (you)' : ''}</td><td>${won(i)}</td></tr>`).join('')}</tbody></table>`, noLabel: 'Leave', no: () => { stop(); out(); } });
      P.onLeft = i => { if (!i || !others.some(j => !P.gone.has(j))) { stop(); ui().result({ title: 'Tournament over', score: won(you), sub: pl[i].name + ' left the game.', home: out }); } };
      if (!P.host && P.gone.has(0)) P.onLeft(0); else if (!others.some(j => !P.gone.has(j))) P.onLeft(others[0]);
      P.onMsg = d => { const n = !P.host && d.t === 'start' && G.net.cleanStart(d); if (n) play.together(P, n); };
      if (P.host) timer = setTimeout(() => G.friends.deal(P, { ...c, players: pl.map((q, i) => P.gone.has(i) ? { ...q, ai: true, skill: .5 } : q) }, c.r + 1), 7000);
    };
    if (c.kind === 'match' || c.kind === 'cup') {
      const cup = c.kind === 'cup', t = me.team; let stake = null; if (!cup) G.week.stake(pl.filter(q => q.team !== t && !q.ai)).then(s => { stake = s; if (s && !ended) G.toast('Beat ' + s.name + ' for ' + s.pts + ' points!', s.why, 'trophy'); }).catch(() => { });
      const cfg = { world: w, even: !c.powers, to: cup ? 5 : 7, scoring: 'rally', wx: w.wx[c.wx], hazards: true, powers: true, rules: c.rules, players: pl.map((q, i) => ({ ...q, ctl: i === you ? 'me' : q.ai && P.host ? 'ai' : 'net' })) }; let m, sync;
      if (P.host) { m = new G.Match(cfg); m.players.forEach((p, i) => { p.assist = pl[i].assist; }); m.haz = c.haz; sync = new G.net.HostSync(P, m); } else { m = new G.net.RemoteMatch({ ...cfg, haz: c.haz }, P); sync = new G.net.GuestSync(P); }
      P.onLeft = i => {
        if (ended || m.over) return; const left = others.filter(j => !P.gone.has(j)); if (P.host && left.length) { m.players[i].ctl = 'ai'; m.players[i].plan = null; } if (i && left.length) return G.toast(pl[i].name + ' left', 'The computer is playing for them', 'people');
        leave(); end(); ui().result({ title: 'Connection lost', score: m.score.join(' – '), sub: pl[i].name + ' left the game.', home: out });
      };
      return begin(new G.MatchView({ match: m, world: w, wx: w.wx[c.wx], viewTeam: t, online: sync, cup, title: (cup ? 'Match ' + (c.r + 1) + ' of 3' : c.rules === 'official' ? 'Online match · Official rules' : 'Online match') + (c.powers ? ' · Powers' : ' · No powers'), onEnd: () => {
        const win = m.winner === t; if (!cup) end(); leave(); G.road.arm(); G.did(win ? 'online' : 'play', w.id); result(win); G.bump('played'); if (win) { G.bump('wins'); if (G.week.collect(stake)) G.road.beat(stake); } else G.road.lost(pl.filter(q => q.team !== t && q.uid).map(q => q.uid)); G.hs = win ? [wonToday()] : []; if (cup) return standings(m); G.train.together(c); const names = pl.filter(q => q.team !== t).map(q => q.name).join(' and ');
        ui().result({ title: win ? 'You win!' : names + (pl.length > 2 ? ' win' : ' wins'), score: (t ? m.score.slice().reverse() : m.score).join(' – '), ...pay(win), again, home: out });
      } }));
    }

    // Course and target practice: everyone plays their own copy at the same time and the best result wins.
    const course = c.kind === 'course', res = pl.map(() => undefined), show = v => v === null ? 'left' : course ? v.toFixed(2) + ' s' : String(v), sc = pl.map(() => 0); let mine = false, timer = 0, last = -1;
    const check = () => {
      if (ended || !mine) return; const wait = others.filter(i => res[i] === undefined);
      if (wait.length) { ui().modal({ title: show(res[you]), text: 'Waiting for ' + wait.map(i => pl[i].name).join(' and ') + ' to finish…', no: () => { clearTimeout(timer); quit(); }, noLabel: 'Leave' }); G.loading.dialog(); return; }
      clearTimeout(timer); end(); G.train.together(c); const o = pl.map((q, i) => i).sort((a, b) => res[a] === null ? 1 : res[b] === null ? -1 : course ? res[a] - res[b] : res[b] - res[a]), best = res[o[0]], top = o.filter(i => res[i] === best), win = res[you] === best;
      ui().result({ title: top.length > 1 && win ? 'It’s a tie!' : win ? 'You win!' : pl[o[0]].name + ' wins', score: show(res[you]), sub: o.map((i, k) => (k + 1) + '. ' + (i === you ? 'You' : pl[i].name) + ' ' + show(res[i])).join(' · '), ...pay(win), again, home: out });
    };
    const finish = v => { leave(); mine = true; res[you] = v; P.send({ fin: v, all: 1 }); timer = setTimeout(() => { others.forEach(i => { if (res[i] === undefined) res[i] = null; }); check(); }, 90000); check(); };
    P.onLeft = i => { if (ended) return; for (const j of i ? [i] : others) if (res[j] === undefined) { res[j] = null; G.toast(pl[j].name + ' left', mine ? '' : 'You can still finish', 'people'); } check(); };
    P.onMsg = (d, f) => {
      if (f === you || !pl[f]) return; if (typeof d.fin === 'number' && isFinite(d.fin) && res[f] === undefined) { res[f] = Math.max(0, d.fin); if (course) { const p = view?.run.find(p => p.net && p.net.i === f); if (p) p.done = res[f]; if (!mine) G.toast(pl[f].name + ' finished', show(res[f]), 'run'); } check(); }
      if (Number.isInteger(d.sc)) sc[f] = d.sc; if (course && Array.isArray(d.c) && d.c.every(v => typeof v === 'number' && isFinite(v))) { const p = view?.run.find(p => p.net && p.net.i === f), [dd, x, y, v, slide, stun, swing] = d.c; if (p) Object.assign(p.net, { d: G.clamp(dd, -2, 400), x: G.clamp(x, -3, 3), y: G.clamp(y, 0, 5), v: G.clamp(v, 0, 16), slide, stun, swing }); }
    };
    if (course) {
      const L = G.courseLayout(w.id), lanes = [0, -1.9, 1.9, -.95], r2 = v => Math.round(v * 100) / 100; let acc = 0;
      begin(new G.CourseView({ world: w, layout: L, lane: lanes[you], rivals: others.map(i => ({ ...pl[i], net: true, i, lane: lanes[i] })), title: w.name, online: { push: (p, dt) => { acc += dt; if (acc < .07) return; acc = 0; P.send({ c: [p.d, p.x, p.y, p.v].map(r2).concat(p.slide ? 1 : 0, p.stun ? 1 : 0, p.swing ? 1 : 0), all: 1 }, true); } }, onEnd: r => {
        const t = Math.round(r.time * 100) / 100, rec = G.courseTime(w.id, t); G.did('course', w.id, t); G.bump('courses'); if (r.medal === 3) G.bump('courseGolds'); if (!S.bestCourse[w.id] || t < S.bestCourse[w.id]) S.bestCourse[w.id] = t; G.addCoins(r.coins * 2); G.save();
        G.hs = [{ when: 'all', k: 't:' + w.id, v: S.times[w.id], best: rec, t: (rec ? '' : 'Your best: ') + S.times[w.id].toFixed(2) + ' s on this course' }]; finish(t);
      } }));
    } else {
      const d = G.DRILLS.find(x => x.id === 'target');
      begin(new G.MatchView({ match: G.makeDrill(d, w, !c.powers, false), world: w, drill: d, title: d.n, online: { board: n => { if (n !== last) P.send({ sc: last = n, all: 1 }); return others.map(i => pl[i].name + ' ' + (res[i] === null ? 'left' : sc[i])).join(' · '); } }, onEnd: v => {
        const n = v.dr.score, rec = n > S.bestTarget; if (n) { S.bestTarget = Math.max(S.bestTarget, n); G.tally('target', n, true); G.did('target', '', n); G.hs = [{ when: 'all', k: 'target', v: S.bestTarget, best: rec, t: (rec ? '' : 'Your best: ') + S.bestTarget + ' in Target practice' }]; } G.save(); finish(n);
      } }));
    }
  };
  play.leave = leave;
})();
