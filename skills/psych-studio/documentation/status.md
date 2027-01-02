# Status after Episode 05

## Used in a finished video
- Episode 05: `london`, `paris`, `newyork`, `dawn-cafe` and the canary-trap props from Ash's pictures (shown in `test-canary`).
- Episode 04: the `ristorante` street and red sedan from Ash's pictures (compared in `test-ristorante`), the `cafe` set and the instant photo.
- Episode 03: detective, manager, bystander and reporter (from Ash's supporting-cast sheet, compared in `test-cast`), and the `office` set by night, by day and standing.
- The first five characters, compared with Ash's two line-up sheets (`test-characters`, `test-library`).
- `interview-room` and `evidence` (Episode 02), and `navy-room` plain and with the party dressing, `burst`, `board`.
- Every graphic in `graphics/graphics.js` and `graphics/detective.js`; transitions whip, zoom, wipe, flash.
- Word timing by speech recognition, corrected to measured voice onsets after each pause.
- Magnifier, teacup, seated two-person scenes.
- Synthesised score, an effects library, ducking, stems, caption export.

## Written but not used in a finished video
- Camera closeUp, reaction, whipTo, track. Transitions fade, punch, foreground, iris. Props: card. Foreground plant.
- ElevenLabs timestamp import (`audio/voice.timestamps.json`): no such file was available yet.

## Limits
- From the supporting-cast sheet, the civilian and the seven small crowd variations are not built.
- Word starts inside a continuous phrase are accurate to about 0.08 s; after a pause they are measured to 0.01 s.
- The characters face the viewer. They turn their heads, but there is no side or back view.
- The mix was checked by measurement and by transcribing it again, not by listening.
- A 69 s episode takes about 7 minutes to render on 4 cores.
