// Updates that stay private while they are tried. This repository is public, so such an update is one locked file, locked/<id>.bin (AES-GCM, the
// first 12 bytes are the iv). The list of them is only in the database: own/<id> has show (false: only the owner's account, true: every admin) and
// maybe a key. Without one, the key is at plan/sounds. The rules let an admin read only the ones that are shown to them. Never put a key, or what
// is inside a locked file, in this repository. An opened file adds itself to G.UPDATES and G.menus, so it shows in the owner's My section, or
// under Admin, Testing.
(() => {
  const L = G.locked = { state: '', wait: null }, done = {}; let who = '';
  const open = async (f, key) => {
    const r = await fetch('locked/' + f + '.bin', { cache: 'no-cache' }); if (!r.ok) throw Error('file'); const b = await r.arrayBuffer();
    const k = await crypto.subtle.importKey('raw', Uint8Array.from(atob(key), c => c.charCodeAt(0)), 'AES-GCM', false, ['decrypt']), code = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12)));
    if (done[f]) return; const n = G.UPDATES.length; (0, eval)(code); done[f] = G.UPDATES.slice(n); done[f].forEach(u => { u.own = f; });
  };
  // Anything opened earlier for another login on this device goes back to hidden first.
  const mark = (f, may, show) => (done[f] || []).forEach(u => { u.may = may; u.show = show; });
  L.load = () => L.wait = L.wait || (async () => {
    const id = who, net = G.net, same = () => id === who; L.state = 'busy';
    try {
      const all = net.db.collection('own'), docs = (await net.read(net.owner ? all : all.where('show', '==', true))).docs; let key = '';
      for (const d of docs) { const x = d.data(); if (!x.key && !key) key = String((await net.read(net.db.doc('plan/sounds'))).data()?.key || ''); if (!same()) return; if (!done[d.id]) await open(d.id, x.key || key); if (!same()) return; mark(d.id, true, !!x.show); }
      if (!same()) return; L.state = 'open';
    } catch (e) { if (same()) { L.state = 'fail'; L.wait = null; } }
    if (L.state === 'open' && G.ui.at === 'menu' && !document.querySelector('.modal') && G.menus.tiles.some(t => G.update(t[0]))) G.ui.show('menu');
  })();
  // The owner's switch: show an update to the other admins, or take it back.
  L.share = async (f, show) => { await G.net.db.doc('own/' + f).update({ show }); mark(f, true, show); };
  // Only an admin's game ever asks for the files, once per login. After a failure there is a button to try again.
  setInterval(() => {
    const id = G.net?.admin ? G.net.user.uid : ''; if (id !== who) { who = id; L.state = ''; L.wait = null; for (const f in done) mark(f, false, false); if (Object.keys(done).length && G.ui.at === 'menu' && !document.querySelector('.modal')) G.ui.show('menu'); }
    if (id && G.menus && !L.state) L.load();
  }, 1000);
})();
