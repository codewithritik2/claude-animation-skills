# Status after Episode 01

## Used in a finished video
- All five characters, compared with Ash's two line-up sheets (`test-characters`, `test-library`).
- `navy-room` plain and with the party dressing, `burst`, `board`.
- Every graphic in `graphics/graphics.js`; transitions whip, zoom, wipe, flash.
- Word timing by speech recognition, corrected to measured voice onsets after each pause.
- Synthesised score, an effects library, ducking, stems, caption export.

## Written but not used in a finished video
- Camera closeUp, reaction, whipTo, track. Transitions fade, punch, foreground, iris. Props: card. Foreground plant.
- ElevenLabs timestamp import (`audio/voice.timestamps.json`): no such file was available yet.

## Limits
- Word starts inside a continuous phrase are accurate to about 0.08 s; after a pause they are measured to 0.01 s.
- The characters face the viewer. They turn their heads, but there is no side or back view.
- The mix was checked by measurement and by transcribing it again, not by listening.
- A 69 s episode takes about 7 minutes to render on 4 cores.
