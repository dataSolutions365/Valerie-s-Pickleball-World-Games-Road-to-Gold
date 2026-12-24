// Trophy groups and badges: what a player has WON (ranks.js is about how much they have played).
// Everything is worked out from the save, so past wins always count.
(() => {
  // One trophy for each world champion beaten and each course gold medal, and one for each tournament win, up to CUP_MAX per tournament.
  const CUP_MAX = G.CUP_MAX = 3;
  const { star5, dot, gem, svg } = G.shapes;
  // The number of a group is what gets saved online, so keep the order.
  G.GROUPS = [
    ['Rookie', 0, '#aebdd4', [[dot(12, 12, 10), 'i'], [dot(8.200, 8.500, 1.700) + dot(15.800, 8.500, 1.700) + dot(12, 13, 1.700) + dot(7.500, 16, 1.700) + dot(16.500, 16, 1.700), 'e']]],
    ['Bronze', 1, '#e59a58', [['M6 1h4l2.500 7h-4zM18 1h-4l-2.500 7h4z', 'i'], [dot(12, 15, 8), 'i'], [dot(12, 15, 4.500), 'e']]],
    ['Silver', 5, '#e3eaf4', [['M6 1h4l2.500 7h-4zM18 1h-4l-2.500 7h4z', 'i'], [dot(12, 15, 8), 'i'], [star5(12, 15.300, 6), 'e']]],
    ['Gold', 12, '#ffc531', [['M6 2h12v2h4v3c0 3-2 5-5 5.400-.9 1.500-2 2.300-3.500 2.700V18H17v4H7v-4h3.500v-2.900C9 14.700 7.900 13.900 7 12.400 4 12 2 10 2 7V4h4zM4 6v1c0 1.500.7 2.600 2.200 3.100C6 9 6 7.500 6 6zM20 6v1c0 1.500-.7 2.600-2.200 3.100C18 9 18 7.500 18 6z', 'i']]],
    ['Diamond', 22, '#7fe3ff', [['M6 3h12l5 6.500L12 22 1 9.500z', 'i'], ['M8.500 9.500h7L12 18.500zM8 5h3L8.500 8.200H4.700zM16 5h-3l2.500 3.200h3.800z', 'e']]],
    ['Champion', 32, '#ff8f7d', [['M2 5l5.500 5L12 2l4.500 8L22 5l-2 12H4zM4 18.500h16V22H4z', 'i'], [gem(12, 13, 3), 'e']]],
  ].map(([n, need, c, d], i) => ({ i, n, need, c, d }));
  G.trophies = (S = G.S) => { const won = si => G.WORLDS.filter(w => ((S.career[w.id] || [])[si] || 0) >= (si === 1 ? 3 : 1)).length, champs = won(4), courses = won(1), cups = G.CUPS.reduce((n, c) => n + Math.min(CUP_MAX, S.cups[c.id]?.gold || 0), 0); return { champs, courses, cups, all: champs + courses + cups }; };
  G.group = (n = G.trophies().all) => { let i = 0; while (G.GROUPS[i + 1] && n >= G.GROUPS[i + 1].need) i++; return i; };
  G.groupIcon = (g, e = '#10264a') => { const k = G.GROUPS[/^\d$/.test(g) ? +g : -1]; return k ? svg(k.d, k.c, e, k.n + ' group') : ''; };

  // Badges for one special win each. The picture is white on the world's own colors.
  const PIC = {
    beach: ['M2.500 12a9.500 9.500 0 0 1 19 0q-2.400-2.200-4.750 0-2.375-2.200-4.750 0-2.375-2.200-4.750 0-2.350-2.200-4.750 0zM11.200 11.500h1.600V21h-1.600z'], meadow: ['M10.800 11h2.400l1.800 9.500H9z', 'M12 8.500L6 3.500 4.500 6zM12 8.500l6-5 1.500 2.500zM12 8.500l-7 5 2.500 1.500zM12 8.500l7 5-2.500 1.500z'],
    jungle: ['M5 19C3 9 10 4 20 4c0 10-5 17-13 14.500L5.800 21z'], forest: ['M12 3l2 4 2.500-1-.5 4 4-.5-2 3 2 1.500-5 2.500.3 1.700-2.500-.6L13 21h-2l.200-3.400-2.500.6.3-1.700-5-2.500 2-1.500-2-3 4 .5-.5-4L10 7z'],
    snow: [[0, 60, 120].map(a => { const r = a * Math.PI / 180, x = Math.cos(r), y = Math.sin(r), q = (l, w) => (12 + x * l - y * w).toFixed(2) + ' ' + (12 + y * l + x * w).toFixed(2); return `M${q(-9, -1)}L${q(9, -1)}L${q(9, 1)}L${q(-9, 1)}z`; }).join(''), dot(12, 12, 3)], desert: ['M10.300 21V5a1.700 1.700 0 0 1 3.400 0v9h2.300V9.500a1.300 1.300 0 0 1 2.600 0V16a1 1 0 0 1-1 1h-3.900v4zM10.300 14.500H6.400a1 1 0 0 1-1-1V8.500a1.300 1.300 0 0 1 2.600 0v3.500h2.300z'],
    ruins: ['M12 3l9 4.500V9H3V7.500zM4 18.500h16V21H4zM5.500 10h2.500v7.500H5.500zM10.750 10h2.500v7.500h-2.500zM16 10h2.500v7.500H16z'], volcano: ['M9 9h6l6 12H3z', 'M11 2.500h2V7.500h-2zM6.500 4l1.500-1 2 4-1.500.8zM17.500 4L16 3l-2 4 1.500.8z'], city: ['M3 11h5v10H3zM9 4h6v17H9zM16 8h5v13h-5z'],
    space: [dot(12, 12, 5.500), 'M2.500 16.500C1 14 5 10.500 7 9.500l.5 1.300C5.500 12.300 4 14 5 14.800c2 1.300 13-3.500 14-6 .4-1.200-2-1-3.800-.6L14.700 7c3-1 6-.9 6.800.6 1.500 3.500-16.500 12.500-19 8.900z'], arena: [star5(12, 12.500, 10)], candy: [dot(12, 12, 4.600), 'M8.500 12L3 7.500v9zM15.500 12L21 7.500v9z'],
    atlantis: ['M11 9h2v12.500h-2zM11 2.500l1-1 1 1V10h-2zM5 5l1.200-1.500L7.400 5v3.500c0 2 1.500 3 4.600 3s4.600-1 4.600-3V5l1.200-1.500L19 5v3.500c0 3.300-2.600 5-7 5s-7-1.700-7-5z'], golden: ['M3 6l5 4 4-7 4 7 5-4-1.800 11H4.800zM4.800 18.300h14.400V21H4.800z'],
  };
  const all = () => G.trophies().champs === G.WORLDS.length, runs = () => G.trophies().courses === G.WORLDS.length;
  G.WINS = [
    ...G.WORLDS.map(w => ({ id: 'w-' + w.id, n: w.name, d: 'Beat the champion of ' + w.name, secret: w.secret, w: w.id, bg: w.court, p: PIC[w.id], got: () => G.beaten(w.id) })),
    ...G.CUPS.map(c => ({ id: 'c-' + c.id, n: c.n, d: 'Win the ' + c.n, bg: '#1457d9', ink: c.c, p: [G.GROUPS[3].d[0][0]], got: () => !!S().cups[c.id]?.gold })),
    { id: 'x-worlds', n: 'World champion', d: 'Beat the champion of every world', bg: '#8f1d2c', ink: '#ffc531', p: PIC.golden, got: all }, { id: 'x-runs', n: 'Course champion', d: 'Win a gold medal on every obstacle course', bg: '#1f7a45', ink: '#ffc531', p: PIC.arena, got: runs },
    ...[['week-1', 'Gold week', '1st', '#c98a00'], ['week-2', 'Silver week', '2nd', '#6d7f9b'], ['week-3', 'Bronze week', '3rd', '#a65a24']].map(([id, n, d, bg], i) => ({ id, n, d: 'Come ' + d + ' in a weekly competition', bg, p: [G.GROUPS[3].d[0][0]], got: () => S().week.medals[i] > 0 })),
  ];
  function S() { return G.S; }
  G.winIcon = (b, on) => `<svg viewBox="0 0 48 48" class="win" aria-hidden="true"><path d="M24 1l6 4 7-.500 2.600 6.600L46 15l-1.500 7L47 28.500l-5.500 4.500-1.500 7-7.200.500L27 46l-6.500-3-7 .500-2.600-6.600L4 33l2-7-3-6.500L8.500 15l1.500-7 7.200-.500z" style="fill:${on ? '#ffc531' : '#b9c6da'}"/><circle cx="24.500" cy="24" r="16.500" style="fill:${on ? b.bg : '#8696ae'}"/><g transform="translate(13.500 12.500) scale(.95)" style="fill:${on ? b.ink || '#fff' : '#d5deeb'}">${b.p.map(p => `<path d="${p}"/>`).join('')}</g></svg>`;

  // Keeps the group on the player's look, so it shows online, and cheers new badges and a new group. The first check on an older save is silent.
  G.checkTrophies = () => {
    const s = G.S, L = s.look, have = s.seen.wins; if (G.free?.()) return; const got = G.WINS.filter(b => b.got()); s.seen.wins = Object.fromEntries(got.map(b => [b.id, 1]));
    if (have) for (const b of got) if (!have[b.id]) G.toast?.('New badge: ' + b.n, b.d, G.winIcon(b, true));
    const g = G.group(), was = L.group; if (String(g) === was) return; L.group = String(g);
    if (was !== '' && was !== undefined && g > +was) { G.toast?.('You are in the ' + G.GROUPS[g].n + ' group', G.trophies().all + ' trophies won so far', G.groupIcon(g)); G.sfx?.('level'); }
  };
})();
