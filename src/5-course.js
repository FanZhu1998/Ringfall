/* ----- building blocks of a sector. Each lays its things from distance s and says how long it was ----- */
const roomy = () => clamp(11 / view.w, 1, 1.5);   // narrow screens get fewer rocks
const LAY = {
  trail(s, { n = 7, easy = 0, rocks: extra = 0, gap = 40 + G.sector * 1.5 }) {
    G.easy = easy;
    for (let i = 0; i < n; i++) {
      const q = s + i * gap, [x, y] = path(q), [x2] = path(q + 10); gateAt(q, x, y, { lean: (x2 - x) * .05 });
      for (let k = 0; k < extra; k++) { const a = rand(TAU), r = sizeOf(rand() < .6 ? 0 : 1), d = GATE_R + r + rand(1.6, 6); rockAt(q + rand(8, gap - 8), x + Math.cos(a) * d, y + Math.sin(a) * d, r, r > 1.3 ? 1 : 0); }
    }
    G.easy = 0; return n * gap + 24;
  },
  field(s, { len = 240, gap = 9, big = .08 }) {
    if (G.mode === 'fly' && !hint.seen) { hint.seen = 1; cues.push({ s: s - 90, go: () => hint(0, touch() ? 'Hold Boost to ram through small ice' : 'Hold Shift to boost and ram through small ice') }); }
    for (let q = s; q < s + len; q += gap * roomy() * slack(.2) * rand(.6, 1.4)) {
      const kind = rand() < big ? 2 : rand() < .42 ? 1 : 0, r = sizeOf(kind), [px, py] = path(q);
      for (let t = 0; t < 7; t++) { const x = rand(-view.w - 4, view.w + 4), y = rand(view.bottom - 2, view.top + 3); if (Math.hypot(x - px, y - py) > r + 2.5 + kind * .5) { rockAt(q, x, y, r, kind, { vx: rand(-.5, .5) }); break; } }
    }
    return len + 20;
  },
  wall(s) {
    if (G.mode === 'fly' && hint.seen < 9 && !hint.nuke) { hint.nuke = 1; cues.push({ s: s - 190, go: () => hint(0, touch() ? 'Tap Nuke to clear everything ahead' : 'Press X to nuke everything ahead') }); }
    const [hx, hy] = path(s), step = 4.3;
    for (let x = -view.w - 3; x <= view.w + 3; x += step) for (let y = view.bottom - 1; y <= view.top + 2; y += step) {
      const kind = rand() < .5 ? 1 : 0, r = kind ? rand(1.5, 2) : rand(1, 1.3), X = x + rand(-.8, .8), Y = y + rand(-.8, .8);
      if (Math.hypot(X - hx, Y - hy) > r + GATE_R + .9) rockAt(s + rand(-6, 6), X, Y, r, kind);
    }
    gateAt(s, hx, hy); return 80;
  },
  tunnel(s, { len = 360 }) {
    for (let q = s, a = 0; q < s + len; q += 14, a += .55) {
      const [px, py] = path(q), n = 5; for (let i = 0; i < n; i++) { const t = a + i / n * TAU, r = rand(2, 2.9), d = 6.6 + r; rockAt(q + rand(-3, 3), px + Math.cos(t) * d, Math.max(FLOOR, py + Math.sin(t) * d), r, 1, { hp: 5 }); }
    }
    for (let q = s + 26; q < s + len; q += 52) gateAt(q, ...path(q));
    return len + 40;
  },
  mines(s, { len = 200 }) {
    for (let q = s; q < s + len; q += 17 * roomy()) for (let i = 0; i < 3; i++) { const [px, py] = path(q), x = rand(-view.w, view.w), y = rand(view.bottom, view.top); if (Math.hypot(x - px, y - py) > 4.4) foe('mine', { s: q + rand(-5, 5), x, y, z: -400, t: rand(9) }); }
    for (let q = s + 30; q < s + len; q += 60) gateAt(q, ...path(q));
    return len + 30;
  },
  darts(s, { n = 6 }) { cues.push({ s: s - 330, go: () => { darts(n); if (hint.seen < 9 && !hint.missiles) { hint.missiles = 1; hint(1.2, touch() ? 'Tap Missiles: they track targets by themselves' : 'Press R for missiles that track targets by themselves'); } } }); return 110; },
  guns(s, { n = 1 }) { cues.push({ s: s - 250, go: () => { gunners(n); if (G.sector > 2 && rand() < .55) stingers(2); if (hint.seen < 2) { hint.seen = 2; hint(1.4, touch() ? 'Tap Roll to deflect enemy fire' : 'Press Q or E to roll and deflect enemy fire'); } } }); return LAY.field(s, { len: 230, gap: 17, big: 0 }); },
  stingers(s, { n = 2 }) { cues.push({ s: s - 200, go: () => stingers(n) }); return LAY.field(s, { len: 190, gap: 17, big: 0 }); },
  lancers(s, { n = 1 }) { cues.push({ s: s - 230, go: () => lancers(n) }); return LAY.field(s, { len: 220, gap: 20, big: 0 }); },
  layer(s, { n = 1 }) { cues.push({ s: s - 240, go: () => layers(n) }); return LAY.trail(s, { n: 5 }); },
  bastion(s, { n = 1 }) { cues.push({ s: s - 330, go: () => { bastions(n); if (G.sector > 2) gunners(1); } }); return LAY.trail(s, { n: 6 }); },
  hive(s, { n = 1 }) { cues.push({ s: s - 330, go: () => { hives(n); if (G.sector > 4) lancers(1); } }); return LAY.trail(s, { n: 6, rocks: 1 }); },
  boss(s) { G.bossDue = true; cues.push({ s: s - 240, go: harvester }); return 60; },
  pods(s, { has }) { cues.push({ s: s - 330, go: () => { pods(has); if (!hint.pods && hint.seen < 9) { hint.pods = 1; hint(1.4, 'Shoot supply pods open for upgrades'); } } }); return 60; },
  drop(s, { kind }) { const [x, y] = path(s + 20); drops.push({ s: s + 20, x, y, z: -400, kind: suit(kind), t: 0 }); return 50; }
};
const drop = kind => ['drop', { kind }], pod = (...has) => ['pods', { has }];
const SCRIPTS = [
  [['trail', { n: 5, easy: 1 }], drop('guns'), ['field', { len: 200, gap: 14, big: 0 }], ['trail', { n: 5 }], ['darts'], ['field', { len: 240 }], pod('missiles'), ['stingers', { n: 2 }], ['trail', { n: 4 }], drop('iron'), ['wall'], ['darts', { n: 8 }], drop('wing'), ['layer'], ['guns', { n: 2 }], pod('guns'), drop('shield'), ['trail', { n: 5, rocks: 1 }]],
  [['trail', { n: 5, rocks: 1 }], ['guns', { n: 3 }], ['lancers', { n: 1 }], ['wall'], ['darts', { n: 9 }], drop('guns'), ['bastion'], drop('iron'), drop('shield'), ['stingers', { n: 3 }], ['mines', { len: 200 }], drop('missiles'), ['lancers', { n: 2 }], ['guns', { n: 2 }], pod('cell', 'wing'), ['field', { len: 260, gap: 7 }], ['trail', { n: 4 }], drop('shield'), ['boss']],
  [['trail', { n: 5, rocks: 1 }], ['hive'], drop('ward'), ['darts', { n: 10 }], ['tunnel', { len: 340 }], drop('guns'), ['guns', { n: 3 }], ['layer', { n: 2 }], drop('shield'), ['lancers', { n: 2 }], ['wall'], pod('missiles', 'arc'), drop('iron'), ['stingers', { n: 4 }], ['bastion'], drop('over'), ['darts', { n: 12 }], ['tunnel', { len: 280 }], ['guns', { n: 4 }], ['trail', { n: 5 }]]
];
function script(n) {
  if (SCRIPTS[n - 1]) return SCRIPTS[n - 1].slice();
  const hard = Math.min(n - 3, 6), pool = [['tunnel', { len: 320 }], ['mines', { len: 240 }], ['guns', { n: 3 + (hard >> 1) }], ['lancers', { n: 2 + (hard > 1) }], ['darts', { n: 9 + Math.min(4, hard) }], ['wall'], ['bastion', { n: 1 + (hard > 2) }], ['field', { len: 300, gap: 7, big: .16 }], ['stingers', { n: 3 + (hard >> 1) }], ['hive', { n: 1 + (hard > 3) }], ['layer', { n: 1 + (hard > 0) }], ['guns', { n: 4 }], ['darts', { n: 11 }], ['wall'], ['lancers', { n: 2 }]];
  for (let i = pool.length - 1; i > 0; i--) { const j = rand(i + 1) | 0; [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const out = [['trail', { n: 5, rocks: 1 }]], tech = n === 5 || n === 7, extra = { ...(tech && { 1: drop('ward') }), 2: drop('guns'), 4: drop('shield'), 5: drop('iron'), 6: pod('missiles', ...(tech ? ['arc'] : [])), 8: pod(n % 2 ? 'wing' : 'cell'), 10: drop('shield') };
  pool.slice(0, 12).forEach((p, i) => { out.push(p); if (i % 4 === 2) out.push(['trail', { n: 5, rocks: 2 }]); if (extra[i]) out.push(extra[i]); });
  if (n % 2 === 0) out.push(drop('shield'), ['boss']); return out;
}
/* keep about 430 units of course ahead of the ship, plus loose ice and wreckage off to the sides */
function layCourse() {
  while (G.laid < G.travel + 430 && !G.jumpAt) {
    const part = G.script.shift();
    if (part) G.laid += LAY[part[0]](G.laid, part[1] || {});
    else if (G.mode === 'title') G.script.push(['trail', { n: 6 }], ['field', { len: 160, gap: 13 }]);
    else if (G.bossDue) { G.laid += LAY.trail(G.laid, { n: 2, easy: 1, gap: 90 }); if (++G.fill % 5 === 0) LAY.drop(G.laid, { kind: 'shield' }); if (G.fill === 2) LAY.drop(G.laid, { kind: 'iron' }); } // a few gates to fly through until it's beaten
    else { G.jumpAt = G.laid + 60; const next = MOODS[G.sector % MOODS.length]; jump.film.uniforms.uA.value.set(next.haze); jump.film.uniforms.uB.value.set(next.mid); }
  }
  while (G.decor < G.travel + 430) {
    G.decor += rand(5, 13); const side = rand() < .5 ? -1 : 1, r = rand(1, 5.5) ** 1.02;
    rockAt(G.decor, side * (view.w + r + rand(7, 60)), rand(FLOOR - .5, FLOOR + rand(4, 24)), r, r > 3 ? 2 : 1, { decor: 1 });
  }
}
function openSector(n, clear) {
  Object.assign(G, { aid: 16, sector: n, script: script(n), laid: G.travel + (clear ? 190 : 150), decor: G.travel + 60, from: G.travel, jumpAt: 0, easy: 0, boss: null, bossDue: false, fill: 0, path: [rand(TAU), rand(TAU), rand(TAU), rand(TAU)] });
  const run = k => k * (40 + n * 1.5) + 24, long = { trail: o => run(o.n || 7), field: o => (o.len || 240) + 20, wall: () => 80, tunnel: o => (o.len || 360) + 40, mines: o => (o.len || 200) + 30, darts: () => 110, guns: () => 250, stingers: () => 210, lancers: () => 240, layer: () => run(5), bastion: () => run(6), hive: () => run(6), drop: () => 50, pods: () => 60, boss: () => 60 };
  G.length = G.script.reduce((sum, [k, o = {}]) => sum + long[k](o), 210);
  if (clear || !U.uRing.value) newRings(); // unseen: behind the flash of the jump
  if (n === 1 || !clear) G.path = [0, 0, 0, 0].map(() => rand(-.4, .4));
  if (G.mode !== 'title') sceneryAt = { s: G.travel + rand(500, 900), kind: n % 2 ? 'hulk' : 'moon', side: rand() < .5 ? -1 : 1 };
}

