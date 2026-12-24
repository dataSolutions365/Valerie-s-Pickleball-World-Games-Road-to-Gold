// The Road to Gold: after every match, the player's ball rolls up (or down) a road of this week's real players toward the gold cup.
// Places come from the weekly competition (week.js). Without a connection, or for players hidden from high scores, the screen is skipped.
(() => {
  const S = G.S, R = G.road = {}, net = G.net, esc = s => G.esc(s), H = 66, FRESH = 27e4; // H: the height of one place on the road, in pixels
  let run = null;
  R.clear = () => { run = null; };
  // Called when a match ends, before its result is counted.
  R.arm = () => { run = !G.kid() && S.set.share && S.named && !G.free() ? { before: G.week.me() } : null; };
  R.beat = s => { if (run) run.stake = s; };
  R.lost = uids => { if (run) run.lost = uids; };
  // Starts reading the places as the result screen opens. The road waits at most this long after a button is pressed.
  R.load = () => {
    const r = run; run = null; if (!r) return null; let out = null; const got = read(r).then(d => out = d).catch(() => null);
    return { then: ok => { Promise.race([got, new Promise(n => setTimeout(() => n(out), 1500))]).then(ok); } };
  };
  async function read(r) {
    await net.start(); if (net.hold) return null; let rows = (await G.week.rows()).map(r => ({ ...r })); const me = G.week.me(), mine = rows.find(r => r.me);
    // The winner of an online match celebrates longer, so their new win may not be on the server yet. Count it for them.
    if (r.lost && mine) { for (const o of rows) if (r.lost.includes(o.uid) && o.t < mine.t - 9000) { o.pts = Math.max(o.wins, o.pts) + 1; o.wins++; o.played++; } rows = G.week.sort(rows); }
    const place = await G.week.mine(rows);
    if (me.score && !rows.some(r => r.me) && rows.length >= 30) rows = (await G.week.near(me.score)).map(r => ({ ...r, place: 0 }));
    const d = R.plan(rows, me, r.before, place, S.week.road.id === G.week.id() ? S.week.road.place : null); d.stake = r.stake;
    try { const ids = d.others.slice(Math.max(0, d.to - 5), d.to + 5).map(o => o.uid); if (ids.length) { const q = await net.db.collection('online').where(firebase.firestore.FieldPath.documentId(), 'in', ids).get({ source: 'server' }); q.docs.forEach(x => { const v = x.data(), o = d.others.find(o => o.uid === x.id); if ((v.at?.toMillis?.() || 0) > Date.now() - FRESH && v.st !== 'away') o.on = v.st; }); } } catch (e) { /* the road works without it */ }
    return d;
  }
  // Works out the slide. rows: this week's players in order. me and before: { wins, played, score } now and before the match.
  // seen: the place this player last saw on the road this week, 0 for none yet, or null.
  R.plan = (rows, me, before, place, seen) => {
    const others = rows.filter(r => !r.me), over = m => m.score ? others.filter(o => G.week.ahead(o, m)).length : others.length, to = over(me), whole = !others.some(o => !o.place);
    others.forEach((o, i) => { const p = others[i - 1]; o.tie = o.score === me.score && o.played === me.played; o.at = whole ? p && p.score === o.score && p.played === o.played ? p.at : i + 1 : 0; });
    const from = seen === null ? over(before) : seen ? whole ? Math.min(others.length, seen - 1) : G.clamp(to + seen - place, 0, others.length) : others.length;
    return { others, me, before: before.score, place, from, to, was: seen === null ? before.score ? from + 1 : 0 : seen };
  };
  // What to say once the ball has stopped: who was passed, and what it takes to pass the next player.
  R.words = d => {
    const { me, place, was, others, from, to } = d, w = G.week, nth = w.nth, next = others[to - 1], after = others.find((o, i) => i >= to && !o.tie), same = others.some(o => o.tie), more = n => (n === 1 ? 'One' : n) + ' more ' + w.unit() + (n === 1 ? '' : 's');
    if (!place) return others.length ? ['The road starts here', 'Win a match to join ' + others[others.length - 1].name + ' and the others on the road.'] : ['The road is empty', 'Win a match to take first place.'];
    const group = L => L[0].name + (L.length > 2 ? ' and ' + (L.length - 1) + ' others' : L[1] ? ' and ' + L[1].name : ''), passed = others.slice(to, from), ahead = others.slice(from, to), up = !was || place < was, down = was && place > was, trip = was && was !== place ? nth(was) + ' to ' + nth(place) + '. ' : '';
    const gap = next ? next.score - me.score : 0, n = !w.points() && gap && me.played + gap < next?.played ? gap : gap + 1;
    const title = down ? (ahead.length ? group(ahead) + ' moved ahead of you' : 'Now in ' + nth(place)) : up && passed.length ? 'You passed ' + group(passed) + '!' : !was ? 'You are on the road in ' + nth(place) + '!' : up ? 'Up to ' + nth(place) + '!' : place === 1 ? 'Still in first place!' : 'Still in ' + nth(place) + ' place';
    const goal = next ? more(n) + (down ? ' to get back in front of ' + next.name + '.' : ' to pass ' + next.name + (next.at ? ' for ' + nth(next.at) + ' place.' : '.')) : same ? 'You share first place. One more win puts you in front.' : !after ? 'Nobody else is on the road yet. Challenge a friend to join you.' : after.score === me.score ? after.name + ' has the same score. One more win keeps you in front.' : after.name + ' is ' + w.say(me.score - after.score) + ' behind you.';
    return [title, trip + goal];
  };

  const bend = y => 46 + Math.sin(y * 1.25) * 17; // the road winds from side to side
  const CUP = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M18 8h28v14a14 14 0 0 1-28 0z" fill="#ffc531"/><path d="M18 12H8c0 11 4 17 12 18M46 12h10c0 11-4 17-12 18" fill="none" stroke="#ffc531" stroke-width="5"/><path d="M29 35h6v10h-6z" fill="#d6950c"/><path d="M20 45h24v5H20zM15 50h34v7H15z" fill="#ffc531"/><path d="M23 11h5v11c0 4 1 6 2 8-5-2-7-5-7-9z" fill="#fff" opacity=".6"/></svg>';
  // d: from R.load. next: goes on to what the player picked. home: leaves the result, for a challenge.
  R.show = (d, next, home) => {
    const ui = G.ui, W = G.week, n = d.others.length, still = matchMedia('(prefers-reduced-motion:reduce)').matches, [title, line] = R.words(d), pal = i => W.PRIZES[i - 1]?.c || '';
    S.week.road = { id: W.id(), place: d.place }; G.save(); ui.clear(); ui.at = 'road';
    const rival = d.others.slice(0, d.to).reverse().concat(d.others.slice(d.to)).find(o => o.on === 'free'); const pts = []; for (let y = -1.1; y <= Math.max(n + 1.5, 9); y += .1) pts.push(bend(y).toFixed(1) + ' ' + ((y + 2) * H).toFixed(1)); const path = 'M' + pts.join('L');
    const card = (o, mine) => `<div class="stop ${mine ? 'me' : ''}"><i class="mile"></i><div><b>${G.insignia(o)}<span>${esc(o.name)}${mine ? ' (you)' : ''}</span></b><p>${o.on ? `<em>${o.on === 'free' ? 'Online' : 'Playing'}</em>` : ''}<small></small></p></div><strong>${o.score}</strong></div>`;
    const root = document.getElementById('ui'); root.innerHTML = `<section class="road panel"><header><h2>Road to Gold</h2><p class="stake">${d.stake ? esc(d.stake.pts + ' points for beating ' + d.stake.name) : W.points() ? 'Points this week' : 'Matches won this week'}</p></header><div class="view" aria-hidden="true"><div class="track" style="height:${(n + 4) * H}px"><svg class="way" width="100" height="${(Math.max(n, 8) + 4) * H}"><path d="${path}" stroke="#8f6200" stroke-width="36"/><path d="${path}" stroke="#ffc531" stroke-width="30"/><path d="${path}" stroke="#fff3c4" stroke-width="3" stroke-dasharray="11 13"/></svg><div class="cup"><span>${CUP}<canvas width="120" height="90"></canvas></span><div><b>First prize</b><span>${W.PRIZES[0].coins} coins and a ${W.PRIZES[0].n.toLowerCase()}</span></div></div>${d.others.map(o => card(o)).join('')}${card({ name: S.name, ...G.badgeRead(G.badgeRow()), score: d.before }, true)}</div></div><div class="say" aria-live="polite"><h3></h3><p></p></div><footer>${rival ? `<button class="btn green" data-c>${G.ic('people')}<span>Challenge ${esc(rival.name)}</span></button>` : ''}<button class="btn xl" data-n>Continue</button></footer></section>`;
    const $ = s => root.querySelector(s), box = $('.road'), view = $('.view'), track = $('.track'), els = [...root.querySelectorAll('.stop')], mine = els.pop(), my = mine.querySelector('.mile'), num = mine.querySelector('strong'), marks = els.map(e => e.querySelector('.mile')), prize = p => W.PRIZES[p - 1] ? W.PRIZES[p - 1].coins + ' coins' : '';
    const label = (e, p) => { const t = p ? String(p) : ''; if (e.dataset.p === t) return; e.dataset.p = t; e.textContent = t; e.style.background = pal(p); e.parentNode.querySelector('small').textContent = prize(p); }, put = (e, m, y) => { e.style.transform = `translateY(${((y + 1.5) * H).toFixed(1)}px)`; m.style.left = bend(y).toFixed(1) + 'px'; };
    // p is the player's spot in the list. Everyone at or below it sits one stop further down.
    let last = null; const draw = p => {
      els.forEach((e, i) => { const o = d.others[i], down = G.clamp(i - p + 1, 0, 1); put(e, marks[i], i + down); label(marks[i], o.at && (down > .5 && !o.tie ? o.at + 1 : o.at)); }); put(mine, my, p);
      const tall = view.clientHeight / H, top = Math.max(-1.5, Math.min(p - (tall - 1) / 2, n + 1.6 - tall)); track.style.transform = `translateY(${(-(top + 1.5) * H).toFixed(1)}px)`;
      const spot = Math.round(p); if (last !== null && spot !== last) G.sfx(spot < last ? 'click' : 'soft'); last = spot; const done = p === d.to; label(my, done ? d.place : d.was || spot < n ? (d.to - spot) * -1 + (d.place || 0) : 0);
    };
    if (G.BRAND.on) G.BRAND.badge($('.cup canvas'));
    let done = false; const end = () => { if (done) return; done = true; draw(d.to); num.textContent = d.me.score; box.classList.add('there'); $('.say h3').textContent = title; $('.say p').textContent = line; if (d.place && (!d.was || d.place < d.was)) { G.sfx(d.place <= 3 ? 'win' : 'unlock'); box.classList.add('up'); } };
    draw(d.from); const wait = 550, dur = Math.min(2600, 600 + Math.abs(d.to - d.from) * 380); let t0 = 0;
    const step = t => { if (done || !box.isConnected) return; t0 = t0 || t; const k = G.clamp((t - t0 - wait) / dur, 0, 1), e = k < .5 ? 4 * k * k * k : 1 - (2 - 2 * k) ** 3 / 2; if (k > 0) num.textContent = Math.round(d.before + (d.me.score - d.before) * Math.min(1, k * 2)); if (k >= 1) return end(); draw(d.from + (d.to - d.from) * e); requestAnimationFrame(step); };
    if (still) end(); else requestAnimationFrame(step);
    view.onclick = end; $('[data-n]').onclick = next; $('[data-n]').focus({ preventScroll: true }); const c = $('[data-c]'); if (c) c.onclick = () => { ui.clear(); home(); G.friends.ask({ uid: rival.uid, name: rival.name }); };
  };
})();
