// Victory dances: the list, and how each one moves. All animated for this game, with a beat made on the fly in audio.js.
(() => {
  // cost in coins (0 is free for everyone), bpm: speed of the beat, pad: keeps the paddle in hand.
  const D = [
    { id: 'hop', n: 'Happy hop', d: 'Arms up and jump for joy.', cost: 0, bpm: 132 },
    { id: 'side', n: 'Side step', d: 'Step, together, clap.', cost: 0, bpm: 116 },
    { id: 'pump', n: 'Fist pump', d: 'Punch the sky, one arm at a time.', cost: 0, bpm: 126 },
    { id: 'twist', n: 'The twist', d: 'Swivel your hips and get low.', cost: 0, bpm: 150 },
    { id: 'shoulder', n: 'Shoulder bounce', d: 'Drop your shoulders to the beat.', cost: 80, bpm: 104 },
    { id: 'bus', n: 'Bus stop', d: 'The 70s line dance: grapevines, struts and a chicken flap.', cost: 100, bpm: 134 },
    { id: 'disco', n: 'Disco point', d: 'Point up, point down, hand on your hip.', cost: 100, bpm: 120 },
    { id: 'stink', n: 'Something stinks', d: 'Hold your nose and wave the smell away.', cost: 80, bpm: 104 },
    { id: 'swing', n: 'Hop and swing', d: 'Shoot style: hop on one foot, swing the other leg, wave an arm.', cost: 150, bpm: 132 },
    { id: 'sway', n: 'High hand sway', d: 'Nae Nae style: one hand up, get low and rock.', cost: 150, bpm: 100 },
    { id: 'fly', n: 'Take flight', d: 'Crank it up, then lean out and fly.', cost: 200, bpm: 138 },
    { id: 'lean', n: 'Smooth lean', d: 'Hip-hop swagger: rock to the side and slick back your hair.', cost: 150, bpm: 96 },
    { id: 'run', n: 'Running man', d: 'Run hard and go nowhere.', cost: 150, bpm: 118 },
    { id: 'bang', n: 'Headbanger', d: 'Hard rock: feet wide, fists up, hair flying.', cost: 150, bpm: 144, kit: 'rock' },
    { id: 'two', n: 'Country two-step', d: 'Quick, quick, slow, slow, then tap your heels and tip your hat.', cost: 150, bpm: 132, kit: 'country' },
    { id: 'robot', n: 'Robot', d: 'Stiff arms and sharp turns.', cost: 150, bpm: 108 },
    { id: 'dembow', n: 'Dembow bounce', d: 'Reggaeton style: low knees, loose shoulders and rolling hands.', cost: 200, bpm: 94, kit: 'dembow' },
    { id: 'fiesta', n: 'Party starter', d: 'Latin party style: step, spin and get every hand in the air.', cost: 200, bpm: 126, kit: 'fiesta' },
    { id: 'afro', n: 'Afro bounce', d: 'Afrobeats style: low, loose and kicking.', cost: 200, bpm: 112 },
    { id: 'piano', n: 'Piano slide', d: 'Amapiano style: quick feet and easy shoulders.', cost: 200, bpm: 113 },
    { id: 'strut', n: 'Marching strut', d: 'High knees and a sharp arm, like a parade leader.', cost: 200, bpm: 126 },
    { id: 'skip', n: 'End zone skip', d: 'Griddy style: skip on your heels, swing your arms, show off.', cost: 200, bpm: 136 },
    { id: 'shuffle', n: 'Club shuffle', d: 'Glide side to side, then run on the spot.', cost: 250, bpm: 128 },
    { id: 'glide', n: 'Moon glide', d: 'Slide backward as if the floor were ice.', cost: 250, bpm: 112 },
    { id: 'guitar', n: 'Paddle guitar', d: 'Your paddle is the guitar. Rock out.', cost: 250, bpm: 138, pad: 1 },
    { id: 'cart', n: 'Cartwheels', d: 'One way, then back again.', cost: 300, bpm: 116 },
    { id: 'flip', n: 'Backflip', d: 'Tuck, flip and stick the landing.', cost: 400, bpm: 116 },
    { id: 'break', n: 'Breakdance', d: 'Footwork, a back spin and a freeze.', cost: 500, bpm: 108 },
  ];
  G.DANCES = G.ITEMS.dance = D; G.danceOf = id => D.find(d => d.id === id) || D[0];
  G.look0 = G.defaultLook; G.defaultLook = () => ({ ...G.look0(), dance: 'hop' });
  const foe = G.foeLook; G.foeLook = (name, wid) => ({ ...foe(name, wid), dance: D[G.hash(name + 'dance') % D.length].id });

  const PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k;
  // The player faces +z with their own right hand at -x, which holds the paddle. L parts are on the -x side.
  // Arms: x below 0 lifts forward, z lifts outward (below 0 for L, above 0 for R). Legs: x below 0 lifts forward. Knees: x above 0 bends.
  const bend = (p, a, open = 0) => { p.lL[0] -= a; p.lR[0] -= a; p.kL[0] += a * 2; p.kR[0] += a * 2; p.lL[2] -= open; p.lR[2] += open; };
  const arms = (p, x, z, e, ez = 0) => { p.aL = [x, 0, -z]; p.aR = [x, 0, z]; p.eL = [e, 0, -ez]; p.eR = [e, 0, ez]; };
  const hipHand = (p, s) => { p['a' + s] = [.25, 0, s === 'L' ? -.95 : .95]; p['e' + s] = [-.35, 0, s === 'L' ? 1.75 : -1.75]; };
  const clap = (p, k) => { arms(p, mix(-.35, -1.15, k), mix(.45, -.25, k), mix(-.9, -.75, k)); };
  // One running step on the spot: the knee comes up while the other foot slides back.
  const runStep = (p, b) => { const f = b % 1, odd = Math.floor(b) % 2, A = odd ? 'L' : 'R', B = odd ? 'R' : 'L', up = f < .5 ? sin(f * PI) : 1 - ss(.5, 1, f), q = ss(.1, .9, f); p['l' + A][0] = -1.25 * up - .25 * q; p['k' + A][0] = 1.35 * up + .25 * q; p['l' + B][0] = mix(-.25, .5, q); p['k' + B][0] = mix(.25, .15, q); return odd ? 1 : -1; };
  const ROBOT = [[-1.57, -.25, 0, 0, -1.57, 0, .55], [0, -.25, -1.57, -1.57, -1.57, 0, -.55], [0, -1.57, -1.57, 1.57, 0, 0, 0], [0, -1.57, 1.57, -1.57, 0, 0, 0], [-1.57, -.1, 0, -1.57, -.1, 0, .35], [-1.57, -.1, -1.57, -1.57, -.1, 0, -.35], [0, -1.2, 0, 0, -1.2, 0, .7], [-.4, -.3, -1.2, -.4, -.3, -1.2, 0]];

  const MOVE = {
    hop(b, p) { const j = abs(sin(PI * b)); p.y = j * .2; arms(p, 0, 2.6 + .2 * j, 0); bend(p, .3 * (1 - j)); p.head[2] = .1 * sin(PI * b / 2); },
    side(b, p) {
      const t = b % 4, half = t < 2 ? 0 : 1, f = t % 2, s = half ? -1 : 1, q = ss(0, .8, f); p.x = .32 * (half ? mix(1, -1, q) : mix(-1, 1, q)); const open = sin(PI * Math.min(1, f / 1.15)) * .42; p.lL[2] = -open; p.lR[2] = open; bend(p, .16 + .14 * abs(sin(PI * b)));
      clap(p, ss(.75, 1, f) * (1 - ss(1.25, 1.7, f))); p.torso[2] = -.12 * s * sin(PI * f / 2); p.torso[1] = .2 * s * cos(PI * f / 2); p.head[2] = .1 * s;
    },
    pump(b, p) { const two = Math.floor(b / 4) % 2, A = two ? 'R' : 'L', B = two ? 'L' : 'R', s = two ? 1 : -1, u = .5 - .5 * cos(2 * PI * b); p['a' + A] = [-.2, 0, s * mix(1.9, 2.75, u)]; p['e' + A] = [0, 0, s * mix(1.5, .1, u)]; hipHand(p, B); bend(p, .12 + .25 * (1 - u), .12); p.torso[1] = -.25 * s; p.torso[2] = .1 * s * u; p.head[0] = -.2 * u; },
    twist(b, p) { const w = sin(PI * b), low = .3 + .28 * (.5 - .5 * cos(PI * b / 4)); p.hip[1] = .65 * w; p.torso[1] = -1.15 * w; bend(p, low, .1); p.lL[0] += .12 * w; p.lR[0] -= .12 * w; arms(p, -.65, .55, -1.5); p.aL[0] -= .4 * w; p.aR[0] += .4 * w; p.torso[0] = .12; p.head[1] = .5 * w; },
    shoulder(b, p) { const dbl = sin(2 * PI * b), s = Math.floor(b / 2) % 2 ? 1 : -1, f = ss(0, .35, (b / 2) % 1); p.torso[2] = .26 * mix(-s, s, f) + .07 * dbl; p.torso[1] = .3 * mix(-s, s, f); p.torso[0] = .16 + .12 * dbl; bend(p, .22 + .14 * abs(sin(PI * b)), .16); p.hip[2] = -.08 * mix(-s, s, f); arms(p, -.25 + .2 * dbl, .5 + .12 * dbl, -1.15); p.head[2] = -.12 * mix(-s, s, f); p.head[0] = -.12 * dbl; },
    bus(b, p) {
      const t = b % 20, k = Math.floor(t / 4), f = t % 4, st = Math.floor(f), g = ss(0, .8, f % 1), step = Math.min(3, st + g), sw = sin(PI * (f % 1)); bend(p, .1 + .1 * (1 - sw)); const X = .62, sg = [1, -1][k];
      if (k < 2) { // grapevine out and back: side, cross in front, side, touch and clap
        p.x = sg > 0 ? X * step / 3 : X * (1 - step / 3); const lead = sg > 0 ? 'R' : 'L', oth = sg > 0 ? 'L' : 'R'; if (st === 0 || st === 2) p['l' + lead][2] += sg * .4 * sw; else if (st === 1) { p['l' + oth][2] += sg * .5 * sw; p['l' + oth][0] -= .3 * sw; } else p['l' + oth][2] -= sg * .12;
        clap(p, st === 3 ? sin(PI * Math.min(1, (f % 1) * 1.3)) : 0); p.torso[1] = sg * .15; p.torso[2] = -.06 * sg;
      } else if (k < 4) { // strut back three, then forward three, with a toe touch each time
        const back = k === 2; p.z = back ? -.55 * step / 3 : -.55 * (1 - step / 3); const A = st % 2 ? 'L' : 'R', B = st % 2 ? 'R' : 'L', a = (back ? 1 : -1) * .5 * sw; if (st < 3) { p['l' + A][0] += a - .15 * sw; p['k' + A][0] += .5 * sw; p['l' + B][0] -= a * .6; } else p.lL[2] -= .45 * sw;
        const q = sin(PI * f); arms(p, 0, .3, -1.1); p.aL[0] = .6 * q; p.aR[0] = -.6 * q; if (st === 3) { p.aR = [-.2, 0, 2.5]; p.eR = [0, 0, 0]; hipHand(p, 'L'); } p.torso[2] = .07 * q;
      } else { // two hops, then heels click and elbows flap
        if (f < 2) { p.y = .14 * sw; p.z = .22 * (st ? 1 - g : g); arms(p, -.5, .5, -1.3); } else { const w = abs(sin(2 * PI * f)); arms(p, -.1, .5 + .75 * w, -2); p.lL[2] = -.16 * w; p.lR[2] = .16 * w; p.torso[0] = .22; p.head[0] = .15 * w; }
      }
    },
    disco(b, p) { const t = b % 2, u = t < 1 ? ss(0, .3, t) : 1 - ss(1, 1.3, t), o = Math.floor(b / 8) % 2, A = o ? 'R' : 'L', s = o ? 1 : -1; p['a' + A] = [mix(-.75, -.25, u), 0, s * mix(-.55, 2.45, u)]; p['e' + A] = [mix(-.15, 0, u), 0, 0]; hipHand(p, o ? 'L' : 'R'); const w = mix(-1, 1, u) * s; p.hip[2] = .14 * w; p.torso[2] = .02 - .24 * w; p.torso[1] = .25 * w; p.lL[2] = -.22 - .14 * w; p.lR[2] = .22 - .14 * w; p[w > 0 ? 'lL' : 'lR'][0] -= .3; p[w > 0 ? 'kL' : 'kR'][0] += .6; p.head[1] = .45 * w; p.head[0] = -.22 * u; },
    lean(b, p) {
      const t = b % 8, right = t < 4, s = right ? -1 : 1, A = right ? 'L' : 'R', B = right ? 'R' : 'L', f = t % 4, r = sin(PI * f), on = ss(0, .6, f) * (1 - ss(3.5, 4, f)); // rock to one side, hand past the hair twice, then the other side
      p.torso[2] = -s * (.32 * on + .08 * r); p.hip[2] = s * .14 * on; p.x = s * .16 * on; bend(p, .32 + .12 * abs(sin(PI * b)), .14); p['l' + B][2] += -s * .14 * on; p.torso[0] = -.08; p.torso[1] = s * .25 * on;
      const q = .5 - .5 * cos(PI * f); p['a' + A] = [mix(-.9, .1, q), 0, s * mix(2.05, 2.35, q)]; p['e' + A] = [mix(-.55, .1, q), 0, s * mix(1.15, 1.05, q)]; p['a' + B] = [.1 + .3 * r, 0, -s * .35]; p['e' + B] = [-.75, 0, 0]; p.head[2] = s * .2 * on; p.head[1] = -s * .25 * on;
    },
    stink(b, p) { // pinch the nose, fan the air, lean away from the smell, then a big sniff to check and a shake of the head
      const t = b % 12, chk = ss(8, 8.6, t) * (1 - ss(9.6, 10, t)), yuck = ss(9.8, 10.1, t) * (1 - ss(11.6, 12, t)), w = sin(2 * PI * b), sway = sin(PI * b / 2);
      p.reach = 1.22; p.aL = [-2.17, 0, .43]; p.eL = [0, 0, .04]; p.aR = [-1.5 + .1 * abs(w), 0, .14 + .34 * w]; p.eR = [-.75, 0, -.3 + .7 * w]; p.torso[0] = -.2 + .42 * chk - .12 * yuck; p.torso[2] = .1 * sway * (1 - chk); p.torso[1] = .3 * yuck * sin(2 * PI * b); p.hip[2] = -.06 * sway;
      bend(p, .14 + .08 * abs(sin(PI * b)) + .12 * chk, .1); p.head[0] = .22 + p.torso[0] * .7; if (yuck) p.y = .07 * abs(sin(PI * b)) * yuck;
    },
    skip(b, p) { // skips on alternate heels with both arms swinging to the same side, then brushes a shoulder and points to the crowd
      const t = b % 16, f = b % 1, o = Math.floor(b) % 2, K = o ? 'L' : 'R', B = o ? 'R' : 'L', s = o ? -1 : 1, up = sin(PI * f), show = ss(12, 12.4, t) * (1 - ss(15.6, 16, t)), go = 1 - show; p.y = .075 * up * go; p.torso[0] = .2 * go - .08 * show;
      p['l' + K][0] = -.75 * up * go; p['k' + K][0] = .12; p['l' + K][2] += s * .16 * up; p['l' + B][0] += .22 * up * go; p['k' + B][0] += .5 * up * go; bend(p, .12 + .1 * (1 - up)); p.z = .3 * sin(PI * Math.min(t, 12) / 6) * go; p.hip[1] = s * .25 * up * go; p.torso[1] = -s * .35 * up * go;
      const q = cos(PI * b), br = sin(2 * PI * b); p.aL = [.1 - .5 * abs(q), 0, -.35 + .5 * q]; p.aR = [.1 - .5 * abs(q), 0, .35 + .5 * q]; p.eL = [-.45, 0, 0]; p.eR = [-.45, 0, 0]; p.head[2] = .1 * q;
      if (show) { const late = ss(14, 14.3, t), a = [mix(-1.15 - .12 * br * (1 - late), -.35, late), 0, mix(.45, -2.2, late)], e = [mix(-1.95, 0, late), 0, mix(.55, 0, late)]; p.aL = p.aL.map((v, i) => mix(v, a[i], show)); p.eL = p.eL.map((v, i) => mix(v, e[i], show)); const h = [.25, 0, .95], g = [-.35, 0, -1.75]; p.aR = p.aR.map((v, i) => mix(v, h[i], show)); p.eR = p.eR.map((v, i) => mix(v, g[i], show)); p.head[1] = -.35 * show; p.hip[2] = .1 * show; }
    },
    swing(b, p) { // hops on one foot while one hand sweeps back and forth over the head while the other leg swings front to back; then the other side
      const t = b % 16, o = t < 8 ? 0 : 1, f = t % 8, on = ss(0, .6, f) * (1 - ss(7.4, 8, f)), s = o ? -1 : 1, A = o ? 'L' : 'R', B = o ? 'R' : 'L', w = sin(PI * b), c = cos(PI * b), hop = abs(w); // A: the arm that waves, B: the leg that swings
      p['a' + A] = [.36 * on, 0, s * mix(.4, 2.82 + .4 * w, on)]; p['e' + A] = [0, 0, s * (.3 + .4 * w) * on]; p.reach = 1 + .68 * on; hipHand(p, B); p['l' + B][0] = -(.12 + .85 * c) * on; p['k' + B][0] = (.12 + .4 * Math.max(0, -c)) * on; p['l' + B][2] += (o ? 1 : -1) * .1 * on; p['l' + A][0] += .08; p['k' + A][0] += .1 + .1 * hop; p.y = .1 * hop * on; p.x = s * .2 * (.5 - .5 * cos(PI * b / 4)) * on;
      p.torso[0] = .12 * c * on; p.torso[2] = -s * (.1 + .07 * w) * on; p.torso[1] = s * .15 * c * on; p.hip[2] = s * .06 * on; p.head[2] = (s * .2 + .06 * w) * on; p.head[0] = .12 * on; if (on < 1) bend(p, .18 * (1 - on));
    },
    sway(b, p) { // low and wide, rocking from foot to foot with one palm up high; the hands trade places every eight beats
      const o = Math.floor(b / 8) % 2, f = b % 8, on = ss(0, .7, f) * (1 - ss(7.4, 8, f)), s = o ? -1 : 1, A = o ? 'L' : 'R', B = o ? 'R' : 'L', w = sin(PI * b / 2), d = sin(PI * b); bend(p, .4 + .1 * abs(d), .26);
      p.hip[2] = -.13 * w; p.torso[2] = .24 * w; p.torso[1] = .22 * w - s * .15 * on; p.torso[0] = .1 + .05 * d; p.x = -.1 * w; p.lL[2] += .1 * w; p.lR[2] += .1 * w; p.reach = 1 + .2 * on;
      p['a' + A] = [.12 * on, 0, s * (mix(.4, 2.62, on) + .16 * d)]; p['e' + A] = [0, 0, s * .2 * d * on]; p['a' + B] = [-.55 + .3 * d, 0, -s * .5]; p['e' + B] = [-.9 - .2 * d, 0, 0]; p.head[2] = -.12 * w + s * .12 * on; p.head[1] = -s * .2 * on;
    },
    fly(b, p) { // four beats of cranking up with crossed steps, then out on one leg with both arms stretched ahead
      const t = b % 16, o = t < 8 ? 0 : 1, f = t % 8, s = o ? -1 : 1, B = o ? 'R' : 'L', S = o ? 'L' : 'R', out = ss(3.9, 4.6, f) * (1 - ss(7.2, 7.9, f)), pre = 1 - out, w = sin(PI * f), h = abs(w), c = Math.floor(f) % 2 ? 1 : -1, g = sin(PI * b);
      p.y = .08 * h * pre * (f < 4 ? 1 : 0); p.lL[2] = -.05 - .28 * h * c * pre; p.lR[2] = .05 - .28 * h * c * pre; bend(p, .16 * pre + .1 * out); arms(p, -.95 + .35 * w * pre, .1, -1.1 - .35 * w); p.torso[1] = .25 * w * pre;
      p.torso[0] = .1 * pre + 1.02 * out; p['l' + B][0] = mix(p['l' + B][0], .95, out); p['k' + B][0] = mix(p['k' + B][0], .2, out); p['l' + S][0] = mix(p['l' + S][0], -.22, out); p.hip[0] = .22 * out; p.z = .22 * out;
      for (const [q, k] of [['L', -1], ['R', 1]]) { p['a' + q] = p['a' + q].map((v, i) => mix(v, [-2.5, 0, k * (.42 + .14 * g)][i], out)); p['e' + q] = p['e' + q].map(v => mix(v, 0, out)); } p.torso[2] = s * .14 * sin(PI * b / 2) * out; p.yaw = s * 1.05 * out; p.reach = 1 + .22 * out; p.head[0] = -.2 * out;
    },
    run(b, p) { const s = runStep(p, b), q = sin(PI * (b % 1)); p.torso[0] = .16; arms(p, -.5, .2, -1.45); p.aL[0] += s * .8 * q; p.aR[0] -= s * .8 * q; p.torso[1] = s * .16 * q; p.y = .03 * q; },
    bang(b, p) { // the head snaps down on every beat; four beats low, four with a fist in the air
      const t = b % 16, f = b % 1, dn = f < .35 ? ss(0, .35, f) : 1 - ss(.35, 1, f), up = ss(8, 8.5, t) * (1 - ss(15.4, 16, t)), sw = sin(PI * b / 2); bend(p, .3 + .14 * dn, .32); p.lL[0] += .2; p.lR[0] -= .2; p.torso[0] = .12 + .42 * dn; p.head[0] = .1 + .75 * dn; p.torso[1] = .16 * sw; p.head[2] = .2 * sw * (1 - up);
      arms(p, -.55 - .35 * dn, .45, -1.5 + .3 * dn); const lo = p.aR, le = p.eR, a = [0, 0, 2.65 - .25 * dn], e = [0, 0, .35 * dn]; p.aR = lo.map((v, i) => mix(v, a[i], up)); p.eR = le.map((v, i) => mix(v, e[i], up)); p.torso[0] -= .14 * up;
    },
    two(b, p) { // quick, quick, slow, slow to one side and back, thumbs in the belt, then heels and a tip of the hat
      const t = b % 16, k = Math.floor(t / 6), f = t % 6, s = k ? -1 : 1, hip = q => { p['a' + q] = [.05, 0, q === 'L' ? -.62 : .62]; p['e' + q] = [-.75, 0, q === 'L' ? 1.15 : -1.15]; }; hip('L'); hip('R');
      if (t < 12) { // steps land at 0, 1, 2 and 4
        const i = f < 1 ? 0 : f < 2 ? 1 : f < 4 ? 2 : 3, len = i < 2 ? 1 : 2, u = (f - [0, 1, 2, 4][i]) / len, g = ss(0, .75, u), sw = sin(PI * Math.min(1, u / .8)), A = (i % 2 === 0) === (s > 0) ? 'R' : 'L', at = (i + g) / 4; p.x = s * mix(-.42, .42, at); p.yaw = s * .55;
        p['l' + A][0] -= .5 * sw; p['k' + A][0] += .55 * sw; p['l' + A][2] += (A === 'R' ? 1 : -1) * .14 * sw; bend(p, .1 + .1 * (1 - sw)); p.torso[2] = -s * .07 * cos(PI * f / 3); p.torso[1] = s * .1 * sw; p.head[1] = -s * .35; p.y = .025 * sw;
      } else { const q = t - 12, A = Math.floor(q) % 2 ? 'L' : 'R', u = sin(PI * (q % 1)), tip = ss(1.8, 2.3, q) * (1 - ss(3.6, 4, q)); p.x = -.42; if (q < 2) { p['l' + A][0] -= .7 * u; p['l' + A][2] += (A === 'R' ? 1 : -1) * .12 * u; } bend(p, .08); p.aL = p.aL.map((v, i) => mix(v, [-2.5, 0, .3][i], tip)); p.eL = p.eL.map((v, i) => mix(v, [0, 0, 0][i], tip)); p.reach = 1 + .36 * tip; p.head[0] = .32 * tip; p.torso[0] = .14 * tip; }
    },
    dembow(b, p) { // stays low and bounces twice a beat, shoulders rolling, side to side; the second half rolls the hands
      const t = b % 16, d = sin(2 * PI * b), w = sin(PI * b), h = sin(PI * b / 2), roll = ss(8, 8.6, t) * (1 - ss(15.4, 16, t)); bend(p, .46 + .09 * d, .22); p.x = .22 * sin(PI * b / 4); p.hip[2] = .1 * w; p.hip[1] = .16 * w; p.torso[2] = -.17 * w; p.torso[1] = .26 * h; p.torso[0] = .2 + .07 * d; p.lL[2] -= .1 * Math.max(0, w); p.lR[2] += .1 * Math.max(0, -w);
      const a = 2 * PI * b; arms(p, -.7 + .3 * d, .55, -1.1); p.aL[0] += .4 * w; p.aR[0] -= .4 * w; const L = [-1.05 + .28 * sin(a), 0, .18], R = [-1.05 - .28 * sin(a), 0, -.18], el = -1.15 + .3 * cos(a), er = -1.15 - .3 * cos(a); p.aL = p.aL.map((v, i) => mix(v, L[i], roll)); p.aR = p.aR.map((v, i) => mix(v, R[i], roll)); p.eL = [mix(p.eL[0], el, roll), 0, .35 * roll]; p.eR = [mix(p.eR[0], er, roll), 0, -.35 * roll]; p.head[2] = .12 * w; p.head[0] = .06 * d;
    },
    fiesta(b, p) { // step and touch with a hand circling up high, a full spin, then both hands pump the air
      const t = b % 16, w = sin(PI * b / 2), f = b % 1, c = 2 * PI * b / 2, h = abs(sin(PI * b)); bend(p, .16 + .12 * (1 - h), .08); p.hip[2] = .1 * w; p.torso[2] = -.1 * w; p.reach = 1.2;
      if (t < 8) { p.x = .3 * -cos(PI * b / 2); const o = Math.floor(b / 2) % 2 ? 'R' : 'L'; p['l' + o][2] += (o === 'R' ? 1 : -1) * .3 * h; const A = t < 4 ? 'R' : 'L', s = t < 4 ? 1 : -1; hipHand(p, t < 4 ? 'L' : 'R'); p['a' + A] = [.22 * cos(c), 0, s * (2.55 + .22 * sin(c))]; p['e' + A] = [-.2 * sin(c), 0, s * .25 * cos(c)]; }
      else if (t < 10) { const u = ss(8, 9.8, t); p.yaw = 2 * PI * u; p.x = -.3 * cos(PI * 4) * (1 - u); arms(p, 0, mix(1, 2.4, u), -.2); p.lL[0] -= .3 * h; p.kL[0] += .5 * h; }
      else { const u = f < .4 ? ss(0, .4, f) : 1 - ss(.4, 1, f); arms(p, .15, mix(2.05, 2.75, u), 0, mix(.95, .05, u)); p.y = .11 * h; p.torso[1] = .2 * w; p.head[0] = -.15 * u; }
    },
    robot(b, p) {
      const i = Math.floor(b) % 8, a = ROBOT[(i + 7) % 8], c = ROBOT[i], k = ss(0, .22, b % 1), q = a.map((v, n) => mix(v, c[n], k)), tick = .03 * sin(b * PI * 8) * (1 - ss(.22, .5, b % 1)); // snaps into each pose, with a tiny shake
      p.aL = [q[0], 0, -abs(q[1])]; p.eL = [q[2], 0, 0]; p.aR = [q[3], 0, abs(q[4])]; p.eR = [i === 2 || i === 3 ? -q[2] : q[2] * .5, 0, 0]; if (abs(q[1]) > .9) { p.eL = [q[2], 0, 0]; p.eR = [-q[2], 0, 0]; p.aL[0] = p.aR[0] = 0; }
      p.torso[1] = q[6] + tick; p.head[1] = -q[6] * .8; bend(p, .06, .08); p.torso[2] = tick; const h = i % 4; if (h === 1) { p.lR[0] = -.5 * sin(PI * (b % 1)); p.kR[0] = .8 * sin(PI * (b % 1)); }
    },
    afro(b, p) {
      const w = sin(PI * b), o = Math.floor(b / 2) % 2, f = (b % 2) / 2, K = o ? 'L' : 'R', s = o ? -1 : 1, kick = sin(PI * ss(.45, 1, f)); bend(p, .44 + .12 * sin(2 * PI * b), .26); p['l' + K][0] -= .55 * kick; p['k' + K][0] -= .55 * kick; p['l' + K][2] += s * .2 * kick;
      p.torso[0] = .3; p.torso[1] = .42 * w; p.hip[1] = -.2 * w; p.hip[2] = .07 * w; arms(p, -.75, .4, -1.15); p.aL[0] += .65 * w; p.aR[0] -= .65 * w; p.aL[2] -= .25 * abs(w); p.aR[2] += .25 * abs(w); p.head[2] = .12 * w; p.x = .14 * sin(PI * b / 4);
    },
    piano(b, p) {
      const q = sin(2 * PI * b), w = sin(PI * b), t = b % 8, sl = t < 4 ? ss(0, 3.6, t) : 1 - ss(4, 7.6, t); p.x = mix(-.45, .45, sl); bend(p, .36 + .08 * abs(q), .12); // little heel and toe taps while the body stays easy
      p.lL[2] -= .3 * Math.max(0, q); p.lL[0] -= .22 * Math.max(0, q); p.lR[2] += .3 * Math.max(0, -q); p.lR[0] -= .22 * Math.max(0, -q); p.hip[1] = .25 * q; p.torso[1] = -.3 * q + .2 * w; p.torso[2] = .2 * w; p.torso[0] = .22 + .09 * cos(PI * b);
      const lift = ss(4, 4.6, t) * (1 - ss(7.4, 8, t)); arms(p, mix(-.35, -1.15, lift), mix(.55, .85, lift), mix(-.85, -.7, lift)); p.aL[0] += .35 * w; p.aR[0] -= .35 * w; p.eL[0] -= .3 * q; p.eR[0] += .3 * q; p.head[2] = -.14 * w;
    },
    strut(b, p) { const f = b % 1, o = Math.floor(b) % 2, A = o ? 'L' : 'R', up = sin(PI * f), t = b % 8, arm = t < 4 ? 'R' : 'L', s = t < 4 ? 1 : -1, k = ss(0, .3, f), hi = Math.floor(t) % 2; p['l' + A][0] = -1.4 * up; p['k' + A][0] = 1.5 * up; hipHand(p, t < 4 ? 'L' : 'R'); const a = hi ? k : 1 - k; p['a' + arm] = [mix(-1.35, -.1, a), 0, s * mix(.1, 2.75, a)]; p['e' + arm] = [0, 0, 0]; p.torso[0] = -.14 - .1 * up; p.torso[1] = s * .2; p.torso[2] = (o ? -1 : 1) * .08 * up; p.hip[2] = (o ? 1 : -1) * .08 * up; p.head[1] = s * .35 * (hi ? 1 : -.2); p.z = .16 * sin(PI * b / 4); },
    shuffle(b, p) {
      const t = b % 8; if (t < 4) { const s = t < 2 ? 1 : -1, f = t % 2, K = s > 0 ? 'R' : 'L', B = s > 0 ? 'L' : 'R', u = abs(sin(PI * f)); p.x = .4 * (s > 0 ? ss(0, 2, f) * 2 - 1 : 1 - ss(0, 2, f) * 2); p.hip[1] = .4 * cos(PI * f); bend(p, .14); p['l' + K][2] += s * .75 * u; p['l' + B][0] -= .1; p['k' + B][0] += .15 * u; p.torso[2] = s * .2 * u; arms(p, -.2, .75 + .75 * u, -.35); p.torso[1] = -.4 * cos(PI * f); }
      else { p.x = -.4 * (1 - ss(4, 5.5, t)); MOVE.run(b, p); }
    },
    glide(b, p) {
      const t = b % 16, m = t < 8 ? 1 : -1, f = t % 8, go = Math.min(6, f), stp = go % 1, o = Math.floor(go) % 2; p.x = m * mix(.85, -.85, Math.min(1, go / 6)); p.yaw = m * PI / 2 + (f > 6 ? -m * PI * 3 * ss(6, 7.7, f) : 0); // side on while sliding back, then a spin and the other way
      if (f < 6) { const A = o ? 'L' : 'R', B = o ? 'R' : 'L', q = ss(0, 1, stp); p['l' + A][0] = mix(-.42, .3, q); p['k' + A][0] = .04; p['l' + B][0] = mix(.18, -.42, q); p['k' + B][0] = mix(.75, .1, ss(.3, 1, stp)) * (1 - .2 * q); const w = cos(PI * go); arms(p, 0, .22, -.5); p.aL[0] = .45 * w; p.aR[0] = -.45 * w; p.torso[0] = .12; p.head[0] = .1 * w; }
      else { const u = ss(7.2, 7.7, f); arms(p, -.7 * (1 - u), .1, -1.7 * (1 - u)); p.aR = [-.2 * u - .7 * (1 - u), 0, mix(.1, 2.6, u)]; p.torso[2] = -.1 * u; }
    },
    guitar(b, p) { const q = sin(2 * PI * b), t = b % 8, w = sin(PI * b), solo = ss(4, 4.5, t) * (1 - ss(7.5, 8, t)); p.aR = [-1.05 - .25 * solo, 0, .95]; p.eR = [-.55 - .2 * abs(q) * solo, 0, 0]; p.aL = [-.35 + .22 * q, 0, -.42]; p.eL = [-1.3 + .3 * q, 0, .55]; bend(p, .2 + .1 * abs(w) + .22 * solo, .24); p.torso[0] = mix(.18 + .16 * w, -.35, solo); p.torso[2] = .1; p.head[0] = mix(.28 * w, -.15, solo); p.head[2] = .12 * w; if (!solo) p.lR[0] -= .3 * Math.max(0, w); },
    cart(b, p) {
      const t = b % 8, s = t < 4 ? 1 : -1, f = t % 4, k = ss(.6, 2.7, f), a = 2 * PI * k, inv = (1 - cos(a)) / 2, up = ss(.1, .6, f) * (1 - ss(3.4, 4, f)); p.rz = -s * a; p.x = s * mix(-.75, .75, k); const on = k > 0 && k < 1; p.hy = on ? .6 + .36 * inv : 0; p.reach = 1 + .22 * inv; // turns over the hands with the legs wide
      arms(p, -.1 * up, mix(.3, 2.85, up), mix(-.4, 0, up)); const o = on ? sin(PI * k) : 0; p.lL[2] = -.12 - .75 * o; p.lR[2] = .12 + .75 * o; if (!on) bend(p, .3 * (1 - up) + .3 * ss(2.7, 2.85, f) * (1 - ss(2.9, 3.4, f))); p.head[0] = -1 * inv;
    },
    flip(b, p) {
      const t = b % 6, k = ss(.9, 2.3, t), air = t > .9 && t < 2.3, u = (t - .9) / 1.4, tuck = air ? sin(PI * u) : 0, low = ss(0, .75, t) * (1 - ss(.75, .95, t)) + ss(2.25, 2.4, t) * (1 - ss(2.45, 3, t)), end = ss(2.6, 3.1, t) * (1 - ss(5.6, 6, t)); p.rx = -2 * PI * k; if (air) p.hy = .62 + 3.3 * u * (1 - u);
      bend(p, .62 * low); p.lL[0] -= 1.75 * tuck; p.lR[0] -= 1.75 * tuck; p.kL[0] += 1.9 * tuck; p.kR[0] += 1.9 * tuck; p.torso[0] = .4 * low + .25 * tuck; arms(p, .7 * low - 1.1 * tuck - .15, mix(.25, 2.5, end), -.3 - .7 * tuck + .3 * end); if (t > .7 && t < 1.15) arms(p, -2.6, .2, 0); if (end) { p.y = .08 * abs(sin(PI * b)) * end; p.torso[0] -= .08; }
    },
    break(b, p) {
      const t = b % 13; if (t < 3.4) { const w = sin(PI * t), o = Math.floor(t) % 2; bend(p, .22, .08); const K = o ? 'L' : 'R', s = o ? -1 : 1, u = abs(w); p['l' + K][0] -= .75 * u; p['l' + K][2] -= s * .42 * u; p['k' + K][0] -= .1; p.y = .05 * u; arms(p, -.9 * (1 - u), mix(-.3, 1.2, u), -1.1 * (1 - u) - .1); p.torso[1] = -s * .35 * u; p.torso[0] = .15; }
      const down = ss(3.1, 3.9, t) * (1 - ss(8, 8.7, t)), spin = ss(3.4, 8.6, t); p.yaw = 2 * PI * 4 * spin; if (down > 0) { p.rx = -1.5 * down; p.hy = mix(.6, p.back, down); p.lL = [mix(0, -1.5, down), 0, -.25 - .3 * sin(b * 4)]; p.lR = [mix(0, -1.15, down), 0, .25 + .3 * sin(b * 4)]; p.kL = [1.5, 0, 0]; p.kR = [1.2, 0, 0]; arms(p, -.5, .6 + .5 * down, -.8); p.torso[0] = .35 * down; p.head[0] = .3 * down; }
      const up = ss(8, 9, t) * (1 - ss(11.9, 12.8, t)); if (up > 0) { // freeze: upside down on the hands, legs cocked
        p.rz = -PI * .93 * up; p.rx *= 1 - up; p.hy = mix(p.hy || .6, .97, up); p.reach = 1 + .24 * up; const h = .12 * sin(PI * b); p.aL = [0, 0, mix(-.6, -2.75, up)]; p.aR = [0, 0, mix(.6, 2.95, up)]; p.eL = [0, 0, 0]; p.eR = [0, 0, 0]; p.lL = [-1.1 * up, 0, -.35 + h]; p.kL = [1.7 * up, 0, 0]; p.lR = [.35 * up, 0, .75 + h]; p.kR = [.7 * up, 0, 0]; p.head[0] = -1 * up; p.torso[0] = 0; }
    },
  };

  const pose = () => ({ aL: [0, 0, -.2], aR: [0, 0, .2], eL: [-.2, 0, 0], eR: [-.2, 0, 0], lL: [0, 0, 0], lR: [0, 0, 0], kL: [0, 0, 0], kR: [0, 0, 0], torso: [0, 0, 0], hip: [0, 0, 0], head: [0, 0, 0], x: 0, y: 0, z: 0, yaw: 0, rx: 0, rz: 0, hy: 0, reach: 1, back: .2 }), THIGH = .27, SHIN = .345, v = new THREE.Vector3();
  // Moves a player one frame through their dance. st.beat counts the beats, st.near keeps them on a small spot such as a podium.
  G.danceStep = (P, st, dt, form) => {
    const d = G.danceOf(st.dance); if (st.danced !== d.id) { st.danced = d.id; st.beat = 0; st.on = 0; } st.beat += dt * d.bpm / 60; st.on = Math.min(1, st.on + dt * 5);
    const p = pose(); p.back = .19 * form.back(.2) + .05; MOVE[d.id](st.beat, p); const e = 1 - Math.exp(-dt * 24), to = (o, r) => { o.rotation.x += (r[0] - o.rotation.x) * e; o.rotation.y += (r[1] - o.rotation.y) * e; o.rotation.z += (r[2] - o.rotation.z) * e; };
    for (const [k, s] of [['aL', -1], ['aR', 1]]) { const z = p[k][2] * s; if (z < 1.4) p[k][2] += s * P.spread * (z < .3 ? 1 : .5); to(P[k], p[k]); P[k].scale.y = p.reach; } for (const k of ['eL', 'eR', 'lL', 'lR', 'kL', 'kR', 'torso']) to(P[k], p[k]); to(P.hips, p.hip); p.head[0] -= p.torso[0] * .7; to(P.head, p.head);
    // The lower foot stays on the ground however far the knees bend.
    const reach = (l, k) => (THIGH * cos(l[0]) + SHIN * cos(l[0] + k[0])) * cos(l[2]) + .08 * abs(sin(l[2])) + .1 * abs(sin(l[0] + k[0])), h = p.hy ? .62 : .005 + Math.max(reach(p.lL, p.kL), reach(p.lR, p.kR)); P.hips.position.y += (h - P.hips.position.y) * e;
    const R = P.rig, k = R.scale.y, near = st.near ? .25 : 1; R.rotation.order = 'YXZ'; R.rotation.set(p.rx, p.yaw, p.rz); R.position.set(p.x * near * st.on, p.y * k, p.z * near * st.on);
    if (p.hy) { v.set(0, P.hips.position.y * k, 0).applyEuler(R.rotation); R.position.x -= v.x; R.position.y = p.hy * k - v.y; R.position.z -= v.z; }
    P.hold.visible = !!d.pad;
  };
  G.danceStop = (P, st) => { st.danced = ''; P.rig.position.set(0, 0, 0); P.rig.rotation.set(0, 0, 0); P.hips.rotation.set(0, 0, 0); P.aL.scale.y = P.aR.scale.y = 1; P.hold.visible = true; };
})();
