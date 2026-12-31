"""export.py <episode-folder>: caption files from audio/cues.json -> captions/<episode>.srt, .vtt and word-timings.json, timeline.json"""
import json, os, sys
ep = os.path.realpath(sys.argv[1]); d = json.load(open(os.path.join(ep, "audio", "cues.json"))); out = os.path.join(ep, "captions"); os.makedirs(out, exist_ok=True); name = os.path.basename(ep)
def ts(t, sep): ms = round(t * 1000); return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d}{sep}{ms % 1000:03d}"
cues = d["captions"]; text = lambda c: " ".join(w["w"] for w in c["words"])
with open(os.path.join(out, name + ".srt"), "w") as f: f.write("\n".join(f"{i}\n{ts(c['s'], ',')} --> {ts(min(c['e'], d['dur']), ',')}\n{text(c)}\n" for i, c in enumerate(cues, 1)))
with open(os.path.join(out, name + ".vtt"), "w") as f: f.write("WEBVTT\n\n" + "\n".join(f"{ts(c['s'], '.')} --> {ts(min(c['e'], d['dur']), '.')}\n" + "".join((f"<{ts(w['s'], '.')}>" if i else "") + w["w"] + " " for i, w in enumerate(c["words"])).strip() + "\n" for c in cues))
json.dump([w for c in cues for w in c["words"]], open(os.path.join(out, "word-timings.json"), "w"), indent=1); json.dump({"fps": 30, "dur": d["dur"], "shots": d["shots"], "sfx": d["sfx"], "music": d["sections"]}, open(os.path.join(ep, "timeline.json"), "w"), indent=1)
print(f"captions: {len(cues)} phrases, {sum(len(c['words']) for c in cues)} words")
