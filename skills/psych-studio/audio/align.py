"""Word-level timing for a finished voiceover. The audio itself is only read, never changed.

  align.py <episode-folder> [voiceover.mp3]

Writes <episode>/words.js: WORDS (word, start, end) for captions and lip-sync, LEVELS (loudness per video frame).
Sources, best first:
  1. audio/voice.timestamps.json: the ElevenLabs "with-timestamps" response (exact times from ElevenLabs).
  2. Speech recognition on this computer (Parakeet, kit/models). With audio/script.txt the caption spelling comes from the script.
"""
import difflib, glob, json, os, re, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.realpath(__file__)); KIT = os.path.realpath(os.path.join(HERE, "..", "..", "..", "kit")); FPS = 30
norm = lambda w: re.sub(r"[^a-z0-9]", "", w.lower())

def load(path, sr=16000):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.float32)

def from_elevenlabs(path):
    d = json.load(open(path)); a = d.get("alignment") or d; out, cur = [], None
    for ch, s, e in zip(a["characters"], a["character_start_times_seconds"], a["character_end_times_seconds"]):
        if ch.isspace(): cur = None; continue
        if cur is None: cur = {"w": "", "s": s, "e": e}; out.append(cur)
        cur["w"] += ch; cur["e"] = e
    return out

def recognise(a, sr=16000):
    import sherpa_onnx
    m = glob.glob(os.path.join(KIT, "models", "sherpa-onnx-nemo-parakeet*"))
    if not m: sys.exit(f"the word-timing model is missing: run  bash {KIT}/setup.sh --voice")
    d = m[0]; r = sherpa_onnx.OfflineRecognizer.from_transducer(encoder=f"{d}/encoder.int8.onnx", decoder=f"{d}/decoder.int8.onnx", joiner=f"{d}/joiner.int8.onnx", tokens=f"{d}/tokens.txt", model_type="nemo_transducer", num_threads=4)
    s = r.create_stream(); s.accept_waveform(sr, a); r.decode_stream(s); out = []
    for tok, t in zip(s.result.tokens, s.result.timestamps):
        if tok[0] in " ▁" or not out: out.append({"w": tok.strip(" ▁"), "s": float(t)})
        else: out[-1]["w"] += tok
    return out

def fit_script(script, heard, dur):
    """Keep the script's spelling, take the times from what was heard. Mismatched stretches ("30" / "thirty") share their span."""
    A, B = [norm(w) for w in script], [norm(h["w"]) for h in heard]; starts = [None] * len(script); hits = 0
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(a=A, b=B, autojunk=False).get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1): starts[i1 + k] = heard[j1 + k]["s"]; hits += 1
        elif i2 > i1:
            t0 = heard[j1]["s"] if j1 < len(heard) else dur; t1 = heard[j2]["s"] if j2 < len(heard) else dur
            if j1 == j2 and j1 > 0: t0 = (heard[j1 - 1]["s"] + t1) / 2
            for k in range(i2 - i1): starts[i1 + k] = t0 + (t1 - t0) * k / (i2 - i1)
    return [{"w": w, "s": s} for w, s in zip(script, starts)], hits

def snap(words, a, sr=16000):
    """Recognition is only accurate to about 0.08 s. Where the voice restarts after a silence, use the measured onset instead."""
    h = sr // 100; n = len(a) // h; lv = 20 * np.log10(np.sqrt(np.mean(a[:n * h].reshape(n, h) ** 2, 1)) + 1e-9); quiet = lv < np.percentile(lv, 95) - 28; gaps, i = [], 0
    while i < n:
        j = i
        while j < n and quiet[j]: j += 1
        if j - i >= 7: gaps.append((i / 100, j / 100))
        i = max(j, i + 1)
    for g0, g1 in gaps:
        k = next((q for q, w in enumerate(words) if w["s"] > g0 - .05), None)
        if k is not None and abs(words[k]["s"] - g1) <= .24: words[k]["s"] = g1; words[k]["gap"] = g0
    for w, nx in zip(words, words[1:]):
        g = nx.pop("gap", None)
        if g is not None: w["e"] = max(w["s"] + .08, g)
    words[0].pop("gap", None); return gaps

def main():
    ep = os.path.realpath(sys.argv[1]); ad = os.path.join(ep, "audio")
    src = sys.argv[2] if len(sys.argv) > 2 else next((p for p in sorted(glob.glob(os.path.join(ad, "voice.*"))) if p.lower().endswith((".mp3", ".wav", ".m4a", ".flac"))), None)
    if not src: sys.exit(f"no voiceover: put it at {ad}/voice.mp3")
    a = load(src); dur = len(a) / 16000; hop = 16000 / FPS
    rms = np.array([np.sqrt(np.mean(a[int(i * hop):int((i + 1) * hop)] ** 2) + 1e-12) for i in range(int(len(a) / hop))]); lv = np.clip((20 * np.log10(rms / (np.percentile(rms, 95) + 1e-9)) + 30) / 30, 0, 1)
    ts, sc = os.path.join(ad, "voice.timestamps.json"), os.path.join(ad, "script.txt")
    if os.path.exists(ts): words, how = from_elevenlabs(ts), "ElevenLabs timestamps"
    else:
        words, how = recognise(a), "speech recognition"
        if not words: sys.exit("no speech was recognised in this file")
        if os.path.exists(sc):
            script = open(sc).read().split(); words, hits = fit_script(script, words, dur); how += f", {hits} of {len(script)} script words matched exactly"
            if hits < .8 * len(script): print("WARNING: fewer than 80% of the script words were heard. Check that script.txt is the text of this recording.")
    if how != "ElevenLabs timestamps":
        for g0, g1 in snap(words, a):
            if g1 - g0 >= .3: print(f"  pause {g0:.2f} to {g1:.2f} s")
    for i, w in enumerate(words):
        nxt = words[i + 1]["s"] if i + 1 < len(words) else dur
        if "e" not in w:                                   # end = next word, or where the voice drops away
            e = min(nxt, w["s"] + .25 + .09 * len(w["w"])); f0, f1 = int((w["s"] + .12) * FPS), int(e * FPS); q = [f for f in range(f0, min(f1, len(lv))) if lv[f] < .12]; w["e"] = q[0] / FPS if q else e
        w["s"], w["e"] = round(float(w["s"]), 3), round(float(max(w["e"], w["s"] + .06)), 3)
    with open(os.path.join(ep, "words.js"), "w") as f: f.write("const WORDS = " + json.dumps(words, ensure_ascii=False) + ";\nconst LEVELS = " + json.dumps([round(float(x), 2) for x in lv]) + ";\n")
    print(f"{len(words)} words over {dur:.2f} s ({how})"); print(" ".join(f"{w['w']}@{w['s']:.2f}" for w in words))

if __name__ == "__main__": main()
