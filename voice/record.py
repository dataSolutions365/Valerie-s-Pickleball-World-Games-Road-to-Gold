"""Records every commentator line in js/lines.js and writes voice/her.mp3, voice/him.mp3 and js/cuts.js.

Needs Node, ffmpeg and:  pip install kokoro-onnx soundfile
Also download kokoro-v1.0.onnx and voices-v1.0.bin from
https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0 (free voices, Apache 2.0).

Run from the game's folder:  python voice/record.py <folder with those two files>
"""
import hashlib, json, os, subprocess, sys, tempfile
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

VOICES = {'her': 'af_heart', 'him': 'am_michael'}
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


out = {}
for who, voice in VOICES.items():
    parts, cuts, at, sr = [], {}, GAP, 24000
    parts.append(np.zeros(int(GAP * sr), np.float32))
    for cue, texts in lines.items():
        cuts[cue] = []
        for t in texts:
            calm = cue[:2] in ('a_', 'b_', 't_')
            a, sr = kokoro.create(t.replace('’', "'"), voice=voice, speed=1.05 if calm else 1.1, lang='en-us')
            a = level(*trim(a, sr))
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
