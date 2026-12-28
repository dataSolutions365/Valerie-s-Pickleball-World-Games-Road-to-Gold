"""Records every commentator line in js/lines.js and writes voice/<id>.mp3 and js/cuts.js.

Needs Node, ffmpeg and:  pip install kokoro-onnx soundfile scipy pyworld "setuptools<80"
Also download kokoro-v1.0.onnx and voices-v1.0.bin from
https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0 (free voices, Apache 2.0).

Run from the game's folder:  python voice/record.py <folder with those two files> [voice ids, or all of them if left out]
"""
import hashlib, json, os, subprocess, sys, tempfile
import numpy as np, pyworld as pw, soundfile as sf
from scipy.signal import butter, fftconvolve, sosfilt
from kokoro_onnx import Kokoro

# The Kokoro voice, and for the stadium announcers: how much higher they speak, how much wider their pitch swings, and the highest pitch allowed.
VOICES = {'her': ('af_heart', None), 'him': ('am_michael', None), 'big': ('am_fenrir', (1.0, 1.6, 430)), 'wow': ('af_bella', (1.04, 1.5, 620))}
DUO = {'big': 'm_', 'wow': 'f_'}  # who records the lines for two announcers
GAME = ('f_yay', 'f_aww', 'f_tense', 'f_end')  # of those lines, the ones for during a game. The rest are the talk at the desk, in a normal voice without the stadium sound
SLOW = {'gamepoint': .88, 'gold': .9, 'champion': .88, 'final': .95, 'win': .97, 'winbig': .97, 'winclose': .97}
FAST = {'rally', 'rally2', 'smash', 'slam', 'trick', 'dive', 'crash', 'boost', 'lead', 'passed', 'stretch'}
GAP = .3  # silence between lines, so a browser that starts a little early or late never catches the next one
LOUD = .13  # every line gets the same average loudness

js = "global.window=global;G={};(0,eval)(require('fs').readFileSync('js/lines.js','utf8'));console.log(JSON.stringify(G.LINES))"
lines = json.loads(subprocess.check_output(['node', '-e', js]))
kokoro = Kokoro(os.path.join(sys.argv[1], 'kokoro-v1.0.onnx'), os.path.join(sys.argv[1], 'voices-v1.0.bin'))


def trim(a, sr):
    """Cuts the silence off both ends and softens the cut."""
    w = sr // 100
    e = np.sqrt(np.convolve(a * a, np.ones(w) / w, 'same'))
    on = np.nonzero(e > e.max() * .02)[0]
    a = a[max(0, on[0] - sr // 50):on[-1] + sr // 16].copy()
    f = sr // 125
    a[:f] *= np.linspace(0, 1, f)
    a[-f:] *= np.linspace(1, 0, f)
    return a, e


def level(a, e):
    a = a * (LOUD / np.sqrt(np.mean(a[np.abs(a) > .01] ** 2)))
    return np.tanh(a / .9) * .9  # rounds off peaks instead of clipping them


SR = 24000
rng = np.random.default_rng(3)
echo = rng.standard_normal(int(1.7 * SR)) * np.exp(-np.arange(int(1.7 * SR)) / SR * 4.2)
echo = sosfilt(butter(2, [180, 3200], 'band', fs=SR, output='sos'), echo)
echo[:int(.03 * SR)] = 0
echo /= np.sqrt((echo ** 2).sum())


def hype(a, lift, wide, top):
    """Makes a calm voice sound worked up: bigger pitch swings and a brighter, harder tone."""
    x = a.astype('f8')
    f0, t = pw.harvest(x, SR, f0_floor=55, f0_ceil=560)
    sp, ap = pw.cheaptrick(x, f0, t, SR), pw.d4c(x, f0, t, SR)
    v = f0 > 0
    mid = np.exp(np.log(f0[v]).mean())
    f0[v] = np.clip(mid * lift * np.exp(np.log(f0[v] / mid) * wide), 60, top)
    tilt = 10 ** (np.interp(np.linspace(0, SR / 2, sp.shape[1]), [0, 700, 2500, 5000, 12000], [0, 0, 7, 6, 2]) / 10)
    y = pw.synthesize(f0, sp * tilt, ap, SR).astype('f4')
    y *= .17 / np.sqrt(np.mean(y[np.abs(y) > .01] ** 2))
    return np.tanh(y * 1.7) / 1.3


def stadium(a, much, tail):
    """Adds the echo of a stadium. The line keeps this many seconds of it at the end, faded out."""
    a = np.concatenate([a, np.zeros(int(.9 * SR), 'f4')])
    e = np.zeros_like(a)
    for d, g in ((.16, .3), (.34, .18), (.55, .09)):
        e[int(d * SR):] += a[:-int(d * SR)] * g
    a = a + much * (sosfilt(butter(2, 3000, fs=SR, output='sos'), e) + fftconvolve(a, echo)[:len(a)] * .28)
    a = a[:len(a) - int((.9 - tail) * SR)]
    f = int(tail * SR)
    a[-f:] *= np.linspace(1, 0, f)
    return a.astype('f4')


with open('js/cuts.js') as f:
    out = json.loads(f.read().split('G.CUTS = ')[1].rstrip().rstrip(';'))
for who in sys.argv[2:] or VOICES:
    voice, style = VOICES[who]
    parts, cuts, at, sr = [], {}, GAP, 24000
    parts.append(np.zeros(int(GAP * sr), np.float32))
    for cue, texts in lines.items():
        extra = cue[:2] in ('m_', 'f_')
        if extra and cue[:2] != DUO.get(who):
            continue
        desk = extra and cue not in GAME
        cuts[cue] = []
        for t in texts:
            calm = cue[:2] in ('a_', 'b_', 't_')
            speed = (1 if calm or desk else SLOW.get(cue, 1.15 if cue in FAST else 1.05)) if style else 1.05 if calm else 1.1
            a, sr = kokoro.create(t.replace('’', "'"), voice=voice, speed=speed, lang='en-us')
            a, e = trim(a, sr)
            if style and not desk:
                lift, wide, top = style
                a = hype(a, lift, 1 + (wide - 1) * (.7 if calm else 1), top)
                a, e = stadium(a, 1, .12 if cue[:2] == 'a_' else .32), None
            a = level(a, e)
            cuts[cue].append([round(at, 3), round(len(a) / sr, 3)])
            parts += [a, np.zeros(int(GAP * sr), np.float32)]
            at += (len(a) + int(GAP * sr)) / sr
    with tempfile.TemporaryDirectory() as d:
        sf.write(d + '/a.wav', np.concatenate(parts), sr)
        subprocess.check_call(['ffmpeg', '-y', '-loglevel', 'error', '-i', d + '/a.wav', '-ac', '1', '-b:a', '40k', f'voice/{who}.mp3'])
    out[who] = {'v': hashlib.sha1(open(f'voice/{who}.mp3', 'rb').read()).hexdigest()[:8], 'at': cuts}
    print(who, round(at), 'seconds', os.path.getsize(f'voice/{who}.mp3') // 1000, 'KB')

with open('js/cuts.js', 'w') as f:
    f.write('// Written by voice/record.py: where each commentator line starts in the recording, and how many seconds it lasts. Do not edit by hand.\n')
    f.write('G.CUTS = ' + json.dumps(out, separators=(',', ':')) + ';\n')
