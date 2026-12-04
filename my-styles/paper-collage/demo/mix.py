"""Paper Collage test: upbeat plucky score (synth marimba + bass + light clap) and paper foley from events.json."""
import json, os, sys
LIB = r"D:\Automation\Claude Automation\engines\opuscar"; sys.path.insert(0, LIB)
import numpy as np, soundfile as sf
from core.audio import sfx as X
from core.audio.sfx import SR
HERE = os.path.dirname(os.path.abspath(__file__)); DUR = 20.0; N = int(DUR * SR)
ev = json.load(open(os.path.join(HERE, 'events.json'), encoding='utf-8'))['ev']
rng = np.random.default_rng(4); hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def mar(f, d=.6, a=1.):
    t = X.t_(d); return a * (np.sin(2*np.pi*f*t)*np.exp(-t/.25) + .3*np.sin(2*np.pi*f*4*t)*np.exp(-t/.06))
def bass(f, d=.4, a=1.):
    t = X.t_(d); return a * (np.sin(2*np.pi*f*t) + .3*np.sin(2*np.pi*2*f*t)) * np.exp(-t/.2) * np.minimum(1, t/.004)
mus = np.zeros((N, 2)); b = 60 / 120; CH = [[62, 66, 69], [59, 62, 66], [55, 59, 62], [57, 61, 64]]
for i in range(int(DUR / b * 2)):
    t = i * b / 2; ch = CH[(i // 8) % 4]
    if 9.9 < t < 10.2: continue
    if i % 2 == 0: X.add(mus, bass(hz(ch[0] - 24), .35, .9), t, 1, 0)
    X.add(mus, mar(hz(ch[i % 3] + 12), .5, .35 if i % 2 else .5), t, 1, -.3 if i % 2 else .3)
    if i % 4 == 2: X.add(mus, X.bp(X.noise(.08), 1200, 5000) * X.env_exp(.08, .02) * .6, t, 1, 0)
fx = np.zeros((N, 2))
def paper(d=.3, v=1.):
    return v * X.bp(X.noise(d), 800, 6000) * np.sin(np.pi * X.t_(d) / d) ** 1.5
for e in ev:
    t, ty = e['t'], e['type']
    if ty == 'slap': X.add(fx, X.thump(.7, 160), t, .5, rng.uniform(-.3, .3)); X.add(fx, paper(.08, 1), t, .5, 0)
    elif ty == 'slide': X.add(fx, paper(.45, 1), t, .5, rng.uniform(-.4, .4))
    elif ty == 'tape': X.add(fx, X.bp(X.noise(.35), 2000, 9000) * (np.sign(np.sin(2*np.pi*55*X.t_(.35))) * .5 + .7), t, .35, .3)
    elif ty == 'marker': X.add(fx, X.bp(X.noise(.6), 2500, 7000) * (1 + .6*np.sin(2*np.pi*9*X.t_(.6))) * .5, t, .3, -.2)
    elif ty == 'type':
        for k in range(int(e.get('d', 1) / .06)): X.add(fx, X.click(1.5, .7), t + k * .06, .3, .2)
mix = mus * .45 + fx
mix = np.stack([X.limit(mix[:, 0], .95), X.limit(mix[:, 1], .95)], 1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True); sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR); print('mix ok')
