---
name: psych-studio
description: Produces a finished vertical Instagram Reel (1080x1920, 30 fps, length follows the voiceover) for the psychology channel from a script and an ElevenLabs voiceover, using the channel's own flat-vector cast (Patrick Jane, Mia, the Waiter, the Guard, the Suspect, plus a detective, manager, reporter and bystander), navy lamp room, party, interview room, evidence wall and office, chapter graphics, word-synced captions and camera work. Use when the user runs /psych-studio, supplies a script or voiceover for the channel, or asks to add or change one of its characters, sets, props or animations.
---

# /psych-studio

Everything is drawn in code from the shared library in this folder. An episode only holds its voice, its shot list and its sound cues, so never copy or redraw a character inside an episode: fix the library and every episode gets the fix.

| Folder | Holds |
|---|---|
| `engine/` | maths, skeleton (`rig.js`), actor timeline, camera, compositor, player, renderer, `build.sh`, `bundle.js` |
| `characters/` | one file per character, plus `_wardrobe.js` (skeleton measurements, garments) |
| `animations/` | `clips.js` and `clips-acting.js`, the acting library |
| `graphics/` | `canary.js`: envelopes, suitcase, canary, cage, safe. `conversation.js`: mouth zip, clocks, gauge, padlock. `detective.js`: story cards, lie detector, stamps, picture panels. `graphics.js`: headers, bubbles, stopwatch, eye-contact triangle, name tag, cards, call to action |
| `environments/` `props/` `effects/` `transitions/` | sets, held objects and symbols, light and grain, cuts |
| `captions/` `audio/` `fonts/` | caption style; `export.py` (srt, vtt); `align.py`, `mix.py`, `sounds.py` (effects and score), `lipsync.js`; Nunito Black Italic |
| `episodes/` | `ep01-likeability` (the finished 68.7 s Reel: **use it as the pattern for a new episode**), `ep02-lie-spotting` (72.4 s, interview room and evidence wall), `ep03-better-questions` (67.6 s, office, supporting cast), `ep04-hidden-knowledge` (78.9 s, cafe, restaurant street, red car), `ep05-canary-trap` (59.5 s, London, Paris, New York, dawn cafe, canary), `demo-001` and the `test-*` episodes that check the library |
| `renders/` | finished files |
| `documentation/` | `reference-analysis.md` (what the look is), `library.md` (every clip, camera move, option), `repository-analysis.md`, `status.md` (what is and isn't built) |

Read `documentation/status.md` before promising a feature.

## Setup, once
Needs ffmpeg, Node 18+ and Python 3.10 to 3.13. From the repository root: `bash kit/setup.sh --voice` (installs Playwright and the word-timing model, about 1 GB).

## Making an episode
1. **Folder.** `episodes/<name>/` with `audio/voice.mp3` (the ElevenLabs file, untouched) and `audio/script.txt` (exact text read). If the user has the ElevenLabs timestamps response, save it as `audio/voice.timestamps.json`; those times are used instead of speech recognition.
2. **Time the words.** `kit/.venv/bin/python audio/align.py episodes/<name>`. It writes `words.js`. Fix any warning before going on. Never stretch, trim or re-pitch the narration; the picture follows the voice.
3. **Shot list.** Break the script into beats. New idea, new shot, usually 1.5 to 4 s. Hook moving on frame 1. For each beat write down who acts, the clip, the camera move and the reason for it. Show the plan to the user before a full episode.
4. **`episode.js`.** Take times from words, never from guesses: `at('triangle')`. See the example below.
5. **`audio.json`.** Music, sound effects and levels; format at the top of `audio/mix.py`.
6. **Look before rendering.** `node engine/render.js <name> still 0.5,3.2,8` writes `renders/stills/`. Add `SAFE=1` to see Instagram's interface zones. For motion, open `engine/player.html?ep=<name>` in a browser. Check the busiest moment of each shot.
7. **Build.** `bash engine/build.sh <name> 4`. Sound only: `AUDIO_ONLY=1`. New voice take: `ALIGN=1`.
8. **Check the finished file**: watch stills from the MP4 itself, confirm the specs `build.sh` prints, then hand over the MP4.

```js
const at = (word, n = 0) => WORDS.filter(w => capKey(w.w) === word)[n].s;
EPISODE({
  dur: 48.2, captions: { keywords: { like: 'pink', triangle: 'green' } },
  shots: [{
    start: 0, end: at('guard') - .1, env: 'navy-room', tr: 'whip',          // times inside setup() count from the start of the shot
    setup(s) {
      s.camera.pushIn(0, 2, { z: 1.15 }).punch(at('anyone'), { z: 1.7, y: 830 });
      const jane = s.actor('patrick-jane', { x: 540, seed: 3 });              // a different seed per actor, or they breathe and blink in step
      jane.talk(speechTrack(WORDS, LEVELS, 0, at('guard'))).play('raiseFinger', 1.2, 1.8).play('smile', .4, 1.2);
    },
  }],
});
```
`speechTrack` uses episode time. In a later shot, shift it: `const T = speechTrack(WORDS.map(w => ({ ...w, s: w.s - start, e: w.e - start })), LEVELS.slice(Math.round(start * 30)))`.

### One clock
`EPISODE({ clock: 'episode', ... })` lets every time inside `setup`, `props`, `front` and `sfx` be an episode second read from the narration, so nothing has to be shifted per shot. Inside `front(c, S)` that time is `S.T`; `S.t` is the shot's own time, which `actor.anchors()` needs. `actor.speak(from, to)` moves the mouth to the narration between two times. `overlay(c, t)` draws above every cut (chapter headers). `sfx` and `music` are declared next to the shots and reach the mixer through `audio/cues.json`.

## House style
- Flat shapes, no outlines on characters, one hard vertical split: left side lit, right side darker. No eyebrows, noses or lashes; acting comes from lids, gaze, mouth, head angle and arms.
- Keep heads, faces and key graphics inside x 90 to 930, y 250 to 1500. Captions are placed there automatically.
- Give each gesture a reason in the narration, one main action at a time. Overlap clips by 0.1 to 0.3 s so poses flow into each other. Keep something alive in every shot, but let the camera rest when the words need attention.
- Clips are written for the right hand; `side: 'L'` mirrors them.
- Text that must line up with a face uses `actor.anchors(S.t)` and `project()`, never typed-in coordinates.
- Captions: 2 to 4 words, one coloured key word per phrase.

## Extending the library
- **Character:** new file in `characters/` with colours, body measurements and draw functions, then add it to `engine/manifest.js`. Measure from a reference image: floor at y = 0, Patrick's sheet is 1 px per unit. Compare side by side with the reference (`episodes/test-characters`).
- **Clip, prop, set, transition:** add to its library file with `CLIP`, `PROP`, `ENVIRONMENT` or `TRANSITIONS`, and run `episodes/test-animations` to check all three characters.
- Everything must depend only on time `t` (no `Math.random`, no state between frames), because frames render out of order.
