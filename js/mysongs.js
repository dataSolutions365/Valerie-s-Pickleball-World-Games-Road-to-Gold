// A player's own songs, one for each place: 'menu' or a world's id. They are kept in this browser's IndexedDB and never leave the device.
(() => {
  const MB = 25, MIN = 8, own = G.ownSongs = {}; let base = null;
  const open = () => base = base || new Promise((ok, no) => { const r = indexedDB.open('valerie-pickleball-songs', 1); r.onupgradeneeded = () => r.result.createObjectStore('songs'); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error || Error('blocked')); }).catch(e => { base = null; throw e; });
  const run = async (mode, f) => { const t = (await open()).transaction('songs', mode), q = f(t.objectStore('songs')); return new Promise((ok, no) => { t.oncomplete = () => ok(q.result); t.onabort = t.onerror = () => no(t.error || q.error); }); };
  let n = 0; const entry = (name, data, gain) => ({ n: name, f: 'own ' + ++n, own: data, gain });
  const oops = (t, s) => Object.assign(Error(t), { t, s });
  // The length in seconds, read without unpacking the whole song. Null if the browser can't tell.
  const length = file => new Promise(ok => { const a = new Audio(), u = URL.createObjectURL(file), end = v => { clearTimeout(late); URL.revokeObjectURL(u); a.removeAttribute('src'); ok(v); }, late = setTimeout(() => end(null), 8000); a.preload = 'metadata'; a.onloadedmetadata = () => end(isFinite(a.duration) ? a.duration : null); a.onerror = () => end(null); a.src = u; });
  // Plays about as loud as the game's own songs, however loud the file is.
  const level = b => { let sum = 0, c = 0, top = 0; for (let k = 0; k < b.numberOfChannels; k++) { const d = b.getChannelData(k); for (let i = 0; i < d.length; i += 7) { const v = Math.abs(d[i]); sum += v * v; c++; if (v > top) top = v; } } const rms = Math.sqrt(sum / c); if (!(rms > 1e-4)) return null; return Math.min(4, .15 / rms, 1 / top * 1.2); };

  // Saves a file as the song for a place. Resolves to true if it will still be there next time. Fails with a title (t) and advice (s) to show.
  G.addSong = async (at, file) => {
    if (file.size > MB * 1048576) throw oops('That file is too big', 'Pick a song under ' + MB + ' MB. An MP3 works best.');
    const len = await length(file); if (len > MIN * 60) throw oops('That song is too long', 'Pick one under ' + MIN + ' minutes.');
    let data, gain; try { data = await file.arrayBuffer(); gain = level(await G.decodeSong(data)); } catch (e) { throw oops('That file won’t play here', 'Try an MP3 or M4A. Songs from a streaming app are locked.'); }
    if (!gain) throw oops('That file is silent', 'Pick a different one.');
    const name = file.name.replace(/\.[^.]*$/, '').replace(/[_\s]+/g, ' ').trim().slice(0, 60) || 'My song'; own[at] = entry(name, data, gain); G.musicAgain();
    try { await run('readwrite', o => o.put({ name, data, gain }, at)); return true; } catch (e) { return false; }
  };
  G.dropSong = async at => { delete own[at]; G.musicAgain(); await run('readwrite', o => o.delete(at)); };
  // Loads the saved songs when the game opens.
  (async () => {
    const db = await open(), o = db.transaction('songs').objectStore('songs'), all = await Promise.all([o.getAllKeys(), o.getAll()].map(q => new Promise((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); })));
    all[0].forEach((at, i) => { const s = all[1][i]; if (s?.data && !own[at]) own[at] = entry(s.name, s.data, s.gain); }); if (all[0].length) G.musicAgain();
  })().catch(() => { });
})();
