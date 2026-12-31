"""Mix narration, music and sound effects into <episode>/audio/mix.wav (48 kHz stereo, -14 LUFS by default).

  mix.py <episode-folder> <seconds>

Reads <episode>/audio.json:
  {"voice": "voice.mp3", "voice_at": 0, "music": {"file": "music.mp3", "db": -30} or "score" (synthesised, follows EPISODE.music) or "bed", "duck_db": -8,
   "sfx": [{"name": "whoosh", "at": 1.3, "db": -16, "pan": 0.2}, {"file": "door.wav", "at": 4}]}
Sound effects and music moods declared in episode.js arrive through audio/cues.json, written by build.sh.
The narration is resampled and level-matched only: never stretched, pitched, trimmed or cut.
"""
import json, os, re, subprocess, sys
import numpy as np
from scipy import signal
sys.path.insert(0, os.path.dirname(os.path.realpath(__file__)))
from sounds import SR, SFX, T, low, score, tone
db = lambda x: 10 ** (x / 20)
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
    cp = os.path.join(ad, "cues.json"); cues = json.load(open(cp)) if os.path.exists(cp) else {}
    n = int(round(dur * SR)); voice, music, fx = (np.zeros((n, 2)) for _ in range(3)); rel = lambda f: f if os.path.isabs(f) else os.path.join(ad, f)
    if cfg.get("voice"):
        v = load(rel(cfg["voice"])); at = cfg.get("voice_at", 0); put(voice, v, at, 1)
        if at + len(v) / SR > dur + .05: print(f"WARNING: the narration file ends at {at + len(v) / SR:.2f} s but the episode is {dur:.2f} s long, so its end is cut off. Lengthen the episode.")
    m = cfg.get("music")
    if m:
        m = {"file": m} if isinstance(m, str) else m; x = bed(dur) if m["file"] == "bed" else score(dur, cues.get("sections") or [[0, "main"]]) if m["file"] == "score" else load(rel(m["file"])); x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9)
        while len(x) < n: x = np.concatenate([x, x])
        put(music, x[:n], 0, db(m.get("db", -30))); t = np.arange(n) / SR; music *= (np.minimum(1, t / .15) * np.minimum(1, (dur - t) / .5).clip(0))[:, None]
        if cfg.get("voice"):                               # duck the music under the narration
            e = signal.sosfiltfilt(signal.butter(1, 3, "low", fs=SR, output="sos"), np.abs(voice).mean(1)); music *= (1 - (1 - db(cfg.get("duck_db", -8))) * np.clip(e / (e.max() * .25 + 1e-9), 0, 1))[:, None]
    for s in cfg.get("sfx", []) + cues.get("sfx", []):
        if "file" not in s and s["name"] not in SFX: sys.exit(f"unknown sound {s['name']}: use one of {', '.join(SFX)}")
        x = load(rel(s["file"])) if "file" in s else SFX[s["name"]](); put(fx, x / (np.abs(x).max() + 1e-9), s["at"], db((s.get("db") or -18) + cfg.get("sfx_db", 0)), s.get("pan") or 0)
    if cfg.get("stems"):                                   # separate files for re-editing
        os.makedirs(os.path.join(ad, "stems"), exist_ok=True)
        for name, x in (("voice", voice), ("music", music), ("effects", fx)): subprocess.run(["ffmpeg", "-v", "error", "-y", *PCM, "-c:a", "pcm_s24le", os.path.join(ad, "stems", name + ".wav")], input=raw(x), check=True)
        q = np.abs(voice).mean(1) > .01; r = lambda x: 20 * np.log10(np.sqrt(np.mean(x[q] ** 2)) + 1e-9); print(f"while the voice speaks: voice {r(voice):.1f} dB, music {r(music):.1f} dB, effects {r(fx):.1f} dB")
    mix, out, af, note = voice + music + fx, os.path.join(ad, "mix.wav"), [], "silent"
    if np.abs(mix).max() > 1e-6:
        target = cfg.get("lufs", -14); was = lufs(mix); mix = mix * db(target - was); af = ["-af", "alimiter=limit=0.8:attack=3:release=80:level=disabled"]; note = f"{was:.1f} LUFS brought to {target}"
    subprocess.run(["ffmpeg", "-v", "error", "-y", *PCM, *af, "-c:a", "pcm_s24le", out], input=raw(mix), check=True); print(f"mix: {dur:.2f} s, {note}")
main()
