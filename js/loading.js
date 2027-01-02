// Everything that shows while the player waits: the full loading screen with the bouncing ball, the same ball inside a page or a dialog,
// and a small one beside a line of text. Use these for anything that takes time, so a wait never looks like a stuck page.
// The screens for the owner and admins (My section, Admin) are always on. The ones players see are the update `loads` (js/updates.js): open(), line() and mini()
// show as before without it, unless `always` is set.
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), NONE = { say() { }, bar() { }, close() { } };
  const BALL = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#e3f23c"/><path d="M50 98a48 48 0 0 0 44-67c1 34-22 55-61 64a48 48 0 0 0 17 3z" fill="#b9c81f"/><g fill="#7d8a10"><circle cx="50" cy="22" r="6.500"/><circle cx="27" cy="36" r="6.500"/><circle cx="73" cy="36" r="6.500"/><circle cx="50" cy="50" r="6.500"/><circle cx="27" cy="64" r="6.500"/><circle cx="73" cy="64" r="6.500"/><circle cx="50" cy="78" r="6.500"/></g></svg>';
  const HOP = `<div class="hop" aria-hidden="true">${BALL}<i></i></div>`, LEAST = 500, SLOW = 8000; // milliseconds. LEAST: long enough not to look like a flicker
  let el = null, mine = null; // the screen, and whoever opened it last
  const L = G.loading = {
    on: () => !!G.update('loads'),
    // Opens the full screen. o: { t: what is happening, after: wait this long first, so quick things show nothing, back: what the Back button does, always }.
    // say(t) changes the words, bar(0 to 1, words) shows how far it is, close() takes it away. Opening it again while it is up only changes what it says.
    open(o = {}) {
      if (!o.always && !L.on()) return NONE; const me = {}, now = () => performance.now(); let born = 0, late = 0, over = false, t = o.t || 'Loading…', far = null;
      const draw = () => { if (mine !== me) return; const q = s => el.querySelector(s); if (q('.lt').textContent !== t) q('.lt').textContent = t; q('.lb').hidden = !far; if (far) { q('.lb i').style.width = Math.round(far[0] * 100) + '%'; q('.lb span').textContent = far[1] || ''; } };
      const show = () => {
        if (over) return; mine = me; born = now(); if (!el) { el = document.createElement('div'); el.id = 'wait'; el.setAttribute('role', 'status'); el.innerHTML = `${G.BRAND.on ? '<canvas width="600" height="260" aria-hidden="true"></canvas>' : ''}${HOP}<p class="lt"></p><div class="lb" hidden><div><i></i></div><span></span></div><p class="ls" hidden>This is taking longer than usual. Check your connection.</p><button class="btn" hidden>Back</button>`; const c = el.querySelector('canvas'); if (c) G.BRAND.gold(c); document.body.append(el); }
        const b = el.querySelector('button'), s = el.querySelector('.ls'); s.hidden = true; b.hidden = !o.back; b.onclick = () => { h.close(true); o.back(); }; draw(); late = setTimeout(() => { if (mine === me) s.hidden = false; }, SLOW);
      };
      const gone = () => { if (mine !== me) return; const w = el; el = mine = null; w.removeAttribute('id'); w.className = 'waited'; setTimeout(() => w.remove(), 350); };
      const wait = o.after ? setTimeout(show, o.after) : (show(), 0);
      const h = { say(x) { t = x; draw(); }, bar(f, words) { far = [Math.max(0, Math.min(1, f)), words]; draw(); }, close(now1) { if (over) return; over = true; clearTimeout(wait); clearTimeout(late); if (!born) return; const left = (o.least ?? LEAST) - (now() - born); if (now1 || left <= 0) gone(); else setTimeout(gone, left); } };
      return h;
    },
    // The screen for as long as a promise takes. It also goes when the page it belongs to (o.of) is left. Gives the promise back.
    during(p, o = {}) {
      const h = L.open({ after: 200, ...o }); if (h === NONE) return p; const t = o.of && setInterval(() => { if (!o.of.isConnected) end(); }, 200), end = () => { clearInterval(t); h.close(); }; Promise.resolve(p).then(end, end); return p;
    },
    // For a part of a page that is still coming in, while the rest can be used.
    line: (t = 'Loading…', always) => always || L.on() ? `<div class="ldg" role="status">${HOP}<p>${esc(t)}</p></div>` : `<p>${esc(t)}</p>`,
    // For one line of text, such as a button or a song in a list.
    mini: (t, always) => always || L.on() ? `<span class="ldm" aria-hidden="true">${BALL}</span>${esc(t)}` : esc(t),
    // The ball in the dialog that is open, above its buttons. Off takes it out again.
    dialog(v = true) { const p = document.querySelector('.modal .panel'), had = p?.querySelector('.ldg'); if (!v) had?.remove(); else if (p && !had && L.on()) p.querySelector('.row.end').insertAdjacentHTML('beforebegin', `<div class="ldg" aria-hidden="true">${HOP}</div>`); },
    // A game is starting. js/stage.js waits with the first picture until this screen is up, because drawing a new world for the first time can freeze a phone for a moment.
    game: view => L.open({ t: view instanceof G.DeskView ? 'Bringing in the announcers…' : view instanceof G.CeremonyView ? 'Setting up the podium…' : 'Getting your game ready…', least: 0 }),
  };
  L.NONE = NONE;
})();
