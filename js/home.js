// The Home Screen with a bar of five pages: Home, Games, My player, Friends and More. On a phone held upright the bar is at the bottom, otherwise on the left.
// It is the update `bar` (js/updates.js), on for everyone since December 30, 2026. With its `live` set to false the earlier main menu in js/ui.js comes back, but guide.html and js/training.js describe this one.
// A new game mode from G.menus.tiles shows on Home and under New in Games until the player has opened it. A tile without the class 'gold' goes to My player.
(() => {
  const S = G.S, ui = G.ui, M = G.menus, { SC } = M, esc = G.esc, fmt = n => Number(n || 0).toLocaleString('en-US'), on = () => G.update('bar'), $ = (s, r = document) => r.querySelector(s), HUBS = ['menu', 'games', 'me', 'pals', 'more'];
  const OWN = {
    home: 'M12 3 2.500 11h2.700v9.500h5V14.500h3.600v6h5V11h2.700z', games: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', more: 'M3 5h18v3H3zM3 10.500h18v3H3zM3 16h18v3H3z', next: 'M8.500 4.500 16 12l-7.500 7.500-2-2L12 12 6.500 6.500z',
    help: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1.300 16h-2.600v-2.600h2.600zm1.900-7.800c-.9.9-1.700 1.300-1.800 2.900h-2.700c0-2.300 1-3.200 2-4.100.7-.6 1-.9 1-1.600 0-.8-.7-1.400-1.700-1.400s-1.700.6-1.800 1.700H7.500C7.600 5.800 9.400 4 12 4c2.700 0 4.500 1.400 4.500 3.500 0 1.200-.5 2-1.300 2.700z',
    easy: 'M12 1.500a2.400 2.400 0 1 1 0 4.800 2.400 2.400 0 0 1 0-4.800zM3.800 7.100l5.700 1.100h5l5.700-1.100.5 2.300-5.200 1.200v3.200l1.900 7.600-2.400.7L12.700 15h-1.400L9 22.100l-2.400-.7 1.900-7.600v-3.200L3.300 9.400z',
  };
  const ic = n => OWN[n] ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${OWN[n]}"/></svg>` : G.ic(n), dot = n => n ? `<i class="dot">${n}</i>` : '';
  const easy = () => !!G.easy?.list().length, staff = () => !!G.net.admin && !G.kid(), todo = () => staff() ? G.locked.todo().length : 0;
  let news = [], newsAt = 0;
  // On a computer (the update `desk`) Home also has the main game modes, the bar is bigger, and everything grows with the window. The phone keeps its own Home.
  const BIG = matchMedia('(min-aspect-ratio:9/10) and (min-height:481px) and (min-width:900px)'), desk = () => on() && BIG.matches && G.update('desk');
  const size = el => {
    if (!el?.classList.contains('desk')) return; const own = +getComputedStyle(document.body).getPropertyValue('--big') || 1, k = Math.min(1.8, Math.max(1, Math.min(innerWidth / 1280, innerHeight / 720))) * own, h = innerHeight / k, w = innerWidth / k;
    el.style.zoom = k; el.classList.toggle('tight', h < 690 || w < 1100); el.classList.toggle('tiny', h < 600 || w < 940); const t = $('.logo h1', el); if (t) M.fit(t);
  };
  addEventListener('resize', () => size($('#ui .shell.hb')));

  // ---------- game modes that came later ----------
  const tiles = () => M.tiles.filter(t => G.update(t[0])), modes = () => tiles().filter(t => t[4] === 'gold'), fresh = t => !S.seen.modes?.[t[0]];
  const PICS = ['volcano', 'ruins', 'atlantis', 'golden', 'forest', 'candy', 'space', 'desert'], W = k => `art/worlds/${k}.webp`, pic = t => t[5] || W(PICS[M.tiles.indexOf(t) % PICS.length]);

  // ---------- parts ----------
  const bar = at => `<nav class="nb" aria-label="Pages">${[['menu', 'home', 'Home'], ['games', 'games', 'Games', 0], ['me', 'user', 'My player', G.skillPoints()], ['pals', 'people', 'Friends'], ['more', 'more', 'More', todo() + news.length]].map(([id, i, n, d]) => `<button data-go="${id}" ${id === at ? 'class="on" aria-current="page"' : ''}><span>${ic(i)}${dot(d)}</span>${n}</button>`).join('')}</nav>`;
  const coins = () => `<span class="cn">${ic('coin')}${fmt(S.coins)}</span>`;
  const card = ([id, n, d, src, isNew]) => `<button class="pt" data-go="${id}"><img src="${src}" alt="" loading="lazy"><span><b>${esc(n)}</b>${esc(d)}</span>${isNew ? '<i class="nw">New</i>' : ''}</button>`, cards = L => `<div class="pts">${L.map(card).join('')}</div>`;
  const line = (to, i, n, d, c = 0, dark = '') => `<button class="ln ${dark}" ${to}><i>${ic(i)}</i><span><b>${esc(n)}</b><em>${esc(d)}</em></span>${dot(c)}${ic('next')}</button>`, go = id => `data-go="${id}"`;
  const page = (at, title, body, wire) => ({ html: () => `<div class="pg"><header class="top"><h2>${title}</h2>${coins()}</header><div class="pgb">${body()}</div></div>${bar(at)}`, on(el) { mark(el); wire?.(el); } });
  const mark = el => { el.classList.add('hb'); el.classList.toggle('desk', desk()); size(el); };
  const train = () => { const R = S.train, n = G.train.next(); return R.sign ? 'You finished it all' : !R.on ? 'Learn the game, step by step' : n ? G.train.count() + ' of ' + G.train.total + ' done. Next: ' + n.t : 'All done. Open it to sign off'; };

  // ---------- Home ----------
  const old = SC.menu, spot = () => {
    const t = modes().filter(fresh).pop(), R = S.train; if (t) return `<button class="sp" data-go="${t[0]}"><img src="${pic(t)}" alt=""><span><i class="nw">New</i><b>${esc(t[2])}</b>${esc(t[3])}</span></button>`;
    if (R.on && !R.sign) return `<button class="sp" data-go="training"><i class="si">${ic('flag')}</i><span><b>Training</b>${esc(train())}</span></button>`;
    const D = G.daily(), d = G.dailyFor(D.date); return `<button class="sp" data-go="daily"><img src="${W(d.world)}" alt=""><span><i class="nw day">Today</i><b>Daily challenge</b>${D.match ? 'Won today. New one at midnight' : 'Win 150 coins'}</span></button>`;
  };
  const MODES = [['career', 'Career', 'Climb through every world', W('beach')], ['adventure', 'Adventure', 'Treasure and quests', W('jungle')], ['cups', 'Tournaments', 'Four cups, one World Games', W('arena')], ['courses', 'Obstacle courses', 'Race the clock and rivals', W('city')]];
  const deskHome = (chip, week, play) => {
    const n = modes().filter(fresh).length;
    return `<div class="tb">${chip}</div><div class="logo"><small>${esc(G.BRAND.top)}</small><h1>${esc(G.BRAND.title)}</h1></div>
      <div class="hm"><div class="dgo">${play}${G.kid() ? '' : `<button class="btn blue hi" data-go="scores">${ic('bars')}High scores</button>`}</div>${week}
      <div class="pts">${[...MODES, ['multi', 'Multiplayer', G.kid() ? 'Together or against, on one device' : 'Together, against, or online', W('candy')], ['practice', 'Practice', 'Drills for every shot', W('meadow')]].map(card).join('')}</div>
      <div class="dnew">${spot()}<button class="sp all" data-go="games"><i class="si">${ic('games')}</i><span><b>All games</b>${n ? n + ' new to try' : 'See every way to play'}</span></button></div></div>${bar('menu')}`;
  };
  SC.menu = {
    get home() { return on() ? 0 : old.home; },
    html() {
      if (!on()) return old.html(); const n = M.next(), w = G.world(n.w), kid = G.kid(), known = kid || G.net.signedIn();
      const chip = `<button class="user" data-user>${ic('user')}<span>${esc(known || S.named ? S.name : 'Sign in')}<small>${known ? 'Level ' + G.levelInfo().level + ' · ' + G.GROUPS[G.group()].n : S.named ? 'Sign in' : 'Keep your progress safe'}</small></span></button>${coins()}${easy() ? `<button class="ez1" data-easy aria-label="Easier to play" title="Easier to play">${ic('easy')}</button>` : ''}`;
      const week = `<button class="sp wk" data-go="week">${ic('trophy')}<span><b>${kid ? 'Weekly goals' : 'Weekly competition'}</b><span data-wkp>${kid ? 'Finish them to earn coins' : 'Win matches to win prizes'}</span></span><span class="left"><b data-wkl></b>left</span></button>`;
      const play = `<button class="btn play" data-act="go"><b>Play</b><span>Next: ${esc(w.name)}, ${G.STAGES[n.i].t.toLowerCase()}${S.set.rules === 'official' && G.STAGES[n.i].mode !== 'course' ? ', official rules' : ''}</span></button>`;
      if (desk()) return deskHome(chip, week, play);
      return `<div class="tb">${chip}</div><div class="logo"><small>${esc(G.BRAND.top)}</small><h1>${esc(G.BRAND.title)}</h1></div><div class="hm">${spot()}${week}${play}</div>${bar('menu')}`;
    },
    on(el, p) { if (!on()) return old.on(el, p); mark(el); M.fit($('.logo h1', el)); $('[data-user]', el).onclick = M.user; M.week(el); $('[data-act=go]', el).onclick = () => { const n = M.next(); G.play.stage(n.w, n.i); }; const e = $('[data-easy]', el); if (e) e.onclick = openEasy; },
  };
  const openEasy = () => { G.easy.back = 'menu'; ui.show('easy'); };

  // ---------- the other pages ----------
  SC.games = page('games', 'Games', () => {
    const L = modes().map(t => [t[0], t[2], t[3], pic(t), fresh(t)]), N = L.filter(x => x[4]).reverse(), rest = L.filter(x => !x[4]);
    return (N.length ? '<h3>New</h3>' + cards(N) : '') + '<h3>Road to Gold</h3>' + cards(MODES)
      + '<h3>Quick play</h3>' + cards([['daily', 'Daily challenge', 'New every day', W('snow')], ['practice', 'Practice', 'Drills for every shot', W('meadow')], ...rest]);
  });
  SC.me = page('me', 'My player', () => { const p = G.skillPoints(); return `<div class="lns">${line(go('locker'), 'shirt', 'Locker', 'Clothes, paddles, dances and serves')}${line('data-skills', 'star', 'Skills', `Level ${G.levelInfo().level}, ${p === 1 ? '1 point' : p + ' points'} to spend`, p)}${tiles().filter(t => t[4] !== 'gold').map(t => line(go(t[0]), t[1], t[2], t[3] || 'See where you are')).join('')}${line(go('team'), 'shield', 'Team', 'Your team and doubles partner')}${line(go('ranks'), 'crown', 'Ranks', 'You are a ' + G.RANKS[G.rank()].n)}${line(go('awards'), 'trophy', 'Awards', 'Trophies, badges and achievements')}</div>`; }, el => { $('[data-skills]', el).onclick = () => ui.show('locker', { tab: 'skills' }); });
  SC.pals = page('pals', 'Friends', () => `<div class="lns">${G.kid() ? line(go('multi'), 'people', 'Multiplayer', 'Together or against, on one device') + line(go('week'), 'trophy', 'Weekly goals', 'Finish them to earn coins')
    : `<button class="ln" data-go="online"><i>${ic('people')}</i><span><b data-online><span>Who’s online</span></b><em>Challenge someone to a game</em></span>${ic('next')}</button>${line(go('multi'), 'games', 'Multiplayer', 'With a code, or on one device')}${line(go('scores'), 'bars', 'High scores', 'Today, this week and all time')}${line(go('week'), 'trophy', 'Weekly competition', 'Win matches to win prizes')}${line('data-share', 'share', 'Share the game', 'Send a friend the link')}`}</div>`,
    el => { if (G.kid()) return; $('[data-share]', el).onclick = M.share; G.friends.recount(); });
  SC.more = page('more', 'More', () => `${staff() ? `<div class="lns staff"><h3>Behind the scenes</h3>${G.net.owner ? line(go('mine'), 'star', 'My section', todo() ? todo() + ' to check' : 'Only you see this', todo(), 'dk') : ''}${line(go('admin'), 'gear', 'Admin', G.free() ? 'Testing mode is on' : news.length ? 'New from ' + from() : !G.net.owner && todo() ? todo() + ' to test' : 'Plan, results, errors, testing', news.length + (G.net.owner ? 0 : todo()), 'dk')}</div>` : ''}<div class="lns">${easy() ? line('data-easy', 'easy', 'Easier to play', 'Make the game fit you') : ''}${line(go('settings'), 'gear', 'Settings', 'Sound, controls and account')}${line(go('training'), 'flag', 'Training', train())}${line(go('how'), 'help', 'How to play', 'The rules and the shots')}${line(go('music'), 'note', 'Music', 'Pick your songs')}${line(go('courts'), 'court', 'Courts', 'Design your own court')}</div>`, el => { const e = $('[data-easy]', el); if (e) e.onclick = openEasy; });

  // ---------- getting around ----------
  // The back arrow returns to the page the player came from. The training strip and the admin buttons have their places on the pages, so the old strip stays away from them.
  let last = 'menu', sig = ''; const show = ui.show, coach = ui.coach;
  const state = () => on() + '|' + desk() + '|' + [G.skillPoints(), S.coins, todo(), news.length, staff(), G.net.owner, easy(), G.kid(), S.name, G.net.signedIn(), tiles().map(t => t[0] + fresh(t))].join();
  ui.show = (id, p) => {
    const was = ui.at, before = last; if (HUBS.includes(id)) { if (!on()) id = 'menu'; last = id; } else if (M.tiles.some(t => t[0] === id) && !S.seen.modes?.[id]) { S.seen.modes = { ...S.seen.modes, [id]: 1 }; G.save(); }
    show(id, p); if (HUBS.includes(id) && !HUBS.includes(ui.at)) last = before; if (HUBS.includes(ui.at)) sig = state(); if (!on()) return;
    const b = $('#ui .top .back'), to = b?.dataset.go; if (to === 'menu' && last !== 'menu') b.onclick = () => ui.show(last); else if (id === 'how' && was === 'more') b.onclick = () => ui.show('more');
  };
  ui.coach = () => { if (on() && HUBS.includes(ui.at)) $('#ui .coach')?.remove(); else coach(); };
  const from = () => [...new Set(news.map(n => n.name))].join(' and ');
  // Keeps the page up to date: a piece switched on, a new game, a sign-in, coins or something new on the plan.
  const look = () => {
    if (!staff()) { news = []; newsAt = 0; } else if (on() && HUBS.includes(ui.at) && Date.now() - newsAt > 60000) { newsAt = Date.now(); G.planNews().then(L => { if (!staff()) return; news = L; if (L.length && L[0].t > (S.seen.planT || 0)) { S.seen.planT = L[0].t; G.save(); G.toast(from() + ' responded on the plan', 'Open More, then Admin, to read it', 'flag'); } }).catch(() => { }); }
    if (!HUBS.includes(ui.at) || $('#ui .modal') || state() === sig) return; const y = $('.pgb')?.scrollTop || 0; ui.show(ui.at); const q = $('.pgb'); if (q) q.scrollTop = y;
  };
  setInterval(() => { look(); link(); }, 1000);

  M.go.bar = M.go.desk = () => ui.show('menu');

  // ---------- the first screen ----------
  // A small link under the sign-in buttons, once there is something to pick.
  const link = () => {
    const t = $('#title:not(.off)>div'), have = $('#ezt'); if (!t || !on() || !easy() || !G.ageKnown()) return have?.remove(); if (have) return;
    const b = document.createElement('button'); b.id = 'ezt'; b.innerHTML = ic('easy') + 'Easier to play'; t.append(b);
    b.onclick = () => ui.modal({ title: 'Easier to play', text: 'Pick what helps you. You can change these any time in Settings.', top: true, over: true, html: '<div data-ezm></div>', yes: 'Done', go: () => { ui.closeModal(); b.focus({ preventScroll: true }); }, wire: d => G.easy.mount($('[data-ezm]', d)) });
  };
  if (on() && ui.at === 'menu') ui.show('menu');
})();
