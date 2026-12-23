// Sound made on the fly with Web Audio: no audio files to download.
(() => {
  let ctx, master, music, noiseBuf, songTimer = 0, song = null;
  G.audioStart = () => {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); music = ctx.createGain(); master.connect(ctx.destination); music.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      G.volume(); if (song) play();
    } catch (e) { ctx = null; }
  };
  G.volume = () => { if (!ctx) return; master.gain.value = G.S.set.sound / 100 * .7; music.gain.value = G.S.set.music / 100 * .35; };
  function tone(f, t, len, type = 'sine', vol = .3, to = 0, out = master) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02);
  }
  function noise(t, len, freq, vol = .3, q = 1, out = master, type = 'bandpass') {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * .5); s.stop(t + len + .02);
  }
  const FX = {
    hit: t => { tone(950, t, .06, 'square', .16, 520); noise(t, .05, 2400, .5, 2); }, // the plastic "pock"
    soft: t => { tone(700, t, .05, 'triangle', .22, 480); noise(t, .03, 1800, .25, 2); },
    smash: t => { tone(420, t, .16, 'sawtooth', .22, 90); noise(t, .14, 1500, .7, .7); },
    bounce: t => { tone(420, t, .07, 'triangle', .22, 260); noise(t, .03, 900, .2); },
    net: t => { noise(t, .22, 500, .4, .8); }, whiff: t => noise(t, .16, 1100, .16, .6),
    point: t => [0, 4, 7].forEach((n, i) => tone(523 * 2 ** (n / 12), t + i * .07, .22, 'triangle', .22)),
    lose: t => [0, -3].forEach((n, i) => tone(330 * 2 ** (n / 12), t + i * .12, .24, 'triangle', .2)),
    win: t => [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => tone(523 * 2 ** (n / 12), t + i * .11, .35, 'triangle', .25)),
    coin: t => { tone(990, t, .07, 'square', .1); tone(1480, t + .06, .18, 'square', .1); }, orb: t => { tone(500, t, .25, 'sine', .3, 1400); },
    power: t => { tone(220, t, .4, 'sawtooth', .14, 1200); noise(t, .3, 3000, .14); }, stun: t => { tone(300, t, .3, 'square', .12, 80); }, warn: t => tone(700, t, .08, 'square', .06),
    boom: t => { noise(t, .5, 200, .9, .6, master, 'lowpass'); tone(90, t, .4, 'sine', .4, 40); }, click: t => tone(620, t, .04, 'triangle', .16, 760), jump: t => tone(300, t, .16, 'sine', .22, 640),
    knock: t => { tone(240, t, .12, 'square', .2, 110); noise(t, .07, 1300, .5, 1.5); }, thud: t => { noise(t, .16, 320, .7, .7, master, 'lowpass'); tone(150, t, .14, 'sine', .35, 70); }, boing: t => { tone(180, t, .1, 'sine', .35, 520); tone(520, t + .1, .2, 'sine', .28, 240); },
    smashcrate: t => { noise(t, .2, 700, .6, .8); tone(160, t, .1, 'square', .14); }, level: t => [0, 5, 9, 12].forEach((n, i) => tone(440 * 2 ** (n / 12), t + i * .09, .3, 'square', .09)),
    unlock: t => [0, 7, 12, 19].forEach((n, i) => tone(392 * 2 ** (n / 12), t + i * .08, .4, 'triangle', .2)), count: t => tone(440, t, .12, 'square', .12), go: t => tone(880, t, .35, 'square', .14),
    cheer: t => { for (let i = 0; i < 5; i++) noise(t + i * .09, .7, 900 + i * 260, .11, .5); }, firework: t => { tone(300, t, .5, 'sine', .08, 1500); noise(t + .5, .6, 700, .3, .4); },
  };
  G.sfx = name => { if (ctx && G.S.set.sound > 0 && FX[name]) try { FX[name](ctx.currentTime + .001); } catch (e) { } };

  // A little generative band: bass, plucks and shaker in the world's own scale.
  G.music = world => { const id = world ? world.id : null; if (song && song.id === id) return; song = world ? { id, w: world } : null; if (ctx) play(); };
  // The beat behind a victory dance. Call it every frame while someone dances: the world's own song waits, and comes back when the calls stop.
  const KEYS = { hop: 0, side: 2, pump: 5, twist: 7 }; let gr = null;
  G.groove = id => {
    if (!ctx) return; if (gr?.id === id) { gr.seen = performance.now(); return; } if (gr) clearInterval(gr.timer); clearInterval(songTimer);
    const r = G.rng(G.hash('groove' + id)), beat = 60 / G.danceOf(id).bpm / 2, hz = n => 440 * 2 ** ((n - 69) / 12), root = 40 + (KEYS[id] ?? Math.floor(r() * 9)), S = [0, 3, 5, 7, 10, 12, 15], bass = Array.from({ length: 8 }, (_, i) => i % 4 === 0 ? 0 : r() < .55 ? G.pick([0, 0, 3, 7, 10], r) : null), riff = Array.from({ length: 16 }, (_, i) => r() < (i % 2 ? .35 : .5) ? G.pick(S, r) : null), swing = beat * (r() < .4 ? .18 : 0), out = music;
    // Some dances come with a band of their own: kit(step, time, chord) plays one step, with `div` steps to a beat.
    const kick = (t, v = .95) => { tone(150, t, .16, 'sine', v, 45, out); noise(t, .02, 1200, .2, .7, out); }, snare = (t, v = .5) => { noise(t, .13, 1700, v, .8, out); noise(t + .012, .09, 2400, v * .6, .8, out); }, hat = (t, v) => noise(t, .03, 8000, v, 1, out), at = (s, ...l) => l.includes(s);
    const KITS = {
      rock: { div: 2, key: 28, ch: [0, 0, 3, 5], step(s, t, k, d) { if (at(s, 0, 3, 4, 8, 11, 12)) kick(t); if (s % 4 === 2) snare(t, .75); hat(t, .16); const long = s % 8 === 6 || s % 8 === 0, n = k + (s % 16 === 14 ? 2 : 0); for (const [i, v] of [[12, .13], [19, .1], [24, .06]]) { tone(hz(n + i), t, d * (long ? 1.5 : .6), 'sawtooth', v, 0, out); tone(hz(n + i) * 1.006, t, d * (long ? 1.5 : .6), 'square', v * .5, 0, out); } tone(hz(n), t, d * .9, 'sawtooth', .3, 0, out); } },
      country: { div: 2, key: 43, ch: [0, 5, 7, 0], step(s, t, k, d) { if (s % 4 === 0) { kick(t, .6); tone(hz(k - 12 + (s % 8 ? 7 : 0)), t, d * 1.5, 'triangle', .7, 0, out); } if (s % 4 === 2) { snare(t, .28); for (const n of [12, 16, 19]) tone(hz(k + n), t, .11, 'triangle', .13, 0, out); } noise(t, .025, 5200, s % 2 ? .07 : .13, 1, out); const m = [24, null, 28, 31, 33, 31, 28, null, 26, 28, 26, 24, 21, null, 24, null][s]; if (m !== null) tone(hz(k + m), t, d * .95, 'sawtooth', .055, 0, out); } },
      dembow: { div: 4, key: 33, ch: [0, -4, 3, -2], step(s, t, k, d) { if (s % 4 === 0) kick(t); if (at(s, 3, 6, 11, 14)) snare(t, at(s, 6, 14) ? .6 : .42); if (s % 2 === 0) hat(t, .08); if (at(s, 0, 3, 6, 8, 11, 14)) tone(hz(k), t, d * 1.8, 'sine', .55, 0, out); const m = [24, null, null, 27, null, null, 31, null, 29, null, null, 27, null, null, 24, null][s]; if (m !== null) tone(hz(k + m), t, d * 1.6, 'triangle', .22, 0, out); } },
      fiesta: { div: 4, key: 33, ch: [0, 0, -4, -2], step(s, t, k, d) { if (s % 4 === 0) kick(t); if (s % 8 === 4) snare(t, .5); if (s % 4 === 2) hat(t, .24); if (s % 4 === 2) tone(hz(k), t, d * 1.7, 'sawtooth', .22, 0, out); if (at(s, 0, 3, 6, 10, 12)) for (const n of [24, 27, 31]) tone(hz(k + n), t, d * .9, 'sawtooth', .06, 0, out); if (at(s, 7, 13, 15)) tone(1100, t, .05, 'triangle', .16, 800, out); } },
    }, kit = KITS[G.danceOf(id).kit], sb = kit && 60 / G.danceOf(id).bpm / kit.div;
    const g = gr = { id, seen: performance.now(), timer: 0 }; let step = 0, next = ctx.currentTime + .03;
    g.timer = setInterval(() => {
      if (performance.now() - g.seen > 350) { clearInterval(g.timer); if (gr === g) { gr = null; play(); } return; }
      if (G.S.set.music <= 0) return; if (next < ctx.currentTime) next = ctx.currentTime + .03;
      if (kit) { while (next < ctx.currentTime + .2) { kit.step(step % 16, next, kit.key + kit.ch[Math.floor(step / 16) % 4], sb); step++; next += sb; } return; }
      while (next < ctx.currentTime + .2) {
        const s = step % 16, t = next + (step % 2 ? swing : 0), bar = Math.floor(step / 16) % 4 === 3 ? 5 : 0;
        if (s % 4 === 0 || s === 10) { tone(150, t, .16, 'sine', .95, 45, out); noise(t, .02, 1200, .2, .7, out); } if (s % 4 === 2) { noise(t, .13, 1700, .5, .8, out); noise(t + .012, .09, 2400, .3, .8, out); }
        noise(t, .03, 8000, step % 2 ? .16 : .1, 1, out); if (bass[s % 8] !== null) tone(hz(root + bar + bass[s % 8]), t, beat * .9, 'sawtooth', .2, 0, out); if (bass[s % 8] !== null) tone(hz(root + bar + bass[s % 8]), t, beat * 1.1, 'sine', .45, 0, out);
        if (riff[s] !== null) tone(hz(root + 24 + bar + riff[s]), t, beat * .8, 'square', .085, 0, out); step++; next += beat;
      }
    }, 60);
  };
  function play() {
    if (gr) return; clearInterval(songTimer); if (!song) return;
    const w = song.w, r = G.rng(G.hash(w.id)), beat = 60 / w.bpm / 2, hz = n => 440 * 2 ** ((n - 69) / 12), S = w.scale;
    const deg = n => w.root + S[(n % S.length + S.length) % S.length] + 12 * Math.floor(n / S.length);
    const bass = [0, 0, 3, 2].map(x => x), mel = Array.from({ length: 32 }, () => r() < .58 ? Math.floor(r() * S.length * 1.6) + S.length : null);
    let step = 0, next = ctx.currentTime + .08;
    songTimer = setInterval(() => {
      if (!ctx || G.S.set.music <= 0 || document.hidden) { next = ctx ? ctx.currentTime + .08 : 0; return; }
      if (next < ctx.currentTime) next = ctx.currentTime + .05;
      while (next < ctx.currentTime + .3) {
        const bar = Math.floor(step / 8) % 4;
        if (step % 4 === 0) tone(hz(deg(bass[bar]) - 12), next, beat * 3, 'triangle', .5, 0, music);
        if (step % 4 === 2) noise(next, .06, 1800, .22, .8, music);
        noise(next, .03, 7000, step % 2 ? .07 : .12, 1, music);
        const m = mel[step % 32]; if (m !== null) tone(hz(deg(m + bass[bar])), next, beat * 1.7, w.night ? 'sawtooth' : 'triangle', w.night ? .1 : .3, 0, music);
        step++; next += beat;
      }
    }, 90);
  }
})();
