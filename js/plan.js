// The Plan page on the Admin screen: the app plan on top, and below it the questions to settle, grouped, with a place
// for notes and an answer under each one. None of the plan's text is in this file, because this repository is public.
// It is read from plan/current in the database, and notes from plannotes. Only admins can read either (firestore.rules).
//
// plan/current has text fields. info: "# id | Title" starts a section, "## " a smaller heading, "- " a bullet,
// "| a | b |" a table row (the first one is the heading), anything else is a paragraph. questions: "= Name" starts a
// group, "? id | section id | Question" a question, and the lines after it explain it, one paragraph each. Both allow **bold** and
// [words](https://address). Changing a question's id detaches its notes.
// more, if there is one, adds to the end of sections in info: "# id" says which.
// plan/sounds is optional and has more questions in the same format, and key. Under a question, "! file | Name" is a sound to play. The sounds are in
// sounds/, locked with that key (AES-GCM, the first 12 bytes are the iv), because anyone can download files from this repository. Never put the key in it.
(() => {
  const net = G.net, esc = s => G.esc(s), $ = (s, r) => r.querySelector(s), $$ = (s, r) => [...r.querySelectorAll(s)];
  const drafts = {}; let stop = null; // what someone was typing survives leaving the page
  const line = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

  // ---------- reading the plan ----------
  const blocks = L => {
    let h = '', kind = ''; const to = k => { if (k === kind) return; h += { li: '</ul>', tr: '</tbody></table></div>' }[kind] || ''; h += { li: '<ul>', tr: '<div class="scroll"><table><tbody>' }[k] || ''; kind = k; };
    for (const s of L) {
      if (!s.trim()) { to(''); continue; }
      if (s.startsWith('- ')) { to('li'); h += `<li>${line(s.slice(2))}</li>`; }
      else if (s.startsWith('|')) { const t = kind === 'tr' ? 'td' : 'th'; to('tr'); h += `<tr>${s.trim().slice(1, -1).split('|').map(c => `<${t}>${line(c.trim())}</${t}>`).join('')}</tr>`; }
      else { to(''); h += s.startsWith('## ') ? `<h4>${line(s.slice(3))}</h4>` : `<p>${line(s)}</p>`; }
    }
    to(''); return h;
  };
  const parse = d => {
    const secs = [], groups = []; let q = null;
    let at = null; for (const s of (String(d.info || '') + '\n' + String(d.more || '')).split('\n')) if (s.startsWith('# ')) { const [id, t] = s.slice(2).split(' | '); at = secs.find(x => x.id === id); if (!at) secs.push(at = { id, t: t || id, L: [] }); } else at?.L.push(s);
    for (const s of (String(d.questions || '') + '\n' + String(d.extra || '')).split('\n')) {
      if (s.startsWith('= ')) groups.push({ t: s.slice(2), Q: [] });
      else if (s.startsWith('? ')) { const [id, sec, t] = s.slice(2).split(' | '); groups.at(-1).Q.push(q = { id, sec, t, tip: [] }); }
      else if (q && s.trim()) q.tip.push(s.trim());
    }
    return { secs, groups, all: groups.flatMap(g => g.Q) };
  };

  // ---------- sounds ----------
  // A player is filled in once it is nearly in sight. The menu music goes quiet while a sound plays, only one plays at a time, and leaving the page stops it.
  const unlock = async (file, key) => {
    const r = await fetch('sounds/' + encodeURIComponent(file) + '.bin'); if (!r.ok) throw Error('sound'); const b = await r.arrayBuffer(), raw = Uint8Array.from(atob(key), c => c.charCodeAt(0));
    const k = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']); return new Blob([await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12))], { type: 'audio/mpeg' });
  };
  const sound = (el, key) => {
    const say = $('span', el), load = async () => {
      say.innerHTML = G.loading.mini('Loading…', true); say.hidden = false;
      try {
        const a = document.createElement('audio'); a.controls = true; a.preload = 'metadata'; a.setAttribute('aria-label', $('b', el).textContent); a.src = URL.createObjectURL(await unlock(el.dataset.sound, key)); say.hidden = true; el.append(a);
        a.onplay = () => { $$('.plan audio', document).forEach(x => x !== a && x.pause()); G.trySong(null); const t = setInterval(() => { if (!a.isConnected) a.pause(); if (a.paused) { clearInterval(t); if (!$$('.plan audio', document).some(x => !x.paused)) G.musicAgain(); } }, 250); };
      } catch (e) { say.innerHTML = 'This sound didn’t load. <button class="btn">Try again</button>'; $('button', say).onclick = load; }
    };
    const io = new IntersectionObserver(E => { if (E.some(e => e.isIntersecting)) { io.disconnect(); load(); } }, { rootMargin: '300px' }); io.observe(el);
  };

  // ---------- notes ----------
  // Notes are only ever added or taken back by whoever wrote them. A question's answer is its newest note of the kind
  // 'answer', unless a newer 'open' note opened the question again. 'ask' marks a note meant for Claude.
  // 'question' is a question an admin added: q is its own new id, text the question and g the name of its group.
  const IDEAS = 'New ideas', col = () => net.db.collection('plannotes');
  const add = (q, kind, text, g) => { const go = col().add({ q, kind, text, ...(g ? { g } : {}), name: G.cleanName(G.S.name), uid: net.user.uid, at: firebase.firestore.FieldValue.serverTimestamp() }); return Promise.race([go.then(() => true), new Promise(r => setTimeout(r, 12000, false))]); };
  const when = t => new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  const state = (N, id) => { const L = N.filter(n => n.q === id && n.kind !== 'question'), last = L.filter(n => n.kind === 'answer' || n.kind === 'open').at(-1), ask = L.filter(n => n.kind === 'ask').at(-1); return { L, answer: last?.kind === 'answer' ? last : null, waiting: !!ask && !L.slice(L.indexOf(ask)).some(n => n.uid === 'claude') }; };
  // What is new to this admin: notes by others since they last opened that question's notes. Kept in their save (S.seen.plan,
  // question id to time), so it follows the account from the phone to the computer.
  const seen = () => { const s = G.S.seen; return s.plan && typeof s.plan === 'object' ? s.plan : s.plan = {}; };
  const fresh = n => n.uid !== net.user?.uid && n.t > (seen()[n.q] || 0);
  const read = L => { const s = seen(); for (const n of L) s[n.q] = Math.max(s[n.q] || 0, n.t); G.save(); };
  // The other admins can see how far each has read, from planread/<user id>: the same times, for questions that have notes.
  const reads = () => net.db.collection('planread');
  const pull = s => s.docs.map(d => { const v = d.data({ serverTimestamps: 'estimate' }); return { id: d.id, ...v, name: v.uid === 'claude' ? 'Claude' : G.cleanName(v.name), t: v.at?.toMillis?.() || Date.now() }; });
  // The new ones, newest first, for the Admin button on the main menu.
  G.planNews = async () => pull(await net.read(col().orderBy('at', 'desc').limit(100))).filter(fresh);
  const DID = { note: 'wrote a note', answer: 'saved an answer', ask: 'asked Claude', open: 'opened this question again', question: 'added this question' };
  const KIND = { answer: 'Answer', ask: 'For Claude', open: 'Opened again' };

  G.planTab = async box => {
    stop?.(); stop = null;
    const again = () => { if (box.isConnected) box.innerHTML = G.loading.line('Still loading. Trying the connection again…', true); };
    const [doc, extra] = await Promise.all([net.read(net.db.doc('plan/current'), again), net.read(net.db.doc('plan/sounds')).then(d => d.exists ? d.data() : {}, () => ({}))]); if (!box.isConnected) return;
    if (!doc.exists) { box.innerHTML = '<p>The plan hasn’t been added yet.</p>'; return; }
    const P = parse({ ...doc.data(), extra: extra.questions }), secOf = id => P.secs.find(s => s.id === id), about = id => P.all.filter(q => q.sec === id); P.groups.push({ t: IDEAS, Q: [] }); let N = [], got = false, from = '', show = 'all'; const NEW = new Set(); // notes labelled New until the page is left
    let R = null, sent = ''; // what each admin has read, once known, and what this one last sent
    // Sends what this admin has read, if the database doesn't have it yet. Another device of theirs may have read more, so the later time wins.
    const share = () => {
      if (!got || !R || !net.user) return; const was = R.find(r => r.uid === net.user.uid)?.seen || {}, now = {};
      for (const id of [...new Set(N.map(n => n.q))].sort().slice(-300)) { const t = Math.max(seen()[id] || 0, was[id] || 0); if (t) now[id] = t; }
      const key = JSON.stringify(now); if (key === sent || Object.keys(now).every(id => now[id] === was[id])) return; sent = key;
      reads().doc(net.user.uid).set({ name: G.cleanName(G.S.name), seen: now, at: firebase.firestore.FieldValue.serverTimestamp() }).catch(() => { sent = ''; });
    };
    // Under someone's own note: which other admins have opened it.
    const mark = n => { if (!R || n.uid !== net.user?.uid) return ''; const L = R.filter(r => r.uid !== n.uid && (r.seen[n.q] || 0) >= n.t).map(r => r.name); return `<span class="rd ${L.length ? 'yes' : ''}">${L.length ? '✓ Read by ' + esc(L.join(' and ')) : 'Not opened yet'}</span>`; };
    box.innerHTML = `<div class="plan"><div class="news" data-w></div><p>The information is on top and the questions are at the bottom. Tap a heading to open it.</p><button class="btn blue wide" data-qs></button>
      ${P.secs.map(s => `<details id="pi-${esc(s.id)}"><summary>${esc(s.t)}</summary><div class="body"><button class="btn wide" data-ret hidden>Back to the question</button>${blocks(s.L)}${about(s.id).length ? `<button class="btn plain wide" data-ab="${esc(s.id)}">${about(s.id).length === 1 ? 'See the question' : `See the ${about(s.id).length} questions`} about this</button>` : ''}</div></details>`).join('')}
      <h3 id="pq">Questions to settle</h3><p><b data-n></b> Everyone who is an admin sees the same notes, and new ones show up by themselves.</p><button class="btn green wide" data-add="${P.groups.length - 1}">+ Add a question</button><div class="tabs" data-f></div><button class="btn plain wide" data-all hidden>Mark all notes as read</button><p data-none hidden></p><p class="note">Ask Claude marks a note as a question for Claude. Claude doesn’t get an alert, so say “check our notes” in the project chat too.</p>
      ${P.groups.map((g, i) => `<div class="grp"><h4 data-g>${esc(g.t)}<span></span></h4>${g.t === IDEAS ? '<p>Anything else you want to figure out goes here.</p>' : ''}<div class="qs"></div><button class="btn plain wide" data-add="${i}">+ Add a question here</button></div>`).join('')}
      <button class="btn plain wide" data-cp>Copy all questions and notes</button></div>`;
    const go = (el, mark = [el]) => { $$('.lit', box).forEach(e => e.classList.remove('lit')); mark.forEach(e => e.classList.add('lit')); el.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); };
    $('[data-qs]', box).onclick = () => go($('#pq', box), []);
    // Filters. What a filter shows is worked out when it is tapped, so a question doesn't vanish while someone is reading it.
    const isNew = id => N.some(n => n.q === id && fresh(n)), F = { all: ['All', () => true], new: ['New', isNew], open: ['Needs an answer', id => !state(N, id).answer], done: ['Answered', id => !!state(N, id).answer] };
    const pick = k => {
      show = k; const ids = P.all.map(q => q.id).filter(F[k][1]); $$('.pq', box).forEach(el => el.hidden = !ids.includes(el.dataset.q));
      $$('[data-g]', box).forEach((h, i) => h.parentNode.hidden = k !== 'all' && !P.groups[i].Q.some(q => ids.includes(q.id)));
      const no = $('[data-none]', box); no.hidden = !!ids.length; no.textContent = { new: 'Nothing new. You have read every note.', open: 'Every question has an answer.', done: 'No answers yet.' }[k] || ''; draw();
    };
    $('[data-all]', box).onclick = () => { read(N); draw(); };
    $$('[data-ret]', box).forEach(b => b.onclick = () => { b.hidden = true; go($('#' + from, box)); });
    $$('[data-ab]', box).forEach(b => b.onclick = () => { pick('all'); const L = about(b.dataset.ab).map(q => $('#pq-' + q.id, box)); go(L[0], L); });

    const remove = (title, text, id) => G.ui.modal({ title, text, yes: 'Delete', red: true, over: true, no: () => G.ui.closeModal(), go: async y => { y.disabled = true; try { await col().doc(id).delete(); G.ui.closeModal(); } catch (e) { y.disabled = false; G.ui.modalError(net.why(e)); } } });
    // The box on top: who responded, to which question, and a button that goes straight there. One row for each question, the new
    // ones first, then the latest others until there are three, so both can also see that their own response is there.
    const newsBox = () => {
      const w = $('[data-w]', box), rows = P.all.map(q => { const L = N.filter(n => n.q === q.id), nw = L.filter(n => fresh(n) || NEW.has(n.id)); return { q, n: nw.at(-1) || L.at(-1), first: nw[0] || L.at(-1), k: nw.filter(fresh).length, was: !!nw.length }; }).filter(x => x.n).sort((a, b) => b.was - a.was || b.n.t - a.n.t);
      const k = rows.reduce((a, x) => a + x.k, 0), many = rows.filter(x => x.was).length, L = rows.slice(0, Math.min(6, Math.max(3, many)));
      const h = !got ? '<h3>Checking for new responses…</h3>' + G.loading.line('Loading the notes…', true) : `<h3>${k ? k === 1 ? '1 new response for you' : k + ' new responses for you' : 'Nothing new for you'}</h3>${!k && L.length ? '<p>These are the latest responses.</p>' : ''}` + L.map(x => `<div class="nr ${x.k ? 'on' : ''}"><p><b>${x.n.uid === net.user?.uid ? 'You' : esc(x.n.name)}</b> ${DID[x.n.kind] || DID.note}${x.k ? ` <i class="nw">${x.k > 1 ? x.k + ' new' : 'New'}</i>` : ''}<span>${esc(when(x.n.t))}</span></p><p class="on-q">${esc(x.q.t)}</p>${x.n.kind === 'open' || x.n.kind === 'question' ? '' : `<p class="last">${esc(x.n.text)}</p>`}${mark(x.n)}<button class="btn ${x.k ? 'blue' : ''}" data-see="${esc(x.q.id)}" data-at="${esc(x.first.id)}">${x.k ? 'Read and reply' : 'Go to it'}</button></div>`).join('') + (many > L.length ? `<button class="btn wide" data-more>See all ${many} questions with something new</button>` : '');
      if (w.was === h) return; w.was = h; w.innerHTML = h;
      $$('[data-see]', w).forEach(b => b.onclick = () => { const { see, at } = b.dataset; pick('all'); const el = $('#pq-' + see, box); el.look(); const at1 = $(`[data-id="${at}"]`, el) || el, far = at1.getBoundingClientRect().top - el.getBoundingClientRect().top > el.closest('.panel').clientHeight * .6; go(far ? at1 : el, [at1]); }); // the question stays in sight unless its notes are long
      const m = $('[data-more]', w); if (m) m.onclick = () => { pick('new'); go($('#pq', box), []); };
    };
    const draw = () => {
      newsBox(); share();
      const done = P.all.filter(q => state(N, q.id).answer).length, news = P.all.filter(q => isNew(q.id)).length; $('[data-n]', box).textContent = got ? `${done} of ${P.all.length} answered.` : 'Loading the notes…';
      $('[data-qs]', box).textContent = news ? `Go to the questions (${news} new)` : 'Go to the questions'; $('[data-all]', box).hidden = !news;
      const f = $('[data-f]', box); f.innerHTML = Object.entries(F).map(([k, [n, t]]) => `<button data-k="${k}" class="${k === show ? 'on' : ''}" aria-pressed="${k === show}">${n} (${P.all.filter(q => t(q.id)).length})</button>`).join(''); $$('button', f).forEach(b => b.onclick = () => pick(b.dataset.k));
      $$('[data-g] span', box).forEach((s, i) => { const Q = P.groups[i].Q; s.textContent = !Q.length ? '' : `${Q.filter(q => state(N, q.id).answer).length} of ${Q.length} answered`; });
      $$('.pq', box).forEach(el => {
        const { L, answer, waiting } = state(N, el.dataset.q), n = L.filter(x => x.kind !== 'open').length, a = $('[data-a]', el), l = $('[data-l]', el);
        const nw = N.filter(x => x.q === el.dataset.q && fresh(x)), last = L.filter(x => x.kind !== 'open').at(-1);
        el.classList.toggle('done', !!answer); $('[data-t]', el).innerHTML = (answer ? '<i class="ok">Answered</i>' : '<i>Needs an answer</i>') + (nw.length ? `<i class="nw">${nw.some(x => x.kind === 'question') ? 'New question' : nw.some(x => x.kind === 'answer') ? 'New answer' : nw.length > 1 ? nw.length + ' new notes' : 'New note'} from ${esc([...new Set(nw.map(x => x.name))].join(' and '))}</i>` : '');
        a.innerHTML = answer ? `<p class="ans"><strong>Our answer:</strong> ${esc(answer.text)}<span>${esc(answer.name)}, ${esc(when(answer.t))}</span></p>` : waiting ? '<p class="note">Waiting for Claude</p>' : '';
        if (last && last !== answer && $('.talk', el).hidden) a.innerHTML += `<p class="last"><strong>Latest from ${esc(last.name)}:</strong> ${esc(last.text)}</p>`;
        $('[data-nt]', el).textContent = n ? $('.talk', el).hidden ? `Read the notes (${n})` : 'Hide the notes' : 'Answer or add a note';
        const lit = $('.pn.lit', l)?.dataset.id;
        l.innerHTML = L.map(x => `<div data-id="${esc(x.id)}" class="pn ${x.id === lit ? 'lit ' : ''}${x.uid === 'claude' ? 'ai' : ''}"><b>${esc(x.name)}</b> <span>${esc(when(x.t))}${KIND[x.kind] ? ' · ' + KIND[x.kind] : ''}</span>${NEW.has(x.id) || fresh(x) ? ' <i class="nw">New</i>' : ''}${x.kind === 'open' ? '' : `<p>${esc(x.text)}</p>`}${mark(x)}${x.uid === net.user?.uid ? `<button data-rm="${esc(x.id)}">Delete</button>` : ''}</div>`).join('') + (answer ? '<button class="btn plain wide" data-op>Open this question again</button>' : '');
        $$('[data-rm]', l).forEach(b => b.onclick = () => remove('Delete this note?', 'It disappears for everyone. This cannot be undone.', b.dataset.rm));
        const o = $('[data-op]', l); if (o) o.onclick = () => { o.disabled = true; send(el, 'open', 'Opened again').finally(() => o.disabled = false); };
      });
    };
    const send = async (el, kind, text) => {
      const er = $('.talk>.err', el); er.hidden = true;
      try { if (!await add(el.dataset.q, kind, text)) { er.textContent = 'Still sending. It is saved once you are back online, so keep the game open.'; er.hidden = false; } return true; } catch (e) { er.textContent = net.why(e); er.hidden = false; return false; }
    };
    // One question. Used for the plan's own and for those the admins add.
    const card = q => {
      const el = document.createElement('div'); el.className = 'pq'; el.id = 'pq-' + q.id; el.dataset.q = q.id;
      el.innerHTML = `<div class="tags" data-t></div><b>${esc(q.t)}</b>${q.tip.map(s => { if (!s.startsWith('! ')) return `<p>${line(s)}</p>`; const [f, t] = s.slice(2).split(' | '); return `<div class="snd" data-sound="${esc(f)}"><b>${esc(t || f)}</b><span></span></div>`; }).join('')}${q.by ? `<p class="note">Added by ${esc(q.by.name)}, ${esc(when(q.by.t))}</p>` : ''}<div data-a></div><div class="row">${secOf(q.sec) ? '<button class="btn" data-rd>Read about this</button>' : ''}<button class="btn" data-nt aria-expanded="false"></button>${q.by && q.by.uid === net.user?.uid ? '<button class="btn" data-dq>Delete question</button>' : ''}</div>
        <div class="talk" hidden><div data-l></div><textarea rows="3" maxlength="2000" aria-label="Your note" placeholder="Write a note or an answer"></textarea><div class="row"><button class="btn blue" data-k="note">Add note</button><button class="btn green" data-k="answer">Save as our answer</button><button class="btn" data-k="ask">Ask Claude</button></div><p class="err" hidden></p></div>`;
      const rd = $('[data-rd]', el); if (rd) rd.onclick = () => { const d = $('#pi-' + q.sec, box); from = el.id; $$('[data-ret]', box).forEach(r => r.hidden = !d.contains(r)); d.open = true; go(d); };
      $$('[data-sound]', el).forEach(s => sound(s, String(extra.key || '')));
      const dq = $('[data-dq]', el); if (dq) dq.onclick = () => remove('Delete this question?', 'The question and any notes under it disappear for everyone. This cannot be undone.', q.by.id);
      const id = q.id, t = $('textarea', el), talk = $('.talk', el), nt = $('[data-nt]', el); t.value = drafts[id] || ''; t.oninput = () => drafts[id] = t.value;
      const look = () => { const L = N.filter(n => n.q === id), nw = L.filter(fresh); if (talk.hidden || !nw.length) return; nw.forEach(n => NEW.add(n.id)); read(L); };
      const flip = () => { talk.hidden = !talk.hidden; nt.setAttribute('aria-expanded', !talk.hidden); }; if (drafts[id]) flip();
      el.look = () => { if (talk.hidden) flip(); look(); draw(); }; nt.onclick = () => { flip(); look(); draw(); }; talk.onfocusin = () => { const had = N.some(n => n.q === id && fresh(n)); look(); if (had) draw(); };
      const B = $$('[data-k]', el); B.forEach(b => b.onclick = async () => {
        const v = t.value.trim(); if (!v) { t.focus(); return; } look(); B.forEach(x => x.disabled = true); t.readOnly = true;
        if (await send(el, b.dataset.k, v)) { t.value = ''; delete drafts[id]; } B.forEach(x => x.disabled = false); t.readOnly = false;
      });
      return el;
    };
    // Puts every question in its group and keeps up with those added or deleted meanwhile, without touching the other cards.
    const sync = () => {
      const added = N.filter(n => n.kind === 'question').map(n => ({ id: n.q, sec: '', t: n.text, tip: [], by: n, g: n.g }));
      P.groups.forEach((g, i) => {
        g.Q = [...g.Q.filter(q => !q.by), ...added.filter(q => q.g === g.t || (g.t === IDEAS && !P.groups.some(x => x.t === q.g)))];
        const at = $$('.qs', box)[i], ids = g.Q.map(q => 'pq-' + q.id); [...at.children].forEach(c => ids.includes(c.id) || c.remove()); g.Q.forEach(q => $('#pq-' + q.id, at) || at.append(card(q)));
      });
      P.all = P.groups.flatMap(g => g.Q);
    };
    // Adding a question: from the button on top, or from the end of a group, which is then already chosen.
    const ask = i => G.ui.modal({
      title: 'Add a question', over: true, yes: 'Add it', no: () => G.ui.closeModal(),
      html: `<label class="f"><span>What do we need to figure out?</span><textarea id="aq" rows="3" maxlength="300" placeholder="Type your question or idea">${esc(drafts.new || '')}</textarea></label><label class="f"><span>Where does it belong?</span><select id="ag">${P.groups.map((g, j) => `<option value="${j}" ${j === i ? 'selected' : ''}>${esc(g.t)}</option>`).join('')}</select></label>`,
      wire: d => { const t = $('#aq', d); t.oninput = () => drafts.new = t.value; setTimeout(() => t.focus(), 50); },
      go: async (b, d) => {
        const t = $('#aq', d).value.trim(), g = P.groups[+$('#ag', d).value].t, id = 'own-' + [...crypto.getRandomValues(new Uint8Array(12))].map(x => (x % 36).toString(36)).join(''); if (!t) return G.ui.modalError('Type your question first.');
        b.disabled = true; try { await add(id, 'question', t, g); } catch (e) { b.disabled = false; return G.ui.modalError(net.why(e)); }
        delete drafts.new; G.ui.closeModal(); if (!box.isConnected) return; pick('all'); const el = $('#pq-' + id, box); if (el) go(el);
      },
    });
    $$('[data-add]', box).forEach(b => b.onclick = () => ask(+b.dataset.add));

    $('[data-cp]', box).onclick = async () => {
      const text = P.groups.map(g => g.t.toUpperCase() + '\n\n' + g.Q.map(q => { const { L, answer } = state(N, q.id); return `${q.t}\n${answer ? 'Our answer: ' + answer.text : 'Not answered yet'}${L.map(n => `\n- ${n.name}, ${when(n.t)}${KIND[n.kind] ? ' (' + KIND[n.kind] + ')' : ''}: ${n.text}`).join('')}`; }).join('\n\n')).join('\n\n\n');
      try { await navigator.clipboard.writeText(text); G.toast('Copied', 'Paste it anywhere', 'flag'); } catch (e) { G.toast('Could not copy', 'Your browser did not allow it', 'flag'); }
    };
    sync(); draw();
    const offR = reads().onSnapshot(s => { if (!box.isConnected) return offR(); if (!R && s.metadata.fromCache) return; R = s.docs.map(d => { const v = d.data(); return { uid: d.id, name: G.cleanName(v.name), seen: v.seen || {} }; }); draw(); }, () => { }), offN = col().orderBy('at').limitToLast(1000).onSnapshot({ includeMetadataChanges: true }, s => {
      if (!box.isConnected) { off(); return; }
      if (got ? !s.docChanges().length : s.metadata.fromCache) return; got = true; // the first list has to be the server's, not what this device remembers
      N = pull(s); sync(); draw();
    }, e => { if (box.isConnected) $('[data-n]', box).textContent = 'The notes could not be loaded. ' + net.why(e); });
    const off = stop = () => { offN(); offR(); };
    for (const ms of [5000, 15000, 30000]) setTimeout(() => { if (!got && stop === off && box.isConnected) net.revive(); }, ms); // the notes haven't come: dial again
  };
})();
