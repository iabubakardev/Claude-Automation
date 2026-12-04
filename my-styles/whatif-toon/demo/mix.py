"""Reference-style test: light plucky score (synth marimba + soft bass), cartoon foley from window.EV. No voice."""
import json, os, sys
LIB = r"D:\Automation\Claude Automation\engines\opuscar"; sys.path.insert(0, LIB)
import numpy as np, soundfile as sf
from core.audio import sfx as X
from core.audio.sfx import SR
HERE = os.path.dirname(os.path.abspath(__file__)); DUR = 20.0; N = int(DUR * SR)
ev = json.load(open(os.path.join(HERE, 'events.json'), encoding='utf-8'))['ev']
rng = np.random.default_rng(5)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def marimba(f, d=.9, a=1.):
    t = X.t_(d); return a * (np.sin(2*np.pi*f*t)*np.exp(-t/.35) + .35*np.sin(2*np.pi*f*4*t)*np.exp(-t/.08) + .2*np.sin(2*np.pi*f*10*t)*np.exp(-t/.02))
def bass(f, d=.5, a=1.):
    t = X.t_(d); return a * (np.sin(2*np.pi*f*t) + .3*np.sin(2*np.pi*f*2*t)) * np.exp(-t/.25) * np.minimum(1, t/.005)
mus = np.zeros((N, 2)); bpm = 112; b = 60 / bpm
chords = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]]
for i in range(int(DUR / b)):
    t = i * b; ch = chords[(i // 4) % 4]
    if 4.9 < t < 8.4: continue                               # a held breath for the close-up
    if 12.4 < t < 13.0: continue                             # silence before the drop
    X.add(mus, bass(hz(ch[0] - 24), .45, .8), t, 1, 0)
    if i % 2 == 0: X.add(mus, marimba(hz(ch[(i // 2) % 3] + 12), .9, .5), t + b * .5, 1, -.3)
    if t > 13 and i % 2 == 1: X.add(mus, marimba(hz(ch[2] + 24), .6, .35), t, 1, .35)
for k in range(6): X.add(mus, marimba(hz(72 + [0, 4, 7, 12, 7, 4][k]), .8, .4), 5.2 + k * .55, 1, .2)   # thinking motif
fx = np.zeros((N, 2))
def crowd(d, v=1.):
    x = X.bp(X.noise(d), 300, 2200) * (1 + .5*np.sin(2*np.pi*3*X.t_(d))); return v * x * np.minimum(1, X.t_(d)/.15) * np.minimum(1, (d - X.t_(d))/.8)
for e in ev:
    t, ty = e['t'], e['type']
    if ty == 'button': X.add(fx, X.click(1.2, .9), t, .6, .1)
    elif ty == 'buzz': X.add(fx, np.sign(np.sin(2*np.pi*110*X.t_(.4))) * .25 * X.env_exp(.4, .2), t, .5, 0)
    elif ty in ('pop', 'tag'): X.add(fx, X.pop(.8), t, .45, .2 if ty == 'tag' else -.2)
    elif ty == 'stamp': X.add(fx, X.thump(.6, 140), t, .4, -.4)
    elif ty == 'tap': X.add(fx, X.clack(1.0, 1.0), t, .7, .2)
    elif ty == 'whirr': X.add(fx, X.lp(X.noise(.9), 500) * np.sin(np.pi*X.t_(.9)/.9) * (1 + .5*np.sin(2*np.pi*30*X.t_(.9))), t, .5, 0)
    elif ty == 'clunk': X.add(fx, X.thump(.8, 95 + rng.random()*40), t, .55, rng.uniform(-.3, .3)); X.add(fx, X.click(.6, .5), t, .3, 0)
    elif ty == 'cheer': X.add(fx, crowd(3.0, 1.0), t, .7, 0)
    elif ty == 'cut': X.add(fx, X.whoosh(.2, .4), t - .1, .15, 0)
X.add(fx, crowd(DUR, .18), 0, .25, 0)                                   # hallway murmur
mix = mus * .5 + fx
mix = np.stack([X.limit(mix[:, 0], .95), X.limit(mix[:, 1], .95)], 1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True); sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR); print('mix ok')
