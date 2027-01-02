// The check-off steps for a new piece, and pieces that stay private meanwhile.
// A piece is an entry in G.UPDATES with `own`, its id in the database (own/<id>). Its stage there says who has it:
//   mine: only the owner. back: sent back by the tester, only the owner. qa: the tester has it. signed: the tester signed it off. live: every player.
// show goes with it (may the other admins read it?), and hold: true, or missing, means it can't go live. The rules check every step.
// An ordinary piece has its code in this repository and no document until the owner checks it off. A private one is a locked file, locked/<id>.bin
// (AES-GCM, the first 12 bytes are the iv), whose key is only in its document, or else at plan/sounds. Never put a key, or what is inside a locked
// file, in this repository. An opened file adds itself to G.UPDATES and G.menus.
(() => {
  const L = G.locked = { state: '', wait: null, at: 0, got: 0, of: 0 }, done = {}, KEEP = 'rtg-live'; let who = '', sig = '';
  // Downloads a file. Gives up only when nothing has arrived for a while, so a big file on a slow connection gets the time it needs.
  const get = async f => {
    const stop = new AbortController(); let t = 0; const alive = () => { clearTimeout(t); t = setTimeout(() => stop.abort(), 20000); }; alive();
    try {
      const r = await fetch('locked/' + f + '.bin', { cache: 'no-cache', signal: stop.signal }); if (!r.ok) throw Error('file'); const q = r.body.getReader(), L = [];
      for (;;) { const { done, value } = await q.read(); if (done) break; L.push(value); alive(); } return await new Blob(L).arrayBuffer();
    } finally { clearTimeout(t); }
  };
  const open = async (f, key, b) => {
    const k = await crypto.subtle.importKey('raw', Uint8Array.from(atob(key), c => c.charCodeAt(0)), 'AES-GCM', false, ['decrypt']), code = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12)));
    if (done[f]) return; const n = G.UPDATES.length; (0, eval)(code); done[f] = 1; G.UPDATES.slice(n).forEach(u => { u.own = f; u.file = true; });
  };
  const mine = f => G.UPDATES.filter(u => u.own === f), kept = () => { try { return JSON.parse(localStorage.getItem(KEEP)) || []; } catch (e) { return []; } };
  const set = (u, stage, d) => { u.stage = stage; u.may = !!stage; u.show = !!d?.show; u.hold = d ? d.hold !== false : !!(u.wait || u.file); u.keyed = !u.file || !!d?.key; };
  // Before the database answers, and for another login on this device, nothing is there but the ordinary pieces that were live last time.
  const clear = () => { const k = kept(); for (const u of G.UPDATES) if (u.own) set(u, !u.file && k.includes(u.own) ? 'live' : ''); };
  for (const u of G.UPDATES) if (u.own) u.wait = !!u.hold; clear();
  const again = () => { if (G.ui.at !== 'menu' || document.querySelector('.modal')) return; if (G.menus.tiles.length) G.ui.show('menu'); else G.ui.coach(); };
  // Says whether anything changed since the last time.
  const read = async () => {
    const id = who, net = G.net, all = net.db.collection('own'), got = {}; let key = '', bad = null;
    const docs = (await net.read(net.owner ? all : net.admin ? all.where('show', '==', true) : all.where('stage', '==', 'live'))).docs;
    // All files download at once, and are then opened in the order of the list. got and of are for the loading screen.
    const bin = {}; for (const { id: f } of docs) if (!done[f] && !mine(f).length) { bin[f] = get(f); bin[f].then(() => { if (id === who) L.got++; }, () => { }); } L.got = 0; L.of = Object.keys(bin).length;
    for (const d of docs) {
      const x = d.data(), f = d.id; if (id !== who) return false;
      try {
        if (bin[f]) { if (!x.key && !key && net.admin) key = String((await net.read(net.db.doc('plan/sounds'))).data()?.key || ''); await open(f, x.key || key, await bin[f]); }
        got[f] = x;
      } catch (e) { bad = e; }
    }
    if (id !== who) return false; const now = JSON.stringify(Object.keys(got).sort().map(f => [f, got[f].stage, got[f].show, got[f].hold])), was = sig; sig = now;
    for (const u of G.UPDATES) if (u.own) { const d = got[u.own]; set(u, d ? d.stage || (d.show && !net.owner ? 'qa' : 'mine') : net.owner && !u.file ? 'mine' : '', d); }
    if (!bad) { L.at = Date.now(); try { localStorage.setItem(KEEP, JSON.stringify(G.UPDATES.filter(u => u.own && !u.file && u.stage === 'live').map(u => u.own))); } catch (e) { } }
    if (bad) throw bad; return now !== was;
  };
  L.load = () => L.wait = L.wait || (async () => {
    const id = who; L.state = 'busy'; try { await read(); if (id !== who) return; L.state = 'open'; } catch (e) { if (id === who) { L.state = 'fail'; L.wait = null; } } if (id === who) again();
  })();
  // A look at the stages again, when a page that lists the pieces is opened.
  L.fresh = async () => { if (L.state !== 'open' || Date.now() - L.at < 5000) return false; L.at = Date.now(); try { return await read(); } catch (e) { return false; } };
  // Moves a piece on, as long as it is still where this player last saw it. note: why it was sent back.
  L.move = async (u, stage, hold = u.hold, note = '') => {
    const net = G.net, ref = net.db.doc('own/' + u.own), show = ['qa', 'signed', 'live'].includes(stage), d = net.owner ? { stage, show, hold } : { stage, show }, from = u.stage;
    await net.db.runTransaction(async t => {
      const s = await t.get(ref), x = s.data(); if (s.exists ? (x.stage || 'mine') !== from : from !== 'mine' || u.file) throw Object.assign(new Error('moved'), { code: 'moved' });
      if (s.exists) t.update(ref, d); else t.set(ref, d); if (note) t.set(ref.collection('log').doc(), { text: note.slice(0, 2000), name: G.cleanName(G.S.name), uid: net.user.uid, at: firebase.firestore.FieldValue.serverTimestamp() });
    });
    Object.assign(u, { stage, show, hold }); for (const o of mine(u.own)) Object.assign(o, { stage, show, hold, may: net.owner || show }); L.at = 0;
  };
  L.notes = async u => (await G.net.read(G.net.db.collection('own/' + u.own + '/log').orderBy('at', 'desc').limit(3))).docs.map(d => ({ ...d.data(), t: d.data().at?.toMillis?.() || Date.now() }));
  // The pieces that wait for this admin.
  L.todo = () => G.UPDATES.filter(u => u.own && !u.live && u.may && !u.page && (G.net.owner ? ['mine', 'back'].includes(u.stage) || u.stage === 'signed' && !u.hold : G.net.admin && u.stage === 'qa'));
  const login = () => { const net = G.net; return net?.ready && !net.hold && net.known?.() && net.user ? net.user.uid + (net.admin ? ' admin' : '') : ''; };
  // Has everything for the player who is signed in now arrived, or failed?
  L.settled = () => login() === who && (L.state === 'open' || L.state === 'fail');
  // Asked once per login, and by regular players only for what is live. After a failure an admin has a button to try again.
  setInterval(() => {
    const id = login(); if (id !== who) { const some = !!who; who = id; sig = ''; L.at = 0; L.state = ''; L.wait = null; clear(); if (some) again(); }
    if (id && G.menus && G.ui?.at && !L.state) L.load();
  }, 1000);
})();
