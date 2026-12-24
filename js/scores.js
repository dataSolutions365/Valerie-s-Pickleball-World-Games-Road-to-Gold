// High scores: today, this week and all time, fastest course times, your world rank, and who has been playing.
// Every player has one row per board period and one "latest thing" note, so the lists stay small and cheap to read.
(() => {
  const S = G.S, net = G.net, P = 'projects/valerie-pickleball-world-games/databases/(default)/documents';
  const slow = (p, ms = 12000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
  let sent = {};
  G.SCORES = [['wins', 'Matches won'], ['played', 'Matches played'], ['stars', 'Stars earned'], ['rally', 'Longest rally'], ['aces', 'Aces'], ['target', 'Target practice'], ['golds', 'Course gold medals']];
  G.SCORE_WHEN = [['d', 'Today'], ['w', 'This week'], ['all', 'All time']];
  const isTime = k => k.startsWith('t:'), field = k => isTime(k) ? 'times.' + k.slice(2) : k, col = when => when === 'all' ? 'boards' : 'periods/' + G.periodId(when) + '/rows';
  const who = () => ({ name: G.cleanName(S.name), team: G.cleanName(S.team.name, 'Team'), ...G.badgeRow(), at: firebase.firestore.FieldValue.serverTimestamp() });
  net.row = () => ({ stars: G.totalStars(), wins: S.stats.wins || 0, played: S.stats.played || 0, aces: S.stats.aces || 0, rally: S.stats.longRally || 0, target: S.bestTarget || 0, golds: G.courseGolds(), times: { ...S.times } });
  const some = r => Object.values(r).some(v => typeof v === 'number' ? v > 0 : Object.keys(v).length);

  // Sends only what changed since the last time.
  net.post = async () => {
    if (!net.ready || net.hold || !S.set.share || !S.named || G.free()) return;
    const uid = net.user.uid, db = net.db, b = db.batch(), next = {}, id = [S.name, S.team.name, ...Object.values(G.badgeRow())].join('|'); let n = 0;
    const put = (path, row) => { const k = JSON.stringify([id, row]); if (sent[path] === k) return; next[path] = k; b.set(db.doc(path), { ...who(), ...row }); n++; };
    const all = net.row(); if (some(all)) put('boards/' + uid, all);
    for (const w of ['d', 'w']) { const { id: pid, pts, ...row } = G.period(w); if (w === 'w' && row.wins && G.week.points(pid)) row.pts = Math.max(row.wins, pts || 0); if (some(row)) put('periods/' + pid + '/rows/' + uid, row); }
    if (S.act) { const { t, ...a } = S.act, k = JSON.stringify([S.name, S.act]); if (sent.act !== k && Date.now() - t < 864e5) { next.act = k; const { name, at } = who(); b.set(db.doc('activity/' + uid), { name, at, ...a }); n++; } }
    const old = S.per.old.filter(p => p[0] !== 'w' || +p.slice(1) < +G.periodId('w').slice(1) - 6); for (const p of old) { b.delete(db.doc('periods/' + p + '/rows/' + uid)); n++; }
    if (!n) return; await b.commit(); Object.assign(sent, next); if (old.length) { S.per.old = S.per.old.filter(p => !old.includes(p)); G.save(); }
  };
  // Takes this player off every list.
  net.unpost = async () => { if (!net.ready) return; const uid = net.user.uid, b = net.db.batch(); for (const p of ['boards/' + uid, 'activity/' + uid, ...[G.periodId('d'), G.periodId('w'), S.per.d?.id, S.per.w?.id, ...S.per.old].filter((p, i, a) => p && a.indexOf(p) === i).map(p => 'periods/' + p + '/rows/' + uid)]) b.delete(net.db.doc(p)); await slow(b.commit()); sent = {}; };
  net.forgetSent = () => { sent = {}; };

  const val = (r, k) => { const v = isTime(k) ? r.times?.[k.slice(2)] : r[k]; return typeof v === 'number' && isFinite(v) ? v : 0; };
  // With a trophy group (a number), only players in that group. Those are sorted here, because the server would need an index for every list.
  net.board = async (when, k, group = '') => {
    await net.start(); await net.post().catch(() => { }); const one = group !== '', c = net.db.collection(col(when));
    const q = await slow((one ? c.where('tg', '==', +group).limit(200) : c.orderBy(field(k), isTime(k) ? 'asc' : 'desc').limit(30)).get({ source: 'server' }));
    const rows = q.docs.map(d => ({ me: d.id === net.user.uid, name: G.cleanName(d.data().name), team: G.cleanName(d.data().team, 'Team'), ...G.badgeRead(d.data()), v: val(d.data(), k) })).filter(r => r.v > 0); if (one) rows.sort((a, b) => isTime(k) ? a.v - b.v : b.v - a.v);
    rows.forEach((r, i) => { r.place = i && rows[i - 1].v === r.v ? rows[i - 1].place : i + 1; }); return rows.filter((r, i) => i < 30 || r.me);
  };
  // Counting on the server costs one read however long the board is.
  const count = net.count = async (path, where) => {
    await net.start(); const parts = path.split('/'), id = parts.pop(), t = await net.user.getIdToken();
    const r = await slow(fetch('https://firestore.googleapis.com/v1/' + [P, ...parts].join('/') + ':runAggregationQuery', { method: 'POST', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify({ structuredAggregationQuery: { structuredQuery: { from: [{ collectionId: id }], ...(where ? { where: { fieldFilter: where } } : {}) }, aggregations: [{ alias: 'n', count: {} }] } }) }));
    if (!r.ok) throw new Error('count'); return +(await r.json())[0].result.aggregateFields.n.integerValue;
  };
  net.rank = async (when, k, v) => 1 + await count(col(when), { field: { fieldPath: field(k) }, op: isTime(k) ? 'LESS_THAN' : 'GREATER_THAN', value: isTime(k) ? { doubleValue: v } : { integerValue: String(v) } });
  net.playersToday = () => count(col('d'));
  net.activity = async () => { await net.start(); const q = await slow(net.db.collection('activity').orderBy('at', 'desc').limit(12).get({ source: 'server' })); return q.docs.map(d => ({ me: d.id === net.user.uid, ...d.data(), name: G.cleanName(d.data().name), t: d.data().at?.toMillis?.() || Date.now() })); };

  const place = id => G.WORLDS.find(w => w.id === id)?.name || 'the World Games';
  G.actText = a => { const n = +a.n || 0; return ({ win: () => 'won a match in ' + place(a.w), play: () => 'played a match in ' + place(a.w), champ: () => 'beat the champion of ' + place(a.w), course: () => 'ran the ' + place(a.w) + ' course in ' + n.toFixed(1) + ' s', target: () => 'scored ' + n + ' in Target practice', cup: () => 'won the ' + (G.CUPS[n]?.n || 'friends’ tournament'), online: () => 'won an online match' }[a.what] || (() => 'played a match'))(); };
  G.ago = t => { const m = Math.max(0, Math.round((Date.now() - t) / 6e4)); return m < 2 ? 'just now' : m < 60 ? m + ' minutes ago' : m < 120 ? 'an hour ago' : m < 1440 ? Math.floor(m / 60) + ' hours ago' : m < 2880 ? 'yesterday' : Math.floor(m / 1440) + ' days ago'; };
})();
