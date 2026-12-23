// Ranks, insignia, paddle designs and the veteran badge. All drawn for this game: no real service seals or emblems.
(() => {
  // Shapes on a 24 by 24 grid: [path, colour]. i is the main ink, e the darker edge colour.
  const chev = y => `M3 ${y}l9-5 9 5v3.200l-9-5-9 5z`, star5 = (x, y, r) => 'M' + Array.from({ length: 10 }, (_, k) => { const a = k * .6283 - 1.5708, q = k % 2 ? r * .42 : r; return (x + Math.cos(a) * q).toFixed(2) + ' ' + (y + Math.sin(a) * q).toFixed(2); }).join('L') + 'z', dot = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`, gem = (x, y, r) => `M${x} ${y - r}l${r * .8} ${r}-${r * .8} ${r}-${r * .8}-${r}z`;
  const ball = (x, y, r) => [[dot(x, y, r), 'i'], [dot(x - r * .35, y - r * .3, r * .17) + dot(x + r * .35, y - r * .3, r * .17) + dot(x, y + r * .4, r * .17), 'e']];
  const laurel = [-1, 1].flatMap(s => [0, 1, 2, 3, 4].map(k => { const a = .35 + k * .5, x = 12 + s * Math.sin(a) * 9.6, y = 12.6 + Math.cos(a) * 9.6; return [`M${(x - s * 1.6).toFixed(2)} ${(y + 1.9).toFixed(2)}q${(s * 3.6).toFixed(2)}-1 ${(s * 2.4).toFixed(2)}-4.200q${(-s * 3).toFixed(2)} 1 ${(-s * 2.4).toFixed(2)} 4.200z`, 'i']; }));
  G.RANKS = [
    ['Private', 0, [[chev(14), 'i']]], ['Corporal', 40, [[chev(11), 'i'], [chev(17), 'i']]], ['Sergeant', 110, [[chev(8), 'i'], [chev(13.5), 'i'], [chev(19), 'i']]],
    ['Staff Sergeant', 200, [[chev(6.5), 'i'], [chev(11), 'i'], [chev(15.5), 'i'], ...ball(12, 19.500, 3)]], ['Master Sergeant', 320, [[chev(6.5), 'i'], [chev(11), 'i'], [star5(12, 14.500, 3.600), 'i'], ['M3 17c4 5 14 5 18 0v3c-4 4.500-14 4.500-18 0z', 'i']]], ['Lieutenant', 480, [[gem(12, 12, 9), 'i'], [gem(12, 12, 4), 'e']]],
    ['Captain', 700, [[gem(6.800, 12, 7), 'i'], [gem(17.200, 12, 7), 'i']]], ['Major', 1000, [...laurel, [gem(12, 11.500, 6), 'i']]], ['Colonel', 1400, [...laurel, ...ball(12, 11.500, 5.500)]],
    ['Brigadier', 1900, [...laurel, [star5(12, 11.500, 7), 'i']]], ['General', 2600, [[star5(6, 9, 5.200), 'i'], [star5(18, 9, 5.200), 'i'], [star5(12, 17, 5.200), 'i']]],
  ].map(([n, need, d], i) => ({ i, n, need, d }));
  G.BADGES = [
    ['none', 'None', []], ['rank', 'My rank', []], ['star', 'Star', [[star5(12, 12.500, 11), 'i'], [star5(12, 12.500, 5), 'e']]],
    ['wings', 'Wings', [['M10 11L1 6c0 3 1 4 3 5-1 0-1.500 0-2-.2.5 2 2 2.700 4 3-.6.3-1 .3-1.500.2C6 16 8 16 10 15z', 'i'], ['M14 11l9-5c0 3-1 4-3 5 1 0 1.500 0 2-.2-.5 2-2 2.700-4 3 .6.3 1 .3 1.500.2C18 16 16 16 14 15z', 'i'], [dot(12, 12.500, 3.400), 'i'], [star5(12, 12.600, 2.400), 'e']]],
    ['eagle', 'Eagle', [['M12 5.500c1.500-2.200 4-1.500 4.200.2l1.600.9-1.800.6c-.3 1-.8 1.600-1.200 2.200 3-.2 6-2 8.200-5.400.4 5-1.500 8.500-5 10.200l2 .2c-1.400 1.400-3 1.700-4.500 1.500L17 20l-2.800-1.200L12 22l-2.200-3.200L7 20l1.500-4.100c-1.500.2-3.100-.1-4.500-1.500l2-.2C2.500 12.500.6 9 1 4c2.200 3.400 5.200 5.200 8.200 5.400C9.500 8 10.500 7.300 12 5.500z', 'i'], [dot(14.300, 5.400, .55), 'e'], ['M12 11l3 1.200v2.600c0 1.600-1.200 2.700-3 3.500-1.800-.8-3-1.900-3-3.500v-2.600z', 'e']]],
    ['anchor', 'Anchor', [['M12 1.500a3 3 0 0 0-1.300 5.700V9H7v2.600h3.700v7.300C7.500 18.400 5 16.500 4.300 14L6 13.700 3 9.800.8 14.300l1.300-.2C3 19 7 22.500 12 22.500S21 19 21.900 14.100l1.300.2L21 9.800l-3 3.900 1.700.3c-.7 2.500-3.200 4.400-6.400 4.900v-7.300H17V9h-3.700V7.200A3 3 0 0 0 12 1.500z', 'i'], [dot(12, 4.500, 1.200), 'e']]],
    ['shield', 'Shield', [['M12 1l9 3v7c0 6-3.500 9.800-9 12-5.500-2.200-9-6-9-12V4z', 'i'], ['M12 3.600l6.500 2.200v5.100c0 4.500-2.500 7.300-6.500 9.200-4-1.900-6.500-4.700-6.500-9.200V5.800z', 'e'], [star5(12, 11.500, 5.500), 'i']]],
    ['paddles', 'Crossed paddles', [['M2.300 3.700C4 1.200 7.500 1 9.600 3.100l3.600 4.600c.9 1.200.8 2.800-.1 3.900l7 8.400-2 1.700-7-8.300c-1.300.6-2.900.3-3.900-.8L3.100 8.200c-1.200-1.300-1.500-3-.8-4.500z', 'i'], ['M21.700 3.700C20 1.200 16.500 1 14.400 3.100l-3.600 4.600c-.9 1.200-.8 2.800.1 3.900l-7 8.400 2 1.700 7-8.300c1.300.6 2.900.3 3.900-.8l4.100-4.400c1.200-1.300 1.500-3 .8-4.500z', 'i'], [dot(12, 19.500, 2.300), 'i']]],
    ['compass', 'Compass', [[dot(12, 12, 11), 'i'], [dot(12, 12, 9), 'e'], ['M12 2.500l2.600 6.900 6.900 2.600-6.900 2.600L12 21.500l-2.600-6.900L2.500 12l6.900-2.600z', 'i']]],
    ['tags', 'Name tags', [['M8.500 1.500h1.500l1 6H9.500z', 'i'], ['M6 7h6a2.500 2.500 0 0 1 2.500 2.500v9A2.500 2.500 0 0 1 12 21H6a2.500 2.500 0 0 1-2.500-2.500v-9A2.500 2.500 0 0 1 6 7z', 'i'], ['M5.500 12h7v1.300h-7zM5.500 14.600h7v1.300h-7zM5.500 17.200h4.500v1.300H5.500z', 'e'], ['M16 9.500l4 1a2 2 0 0 1 1.500 2.500l-1.800 7.200a2 2 0 0 1-2.500 1.400l-1.600-.4c.6-.7.9-1.600.9-2.700v-9z', 'i']]],
    ['laurel', 'Laurel star', [...laurel, [star5(12, 11, 6.500), 'i']]], ['bolt', 'Lightning', [['M14 1L4 13.500h6.500L9 23l11-13.500h-7z', 'i']]],
    ['veteran', 'Veteran ribbon', [['M7 14l-3 8.500 3.600-1.300 2 2.300L12 17l2.400 6.500 2-2.300 3.600 1.300L17 14z', 'i'], [dot(12, 9.500, 8.300), 'i'], [dot(12, 9.500, 6.600), 'e'], [star5(12, 9.800, 5.800), 'i']]],
  ].map(([id, n, d]) => ({ id, n, d }));
  G.VETS = { vet: { n: 'Veteran', t: 'For people who have served.', d: G.BADGES.find(b => b.id === 'veteran').d, c: ['#ffc531', '#8f1d2c'] }, thanks: { n: 'Thank a veteran', t: 'For anyone who wants to honor them.', d: [['M12 21C5 15.500 2 12 2 8a5 5 0 0 1 10-1.500A5 5 0 0 1 22 8c0 4-3 7.500-10 13z', 'i'], [star5(12, 11.300, 5.200), 'e']], c: ['#ff5a4f', '#ffffff'] } };

  const svg = (d, i, e, label, cls) => `<svg viewBox="0 0 24 24" class="ins ${cls || ''}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${d.map(([p, c]) => `<path d="${p}" style="fill:${c === 'i' ? i : e}"/>`).join('')}</svg>`;
  G.shapes = { star5, dot, gem, svg };
  G.rankIcon = (r, i = '#ffc531', e = '#10264a') => { const k = G.RANKS[+r]; return r === '' || r === undefined || r === null || !k ? '' : svg(k.d, i, e, k.n); };
  G.vetIcon = v => G.VETS[v] ? svg(G.VETS[v].d, ...G.VETS[v].c, G.VETS[v].n) : '';
  // Trophy group, rank and badge as small numbers, for the online list and the high scores.
  const V = ['', 'vet', 'thanks']; G.badgeRow = () => ({ tg: G.group(), rk: G.rank(), vb: Math.max(0, V.indexOf(G.S.look.vet)) }); G.badgeRead = d => ({ rank: Number.isInteger(d.rk) && G.RANKS[d.rk] ? String(d.rk) : '', vet: V[d.vb] || '', group: Number.isInteger(d.tg) && G.GROUPS[d.tg] ? String(d.tg) : '' });
  // Trophy group, rank and veteran badge, in front of a name.
  G.insignia = l => G.groupIcon(l?.group) + G.rankIcon(l?.rank) + G.vetIcon(l?.vet);
  G.badgeIcon = (id, i, e, rank) => { const b = id === 'rank' ? G.RANKS[+rank || 0] : G.BADGES.find(b => b.id === id); return svg(b?.d || [], i, e); };

  // ---------- paddle designs ----------
  // A design is one short word: pattern.badge.main.trim.ink, colours without the #. It changes the look, never the paddle's numbers.
  G.PADCOLS = ['#4b5a2a', '#8a7a4c', '#c9b98a', '#10264a', '#1457d9', '#8f1d2c', '#ef4b3f', '#1d1d22', '#7d8694', '#ffffff', '#ffc531', '#3fb95a', '#2aa7e0', '#6a4bd6', '#ff9ec4', '#ff8a3c'];
  const mixed = (x, seed, cols, f) => { const r = G.rng(G.hash(seed)); for (let i = 0; i < 26; i++) { x.fillStyle = cols[i % cols.length]; f(r); } };
  G.PATTERNS = [
    ['plain', 'Plain', () => { }],
    ['camo', 'Camo', (x, m, t) => mixed(x, 'camo', [t, G.shade(m, .55), G.shade(m, 1.35)], r => { x.beginPath(); const X = r() * 128, Y = r() * 144; for (let k = 0; k < 3; k++) x.ellipse(X + r() * 22 - 11, Y + r() * 16 - 8, 9 + r() * 11, 5 + r() * 7, r() * 3, 0, 7); x.fill(); })],
    ['pixel', 'Digital camo', (x, m, t) => mixed(x, 'pixel', [t, G.shade(m, .55), G.shade(m, 1.35)], r => { const X = Math.floor(r() * 16) * 8, Y = Math.floor(r() * 18) * 8; for (let k = 0; k < 7; k++) x.fillRect(X + Math.floor(r() * 5 - 2) * 8, Y + Math.floor(r() * 4 - 2) * 8, 8, 8); })],
    ['flag', 'Stars and stripes', (x, m, t) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, 128, 144); x.fillStyle = m; for (let y = 0; y < 144; y += 22) x.fillRect(0, y, 128, 11); x.fillStyle = t; x.fillRect(0, 0, 128, 55); x.fillStyle = '#ffffff'; for (let j = 0; j < 3; j++) for (let i = 0; i < 6 - j % 2; i++) x.fill(new Path2D(star5(14 + i * 20 + j % 2 * 10, 13 + j * 15, 5.500))); }],
    ['chevron', 'Chevrons', (x, m, t) => { x.fillStyle = t; for (let y = -30; y < 190; y += 36) { x.beginPath(); x.moveTo(0, y + 30); x.lineTo(64, y); x.lineTo(128, y + 30); x.lineTo(128, y + 46); x.lineTo(64, y + 16); x.lineTo(0, y + 46); x.fill(); } }],
    ['stripe', 'Service stripe', (x, m, t) => { x.fillStyle = t; x.fillRect(44, 0, 40, 144); x.fillStyle = '#ffffff'; x.fillRect(38, 0, 5, 144); x.fillRect(85, 0, 5, 144); }],
    ['ribbon', 'Ribbon bars', (x, m, t) => { [[0, t], [12, '#ffffff'], [18, t], [110, '#ffffff'], [104, t], [116, t]].forEach(([X, c]) => { x.fillStyle = c; x.fillRect(X, 0, c === '#ffffff' ? 6 : 12, 144); }); }],
    ['stars', 'Star field', (x, m, t) => { x.fillStyle = t; for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) x.fill(new Path2D(star5(12 + i * 28 + j % 2 * 14 - 7, 14 + j * 24, 7))); }],
    ['burst', 'Sunburst', (x, m, t) => { x.fillStyle = t; for (let i = 0; i < 12; i++) { const a = i * .5236; x.beginPath(); x.moveTo(64, 72); x.lineTo(64 + Math.cos(a) * 150, 72 + Math.sin(a) * 150); x.lineTo(64 + Math.cos(a + .2618) * 150, 72 + Math.sin(a + .2618) * 150); x.fill(); } }],
  ].map(([id, n, f]) => ({ id, n, f }));
  G.PRESETS = [['Field camo', 'camo.star.4b5a2a.8a7a4c.ffffff'], ['Stars and stripes', 'flag.eagle.8f1d2c.10264a.ffc531'], ['Veteran', 'ribbon.veteran.10264a.8f1d2c.ffc531'], ['Night shift', 'pixel.bolt.1d1d22.7d8694.ffc531'], ['At sea', 'stripe.anchor.10264a.1457d9.ffffff'], ['Sky wings', 'burst.wings.2aa7e0.7d8694.10264a'], ['My rank', 'chevron.rank.4b5a2a.1d1d22.ffc531']];
  G.padArt = s => { const m = /^([a-z]+)\.([a-z]+)\.([0-9a-f]{6})\.([0-9a-f]{6})\.([0-9a-f]{6})$/.exec(s || ''); return m && G.PATTERNS.some(p => p.id === m[1]) && G.BADGES.some(b => b.id === m[2]) ? { pattern: m[1], badge: m[2], main: '#' + m[3], trim: '#' + m[4], ink: '#' + m[5] } : null; };
  G.padWord = a => [a.pattern, a.badge, ...[a.main, a.trim, a.ink].map(c => c.slice(1))].join('.');
  // Paints one face of a paddle, 128 by 144, with round corners.
  G.paintPad = (x, a, rank) => {
    x.clearRect(0, 0, 128, 144); x.save(); const r = 33; x.beginPath(); x.moveTo(r, 0); x.arcTo(128, 0, 128, 144, r); x.arcTo(128, 144, 0, 144, r); x.arcTo(0, 144, 0, 0, r); x.arcTo(0, 0, 128, 0, r); x.closePath(); x.clip();
    x.fillStyle = a.main; x.fillRect(0, 0, 128, 144); G.PATTERNS.find(p => p.id === a.pattern).f(x, a.main, a.trim);
    const d = a.badge === 'rank' ? G.RANKS[+rank || 0].d : G.BADGES.find(b => b.id === a.badge).d;
    if (d.length) { const edge = G.shade(a.main, .4), P = d.map(([p, c]) => [new Path2D(p), c]); x.translate(64 - 45, 72 - 45); x.scale(3.75, 3.75); x.lineJoin = 'round'; x.strokeStyle = edge; x.lineWidth = 2.200; for (const [p, c] of P) if (c === 'i') x.stroke(p); for (const [p, c] of P) { x.fillStyle = c === 'i' ? a.ink : edge; x.fill(p); } }
    x.restore();
  };
  G.padPicture = (s, rank) => { const a = G.padArt(s), c = document.createElement('canvas'); c.width = 128; c.height = 144; G.paintPad(c.getContext('2d'), a, rank); return c.toDataURL(); };

  // ---------- climbing the ranks ----------
  // Playing counts a little, winning counts more. Career stars and tournament golds count too.
  G.rankPoints = () => { const s = G.S.stats; return (s.played || 0) * 5 + (s.wins || 0) * 10 + G.totalStars() * 4 + (s.cups || 0) * 50; };
  G.rank = (p = G.rankPoints()) => { let i = 0; while (G.RANKS[i + 1] && p >= G.RANKS[i + 1].need) i++; return i; };
  // Keeps the rank on the player's look, so it travels with them online, and cheers a promotion.
  G.checkRank = () => { const L = G.S.look, r = G.rank(), was = L.rank; if (String(r) === was) return; L.rank = String(r); if (was !== '' && was !== undefined && r > +was) { G.toast?.('Promoted to ' + G.RANKS[r].n, 'Keep playing and winning to climb higher', G.rankIcon(r)); G.sfx?.('level'); } };
})();
