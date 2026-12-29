// Updates that stay private while admins try them. This repository is public, so such an update is one locked file in locked/ (AES-GCM, the first
// 12 bytes are the iv). Its key is only in the database, at plan/sounds, which the rules let nobody but admins read. Never put the key, or what is
// inside a locked file, in this repository. An opened file adds itself to G.UPDATES and G.menus, so it shows under Admin, Testing.
(() => {
  const FILES = ['one'], L = G.locked = { state: '', wait: null };
  const open = async (f, key) => {
    const r = await fetch('locked/' + f + '.bin', { cache: 'no-cache' }); if (!r.ok) throw Error('file'); const b = await r.arrayBuffer();
    const k = await crypto.subtle.importKey('raw', Uint8Array.from(atob(key), c => c.charCodeAt(0)), 'AES-GCM', false, ['decrypt']);
    (0, eval)(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12))));
  };
  L.load = () => L.wait = L.wait || (async () => {
    L.state = 'busy';
    try { const d = await G.net.read(G.net.db.doc('plan/sounds')); for (const f of FILES) await open(f, String(d.data()?.key || '')); L.state = 'open'; } catch (e) { L.state = 'fail'; L.wait = null; }
    if (L.state === 'open' && G.ui.at === 'menu' && !document.querySelector('.modal') && G.menus.tiles.some(t => G.update(t[0]))) G.ui.show('menu');
  })();
  // Only an admin's game ever asks for the files. After a failure, Testing has a button to try again.
  setInterval(() => { if (G.net?.admin && G.menus && !L.state) L.load(); }, 1000);
})();
