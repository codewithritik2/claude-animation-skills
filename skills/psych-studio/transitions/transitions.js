// transitions.js: u runs 0..1, the cut happens at .5. a = outgoing picture, b = incoming (only with needsBoth).
TRANSITIONS.whip = { dur: .4, draw(o, live, _, u) { const p = u < .5 ? Ease.in(u * 2) : 1 - Ease.out(u * 2 - 1); smear(o, live, p * 300, (u < .5 ? -1 : 1) * p * 420); } };
TRANSITIONS.fade = { dur: .5, needsBoth: true, draw(o, a, b, u) { o.save(); reset(o); o.drawImage(a, 0, 0); o.globalAlpha = Ease.sine(u); o.drawImage(b, 0, 0); o.restore(); } };
TRANSITIONS.punch = { dur: .3, draw(o, live, _, u) { const k = 1 + (u < .5 ? Ease.in(u * 2) * .25 : (1 - Ease.out(u * 2 - 1)) * .12); o.save(); reset(o); o.translate(540, 900); o.scale(k, k); o.drawImage(live, -540, -900); o.restore(); } };
// a dark shape passes close to the lens and hides the cut
TRANSITIONS.foreground = { dur: .7, needsBoth: true, draw(o, a, b, u) { const x = lerp(-900, 1980, u); o.save(); reset(o); o.drawImage(a, 0, 0); o.beginPath(); o.rect(0, 0, x, H); o.clip(); o.drawImage(b, 0, 0); o.restore(); o.save(); reset(o); const g = o.createLinearGradient(x - 420, 0, x + 420, 0); g.addColorStop(0, 'rgba(7,9,22,0)'); g.addColorStop(.25, '#070916'); g.addColorStop(.75, '#070916'); g.addColorStop(1, 'rgba(7,9,22,0)'); o.fillStyle = g; o.fillRect(x - 420, 0, 840, H); o.restore(); } };
// match cut: iris closing/opening on a shared point, e.g. an eye to a clock
TRANSITIONS.iris = { dur: .7, needsBoth: true, draw(o, a, b, u) { o.save(); reset(o); o.drawImage(a, 0, 0); circle(o, 540, 820, Ease.inOut(u) * 1300); o.clip(); o.drawImage(b, 0, 0); o.restore(); } };
