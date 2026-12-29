// Training: a checklist that takes a new player or a tester around the whole game. Most tasks tick themselves
// when the game sees them happen. Results go to the player's own note in Firebase, which only they and an admin can read.
// Also here: error notes, and the admin's testing mode. The task list is shared with guide.html.
(() => {
  // Words between stars are buttons or labels, shown in bold. hand: the player ticks it. opt: not needed to finish.
  const GROUPS = [['start', 'Get started'], ['world', 'Around the worlds'], ['yours', 'Make it yours'], ['online', 'Play online'], ['eye', 'Look and listen']];
  const TASKS = [
    { id: 'player', g: 'start', t: 'Make your player', want: 'Your name is in the title and your player looks how you made them.', steps: ['Open the game, tap *Play* and scroll to your age.', 'Tap *Create account* or *Play as guest*. Players under 13 go straight on.', 'Type or pick a player name. Use one the person running the test will know.', 'Pick a gender, body, hair and clothes, then tap *Done*.'] },
    { id: 'match', g: 'start', t: 'Play your first match', want: 'The score goes up after each rally, and a result screen shows at the end.', steps: ['On the main menu, tap *Career*, then *Sunny Shores*, then *Opening match*.', 'To serve, hold *Swing* (Space on a keyboard) and let go while the marker is in the green.', 'Play until someone wins. It counts even if you lose.'] },
    { id: 'shots', g: 'start', t: 'Hit a dink and a lob', want: 'A dink drops softly over the net. A lob goes high.', steps: ['Start any match.', 'As the ball reaches you, tap *Dink* (K on a keyboard).', 'On another ball, tap *Lob* (L on a keyboard).', 'Finish the match so it counts.'] },
    { id: 'aim', g: 'start', t: 'Hit to the left and to the right', want: 'The ball goes to the side you hold, where the bright ring shows.', steps: ['Start any match.', 'As the ball comes to you, hold the stick or an arrow key to the left, then tap *Swing*.', 'On another ball, hold right as you swing.', 'Finish the match so it counts.'] },
    { id: 'moves', g: 'start', t: 'Jump, dive or hit a trick shot', want: 'Your player leaps, dives or hits it between their legs, and the ball goes back over the net.', steps: ['Start any match and watch the *Jump* button (I on a keyboard).', 'When it glows and says *Fire slam*, *Dive* or *Trick shot*, tap it right away.', 'High balls give a fire slam, balls out of reach give a dive, and low balls while you run back or wide give a trick shot.', 'Finish the match so it counts.'] },
    { id: 'steer', g: 'start', t: 'Do all the running yourself', want: 'During a rally your player only moves when you steer.', steps: ['On the main menu, tap *Settings*. Under *Run assist*, tap *Off*.', 'Play a match to the end, steering with the stick or the arrow keys.', 'Turn *Run assist* back *On* in Settings if you liked the helper.'] },
    { id: 'drill', g: 'start', t: 'Try target practice', want: 'You score when the ball lands on a target, and the game stops when time runs out.', steps: ['On the main menu, tap *Practice*, then *Target practice*.', 'Hold the stick or an arrow key left or right as you swing, to pick the side with a target.', 'Play until the time runs out.'] },
    { id: 'power', g: 'world', t: 'Use a power-up', want: 'You see the name of the power-up and something happens on the court.', steps: ['Go to *Multiplayer* and set Rules to *Quick*.', 'Scroll down and tap *Quick match*.', 'Run through a floating bubble on the court to pick it up.', 'Tap the power-up button (E on a keyboard), then finish the match.'] },
    { id: 'course', g: 'world', t: 'Finish an obstacle course', want: 'You reach the finish line and see your time.', steps: ['On the main menu, tap *Obstacle courses* and pick *Sunny Shores*.', 'Jump the hurdles, slide under the bars and smash the crates.', 'Reach the finish line.'] },
    { id: 'quest', g: 'world', t: 'Finish an adventure quest', want: 'A message says the quest is complete.', steps: ['On the main menu, tap *Adventure* and pick *Sunny Shores*.', 'Walk to a person with a yellow marker over their head and tap *Talk* (K on a keyboard).', 'Tap *Let’s go* and do what they ask.'] },
    { id: 'cup', g: 'world', t: 'Play in a tournament', want: 'The bracket shows your result after the match.', steps: ['On the main menu, tap *Tournaments*, then *Backyard Bronze Open*.', 'Tap the button to play your quarter-final.', 'Finish that match. You can stop there or keep going.'] },
    { id: 'official', g: 'world', t: 'Start a match with Official rules', want: 'The line under the score says first to 11.', steps: ['On the main menu, tap *Career*, then *Sunny Shores*.', 'Set Rules to *Official* and start the *Opening match*.', 'Look under the score. You can then pause and leave.', 'Set Rules back to *Quick* if you like shorter games.'] },
    { id: 'outfit', g: 'yours', t: 'Change your outfit', want: 'Your player is wearing it, in the Locker and in a match.', steps: ['On the main menu, tap *Locker*, then *Outfits*.', 'Tap *Tracksuit* or *Hawaiian shirt*. Both are free.'] },
    { id: 'paddle', g: 'yours', t: 'Design your paddle', want: 'Your player holds the paddle you designed, in the Locker and in a match.', steps: ['On the main menu, tap *Locker*, then *Paddles*.', 'Tap *My design*.', 'Pick a pattern, an insignia and colors.'] },
    { id: 'dance', g: 'yours', t: 'Pick a victory dance', want: 'Your player does the dance in the Locker, and again when you win a match.', steps: ['On the main menu, tap *Locker*, then *Dances*.', 'Tap a dance to watch it. Four are free, and the rest cost coins.', 'Tap *Use* or the price to make it yours.'] },
    { id: 'skill', g: 'yours', t: 'Spend a skill point', want: 'The bar for that skill grows.', steps: ['Play until you reach level 2. One or two matches is enough.', 'On the main menu, tap the *Level* button at the top.', 'Tap *+1* next to a skill.'] },
    { id: 'scores', g: 'yours', t: 'Check the high scores', want: 'Your name is on the list for today.', steps: ['On the main menu, tap *High scores*.', 'Tap *Today* and look for your name.'] },
    { id: 'account', g: 'yours', opt: 1, t: 'Create an account or sign in', want: 'Your name shows next to the user icon, and your progress is still there.', steps: ['On the main menu, tap *Sign in* at the top.', 'Tap *Create account* and type an email and a password. Accounts are for players 13 and over.'] },
    { id: 'online', g: 'online', t: 'Find a friend online', want: 'Your friend’s name is in the list.', steps: ['Ask a friend to open the game on their own phone or computer and stay on the main menu.', 'On your main menu, tap *Who’s online*.', 'Look for their player name. It can take a few seconds.'] },
    { id: 'challenge', g: 'online', t: 'Challenge a friend to a match', want: 'You both see the same match, and it stays smooth.', steps: ['Tap *Who’s online*, then your friend’s name.', 'Choose *Pickleball match* and a world, then tap *Send challenge*.', 'Your friend taps *Accept* within 45 seconds.', 'Play the match to the end.'] },
    { id: 'race', g: 'online', t: 'Race or aim against a friend', want: 'You both see who won.', steps: ['Tap *Who’s online*, then your friend’s name.', 'Choose *Obstacle course* or *Target practice*, then tap *Send challenge*.', 'Your friend taps *Accept*. Both of you finish the game.'] },
    { id: 'code', g: 'online', t: 'Play with a game code', want: 'The match starts by itself when your friend joins.', steps: ['On the main menu, tap *Multiplayer*, then *Make a game*.', 'Tell your friend the 5-character code.', 'Your friend taps *Multiplayer*, then *Join with a code*, types it and taps *Join*.', 'Play the match to the end.'] },
    { id: 'group', g: 'online', opt: 1, t: 'Play with 3 or 4 people', want: 'Everyone is in the same game.', steps: ['Everyone opens the game on their own device.', 'One person taps *Who’s online* and then a friend’s name.', 'Under *Add more players*, tap the others, then *Send challenge*.', 'Everyone accepts and plays to the end.'] },
    { id: 'sound', g: 'eye', hand: 1, t: 'Listen to the sound', want: 'You hear music, and a sound when the ball is hit.', steps: ['Turn your volume up and play part of a match.', 'In *Settings*, move the *Music* and *Sound effects* sliders and check that they change.', 'If it all sounds right, tap *It works* on this task in Training.'] },
    { id: 'screen', g: 'eye', hand: 1, t: 'Check that everything fits', want: 'No button or word is cut off or hidden.', steps: ['On a phone, turn it sideways and back on the main menu and in a match.', 'On a computer, make the window smaller and bigger.', 'If it all fits, tap *It works* on this task in Training.'] },
    { id: 'back', g: 'eye', t: 'Close the game and come back', want: 'Your player, coins and training are all still there.', steps: ['Finish at least one other task first.', 'Close the game completely.', 'Open it again on the same device.'] },
  ];
  const PROBLEMS = [['stuck', 'It didn’t start, or got stuck'], ['lost', 'I couldn’t find it'], ['unclear', 'The steps weren’t clear'], ['looks', 'It looked or sounded wrong'], ['slow', 'It was slow or jumpy'], ['connect', 'It wouldn’t connect'], ['alone', 'I had nobody to play with']];
  const bold = (s, esc = x => x) => esc(s).replace(/\*(.+?)\*/g, '<b>$1</b>');
  const TR = { GROUPS, TASKS, PROBLEMS, bold }; if (typeof window !== 'undefined') window.TRAINING = TR; if (typeof G === 'undefined' || !G.S) return;

  // ---------- the player's own checklist ----------
  const S = G.S, net = G.net, T = G.train = TR, device = () => G.input?.touch ? 'phone' : 'computer';
  // Players under 13 have no account, high scores or online play, so those tasks are left out for them.
  T.list = () => G.kid() ? TASKS.filter(t => t.g !== 'online' && !['account', 'scores'].includes(t.id)) : TASKS; const need = () => T.list().filter(t => !t.opt); Object.defineProperty(T, 'total', { get: () => need().length });
  T.task = id => TASKS.find(t => t.id === id); T.count = () => need().filter(t => S.train.done[t.id]).length; T.reward = 300;
  T.settled = t => !!(S.train.done[t.id] || S.train.bad[t.id]); T.ready = () => need().every(T.settled); T.next = () => T.list().find(t => !t.opt && !T.settled(t));
  T.begin = () => { S.train.on = true; S.train.at = S.train.at || Date.now(); S.train.base = { dinks: S.stats.dinks || 0, lobs: S.stats.lobs || 0, powers: S.stats.powers || 0, slams: S.stats.slams || 0, dives: S.stats.dives || 0, tricks: S.stats.tricks || 0, left: S.stats.left || 0, right: S.stats.right || 0 }; if (S.named) T.hit('player', true); if (net.account()) T.hit('account', true); G.save(); T.send(); };
  T.hit = (id, quiet) => {
    if (!S.train.on || S.train.done[id]) return; S.train.done[id] = Date.now(); if (S.train.bad[id]) delete S.train.bad[id]; G.save(); T.send(); if (quiet) return;
    G.toast('Training: ' + T.task(id).t, 'Done. ' + (T.task(id).opt ? 'That was an extra one.' : T.count() + ' of ' + T.total + ' finished.'), 'star'); G.sfx?.('unlock'); G.ui?.coach?.();
  };
  T.problem = (id, kind) => { if (kind) S.train.bad[id] = kind; else delete S.train.bad[id]; G.save(); T.send(); };
  // Called after every match and drill.
  T.stats = () => { const b = S.train.base || {}, more = k => (S.stats[k] || 0) > (b[k] || 0); if (more('dinks') && more('lobs')) T.hit('shots'); if (more('left') && more('right')) T.hit('aim'); if (more('powers')) T.hit('power'); if (more('slams') || more('dives') || more('tricks')) T.hit('moves'); };
  T.together = c => { T.hit(!c.friends ? 'code' : c.kind === 'match' ? 'challenge' : c.kind === 'cup' ? 'group' : 'race'); if (c.players.filter(p => !p.ai).length > 2) T.hit('group'); };
  T.sign = () => { const first = !S.train.sign; S.train.sign = Date.now(); if (first) G.addCoins(T.reward); G.save(); return T.send(true); };
  let timer = 0, sent = '';
  T.send = async now => {
    clearTimeout(timer); if (G.kid() || !S.train.on || !S.named) return; if (!now) { timer = setTimeout(() => T.send(true).catch(() => { }), 2500); return; }
    await net.start(); if (net.hold) return T.send(); const R = S.train, only = (o, ok) => Object.fromEntries(Object.entries(o).filter(([k, v]) => T.task(k) && ok(v))), row = { name: G.cleanName(S.name), device: device(), start: R.at || 0, sign: R.sign || 0, done: only(R.done, v => typeof v === 'number'), bad: only(R.bad, v => PROBLEMS.some(p => p[0] === v)) };
    const k = net.user.uid + JSON.stringify(row); if (k === sent) return; await net.db.doc('testers/' + net.user.uid).set({ ...row, at: firebase.firestore.FieldValue.serverTimestamp() }); sent = k;
  };
  // Opening the game again with training under way is itself one of the tasks.
  if (S.train.on && Object.keys(S.train.done).some(k => k !== 'player')) { S.train.back = 1; addEventListener('load', () => setTimeout(() => T.hit('back'), 2500)); }
  T.want = /[?&]training\b/.test(location.search);

  // ---------- error notes ----------
  // If the game breaks, a short note says what and where, so it can be fixed. At most 19 per player, 5 per visit, and the same one only once.
  const seen = new Set(); let queue = [];
  const flush = () => { if (!net.ready || net.hold || !queue.length) return; const L = queue; queue = []; for (const e of L) { const n = Math.floor(Math.random() * 19); net.db.doc('errors/' + net.user.uid + '_' + n).set({ ...e, name: G.cleanName(S.name), at: firebase.firestore.FieldValue.serverTimestamp() }).catch(() => { }); } };
  const short = (s, n) => String(s || '').replace(/https?:\/\/[^\s)]*\//g, '').replace(/\s+/g, ' ').slice(0, n);
  G.report = (msg, where) => {
    msg = short(msg, 200) || 'Unknown error'; where = short(where, 200); if (seen.has(msg) || seen.size >= 5 || /^Script error\.?$/.test(msg)) return; seen.add(msg);
    const ua = navigator.userAgent, app = /Edg\//.test(ua) ? 'Edge' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'Other';
    queue.push({ msg, where, scr: short(G.ui?.at || G.stage?.cur?.constructor.name || 'loading', 30), device: device(), app }); flush();
  };
  addEventListener('error', e => { if (e.message) G.report(e.message, e.error?.stack?.split('\n')[1] || e.filename + ':' + e.lineno); });
  addEventListener('unhandledrejection', e => { const r = e.reason; if (r?.message && !/offline|timeout|network|fetch|aborted/i.test(r.message) && !r.code) G.report(r.message, r.stack?.split('\n')[1]); });
  setInterval(flush, 5000);

  // ---------- admin ----------
  // An admin is a login listed in the staff collection, which nobody can change from the game. The rules check it again for every read.
  // Asked once per login. An answer that never comes (a weak signal) counts as a failure after 10 seconds, and is asked again.
  let asked = '', busy = false;
  const look = async () => {
    const id = net.ready && net.account() ? net.user.uid : '';
    if (id !== asked && !busy) {
      net.admin = false; if (!id) asked = ''; else {
        busy = true; let t = 0;
        try { const d = await Promise.race([net.db.doc('staff/' + id).get({ source: 'server' }), new Promise((_, no) => { t = setTimeout(() => no(new Error('timeout')), 1e4); })]); if (net.user?.uid === id) { net.admin = d.exists; asked = id; } } catch (e) { await new Promise(r => setTimeout(r, 3000)); } clearTimeout(t); busy = false;
      }
    }
    // Checked every time, not only when the answer comes: a window may have been open then, and the menu is left alone under one.
    if (G.ui?.at === 'menu' && !document.querySelector('.modal') && !!document.querySelector('.coach [data-ad]') !== !!net.admin) G.ui.coach();
  };
  setInterval(look, 1000); net.look = look;
  net.known = () => !net.ready || (net.account() ? net.user.uid : '') === asked; // is it settled whether this player is an admin?
  net.testers = async () => (await net.db.collection('testers').orderBy('at', 'desc').limit(200).get({ source: 'server' })).docs.map(d => ({ id: d.id, ...d.data(), name: G.cleanName(d.data().name), t: d.data().at?.toMillis?.() || Date.now() }));
  net.errors = async () => (await net.db.collection('errors').orderBy('at', 'desc').limit(100).get({ source: 'server' })).docs.map(d => ({ id: d.id, ...d.data(), name: G.cleanName(d.data().name), t: d.data().at?.toMillis?.() || Date.now() })).filter(e => !net.isLeft(e));
  net.remove = (kind, ids) => Promise.all(ids.map(id => net.db.doc(kind + '/' + id).delete()));
  // Testing mode opens everything. It keeps a copy of the real progress and puts it back at the end, and nothing done in it reaches the high scores.
  G.free = () => !!S.real; T.testing = on => { if (on === G.free()) return; if (on) { S.real = JSON.stringify(S); S.coins += 5000; } else { const back = JSON.parse(S.real), tr = S.train; if (S.lookAt !== back.lookAt) back.lookAt = Math.max(Date.now(), (S.lookAt || 0) + 1); G.adopt(back); S.real = ''; S.train = tr; } G.saveNow(); G.cloudFlush?.(); };
})();
