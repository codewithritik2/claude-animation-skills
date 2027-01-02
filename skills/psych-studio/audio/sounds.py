"""Original synthesised sounds and the channel's underscore. Nothing here is sampled, so there is nothing to license."""
import numpy as np
from scipy import signal
SR = 48000; R = np.random.default_rng(3); T = lambda d: np.arange(int(d * SR)) / SR; hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def band(x, lo, hi): return signal.sosfilt(signal.butter(2, [lo, hi], "band", fs=SR, output="sos"), x)
def low(x, f): return signal.sosfilt(signal.butter(2, f, "low", fs=SR, output="sos"), x)
def high(x, f): return signal.sosfilt(signal.butter(2, f, "high", fs=SR, output="sos"), x)
noise = lambda d: R.standard_normal(int(d * SR))
def tone(f, d, k, h=(1, .35, .12)): t = T(d); return sum(a * np.sin(2 * np.pi * f * (i + 1) * t) * np.exp(-t * k * (1 + i * .7)) for i, a in enumerate(h)) * np.minimum(1, t / .004)
def sweep(f0, f1, d, k, p=.6): t = T(d); return np.sin(2 * np.pi * np.cumsum(f0 + (f1 - f0) * (t / d) ** p) / SR) * np.exp(-t * k) * np.minimum(1, t / .003)
def layer(d, *parts):
    o = np.zeros(int(d * SR))
    for at, x in parts: i = int(at * SR); n = min(len(x), len(o) - i); o[i:i + n] += x[:n]
    return o
def bell(m, d=1.1, k=5): f = hz(m); t = T(d); return (np.sin(2 * np.pi * f * t) + .45 * np.sin(2 * np.pi * f * 2.01 * t) * np.exp(-t * 4) + .2 * np.sin(2 * np.pi * f * 3.98 * t) * np.exp(-t * 11)) * np.exp(-t * k) * np.minimum(1, t / .003)
def marimba(m, d=.5): f = hz(m); t = T(d); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 9) + .3 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 34)) * np.minimum(1, t / .002)
def pizz(m, d=.55): f = hz(m); t = T(d); return low(sum(np.sin(2 * np.pi * f * n * t + n) / n ** 1.3 * np.exp(-t * (6 + 3.2 * n)) for n in range(1, 8)), 2600) * np.minimum(1, t / .003)
def whoosh(d=.42): x = noise(d); t = T(d) / d; return (band(x, 260, 1100) * (1 - t) + band(x, 1100, 4200) * t) * np.sin(np.pi * t) ** 2
def click(f): return tone(f, .1, 60, (1, .4, .2)) + band(noise(.1), 1800, 7000) * np.exp(-T(.1) * 190) * .7
def plop(a, b, d=.13): return sweep(a, b, d, 30) + layer(d, (0, band(noise(.02), 900, 5000) * .12))
def boing(): t = T(.45); return np.sin(2 * np.pi * np.cumsum(230 + 210 * (t / .45) ** .5 + 48 * np.sin(2 * np.pi * 17 * t) * np.exp(-t * 7)) / SR) * np.exp(-t * 8) * np.minimum(1, t / .004)
def buzz(): t = T(.34); return low(signal.square(2 * np.pi * 116 * t) + .7 * signal.square(2 * np.pi * 123 * t), 1500) * np.minimum(1, t / .006) * np.minimum(1, (.34 - t) / .05) * (np.abs((t % .17) - .085) < .072)
def riser(d): t = T(d); return band(noise(d), 500, 5000) * (t / d) ** 2.4 * .6 + np.sin(2 * np.pi * np.cumsum(180 * 2 ** (t / d * 2.2)) / SR) * (t / d) ** 2 * .3
def shimmer(): return layer(1.3, *[(i * .05, bell(m, .8, 7) * (.5 + .1 * (i % 3))) for i, m in enumerate((84, 88, 91, 95, 96, 100))])
arp = lambda ms, g, k=5, d=1.3: layer(d, *[(i * g, bell(m, d - i * g, k)) for i, m in enumerate(ms)])
def engine(): t = T(1.3); f = 62 + 46 * np.clip(1 - t / 1.1, 0, 1); return (low(signal.sawtooth(2 * np.pi * np.cumsum(f) / SR), 420) * .8 + low(noise(1.3), 700) * .5) * np.minimum(1, t / .2) * np.clip((1.3 - t) / .5, 0, 1) ** 1.4   # a car rolls up and stops
SFX = {
    "whoosh": whoosh, "whip": lambda: whoosh(.24), "soft_whoosh": lambda: low(whoosh(.55), 2200), "sweep": lambda: whoosh(.6) + .25 * np.pad(sweep(180, 620, .5, 5), (0, int(.6 * SR) - int(.5 * SR))),
    "pop": lambda: plop(420, 980), "pop2": lambda: plop(560, 1300, .1), "pop3": lambda: plop(330, 760, .15), "bubble": lambda: layer(.24, (0, plop(300, 700)), (.055, plop(480, 1150, .1) * .6)), "heartpop": lambda: layer(.5, (0, plop(380, 900)), (.03, bell(88, .4, 9) * .35)),
    "tick": lambda: tone(2500, .05, 120), "tock": lambda: tone(1750, .05, 110), "click": lambda: band(noise(.03), 1500, 6000) * np.exp(-T(.03) * 160), "click1": lambda: click(hz(76)), "click2": lambda: click(hz(79)), "click3": lambda: click(hz(84)),
    "snap": lambda: band(noise(.12), 1300, 5200) * np.exp(-T(.12) * 55), "clap": lambda: layer(.2, *[(q, band(noise(.09), 700, 3800) * np.exp(-T(.09) * 60)) for q in (0, .014)]), "lock": lambda: layer(.3, (0, click(1500)), (.07, click(1100)), (.07, sweep(300, 210, .2, 14) * .4)),
    "ding": lambda: tone(1318.5, 1.3, 4.5, (1, .3, .2, .08)), "chime": lambda: arp((76, 83), .09), "confirm": lambda: arp((79, 84), .085, 6), "success": lambda: arp((72, 76, 79, 84), .075, 4.5, 1.5), "sparkle": lambda: layer(1.2, *[(i * .065, tone(f, .8, 7) * .6) for i, f in enumerate((1568, 1976, 2349, 3136))]), "shimmer": shimmer,
    "note1": lambda: bell(76, .9, 6), "note2": lambda: bell(79, .9, 6), "note3": lambda: bell(84, .9, 6), "count1": lambda: arp((79,), .05), "count2": lambda: arp((79, 83), .07), "count3": lambda: arp((79, 83, 86), .07),
    "thud": lambda: sweep(120, 46, .4, 11) + low(noise(.4), 500) * np.exp(-T(.4) * 32) * .5, "heartbeat": lambda: layer(.7, (0, sweep(80, 45, .25, 15)), (.2, sweep(70, 40, .25, 17) * .7)), "buzz": buzz, "boing": boing, "gulp": lambda: sweep(260, 120, .16, 14), "huh": lambda: layer(.5, (0, marimba(67)), (.13, marimba(62))),
    "riser": lambda: riser(1.6), "riser_short": lambda: riser(.75), "card": lambda: layer(.3, (0, band(noise(.14), 900, 5200) * np.sin(np.pi * T(.14) / .14) * .8), (.11, sweep(210, 110, .15, 24))), "zip": lambda: band(noise(.2), 1200, 6500) * (T(.2) / .2) ** 1.4 * .8,
    "echo": lambda: layer(1.1, *[(i * .19, (plop(420, 900) if i % 2 == 0 else plop(420, 900)) * .55 ** i) for i in range(5)]), "reveal": lambda: layer(1.4, (0, sweep(150, 60, .35, 12) * .9), (.01, arp((72, 79, 84, 88), .035, 4) * .6)), "swing": lambda: low(whoosh(.5), 1400), "fall": lambda: sweep(900, 240, .38, 6, 1),
    "clink": lambda: layer(.6, (0, tone(3300, .5, 13, (1, .5))), (.07, tone(3900, .5, 15, (1, .5)) * .6)), "bulb": lambda: layer(1, (0, click(1900)), (.03, bell(91, .9, 6) * .8)), "steps": lambda: layer(1, *[(i * .27, low(noise(.09), 420) * np.exp(-T(.09) * 50)) for i in range(4)]),
    "scribble": lambda: layer(.9, *[(i * .05, band(noise(.05), 2200, 7000) * np.exp(-T(.05) * 60) * (.4 + .6 * abs(np.sin(i * 1.9)))) for i in range(17)]), "stamp": lambda: layer(.4, (0, sweep(150, 48, .3, 15)), (0, band(noise(.08), 500, 3600) * np.exp(-T(.08) * 55) * .8)),
    "rewind": lambda: layer(.8, (0, sweep(300, 1500, .7, 1.2, 1) * .35 * (.6 + .4 * np.sign(np.sin(2 * np.pi * 21 * T(.7))))), (0, whoosh(.7) * .5)), "tumble": lambda: layer(1.1, *[(q, band(noise(.1), 700, 4200) * np.exp(-T(.1) * 45) * a) for q, a in ((0, 1), (.09, .7), (.2, .9), (.33, .6), (.47, .5), (.66, .3))], (.02, sweep(420, 110, .7, 4, 1) * .4)),
    "fill": lambda: low(noise(.5), 900) * np.sin(np.pi * T(.5) / .5) * .5 + sweep(260, 780, .5, 1.5, 1) * .35, "key": lambda: layer(.09, (0, band(noise(.05), 1700, 7000) * np.exp(-T(.05) * 130)), (.005, tone(210, .06, 70) * .7)), "engine": engine, "shutter": lambda: layer(.3, (0, click(2100)), (.02, band(noise(.05), 1400, 8000) * np.exp(-T(.05) * 90)), (.09, click(1500) * .7), (.1, band(noise(.07), 900, 5000) * np.exp(-T(.07) * 70) * .7)),
    "chirp": lambda: layer(.6, *[(at, sweep(a, b, .09, 16, 1) * np.sin(np.pi * T(.09) / .09) * .8) for at, a, b in ((0, 2700, 4100), (.11, 3900, 2900), (.21, 2800, 4300), (.33, 4100, 3100))]), "flutter": lambda: layer(.8, *[(i * .07, low(whoosh(.07), 1800) * (1 - i * .07)) for i in range(10)]),
    "send": lambda: layer(.6, (0, whoosh(.3) * .8), (.1, sweep(500, 1300, .2, 9) * .5)),
}
def score(dur, sections, bpm=104):
    """Playful, slightly secretive underscore: pizzicato bass, marimba figure, finger snaps. `sections` = [[time, mood], ...]
    moods: hook (full), main (lighter), tense (low pulse, no beat), warm (major, vibraphone), break (almost nothing)."""
    n = int((dur + 3) * SR); dry, wet = np.zeros(n), np.zeros(n); beat = 60 / bpm; e = beat / 2; mood = lambda t: next((m for a, m in reversed(sections) if t >= a - .02), "main")
    minor = [(45, 57, 60, 64), (41, 57, 60, 65), (38, 57, 62, 65), (40, 56, 59, 64)]; major = [(48, 55, 60, 64), (41, 57, 60, 65), (45, 57, 60, 64), (43, 55, 59, 65)]; fig = [0, None, 2, 1, None, 3, 2, None, 3, None, 1, 2, None, 0, 1, None]
    def add(at, x, g, w=.25): i = int(at * SR); k = min(len(x), n - i); dry[i:i + k] += x[:k] * g; wet[i:i + k] += x[:k] * g * w
    for i in range(int(dur / e) + 1):
        at = i * e + (.018 if i % 2 else 0); m = mood(at); c = (major if m == "warm" else minor)[i // 8 % 4]; st = i % 8
        if m in ("hook", "main") and st in (0, 3, 4, 6): add(at, pizz(c[0] + (7 if st == 6 else 12 if st == 3 else 0)), .95 if st in (0, 4) else .55, .12)
        if m == "warm" and st in (0, 4): add(at, pizz(c[0] + (7 if st else 0)), .7, .2)
        if m == "tense" and st in (0, 1, 4, 5): add(at, pizz(33 + (1 if st > 3 else 0)), .9 if st in (0, 4) else .5, .2)
        q = fig[i % 16]
        if q is not None and (m == "hook" or m == "main" and i % 32 < 26): add(at, marimba(c[q] + 12 if q else c[1] + 12), .42 if m == "hook" else .3, .4)
        if m == "tense" and st in (2, 6): add(at, bell(75 if st == 2 else 74, 1.2, 4), .12, 1)
        if m == "warm" and st in (0, 2, 3, 5, 6): add(at, bell(c[1 + (i * 2) % 3] + 12, 1.4, 3.2), .2, .9)
        if m == "break" and st == 0: add(at, bell(88, 1.4, 3), .12, 1.2)
        if m in ("hook", "main") and st in (2, 6): add(at, SFX["snap"](), .3 if m == "hook" else .2, .5)
        if m == "hook" and i % 2: add(at, high(noise(.04), 6500) * np.exp(-T(.04) * 90), .07, .1)
    ir = noise(1.1) * np.exp(-T(1.1) * 5.5); L, Rr = signal.fftconvolve(wet, ir)[:n], signal.fftconvolve(wet, np.roll(ir, 911))[:n]; k = .055
    return np.column_stack([dry + L * k, dry + Rr * k])[:int(dur * SR)]
