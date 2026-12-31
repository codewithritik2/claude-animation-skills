// Phase 1 demo: Patrick under the golden lamp. Blink, smile, raise the index finger, explain, slow push-in. 5 seconds.
EPISODE({
  name: 'demo-001', captions: false,
  shots: [{
    start: 0, end: 5, env: 'navy-room',
    setup(s) {
      s.camera.pushIn(.25, 4.75, { z: 1.32, y: 850, x: 548 });
      const pj = s.actor('patrick-jane', { x: 540, seed: 3 });
      pj.blinkAt(.6, 2.74, 4.35)
        .play('smile', .75, 1.1, { amt: .9 })
        .play('raiseFinger', 1.3, 1.85, { tout: .5 }).play('grin', 1.38, 1.5, { tout: .5 })
        .play('explain', 2.7, 2.9, { tin: .42, beat: .74 }).play('explain', 3.4, 2.2, { side: 'L', tin: .45, beat: .74, amt: .9 })
        .play('grin', 3.05, 2.4, { amt: .55 }).play('lookAt', 2.95, 1.1, { dir: 1, tin: .3 });
    },
  }],
});
