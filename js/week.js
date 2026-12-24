// The weekly competition: most points from matches won, Monday to Sunday, prizes for the top three, and goals for everyone.
// Places come from the weekly high scores (scores.js). Each player's own game hands them their prize once the week is over.
(() => {
  const S = G.S, net = G.net, DAY = 864e5, HOUR = 36e5, KEEP = 5; // weeks a prize waits for its winner
  const num = id => +String(id).slice(1), W = G.week = {};
  W.id = () => G.periodId('w');
  // Weeks turn over on Monday at midnight US Central (UTC-6), the same as the high scores.
  W.end = (id = W.id()) => ((num(id) + 1) * 7 + 4) * DAY + 216e5;
  // The server takes scores for an hour after a week ends, because clocks can be off, so places are final after that.
  W.final = id => Date.now() >= W.end(id) + HOUR;
  W.left = (ms = W.end() - Date.now()) => { const s = Math.max(0, Math.floor(ms / 1000)); return { d: Math.floor(s / 86400), h: Math.floor(s / 3600) % 24, m: Math.floor(s / 60) % 60, s: s % 60 }; };
  const many = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  W.leftText = ms => { const t = W.left(ms); return t.d ? many(t.d, 'day') + (t.h ? ' ' + many(t.h, 'hour') : '') : t.h ? many(t.h, 'hour') + (t.m ? ' ' + many(t.m, 'minute') : '') : t.m ? many(t.m, 'minute') : 'less than a minute'; };
  W.nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');

  // ---------- prizes ----------
  const EXTRA = 150; // coins for second place once a player has all the Silver paddles
  W.PRIZES = [
    { coins: 500, n: 'Free design pass', d: 'Pick any one thing in the Locker that costs coins, for free', c: '#ffc531' },
    { coins: 300, n: 'Silver paddle', d: 'A paddle you cannot buy. There are three to collect', c: '#cfd9e8' },
    { coins: 150, n: 'Bronze badge', d: 'It stays in your Awards', c: '#e59a58' },
  ];
  W.pads = () => G.PADDLES.filter(p => p.get?.[0] === 'week');
  W.award = place => {
    const w = S.week, z = W.PRIZES[place - 1]; if (!z) return null; let coins = z.coins, extra = '';
    w.medals[place - 1]++;
    if (place === 1) { w.free++; extra = 'A free design pass. Pick any one thing in the Locker that costs coins.'; }
    if (place === 2) { const p = W.pads()[w.pads]; if (p) { w.pads++; extra = 'A new paddle, ' + p.n + '. Find it in the Locker under Paddles.'; } else { coins += EXTRA; extra = 'You have every Silver paddle, so you get ' + EXTRA + ' extra coins.'; } }
    if (place === 3 && w.medals[2] === 1) extra = 'The Bronze week badge. Find it in Awards under Badges.';
    if (place === 3 && w.medals[2] > 1) extra = 'That is ' + w.medals[2] + ' bronze weeks so far.';
    G.addCoins(coins); G.checkTrophies(); return { coins, extra };
  };
  // Spends a free design pass on something in the Locker.
  W.redeem = (slot, it) => { if (!S.week.free || it.get || G.owns(slot, it)) return false; S.week.free--; S.owned[slot + ':' + it.id] = 1; G.save(); return true; };

  // ---------- points ----------
  // A win is 1 point. Against a real player it can be worth more: 2 if they are above you this week, 3 if they are in the
  // top three, and 1 extra if they have won 50 matches or more. The extra counts once a day for each opponent.
  // Weeks before POINTS went by wins alone, so the rules never changed in the middle of a week.
  const POINTS = 2973, CAREER = 50; // the week that starts on Monday, December 28, 2026
  W.points = (id = W.id()) => num(id) >= POINTS; W.unit = id => W.points(id) ? 'point' : 'win';
  W.say = (n, id) => many(n, W.unit(id)); W.field = id => W.points(id) ? 'pts' : 'wins';
  W.score = (r, id) => W.points(id) ? Math.max(r.wins, r.pts || 0) : r.wins;
  W.me = () => { const p = G.period('w'); return { wins: p.wins, played: p.played, score: W.score(p) }; };
  W.ahead = (a, b) => a.score > b.score || a.score === b.score && a.played < b.played;
  W.worth = (r, wins, me) => (r?.score && r.place <= 3 ? 3 : r?.score && W.ahead(r, me) ? 2 : 1) + (wins >= CAREER ? 1 : 0);
  const beaten = () => { const b = S.week.beat, d = G.periodId('d'); if (b.d !== d) S.week.beat = { d, u: [] }; return S.week.beat.u; };
  // What beating these players is worth right now: { pts, why, uids }, or null for a plain win. Read before the match starts.
  W.stake = async players => {
    if (!W.points() || !S.set.share || G.free()) return null; await net.start(); const id = W.id(), me = W.me(), L = players.filter(p => p.uid && p.uid !== net.user.uid && !beaten().includes(p.uid)); if (!L.length) return null;
    const rows = await W.rows(), one = await Promise.all(L.map(async p => {
      let r = rows.find(r => r.uid === p.uid); const [b, w] = await slow(Promise.all([net.db.doc('boards/' + p.uid).get(), r ? null : net.db.doc('periods/' + id + '/rows/' + p.uid).get()])), wins = whole(b.data()?.wins), v = w?.data();
      if (v) { r = read(p.uid, v, id); r.place = 1 + rows.filter(q => q.uid !== p.uid && W.ahead(q, r)).length; } const pts = W.worth(r, wins, me), why = [r?.score && r.place <= 3 ? p.name + ' is ' + W.nth(r.place) + ' this week' : pts - (wins >= CAREER) > 1 ? p.name + ' is above you this week' : '', wins >= CAREER ? (r?.score && (r.place <= 3 || W.ahead(r, me)) ? 'and has ' : p.name + ' has ') + wins + ' career wins' : ''].filter(Boolean).join(' '); return { pts, why, name: p.name };
    })), top = one.sort((a, b) => b.pts - a.pts)[0]; return top.pts > 1 ? { ...top, id, uids: L.map(p => p.uid) } : null;
  };
  // Adds what a win was worth on top of its 1 point.
  W.collect = s => { if (!s || s.id !== W.id() || s.uids.some(u => beaten().includes(u))) return 0; beaten().push(...s.uids); const p = G.period('w'); p.pts = Math.max(p.wins, p.pts || 0) + s.pts - 1; G.save(); return s.pts; };

  // ---------- places ----------
  // Most points first (wins, in weeks before points). With the same score, whoever needed fewer matches is ahead. Players still level share the place.
  W.sort = (rows, id) => {
    for (const r of rows) r.score = W.score(r, id); rows = rows.filter(r => r.wins > 0).sort((a, b) => b.score - a.score || a.played - b.played);
    rows.forEach((r, i) => { const p = rows[i - 1]; r.place = p && p.score === r.score && p.played === r.played ? p.place : i + 1; }); return rows;
  };
  const slow = p => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 12000))]), whole = v => Number.isInteger(v) && v > 0 ? v : 0;
  const read = (uid, v, id) => { const r = { uid, me: uid === net.user.uid, name: G.cleanName(v.name), ...G.badgeRead(v), wins: whole(v.wins), pts: whole(v.pts), played: whole(v.played), t: v.at?.toMillis?.() || 0 }; r.score = W.score(r, id); return r; };
  let seen = {};
  W.forget = () => { seen = {}; };
  W.rows = async (id = W.id()) => {
    await net.start(); const mine = [net.user.uid, W.me().score, W.me().played, S.set.share].join(), c = seen[id]; if (c && c.mine === mine && Date.now() - c.t < 18e4) return c.rows;
    await net.post().catch(() => { });
    const q = await slow(net.db.collection('periods/' + id + '/rows').orderBy(W.field(id), 'desc').limit(30).get({ source: 'server' }));
    const rows = W.sort(q.docs.map(d => read(d.id, d.data(), id)), id);
    seen[id] = { t: Date.now(), mine, rows }; return rows;
  };
  // This player's place this week: 0 when they have no wins yet or are hidden.
  W.mine = async rows => { const n = W.me().score; if (!n || !S.set.share) return 0; const r = rows.find(r => r.me); return r ? r.place : net.rank('w', W.field(), n); };
  // The players just above and below someone who is not in the first 30.
  W.near = async n => { const f = W.field(), c = net.db.collection('periods/' + W.id() + '/rows'), g = q => slow(q.get({ source: 'server' })).then(q => q.docs.map(d => read(d.id, d.data())).filter(r => !r.me)); const [up, down] = await Promise.all([g(c.where(f, '>', n).orderBy(f, 'asc').limit(4)), g(c.where(f, '<=', n).orderBy(f, 'desc').limit(5))]); return [...up.reverse(), ...down]; };

  // Hands out the prizes of weeks that are over. A week stays on the waiting list until its places could be read.
  let busy = false;
  W.settle = async () => {
    if (busy || !S.week.wait.length || G.free()) return; G.period('w');
    if (!S.week.wait.some(w => W.final(w.id))) return; busy = true;
    try {
      await net.start(); if (net.hold) return; const uid = net.user.uid;
      for (const w of S.week.wait.slice()) {
        if (!W.final(w.id)) continue; let me = null;
        if (num(W.id()) - num(w.id) <= KEEP) { const rows = await W.rows(w.id); if (net.hold || net.user?.uid !== uid) return; me = rows.find(r => r.me); }
        if (!S.week.wait.includes(w)) return; // another save was loaded meanwhile
        S.week.wait.splice(S.week.wait.indexOf(w), 1); if (me) S.week.news = { place: me.place, wins: me.wins, score: W.say(me.score, w.id), ...W.award(me.place) }; G.saveNow(); G.cloudFlush?.();
      }
    } finally { busy = false; }
  };

  // ---------- goals ----------
  const GOALS = [['Serve 10 aces', 'aces', 10, 80], ['Play a 15-shot rally', 'rally', 15, 80], ['Win 3 gold medals on obstacle courses', 'golds', 3, 100], ['Play 12 matches', 'played', 12, 80], ['Score 15 in Target practice', 'target', 15, 80]];
  W.ALL = 100; // coins for finishing every goal
  W.goals = (id = W.id()) => { const r = G.rng(G.hash('week' + id)), t = GOALS.slice(), two = [0, 1].map(() => t.splice(Math.floor(r() * t.length), 1)[0]); return [['Win 5 matches', 'wins', 5, 60], ['Win 15 matches', 'wins', 15, 150], ...two].map(([n, k, goal, coins]) => ({ n, k, goal, coins })); };
  const track = () => { const w = S.week, id = W.id(); if (w.goal.id !== id) w.goal = { id, done: [] }; return w.goal; };
  W.progress = g => Math.min(g.goal, G.period('w')[g.k] || 0);
  W.done = i => track().done.includes(i);
  W.check = () => {
    const T = track(), L = W.goals(T.id); let paid = 0;
    L.forEach((g, i) => { if (T.done.includes(i) || W.progress(g) < g.goal) return; T.done.push(i); paid += g.coins; G.toast?.('Weekly goal done', g.n + ' · ' + g.coins + ' coins', 'flag'); });
    if (!paid) return; if (T.done.length === L.length) { paid += W.ALL; G.toast?.('All weekly goals done', W.ALL + ' bonus coins', 'trophy'); }
    S.coins += paid; G.sfx?.('unlock'); G.save();
  };
})();
