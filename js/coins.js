// Admin, Coins: a look at the coins, passes and membership cards that are being designed. Nothing here is in the game yet and
// nothing can be bought. Prices are left out on purpose: the repository is public, and they are not decided.
(() => {
  const pic = (f, alt, w, h) => `<img src="art/coins/${f}.webp" alt="${alt}" width="${w}" height="${h}" loading="lazy">`;
  // The coin for small places, where the shiny picture would blur: flat gold with the black logo.
  G.coinIcon = s => { const c = document.createElement('canvas'), n = c.width = c.height = s * 3, x = c.getContext('2d'); c.style.cssText = `width:${s}px;height:${s}px;flex:none`; for (const [r, f] of [[.49, '#b87408'], [.44, '#ffc531']]) { x.fillStyle = f; x.beginPath(); x.arc(n / 2, n / 2, n * r, 0, 7); x.fill(); } G.BRAND.mark(x, n / 2, n / 2, n * .74); return c; };
  const PASSES = [['pass', 'Adventure Pass', 'One play in an obstacle course or a challenge.'], ['refill', 'Adventure Refill', 'Five extra plays.'], ['day', '24-Hour Adventure Pass', '24 marks, one for each hour.'], ['week', '7-Day Adventure Pass', 'Seven dots, one for each day.']];
  const CARDS = [['monthly', 'Gold Champion, monthly', 'The black card.'], ['annual', 'Gold Champion, annual', 'The solid gold card.']];
  G.coinsTab = box => {
    const show = (L, h) => `<div class="looks">${L.map(([f, n, d]) => `<figure>${pic(f, n, 520, h)}<figcaption><b>${n}</b><span>${d}</span></figcaption></figure>`).join('')}</div>`;
    box.innerHTML = `<p>This is how the coins and passes could look. They are only pictures for now. Players can’t see them, and nothing is for sale.</p>
      <h3>Gold Pickles</h3><div class="looks two"><figure>${pic('coin-gold', 'Solid gold coin with the BG logo', 481, 500)}<figcaption><b>The coin</b><span>What players earn and spend.</span></figcaption></figure><figure>${pic('coin-black', 'Black and gold coin with the BG logo', 481, 500)}<figcaption><b>The pass seal</b><span>It marks every pass and membership card.</span></figcaption></figure></div>
      <p>In small places the coin is plain gold with black letters, so you can still read BG:</p><div class="row small"></div>
      <h3>Adventure Passes</h3>${show(PASSES, 210)}<h3>Gold Champion Membership</h3>${show(CARDS, 290)}<p class="note">To say what you think, open Plan and tap Add a question.</p>`;
    const row = box.querySelector('.small'); for (const [s, t] of [[22, '250'], [28, '1,250'], [36, '3,500']]) { const e = document.createElement('span'); e.className = 'pill'; e.append(G.coinIcon(s), t); row.append(e); }
  };
})();
