"""Cut and mix source recordings for the in-game sound bank (48 kHz stereo).

Usage: python tools/sg/foley.py path-to-recording-index.json ffmpeg
Needs numpy and scipy. Use a local JSON object of take name -> WAV path.
Only the encoded bank and cue table are required to build or play the game.
"""
from functools import lru_cache
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import subprocess
import sys
import wave

import numpy as np
from scipy.signal import butter, correlate, sosfilt

S = 48000
index = json.loads(Path(sys.argv[1]).read_text(encoding='utf8'))
rng = np.random.default_rng(72041)
cues = {}
tape = []
silence = np.zeros((round(.119*S), 2))
pos = 0


@lru_cache(maxsize=2)
def source(name):
    with wave.open(index[name], 'rb') as f:
        assert (f.getsampwidth(), f.getnchannels(), f.getframerate()) == (2, 2, S)
        raw = np.frombuffer(f.readframes(f.getnframes()), dtype='<i2').reshape(-1,2)
    return filt(raw, 30, 'highpass')


def filt(x, hz, mode='lowpass'):
    return sosfilt(butter(2, hz, fs=S, btype=mode, output='sos'), x, axis=0)


def unit(x):
    return x / np.abs(x).max()


def take(name, a, b):
    v = source(name)[round(a*S):round(b*S)]
    assert len(v) > (b-a-.001)*S, name
    return unit(v)


def push(name, data, overlap=0):
    global pos
    assert name not in cues
    x = data.copy()
    if overlap:
        # Limit peaks while keeping a similar perceived level across beds.
        x = .83*np.tanh(.171*x/np.sqrt(np.mean(x*x)))
        if overlap >= 1:
            # Long ambience overlaps are flexible. Place their final splice
            # in a quiet patch shared by both ears, away from bird calls,
            # cutlery and other transients. Keep tuned motor periods intact.
            lo = round((overlap-.117)*S)
            left = x[lo:lo+round(.234*S)]
            slope = np.diff(left, axis=0)
            power = (slope**2+.17*left[1:]**2).sum(axis=1)
            pool = np.convolve(power, np.hanning(71), mode='valid')
            overlap = round((lo+36+int(pool.argmin()))/S, 7)
    else:
        # Eliminate discontinuities when a voice is stopped after its tail.
        r = min(len(x)//4, round(.063*S))
        x[:144] *= np.sin(np.linspace(0, np.pi/2, 144)[:,None])**2
        x[-r:] *= np.cos(np.linspace(0, np.pi/2, r)[:,None])**2
        x = .78*unit(np.tanh(1.47*unit(x)))
    tape.extend([silence, x])
    pos += len(silence)
    cues[name] = [round(pos/S, 7), round(len(x)/S, 7), overlap]
    pos += len(x)


def layer_bass(v, offset, level, seconds, hi, lo):
    i = round(offset*S)
    n = min(len(v)-i, round(S*seconds))
    t = np.arange(n)/S
    phi = 2*np.pi*(lo*t + (hi-lo)*.019*(1-np.exp(-t/.019)))
    body = np.sin(phi)[:,None]+unit(filt(rng.normal(size=(n,2)), 470))*.94
    v[i:i+n] += level*np.exp(-6*t/seconds)[:,None]*body


def motor(name, src, a, b, overlap):
    # Find a correlated outgoing window near the cut, in phase with both
    # channels of the start. This avoids cancellation at low revs.
    v = take(src, a, b)
    w = round(S*overlap)
    k = round(.21*S)
    tail = v[-w-k:]
    ref = v[:w]
    c = sum(correlate(t, r, mode='valid', method='fft') for t, r in zip(tail.T, ref.T))
    energy = np.cumsum(np.r_[0, (tail**2).sum(1)])
    offset = np.argmax(c/np.sqrt(energy[w:]-energy[:-w]))
    push(name, v[:len(v)-k+offset], overlap)


for variant, t in enumerate([.51, 1.52, 2.53, 3.6, 4.65, 5.68, 6.75, 7.83, 8.89]):
    v = take('steps', t-.046, t+.39)
    layer_bass(v, .039, .175, .138, 126, 65)
    push('boot'+str(variant), v)
for variant, t in enumerate([.22, .78, 1.4, 1.92, 2.47, 3.52, 4.05, 4.57, 5.08]):
    v = take('inside', t-.054, t+.4)
    layer_bass(v, .047, .117, .123, 157, 98)
    push('floor'+str(variant), v)
for variant, t in enumerate([.43, 1.69, 3.01, 4.17, 5.42, 6.93]):
    v = take('hit', t-.047, t+.498)
    layer_bass(v, .035, .213, .218, 141, 61)
    push('blow'+str(variant), v)
for variant, t in enumerate([1.1, 1.92, 4.25, 5.25]):
    push('latch'+str(variant), take('gear', t-.098, t+.424))
for variant, t in enumerate([.14, 4.53]):
    v = take('p9', t-.053, t+.571)
    layer_bass(v, .044, .421, .372, 181, 54)
    tm = np.arange(len(v))/S-.048
    v += .19*filt(rng.normal(size=v.shape), 4500)*np.where(tm>=0,np.exp(-32*tm),0)[:,None]
    push('pulse'+str(variant), v)
v = take('crash', .319, 1.776)
layer_bass(v, .058, .572, .71, 117, 33)
push('crash', v)
push('door', take('door', .86, 1.609))
push('unlock', take('door', 3.66, 4.438))
t = np.linspace(0, 1, round(.251*S))
air = filt(rng.normal(size=(len(t),2)), 1184)
push('swish', air*np.sin(t[:,None]*np.pi)**4)
push('splash', take('naval', 3.256, 3.942))
push('peel', take('tyre', 1.352, 1.927))
# Keep all one-shots before sport, the start of the streaming loop bank.
for variant, pos_s in enumerate([1.493, 4.713, 8.317]):
    push('gasp'+str(variant), take('flinch', pos_s, pos_s+.574))
motor('sport', 'sport', .238, 8.752, .433)
motor('kite', 'kite', 7.975, 10.224, .202)
motor('diesel', 'pull', .266, 3.763, .358)
motor('pull', 'pull', 7.53, 10.716, .271)
push('rubber', take('tyre', 2.413, 4.529), .278)
push('road', take('road', 3.532, 11.166), .965)
push('avenue', take('avenue', .292, 18.117), 1.331)
push('monsoon', take('monsoon', 1.213, 17.396), 1.78)
push('forest', take('forest', .317, 14.176), 1.353)
push('naval', take('naval', .167, 13.234), 1.105)
push('ceramic', take('ceramic', .264, 16.513), 1.59)
push('foyer', take('foyer', .233, 16.189), 1.483)

with TemporaryDirectory() as tmp:
    path = Path(tmp) / 'takes.wav'
    with wave.open(str(path), 'wb') as f:
        f.setnchannels(2)
        f.setframerate(S)
        f.setsampwidth(2)
        for x in [*tape, silence]:
            f.writeframes(np.round(x*32767).astype('<i2').tobytes())
    subprocess.run([sys.argv[2], '-y', '-loglevel', 'error', '-i', str(path), '-map_metadata', '-1',
                    '-c:a', 'libmp3lame', '-q:a', '2', str(path.with_suffix('.mp3'))], check=True)
    Path('assets/sg/foley.mp3').write_bytes(path.with_suffix('.mp3').read_bytes())

out = '// Generated with tools/sg/foley.py. Times in seconds: offset, length, loop overlap.\n'
out += 'export const clips={\n'
for name, times in cues.items():
    out += ' '+name+':'+json.dumps(times, separators=(',',':'))+',\n'
out += '} as const\nexport type Cue=keyof typeof clips\n'
Path('src/sg/soundCues.ts').write_text(out, encoding='utf8', newline='\n')
print(len(cues), 'cues,', round(pos/S,3), 'seconds')
