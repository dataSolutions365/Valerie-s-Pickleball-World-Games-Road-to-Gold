// Who's online, and challenges between players. No chat: only player names, levels and game choices are shared.
(() => {
  const S = G.S, net = G.net, FRESH = 27e4, BEAT = 12e4, WAIT = 45000, ui = () => G.ui, esc = s => G.esc(s);
  const F = G.friends = { count: 0, party: false }, now = () => firebase.firestore.FieldValue.serverTimestamp(), slow = (p, ms = 12000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
  F.GAMES = [['match', 'Pickleball match', 'bolt'], ['course', 'Obstacle course', 'run'], ['target', 'Target practice', 'target'], ['cup', '2-on-2 tournament', 'trophy']];
  F.MAX = 3; // how many players one challenge can invite
  const game = k => F.GAMES.find(g => g[0] === k) || F.GAMES[0], place = i => i.kind === 'target' ? '' : ' in ' + (G.world(i.w)?.name || 'the World Games');

  // What the challenger chose, in words, for everyone who has to say yes.
  F.terms = o => o.kind === 'course' ? '' : (o.kind === 'match' && o.rules === 'official' ? 'Official rules · ' : '') + (o.powers ? 'Powers: paddle strengths count' : 'No powers: every paddle plays the same');

  // ---------- being online ----------
  // One small note per player, refreshed every two minutes while the game is on screen. Switching apps or locking the
  // phone marks it 'away', and it drops off the list a few minutes later. Closing the game removes it.
  let uid = '', sig = '', beat = 0, retry = 0, quiet = 0, offIn = null, countAt = 0, tok = '';
  const here = () => net.db.doc('online/' + uid);
  const off = () => { if (!uid) return; const u = uid; offIn?.(); offIn = null; uid = sig = ''; clear(); if (net.ready && net.user?.uid === u) return net.db.doc('online/' + u).delete().catch(() => { }); };
  const DB = 'projects/valerie-pickleball-world-games/databases/(default)/documents', row = st => ({ name: G.cleanName(S.name), lv: Math.min(999, G.levelInfo().level), ...G.badgeRow(), st });
  // Phones freeze the page moments after it is hidden, so this is one plain request that can finish on its own.
  let left = 0;
  const doze = () => {
    if (!uid) return; const u = uid, name = DB + '/online/' + u; offIn?.(); offIn = null; uid = sig = ''; left = Date.now(); clear(); if (!tok || net.user?.uid !== u) return;
    const fields = Object.fromEntries(Object.entries(row('away')).map(([k, v]) => [k, typeof v === 'number' ? { integerValue: String(v) } : { stringValue: v }]));
    fetch('https://firestore.googleapis.com/v1/' + DB + ':commit', { method: 'POST', keepalive: true, headers: { Authorization: 'Bearer ' + tok }, body: JSON.stringify({ writes: [{ update: { name, fields }, updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }] }] }) }).catch(() => { });
  };
  // A frozen page can come back with a dead connection, so open a new one before trusting the list again.
  const wake = () => { if (document.hidden) return doze(); if (left && Date.now() - left > 8000 && net.ready) net.db.disableNetwork().then(() => net.db.enableNetwork()).catch(() => { }); left = 0; tick(); if (ui()?.at === 'menu') F.recount(true); };
  const tick = () => {
    const t = Date.now(); if (G.kid() || !G.ageKnown() || !S.named || net.hold || t < quiet || document.getElementById('title')) return; if (document.hidden) return doze();
    if (!net.ready) { if (S.set.online && t > retry) { retry = t + 6e4; net.start().then(tick).catch(() => { }); } return; }
    if (uid && uid !== net.user.uid) { offIn?.(); offIn = null; uid = sig = ''; clear(); } if (!S.set.online) return off();
    if (!uid) { uid = net.user.uid; offIn = net.db.collection('invites').where('to', '==', uid).onSnapshot(got, () => { offIn = null; uid = ''; quiet = Date.now() + 6e4; }); }
    const me = row(F.party ? 'busy' : 'free'), k = JSON.stringify(me); if (k === sig && t - beat < BEAT) return;
    sig = k; beat = t; net.user.getIdToken().then(v => tok = v).catch(() => { }); here().set({ ...me, at: now() }).then(() => { if (ui().at === 'menu') F.recount(true); }).catch(() => { });
  };
  setInterval(tick, 3000); document.addEventListener('visibilitychange', wake); addEventListener('pagehide', () => { if (uid && tok) fetch('https://firestore.googleapis.com/v1/' + DB + '/online/' + uid, { method: 'DELETE', keepalive: true, headers: { Authorization: 'Bearer ' + tok } }).catch(() => { }); off(); }); F.sync = tick;
  // Called just before the signed-in player changes.
  net.away = async () => { quiet = Date.now() + 5000; if (uid) await slow(off() || Promise.resolve()).catch(() => { }); };
  const cutoff = () => new Date(Date.now() - FRESH);
  F.recount = async force => { if (!S.named || !net.ready && !S.set.online || !force && Date.now() - countAt < 45000) return paint(); countAt = Date.now(); try { F.count = Math.max(uid ? 1 : 0, await net.count('online', { field: { fieldPath: 'at' }, op: 'GREATER_THAN', value: { timestampValue: cutoff().toISOString() } })); } catch (e) { return; } paint(); };
  const paint = () => { const e = document.querySelector('[data-online] span'); if (e) e.textContent = F.count ? F.count + ' online' : 'Who’s online'; };
  setInterval(() => { if (ui()?.at === 'menu' && !document.hidden) F.recount(); }, 6e4);
  // Live list of everyone else. Returns a function that stops it.
  F.watch = cb => { let docs = [], stop = null, dead = false; const push = () => { const l = docs.map(d => ({ uid: d.id, d: d.data() })).filter(x => x.uid !== net.user?.uid && (x.d.at?.toMillis?.() || 0) > Date.now() - FRESH).map(({ uid, d }) => ({ uid, name: G.cleanName(d.name), lv: +d.lv || 1, ...G.badgeRead(d), busy: d.st === 'busy' || d.st === 'away', away: d.st === 'away' })).sort((a, b) => a.busy - b.busy || a.away - b.away || a.name.localeCompare(b.name)); F.count = l.length + (S.set.online ? 1 : 0); countAt = Date.now(); cb(l); }; const iv = setInterval(() => !dead && docs.length && push(), 15000); net.start().then(() => { tick(); if (!dead) stop = net.db.collection('online').where('at', '>', cutoff()).orderBy('at', 'desc').limit(50).onSnapshot({ includeMetadataChanges: true }, q => { if (q.metadata.fromCache) return; docs = q.docs; push(); }, e => cb(null, e)); }).catch(e => cb(null, e)); return () => { dead = true; clearInterval(iv); stop?.(); }; };

  // ---------- getting a challenge ----------
  let inbox = new Map(), card = null, joining = null; const no = {};
  const clear = () => { inbox.clear(); showCard(); };
  const answer = (id, state) => net.db.doc('invites/' + id).update({ state }).catch(() => { });
  const got = q => {
    for (const c of q.docChanges()) {
      const id = c.doc.id, d = c.doc.data(); if (c.type === 'removed') { inbox.delete(id); if (joining?.id === id && !joining.room) joining.fail('The challenge was called off.'); continue; }
      if (joining?.id === id) { if (d.room && !joining.room) { joining.room = d.room; joining.go(d.room); } continue; }
      if (d.state !== 'sent') { inbox.delete(id); continue; } if (Date.now() - (d.at?.toMillis?.() || 0) > 12e4 || !G.world(d.w)) continue;
      if (F.party) { answer(id, 'busy'); continue; } if (no[d.from] > 1) { answer(id, 'no'); continue; }
      inbox.set(id, { id, from: d.from, name: G.cleanName(d.name), kind: d.kind, w: d.w, n: G.clamp(+d.n || 2, 2, 4), powers: d.pw === true, rules: d.of === true ? 'official' : 'quick', t: Date.now() });
    }
    showCard();
  };
  function showCard() {
    const v = [...inbox.values()].find(i => Date.now() - i.t < WAIT); if (v && card?.v === v) return; card?.el.remove(); clearTimeout(card?.timer); card = null; if (!v || F.party) return;
    const el = document.createElement('div'), playing = G.input.active || G.stage.paused; el.id = 'invite'; el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-label', 'Challenge from ' + v.name);
    el.innerHTML = `<div><b>${esc(v.name)} challenges you!</b><span>${esc(game(v.kind)[1] + place(v))}${v.n > 2 ? ' · ' + v.n + ' players' : ''}${playing ? '. Accepting ends the game you are in.' : ''}</span>${v.kind === 'course' ? '' : `<span class="terms ${v.powers ? 'pw' : ''}">${G.ic(v.powers ? 'bolt' : 'shield')}${F.terms(v)}</span>`}</div><div class="row"><button class="btn green" data-y>Accept</button><button class="btn plain" data-n>Decline</button></div>`;
    el.querySelector('[data-y]').onclick = () => accept(v); el.querySelector('[data-n]').onclick = () => { no[v.from] = (no[v.from] || 0) + 1; inbox.delete(v.id); answer(v.id, 'no'); showCard(); };
    document.body.append(el); G.sfx('unlock'); card = { v, el, timer: setTimeout(() => { inbox.delete(v.id); showCard(); }, WAIT) };
  }
  function accept(v) {
    inbox.delete(v.id); for (const o of inbox.values()) answer(o.id, 'busy'); inbox.clear(); if (sending) sending.stop(); F.party = true; showCard(); tick();
    G.play.leave(); ui().show('menu'); let L = null, over = false, timer = 0;
    const stop = () => { over = true; joining = null; clearTimeout(timer); F.done(); }, fail = t => { if (over) return; stop(); L?.drop(); ui().closeModal(); ui().modal({ title: 'No game this time', text: t, no: () => ui().closeModal(), noLabel: 'OK', over: true }); };
    const say = t => { const p = document.querySelector('.modal .panel p'); if (p) p.textContent = t; };
    ui().modal({ title: 'Joining ' + v.name, text: 'Connecting…', over: true, noLabel: 'Leave', no: () => { stop(); L?.close(); net.db.doc('invites/' + v.id).delete().catch(() => { }); ui().closeModal(); } }); G.loading.dialog(); timer = setTimeout(() => fail(v.name + ' could not be reached.'), 45000);
    joining = { id: v.id, fail, go: async code => { try {
      L = await net.join(code); if (over) return L.drop(); L.onDrop = () => fail('Could not connect. Some networks block direct play. Try the same Wi-Fi.');
      const ready = () => { clearTimeout(timer); timer = setTimeout(() => fail('The game did not start.'), 70000); say('Connected. Waiting for ' + v.name + ' to start…'); const P = new net.Party([L], false); P.onLeft = () => fail(v.name + ' left.'); P.onMsg = d => { const c = d.t === 'start' && net.cleanStart(d); if (!c || over) return; over = true; joining = null; clearTimeout(timer); G.play.together(P, c); }; }; if (L.peer) ready(); else L.onReady = ready;
    } catch (e) { fail(e.say ? 'The game is no longer open.' : net.why(e)); } } };
    answer(v.id, 'yes');
  }

  // ---------- sending a challenge ----------
  let sending = null;
  // o: { to: [{ uid, name }], kind, w, rules, mate: uid of the challenger's partner, or '' for the computer }
  F.send = async o => {
    const T = o.to.slice(0, F.MAX).map(p => ({ ...p, st: 'wait' })), links = []; let over = false, timer = 0; clear(); F.party = true; tick();
    const word = { wait: 'Waiting for an answer…', yes: 'Said yes. Connecting…', in: 'Ready', no: 'Not right now', busy: 'In another game', none: 'No answer', bad: 'Could not connect' };
    const tidy = () => { clearTimeout(timer); for (const p of T) { p.off?.(); if (p.id) net.db.doc('invites/' + p.id).delete().catch(() => { }); } sending = null; };
    const stop = () => { if (over) return; over = true; tidy(); for (const p of T) if (p.L) { p.L.cancel?.(); p.L.close(); } F.done(); };
    sending = { stop };
    const draw = () => {
      if (over) return; const ready = T.filter(p => p.st === 'in'), wait = T.some(p => p.st === 'wait' || p.st === 'yes'); if (ready.length && !wait) return begin(ready);
      ui().modal({ title: ready.length || wait ? 'Challenge sent' : 'No game this time', text: game(o.kind)[1] + place(o) + (o.kind === 'course' ? '' : '. ' + F.terms(o)), html: `<div class="list">${T.map(p => `<div class="item"><i class="num">${esc(p.name[0])}</i><div><b>${esc(p.name)}</b><span>${word[p.st]}</span></div></div>`).join('')}</div>`, over: true, yes: ready.length ? 'Start now' : wait ? '' : 'Try again', go: () => ready.length ? begin(ready) : (stop(), F.send(o)), noLabel: wait ? 'Cancel' : 'Close', no: () => { stop(); ui().closeModal(); } }); if (wait) G.loading.dialog();
    };
    const set = (p, st) => { if (over || p.st === st) return; p.st = st; if (st === 'no' || st === 'busy' || st === 'none' || st === 'bad') { p.off?.(); if (p.L) { p.L.onDrop = null; p.L.cancel?.(); p.L.drop(); p.L = null; } } draw(); };
    const begin = got => {
      over = true; tidy(); ui().closeModal(); const w = G.world(o.w), P = new net.Party(got.map(p => p.L), true), mine = { ...net.hello(), uid: net.user.uid, team: 0 }, pl = [mine, ...got.map(p => ({ ...p.L.peer, uid: p.uid, team: 1 }))]; for (const p of T) p.L?.cancel?.();
      const fill = t => { const f = G.foe(w.foes.find(n => !pl.some(p => p.name === n)), w.id, .5, t); pl.push({ name: f.name, look: f.look, skills: {}, serves: f.serves, serve: 'classic', team: t, ai: true, skill: f.skill }); };
      if (o.kind === 'cup') while (pl.length < 4) fill(1);
      if (o.kind === 'match' && pl.length > 2) { const m = pl.findIndex(p => p.uid === o.mate); if (m > 0) pl[m].team = 0; else if (pl.length === 4) pl[1].team = 0; for (const t of [0, 1]) if (pl.filter(p => p.team === t).length < 2) fill(t); }
      F.deal(P, { kind: o.kind, w: o.w, rules: o.rules, powers: o.powers, players: pl, friends: true });
    };
    draw(); timer = setTimeout(() => T.forEach(p => p.st === 'wait' && set(p, 'none')), WAIT);
    try { await net.start(); } catch (e) { T.forEach(p => set(p, 'bad')); return; }
    await Promise.all(T.map(async p => {
      p.id = net.user.uid + '_' + p.uid; const ref = net.db.doc('invites/' + p.id);
      try { await slow(ref.set({ from: net.user.uid, to: p.uid, name: G.cleanName(S.name), kind: o.kind, w: o.w, n: T.length + 1, state: 'sent', room: '', pw: o.kind !== 'course' && !!o.powers, of: o.kind === 'match' && o.rules === 'official', at: now() })); } catch (e) { p.id = ''; return set(p, 'none'); }
      if (over) return ref.delete().catch(() => { });
      p.off = ref.onSnapshot(async s => {
        const st = s.data()?.state; if (over || p.busy) return; if (!s.exists && p.st === 'wait') return set(p, 'none'); if (st === 'no' || st === 'busy') return set(p, st); if (st !== 'yes') return;
        p.busy = true; set(p, 'yes'); setTimeout(() => p.st === 'yes' && set(p, 'bad'), 35000);
        try { const L = p.L = await net.host(room => ref.update({ room }).catch(() => set(p, 'bad'))); if (over || p.st !== 'yes') { L.cancel(); return L.drop(); } L.onDrop = () => { p.L = null; set(p, 'bad'); }; if (L.peer) set(p, 'in'); else L.onReady = () => set(p, 'in'); } catch (e) { set(p, 'bad'); }
      }, () => p.st === 'wait' && set(p, 'none'));
    }));
  };
  // The host sets up a game, tells everyone, and starts. In a tournament this runs once per round, with new partners.
  F.deal = (P, o, r = 0) => {
    const w = G.world(o.w), cup = o.kind === 'cup', rules = o.kind === 'match' && o.rules === 'official' ? 'official' : 'quick', wx = o.friends ? Math.floor(Math.random() * w.wx.length) : 0, players = o.players.map(({ t, ...p }, i) => cup ? { ...p, team: i === 0 || i === r + 1 ? 0 : 1 } : p);
    const haz = o.kind === 'match' || cup ? new G.Match({ world: w, players: players.map(p => ({ ...p, ctl: 'ai' })), wx: w.wx[wx], hazards: true, rules }).haz : [], c = { t: 'start', kind: o.kind, rules, powers: !!o.powers, w: w.id, wx, haz, r, friends: !!o.friends, players };
    P.links.forEach((L, k) => L.send({ ...c, you: k + 1 })); G.play.together(P, { ...net.cleanStart({ ...c, you: 0 }), haz });
  };
  // Games made with a code start the same way, once the friend has joined.
  F.code = L => {
    F.party = true; tick(); const P = new net.Party([L], !!L.host); if (L.host) return F.deal(P, { kind: 'match', w: 'arena', rules: L.set?.rules, powers: L.set?.powers, players: [{ ...net.hello(), uid: net.user.uid, team: 0 }, { ...L.peer, uid: L.uid, team: 1 }] });
    P.onLeft = () => { F.done(); G.toast('Connection lost', '', 'people'); ui().show('multi'); }; P.onMsg = d => { const c = d.t === 'start' && net.cleanStart(d); if (c) G.play.together(P, c); };
  };
  F.done = () => { F.party = false; setTimeout(tick, 50); };
  // "Play again" after a game sends the same challenge to the same people.
  F.again = (c, you) => { const to = c.players.filter((p, i) => i !== you && !p.ai && p.uid).map(p => ({ uid: p.uid, name: p.name })), me = c.players[you], mate = c.players.find((p, i) => i !== you && p.team === me.team && !p.ai); ui().show('online'); F.send({ to, kind: c.kind, w: c.w, rules: c.rules, powers: c.powers, mate: mate?.uid || '' }); };

  // ---------- choosing the game ----------
  F.ask = (p, all = []) => {
    let kind = 'match', w = 'beach', picked = [p], mate = ''; const open = G.WORLDS.filter(x => G.worldOpen(x.id)); w = open[0].id;
    const draw = () => {
      const more = all.filter(x => !x.busy && x.uid !== p.uid), names = picked.length > 1 ? picked.length + ' players' : p.name;
      ui().modal({ title: 'Challenge ' + names, over: true, yes: 'Send challenge', no: () => ui().closeModal(), go: () => { ui().closeModal(); F.send({ to: picked, kind, w: kind === 'target' ? 'beach' : w, rules: S.set.rules, powers: S.set.powers, mate }); },
        html: `<div class="list picks">${F.GAMES.map(([k, n, i]) => `<button class="item ${k === kind ? 'on' : ''}" data-k="${k}" aria-pressed="${k === kind}"><i class="num">${G.ic(i)}</i><div><b>${n}</b><span>${k === 'match' ? (picked.length > 1 ? '2 on 2, first to ' : 'First to ') + ui().firstTo(7) : k === 'course' ? 'Same course at the same time, fastest wins' : k === 'cup' ? 'Three short matches, a new partner each time' : 'Same time on the clock, best score wins'}</span></div></button>`).join('')}</div>${kind === 'target' ? '' : `<label class="f"><span>${kind === 'course' ? 'Course' : 'World'}</span><select id="fw">${open.map(x => `<option value="${x.id}" ${x.id === w ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>`}
        ${kind === 'match' ? ui().rulesPick() : ''}${kind === 'course' ? '' : ui().powersPick()}<p class="note worth" hidden></p>
        ${F.MAX > 1 && more.length ? `<div class="f"><span>Add more players</span><div class="row">${more.map(x => `<button class="chip ${picked.some(q => q.uid === x.uid) ? 'on' : ''}" data-add="${x.uid}" aria-pressed="${picked.some(q => q.uid === x.uid)}">${esc(x.name)}</button>`).join('')}</div></div>` : ''}
        ${kind === 'match' && picked.length > 1 ? `<label class="f"><span>Your partner</span><select id="fm">${picked.map(x => `<option value="${x.uid}" ${x.uid === mate ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}${picked.length === 2 ? `<option value="" ${mate ? '' : 'selected'}>Computer player</option>` : ''}</select></label>` : ''}`,
        wire: d => { const $$ = s => [...d.querySelectorAll(s)], worth = d.querySelector('.worth'); if (kind === 'match') G.week.stake(picked.filter(x => x.uid !== mate)).then(s => { if (s && worth.isConnected) { worth.hidden = false; worth.textContent = 'Beat ' + s.name + ' for ' + s.pts + ' points! ' + s.why + '.'; } }).catch(() => { }); ui().rulesWire(d); $$('[data-k]').forEach(b => b.onclick = () => { kind = b.dataset.k; draw(); }); const a = d.querySelector('#fw'), m = d.querySelector('#fm'); if (a) a.onchange = () => w = a.value; if (m) { mate = m.value; m.onchange = () => mate = m.value; } $$('[data-add]').forEach(b => b.onclick = () => { const x = more.find(q => q.uid === b.dataset.add), i = picked.findIndex(q => q.uid === x.uid); if (i > 0) { picked.splice(i, 1); if (mate === x.uid) mate = ''; } else if (picked.length < F.MAX) picked.push(x); else G.toast('Four players at most', 'That is you and three friends', 'people'); draw(); }); } });
    };
    draw();
  };
})();
