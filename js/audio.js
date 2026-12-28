// Sound effects made on the fly with Web Audio, and the music player. The list of songs is in songs.js.
(() => {
  let ctx, master, music, voice, duck, hall, noiseBuf;
  G.audioStart = () => {
    if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)(); ctx.onstatechange = () => { if (ctx.state === 'running') play(); };
      master = ctx.createGain(); music = ctx.createGain(); voice = ctx.createGain(); duck = ctx.createGain(); hall = ctx.createGain(); hall.connect(master); master.connect(ctx.destination); music.connect(duck).connect(ctx.destination); voice.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      G.volume();
    } catch (e) { ctx = null; }
  };
  G.volume = () => { if (!ctx) return; master.gain.value = G.S.set.sound / 100 * .7; music.gain.value = G.S.set.music / 100 * .6; voice.gain.value = G.S.set.voice / 100 * 1.1; if (G.S.set.music > 0) play(); };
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
  G.sfx = name => { if (name === 'cheer' && bed) return; if (ctx && G.S.set.sound > 0 && FX[name]) try { FX[name](ctx.currentTime + .001); } catch (e) { } };

  // ---------- the commentator's voice ----------
  // caster.js picks the lines. Each is a piece of one long recording, [start, seconds, recording], and several can follow each other. The music steps back while the voice speaks.
  let talk = [], talkEnd = 0;
  G.decodeVoice = data => { let c = ctx; try { c = new OfflineAudioContext(1, 1, 24000); } catch (e) { } return decode(c, data); };
  G.voicePlay = bits => {
    if (!ctx || ctx.state !== 'running') return 0; G.voiceStop(); let t = ctx.currentTime + .03; const t0 = t;
    talk = bits.map(([at, len, buf]) => { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; s.connect(g).connect(voice); s.start(t, Math.max(0, at - .04), len + .14); t += len + .05; return { s, g }; });
    const d = duck.gain; d.cancelScheduledValues(t0); d.setTargetAtTime(.4, t0, .06); d.setTargetAtTime(1, t, .25); const h = hall.gain; h.cancelScheduledValues(t0); h.setTargetAtTime(.6, t0, .1); h.setTargetAtTime(1, t, .3); talkEnd = t; return t - t0;
  };
  G.voiceStop = () => { if (!ctx || ctx.currentTime > talkEnd) return; const t = ctx.currentTime; for (const { s, g } of talk) { g.gain.setTargetAtTime(0, t, .02); s.stop(t + .12); } talk = []; talkEnd = 0; duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(1, t, .25); hall.gain.cancelScheduledValues(t); hall.gain.setTargetAtTime(1, t, .3); };

  // ---------- the crowd ----------
  // One recording made by voice/crowd.py, [start, seconds] for each part. It follows the Sound effects volume and dips a little while the commentator speaks.
  // caster.js decides when they cheer. 'bed' is the murmur that never stops during a game. While it plays, the made-up cheer in FX stays quiet.
  const CROWD = { big: [.3, 5], mid: [5.6, 2.8], clap: [8.7, 2.4], aww: [11.4, 2.2], bed: [14, 8] };
  let fans = null, fetching = null, bed = null, shout = null, wanted = 0;
  G.crowdLoad = () => fans ? Promise.resolve() : fetching = fetching || fetch('voice/crowd.mp3?v=1').then(r => { if (!r.ok) throw Error('crowd'); return r.arrayBuffer(); }).then(G.decodeVoice).then(b => { fans = b; if (wanted) G.crowdBed(wanted); }).catch(() => { }).finally(() => { fetching = null; });
  // How loud the murmur is, 0 to stop it. Safe to call every frame.
  G.crowdBed = v => {
    wanted = v; if (!ctx || !fans || bed && bed.v === v || !bed && !v) return; const t = ctx.currentTime;
    if (!bed) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = fans; s.loop = true; s.loopStart = CROWD.bed[0]; s.loopEnd = CROWD.bed[0] + CROWD.bed[1]; g.gain.value = 0; s.connect(g).connect(hall); s.start(t, CROWD.bed[0] + Math.random() * 7); bed = { s, g }; }
    bed.v = v; bed.g.gain.cancelScheduledValues(t); bed.g.gain.setTargetAtTime(v, t, v ? .5 : .15); if (!v) { bed.s.stop(t + .8); bed = null; }
  };
  // One reaction at a time: a new one fades out the one before, but a smaller one never cuts off a cheer that has just begun. Returns its length.
  G.crowd = (name, vol = 1) => {
    if (!ctx || !fans || ctx.state !== 'running') return 0; const t = ctx.currentTime, [at, len] = CROWD[name];
    if (shout && t < shout.end) { if (vol < shout.vol && t < shout.t + 1.5) return 0; shout.g.gain.setTargetAtTime(0, t, .15); shout.s.stop(t + .8); }
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = fans; g.gain.value = vol; s.connect(g).connect(hall); s.start(t, at, len); shout = { s, g, vol, t, end: t + len }; return len;
  };

  // ---------- music ----------
  // Recorded songs from js/songs.js, fetched the first time they are needed. A song that can't load leaves silence.
  const kept = new Map(), GAP = .1; // file name -> the decoded song. Only the current song and the last two dances stay in memory.
  let want = null, at = null, cur = null, gr = null;
  const on = () => ctx && G.S.set.music > 0;
  const decode = (c, b) => new Promise((ok, no) => { c.decodeAudioData(b, ok, no)?.catch(() => { }); });
  // Songs can be several minutes long, so they are unpacked at a lower rate. That takes a third less memory, which phones run short of, and
  // loses nothing at the quality the MP3s are saved in. The data is copied, because decoding uses it up.
  G.decodeSong = data => { let c = ctx; try { c = new OfflineAudioContext(2, 1, 32000); } catch (e) { } return decode(c, data.slice(0)); };
  const load = (s, dance) => {
    if (kept.has(s.f)) { const k = kept.get(s.f); kept.delete(s.f); kept.set(s.f, k); return k.p; }
    const p = s.own ? G.decodeSong(s.own) : fetch('music/' + s.f + '.mp3').then(r => { if (!r.ok) throw Error(s.f); return r.arrayBuffer(); }).then(G.decodeSong);
    kept.set(s.f, { p, dance }); p.catch(() => kept.delete(s.f)); const same = [...kept].filter(([, k]) => !!k.dance === !!dance); for (const [f] of same.slice(0, -(dance ? 2 : 1))) kept.delete(f); return p;
  };
  const ramp = (g, v, len) => { const t = ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(v, t + len); };
  const start = (s, buf, vol, fade) => {
    const src = ctx.createBufferSource(), lv = ctx.createGain(), g = ctx.createGain(), from = s.len ? GAP : 0, t = ctx.currentTime + .02; src.buffer = buf; src.loop = true; if (s.len) { src.loopStart = GAP; src.loopEnd = GAP + s.len; }
    lv.gain.value = s.gain || 1; g.gain.value = 0; src.connect(lv).connect(g).connect(music); src.start(t, from); ramp(g, vol, fade); return { s, src, g, t };
  };
  const stop = (o, len) => { if (!o) return; ramp(o.g, 0, len); o.src.stop(ctx.currentTime + len + .05); };
  // The song before keeps playing until the next one is ready, so a slow connection never means silence. A song that fails is tried again.
  let again = 0; const play = cut => {
    if (!on()) return; clearTimeout(again); const s = want; if (cur && cur.s !== s && (!s || cut === true)) { stop(cur, .6); cur = null; } if (!s || cur?.s === s) return;
    load(s).then(b => { if (want !== s || cur?.s === s || !on()) return; stop(cur, .6); cur = start(s, b, gr?.now ? 0 : 1, .8); if (at !== 'menu') load(G.danceSong(G.S.look.dance), true).catch(() => { }); }).catch(() => { if (want === s) { clearTimeout(again); again = setTimeout(play, 4000); } });
  };
  addEventListener('online', () => play());
  // Downloads a world's song ahead of time, while the player looks at the world's page.
  const warmed = {}; G.warm = id => { const s = G.songFor(id); if (!on() || s.own || warmed[s.f]) return; warmed[s.f] = 1; fetch('music/' + s.f + '.mp3').then(r => r.arrayBuffer()).catch(() => { delete warmed[s.f]; }); };
  // The song for a place, 'menu', a world's id or 'final': the player's own (mysongs.js) or the game's. The final is in the Grand Arena, so a player's own song for the arena plays there too.
  const own = id => G.ownSongs?.[id === 'final' ? 'arena' : id];
  G.songFor = id => own(id) || (id === 'final' ? G.SONGS.final : G.SONGS.worlds[id]) || G.SONGS.menu;
  // Starts the song for a place: a world, 'menu', 'final', or nothing. Asking again for the song that is playing changes nothing.
  // With hip hop turned on, each visit to a world plays the next song of the mix. A player's own song for that world still wins.
  let mix = null, turn = Math.floor(Math.random() * 60);
  const songAt = () => at && (mix && !own(at) ? mix : G.songFor(at));
  G.music = w => { const to = w ? w.id || w : null; if (to !== at || !mix) mix = to && to !== 'menu' && G.S.set.tunes === 'hiphop' ? G.hipHop()[turn++ % G.hipHop().length] : null; at = to; want = songAt(); if (ctx) play(); };
  G.hipHop = () => [G.SONGS.menu, G.SONGS.worlds.arena, G.SONGS.worlds.city, ...G.SONGS.hiphop];
  G.musicAgain = () => { want = songAt(); if (ctx) play(); }; // after a player's own song is added, removed or loaded
  // The Music page plays any song by itself. G.music puts the usual one back. Fails if the song can't load.
  G.trySong = s => { want = s; if (!ctx || !s) { if (ctx) play(); return Promise.resolve(); } const p = load(s); play(true); return p; };
  G.songNow = () => want;
  // The song behind a dance. Call it every frame while someone dances: the other song goes quiet, and comes back when the calls stop.
  G.groove = id => {
    if (!on()) return; const s = G.danceSong(id); if (gr?.s === s) { gr.seen = performance.now(); return; } if (gr) endGroove(gr);
    const g = gr = { s, seen: performance.now(), now: null }; g.timer = setInterval(() => { if (performance.now() - g.seen > 350) endGroove(g); }, 120);
    load(s, true).then(b => { if (gr !== g) return; g.now = start(s, b, 1, .12); if (cur) ramp(cur.g, 0, .25); }).catch(() => { });
  };
  const endGroove = g => { clearInterval(g.timer); stop(g.now, .3); if (gr === g) gr = null; if (cur) ramp(cur.g, 1, .8); };
  // How many beats of the dance's song have been heard, so the dancers can step on the beat. Null while no song plays.
  G.songBeat = id => { const n = gr?.now; if (!n || n.s !== G.danceSong(id) || ctx.state !== 'running') return null; const t = ctx.currentTime - n.t - (ctx.outputLatency || 0) - .012; return t < 0 ? null : t * n.s.bpm / 60; };
  // Phones stop the sound for a call, a lock or another app, and don't always give it back. So it is woken on return and on the next tap,
  // and restarted if it says it is running while its clock stands still.
  const wake = () => { if (!ctx || document.hidden) return; if (ctx.state !== 'running') ctx.resume().catch(() => { }); const t = ctx.currentTime; clearTimeout(check); check = setTimeout(() => { if (!document.hidden && ctx.state === 'running' && ctx.currentTime === t) ctx.suspend().then(() => ctx.resume()).catch(() => { }); }, 700); }; let check = 0;
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend().catch(() => { }) : wake(); }); addEventListener('pageshow', wake); addEventListener('focus', wake);
  for (const e of ['pointerup', 'touchend', 'click']) addEventListener(e, () => { if (ctx && ctx.state !== 'running') wake(); }, true);
})();
