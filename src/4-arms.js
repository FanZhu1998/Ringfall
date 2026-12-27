/* ==========================================================================
   WEAPONS
   Guns climb six levels and missiles five. Each level changes how much is
   fired, how hard it hits, how it looks and sounds, and what is bolted to the
   ship. After that every further one still counts: it adds power and speed on
   top, up to nine times, so the ship can keep pace with the far sectors.
   Upgrades last until the run ends.
   ========================================================================== */
const nearOf = z => clamp(1 + z / 230, .16, 1);   // for sound: 1 beside you, fading towards 0 far ahead
const aboard = (x, y) => { const a = P.roll + P.spin, c = Math.cos(a), s = Math.sin(a); return [P.x + (x * c - y * s) * .94, P.y + (x * s + y * c) * .94]; }; // a spot on the ship, in the world
function trail(life, width, grow, alpha, hot, cool) { const o = { pts: [], on: true, life, width, grow, alpha, hot, cool, gap: 0 }; smoke.push(o); return o; }
function puffAt(o, x, y, z, dt) { if ((o.gap -= dt) > 0 && o.pts.length) { const p = o.pts[0]; p[0] = x; p[1] = y; p[2] = z; return; } o.gap = .02; o.pts.unshift([x, y, z, 0]); if (o.pts.length > 26) o.pts.pop(); }
function stepSmoke(dt, world) { for (const o of smoke) { for (const p of o.pts) { p[2] += world * dt; p[3] += dt; } while (o.pts.length && (o.pts[o.pts.length - 1][3] > o.life || o.pts[o.pts.length - 1][2] > 14)) o.pts.pop(); if (!o.on && !o.pts.length) o.dead = 1; } }

/* ----- guns ----- */
const MUZZLES = [[1.12, -.22, -2.05], [-1.12, -.22, -2.05], [0, -.39, -3.3], [1.94, -.26, -1.2], [-1.94, -.26, -1.2]]; // right, left, chin, outer right, outer left
const BOLTS = [{ c: RGB.coral, fat: .17, len: .016 }, { c: RGB.gold, fat: .25, len: .02 }, { c: RGB.plasma, fat: .31, len: .024, glow: 1.7 }, { c: RGB.mint, fat: .12, len: .012 }];
/* rest: seconds between volleys. Each bolt in a volley: [muzzle, angle outwards, damage, look]. pierce: how many kills one bolt can pass through */
const GUNNERY = [null,
  { name: 'Twin guns', rest: .115, turns: true, volley: [[0, 0, 1, 0], [1, 0, 1, 0]] },
  { name: 'Linked guns', rest: .145, volley: [[0, 0, 1.2, 0], [1, 0, 1.2, 0]] },
  { name: 'Tri-shot', rest: .145, volley: [[0, .012, 1.2, 0], [1, -.012, 1.2, 0], [2, 0, 2, 1]] },
  { name: 'Plasma bolts', rest: .155, pierce: 2, plasma: true, volley: [[0, 0, 2.6, 2], [1, 0, 2.6, 2], [2, 0, 2, 1]] },
  { name: 'Plasma storm', rest: .155, pierce: 2, plasma: true, volley: [[0, 0, 2.6, 2], [1, 0, 2.6, 2], [2, 0, 2, 1], [3, .055, 2.2, 2], [4, -.055, 2.2, 2]] },
  { name: 'Twin lances', rest: .05, lance: 1.6, beams: 2 }
];
const TOP = { guns: 6, racks: 5 }, MORE = 9, past = k => Math.max(0, P[k] - TOP[k]), gain = i => 1 + .15 * Math.min(3, i) + .08 * Math.max(0, i - 3); // how many upgrades you hold beyond the top level, and what they do for the guns: the first three count most
for (let i = 1; i <= MORE; i++) GUNNERY.push({ name: `Lances +${i}`, rest: .05, lance: 1.6 * gain(i), beams: 2 + Math.min(3, i) }); // lance: damage each tick, for the pair. A third, fourth and fifth beam join in
const might = () => gain(past('guns')); // what gun upgrades past the top add to everything else that shoots
function findLock() {
  let best = null, score = 1e9;
  const look = (o, pull, far, wide = 0) => { if (o.dead || o.sealed || o.z > -7 || o.z < far) return; const off = Math.max(0, Math.hypot(o.x - P.x, o.y - P.y) - o.r); if (off > 1.2 + wide - o.z * .02) return; const v = off * 3 - o.z * .12 - pull; if (v < score) { score = v; best = o; } };
  for (const f of foes) { const k = KIN[f.type]; look(f, f.wall ? 2 : k.pull ?? 15, -170, k.heavy ? 4 : 0); }
  for (const r of rocks) if (!r.decor) look(r, r.kind * 2, -120);
  return best;
}
function fire() {
  const g = GUNNERY[P.guns], t = G.lock, V = 250; P.cool = g.rest * (P.over > 0 ? .6 : 1); P.gun = -P.gun; if (g.lance) { P.burn = .22; return; } G.stats.shots++;
  let ax = P.x, ay = P.y, az = -90;
  if (t) { const time = -t.z / V; az = t.z; ax = t.x + (t.vx || 0) * time; ay = t.y + (t.vy || 0) * time; }
  g.volley.forEach(([m, out, dmg, look], i) => {
    if (g.turns && i !== (P.gun > 0 ? 0 : 1)) return; const [mx, my, mz] = MUZZLES[m], [gx, gy] = aboard(mx, my), d = -az + mz, wide = out * d; if (m < 2) P.kick[m] = 1;
    shots.push({ x: gx, y: gy, z: mz, vx: (ax + wide - gx) / d * V, vy: (ay - gy) / d * V, vz: -V, t: 0, dmg, look, pierce: g.pierce || 0 });
    light(gx, gy, mz - .3, look > 1 ? 1.5 : 1, BOLTS[look].c, .06, 0, 0); if (m < 3) light(gx, gy, mz - .3, look > 1 ? 2.4 : 1.7, RGB.cream, .05, 2, 0);
  });
  g.plasma ? S.plasma(P.gun, P.guns) : S.laser(g.turns ? P.gun : P.gun * .3, P.guns);
}
function stepShots(dt) {
  for (const b of shots) {
    const z0 = b.z; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.t += dt; if (b.z < -190) { b.dead = 1; continue; }
    const hit = (o, r) => o.z < z0 + r && o.z > b.z - r && (o.x - b.x) ** 2 + (o.y - b.y) ** 2 < r * r;
    let got = null; const c = BOLTS[b.look].c, n = b.look > 1 ? 6 : 4;
    for (const f of foes) if (!f.dead && hit(f, f.r + .35 + (b.look === 2 ? .2 : 0))) { got = f; break; }
    if (got) { spray(b.x, b.y, got.z + got.r, b.look ? c : RGB.gold, n); if (got.hp > b.dmg) S.chip(sideOf(got.x), nearOf(got.z)); const fell = hitFoe(got, b.dmg, 'bolt', b); chain(got); if (fell && b.pierce-- > 0) continue; b.dead = 1; continue; }
    for (const o of rocks) if (!o.dead && !o.decor && hit(o, o.r + .25)) { got = o; break; }
    if (got) { spray(b.x, b.y, got.z + got.r, b.look > 1 ? c : rockTone(got), n); if (!hitRock(got, b.dmg)) S.chip(sideOf(got.x), nearOf(got.z)); else if (b.pierce-- > 0) continue; b.dead = 1; }
  }
}
function hitRock(o, n) { o.flash = .8; if ((o.hp -= n) > 0) return false; breakRock(o, true); return true; }
const spray = (x, y, z, c, n) => { for (let i = 0; i < n && sparks.length < 330; i++) sparks.push({ x, y, z, vx: rand(-9, 9), vy: rand(-9, 9), vz: rand(4, 22), life: rand(.12, .3), max: .3, c, fat: .06 }); };
/* the last gun upgrade is two beams that burn through everything on their line, and up to three more from the other barrels. They swing onto a target instead of jumping to it */
const EYES = [[.88, .8, -2.3], [-.88, .8, -2.3], [0, -.39, -3.4], [1.94, -.26, -1.35], [-1.94, -.26, -1.35]], lances = EYES.map(() => ({ x: 0, y: 0, z: 0, ex: 0, ey: 0, ez: -190 }));
const burning = () => { const n = GUNNERY[P.guns].beams || 2; return n === 4 ? lances.filter((l, i) => i !== 2) : lances.slice(0, n); }; // four beams leave out the middle one
function stepLances(dt, flying) {
  P.burn = Math.max(0, P.burn - dt); const on = P.burn > 0 && flying && !G.warp; P.beam += ((on ? 1 : 0) - P.beam) * Math.min(1, dt * (on ? 22 : 9)); if (P.beam < .02) { P.beam = 0; P.swing = null; return; }
  const t = G.lock && G.lock.z < -8 ? G.lock : null, d = t ? -t.z : 110, w = P.swing || (P.swing = { x: 0, y: 0 }), k = Math.min(1, dt * 15); w.x += ((t ? (t.x - P.x) / d : 0) - w.x) * k; w.y += ((t ? (t.y - P.y) / d : 0) - w.y) * k;
  lances.forEach((l, i) => { const [gx, gy] = aboard(EYES[i][0], EYES[i][1]); l.x = gx; l.y = gy; l.z = EYES[i][2]; const ax = P.x + w.x * d, ay = P.y + w.y * d, q = (190 + l.z) / Math.max(4, d + l.z); l.ex = gx + (ax - gx) * q; l.ey = gy + (ay - gy) * q; l.ez = -190; });
  if (!on || (P.tick = (P.tick || 0) - dt) > 0) return; P.tick = .05; const lit5 = burning(), dmg = GUNNERY[P.guns].lance * 2 / lit5.length * (P.over > 0 ? 1.7 : 1); P.kick[0] = P.kick[1] = .35; if (t && !t.dead && t.type) chain(t);
  for (const l of lit5) {
    const over = (o, r) => { const q = (l.z - o.z) / (l.z - l.ez); return o.z < -3 && q < 1 && Math.hypot(lerp(l.x, l.ex, q) - o.x, lerp(l.y, l.ey, q) - o.y) < r; }, lit = o => { const q = (l.z - o.z) / (l.z - l.ez), x = lerp(l.x, l.ex, q), y = lerp(l.y, l.ey, q); light(x, y, o.z + o.r * .8, (1.6 + rand(1.2)) * (lit5.length > 2 ? .8 : 1), RGB.plasma, .09, 0); if (rand() < 1 / lit5.length) spray(x, y, o.z + o.r, RGB.plasma, 2); };
    let wall = null; for (const f of foes) if (!f.dead && f.wall && over(f, f.r + .5) && (!wall || f.z > wall.z)) wall = f; // armour stops a beam
    const past = o => wall && o !== wall && o.z < wall.z; if (wall) { const q = (l.z - wall.z - wall.r) / (l.z - l.ez); l.ex = lerp(l.x, l.ex, q); l.ey = lerp(l.y, l.ey, q); l.ez = wall.z + wall.r; }
    for (const f of foes) if (!f.dead && !past(f) && (f === wall || over(f, f.r + .5))) { lit(f); hitFoe(f, dmg, 'beam', l); }
    for (const o of rocks) if (!o.dead && !o.decor && !past(o) && over(o, o.r + .4)) { lit(o); hitRock(o, dmg); }
  }
}

/* ----- homing missiles ----- */
/* n: how many you carry. hit: damage. blast: how far the bang reaches. split: how many small ones each hit throws out */
const RACKS = [null,
  { name: 'Six missiles', n: 6, hit: 5, blast: 3.2, look: 0 }, { name: 'Eight missiles', n: 8, hit: 5, blast: 3.2, look: 0 }, { name: 'Hunter missiles', n: 8, hit: 9, blast: 5.5, look: 1 },
  { name: 'Cluster missiles', n: 10, hit: 9, blast: 5.5, look: 1, split: 2 }, { name: 'Missile storm', n: 12, hit: 12, blast: 7, look: 2, split: 3 }
];
for (let i = 1; i <= MORE; i++) RACKS.push({ name: `Missile storm +${i}`, n: 12 + Math.min(6, i), hit: 12 * (1 + .08 * i), blast: 7 + .2 * i, look: 2, split: 3, haste: 1 + .05 * i }); // haste: how much faster they reload
const FUMES = [RGB.gold, RGB.plasma, RGB.gold], rack = () => RACKS[P.racks];
function salvo() {
  if (G.mode !== 'fly' || G.warp) return; const n = Math.floor(P.ammo); if (!n || P.pending) return S.sputter();
  P.ammo -= n; P.pending = n; for (let i = 0; i < n; i++) later.push({ t: .02 + i * Math.min(.08, .6 / n), go: loose });
}
function loose() {
  P.pending--; if (G.mode !== 'fly' || G.warp) return;
  const r = rack(), s = P.pending % 2 ? -1 : 1, [x, y] = aboard((1.45 + (P.pending >> 1) % 3 * .3) * s, .15);
  missiles.push({ x, y, z: .4, vx: P.vx * .3 + s * rand(9, 17), vy: P.vy * .3 + rand(4, 14), vz: -10, t: 0, spin: rand(TAU), swirl: rand(TAU), target: null, hit: r.hit, blast: r.blast, look: r.look, size: 2.3 + r.look * .35, split: r.split || 0, smoke: trail(.95, .05 + r.look * .02, .5 + r.look * .12, .85, FUMES[r.look], RGB.smoke) });
  light(x, y, .6, 1.8, FUMES[r.look], .14); jolt(.1); S.missile(s * .55);
}
/* the most dangerous thing ahead that hasn't already got enough missiles on it */
function pick(hit) {
  let best = null, cost = 1e9;
  const weigh = (o, base, far) => { if (o.dead || o.sealed || o.z > -14 || o.z < far) return; let on = 0; for (const m of missiles) if (m.target === o && !m.dead) on += m.hit; if (on >= o.hp) return; const c = base - o.z * .02 + Math.hypot(o.x - P.x, o.y - P.y) * .12; if (c < cost) { cost = c; best = o; } };
  for (const f of foes) weigh(f, KIN[f.type].care ?? 1, -300);
  for (const r of rocks) if (!r.decor) weigh(r, 10 - r.kind * 2, -220);
  return best;
}
function stepMissiles(dt, world) {
  for (const m of missiles) {
    if (m.dead) continue; m.t += dt; m.spin += dt * 7;
    if (!m.target || m.target.dead || m.target.z > -4) { m.target = m.t > .14 ? pick(m.hit) : null; if (m.target && !m.small) S.lockOn(missiles.indexOf(m) % 3); }
    const T = m.target, V = 24 + 185 * smooth(0, .95, m.t);
    if (T) { // steer at where it's going to be, gently at first so they fan out, then hard
      const dx = T.x - m.x, dy = T.y - m.y, dz = T.z - m.z, d = Math.hypot(dx, dy, dz), time = d / V, tx = dx + (T.vx || 0) * time, ty = dy + (T.vy || 0) * time, tz = dz + (T.type ? KIN[T.type].drift?.(world, T) ?? 0 : world) * time, l = Math.hypot(tx, ty, tz) || 1, grip = Math.min(1, dt * (.8 + 13 * smooth(.16, 1, m.t)));
      m.vx += (tx / l * V - m.vx) * grip; m.vy += (ty / l * V - m.vy) * grip; m.vz += (tz / l * V - m.vz) * grip;
      const curl = 95 * dt * (1 - smooth(.35, 1.2, m.t)); m.vx += Math.cos(m.swirl + m.t * 11) * curl; m.vy += Math.sin(m.swirl + m.t * 11) * curl;
      if (d < T.r + 1.3 + V * dt * .6) { strike(m, T); continue; }
    } else { m.vz += (-V - m.vz) * Math.min(1, dt * 3); m.vx *= 1 - dt * 1.4; m.vy *= 1 - dt * 1.4; }
    m.x += m.vx * dt; m.y = Math.max(FLOOR + .6, m.y + m.vy * dt); m.z += m.vz * dt; puffAt(m.smoke, m.x, m.y, m.z + .8, dt);
    if (m.t > (m.small ? 2 : 3.4) || m.z < -330) { m.dead = 1; m.smoke.on = false; burst(m.x, m.y, m.z, .5, RGB.coral, true); }
  }
}
function strike(m, T) {
  m.dead = 1; m.smoke.on = false; const near = nearOf(m.z), pan = sideOf(m.x), big = m.small ? .7 : 1.25 + m.look * .45; burst(m.x, m.y, m.z, big, m.look === 1 ? RGB.plasma : RGB.coral, true); light(m.x, m.y, m.z, 4 * big, FUMES[m.look], .16, 2); jolt(.13 * big * near); S.boom(m.small ? .3 : .45 + m.look * .3, pan, near);
  if (m.look && !m.small) light(m.x, m.y, m.z, m.blast * (m.z > -50 ? .7 : 1.3), FUMES[m.look], .3, 1);
  if (T.type) hitFoe(T, m.hit, 'missile', m); else hitRock(T, m.hit);
  for (const o of rocks) if (o !== T && !o.dead && !o.decor && Math.hypot(o.x - m.x, o.y - m.y, o.z - m.z) < m.blast + o.r) hitRock(o, m.hit * .4);
  if (m.look) for (const f of foes) if (f !== T && !f.dead && Math.hypot(f.x - m.x, f.y - m.y, f.z - m.z) < m.blast + f.r) hitFoe(f, m.hit * .4, 'missile', m);
  for (let i = 0; i < m.split && missiles.length < 56; i++) { const a = m.swirl + i / m.split * TAU, v = 42; missiles.push({ x: m.x, y: m.y, z: m.z + 1.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 6, vz: 8, t: .24, spin: a, swirl: a, target: null, hit: 4 * Math.max(1, m.hit / 12), blast: 2.6, look: m.look, size: 1.3, split: 0, small: 1, smoke: trail(.5, .03, .3, .8, FUMES[m.look], RGB.smoke) }); }
}

/* ----- the nuke ----- */
const NUKED = [hex('#bfe4ff'), hex('#7fb8ff'), hex('#a873ff'), hex('#ff8a4a')]; // its colours, from the hottest to the coolest
function dropNuke() {
  if (G.mode !== 'fly' || G.warp) return; if (P.nuke < 1 || blast) return S.sputter();
  P.nuke = 0; const [x, y] = aboard(0, .67); blast = { t: -.5, x0: x, y0: y, x, y, z: 0, R: 0, count: 0, tally: 0, seed: rand(), smoke: trail(1.1, .12, 1.1, .95, RGB.gold, RGB.smoke) }; S.nukeArm(); jolt(.2);
  buzz(30, 90, 12, 60, 12, 45, 14, 32, 16, 22, 18, 14, 24, 8, 40); // a tick as it leaves, then faster and faster
}
/* half a second out, then a wave that takes everything ahead of you with it. Gates and pickups survive */
function stepNuke(dt, world) {
  const b = blast; if (!b) return; const was = b.t; b.t += dt;
  if (b.t < 0) {
    const k = Math.min(1, 1 + (b.t + .1) / .4); b.x = lerp(b.x0, P.x * .45, k); b.y = lerp(b.y0, FLOOR + 9, k) + Math.sin(k * Math.PI) * 5; b.z = -178 * k * k; puffAt(b.smoke, b.x, b.y, b.z + .6, dt);
    if (b.t > -.3) for (let i = 0; i < 3 && sparks.length < 330; i++) { const a = rand(TAU), u = Math.acos(rand(-1, 1)), r = rand(30, 75), x = Math.cos(a) * Math.sin(u) * r, y = Math.sin(a) * Math.sin(u) * r, z = Math.cos(u) * r, v = -1.15 / Math.max(.06, -b.t); sparks.push({ x: b.x + x, y: b.y + y, z: b.z + z, vx: x * v, vy: y * v, vz: z * v - world * .9, life: -b.t * .8, max: .2, c: i ? RGB.gold : RGB.cream, fat: rand(.12, .26) }); } // everything loose is dragged in
    return;
  }
  if (was < 0) {
    b.smoke.on = false; b.y = FLOOR + 9; G.slow = .14; flash('cream', .75, 190); jolt(1.1); S.nuke(); buzz(420, 24, 110, 26, 80, 30, 60, 36, 44);
    for (let i = 0; i < 150; i++) { const a = rand(TAU), u = Math.acos(rand(-1, 1)), v = rand(45, 95) * (i % 5 ? 1 : 2.1); sparks.push({ x: b.x, y: b.y, z: b.z, vx: Math.cos(a) * Math.sin(u) * v, vy: Math.cos(u) * v, vz: Math.sin(a) * Math.sin(u) * v, life: rand(.7, 2.2), max: 2.2, c: NUKED[i % 4], fat: rand(.14, .42), hot: i % 4 > 1 }); } // what's left of the warhead, flying off the same way in every direction
  }
  b.z = Math.min(-78, b.z + world * dt * .24); b.R = 10 + 380 * (1 - (1 - Math.min(1, b.t / 1.7)) ** 2.4); if (b.hit === undefined) jolt(.3 + .5 * Math.exp(-b.t * 6));
  const far = o => Math.hypot(o.x - b.x, o.y - b.y, o.z - b.z), m = chainMult(), show = o => o.z < 6 && rand() < (o.z > -150 ? .8 : .3), away = (o, d, v) => [(o.x - b.x) / d * v, (o.y - b.y) / d * v, (o.z - b.z) / d * v];
  if (b.hit === undefined && b.R > Math.hypot(P.x - b.x, P.y - b.y, b.z)) { // the front reaches the ship
    b.hit = b.t; jolt(1.1); shieldUp(0, .7); S.nukeWave(); buzz(240, 24, 130, 34, 90, 44, 70, 60, 46, 80, 30, 110, 18); if (!calm) $('hud').animate([[0, 0, 0], [9, -7, .9], [-8, 6, -.8], [6, 4, .5], [-4, -3, -.3], [2, 1, .1], [0, 0, 0]].map(([x, y, r]) => ({ transform: `translate(${x}px,${y}px) rotate(${r}deg)` })), { duration: 620 });
    for (let i = 0; i < 70 && sparks.length < 420; i++) { const a = rand(TAU), r = rand(2, 16); sparks.push({ x: P.x + Math.cos(a) * r, y: Math.max(FLOOR, P.y + Math.sin(a) * r), z: rand(-70, -8), vx: Math.cos(a) * 12, vy: Math.sin(a) * 9, vz: rand(90, 190), life: rand(.3, .8), max: .8, c: NUKED[i % 3], fat: rand(.05, .16) }); }
  }
  if (b.t < 1.7) {
    P.safe = Math.max(P.safe, .1);
    for (const o of rocks) if (!o.dead) { const d = far(o); if (d - o.r > b.R + 16) continue; o.flash = 1; if (d - o.r > b.R) continue; // white hot, then gone
      o.dead = 1; if (show(o)) burst(o.x, o.y, o.z, Math.min(2.2, o.r), rand() < .5 ? RGB.plasma : RGB.volt, true, away(o, d, 42)); S.shatter(o.kind + 1, sideOf(o.x), nearOf(o.z)); if (!o.decor) { b.count++; b.tally += [25, 60, 200][o.kind] * m; } }
    for (const f of foes) if (!f.dead) { const d = far(f); if (d - f.r > b.R) continue; if (KIN[f.type].boss) { if (f.struck !== b) { f.struck = b; hitFoe(f, 80 + 40 * G.sector, 'nuke'); } continue; } f.dead = 1; burst(f.x, f.y, f.z, 2, RGB.coral, true, away(f, d, 38)); S.foeDown(sideOf(f.x), nearOf(f.z)); b.count++; b.tally += KIN[f.type].points * m; if (f.flight) f.flight.left--; spill(f); }
    for (const q of bolts) if (far(q) < b.R) q.dead = 1;
  } else if (!b.told) { b.told = true; G.score += b.tally; G.stats.kills += b.count; if (b.count) say(`${b.count} destroyed`, `+${b.tally.toLocaleString()}`, 1900); }
  // embers drift outwards for a while. Nothing falls: there's no down here
  if (b.t > .5 && b.t < 3.8) for (b.ash = (b.ash || 0) + dt * 60; b.ash > 1; b.ash--) if (sparks.length < 330) { const x = rand(-1, 1) * view.w * 2, y = rand(FLOOR, view.top + 8), z = rand(-140, -30), d = Math.hypot(x - b.x, y - b.y, z - b.z) || 1, v = rand(5, 16); sparks.push({ x, y, z, vx: (x - b.x) / d * v, vy: (y - b.y) / d * v, vz: (z - b.z) / d * v, life: rand(.8, 1.9), max: 1.9, c: NUKED[Math.random() * 4 | 0], fat: rand(.04, .1) }); }
  if (b.t > 4.6) { blast = null; nova.rest(); }
}
const blasting = () => blast && blast.t < 1.7; // while the wave is still doing damage
/* the two skills refill on their own; hits and gates hurry the nuke along */
function recharge(dt) {
  const a = P.ammo, n = P.nuke, full = rack().n; if (!P.pending) P.ammo = Math.min(full, P.ammo + dt * full / (P.over > 0 ? 3 : 11) * (rack().haste || 1)); if (!blasting()) P.nuke = Math.min(1, P.nuke + dt / 46);
  if (P.spare && P.nuke < 1 && !blast) { P.spare--; P.nuke = 1; showArms(); } // the next one drops into place
  if (a < full && P.ammo === full) S.ready(false); if (n < 1 && P.nuke === 1) { S.ready(true); $('nukePad').animate?.([{ transform: 'scale(1.18)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' }); }
}
const hurry = v => { if (P.nuke < 1 && !blasting()) P.nuke = Math.min(.999, P.nuke + v); };

/* ----- wingmen: they hold a place off your wings, pick their own targets, and one of them takes the next hit for you ----- */
function addWing() { const side = wings.some(w => w.side > 0) ? -1 : 1; wings.push({ side, x: P.x + side * 13, y: P.y + 5, z: 17, vx: 0, vy: 0, vz: 0, roll: 0, cool: .6, t: rand(9) }); }
function stepWings(dt, flying) {
  for (const w of wings) {
    w.t += dt; const a = P.spinT > 0 ? P.spin : 0, ox = w.side * 3.55, oy = .7 + Math.sin(w.t * 1.7) * .2, tx = clamp(P.x + ox * Math.cos(a) - oy * Math.sin(a) - P.vx * .03, -view.w - 2.2, view.w + 2.2), ty = P.y + ox * Math.sin(a) + oy * Math.cos(a), f = P.spinT > 0 ? 14 : 6.5;
    w.vx += (f * f * (tx - w.x) - 1.7 * f * w.vx) * dt; w.vy += (f * f * (ty - w.y) - 1.7 * f * w.vy) * dt; w.vz += (9 * (1.3 - P.boost * .6 - w.z) - 5 * w.vz) * dt; w.x += w.vx * dt; w.y += w.vy * dt; w.z += w.vz * dt; w.roll += (clamp(-w.vx * .06, -1.1, 1.1) + a - w.roll) * Math.min(1, dt * 10);
    if (!flying || G.warp || (w.cool -= dt) > 0 || w.z > 5) continue;
    let T = null, cost = 1e9; const look = (o, base, far) => { if (o.dead || o.sealed || o.z > -10 || o.z < far) return; const c = base - o.z * .1 + Math.hypot(o.x - w.x, o.y - w.y) * 1.2 + (o === G.lock ? 6 : 0); if (c < cost && Math.hypot(o.x - w.x, o.y - w.y) < 3 - o.z * .14) { cost = c; T = o; } }; for (const q of foes) look(q, q.wall ? 18 : 0, -150); for (const r of rocks) if (!r.decor) look(r, 14, -80); if (!T) { w.cool = .12; continue; }
    w.cool = (P.over > 0 ? .17 : .29) * rand(.9, 1.1) / (1 + .08 * past('guns')); const d = -T.z - 1, V = 230, time = d / V, look3 = P.guns > 3 ? 2 : 3; shots.push({ x: w.x, y: w.y, z: w.z - 1.2, vx: (T.x + (T.vx || 0) * time - w.x) / d * V, vy: (T.y + (T.vy || 0) * time - w.y) / d * V, vz: -V, t: 0, dmg: (P.guns > 3 ? 1.8 : 1) * might(), look: look3, pierce: 0, thin: 1 }); light(w.x, w.y, w.z - 1.4, .8, RGB.mint, .05, 0, 0); S.wingShot(sideOf(w.x));
  }
}
function loseWing(x) { // the one nearest the hit
  wings.sort((a, b) => Math.abs(b.x - x) - Math.abs(a.x - x)); const w = wings.pop(); burst(w.x, w.y, w.z - 1, 1.5, RGB.coral, true); S.foeDown(sideOf(w.x)); jolt(.6); buzz(50); P.safe = 1.3; shieldUp(x - P.x, .5); pop('Wingman took the hit', P.x, P.y + 2.4, -2);
}

/* ----- chain lightning -----
   Whatever your guns are hitting, it jumps on from there, always to the nearest enemy it hasn't touched yet, and armour doesn't stop it.
   With nobody else around it crackles over the one hull instead. It hits as hard as your guns have been upgraded to. */
const ARC = [null, { links: 1, hit: 4, rest: .55, reach: 19 }, { links: 2, hit: 5, rest: .46, reach: 23 }, { links: 3, hit: 6, rest: .41, reach: 27 }];
const wired = f => !f.dead && !f.sealed && f.dying === undefined && f.type !== 'pod' && f.z < -3 && f.z > -200;
function chain(T) {
  if (!P.arc || P.spark > 0 || !wired(T) && !T.dead) return; const a = ARC[P.arc], hit = [T]; P.spark = a.rest * (P.over > 0 ? .6 : 1); P.coil = 1;
  for (let from = T; hit.length <= a.links;) {
    let next = null, near = a.reach; for (const f of foes) { if (!wired(f) || hit.includes(f)) continue; const d = Math.hypot(f.x - from.x, f.y - from.y, (f.z - from.z) * .6) - f.r; if (d < near) { near = d; next = f; } }
    if (!next) break; zaps.push({ a: from, b: next, t: 0, max: .22, seed: rand(99) }); hit.push(next); from = next;
  }
  if (hit.length === 1) for (let i = 0; i < 2; i++) { const u = rand(TAU), v = u + rand(1.6, 3.6), r = T.r * 1.25; zaps.push({ a: T, b: T, off: [Math.cos(u) * r, Math.sin(u) * r, Math.cos(v) * r, Math.sin(v) * r], t: 0, max: .2, seed: rand(99) }); }
  S.arc(sideOf(T.x), nearOf(T.z)); const n = a.hit * might();
  for (const f of hit) { light(f.x, f.y, f.z + f.r, f.r * 1.7, RGB.volt, .15, 2); if (!f.dead) hitFoe(f, n, 'arc'); }
}

/* ----- defence turrets -----
   They shoot down what is about to hit you, soonest first, then drones and mines. Big shots take two hits. They can only do so much at
   once: a wall of fire gets holes in it, not a wall of your own. And with turrets on board, a roll lets go of a shockwave. */
const WARD = [null, { rest: 1.3, reach: 40, wave: 10, wait: 17 }, { rest: 1, reach: 45, wave: 12, wait: 15 }, { rest: .74, reach: 50, wave: 14, wait: 13 }];
const TURRETS = [[1.3, .2, -.2], [-1.3, .2, -.2], [1.22, 1.32, 1.4], [-1.22, 1.32, 1.4], [2.36, .03, .75], [-2.36, .03, .75]];
function stepWard(dt, flying) {
  P.guard -= dt; const w = WARD[P.ward]; if (!w || !flying || G.warp) return; if (P.pulse < 1) P.pulse = Math.min(1, P.pulse + dt / w.wait * (P.over > 0 ? 2 : 1)); if (P.guard > 0) return;
  let T = null, first = 1e9;
  for (const b of bolts) { if (b.dead || b.z > -3 || b.z < -w.reach) continue; const t = -b.z / b.vz, d = Math.hypot(b.x + b.vx * t - P.x, b.y + b.vy * t - P.y); if (d < 3.6 && t + d * .1 < first) { first = t + d * .1; T = b; } }
  if (!T) for (const f of foes) { if (f.dead || f.type !== 'mite' && f.type !== 'mine' || f.z > -4 || f.z < -w.reach * .8 || Math.hypot(f.x - P.x, f.y - P.y) > (f.type === 'mine' ? 4.5 : 12)) continue; if (-f.z < first) { first = -f.z; T = f; } }
  if (!T) { P.guard = .03; return; }
  P.guard = w.rest * (P.over > 0 ? .6 : 1); P.eye = ((P.eye || 0) + 1) % (P.ward * 2); zaps.push({ gun: P.eye, b: { x: T.x, y: T.y, z: T.z }, t: 0, max: .11 }); S.ward(sideOf(T.x), nearOf(T.z)); spray(T.x, T.y, T.z, RGB.ward, 3); light(T.x, T.y, T.z, 1.5, RGB.ward, .16, 2);
  if (T.type) hitFoe(T, 3, 'ward'); else if (T.look === 2 && !T.worn) { T.worn = 1; T.r *= .85; } else { T.dead = 1; light(T.x, T.y, T.z, 1.6, RGB.ward, .2, 1); }
}
/* the shockwave: everything they have fired that is anywhere near you is gone as the front reaches it. Light craft go with it */
function shock() {
  const w = WARD[P.ward]; if (!w || P.pulse < 1) return; P.pulse = 0; const R = w.wave, wait = d => Math.max(0, d / R * .26);
  for (const [z, k, t] of [[-1, 1, 0], [-9, .95, .05], [-20, .85, .11]]) later.push({ t, go: () => light(P.x, P.y, z, R * k, RGB.ward, .42, 1, 0) }); light(P.x, P.y, -1, R * .55, RGB.cream, .16); S.pulse(); buzz(26); jolt(.35); shieldUp(0, .35);
  for (const b of bolts) { const d = Math.hypot(b.x - P.x, b.y - P.y, b.z * .45); if (d < R && b.z < 8) later.push({ t: wait(d), go: () => { if (b.dead) return; b.dead = 1; light(b.x, b.y, b.z, 1.7, RGB.ward, .22, 2); spray(b.x, b.y, b.z, RGB.ward, 2); } }); }
  for (const f of foes) { if (f.dead || !['mite', 'dart', 'mine', 'stinger'].includes(f.type) || f.z > 6) continue; const d = Math.hypot(f.x - P.x, f.y - P.y, f.z * .45); if (d < R) later.push({ t: wait(d), go: () => f.dead || hitFoe(f, 14 * might(), 'ward') }); }
}

/* ----- upgrades ----- */
const NAMES = { guns: 'Guns', missiles: 'Missiles', shield: 'Shield', wing: 'Wingman', cell: 'Nuke cell', over: 'Overdrive', iron: 'Invincible', arc: 'Chain lightning', ward: 'Defense turrets' };
const useful = { guns: () => P.guns < TOP.guns + MORE, missiles: () => P.racks < TOP.racks + MORE, arc: () => P.arc < 3, ward: () => P.ward < 3, shield: () => P.shield < 4, wing: () => wings.length < 2, cell: () => P.spare < 2, over: () => true, iron: () => true };
/* swap a pickup you can't use for one you can: once guns and missiles are at the top, that means more power for whichever is behind */
const more = () => { const g = P.guns >= TOP.guns && useful.guns(), m = P.racks >= TOP.racks && useful.missiles(); return g && (!m || past('guns') <= past('racks')) ? 'guns' : m ? 'missiles' : 'over'; };
const suit = kind => useful[kind]() ? kind : kind === 'shield' && useful.cell() ? 'cell' : ['guns', 'missiles', 'arc', 'ward'].includes(kind) ? more() : 'over';
/* what a lucky drop should be: whatever you're shortest of. Early on, guns and missiles only if you've fallen behind; the late tech from sector 3 */
function luck() { const behind = v => v < Math.min(5, G.sector + 1) ? 3 : 0, tech = v => G.sector > 2 && v < 3 ? .35 : 0, odds = { shield: P.shield < 4 ? 1.5 : 0, guns: useful.guns() ? behind(P.guns) : 0, missiles: useful.missiles() ? behind(P.racks) : 0, arc: tech(P.arc), ward: tech(P.ward), wing: wings.length < 2 ? .8 : 0, cell: P.spare < 2 ? .7 : 0, over: 1.2, iron: .3 }; let r = rand(Object.values(odds).reduce((a, b) => a + b)); for (const k in odds) if ((r -= odds[k]) <= 0) return k; return 'over'; }
function collect(d) {
  const kind = suit(d.kind), c = pickups[d.kind].light; d.dead = 1; light(d.x, d.y, d.z, 3.6, c, .35, 1); light(P.x, P.y, 0, 4.4, c, .26, 0, 0); spray(d.x, d.y, d.z, c, 20); G.stats.found++; G.score += 200 * chainMult(); buzz(18, 30, 30);
  const early = G.sector === 1, tell = (...a) => early && say(...a), note = (...a) => early && pop(...a); // words only in sector 1: later on the sounds and the status panel say it without covering the view
  const big = (name, line) => { tell(name, line, 1500); S.rack(); S.upgrade(Math.min(8, kind === 'guns' ? P.guns : kind === 'missiles' ? P.racks : 2 + 2 * P[kind])); P.fit = 1; };
  if (kind === 'guns') { P.guns++; big(GUNNERY[P.guns].name, `Guns level ${P.guns}`); }
  else if (kind === 'missiles') { P.racks++; P.ammo = rack().n; big(rack().name, `Missiles level ${P.racks}`); }
  else if (kind === 'arc') { P.arc++; P.coil = 1; S.arc(0, 1); big('Chain lightning', 'Your hits jump to the next enemy'); }
  else if (kind === 'ward') { P.ward++; P.pulse = 1; big('Defense turrets', 'They shoot down incoming fire. Roll for a shockwave'); }
  else if (kind === 'shield') { P.shield = Math.min(4, P.shield + 1); showShield(); shieldUp(0, 1); S.shield(); note('Shield +1', d.x, d.y + 1.5, -3); }
  else if (kind === 'wing') { addWing(); S.power(); tell('Wingman', 'Shoots with you and takes one hit', 1700); }
  else if (kind === 'cell') { const ready = P.nuke >= 1; if (ready || blast) P.spare = Math.min(2, P.spare + 1); else P.nuke = 1; S.ready(true); S.rack(); note(ready ? 'Spare nuke' : 'Nuke ready', d.x, d.y + 1.5, -3); }
  else if (kind === 'iron') { P.iron = 8; P.fuel = 1; S.iron(); buzz(30, 40, 30, 40, 110); tell('Invincible', 'Nothing can hurt you. Boost to smash enemies', 2400); }
  else { P.over = 10; P.ammo = rack().n; S.power(); tell('Overdrive', 'Double fire and endless boost', 1500); }
  showArms();
}
