// The Plan page on the Admin screen: the app plan on top, and below it the questions to settle, grouped, with a place
// for notes and an answer under each one. None of the plan's text is in this file, because this repository is public.
// It is read from plan/current in the database, and notes from plannotes. Only admins can read either (firestore.rules).
//
// plan/current has two text fields. info: "# id | Title" starts a section, "## " a smaller heading, "- " a bullet,
// "| a | b |" a table row (the first one is the heading), anything else is a paragraph. questions: "= Name" starts a
// group, "? id | section id | Question" a question, and the line after it is the suggestion. Both allow **bold** and
// [words](https://address). Changing a question's id detaches its notes.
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
    for (const s of String(d.info || '').split('\n')) if (s.startsWith('# ')) { const [id, t] = s.slice(2).split(' | '); secs.push({ id, t, L: [] }); } else secs.at(-1)?.L.push(s);
    for (const s of String(d.questions || '').split('\n')) {
      if (s.startsWith('= ')) groups.push({ t: s.slice(2), Q: [] });
      else if (s.startsWith('? ')) { const [id, sec, t] = s.slice(2).split(' | '); groups.at(-1).Q.push(q = { id, sec, t, tip: '' }); }
      else if (q && s.trim()) q.tip += (q.tip ? ' ' : '') + s.trim();
    }
    return { secs, groups, all: groups.flatMap(g => g.Q) };
  };

  // ---------- notes ----------
  // Notes are only ever added or taken back by whoever wrote them. A question's answer is its newest note of the kind
  // 'answer', unless a newer 'open' note opened the question again. 'ask' marks a note meant for Claude.
  const col = () => net.db.collection('plannotes');
  const add = (q, kind, text) => { const go = col().add({ q, kind, text, name: G.cleanName(G.S.name), uid: net.user.uid, at: firebase.firestore.FieldValue.serverTimestamp() }); return Promise.race([go.then(() => true), new Promise(r => setTimeout(r, 12000, false))]); };
  const when = t => new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  const state = (N, id) => { const L = N.filter(n => n.q === id), last = L.filter(n => n.kind === 'answer' || n.kind === 'open').at(-1), ask = L.filter(n => n.kind === 'ask').at(-1); return { L, answer: last?.kind === 'answer' ? last : null, waiting: !!ask && !L.slice(L.indexOf(ask)).some(n => n.uid === 'claude') }; };
  const KIND = { answer: 'Answer', ask: 'For Claude', open: 'Opened again' };

  G.planTab = async box => {
    stop?.(); stop = null;
    const doc = await net.db.doc('plan/current').get({ source: 'server' }); if (!box.isConnected) return;
    if (!doc.exists) { box.innerHTML = '<p>The plan hasn’t been added yet.</p>'; return; }
    const P = parse(doc.data()), secOf = id => P.secs.find(s => s.id === id), about = id => P.all.filter(q => q.sec === id); let N = [], from = '';
    box.innerHTML = `<div class="plan"><p>The information is on top and the questions are at the bottom. Tap a heading to open it.</p><button class="btn blue wide" data-qs>Go to the questions</button>
      ${P.secs.map(s => `<details id="pi-${esc(s.id)}"><summary>${esc(s.t)}</summary><div class="body"><button class="btn wide" data-ret hidden>Back to the question</button>${blocks(s.L)}${about(s.id).length ? `<button class="btn plain wide" data-ab="${esc(s.id)}">${about(s.id).length === 1 ? 'See the question' : `See the ${about(s.id).length} questions`} about this</button>` : ''}</div></details>`).join('')}
      <h3 id="pq">Questions to settle</h3><p><b data-n></b> Everyone who is an admin sees the same notes, and new ones show up by themselves.</p><p class="note">Ask Claude marks a note as a question for Claude. Claude doesn’t get an alert, so say “check our notes” in the project chat too.</p>
      ${P.groups.map(g => `<h4>${esc(g.t)}</h4>${g.Q.map(q => `<div class="pq" id="pq-${esc(q.id)}" data-q="${esc(q.id)}"><b>${esc(q.t)}</b>${q.tip ? `<p>${line(q.tip)}</p>` : ''}<div data-a></div><div class="row">${secOf(q.sec) ? `<button class="btn" data-rd="${esc(q.sec)}">Read about this</button>` : ''}<button class="btn" data-nt aria-expanded="false"></button></div>
        <div class="talk" hidden><div data-l></div><textarea rows="3" maxlength="2000" aria-label="Your note" placeholder="Write a note or an answer"></textarea><div class="row"><button class="btn blue" data-k="note">Add note</button><button class="btn green" data-k="answer">Save as our answer</button><button class="btn" data-k="ask">Ask Claude</button></div><p class="err" hidden></p></div></div>`).join('')}`).join('')}
      <button class="btn plain wide" data-cp>Copy all questions and notes</button></div>`;
    const go = (el, mark = [el]) => { $$('.lit', box).forEach(e => e.classList.remove('lit')); mark.forEach(e => e.classList.add('lit')); el.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); };
    $('[data-qs]', box).onclick = () => go($('#pq', box), []);
    $$('[data-rd]', box).forEach(b => b.onclick = () => { const d = $('#pi-' + b.dataset.rd, box); from = b.closest('.pq').id; $$('[data-ret]', box).forEach(r => r.hidden = !d.contains(r)); d.open = true; go(d); });
    $$('[data-ret]', box).forEach(b => b.onclick = () => { b.hidden = true; go($('#' + from, box)); });
    $$('[data-ab]', box).forEach(b => b.onclick = () => { const L = about(b.dataset.ab).map(q => $('#pq-' + q.id, box)); go(L[0], L); });

    const draw = () => {
      const done = P.all.filter(q => state(N, q.id).answer).length; $('[data-n]', box).textContent = `${done} of ${P.all.length} answered.`;
      $$('.pq', box).forEach(el => {
        const { L, answer, waiting } = state(N, el.dataset.q), n = L.filter(x => x.kind !== 'open').length, a = $('[data-a]', el), l = $('[data-l]', el);
        el.classList.toggle('done', !!answer);
        a.innerHTML = answer ? `<p class="ans"><strong>Our answer:</strong> ${esc(answer.text)}<span>${esc(answer.name)}, ${esc(when(answer.t))}</span></p>` : waiting ? '<p class="note">Waiting for Claude</p>' : '';
        $('[data-nt]', el).textContent = n ? `Notes (${n})` : 'Answer or add a note';
        l.innerHTML = L.map(x => `<div class="pn ${x.uid === 'claude' ? 'ai' : ''}"><b>${esc(x.name)}</b> <span>${esc(when(x.t))}${KIND[x.kind] ? ' · ' + KIND[x.kind] : ''}</span>${x.kind === 'open' ? '' : `<p>${esc(x.text)}</p>`}${x.uid === net.user?.uid ? `<button data-rm="${esc(x.id)}">Delete</button>` : ''}</div>`).join('') + (answer ? '<button class="btn plain wide" data-op>Open this question again</button>' : '');
        $$('[data-rm]', l).forEach(b => b.onclick = () => G.ui.modal({ title: 'Delete this note?', text: 'It disappears for everyone. This cannot be undone.', yes: 'Delete', red: true, over: true, no: () => G.ui.closeModal(), go: async y => { y.disabled = true; try { await col().doc(b.dataset.rm).delete(); G.ui.closeModal(); } catch (e) { y.disabled = false; G.ui.modalError(net.why(e)); } } }));
        const o = $('[data-op]', l); if (o) o.onclick = () => { o.disabled = true; send(el, 'open', 'Opened again').finally(() => o.disabled = false); };
      });
    };
    const send = async (el, kind, text) => {
      const er = $('.talk>.err', el); er.hidden = true;
      try { if (!await add(el.dataset.q, kind, text)) { er.textContent = 'Still sending. It is saved once you are back online, so keep the game open.'; er.hidden = false; } return true; } catch (e) { er.textContent = net.why(e); er.hidden = false; return false; }
    };
    $$('.pq', box).forEach(el => {
      const id = el.dataset.q, t = $('textarea', el), talk = $('.talk', el), nt = $('[data-nt]', el); t.value = drafts[id] || ''; t.oninput = () => drafts[id] = t.value;
      nt.onclick = () => { talk.hidden = !talk.hidden; nt.setAttribute('aria-expanded', !talk.hidden); }; if (drafts[id]) nt.onclick();
      const B = $$('[data-k]', el); B.forEach(b => b.onclick = async () => {
        const v = t.value.trim(); if (!v) { t.focus(); return; } B.forEach(x => x.disabled = true); t.readOnly = true;
        if (await send(el, b.dataset.k, v)) { t.value = ''; delete drafts[id]; } B.forEach(x => x.disabled = false); t.readOnly = false;
      });
    });
    $('[data-cp]', box).onclick = async () => {
      const text = P.groups.map(g => g.t.toUpperCase() + '\n\n' + g.Q.map(q => { const { L, answer } = state(N, q.id); return `${q.t}\n${answer ? 'Our answer: ' + answer.text : 'Not answered yet'}${L.map(n => `\n- ${n.name}, ${when(n.t)}${KIND[n.kind] ? ' (' + KIND[n.kind] + ')' : ''}: ${n.text}`).join('')}`; }).join('\n\n')).join('\n\n\n');
      try { await navigator.clipboard.writeText(text); G.toast('Copied', 'Paste it anywhere', 'flag'); } catch (e) { G.toast('Could not copy', 'Your browser did not allow it', 'flag'); }
    };
    draw();
    const off = stop = col().orderBy('at').limitToLast(1000).onSnapshot(s => {
      if (!box.isConnected) { off(); return; }
      N = s.docs.map(d => { const v = d.data({ serverTimestamps: 'estimate' }); return { id: d.id, ...v, name: v.uid === 'claude' ? 'Claude' : G.cleanName(v.name), t: v.at?.toMillis?.() || Date.now() }; }); draw();
    }, e => { if (box.isConnected) $('[data-n]', box).textContent = 'The notes could not be loaded. ' + net.why(e); });
  };
})();
