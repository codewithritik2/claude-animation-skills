# Library reference

## Actor
`s.actor(name, {x, y, s, seed, breathe, sway, blink})`. Names: `patrick-jane` (CHAR-001), `mia` (CHAR-002), `waiter` (CHAR-003). `x, y` is the floor point in 1080 x 1920 space; default scale .705 matches the reference video.
- `.play(clip, start, duration, {side, amt, tin, tout, over})`: `amt` strength, `tin`/`tout` seconds in and out, `over` overshoot.
- `.talk(track)`, `.blinkAt(t, ...)`, `.hold('R', 'tray', from, until)`.
- Always on: breathing, weight shift, natural blinking, and springs that make hair, watch chain and dress trail the body.

## Clips
| Group | Names |
|---|---|
| Face, head | smile, grin, blink, wink, headTilt, nod `{times}`, shakeHead `{times}`, lookAround, lookAt `{dir, up}`, listen |
| Emotion | surprise, confusion, confidence, nervous, laugh |
| Hands | raiseFinger, point, explain `{both, beat}`, present, wave, shrug, think, hold `{x, y}`, offer |
| Movement | walk `{dx}`, enter `{from, dist}`, exit `{to, dist}`, popIn |

Walking plans real footsteps from the distance, so feet stay planted. After `walk`, `enter` or `exit` the actor stays at the new position.

## Rig parts
Head, hair, eyes, eyelids, mouth, neck, torso, upper arms, forearms, hands (index finger and thumb slide out), thighs, lower legs, shoes, clothing, accessories. Each is drawn separately. Arms use joint angles or inverse kinematics (`ikL/ikR`); legs always use inverse kinematics from the planted foot. All pose channels are listed in `REST` in `engine/rig.js`.

## Camera
`pushIn(at, dur, {z, x, y})`, `pullBack`, `punch(at, {z})`, `closeUp(at, actor, {z})`, `reaction(at, actor)`, `whipTo(at, {x})`, `cutTo(at, state)`, `track(actor)`, `shake(at, amp)`, `handheld(0..1)`. `x, y` is the focus point, `z` the zoom. Vectors are redrawn at every zoom, so close-ups stay sharp. Depth: wall .8, lamp .94, performers 1, optional foreground 1.6.

## Transitions
`tr` on the outgoing shot: `cut`, `whip`, `fade`, `punch`, `foreground` (dark shape passes the lens), `iris` (match cut on a point).

## Environments
`navy-room` (options in `envOpts`: `frames`, `lampSwing`, `foreground: true`), `sheet` (white, for character sheets). Frame symbols: star, eye, triangle, psi, spiral, echo.

## Props
`tray`, `teacup`, `card`.

## Captions
`captions: {keywords: {word: colour}, maxWords, size, y}`. Colours: yellow, pink, green, blue, purple, red, or any hex value.

## Sounds
whoosh, whip, soft_whoosh, pop, tick, click, ding, sparkle, thud, heartbeat, riser. `"bed"` is a synthesised placeholder underscore; replace it with a licensed track.
