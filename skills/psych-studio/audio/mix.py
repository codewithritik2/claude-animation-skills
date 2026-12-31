"""Mix narration, music and sound effects into <episode>/audio/mix.wav (48 kHz stereo, -14 LUFS by default).

  mix.py <episode-folder> <seconds>

Reads <episode>/audio.json:
  {"voice": "voice.mp3", "voice_at": 0, "music": {"file": "music.mp3", "db": -30} or "bed", "duck_db": -8,
   "sfx": [{"name": "whoosh", "at": 1.3, "db": -16, "pan": 0.2}, {"file": "door.wav", "at": 4}]}
The narration is resampled and level-matched only: never stretched, pitched, trimmed or cut.
"""
import json, os, re, subprocess, sys
import numpy as np
from scipy import signal
SR = 48000; R = np.random.default_rng(3); T = lambda d: np.arange(int(d * SR)) / SR; db = lambda x: 10 ** (x / 20)
def band(x, lo, hi): return signal.sosfilt(signal.butter(2, [lo, hi], "band", fs=SR, output="sos"), x)
def low(x, f): return signal.sosfilt(signal.butter(2, f, "low", fs=SR, output="sos"), x)
noise = lambda d: R.standard_normal(int(d * SR))
def tone(f, d, k, h=(1, .35, .12)): t = T(d); return sum(a * np.sin(2 * np.pi * f * (i + 1) * t) * np.exp(-t * k * (1 + i * .7)) for i, a in enumerate(h)) * np.minimum(1, t / .004)
def sweep(f0, f1, d, k): t = T(d); return np.sin(2 * np.pi * np.cumsum(f0 + (f1 - f0) * (t / d) ** .6) / SR) * np.exp(-t * k) * np.minimum(1, t / .003)
def layer(d, *parts):
    o = np.zeros(int(d * SR))
    for at, x in parts: i = int(at * SR); n = min(len(x), len(o) - i); o[i:i + n] += x[:n]
    return o
def whoosh(d=.42): x = noise(d); t = T(d) / d; return (band(x, 260, 1100) * (1 - t) + band(x, 1100, 4200) * t) * np.sin(np.pi * t) ** 2
SFX = {
    "whoosh": whoosh, "whip": lambda: whoosh(.24), "soft_whoosh": lambda: low(whoosh(.55), 2200),
    "pop": lambda: sweep(420, 980, .12, 34), "tick": lambda: tone(2300, .05, 120), "click": lambda: band(noise(.03), 1500, 6000) * np.exp(-T(.03) * 160),
    "ding": lambda: tone(1318.5, 1.3, 4.5, (1, .3, .2, .08)), "sparkle": lambda: layer(1.2, *[(i * .065, tone(f, .8, 7) * .6) for i, f in enumerate((1568, 1976, 2349, 3136))]),
    "thud": lambda: sweep(120, 46, .4, 11) + low(noise(.4), 500) * np.exp(-T(.4) * 32) * .5, "heartbeat": lambda: layer(.7, (0, sweep(80, 45, .25, 15)), (.2, sweep(70, 40, .25, 17) * .7)),
    "riser": lambda: band(noise(1.6), 500, 5000) * (T(1.6) / 1.6) ** 2.4 * .6 + np.sin(2 * np.pi * np.cumsum(180 * 2 ** (T(1.6) * 1.4)) / SR) * (T(1.6) / 1.6) ** 2 * .3,
}
def bed(dur):
    """Quiet placeholder underscore: plucked minor-key figure over a soft pad."""
    out = np.zeros(int(dur * SR) + SR * 4); beat = 60 / 92; f = lambda m: 440 * 2 ** ((m - 69) / 12); ch = [(45, 57, 60, 64), (41, 53, 57, 60), (48, 55, 60, 64), (43, 55, 59, 62)]
    for i in range(int(dur / (beat / 2)) + 1):
        at = int(i * beat / 2 * SR); c = ch[i // 8 % 4]; x = low(tone(f(c[(0, 1, 2, 3, 2, 1, 3, 2)[i % 8]] + 12), .7, 7), 2400) * (.55 if i % 2 else .8); out[at:at + len(x)] += x
        if i % 8 == 0:
            d = beat * 4 + .5; t = T(d); e = np.minimum(1, t / .5) * np.minimum(1, (d - t) / .5); x = sum(np.sin(2 * np.pi * f(m) * t + m) for m in c) * e * .12; out[at:at + len(x)] += x[:len(out) - at]
    return out[:int(dur * SR)]
def load(p):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], check=True, capture_output=True).stdout; return np.frombuffer(r, np.float32).reshape(-1, 2).astype(float)
def put(o, x, at, g, pan=0):
    x = np.column_stack([x, x]) if x.ndim == 1 else x; i = int(round(at * SR)); s = max(0, -i); i = max(0, i); n = min(len(x) - s, len(o) - i)
    if n > 0: o[i:i + n] += x[s:s + n] * g * np.array([min(1, 1 - pan), min(1, 1 + pan)])
PCM = ["-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-"]; raw = lambda x: x.astype(np.float32).tobytes()
def lufs(x):
    r = subprocess.run(["ffmpeg", "-hide_banner", *PCM, "-af", "ebur128", "-f", "null", "-"], input=raw(x), capture_output=True).stderr.decode(); return float(re.findall(r"I:\s+(-?[\d.]+|-inf) LUFS", r)[-1])
def main():
    ep, dur = os.path.realpath(sys.argv[1]), float(sys.argv[2]); ad = os.path.join(ep, "audio"); os.makedirs(ad, exist_ok=True); cfgp = os.path.join(ep, "audio.json"); cfg = json.load(open(cfgp)) if os.path.exists(cfgp) else {}
    n = int(round(dur * SR)); voice, music, fx = (np.zeros((n, 2)) for _ in range(3)); rel = lambda f: f if os.path.isabs(f) else os.path.join(ad, f)
    if cfg.get("voice"):
        v = load(rel(cfg["voice"])); at = cfg.get("voice_at", 0); put(voice, v, at, 1)
        if at + len(v) / SR > dur + .05: print(f"WARNING: the narration file ends at {at + len(v) / SR:.2f} s but the episode is {dur:.2f} s long, so its end is cut off. Lengthen the episode.")
    m = cfg.get("music")
    if m:
        m = {"file": m} if isinstance(m, str) else m; x = bed(dur) if m["file"] == "bed" else load(rel(m["file"])); x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9)
        while len(x) < n: x = np.concatenate([x, x])
        put(music, x[:n], 0, db(m.get("db", -30))); t = np.arange(n) / SR; music *= (np.minimum(1, t / .15) * np.minimum(1, (dur - t) / .5).clip(0))[:, None]
        if cfg.get("voice"):                               # duck the music under the narration
            e = signal.sosfiltfilt(signal.butter(1, 3, "low", fs=SR, output="sos"), np.abs(voice).mean(1)); music *= (1 - (1 - db(cfg.get("duck_db", -8))) * np.clip(e / (e.max() * .25 + 1e-9), 0, 1))[:, None]
    for s in cfg.get("sfx", []):
        if "file" not in s and s["name"] not in SFX: sys.exit(f"unknown sound {s['name']}: use one of {', '.join(SFX)}")
        x = load(rel(s["file"])) if "file" in s else SFX[s["name"]](); put(fx, x / (np.abs(x).max() + 1e-9), s["at"], db(s.get("db", -18)), s.get("pan", 0))
    mix, out, af, note = voice + music + fx, os.path.join(ad, "mix.wav"), [], "silent"
    if np.abs(mix).max() > 1e-6:
        target = cfg.get("lufs", -14); was = lufs(mix); mix = mix * db(target - was); af = ["-af", "alimiter=limit=0.8:attack=3:release=80:level=disabled"]; note = f"{was:.1f} LUFS brought to {target}"
    subprocess.run(["ffmpeg", "-v", "error", "-y", *PCM, *af, "-c:a", "pcm_s24le", out], input=raw(mix), check=True); print(f"mix: {dur:.2f} s, {note}")
main()
