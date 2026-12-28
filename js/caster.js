// The commentator. Watches matches, drills, courses and medal ceremonies, and picks lines from js/lines.js. The voices are recordings in voice/.
// One line plays at a time. Each line has a weight: 1 chatter during a rally, 2 power-ups and mishaps, 3 how the rally ended, 4 the score, 5 the result.
// A heavier line can cut off chatter. Anything else waits its turn, and is dropped if it is no longer news when its turn comes.
//
// Not out for players yet: while caster.live is false it only speaks in a test game (play.trial in js/play.js), which an admin starts from the
// Commentating tab, and nobody else downloads the voices. Setting live to true turns it on for everyone and brings back its settings.
(() => {
  const set = () => G.S.set, had = {};
  // Whose voice is calling: a test game has its own, other games use the player's setting.
  const who = () => view?.o.trial ? view.o.trial.voice : caster.live ? set().caster : 'off', on = () => who() !== 'off' && set().voice > 0;
  let view = null, st = null, queue = [], now = null, asked = null;
  const clips = {}, getting = {}; let want = [];
  // Two announcers: the first calls the points, the score and the result. The second has the lines between, the power-ups and the f_ lines.
  const HERS = new Set(['rally', 'rally2', 'lob', 'perfect', 'dink', 'whiff', 'trip', 'slip', 'hot', 'hit', 'back', 'runyou', 'runthem', 'marks', 'crash', 'half', 'boost']);
  const ids = id => id === 'duo' ? G.DUO : G.CUTS[id] ? [id] : [], have = id => ids(id).length > 0 && ids(id).every(i => clips[i]), side = cue => +(cue.startsWith('f_') || cue.startsWith('p_') || HERS.has(cue)), voiceOf = (id, cue) => id === 'duo' ? G.DUO[side(cue)] : id;
  // ---------- the recording ----------
  // Fetched the first time it is needed (about 1.5 MB a voice). Only the voices in use stay in memory. If that fails, the game goes on without a commentator and tries again at the next game.
  const load = (id = on() ? who() : 'off') => {
    if (!ids(id).length) return Promise.resolve(); want = ids(id); for (const k in clips) if (!want.includes(k)) delete clips[k];
    return Promise.all(want.map(i => clips[i] ? 0 : getting[i] = getting[i] || fetch('voice/' + i + '.mp3?v=' + G.CUTS[i].v).then(r => { if (!r.ok) throw Error(i); return r.arrayBuffer(); }).then(G.decodeVoice).then(b => { if (want.includes(i)) clips[i] = b; }).catch(() => { }).finally(() => { delete getting[i]; })));
  };
  // Goes through a cue's lines in a shuffled order, so the same one never comes twice in a row.
  const choose = cue => { const n = G.LINES[cue]?.length; if (!n) return -1; const h = had[cue] = had[cue] || { left: [], last: -1 }; if (!h.left.length) { h.left = [...Array(n).keys()].sort(() => Math.random() - .5); if (n > 1 && h.left[0] === h.last) h.left.push(h.left.shift()); } return h.last = h.left.shift(); };
  const ready = () => on() && have(who());
  const hush = () => { queue = []; if (now) G.voiceStop(); now = null; };
  const start = (q, id = who()) => { const words = [], t = q.cues.map(c => { const v = voiceOf(id, c), i = choose(c), b = G.CUTS[v].at[c]?.[i]; if (b) words.push(G.LINES[c][i]); return b && [...b, clips[v]]; }).filter(Boolean); if (!t.length) return; const len = G.voicePlay(t); if (len) { now = { w: q.w, end: performance.now() + len * 1000 }; caster.last = q.cues.join(' '); caster.log?.push(caster.last); return words.join(' '); } };
  // cue: one name from G.LINES, or several to say in a row. wait: how many seconds it stays worth saying.
  const say = (cue, w = 1, wait = .3) => { if (!on() || !view) return; queue.push({ cues: [].concat(cue), w, till: st.t + wait }); };
  const step = dt => {
    st.t += dt; st.chat -= dt; queue = queue.filter(q => q.till >= st.t); if (now && performance.now() > now.end) now = null; if (!queue.length || !ready()) return;
    const q = queue.reduce((a, b) => b.w > a.w ? b : a); if (now) { if (now.w > 2 || q.w < 3) return; G.voiceStop(); } queue.splice(queue.indexOf(q), 1); start(q);
  };
  // Chatter during play: only now and then, so it stays fun.
  const chat = (cue, odds = 1, w = 1) => { if (st.chat > 0 || Math.random() > odds) return; st.chat = 4; say(cue, w, .4); };
  // With two announcers, the second one often adds a word after a big moment.
  const add = (cue, odds, wait = 2) => { if (who() === 'duo' && Math.random() < odds) say(cue, 3, wait); };

  // ---------- the crowd ----------
  // They murmur all game, louder as a rally goes on, and cheer, clap or groan at what happens. Under the same switch as the commentator, but they also play when the voice is off.
  const packed = () => !!view && (!!view.o.trial || caster.live), roar = (name, vol) => { if (packed()) { G.crowd?.(name, vol); caster.crowdLog?.push(name); } };
  const murmur = () => { if (packed()) G.crowdBed?.(+(1 + Math.min(1.2, (st.live || 0) * .08) + (st.tense ? .5 : 0)).toFixed(2)); };
  function fans(v, e) {
    const m = v.m, my = v.vs < 0 ? 1 : 0, two = !!v.p2 && v.p2.team !== v.me?.team;
    if (e.e === 'hit') { st.live = e.kind === 'serve' ? 0 : (st.live || 0) + 1; if (['slam', 'trick', 'dive'].includes(e.kind)) roar('mid', .5); }
    if (e.e === 'point') {
      st.live = 0; if (v.o.drill || e.team < 0 || m.over) return; const why = e.why.split(' · ')[0], ours = two || e.team === my;
      if (e.shots > 9) roar('big', .8); else if (why === 'Ace!' || why === 'Winner!' || why === 'Double bounce') roar(ours ? 'mid' : 'clap', ours ? .9 : .7); else roar(ours ? 'clap' : 'aww', .7);
    }
    if (e.e === 'ready' && !v.o.drill) { const was = st.tense; st.tense = nearly(m); if (st.tense && !was) roar('clap', .6); }
    if (e.e === 'over') { st.live = 0; st.tense = false; if (v.o.drill) return; const won = two || e.team === my; roar(won ? 'big' : 'clap', won ? 1.1 : 1); }
  }

  // ---------- matches and drills ----------
  const HOW = { 'Ace!': 'ace', 'Into the net': 'net', 'Short': 'short', 'Out': 'out', 'Serve in the kitchen': 'servekitchen', 'Serve out': 'serveout', 'Winner!': 'winner', 'Double bounce': 'winner', 'Kitchen volley': 'kitchen', 'Must bounce first': 'bounce' };
  // One team is a single point from winning. With side out scoring only the serving side can score.
  const nearly = m => { const [a, b] = m.score, top = Math.max(a, b), lead = a > b ? 0 : 1; return top >= m.to - 1 && a !== b && (m.scoring !== 'side' || m.serving === lead); };
  const score = m => { const a = m.score[m.serving], b = m.score[1 - m.serving], n = Math.max(a, b); if (n > 21) return null; if (m.doubles && m.scoring === 'side') return ['a_' + a, 'a_' + b, 'b_' + m.serverNo]; return a === b ? ['t_' + a] : ['a_' + a, 'b_' + b]; };
  function match(v, e) {
    const m = v.m, my = v.vs < 0 ? 1 : 0, two = !!v.p2 && v.p2.team !== v.me?.team, drill = v.o.drill, mine = e.p && (e.p === v.me || e.p === v.p2);
    switch (e.e) {
      case 'hit':
        if (e.kind === 'serve') { st.shots = 1; return; } st.shots++; if (drill) return;
        if (e.kind === 'slam' || e.kind === 'trick' || e.kind === 'dive') chat(e.kind, .9, 2); else if (st.shots === 9) chat('rally'); else if (st.shots === 17) chat('rally2'); else if (e.kind === 'smash') chat('smash', .6); else if (e.kind === 'lob') chat('lob', .2); else if (mine && e.q > .82) chat(e.kind === 'dink' ? 'dink' : 'perfect', .2); break;
      case 'point': {
        if (drill) return; queue = queue.filter(q => q.w > 2); if (e.team < 0) { say('replay', 3, 1); return; }
        const parts = e.why.split(' · '), cue = HOW[parts[0]], long = e.shots > 9 && cue !== 'kitchen' && cue !== 'bounce', side = parts.includes('side out'), gap = m.score[my] - m.score[1 - my];
        if (cue) { say(long ? 'long' : cue, 3, 1); if (!m.over && (parts.length < 2 || !parts[1])) add(long || cue === 'winner' || cue === 'ace' ? 'f_yay' : 'f_aww', long ? .8 : .45); } if (parts.includes('double')) say('double', 3, 3); if (parts.includes('second server')) say('second', 3, 2.5); else if (side && !long) say('sideout', 3, 2);
        st.call = e.scored || side || parts.includes('second server'); if (!e.scored || m.over) return;
        st.run = st.runOf === e.team ? st.run + 1 : 1; st.runOf = e.team; st.worst = Math.max(st.worst, Math.abs(gap)); st.extra = '';
        if (gap === 0) { if (st.worst >= 4) st.extra = 'back'; st.worst = 0; } else if (st.run === 4 && !two) st.extra = e.team === my ? 'runyou' : 'runthem'; break;
      }
      case 'ready': {
        if (drill || !st.call) return; st.call = false; const s = score(m), near = nearly(m); if (s) say(s, 4, 2.5); if (near) { say('gamepoint', 3, 4); add('f_tense', .5, 6); } else if (st.extra) say(st.extra, 3, 4); st.extra = ''; break;
      }
      case 'whiff': if (!drill) chat('whiff', .7); break;
      case 'power': if (!drill) say('p_' + e.kind, 2, .8); break;
      case 'trip': case 'bump': if (mine) chat('trip', .8, 2); break;
      case 'slip': chat('slip', .9, 2); break; case 'burn': if (mine) chat('hot', .8, 2); break;
      case 'deflect': if (e.play) chat('hit', .8, 2); break;
      case 'over': {
        if (drill) return; queue = queue.filter(q => q.w === 3 && q.till - st.t <= 1); const gap = Math.abs(m.score[0] - m.score[1]), won = e.team === my;
        say(two ? 'over' : won ? gap >= m.to - 1 ? 'winbig' : gap <= 2 ? 'winclose' : 'win' : 'lose', 5, 4); add('f_end', 1, 9); break;
      }
    }
  }
  const drill = v => { const d = v.dr; if (d.score - st.was === 3) { chat('bull', 1, 2); roar('mid', .6); } st.was = d.score; if (d.t <= 10 && !st.ten) { st.ten = 1; say('ten', 3, 1); } if (d.t <= .1 && !st.done) { st.done = 1; say('time', 5, 2); roar('clap', 1); } };

  // ---------- obstacle courses ----------
  function course(v) {
    const me = v.me, L = v.L, far = me.d / L.len, rank = v.rank, others = v.run.length > 1; if (v.count > 0) return;
    if (me.done) { if (!st.done) { st.done = 1; queue = []; roar(v.medal ? 'big' : 'clap', 1); say(['finish', 'bronze', 'silver', 'gold'][v.medal || 0], 5, 3); } return; }
    if (me.stun > (st.stun || 0)) chat('crash', .7, 2); st.stun = me.stun; if (me.boost > (st.boost || 0)) chat('boost', .7); st.boost = me.boost;
    // A change of place counts once it has held for a moment, and not in the bunched-up start.
    if (rank !== st.rank) { st.rank = rank; st.held = st.t; } if (others && far > .1 && st.t - st.held > .8 && st.told !== rank) { const was = st.told; st.told = rank; if (rank === 1) { chat('lead', 1, 2); roar('mid', .7); } else if (was === 1) chat('passed', 1, 2); }
    if (far > .5 && !st.half) { st.half = 1; chat('half'); } if (far > .84 && !st.last) { st.last = 1; say('stretch', 3, 2); }
  }

  // ---------- what the game calls ----------
  const caster = G.caster = {
    live: false, load, last: '', who,
    // Called every frame by the view on screen, with what just happened in a match. The first call opens the show.
    watch(v, dt, events) {
      if (v.o.demo) return;
      if (view !== v) {
        hush(); view = v; st = { t: 0, chat: 2, shots: 0, run: 0, runOf: -1, worst: 0, was: 0, told: 0, extra: '' }; load(); if (packed()) G.crowdLoad?.().then(() => { if (view === v && st.t < 4) roar(v.pc ? 'big' : 'mid', .7); });
        if (v.pc) say('podium', 3, 3); else if (v.o.drill) say('drill', 3, 5); else if (v.L) { say('w_' + v.w.id, 4, 1.5); } else if (v.o.song === 'final') say('final', 4, 6); else { say(v.o.custom ? 'hello' : 'w_' + v.o.world.id, 4, 6); }
      }
      if (events) for (const e of events) { match(v, e); fans(v, e); } murmur(); if (v.L) course(v); if (v.dr) drill(v); if (v.pc && v.t0 > 4 && !st.done) { st.done = 1; say('champion', 5, 3); roar('big', 1.1); } step(dt);
    },
    // The view is gone. A new one may already have taken over.
    leave(v) { if (view === v) { hush(); G.crowdBed?.(0); view = st = null; } },
    // Settings and the pause menu: change the voice, then hear it. In a test game the change is only for that test.
    pick(id) { hush(); if (view?.o.trial) view.o.trial.voice = id; else { set().caster = id; G.save(); } G.volume(); return id === 'off' ? Promise.resolve() : caster.sample(); },
    quiet() { hush(); },
    sample() { return load().then(() => { if (ready()) { hush(); start({ cues: ['hello'], w: 5 }); } }); },
    // The Commentating tab: says one line in any voice and returns its words, or '' if the voice didn't load. Stays quiet if el is gone or another voice was picked by then.
    hear(id, cues, el) { const me = asked = {}; hush(); return load(id).then(() => { if (asked !== me || !el.isConnected) return null; if (!have(id)) return ''; hush(); return start({ cues: [].concat(cues), w: 5 }, id) || ''; }); },
    // The opening show: says one line now. Returns its words, which announcer has it (0 or 1), and how long it takes. Without sound the words still get time to be read.
    tell(cue, id = 'duo') { hush(); const text = have(id) && set().voice > 0 && start({ cues: [cue], w: 5 }, id); return { text: text || G.LINES[cue][Math.max(0, choose(cue))], who: side(cue), len: text ? (now.end - performance.now()) / 1000 : 1.2 + G.LINES[cue][0].length * .05 }; },
  };

  // What the announcers say in the opening show, from the player's own numbers. s: the save. form is their latest results, newest first, such as 'wwl'.
  G.showLines = s => {
    const n = s.stats, form = s.form || '', run = form.match(/^w*/)[0].length, lost = form.match(/^l*/)[0].length, wins = n.wins || 0, L = [], top = [100, 50, 25, 10].find(k => wins >= k);
    if (!n.played) L.push('f_first'); else if (run > 1) L.push('f_run' + Math.min(6, run)); else if (lost > 1) L.push('f_lost2'); else if (lost) L.push('f_lost');
    if (Object.values(s.cups || {}).some(c => c.gold)) L.push('f_gold'); if (top) L.push('f_win' + top); if (n.longRally > 20) L.push('f_rally'); if (n.aces >= 10) L.push('f_aces');
    if (!L.length) L.push('f_new'); const good = run > 1 || L.some(k => /gold|win|rally|aces/.test(k)); return ['m_open', 'f_open', 'm_ask', ...L.slice(0, 2), good ? 'm_wow' : 'm_kind', 'f_foe', 'm_go'];
  };
})();
