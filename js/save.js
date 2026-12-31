// Player profile: coins, unlocks, stats, progress. Saved in this browser and,
// when the page can, in the player's own private cloud slot (see net.js).
(() => {
  const KEY = 'valerie-pickleball-v1';
  const fresh = () => ({
    v: 1, at: 0, name: 'Player', named: false, styled: false, look: G.defaultLook(), lookAt: 0, past: {}, coins: 100, xp: 0, skills: { speed: 0, power: 0, control: 0, reach: 0 }, owned: {}, seen: {},
    career: {}, adv: {}, cups: {}, bestCourse: {}, times: {}, per: { old: [] }, act: null, stats: {}, ach: {}, daily: { date: '', base: {}, done: [], match: false }, streak: { n: 0, last: '' }, week: { wait: [], medals: [0, 0, 0], pads: 0, free: 0, goal: { id: '', done: [] }, news: null, beat: { d: '', u: [] }, road: { id: '', place: 0 } }, train: { on: false, at: 0, sign: 0, base: {}, done: {}, bad: {} }, real: '',
    serve: 'classic', team: { name: 'Golden Dinks', col: '#ffc531', emblem: 'star', partner: 'Mateo Cruz' }, courts: [], bestTarget: 0, bestDink: 0, form: '',
    set: { sound: 70, music: 40, voice: 80, caster: 'her', tunes: 'world', assist: true, scoring: 'rally', rules: 'quick', powers: false, diff: 'normal', quality: 'auto', side: 'right', shake: true, share: true, online: true, mouse: true, tests: {} },
  });
  const merge = (a, b) => { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) merge(a[k], b[k]); else if (b[k] !== undefined) a[k] = b[k]; } return a; };
  let S = fresh();
  try { const raw = localStorage.getItem(KEY); if (raw) S = merge(fresh(), JSON.parse(raw)); } catch (e) { /* private mode: play without saving */ }
  if (!S.named && !['Valerie', 'Player'].includes(S.name)) S.named = true; // named before the game asked
  G.S = S;
  let timer = 0;
  // The character is the player's name, look and remembered clothes. lookAt is when someone last changed any of it, so an
  // account used on two devices keeps the newest character, whichever device played most. Rank and age badges change by themselves.
  const CHAR = ['name', 'named', 'styled', 'look', 'past', 'lookAt'], sign = () => JSON.stringify([S.name, S.look, S.past], (k, v) => k === 'rank' || k === 'group' ? undefined : v);
  let worn = '';
  // Takes over the character from another copy of the same save if it was changed later. Returns true if it did.
  G.takeLook = o => { if (!o?.look || !((o.lookAt || 0) > (S.lookAt || 0))) return false; const f = merge(fresh(), o); f.look.rank = S.look.rank; f.look.group = S.look.group; for (const k of CHAR) S[k] = f[k]; G.matchUp(); G.checkRank(); worn = sign(); return true; };
  G.save = () => { S.at = Date.now(); const now = sign(); if (now !== worn) { worn = now; S.lookAt = Math.max(S.at, (S.lookAt || 0) + 1); } clearTimeout(timer); timer = setTimeout(G.saveNow, 400); };
  G.saveNow = () => { clearTimeout(timer); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } G.cloudSave?.(); };
  G.adopt = other => { const f = merge(fresh(), other); f.named = f.named || !['Valerie', 'Player'].includes(f.name); for (const k in S) delete S[k]; Object.assign(S, f); G.matchUp?.(); worn = sign(); G.checkRank(); G.checkTrophies(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
  // The guest's save while someone is signed in: read it, or pass a save to store and null to clear.
  G.guestSlot = (...a) => { const k = KEY + '-guest'; try { if (!a.length) return JSON.parse(localStorage.getItem(k)); a[0] ? localStorage.setItem(k, JSON.stringify(a[0])) : localStorage.removeItem(k); } catch (e) { } return null; };
  // ---- age ----
  // Everyone answers once, before anything goes online. From 13 up, the age group and the date they answered go in their save.
  // Under 13, those two words and the birth month stay on this device and apart from the save, so they can never reach the
  // server or sit beside a name. net.start in net.js refuses to connect for them, which keeps every online feature off.
  // After the month they turn 13, G.grow opens the full game and the birth month is thrown away.
  // born: '2014-05', '' for answers from before birth months were asked, or 'locked' when a second answer didn't fit the first.
  // wait: they turn 13 this very month, so what they have online is left alone instead of deleted days too early.
  const KID = 'valerie-pickleball-age', UNDER = 'under 13'; let kid = false, born = '', wait = false;
  try { const v = localStorage.getItem(KID) || ''; if (v.startsWith(UNDER)) { kid = true; const w = v.slice(UNDER.length).trim().split(' '); born = w[0]; wait = w[1] === 'wait'; } } catch (e) { }
  const keep = () => { try { localStorage.setItem(KID, [UNDER, born, wait ? 'wait' : ''].filter(Boolean).join(' ')); } catch (e) { } };
  G.kid = () => kid; G.ageWait = () => wait; G.bornAsked = () => !kid || !!born; G.ageKnown = () => kid || G.AGES.includes(S.age?.g);
  // saveNow, not save: this must not make an old copy on this device look newer than the account's save.
  G.setAge = b => {
    const g = G.ageGroup(G.ageFrom(b)), under = g === UNDER; if (kid) { born = under ? b : 'locked'; return keep(); } // an earlier answer of under 13 stands
    if (under) { const d = new Date(), [y, m] = b.split('-').map(Number); kid = true; born = b; wait = y + 13 === d.getFullYear() && m === d.getMonth() + 1; delete S.age; keep(); } else S.age = { g, on: G.today() };
    G.saveNow();
  };
  G.grow = () => { if (!kid || !/^\d/.test(born) || G.ageFrom(born) < 13) return false; S.age = { g: G.ageGroup(G.ageFrom(born)), on: G.today() }; kid = wait = false; born = ''; try { localStorage.removeItem(KID); } catch (e) { } G.saveNow(); return true; };
  // Only after net.isAdmin said yes: forgets the answer, so the question is asked again. Progress stays.
  G.forgetAge = () => { kid = wait = false; born = ''; delete S.age; try { localStorage.removeItem(KID); } catch (e) { } G.saveNow(); };
  G.resetSave = () => { const f = fresh(); if (S.age) f.age = S.age; f.lookAt = Math.max(Date.now(), (S.lookAt || 0) + 1); for (const k in S) delete S[k]; Object.assign(S, f); G.save(); };
  addEventListener('pagehide', () => G.saveNow());

  // ---- levels ----
  G.levelInfo = (xp = S.xp) => { let l = 1, need = 100; while (xp >= need && l < 50) { xp -= need; l++; need = 100 + (l - 1) * 45; } return { level: l, into: Math.floor(xp), need }; };
  G.skillPoints = () => G.levelInfo().level - 1 - Object.values(S.skills).reduce((a, b) => a + b, 0);
  G.addXP = n => { const a = G.levelInfo().level; S.xp += Math.round(n); const b = G.levelInfo().level; if (b > a) { G.toast?.('Level ' + b, 'Skill point earned. Spend it on speed, strength and more', 'star'); G.sfx?.('level'); } };
  G.addCoins = n => { n = Math.round(n); S.coins += n; if (n > 0) G.bump('coinsTotal', n); };

  // ---- stats drive achievements and daily challenges ----
  // Tallies for today and this week. Days turn over at midnight US Central (UTC-6) for everyone, weeks on Monday.
  G.periodId = w => { const d = Math.floor((Date.now() - 216e5) / 864e5); return w === 'd' ? 'd' + d : 'w' + Math.floor((d - 4) / 7); };
  G.period = w => { const id = G.periodId(w), p = S.per[w]; if (p?.id === id) return p;
    // Finished weeks stay on the server for a while, so that everyone who comes back later can still see who won.
    if (p) { const old = [...S.per.old, p.id], wk = q => q[0] === 'w'; S.per.old = [...old.filter(wk).slice(-8), ...old.filter(q => !wk(q)).slice(-10)]; if (w === 'w' && p.wins) S.week.wait = [...S.week.wait, { id: p.id, wins: p.wins, pts: p.pts }].slice(-6); }
    return S.per[w] = { id, wins: 0, played: 0, stars: 0, rally: 0, aces: 0, target: 0, golds: 0, times: {} }; };
  G.tally = (k, n, max) => { for (const w of ['d', 'w']) { const p = G.period(w); p[k] = max ? Math.max(p[k], n) : p[k] + n; if (w === 'w' && k === 'wins') p.pts = (p.pts || 0) + n; } G.week?.check(); };
  G.courseTime = (wid, t) => { const best = o => { if (!o[wid] || t < o[wid]) { o[wid] = t; return true; } }; best(G.period('d').times); best(G.period('w').times); return !!best(S.times); };
  G.did = (what, w = '', n = 0) => { S.act = { what, w, n, t: Date.now() }; };
  const TALLY = { stars: 'stars', wins: 'wins', played: 'played', aces: 'aces', longRally: 'rally', courseGolds: 'golds' };
  G.bump = (stat, n = 1, mode = 'add') => {
    if (TALLY[stat]) G.tally(TALLY[stat], n, mode === 'max');
    const s = S.stats; s[stat] = mode === 'max' ? Math.max(s[stat] || 0, n) : (s[stat] || 0) + n;
    for (const a of G.ACH) if (a.stat === stat && !S.ach[a.id] && s[stat] >= a.goal) { S.ach[a.id] = G.today(); S.coins += a.coins; G.toast?.(a.n, a.d + ' · ' + a.coins + ' coins', 'trophy'); G.sfx?.('unlock'); }
    if (['played', 'wins', 'stars', 'cups'].includes(stat)) { G.checkRank(); G.checkTrophies(); }
    if (stat === 'wins') for (const p of G.PADDLES) if (p.get?.[0] === 'stat' && p.get[2] === s.wins) { G.toast?.('New power paddle: ' + p.n, 'Won for ' + s.wins + ' matches. It is in the Locker', 'bolt'); G.sfx?.('unlock'); }
    checkDaily(); G.save();
  };
  G.daily = () => { const t = G.today(), D = S.daily; if (D.date !== t) { S.daily = { date: t, base: { ...S.stats }, done: [], match: false }; } return S.daily; };
  G.dailyProgress = i => { const D = G.daily(), c = G.dailyFor(D.date).list[i]; return Math.min(c.goal, (S.stats[c.stat] || 0) - (D.base[c.stat] || 0)); };
  function checkDaily() {
    const D = G.daily(), L = G.dailyFor(D.date).list;
    L.forEach((c, i) => {
      if (D.done.includes(i) || G.dailyProgress(i) < c.goal) return;
      D.done.push(i); S.coins += c.coins; S.xp += 40; S.stats.dailies = (S.stats.dailies || 0) + 1;
      G.toast?.('Daily challenge done', c.n + ' · ' + c.coins + ' coins', 'sun'); G.sfx?.('unlock');
      if (S.streak.last !== D.date) { const y = new Date(); y.setDate(y.getDate() - 1); const ys = y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0'); S.streak.n = S.streak.last === ys ? S.streak.n + 1 : 1; S.streak.last = D.date; }
    });
  }

  // ---- progress queries ----
  G.stars = (wid, si) => (S.career[wid] || [])[si] || 0;
  G.worldStars = wid => [0, 1, 2, 3, 4].reduce((n, i) => n + G.stars(wid, i), 0);
  G.totalStars = () => G.WORLDS.reduce((n, w) => n + G.worldStars(w.id), 0);
  G.beaten = wid => G.stars(wid, 4) > 0;
  G.adv = wid => S.adv[wid] = S.adv[wid] || { quests: [], golden: false, chest: '' };
  G.courseGolds = () => G.WORLDS.filter(w => G.stars(w.id, 1) === 3).length;
  // On the page of a piece that is still being checked (js/updates.js), the owner can pick any world. Progress stays as it is.
  const trying = () => !!G.net?.owner && G.UPDATES.some(u => u.id === G.ui?.at && u.own && u.may && !u.live && u.stage !== 'live');
  G.worldOpen = wid => {
    if (G.free?.() || trying()) return true;
    const p = G.world(wid).after;
    if (wid === 'candy') return G.WORLDS.filter(x => S.adv[x.id]?.golden).length >= 5;
    if (wid === 'atlantis') return G.courseGolds() >= 4;
    if (wid === 'golden') return !!S.cups.games?.gold;
    return !p || G.beaten(p) || (S.adv[p]?.quests.length || 0) >= 3;
  };
  G.stageOpen = (wid, si) => G.worldOpen(wid) && (si === 0 || G.free?.() || G.stars(wid, si - 1) > 0);
  G.setStars = (wid, si, n) => {
    const a = S.career[wid] = S.career[wid] || [0, 0, 0, 0, 0], open = G.WORLDS.map(w => G.worldOpen(w.id));
    if (n > a[si]) { const d = n - a[si]; a[si] = n; G.bump('stars', d); }
    announce(open);
  };
  G.watchUnlocks = fn => { const open = G.WORLDS.map(w => G.worldOpen(w.id)); fn(); announce(open); };
  function announce(before) { G.WORLDS.forEach((w, i) => { if (!before[i] && G.worldOpen(w.id)) { G.toast?.((w.secret ? 'Secret world: ' : 'New world: ') + w.name, 'Now open in Career and Adventure', 'globe'); G.sfx?.('unlock'); } }); G.save(); }

  // ---- items ----
  G.ruleMet = get => get[0] === 'world' ? G.beaten(get[1]) : get[0] === 'cup' ? !!S.cups[get[1]]?.gold : get[0] === 'stars' ? G.totalStars() >= get[1] : get[0] === 'level' ? G.levelInfo().level >= get[1] : get[0] === 'rank' ? G.rank() >= get[1] : get[0] === 'stat' ? (S.stats[get[1]] || 0) >= get[2] : get[0] === 'week' ? S.week.pads >= get[1] : false;
  G.ruleText = get => get[0] === 'week' ? 'Come 2nd in a weekly competition' + (get[1] > 1 ? ', ' + get[1] + ' times' : '') : get[0] === 'world' ? 'Beat the champion of ' + G.world(get[1]).name : get[0] === 'cup' ? 'Win the ' + G.CUPS.find(c => c.id === get[1]).n : get[0] === 'level' ? 'Reach level ' + get[1] : get[0] === 'rank' ? 'Reach the rank of ' + G.RANKS[get[1]].n : get[0] === 'stat' ? (get[1] === 'wins' ? 'Win ' + get[2] + ' matches' : 'Serve ' + get[2] + ' ' + get[1]) + ' (' + Math.min(get[2], S.stats[get[1]] || 0) + ' so far)' : 'Earn ' + get[1] + ' career stars';
  G.owns = (slot, it) => G.free?.() ? true : it.get ? G.ruleMet(it.get) : !it.cost || !!S.owned[slot + ':' + it.id];
  // Anyone who paid for clothes of the other gender also owns the matching ones, and wears those instead.
  G.matchUp = () => { for (const k in G.MATCH) for (const g in G.MATCH[k]) for (const [a, b] of Object.entries(G.MATCH[k][g])) if (S.owned[k + ':' + a]) S.owned[k + ':' + b] = 1; G.suitUp(S.look); };
  G.matchUp(); worn = sign();
  G.myServes = () => G.SERVES.filter(s => G.owns('serve', s)).map(s => s.id);
  G.buy = (slot, it) => { if (it.get || S.coins < it.cost) return false; S.coins -= it.cost; S.owned[slot + ':' + it.id] = 1; G.save(); return true; };
  G.partners = () => G.PARTNERS.filter((p, i) => i < 3 || G.beaten(p.after));
  G.difficulty = () => ({ easy: -.14, normal: 0, hard: .16 })[S.set.diff] || 0;
})();
