# What the stick-figure engine does, and what this studio kept or changed

Read from the source of `skills/stick-figure/engine` at commit e225238, which is identical in the original repository and this copy.

| Area | Original | This studio |
|---|---|---|
| Drawing | Canvas 2D, plain scripts, every frame a pure function of time | Kept |
| Character (`chars.js`) | `drawStick`: line limbs, bean torso, circle head. Two-bone arm IK, legs by angle only | Measured skeleton with separate solid parts, arm IK, planted-foot leg IK, springs |
| Animation | No acting library: each shot computes its own angles, two or three static poses | Timeline of reusable, blendable clips with anticipation, overlap and overshoot |
| Faces | About ten fixed eye and mouth drawings, switched | Continuous channels, so expressions blend |
| Camera | Scale and translate written by hand in each shot | Camera with named moves and depth layers |
| Transitions (`main.js`) | Hard cut and whip with averaged motion blur | Those plus fade, punch, foreground wipe, iris |
| Captions | 1 to 2 words, lowercase, Poppins, whole chunk shown at once | Reference style: up to 3 words, per-word highlight, coloured key words |
| Word timing (`align.py`) | Parakeet speech recognition matched to the script | Same model, plus ElevenLabs timestamps, better handling of mismatches, loudness for lip-sync |
| Voice handling (`make.sh`) | Trims silence, converts to 44.1 kHz mono | Narration never trimmed; resampled to 48 kHz and level-matched only |
| Mix (`audio.py`) | Synthesised music and effects written per reel | `audio.json` cue list, sound library, music ducking |
| Render (`render.js`) | JPEG frames, x264 at CRF 17, AAC 192k | Lossless frames, one final encode at 14 Mbps, Rec.709 tags, AAC 256k |

The original has no lip-sync and no character library.
