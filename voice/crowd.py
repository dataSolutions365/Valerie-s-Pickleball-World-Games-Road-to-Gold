"""Makes voice/crowd.mp3: the crowd's cheers, groans, claps and murmur, as one file. js/audio.js says where each part starts (CROWD).

The cheering is hundreds of short shouts by the free Kokoro voices (Apache 2.0), stretched, shifted and spread over a stadium. The clapping and
the murmur are real recordings, applause-1.mp3 and crowd-1.mp3 from the npm package game-sound-effects (CC0, from OpenGameArt).
Needs the same things as record.py. Run from the game's folder:
  python voice/crowd.py <folder with the Kokoro files> <folder with the two mp3s>
"""
import os, subprocess, sys, tempfile
import numpy as np, pyworld as pw, soundfile as sf
from scipy.signal import butter, fftconvolve, sosfilt
from kokoro_onnx import Kokoro

SR = 24000
rng = np.random.default_rng(7)
kokoro = Kokoro(os.path.join(sys.argv[1], 'kokoro-v1.0.onnx'), os.path.join(sys.argv[1], 'voices-v1.0.bin'))
VOICES = ['af_heart', 'af_bella', 'af_nova', 'af_sky', 'af_sarah', 'bf_emma', 'am_adam', 'am_fenrir', 'am_puck', 'am_eric', 'am_liam', 'bm_george']
CHEER, GROAN = ['Yeah!', 'Woooo!', 'Yay!', 'Aaaah!'], ['Awww!', 'Ohhh!']


def shouts(words):
    out = []
    for v in VOICES:
        for w in words:
            x = kokoro.create(w, voice=v, speed=.8, lang='en-us')[0].astype('f8')
            f0, t = pw.harvest(x, SR, f0_floor=60, f0_ceil=600)
            out.append((f0, pw.cheaptrick(x, f0, t, SR), pw.d4c(x, f0, t, SR)))
    return out


def one(s, stretch, pitch, bend):
    """One shout, longer and higher, sliding by bend over its length, with the harder tone of a raised voice."""
    f0, sp, ap = s
    n = len(f0)
    i = np.clip(np.linspace(0, n - 1, int(n * stretch)).astype(int), 0, n - 1)
    f = f0[i] * pitch * np.exp(np.linspace(0, bend, len(i))) * (1 + .012 * np.sin(np.arange(len(i)) * .16 + rng.random() * 6))
    tilt = 10 ** (np.interp(np.linspace(0, SR / 2, sp.shape[1]), [0, 600, 2000, 4500, 12000], [0, 0, 9, 7, 0]) / 10)
    y = pw.synthesize(np.ascontiguousarray(f), np.ascontiguousarray(sp[i] * tilt), np.ascontiguousarray(ap[i]), SR)
    return np.tanh(y / (np.sqrt(np.mean(y ** 2)) + 1e-6) * .5)


def crowd(bank, n, secs, spread, stretch, pitch, bend):
    out = np.zeros(int((secs + 1.5) * SR))
    pool = [one(bank[rng.integers(len(bank))], rng.uniform(*stretch), rng.uniform(*pitch), rng.uniform(*bend)) for _ in range(90)]
    for _ in range(n):
        y = pool[rng.integers(len(pool))]
        at = int(min(abs(rng.normal(0, spread)), secs - .1) * SR)
        y = y[:len(out) - at]
        out[at:at + len(y)] += y * rng.uniform(.15, 1) ** 2
    return out


ir = rng.standard_normal(int(1.8 * SR)) * np.exp(-np.arange(int(1.8 * SR)) / SR * 3.6)
ir = sosfilt(butter(2, [200, 4500], 'band', fs=SR, output='sos'), ir)
ir /= np.sqrt((ir ** 2).sum())


def real(name):
    p = os.path.join(sys.argv[2], name)
    return np.frombuffer(subprocess.check_output(['ffmpeg', '-loglevel', 'error', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-']), 'f4').astype('f8')


def unit(a):
    return a / np.sqrt(np.mean(a ** 2))


def finish(a, secs, loud, rise=.06, fall=.9):
    a = a[:int(secs * SR)].copy()
    a *= loud / np.sqrt(np.mean(a ** 2))
    a = np.tanh(a / .8) * .8
    a[:int(rise * SR)] *= np.linspace(0, 1, int(rise * SR))
    a[-int(fall * SR):] *= np.linspace(1, 0, int(fall * SR)) ** 1.5
    return a


clap, talk = real('applause-1.mp3')[SR:], real('crowd-1.mp3')[SR // 2:]
yes, no = shouts(CHEER), shouts(GROAN)
wet = lambda a: unit(a + .8 * fftconvolve(a, ir)[:len(a)])
big = wet(crowd(yes, 420, 4.6, 1.7, (1.2, 2.6), (1.1, 1.6), (-.25, .2)))
mid = wet(crowd(yes, 200, 2.4, .8, (1, 1.9), (1.05, 1.5), (-.3, .1)))
aww = wet(crowd(no, 220, 1.9, .22, (1.1, 1.8), (.9, 1.2), (-.5, -.2)))
at = lambda a, n, s=0: unit(a[int(s * SR):int(s * SR) + n])
bed = unit(sosfilt(butter(1, 1800, fs=SR, output='sos'), talk))
n, f = int(8 * SR), int(1.2 * SR)
loop = bed[:n].copy()
loop[:f] = loop[:f] * np.sqrt(np.linspace(0, 1, f)) + bed[n:n + f] * np.sqrt(np.linspace(1, 0, f))  # the end runs into the start without a gap
parts = {
    'big': finish(big + .55 * at(clap, len(big)), 5, .2, .12, 2),
    'mid': finish(mid + .5 * at(clap, len(mid), 5), 2.8, .16, .06, 1.2),
    'clap': finish(at(clap, 3 * SR, 9), 2.4, .12, .1, 1.3),
    'aww': finish(aww, 2.2, .14, .08, 1),
    'bed': loop * .05,
}
out, pos = [np.zeros(int(.3 * SR))], .3
for k, a in parts.items():
    print(f"{k}: [{pos:.3f}, {len(a) / SR:.3f}]")
    pad = np.concatenate([a[-int(.1 * SR):], a, a[:int(.1 * SR)]]) if k == 'bed' else a
    if k == 'bed':
        print('  the loop starts at', round(pos + .1, 3))
    out += [pad, np.zeros(int(.3 * SR))]
    pos += (len(pad) + int(.3 * SR)) / SR
    if os.environ.get('PARTS'):
        sf.write(os.path.join(os.environ['PARTS'], k + '.wav'), a, SR)
with tempfile.TemporaryDirectory() as d:
    sf.write(d + '/a.wav', np.concatenate(out), SR)
    subprocess.check_call(['ffmpeg', '-y', '-loglevel', 'error', '-i', d + '/a.wav', '-ac', '1', '-b:a', '64k', 'voice/crowd.mp3'])
print(os.path.getsize('voice/crowd.mp3') // 1000, 'KB')
