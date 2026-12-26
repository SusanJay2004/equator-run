"""48 s stereo location edit, entirely from the in-game effects bank.

Usage: python tools/sg/reel/audio.py ffmpeg destination.wav
Requires NumPy and SciPy. Run in the repository root.
"""
import re
import sys
import json
import wave
from pathlib import Path
from subprocess import check_output

import numpy as np
from scipy.signal import butter, sosfilt

rate = 48000
bank = check_output([sys.argv[1], '-v', 'error', '-i', 'assets/sg/foley.mp3',
                     '-ar', str(rate), '-ac', '2', '-f', 'f32le', '-'])
s = np.frombuffer(bank, dtype='<f4').reshape(-1, 2)
source = Path('src/sg/soundCues.ts').read_text('utf8')
cues = {k: json.loads(v) for k, v in re.findall(r'^ (\w+):(\[[^\n]+\]),', source, re.M)}
mix = np.zeros((48*rate, 2))


def sweep(t, gain):
    if isinstance(gain, (list, tuple)):
        return np.interp(t, np.linspace(0, 1, len(gain)), gain)
    return np.full(len(t), gain)


def layer(name, at, end, db, source=0, pan=0, speed=1, fades=(.32, .37), lp=18000):
    start, length, seam = cues[name]
    data = s[round(rate*start):round(rate*(start+length))].astype(float)
    if seam:
        n = round(rate*seam)
        fade = np.sin(np.linspace(0, np.pi/2, n))[:, None]**2
        data[:n] = data[:n]*fade+data[-n:]*(1-fade)
        data = data[:-n]
    a, b = round(rate*at), round(rate*end)
    t = np.arange(b-a)/(b-a)
    x = source*rate+np.cumsum(sweep(t, speed))
    if seam:
        x %= len(data)
    audio = np.column_stack([np.interp(x, np.arange(len(data)), c, right=0) for c in data.T])
    audio = sosfilt(butter(2, lp, fs=rate, output='sos'), audio, axis=0)
    pos = sweep(t, pan)*.91
    amp = 10**(sweep(t, db)/20)
    for j, fade in enumerate(fades):
        u = (t if not j else 1-t)*(end-at)/fade
        amp *= np.sin(np.minimum(u, 1)*np.pi/2)
    audio *= amp[:, None]*np.sqrt(np.column_stack((1-pos, 1+pos)))
    mix[a:b] += audio


def cue(name, at, db=-5.7, pan=0, speed=1):
    layer(name, at, at+cues[name][1]/speed, db, pan=pan, speed=speed, fades=(.005, .057))


# Bay at sunrise, then the trees of the two university courtyards.
layer('naval', 0, 5.63, [-6, -5, -3.7, -7], 2.72, .19, fades=(.7, .69))
layer('avenue', .1, 8.68, -15.1, 5.3, -.23, .97, lp=4671)
layer('forest', 2.36, 9.51, [-19, -9, -4, -6], .29, (.05, -.21), fades=(1.6, .59))
layer('road', 6.24, 8.94, [-21, -15, -20], 4.17, (-.26, .35), .94, lp=3486)
# Indoor waterfall. Spray falls off as a bus crosses the next shot.
layer('monsoon', 8.84, 11.52, -6, 8.1, .09, .901, (.56, .42), 10446)
layer('naval', 8.91, 11.49, -9, 7.62, -.18, 1.16)
layer('avenue', 10.83, 13.45, -6.7, 5.91)
layer('diesel', 10.99, 13.34, [-13, -6, -4.8, -11], 1.44, (.96, .19, -.76), (1.193, 1.081, .77))
# Kopi Lab. A spoon and cup on the table, pavement behind the glass.
cue('unlock', 13.02, -9, -.17, 1.04)
layer('avenue', 12.96, 16.42, -19, 8.55, -.21, lp=930)
layer('ceramic', 13.12, 16.08, -7.24, 8.24, .13, 1, (.137, .324), 14921)
layer('naval', 15.63, 18.37, -5.6, 6.6, -.22)
layer('monsoon', 15.61, 18.28, -11.5, 3.2, .19, .975, lp=9253)
# Tyres and perspective shifts on Robinson Road.
layer('avenue', 17.72, 26.12, -8.4, 12.23, -.17, 1.012)
layer('pull', 17.96, 20.18, [-14, -6, -10, -16], .31, (-.87, .49, .89), (1.27, 1.15, .949, .8))
layer('road', 18.08, 20.51, [-19, -11, -17], 1.7, (-.76, .69), (.78, 1.16))
layer('kite', 20.17, 23.62, [-13, -2.7, -1.56, -4.5], 0, (-.25, .07, .29),
      (.649, .71, 1.03, 1.32, 1.46, 1.57, 1.23, 1.46), (.267, .392), 13201)
cue('latch1', 22.571, -9.43, .19)
layer('road', 20.29, 26.21, [-13, -6.2, -9.1, -5], .24, .09, (.71, 1.318, .94, 1.17))
layer('sport', 23.17, 26.17, [-8, -2.4, -.91, -8], .95, (.27, .11, -.39),
      (.692, .912, 1.06, 1.31, 1.438, 1.081), (.324, .59))
cue('latch3', 25.54, -11.42, -.19, .944)
# Sentosa. Let the waves run through the portrait and wide angle.
layer('forest', 25.51, 29.17, -8, 8.03, .12, .95)
layer('foyer', 25.7, 27.99, -12.8, 5.63, .12, 1.083, lp=5027)
layer('naval', 27.42, 32.88, [-7.19, -4.5, -3.7, -4.78], 1.45, (-.16, .094), .933, (.81, .63))
layer('forest', 31.89, 35.53, -6, 5.252, -.19, 1.06, (.857, .571))
layer('avenue', 32.84, 39.79, [-15.63, -9.57, -5.44, -8.12], 3.7, .068, .942, (.67, .37))
layer('ceramic', 34.64, 37.66, -11, .44, -.13, .931, lp=5202)
layer('diesel', 36.77, 39.61, [-18, -9, -11, -14], 1.57, (-.82, .815), (1.32, .815), lp=4479)
# Lift lobby to apartment and a rain squall outside the closed cockpit.
cue('unlock', 39.33, -8.14, .19, .823)
layer('avenue', 39.21, 42.28, -15, .42, -.213, lp=1517)
layer('monsoon', 39.37, 45.66, [-16, -13, -4, -4.26], .815, -.09, 1.04, (.61, .88), 5227)
cue('door', 41.49, -5.94, -.52)
layer('road', 41.83, 45.04, -8.66, 5.13, -.18, (1.07, 1.46), (.26, .41), 2800)
layer('sport', 41.58, 45.25, [-12.75, -2.91, -1.76, -5.94], 3.6, .16,
      (.806, 1.18, 1.377, 1.485, 1.343, 1.185, 1.37), (.42, .73), 3721)
cue('latch0', 44.13, -10.12, .13, .811)
layer('avenue', 44.52, 48, -5.6, 9.29, -.12, .98, (.77, .946))
layer('sport', 44.72, 48, [-6, -8, -9.51, -12.86], 1.66, .36, (.727, .52, .55), (.59, 1.3), 4189)

mix = sosfilt(butter(2, 32, fs=rate, btype='highpass', output='sos'), mix, axis=0)
mix = np.tanh(mix*1.59)*.866
assert np.isfinite(mix).all()
print('RMS per second', np.round(10*np.log10((mix.reshape(48, -1)**2).mean(axis=1)), 1))
out = Path(sys.argv[2])
out.parent.mkdir(parents=True, exist_ok=True)
with wave.open(str(out), 'wb') as f:
    f.setnchannels(2)
    f.setsampwidth(2)
    f.setframerate(rate)
    f.writeframes(np.round(32767*mix).astype('<i2').tobytes())
