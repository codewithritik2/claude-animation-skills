# Library reference

## Actor
`s.actor(name, {x, y, s, seed, breathe, sway, blink})`. Names: `patrick-jane` (CHAR-001), `mia` (CHAR-002), `waiter` (CHAR-003), `guard` (CHR-004), `suspect` (CHR-005). `x, y` is the floor point in 1080 x 1920 space; default scale .705 matches the reference video.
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

## Added in Episode 01

**Clips** (`clips-acting.js`): raiseTwo, raiseThree, stern, closeEyes, stare, recoil, worry, relax, warmSmile, curious, chuckle `{pulses}`, chatter, exasperated, sad, approve, balance, trace (eyes walk the triangle), place `{x, y}` (hand to a point), handshake `{x, y}` (both actors, same start and point, one with `side: 'L'`).

**Actor**: `speak(from, to)`, `pin(draw, at)` (badge on the chest, e.g. `mia.pin(g.tagPin(), t)`), `anchors(t)` gives eyeL, eyeR, mouth, head, handL, handR, chest in scene coordinates.

**Sets**: `navy-room` with `envOpts: {party: true}` or `party: t => 0..1`; `burst` with `BURSTS.blue | burgundy | amber | cream`; `board` (navy, for cards).

**Transitions**: wipe `{color, color2, x, y}`, zoom `{x, y}`, flash `{rgb}`, passed as `trOpts`.

**Graphics** (`g.*`, all take `at` and most take `out`): header, heart(s), sparkle(s), burst, stars, rings, stopwatch `{label, turns, spin, done}`, question, numberCard, reticle, cross, check, strike, gaze (triangle), bubble `{segs}`, chatLines, dots, nameTag, tagPin, letters (a name that fades), badge, counter, bulb, ideaCard, bookmark, commentBar, tile, book, plus dim, edge and warm for light. Inks: green, blue, yellow, red, pink, orange, purple, gold, cream, navy.

**Sounds** (`audio/sounds.py`): all synthesised, nothing sampled. `"music": {"file": "score"}` plays the original underscore, whose mood follows `EPISODE.music`: hook, main, tense, warm, break. `"stems": true` also writes voice, music and effects as separate WAVs.

## Added in Episode 02

**Clips** (`graphics/detective.js`): juggle `{rate}`, drum (fingers tapping a table), sip (needs a teacup held in that hand), whisper.

**Sets**: `interview-room`: place actors at `y: SEAT_Y` so the table hides their legs; `envOpts: {onTable(c, S), clock: t => turns, wallClock: false}`. `evidence`: framed cork board in the navy room; pin cards in the shot's `back(c, S)`.

**Graphics**: card / detail (story cards: frontDoor, backDoor, tv, bed, clock, car, unknown), polygraph `{stop, calm}`, stamp, panel + inset (an actor inside a picture frame), wave (voice line), string (red thread), arrow.

**Prop**: magnifier. **Sounds**: scribble, stamp, rewind, tumble.

## Added in Episode 03

**Cast** (`characters/supporting.js`): `detective` (CHR-006), `manager` (CHR-007), `bystander` (CHR-008), `reporter` (CHR-009, give her the `mic` prop). `draw.hairBack` lets a character have long hair behind the shoulders.

**Set**: `office`: night by default, `envOpts.day` for working hours. Seated by default (`y: SEAT_Y`, `onTable(c, S)`); `table: false` gives a standing set with a floor and a door on the right, `doorOpen: t => 0..1`.

**Graphics** (`graphics/conversation.js`): zipper `{open: 0..1}` (scene coordinates, on `anchors().mouth`), bigClock `{h, m, label, sweep, alarm}`, gauge `{k}`, answerMachine `{tickets}`, mark (question or exclamation mark in any ink), padlock `{open}`, talk (speech bubble with several lines). Card icons: coffee, cake, meeting, leave, secret, truth, oops.

**Clips**: shh (with the `shush` prop), gasp (with `palm` on both hands), cupEar, bored.

## Added in Episode 04

**Sets** (`environments/ristorante.js`, traced from Ash's pictures): `ristorante`, the night street; `envOpts: {car: t => ({x, spin, lights, brake, star}), carBehind: true, warm}`. Actors stand in the road at `y: 1500` to `1660`. `cafe`: a daytime coffee shop, seated at `y: SEAT_Y`, `onTable(c, S)`.

**Props and graphics**: `drawSedan(c, o)` (the red car with the star sticker, origin on the ground), `streetPicture(c, t, {z, fx, fy})` (the whole street, small), `g.photo {w, flip: 0..1, glow, label}` (instant photo with a back). Card icons: home, key, sedan, gym, work.

**Clip**: ahem (fist to the mouth). **Sounds**: engine, shutter.

## Added in Episode 05

**Sets** (`environments/cities.js`, redrawn from Ash's pictures): `london`, `paris`, `newyork` at dusk with moving bus, boat, ferry, clock, lights and water; actors stand on a quay at `y: 1650` to `1690` (`envOpts.quay: false` removes it). `dawn-cafe`: booth, arched window, hanging lamps; seated at `y: SEAT_Y`; `envOpts: {onTable, behind, sill, night: t => 0..1, sun: t => 0..1}`. `behind` draws people between the wall and the booth.

**Props and graphics** (`graphics/canary.js`): `g.envelope` / `g.env {seal: london | paris | newyork | lock, sealAt}`, `g.seal`, `g.suitcase {open, inside}`, `g.canary {fly, flap, sing, awake}`, `g.cup`, `g.cage {door}`, `g.safe {door, dial}`, `g.portrait` (an actor in a round frame), `g.letter` (same text, one different word). Hand props: `rosecup`, `suitcase`.

**Sounds**: chirp, flutter. Everything is shown in `episodes/test-canary`.
