// Checks word timing, captions, lip-sync and cuts against a real voiceover (the opening lines of the reference video).
// The recording is not stored with the project: put any voiceover at audio/voice.mp3 to run it.
const KEYWORDS = { like: 'pink', thirty: 'yellow', seconds: 'yellow', guard: 'blue', waiter: 'yellow', suspect: 'red' };
const at = (word, n = 0) => WORDS.filter(w => capKey(w.w) === word)[n].s;   // time of a spoken word
EPISODE({
  dur: 5.2, captions: { keywords: KEYWORDS },
  shots: [
    { start: 0, end: at('guard') - .1, env: 'navy-room', tr: 'whip', setup(s) {
      s.camera.pushIn(0, at('anyone'), { z: 1.05 }).punch(at('anyone'), { z: 1.75, y: 830 }).pullBack(at('thirty') - .1, .4, { z: 1.12 });
      s.actor('patrick-jane', { x: 540, seed: 3 }).talk(speechTrack(WORDS, LEVELS)).hold('R', 'teacup').play('hold', -1, 9).play('headTilt', .3, 1.1).play('smile', 2.2, 1.2);
    } },
    { start: at('guard') - .1, end: 5.2, env: 'navy-room', setup(s) {
      const g = at('guard') - .1; s.camera.base.z = 1.1; s.camera.pushIn(0, 2, { z: 1.2 });
      s.actor('waiter', { x: 730, seed: 5 }).hold('R', 'tray').play('hold', -1, 9).play('nod', at('waiter') - g, .9); s.actor('mia', { x: 300, seed: 8 }).play('surprise', at('suspect') - g, 1.6);
    } },
  ],
});
