/* ----- light show ----- */
function light(x, y, z, size, c, life, kind = 0, drift = kind ? .5 : .8) { if (lights.length < 90) lights.push({ x, y, z, size, c, life, max: life, kind, drift }); }
const BURNS = new Map([[RGB.plasma, hex('#2fb4ff')], [RGB.mint, hex('#35d8c4')], [RGB.volt, hex('#8a6bff')], [RGB.ward, hex('#5fb4ff')]]); // everything else burns like fuel
function burst(x, y, z, size, c, fire, gust = STILL) { // gust: extra speed for everything thrown out, when it's a bigger blast that did it
  const burn = BURNS.get(c) || FUEL, far = z < -130, q = far ? .5 : 1, seed = Math.random() * 1024 | 0;
  if (fire && !blast && z > -90 && z < 8) { const n = U.uNova.value; if (size * .55 > n.w) { n.set(x, y, z, Math.min(1.2, size * .55)); U.uBlast.value.set(burn[0] ** 2, burn[1] ** 2 + .12, burn[2] ** 2 + .1); } }
  if (booms.length > 24) booms.shift(); booms.push({ x, y, z, vx: gust[0] * .6, vy: gust[1] * .6, vz: gust[2] * .6, t: 0, size, c, burn, fire, far, seed, ring: WHIRL[seed & 63], max: fire ? 1.35 + Math.min(size, 3.5) * .22 : 1.3 });
  if (fire) light(x, y, z, size * 2.6, burn, .26); // seen by the rocks around it, see `shine`
  for (let i = 0, n = (fire ? 13 : 7) * q + size * 5; i < n && sparks.length < 330; i++) { const a = rand(TAU), b = Math.acos(rand(-1, 1)), fast = i % 4 === 0, v = (fast ? rand(26, 52) : rand(7, 24)) * (.7 + size * .18); sparks.push({ x, y, z, vx: Math.cos(a) * Math.sin(b) * v + gust[0], vy: Math.sin(a) * Math.sin(b) * v + gust[1], vz: Math.cos(b) * v + gust[2], life: fast ? rand(.18, .42) : rand(.35, 1), max: fast ? .42 : 1, c: fire ? burn : c, fat: rand(.05, .13), hot: fire }); }
  if (fire) {
    for (let i = 0; i < (2 + size * 2.4) * q && shards.length < 140; i++) { const a = rand(TAU), v = rand(4, 15); shards.push({ x: x + Math.cos(a) * size * .4, y: y + Math.sin(a) * size * .4, z: z + rand(-1, 1) * size * .4, vx: Math.cos(a) * v + gust[0], vy: Math.sin(a) * v + gust[1], vz: rand(-9, 9) + gust[2], rx: rand(TAU), ry: rand(TAU), w: rand(3, 11), size: rand(.10, .28) * Math.min(1.5, .6 + size * .35), life: rand(.6, 1.5), max: 1.5, burn }); }
    if (size > 1.5 && !far) for (let i = 0; i < Math.min(4, size * 1.2); i++) { if (smoke.length > 40) break; const a = rand(TAU), v = rand(9, 20), o = trail(.75, .10 * Math.min(size, 2.4), .22, .75, burn, RGB.smoke); shards.push({ x, y, z, vx: Math.cos(a) * v + gust[0], vy: Math.sin(a) * v + gust[1], vz: rand(-12, 8) + gust[2], rx: rand(TAU), ry: rand(TAU), w: rand(4, 10), size: rand(.2, .34), life: rand(.7, 1.1), max: 1.1, burn, trail: o }); } // a few big pieces drag their fire behind them
  } else for (let i = 0; i < (4 + size * 4) * q && chunks.length < 120; i++) { const a = rand(TAU), v = rand(3, 13); chunks.push({ x: x + Math.cos(a) * size * .45, y: y + Math.sin(a) * size * .45, z: z + rand(-1, 1) * size * .45, vx: Math.cos(a) * v + gust[0], vy: Math.sin(a) * v + gust[1], vz: rand(-9, 9) + gust[2], rx: rand(TAU), ry: rand(TAU), w: rand(2, 8), size: rand(.10, .34) * Math.min(1.5, .55 + size * .4), life: rand(.7, 1.6), c, herd: Math.random() * 4 | 0 }); }
}
RGB.dark = hex('#33403f');
const STILL = [0, 0, 0];
const jolt = v => { G.shake = Math.min(1.1, Math.max(G.shake, v)) * (calm ? .25 : 1); };
const rockTint = o => tint.copy(M.rockA.value).lerp(M.rockB.value, o.warm), rockTone = o => { rockTint(o); return [tint.r, tint.g, tint.b]; };

/* ----- one step of the simulation ----- */
function step(dt) {
  G.time += dt; U.uTime.value = G.time;
  const flying = G.mode === 'fly', title = G.mode === 'title', down = G.mode === 'dead' || G.mode === 'over';
  if (G.sky) { driftMood(G.sky, 1 - Math.exp(-dt * 7)); if ((G.skyT -= dt) < 0) { setMood(G.sky, G.sky, 0); G.sky = null; } } // the sky follows the sector you picked

  // speed: a base for the sector, a slow climb through it, boost on top
  const done = clamp((G.travel - G.from) / G.length, 0, 1), base = title ? 26 : down ? 9 : 45 + Math.min(G.sector - 1, 7) * 4 + done * 6;
  const want = flying && !G.warp && In.boost();
  if (want && !P.boosting && P.fuel > .1) { P.boosting = true; S.boostOn(); jolt(.25); } else if (want && !P.boosting && P.fuel <= .1) S.sputter();
  if (P.boosting && (!want || P.fuel <= 0)) { P.boosting = false; S.boostOff(); }
  if (flying) P.fuel = clamp(P.fuel + (P.over > 0 || P.iron > 0 ? .12 : P.boosting ? -.21 : .035) * dt, 0, 1);
  P.boost += ((P.boosting ? 1 : 0) - P.boost) * (1 - Math.exp(-dt * (P.boosting ? 10 : 6)));
  G.speed += (base * (1 + P.boost * .85) - G.speed) * (1 - Math.exp(-dt * (title ? 1 : P.boosting ? 4.5 : 2.6)));
  let world = G.speed;
  if (G.warp) { // the jump: 1.32 s of run-up, the sky changes at the bang, then slow down again
    const was = G.warp; G.warp += dt; const t = G.warp;
    world *= t < 1.32 ? 1 + (t / 1.32) ** 2 * 7 : 1 + Math.max(0, 1 - (t - 1.32) / 1.1) ** 2 * 7; G.rush = t < 1.32 ? (t / 1.32) ** 2 : Math.max(0, 1 - (t - 1.32) / 1.1) ** 2;
    if (was < 1.32 && t >= 1.32) nextSector();
    if (t > 2.5) { G.warp = 0; G.rush = 0; }
  }
  G.travel += world * dt; U.uTravel.value = G.travel % 4600; // everything painted along the rings repeats a whole number of times in this

  // the course winds; the sky swings round to match
  const bend = .00020 + Math.sin(G.travel * .0021) * .00026 + Math.sin(G.travel * .0009 + 2) * .00012;
  U.uBend.value += (bend - U.uBend.value) * Math.min(1, dt * .8); U.uTurn.value = Math.sin(G.travel * .0007) * .10 - (view.swing || 0);

  // steering
  if (title) { const [x, y] = path(G.travel + 6); P.tx = x; P.ty = y; }
  if (flying) In.steer(dt);
  P.tx = clamp(P.tx, -view.w, view.w); P.ty = clamp(P.ty, view.bottom + 1, view.top);
  // a spring pulls the ship to where you point: tight, never swinging past, and worked out exactly, so it feels the same at any frame rate
  const w = title ? 2.2 : 21, ease_ = Math.exp(-w * dt), dx = P.x - P.tx, dy = P.y - P.ty, ax = P.vx + w * dx, ay = P.vy + w * dy;
  P.x = P.tx + (dx + ax * dt) * ease_; P.y = P.ty + (dy + ay * dt) * ease_; P.vx = (P.vx - ax * w * dt) * ease_; P.vy = (P.vy - ay * w * dt) * ease_;
  const ease = 1 - Math.exp(-dt * 13);
  P.roll += (clamp(-P.vx * .034, -1.05, 1.05) - P.roll) * ease; P.pitch += (clamp(P.vy * .018, -.5, .5) - P.pitch) * ease; P.yaw += (clamp(-P.vx * .012, -.36, .36) - P.yaw) * ease;
  P.spinT = Math.max(0, P.spinT - dt); P.spin = P.spinT > 0 ? P.spinDir * TAU * easeOut(1 - P.spinT / .5) : 0;
  P.safe = Math.max(0, P.safe - dt); P.over = Math.max(0, P.over - dt); if (P.iron > 0 && !G.warp && (P.iron -= dt) <= 0) { P.iron = 0; P.safe = Math.max(P.safe, 1.4); S.ironOff(); buzz(20, 50, 20); } P.ram += ((flying && charging() ? 1 : 0) - P.ram) * Math.min(1, dt * 9); if (P.ram > .5) jolt(.3); P.fit = Math.max(0, P.fit - dt * 2.6); P.aura = Math.max(0, P.aura - dt); P.cool -= dt; P.kick[0] = Math.max(0, P.kick[0] - dt * 8); P.kick[1] = Math.max(0, P.kick[1] - dt * 8);

  if (!G.warp) layCourse();
  for (const c of cues) if (G.travel > c.s) { c.dead = 1; c.go(); }
  for (const c of later) if ((c.t -= dt) <= 0) { c.dead = 1; c.go(); }

  // guns
  G.lock = flying && !G.warp ? findLock() : null;
  if (flying && !G.warp && P.cool <= 0 && (In.fire() || settings.auto && G.lock)) fire();

  P.spark -= dt; P.coil = Math.max(0, P.coil - dt * 5); for (const q of zaps) if ((q.t += dt) > q.max) q.dead = 1;
  if (flying && !G.warp) recharge(dt); stepLances(dt, flying); stepWings(dt, flying); stepMissiles(dt, world); stepNuke(dt, world);
  { const n = U.uNova.value; if (!blast) { n.w *= Math.exp(-dt * 9); n.z += world * dt; } }
  tips.forEach((o, i) => { if ((Math.abs(P.vx) > 11 || P.spinT > 0) && P.boost < .3 || G.rush > .1) { const [x, y] = aboard(i ? -2.72 : 2.72, .55); puffAt(o, x, y, 1.8 + P.boost * 1.2, dt); } }); stepSmoke(dt, world);
  stepShots(dt); stepRocks(dt, flying); stepGates(dt, flying); stepDrops(dt, flying);
  for (const f of foes) { if (f.dead) continue; if (!foeStep(f, dt, world)) f.dead = 1; else if (flying && P.iron > 0 && touches(f, P.ram > .4 ? 1.5 : 0)) { if (f.type === 'pod') wreck(f); else if (P.ram > .4) smash(f); else if (KIN[f.type].heavy) repel(f.x); else { repel(f.x); wreck(f); } } else if (flying && touches(f)) { if (f.type === 'pod' || P.boost > .6 && f.type !== 'mine' && !KIN[f.type].heavy) wreck(f); else { hurt(f.x, f.type); if (!KIN[f.type].heavy) wreck(f, true); } } }
  stepWard(dt, flying); stepBolts(dt, flying); stepFx(dt, world);
  for (const list of [rocks, gates, foes, drops, shots, bolts, cues, later, sparks, shards, chunks, lights, missiles, smoke, zaps]) keep(list, alive);

  if (flying) {
    if (!G.warp) { G.score += world * dt * (P.boosting ? 1 : .5); G.stats.far += world * dt; }
    if (G.jumpAt && G.travel >= G.jumpAt && !G.warp) startWarp();
  }
  if (G.mode === 'dead' && (G.deadT += dt / Math.max(.3, G.slow)) > 1.9) gameOver();
  G.slow += (1 - G.slow) * Math.min(1, dt * 7); G.shake = Math.max(0, G.shake - dt * 1.7);

  goEasy(dt, flying);
  // engine note and music follow the flying, about twenty times a second
  if ((G.hum = (G.hum || 0) - dt) <= 0) {
    G.hum = .05; S.engine(clamp((G.speed - 26) / 60, 0, 1), P.boost + (G.rush || 0), Math.min(1, Math.abs(P.vx) / 34), down ? 0 : title ? .35 : 1);
    if (audio.synth) { audio.synth.star = P.iron > 0 && flying; audio.synth.follow(G.sector, title || down ? 0 : heat(), G.boss && G.boss.dying === undefined ? G.boss.sealed ? 1 : 2 : 0); }
  }
}
/* how hot is it? The music follows this: 1 nothing near, 2 a fight, 3 all-out */
const THREAT = { dart: .4, mite: .15, stinger: .9, gunner: 1, layer: 1, lancer: 1.2, bastion: 1.8, hive: 1.8 };
function heat() {
  let w = Math.min(.8, bolts.length * .05); for (const f of foes) if (!f.dead && f.z > -260) w += THREAT[f.type] || 0; const rush = P.iron > 0 || P.over > 0 || P.shield < 2;
  return w > 2.2 + Math.min(8, G.sector) * .65 || rush && w > 1.5 ? 3 : w > .3 || rush || P.boost > .5 ? 2 : 1; // later sectors are busier, so it takes more to go all-out
}
const touches = (o, pad = 0) => { const dx = Math.max(0, Math.abs(o.x - P.x) - .95), dy = Math.max(0, Math.abs(o.y - P.y) - .22), dz = Math.max(0, Math.abs(o.z) - 1.2), r = o.r * .88 + .22 + pad; return dx * dx + dy * dy + dz * dz < r * r; };

function stepRocks(dt, flying) {
  for (const o of rocks) {
    const z0 = o.z; o.z = G.travel - o.s; o.x += o.vx * dt; o.y += o.vy * dt; o.rx += o.wx * dt; o.ry += o.wy * dt; if (o.flash) o.flash = Math.max(0, o.flash - dt * 8);
    if (o.z > 16) { o.dead = 1; continue; }
    if (!flying) continue;
    if (!o.decor && P.iron > 0 && o.z > -6 && touches(o, P.ram > .4 ? 1.2 : 0)) { // ice of any size
      if (P.ram > .4) { S.smash(sideOf(o.x)); light(o.x, o.y, -3, 1.6 + o.r * .8, RGB.cream, .1, 2); jolt(.2 + o.r * .12); } else repel(o.x); breakRock(o, true); continue;
    }
    if (!o.decor && o.z > -6 && touches(o)) {
      if (P.boost > .6 && o.kind < 2) { breakRock(o, true); P.fuel = Math.max(0, P.fuel - .05 * (o.kind + 1)); jolt(.35); }
      else { breakRock(o); hurt(o.x, o.by || 'ice'); }
    } else if (z0 < 0 && o.z >= 0) { // it has just gone past: hear it on the side it's on
      const dx = o.x - P.x, gap = Math.hypot(Math.max(0, Math.abs(dx) - .9), o.y - P.y) - o.r, reach = o.decor ? 12 : 9;
      if (gap < reach * .82) { const near = clamp(1 - gap / reach, 0, 1); S.flyby(clamp(dx / 5, -1, 1), o.r, near * near); }
      if (gap < 2.1 && !o.decor && !o.near && P.safe <= 0) { G.stats.close++; P.fuel = Math.min(1, P.fuel + .05); award(40, o.x * .6 + P.x * .4, o.y * .6 + P.y * .4 + 1, -2, 'Close!'); S.closeCall(clamp(dx / 5, -1, 1)); }
    }
  }
}
function stepGates(dt, flying) {
  for (const g of gates) {
    const z0 = g.z; g.z = G.travel - g.s; g.spin += dt * .5; if (g.done) g.fade += dt * 5.5; if (g.z > 14 || g.fade > 1) { g.dead = 1; continue; }
    if (z0 < 0 && g.z >= 0 && !g.done) {
      const inside = Math.hypot(g.x - P.x, g.y - P.y) < GATE_R + .35;
      if (!inside) { if (flying && !G.warp) { if (G.chain > 1) { S.miss(); G.chain >>= 1; } showChain(); } continue; }
      g.done = 1; light(g.x, g.y, -2, GATE_R * 1.35, RGB.cream, .22, 1, 0);
      if (!flying) continue;
      const was = chainMult(); G.chain++; G.stats.gates++; G.stats.chain = Math.max(G.stats.chain, G.chain); P.fuel = Math.min(1, P.fuel + .1); hurry(.01);
      award(100, g.x, g.y + 2.6, -4); S.gate(G.chain - 1, sideOf(g.x)); if (chainMult() > was) S.multiplier(was % 4); showChain();
      for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; if (sparks.length < 330) sparks.push({ x: g.x + Math.cos(a) * GATE_R, y: g.y + Math.sin(a) * GATE_R, z: 0, vx: Math.cos(a) * 9, vy: Math.sin(a) * 9, vz: -G.speed * .8, life: .45, max: .45, c: RGB.cream, fat: .08 }); }
    }
  }
}
function stepDrops(dt, flying) {
  for (const d of drops) {
    d.t += dt; d.z = G.travel - d.s; if (d.z > 12) d.dead = 1;
    if (flying && d.z > -48) { const k = Math.min(1, dt * (d.z > -22 ? 2.8 : 1.4)); d.x += (P.x - d.x) * k; d.y += (P.y - d.y) * k; } // drifts towards you, harder as it gets close
    if (flying && Math.abs(d.z) < 2.5 && Math.hypot(d.x - P.x, d.y - P.y) < 3.3) collect(d);
  }
}
function stepBolts(dt, flying) {
  for (const b of bolts) {
    if (b.dead) continue; b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.z > 14) { b.dead = 1; continue; }
    if (!flying || Math.abs(b.z) > 1.6) continue;
    const near = Math.hypot(Math.max(0, Math.abs(b.x - P.x) - .8), b.y - P.y);
    if (P.spinT > 0 && near < 2.4) { b.dead = 1; shots.push({ x: b.x, y: b.y, z: -2, vx: rand(-40, 40), vy: rand(-10, 40), vz: -170, t: 0, dmg: 3, look: 3, pierce: 0 }); S.deflect(sideOf(b.x)); light(b.x, b.y, -1, 2.4, RGB.mint, .2); award(50, b.x, b.y + 1.4, -2, 'Deflected'); }
    else if (P.iron > 0 && near < 1.7) { b.dead = 1; shots.push({ x: b.x, y: b.y, z: -2, vx: rand(-40, 40), vy: rand(-10, 40), vz: -170, t: 0, dmg: 3, look: 3, pierce: 0 }); light(b.x, b.y, -1, 2.6, RGB.cream, .16, 2); repel(b.x); }
    else if (near < (b.r || .75)) { b.dead = 1; hurt(b.x, b.from); }
  }
}
function stepFx(dt, world) {
  for (const p of sparks) { p.life -= dt; if (p.life <= 0) { p.dead = 1; continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += (p.vz + world * .9) * dt; const k = 1 - dt * 1.8; p.vx *= k; p.vy *= k; p.vz *= k; if (p.z > 9) p.dead = 1; }
  for (const l of [shards, chunks]) for (const p of l) { p.life -= dt; if (p.life <= 0 || p.z > 10) { p.dead = 1; if (p.trail) p.trail.on = false; continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += (p.vz + world) * dt; p.rx += p.w * dt; p.ry += p.w * .7 * dt; if (p.trail) puffAt(p.trail, p.x, p.y, p.z, dt); }
  stepBooms(dt, world);
  for (const p of lights) { p.life -= dt; if (p.life <= 0) p.dead = 1; p.z += world * p.drift * dt; }
}
function roll() {
  if (G.mode !== 'fly' || P.spinT > 0 || G.warp) return;
  P.spinDir = P.vx > .5 ? -1 : P.vx < -.5 ? 1 : P.x > 0 ? 1 : -1; if (In.rollTo) { P.spinDir = -In.rollTo; In.rollTo = 0; }
  P.spinT = .5; P.tx = clamp(P.tx - P.spinDir * 3.2, -view.w, view.w); S.roll(-P.spinDir); shock();
}

/* ----- the run: launch, jump between sectors, game over ----- */
const tips = [0, 1].map(() => trail(.42, .016, .09, .7, RGB.cream, RGB.cream)); // wingtip vapour
/* ----- where to start -----
   G.pick is the sector the next launch starts in: the one you last chose, or the furthest you got since. You set off with
   what you would normally be carrying by then, so a late start is a fair one. */
const PICKS = 10, moodOf = n => MOODS[(n - 1) % MOODS.length], skyFor = (n, now) => { nebula.show((n - 1) % MOODS.length, now); nebula.ahead(n % MOODS.length); }; // this sector's nebula, and the next one's in good time
const KITS = [[1, 1, 0, 0, 0, 0], [3, 2, 1, 0, 0, 0], [4, 3, 1, 1, 0, 0], [5, 5, 1, 1, 1, 1], [6, 6, 1, 1, 1, 1], [7, 6, 1, 1, 2, 2], [8, 8, 1, 1, 2, 3], [10, 9, 1, 1, 3, 3], [11, 10, 1, 1, 3, 3], [12, 11, 1, 1, 3, 3]]; // guns, missiles, wingmen, spare nukes, turrets and lightning, for sectors 1 to 10
const kit = n => { const [guns, racks, wings, spare, ward, arc] = KITS[Math.min(n, KITS.length) - 1]; return { guns, racks, wings, spare, ward, arc }; };
const alive = o => !o.dead, keep = (list, test) => { let n = 0; for (const o of list) if (test(o)) list[n++] = o; list.length = n; };
function calmDown() { blast = null; booms.length = 0; missiles.length = zaps.length = 0; for (const o of smoke) o.on = tips.includes(o); P.pending = 0; nova.rest(); U.uNova.value.w = 0; }
function clearCourse() { for (const l of [rocks, gates, foes, drops, shots, bolts, cues, later]) l.length = 0; G.boss = null; calmDown(); }
function launch(sector = 1, kept) {
  audio.wake();
  const title = G.mode === 'title', same = G.sector % MOODS.length === sector % MOODS.length; // carry on down the same stretch if we can
  if (same) { keep(rocks, o => o.decor || title && o.z > -170); keep(gates, o => title && o.z > -170); for (const l of [foes, drops, shots, bolts, cues, later]) l.length = 0; } else { clearCourse(); flash('cream', .9); }
  calmDown();
  Object.assign(G, { mode: 'fly', score: 0, shown: 0, chain: 0, warp: 0, rush: 0, slow: 1, ease: 0, stats: { far: 0, gates: 0, chain: 0, kills: 0, close: 0, shots: 0, found: 0 }, record: false });
  Object.assign(P, { fuel: .5, shield: 4, safe: 1, boost: 0, boosting: false, spinT: 0, tx: 0, ty: 0, cool: .5, quiet: 0, need: 0, nuke: 1, guns: 1, racks: 1, spare: 0, over: 0, iron: 0, ram: 0, burn: 0, beam: 0, swing: null, arc: 0, ward: 0, pulse: 1, spark: 0, guard: 0, coil: 0 }); wings.length = 0;
  In.reset(); if (G.sky !== moodOf(sector)) { setMood(moodOf(sector), moodOf(sector), 0); G.sky = null; } skyFor(sector, true); openSector(sector); tone();
  ship.visible = true; jump.visible = false; $('title').hidden = true; $('sheet').hidden = true; $('hud').hidden = false; $('pauseBtn').hidden = false; document.body.classList.add('flying');
  if (kept) { G.score = G.shown = kept.score || 0; P.shield = clamp(kept.shield || 4, 1, 4); P.guns = clamp(kept.guns || 1, 1, TOP.guns + MORE); P.racks = clamp(kept.racks || 1, 1, TOP.racks + MORE); P.arc = clamp(kept.arc || 0, 0, 3); P.ward = clamp(kept.ward || 0, 0, 3); P.spare = clamp(kept.spare || 0, 0, 2); for (let i = 0; i < Math.min(2, kept.wings || 0); i++) addWing(); }
  P.ammo = rack().n; showArms(true);
  showShield(); showChain(); say(`Sector ${sector}`, MOODS[(sector - 1) % MOODS.length].name, 2400);
  if (!G.best) hint(2.7, 'Fly through the glowing gates'); hint.seen = G.best ? 9 : 0; hint.nuke = hint.missiles = 0;
  shieldUp(0); audio.synth?.close(18000, .2); S.launch(); S.startEngine(); S.play(sector - 1); jolt(.5); document.activeElement?.blur();
}
function startWarp() { G.warp = .0001; P.boosting = false; clearCourse(); const bonus = 1000 * G.sector + Math.round(250 * P.shield); G.score += bonus; later.push({ t: .15, go: () => say('Jump', `Sector ${G.sector} clear, +${bonus}`, 1300) }); S.warp(); jolt(.5); buzz(120); }
function nextSector() {
  const n = G.sector + 1, m = MOODS[(n - 1) % MOODS.length]; clearCourse(); setMood(m, m, 0); G.sky = null; skyFor(n, true); flash('cream', 1); jolt(1); jump.visible = false; openSector(n, true); tone(); S.play(n - 1); G.pick = Math.min(PICKS, n); save(); richer(); keepPace();
  later.push({ t: .7, go: () => say(`Sector ${n}`, m.name, 2200) });
}
function gameOver() {
  G.mode = 'over'; document.body.classList.remove('flying'); const v = Math.round(G.score); G.record = v > G.best; const first = !G.best; if (G.record) { G.best = v; S.record(); } else S.over(); G.pick = Math.min(PICKS, G.sector); save();
  const s = G.stats; $('hud').hidden = true;
  sheet('Ship lost', { score: v, note: G.record ? first ? 'Your first score on the board' : 'New best' : `Your best is ${G.best.toLocaleString()}`, button: 'Fly again', stats: [['Reached', `Sector ${G.sector}`], ['Distance', `${Math.round(s.far * 10).toLocaleString()} km`, 1], ['Gates', s.gates, 1], ['Longest chain', s.chain], ['Shot down', s.kills], ['Close calls', s.close, 1], ['Upgrades found', s.found], ['Brought down by', CULPRIT[(G.why || 'ice').split(' ')[0]]]] });
}
function pause() { if (G.mode !== 'fly') return; G.mode = 'paused'; richer(); keepPace(); document.body.classList.remove('flying'); if (audio.synth) { audio.synth.close(420, .2); audio.synth.star = false; } S.engine(0, 0, 0, 0); sheet('Paused', { button: 'Resume', options: true }); $('pauseBtn').hidden = true; }
function resume() { audio.wake(); G.mode = 'fly'; document.body.classList.add('flying'); In.reset(); P.tx = P.x; P.ty = P.y; $('sheet').hidden = true; $('pauseBtn').hidden = false; audio.synth?.close(18000, .2); P.safe = Math.max(P.safe, .8); document.activeElement?.blur(); }

/* ----- display ----- */
function sheet(title, { score, note, button, stats, options }) {
  $('sheetTitle').textContent = title; $('final').hidden = score === undefined; const t = score?.toLocaleString() ?? '', em = [...t].reduce((n, c) => n + (/\d/.test(c) ? .65 : .34), .1); $('final').textContent = t; $('final').style.setProperty('--em', em.toFixed(2)); // long scores shrink to fit the card
  $('note').hidden = !note; $('note').textContent = note || ''; $('stats').hidden = !stats; $('stats').replaceChildren(...(stats || []).flatMap(([k, v, less]) => { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = v; if (less) a.className = b.className = 'less'; return [a, b]; }));
  $(options ? 'restart' : 'again').before($('pick')); label('again', button, !options && G.pick); showPick(); $('options').hidden = $('restart').hidden = !options; $('sheet').hidden = false; $('again').focus({ preventScroll: true }); showSettings();
}
const label = (id, text, sector) => { const [a, b] = $(id).children, i = document.createElement('i'); a.textContent = text; i.textContent = 'Sector'; b.replaceChildren(...(sector ? [i, ` ${sector}`] : [])); };
const paint = (e, m) => { for (const [k, v] of Object.entries({ z: m.zenith, m: m.mid, h: m.haze, a: m.ringA, b: m.ringB, p: m.p0, q: m.p1, r: m.p2, n: m.star ? CREAM : INK })) e.style.setProperty(`--${k}`, v); }; // a sector's colours, for the page to paint with
/* the shelf: ten sectors, each painted with its own sky. It sits on the title, and moves to the pause and game over sheets */
for (let n = 1; n <= PICKS; n++) {
  const m = moodOf(n), b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.className = n % 2 ? '' : 'boss'; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', `Sector ${n}, ${m.name}${n % 2 ? '' : ', ends with the Harvester'}`);
  paint(b, m); $('shelf').append(b);
  b.addEventListener('click', () => choose(n)); // keyboards and screen readers; fingers and mice are handled below, so that they can slide
}
function showPick() {
  const m = moodOf(G.pick); [...$('shelf').children].forEach((b, i) => { const on = i + 1 === G.pick; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; });
  const [name, end] = $('where').children; name.textContent = m.name; end.textContent = G.pick % 2 ? '' : 'Harvester at the end'; $('restart').textContent = `Start over in sector ${G.pick}`;
  paint($('launch'), m); if (G.mode === 'title') { if (!$('launch').disabled) label('launch', kept ? 'Resume' : 'Launch', kept ? kept.sector : G.pick); } else if (G.mode === 'over') label('again', 'Fly again', G.pick);
}
function choose(n) {
  if ((n = clamp(n, 1, PICKS)) === G.pick || G.mode === 'fly' || G.mode === 'dead') return; const held = $('shelf').contains(document.activeElement);
  G.pick = n; kept = null; if (G.mode !== 'paused') { G.sector = n; G.sky = moodOf(n); G.skyT = 1; skyFor(n); tone(); } showPick(); save(); S.tap(); buzz(6); if (held) $('shelf').children[n - 1].focus({ preventScroll: true });
}
/* set off: from where an updated page left you, or fresh from the sector on the shelf */
function go() { const k = kept; kept = null; if (k) launch(k.sector, k); else launch(G.pick, kit(G.pick)); }
{
  const shelf = $('shelf'), at = e => { const r = shelf.getBoundingClientRect(); choose(1 + Math.floor((e.clientX - r.left) / r.width * PICKS)); }; let held = null;
  shelf.addEventListener('pointerdown', e => { if (e.button) return; if (e.pointerType !== 'mouse') touchy(); audio.wake(); held = e.pointerId; grab(shelf, e); at(e); });
  shelf.addEventListener('pointermove', e => { if (e.pointerId === held) at(e); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) shelf.addEventListener(t, () => { held = null; });
}
$('help').addEventListener('click', () => { const open = $('how').hidden; $('how').hidden = !open; $('help').setAttribute('aria-expanded', open); S.tap(); });
/* a line of coaching, only until there is a score on the board */
function hint(t, text) { later.push({ t, go: () => G.mode === 'fly' && say('', text, 2600) }); }
function say(big, small, ms) { const e = $('say'); e.children[0].textContent = big; e.children[1].textContent = small; e.getAnimations().forEach(a => a.cancel()); e.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none', offset: .12 }, { opacity: 1, offset: .8 }, { opacity: 0 }], { duration: ms }); }
const pops = Array.from({ length: 10 }, () => $('floats').appendChild(document.createElement('span'))); let popN = 0; const popV = new V3;
function pop(text, x, y, z) {
  popV.copy(bent(x, y, Math.min(z, -1))).applyMatrix4(cam.projectionMatrix); if (popV.z > 1) return;
  const e = pops[popN++ % pops.length], half = text.length * 6.4 + 12, px = clamp((popV.x * .5 + .5) * innerWidth, half, innerWidth - half), py = clamp((.5 - popV.y * .5) * innerHeight, 150, innerHeight - 60);
  e.textContent = text; e.style.fontSize = `${z < -60 ? 17 : 22}px`; e.getAnimations().forEach(a => a.cancel()); e.animate([{ opacity: 1, transform: `translate(${px}px,${py}px) translate(-50%,-50%) scale(1.25)` }, { opacity: 1, transform: `translate(${px}px,${py - 22}px) translate(-50%,-50%)`, offset: .3 }, { opacity: 0, transform: `translate(${px}px,${py - 52}px) translate(-50%,-50%)` }], { duration: 750, easing: 'ease-out' });
}
function flash(kind, v, ms = kind === 'coral' ? 420 : 700) { if (calm) v *= .35; const e = $('flash'); e.style.background = kind === 'coral' ? 'radial-gradient(circle at 50% 60%,rgba(255,74,36,.05) 25%,rgba(255,74,36,.95))' : '#fff6e4'; e.getAnimations().forEach(a => a.cancel()); e.animate([{ opacity: v }, { opacity: 0 }], { duration: ms, easing: 'ease-out' }); }
function showShield() { [...$('shield').children].forEach((e, i) => { const v = clamp(P.shield - i, 0, 1); e.classList.toggle('out', !v); e.style.setProperty('--f', `${Math.round(v * 100)}%`); }); $('shield').setAttribute('aria-label', `Shield ${Math.round(P.shield * 2) / 2} of 4`); $('dash').classList.toggle('low', P.shield <= 1); }
function showChain() { const m = chainMult(), e = $('chain'); e.children[0].textContent = G.chain ? `×${m}` : ''; e.children[1].style.width = G.chain ? `${m === 8 ? 72 : (G.chain % 2) * 36 + 18}px` : '0'; }
const tone = () => { RGB.smoke = hex(moodOf(G.sector).cloudA); document.body.style.setProperty('--hud', CREAM); };
const SHOW = {}; const once = (key, v, fn) => { if (SHOW[key] !== v) { SHOW[key] = v; fn(v); } };
const gauge = (id, v) => $(id).querySelectorAll('circle')[1].setAttribute('stroke-dasharray', `${v} 100`), ringOf = document.querySelector('#missilePad .ring'); let arcs = [];
/* the missile button has one segment for each missile you can carry */
function showArms(fresh) { // fresh: setting off, so nothing is new and nothing jumps
  const n = rack().n; if (arcs.length !== n) { ringOf.innerHTML = Array.from({ length: n }, (_, i) => ['base', 'arc'].map(c => `<circle class="${c}" cx="50" cy="50" r="45" pathLength="${n}" stroke-dasharray=".8 ${n}" stroke-dashoffset="${-i - .1}"/>`).join('')).join(''); arcs = [...ringOf.querySelectorAll('.arc')]; SHOW.ammo = -1; }
  for (const [id, v] of [['gunsLevel', P.guns], ['racksLevel', P.racks], ['arcLevel', P.arc], ['wardLevel', P.ward]]) { const e = $(id), all = e.querySelectorAll('i'), had = e.hidden ? .5 : e.querySelectorAll('.in').length; if (all.length === 3) e.hidden = e.previousElementSibling.hidden = !v; [...all].forEach((c, i) => { c.classList.toggle('in', i < v); if (had && i >= Math.floor(had) && i < v && !calm && !fresh) c.animate?.([{ transform: 'skewX(-14deg) scale(2.6)', background: '#fff0d6' }, { transform: 'skewX(-14deg)' }], { duration: 700, easing: 'ease-out' }); }); /* a new level jumps in */
    const on = Math.max(0, v - all.length), b = e.querySelector('b'); if (b) { if (on && b.textContent !== `+${on}` && !calm && !fresh) b.animate?.([{ transform: 'scale(1.7)', color: '#fff0d6' }, { transform: 'none' }], { duration: 700, easing: 'ease-out' }); b.hidden = !on; b.textContent = `+${on}`; } e.setAttribute('aria-label', `Level ${Math.min(v, all.length)} of ${all.length}${on ? `, plus ${on}` : ''}`); }
  $('spare').hidden = !P.spare; $('spare').textContent = `+${P.spare}`; ship.arm(P.guns, rack().look, P.ward, P.arc); $('rollPad').classList.toggle('armed', P.ward > 0);
}
function readouts(dt) {
  if (G.mode !== 'fly' && G.mode !== 'dead') return;
  G.shown += (G.score - G.shown) * Math.min(1, dt * 9); if (G.score - G.shown < 1) G.shown = G.score;
  if ((G.tally = (G.tally || 0) - dt) <= 0) G.tally = .07; else return tagNext(); // the dials move a little at a time: about fourteen looks a second are enough, and the page has far less to lay out
  once('score', Math.round(G.shown), v => { const t = v.toLocaleString(), e = $('score'); if (e.children.length !== t.length) e.replaceChildren(...[...t].map(() => document.createElement('span'))); [...t].forEach((ch, i) => { const c = e.children[i]; if (c.textContent !== ch) { c.textContent = ch; c.style.width = ch === ',' ? '.3em' : ''; } }); });
  once('course', Math.round(clamp((G.travel - G.from) / ((G.jumpAt || G.from + G.length) - G.from), 0, 1) * 400) / 400, v => { const c = $('course'); c.children[0].style.transform = `scaleX(${v})`; c.children[1].style.transform = `translateX(${v * (view.course ||= c.clientWidth)}px)`; });
  once('fuel', Math.round(P.fuel * 100), v => gauge('boostPad', v)); once('nuke', Math.floor(P.nuke * 100), v => { gauge('nukePad', v); $('nukePad').classList.toggle('ready', v >= 100); });
  once('pulse', Math.round(P.pulse * 50) * 2, v => gauge('rollPad', v));
  once('ammo', Math.floor((P.ammo + P.pending) * 10), v => { arcs.forEach((a, i) => { const len = clamp(v / 10 - i, 0, 1) * .8; if (a.len !== len) a.setAttribute('stroke-dasharray', `${a.len = len} ${arcs.length}`); }); $('missilePad').classList.toggle('ready', v >= 10); });
  once('over', Math.ceil(P.over * 20), v => { $('power').hidden = !v; $('power').lastChild.style.transform = `scaleX(${v / 200})`; });
  once('iron', Math.ceil(P.iron * 20), v => { $('iron').hidden = !v; $('iron').classList.toggle('low', v < 41); $('iron').lastChild.style.transform = `scaleX(${Math.min(1, v / 160)})`; });
  once('boss', G.boss ? Math.ceil(bossLeft(G.boss) * 300) : -1, v => { $('bossBar').hidden = v < 0; $('course').hidden = v >= 0; $('bossBar').lastElementChild.style.transform = `scaleX(${Math.max(0, v) / 300})`; });
  tagNext();
}

/* a name tag on the next pickup or pod ahead, in sector 1 only: after that you know them by shape and colour, and the tags get in the way */
const tag = $('floats').appendChild(document.createElement('b')); tag.className = 'tag'; tag.hidden = true;
function tagNext() {
  let T = null; if (G.mode === 'fly' && G.sector === 1 && !G.warp && !blasting()) { for (const d of drops) if (d.z < -9 && d.z > -210 && (!T || d.z > T.z)) T = d; for (const f of foes) if (f.has && !f.dead && f.z < -9 && f.z > -210 && (!T || f.z > T.z)) T = f; }
  once('tag', T ? NAMES[T.has || T.kind] : '', v => { tag.hidden = !v; tag.textContent = v; }); if (!T) return;
  popV.copy(bent(T.x, T.y - 2.6, T.z)).applyMatrix4(cam.projectionMatrix); const s = clamp(1.15 + T.z / 260, .62, 1); tag.style.transform = `translate(${(popV.x * .5 + .5) * innerWidth}px,${(.5 - popV.y * .5) * innerHeight}px) translate(-50%,0) scale(${s})`;
}

/* ----- drawing: copy the state into the herds, place the camera ----- */
const herds = [...rockHerds, ...gateHerds, ...ghostHerds, ...Object.values(foeHerds), ...Object.values(dropHerds), ...missileHerds, wingmen, scrapHerd, flames, ribbons, streaks, shades, hoops, flares, glows, beams, bars];
const glow = (x, y, z, size, kind, c, a) => glows.put(x, y, z, size, kind, c[0], c[1], c[2], a);
const streak = (x, y, z, tx, ty, tz, c, a, fat, core) => streaks.put(x, y, z, tx, ty, tz, c[0], c[1], c[2], a, fat, core);
const tone3 = [1, 1, 1], look = new V3, eye = new V3(0, 3, 14), rig = new V3, aimAt = new V3, way = new V3, side = new V3, above = new V3;
/* a turret's shot is a thin straight line for a tenth of a second. Lightning is a jagged one that strikes again every few frames */
const jag = (s, i) => { const v = Math.sin(s * 12.9898 + i * 78.233) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
function drawZap(q) {
  const k = 1 - q.t / q.max, B = q.b;
  if (q.gun !== undefined) { const [tx, ty, tz] = TURRETS[q.gun], [x, y] = aboard(tx, ty); for (const [hx, hy, hz, s] of [[B.x, B.y, B.z, 1], [x, y, tz, -1]]) streak(hx, hy, hz, (x - B.x) * s, (y - B.y) * s, (tz - B.z) * s, RGB.ward, k, .17, 1); glow(x, y, tz, 1.1 * k, 2, RGB.ward, k); return; }
  const o = q.off || [0, 0, 0, 0], x0 = q.a.x + o[0], y0 = q.a.y + o[1], z0 = q.a.z + (q.off ? q.a.r : 0), x1 = B.x + o[2], y1 = B.y + o[3], z1 = B.z + (q.off ? B.r : 0), d = Math.hypot(x1 - x0, y1 - y0, z1 - z0), n = q.off ? 4 : 8, s = q.seed + Math.floor(q.t * 30) * 3.7, amp = q.off ? q.a.r * .3 : Math.min(2.6, .6 + d * .07), fat = Math.max(.2, -(z0 + z1) * .0026);
  let px = x0, py = y0, pz = z0; for (let i = 1; i <= n; i++) {
    const u = i / n, w = i < n ? amp : 0, x = lerp(x0, x1, u) + jag(s, i) * w, y = lerp(y0, y1, u) + jag(s, i + 20) * w, z = lerp(z0, z1, u), dx = x - px, dy = y - py, dz = z - pz; streak(x + dx * .12, y + dy * .12, z + dz * .12, -dx * 1.3, -dy * 1.3, -dz * 1.3, RGB.volt, k * .8, fat * 2.4, 0); streak(x + dx * .06, y + dy * .06, z + dz * .06, -dx * 1.16, -dy * 1.16, -dz * 1.16, RGB.volt, Math.min(1, k * 2), fat, 1);
    if (!q.off && i === 4) streak(x + jag(s, i + 40) * amp * 1.5, y + jag(s, i + 60) * amp * 1.5, z, -jag(s, i + 40) * amp * 1.5, -jag(s, i + 60) * amp * 1.5, 0, RGB.volt, k * .8, fat * .8, .8); px = x; py = y; pz = z;
  }
}
const onWing = (s, x, y, z) => { const m = ship.wings[s > 0 ? 0 : 1]; look.set(x * s, y, z).sub(m.position).applyMatrix4(m.matrixWorld); }; // a spot on an outer wing, wherever that is swept to
/* the ship's three engines */
const burn = push => NOZZLES.forEach(([x, y, z, size], i) => { const idle = 1 - Math.min(1, push * 2.5); if (idle > 0) { look.set(x, y, z + .1).applyMatrix4(ship.matrixWorld); glow(look.x, look.y, look.z, .95 * size, 0, RGB.gold, .16 * idle); } jets.put(i, ship.matrixWorld, x, y, z + .06, (size < 1 ? .13 : .25) * (1 + push * .16), (2.1 + Math.min(push, 1.5) * 12.4) * (size < 1 ? .5 : 1) * (1 + jets.kick * .22 + P.ram * .15), push, (.96 + .04 * Math.sin(G.time * 71 + i * 2)) * (1 + jets.kick * .5 + P.ram * .25) * (size < 1 ? 1 + .6 * idle : 1)); });
function draw(dt) {
  const t = G.time; jets.tick(t, P.boost, P.boosting);
  G.view += ((G.mode === 'title' ? 0 : 1) - G.view) * Math.min(1, dt * 2.6); if (G.view > .985) G.view = 1;
  for (const o of rocks) { if (o.z < -400) continue; const big = o.r / Math.max(1, 12 - o.z); rockHerds[big > .045 ? 0 : big > .013 ? 1 : 2].put(o.x, o.y, o.z, o.r * smooth(-400, -330, o.z), o.rx, o.ry, 0, rockTint(o), o.herd * 4 + Math.min(1, o.flash)); }
  let next = null; for (const g of gates) if (!g.done && g.z < -2 && (!next || g.z > next.z)) next = g;
  for (const g of gates) { const s = (1 + g.fade * .9 + smooth(0, 11, g.z) * .8) * smooth(-400, -330, g.z), /* it opens up as it goes by, so its light never sweeps across the glass */ beat = g === next ? .07 + .07 * Math.sin(t * 9) : g.fade * .8, gone = smooth(0, 8, g.z); if (gone > 0) ghostly.uniforms.uSolid.value = 1 - gone; if (g.fade < .9 && gone < 1) [M.gateA.value, M.gateB.value].forEach((c, i) => (gone > 0 ? ghostHerds : gateHerds)[i].put(g.x, g.y, g.z, s, 0, g.lean, g.spin, c, beat)); if (g === next) glow(g.x, g.y, g.z, GATE_R * 1.55, 0, RGB.cream, .12); }
  boss.visible = false; for (const f of foes) if (f.z > -400) showFoe(f, t);
  for (const d of drops) { // a shaft of light, a halo and the thing itself, turning
    if (d.z < -400) continue; const c = lightOf(d.kind, d.t), y = d.y + Math.sin(d.t * 3) * .25, k = smooth(-400, -330, d.z), near = 1 - smooth(-14, 2, d.z) * .6;
    const star = d.kind === 'iron'; dropHerds[d.kind].put(d.x, y, d.z, (star ? 1.45 : 1.25) * k, star ? -.12 : .3, star ? Math.sin(d.t * 2.2) * .65 : d.t * 1.9, d.kind === 'over' ? d.t : star ? Math.sin(d.t * 1.3) * .2 : 0, null, 0); if (d.kind === 'iron') for (let i = 0; i < 3; i++) { const a = d.t * 2.6 + i * TAU / 3; glow(d.x + Math.cos(a) * 2.1, y + Math.sin(a) * 2.1, d.z + Math.sin(a * 1.3), .7 + .25 * Math.sin(d.t * 9 + i * 2), 2, c, .95 * near); } if (d.kind === 'wing') wingmen.put(d.x, y, d.z, 1.0 * k, .25, d.t * 1.9, 0, null, 0);
    glow(d.x, y, d.z, 3.4 + Math.sin(d.t * 6) * .3, 0, c, .55 * near); glow(d.x, y, d.z, 2.3 + (d.t * 1.1 % 1) * 2.4, 1, c, (1 - d.t * 1.1 % 1) * .6 * near); streak(d.x, y + 17, d.z, 0, -17 - y + FLOOR, 0, c, .34 * k * near, .5, .5);
  }
  for (const b of shots) { const k = BOLTS[b.look], l = k.len, w = b.thin ? .6 : 1; streak(b.x, b.y, b.z, -b.vx * l, -b.vy * l, -b.vz * l, k.c, 1, k.fat * w, 1); if (k.glow) glow(b.x - b.vx * l * .3, b.y - b.vy * l * .3, b.z - b.vz * l * .3, k.glow * w, 0, k.c, .5); }
  if (P.beam > 0) { const p = P.beam * (.9 + .1 * Math.sin(t * 90)), hot = P.over > 0 ? RGB.gold : RGB.plasma; burning().forEach((l, i, all) => { const w = all.length > 2 ? i < 2 ? .88 : .6 : 1; beams.put(l.x, l.y, l.z, l.ex, l.ey, l.ez, ...hot, p * (i < 2 ? 1 : .85), (.62 + .012 * past('guns')) * w * p, 1); glow(l.x, l.y, l.z, 1.2 * p * w, 0, hot, .6 * p); glow(l.x, l.y, l.z, 1.5 * p * w, 2, hot, .4 * p); }); } S.lances(G.mode === 'fly' ? P.beam : 0);
  for (const q of zaps) drawZap(q);
  for (const w of wings) { wingmen.put(w.x, w.y, w.z, 1.02, clamp(w.vy * .03, -.4, .4), clamp(-w.vx * .02, -.4, .4), w.roll, null, 0); dummy.position.set(w.x, w.y, w.z); dummy.rotation.set(clamp(w.vy * .03, -.4, .4), clamp(-w.vx * .02, -.4, .4), w.roll); dummy.scale.setScalar(1.02); dummy.updateMatrix(); jets.put(3 + wings.indexOf(w), dummy.matrix, 0, .02, 1.0, .115 * (1 + P.boost * .2), 1.2 + P.boost * 4.4, .55 + .45 * P.boost); }
  for (const b of bolts) { const p = .85 + .15 * Math.sin(b.t * 50); shades.put(b.x, b.y, b.z, [2.5, 2, 3.4][b.look] * Math.min(1, b.t * 6) + Math.max(0, -b.z - 30) * .02);
    if (b.look === 1) { streak(b.x, b.y, b.z, -b.vx * .035, -b.vy * .035, -2.6, RGB.coral, 1, .2 * p, 1); glow(b.x, b.y, b.z, 1.5 * p, 0, RGB.coral, .9); }
    else if (b.look === 2) { const s = Math.min(1, b.t * 5); glow(b.x, b.y, b.z, 3.2 * p * s, 0, RGB.red, 1); glow(b.x, b.y, b.z + .1, 1.15 * s, 0, RGB.cream, 1); glow(b.x, b.y, b.z, (1.5 + .2 * Math.sin(b.t * 24)) * s, 1.3, RGB.coral, .9); }
    else { streak(b.x, b.y, b.z, -b.vx * .03, -b.vy * .03, -1.8, RGB.red, 1, .36 * p, 1); glow(b.x, b.y, b.z, 2.2 * p, 0, RGB.red, .95); } }
  for (const p of sparks) { const k = p.life / p.max; if (p.hot) { const w = smooth(.55, 1, k), d = smooth(0, .5, k); tone3[0] = lerp(p.c[0] * lerp(.7, 1, d), 1, w); tone3[1] = lerp(p.c[1] * lerp(.35, 1, d), .96, w); tone3[2] = lerp(p.c[2] * lerp(.35, 1, d), .88, w); } streak(p.x, p.y, p.z, -p.vx * .05, -p.vy * .05, -(p.vz + G.speed) * .03, p.hot ? tone3 : p.c, Math.min(1, k * 1.8), p.fat * (p.z > -8 ? .36 : .7), .7); }
  for (const p of shards) { const k = p.life / p.max; scrapHerd.put(p.x, p.y, p.z, p.size * Math.min(1, p.life * 3), p.rx, p.ry, 0, null, 0); if (k > .35) glow(p.x, p.y, p.z, p.size * 2.6, 0, p.burn, (k - .35) * .8); } // still glowing where they tore
  for (const p of chunks) rockHerds[2].put(p.x, p.y, p.z, p.size * Math.min(1, p.life * 3), p.rx, p.ry, 0, tint.setRGB(...p.c), p.herd * 4);
  booms.sort((a, b) => a.z - b.z); for (const b of booms) drawBoom(b); aimRipples();
  for (const p of lights) { const k = 1 - p.life / p.max; if (p.kind === 1) hoops.put(p.x, p.y, p.z, ...FLAT, p.size * (.35 + .65 * easeOut(k)) * 1.06, .045, (1 - k) ** 1.2, 0, ...p.c); else glow(p.x, p.y, p.z, p.size * (p.kind ? .35 + .65 * easeOut(k) : 1 - k * .3), p.kind, p.c, (1 - k * k) * (p.drift ? 1 : .3)); }

  for (const m of missiles) { missileHerds[m.look].aim(m.x, m.y, m.z, m.size, m.vx, m.vy, m.vz, m.spin); const l = Math.hypot(m.vx, m.vy, m.vz) || 1; glow(m.x - m.vx / l, m.y - m.vy / l, m.z - m.vz / l, m.size * .5, 0, FUMES[m.look], .95); if (m.target && !m.small) { const T = m.target, k = 1 - smooth(.14, .5, m.t); glow(T.x, T.y, T.z, Math.max(T.r + 1, -T.z * .026) * (1 + k * 1.8), 3, RGB.coral, 1 - k); } }
  for (const o of smoke) ribbons.put(o.pts, o.width, o.grow, o.life, o.alpha, o.hot, o.cool);
  if (blast && blast.t < 0) { missileHerds[0].aim(blast.x, blast.y, blast.z, 4, 0, .2, -1, t * 6); const k = smooth(-.34, -.02, blast.t); glow(blast.x, blast.y, blast.z + 1.4, 2.6 + 46 * (1 - k) * smooth(0, .15, k), 0, RGB.gold, 1); glow(blast.x, blast.y, blast.z + 1.6, 1 + 15 * k, 2, RGB.cream, k); }
  if (blast && blast.t >= 0 && blast.t < .85) { const k = 1 - blast.t / .85; flares.put(blast.x, blast.y, blast.z, (view.w < 8 ? 95 : 130) * (.45 + .55 * k), blast.seed * 9, 1.25 * k ** 2.4, .62, .80, 1); } // the star it is for a moment
  // the ship, its flames, its lights and its shield
  if (ship.visible) {
    const pose = 1 - smooth(0, 1, G.view), push = P.boost + (G.rush || 0) * 1.5; ship.position.set(P.x, P.y, 0); ship.rotation.set(P.pitch - .15 + pose * .13, P.yaw + pose * .1, P.roll + P.spin + pose * (Math.sin(t * .43) * .22 - .3), 'YXZ');
    ship.flex(t, push, P.vy, P.kick, Math.floor(P.ammo) + P.pending, P.nuke >= 1); ship.updateMatrixWorld();
    ship.body.material.uniforms.uFlash.value = P.safe > 1.42 && G.mode === 'fly' ? .55 : P.fit * P.fit * .5 + (P.over > 0 ? .1 + .1 * Math.sin(t * 22) : 0); if (P.fit || ship.fitted) { ship.fitted = P.fit; const s = 1 + P.fit * .9; ship.kit.forEach((l, i) => l.forEach(m => m.scale.setScalar(i === P.guns ? s : 1))); }
    if (P.coil > .02) for (const s of [-1, 1]) { onWing(s, 2.725, .5, 1.6); glow(look.x, look.y, look.z, 1 + P.coil * .6, 2, RGB.volt, P.coil * .7); }
    const bare = Math.max(0, 1 - push * 2.5); /* no halo of any kind round the ship while it boosts: there's no air to glow */ if (P.over > 0 && bare) { glow(P.x, P.y, .5, 5.5 + Math.sin(t * 16) * .5, 0, RGB.gold, .4 * bare * Math.min(1, P.over)); glow(P.x, P.y, 0, 2.6 + (t * 2.2 % 1) * 1.8, 1, RGB.gold, (1 - t * 2.2 % 1) * .3 * bare); }
    burn(push);
    if (t % 1.4 < .09) for (const s of [-1, 1]) { onWing(s, 2.6, .62, 1.9); glow(look.x, look.y, look.z, .75, 2, s > 0 ? RGB.coral : RGB.mint, 1); }
    { // chrome: runs over the hull as it comes on, and blinks for the last two seconds
      const m = ship.body.material.uniforms.uIron, on = P.iron > 2 ? 1 : P.iron > 0 && Math.sin((2 - P.iron) * TAU * 2.4) > -.35 ? 1 : 0; m.value = on ? Math.min(1, m.value + dt * 1.9) : 0; if (P.iron > 0 && P.iron < 2 && on) m.value = 1;
      if (P.iron > 0 && bare) glow(P.x, P.y, .8, 4.6, 0, prism(t), .3 * bare * Math.min(1, P.iron));
    }
    const u = ship.bubble.material.uniforms; u.uWarm.value += ((P.iron > 0 ? bare : 0) - u.uWarm.value) * Math.min(1, dt * 12); u.uSince.value += dt; u.uOn.value += ((P.safe > 0 && G.mode === 'fly' || P.aura > 0 ? P.iron > 0 ? lerp(.3, 1, bare) : 1 : 0) - u.uOn.value) * Math.min(1, dt * 7); ship.bubble.visible = u.uOn.value > .02;
    if (P.spinT > 0) glow(P.x, P.y, 0, 3.6, 1, RGB.mint, P.spinT * 1.4);
  }
  sight.forEach((m, k) => { const L = G.lock, z = k ? (L ? Math.max(L.z, -120) : -95) : -40, f = L ? z / L.z : 0; aimAt.set(L ? lerp(P.x, L.x, k ? 1 : f) : P.x, L ? lerp(P.y, L.y, k ? 1 : f) : P.y, z); if (dt) { m.position.x += (aimAt.x - m.position.x) * Math.min(1, dt * 22); m.position.y += (aimAt.y - m.position.y) * Math.min(1, dt * 22); m.position.z += (z - m.position.z) * Math.min(1, dt * 16); } const u = m.material.uniforms; m.scale.setScalar(k ? .55 + -m.position.z * .017 : 1.3); u.uLock.value = k && L ? 1 : 0; u.uCol.value.set(k && L ? CORAL : CREAM); const show = G.mode === 'fly' && !G.warp ? k ? .95 : .55 : 0; u.uShow.value += (show - u.uShow.value) * Math.min(1, dt * 8); m.visible = u.uShow.value > .02; });

  // set pieces
  if (sceneryAt) {
    const z = G.travel - sceneryAt.s, m = sceneryAt.kind === 'hulk' ? hulk : moonlet, k = sceneryAt.kind === 'hulk'; hulk.visible = moonlet.visible = false; m.visible = z > -430 && z < 120;
    if (k) { m.position.set(sceneryAt.side * (view.w + 25), 9, z); m.rotation.set(.05, sceneryAt.side * -.16, sceneryAt.side * .12); m.scale.setScalar(1); }
    else { m.position.set(sceneryAt.side * (view.w + 52), 4, z); m.scale.setScalar(40); m.rotation.set(.3, t * .02, .2); m.material.uniforms.uFlash.value = 0; }
    if (z > -30 && !sceneryAt.heard) { sceneryAt.heard = 1; S.flyby(sceneryAt.side, 7, .8); }
    if (z > 130) { m.visible = false; sceneryAt = null; }
  }
  jump.visible = !!G.jumpAt && !G.warp; if (jump.visible) { jump.position.set(0, (view.top + view.bottom) / 2, G.travel - G.jumpAt); jump.rotation.z = t * .12; const k = nebula.moods.indexOf(G.sector % MOODS.length); jump.film.uniforms.uNext.value = k >= 0 && k !== nebula.front ? k : -1; }
  for (const h of herds) h.flush(); jets.flush(P.boost + (G.rush || 0));
  // the brightest things around throw their light on the ice, the mist and everything near them
  for (const p of lights) if (!p.kind && p.size > 1.6) { const k = p.life / p.max; shine(p.x, p.y, p.z, 5 + p.size * 1.5, p.c, k * k * Math.min(2.6, p.size * .34)); }
  if (P.beam > .05 && burning().length) { const l = burning()[0]; shine(P.x, P.y, l.z, 11, P.over > 0 ? RGB.gold : RGB.plasma, .95 * P.beam * (.9 + .1 * Math.sin(t * 90)), l.ex - P.x, l.ey - P.y, l.ez - l.z); }
  for (const q of zaps) if (q.a && !q.off) shine(q.b.x, q.b.y, q.b.z, 11, RGB.volt, 2.2 * (1 - q.t / q.max));
  for (const b of bolts) shine(b.x, b.y, b.z, b.look === 2 ? 11 : 7, b.look === 1 ? RGB.coral : RGB.red, b.look === 2 ? 1.5 : .8);
  for (const d of drops) shine(d.x, d.y, d.z, 9, lightOf(d.kind, d.t), .7);
  for (const m of missiles) if (!m.small) shine(m.x, m.y, m.z, 7, FUMES[m.look], .7);
  if (ship.visible) { const k = Math.min(1, P.boost * 2.5); shine(P.x, P.y, 3, 7, k > 0 ? mix3(RGB.gold, RGB.jet, k) : RGB.gold, .2 + P.boost * .8, 0, 0, P.boost * 4); }
  U.uStretch.value = Math.min(46, .12 + G.speed * .018 + P.boost * 4.6 + (G.rush || 0) * 40); film.drive = Math.min(9, (G.speed + (G.rush || 0) * 300) * (.0055 + Math.max(.043 * P.boost, .0195 * Math.min(1, P.boost + (G.rush || 0))))); U.uBlur.value = Math.min(6, .35 + film.drive * .6); // how far everything slides by while the shutter is open. It stays open longer when you boost

  // camera: behind and above in flight, swinging round the ship on the title
  const k = smooth(0, 1, G.view), tall = view.w < 8, sh = G.shake * G.shake * .55;
  eye.set(P.x * .66, P.y * .62 + (tall ? 4.5 : 3.6), view.dist + P.boost * 1.6 + (G.rush || 0) * 2); look.set(P.x * .5, P.y * .52 + .9, -34);
  if (k < 1) { // title: choose an angle on the ship, then stand wherever puts it at a chosen spot on the screen
    const turn = .5 + Math.sin(t * .17) * .34, tip = -.05, far = tall ? 12.5 : 10.5, half = Math.tan(view.fov * Math.PI / 360) * far, sx = (tall ? 0 : .34) * half * cam.aspect, sy = (tall ? -.09 : -.2) * half;
    way.set(Math.sin(turn) * Math.cos(tip), Math.sin(tip), -Math.cos(turn) * Math.cos(tip)); side.set(Math.cos(turn), 0, Math.sin(turn)); above.crossVectors(side, way);
    const stand = new V3(P.x, P.y, 0).addScaledVector(way, -far).addScaledVector(side, -sx).addScaledVector(above, -sy); eye.lerpVectors(stand, eye, k); look.lerp(stand.addScaledVector(way, 44), 1 - k);
    view.swing = turn * (1 - k); view.pan = (tall ? .06 : .8) * (1 - k); view.lift = (tall ? -.07 : .02) * (1 - k); // the sky turns with you, so the cover keeps its composition
  } else view.swing = view.pan = view.lift = 0;
  if (k < 1) rig.copy(eye); else rig.lerp(eye, 1 - Math.exp(-dt * 15));
  rings.material.uniforms.uStill.value = Math.exp(-((P.vx / 20) ** 2)); // sliding sideways blurs the finest threads
  cam.position.copy(rig); cam.position.x += Math.sin(t * 91) * sh; cam.position.y += Math.sin(t * 77 + 1) * sh;
  cam.lookAt(look); cam.rotateZ(-P.roll * .13 * k + Math.sin(t * 83) * sh * .05);
  const fov = view.fov + (calm ? 0 : P.boost * 11 + P.ram * 6 + (G.rush || 0) * 34 + (blast ? blast.t < 0 ? -7 * smooth(-.3, 0, blast.t) : 9 * Math.exp(-blast.t * 5) + (blast.hit === undefined ? 0 : 15 * Math.exp((blast.hit - blast.t) * 5)) : 0)); if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); }
  if (blast) { cam.updateMatrixWorld(); nova.pose(blast, blast.t); }
  if (chores.length && !film.dry) { if (G.mode === 'fly' && (foes.length || sceneryAt)) while (chores.length) chores.shift()(); else if (!(film.shots % 3)) chores.shift()(); }
  view.fly = G.view; setLamps(); if (!film.dry) nebula.work(dt, G.mode === 'fly' ? 64 : 128, G.mode === 'fly' ? 1 : 2); film.shoot();
}
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/* ----- vibration: lengths in ms, on, off, on, off. Android phones play the pattern and gamepads rumble.
   Safari on iPhone has no vibration for web pages, but its own switch control gives a tick when it flips, so there
   the pattern becomes ticks, and a see-through switch lies over the Nuke button so that your tap flips a real one ----- */
const tick1 = 'switch' in HTMLInputElement.prototype && (() => { const l = document.createElement('label'), i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); l.append(i); l.hidden = true; document.body.append(l); return () => l.click(); })();
const canBuzz = () => !!(navigator.vibrate && touch() || tick1 || In.stick?.vibrationActuator);
function buzz(...pattern) {
  if (!settings.buzz) return; const all = Math.min(1500, pattern.reduce((a, b) => a + b));
  In.stick?.vibrationActuator?.playEffect?.('dual-rumble', { duration: all, strongMagnitude: pattern[0] > 200 ? 1 : .5, weakMagnitude: .6 })?.catch?.(() => {});
  if (navigator.vibrate) navigator.vibrate(pattern);
  else if (tick1) { let t = 0; pattern.forEach((ms, i) => { if (!(i % 2)) for (let k = 0; k < ms; k += 48) setTimeout(tick1, t + k); t += ms; }); }
}

/* ----- controls: touch, mouse, keyboard and gamepad all at once ----- */
const In = {
  keys: new Set, drag: null, px: 0, py: 0, mouse: false, lmb: false, rmb: false, pad: { x: 0, y: 0, fire: false, boost: false }, padBoost: false, rollTo: 0,
  reset() { this.keys.clear(); this.drag = null; this.lmb = this.rmb = this.padBoost = false; for (const b of document.querySelectorAll('#pads .on')) b.classList.remove('on'); },
  down(...codes) { return codes.some(c => this.keys.has(c)); },
  fire() { return this.lmb || this.pad.fire || this.down('Space', 'KeyJ', 'Enter'); },
  boost() { return this.rmb || this.padBoost || this.pad.boost || this.down('ShiftLeft', 'ShiftRight', 'KeyK'); },
  steer(dt) {
    const x = this.down('ArrowRight', 'KeyD') - this.down('ArrowLeft', 'KeyA') + this.pad.x, y = (this.down('ArrowUp', 'KeyW') - this.down('ArrowDown', 'KeyS') + this.pad.y) * (settings.invert ? -1 : 1);
    if (!x && !y) return;
    P.tx = clamp(P.tx + x * 25 * dt, P.x - 3.4, P.x + 3.4); P.ty = clamp(P.ty + y * 20 * dt, P.y - 2.8, P.y + 2.8);
  },
  aim(e) { P.tx = (e.clientX / innerWidth * 2 - 1) * view.w * 1.18; const y = (1 - e.clientY / innerHeight * 2) * 1.2 * (settings.invert ? -1 : 1); P.ty = lerp(view.bottom, view.top, y * .5 + .5); },
  poll() {
    const p = this.stick = [...(navigator.getGamepads?.() || [])].find(g => g?.connected), o = this.pad; if (!p) { o.x = o.y = 0; o.fire = o.boost = false; return; }
    const dead = v => Math.abs(v) < .16 ? 0 : v, b = i => p.buttons[i]?.pressed;
    o.x = dead(p.axes[0]) || b(15) - b(14) || 0; o.y = -dead(p.axes[1]) || b(12) - b(13) || 0; o.fire = b(0) || b(7); o.boost = b(1) || b(6) || b(4); if (b(5) && !o.salvo) salvo(); o.salvo = b(5); if (b(3) && !o.nuke) dropNuke(); o.nuke = b(3);
    if (b(2) && !o.roll) roll(); o.roll = b(2); if (b(9) && !o.start) G.mode === 'fly' ? pause() : G.mode === 'paused' ? resume() : G.mode !== 'dead' && go(); o.start = b(9);
    const side = Math.sign(Math.round(o.x)); if (side && side !== o.side) choose(G.pick + side); o.side = side; // between flights the stick and the d-pad move along the shelf
  }
};
const stage = $('stage'), touchy = () => document.body.classList.add('touch'), touch = () => document.body.classList.contains('touch');
const grab = (el, e) => { try { el.setPointerCapture(e.pointerId); } catch { /* the finger has already lifted */ } };
if (matchMedia('(pointer: coarse)').matches) touchy();
stage.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse') { if (e.button === 0) In.lmb = true; if (e.button === 2) In.rmb = true; if (G.mode === 'fly') In.aim(e); return; }
  touchy(); if (In.drag === null) { In.drag = e.pointerId; In.px = e.clientX; In.py = e.clientY; } grab(stage, e);
});
stage.addEventListener('pointermove', e => {
  if (G.mode !== 'fly') return; if (e.pointerType === 'mouse') return In.aim(e); if (e.pointerId !== In.drag) return;
  const k = view.unit * 1.55; P.tx = clamp(P.tx + (e.clientX - In.px) * k, -view.w, view.w); P.ty = clamp(P.ty - (e.clientY - In.py) * k * (settings.invert ? -1 : 1), view.bottom + 1, view.top); In.px = e.clientX; In.py = e.clientY;
});
const lift = e => { if (e.pointerType === 'mouse') { if (e.button === 0) In.lmb = false; if (e.button === 2) In.rmb = false; } else if (e.pointerId === In.drag) In.drag = null; };
stage.addEventListener('pointerup', lift); stage.addEventListener('pointercancel', lift);
for (const [id, press, release] of [['firePad', () => { In.lmb = true; }, () => { In.lmb = false; }], ['boostPad', () => { In.padBoost = true; }, () => { In.padBoost = false; }], ['rollPad', roll, () => {}], ['missilePad', salvo, () => {}], ['nukePad', dropNuke, () => {}]]) {
  const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); grab(b, e); b.classList.add('on'); press(); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { b.classList.remove('on'); release(); });
}
if (tick1) { // the switch over the Nuke button
  const l = document.createElement('label'), i = document.createElement('input'); l.className = 'over'; i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1; l.ariaHidden = 'true'; l.append(i); $('nukePad').after(l);
  l.addEventListener('pointerdown', () => { $('nukePad').classList.add('on'); dropNuke(); }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) l.addEventListener(t, () => $('nukePad').classList.remove('on'));
}
addEventListener('contextmenu', e => e.preventDefault());
for (const t of ['touchmove', 'gesturestart', 'dblclick']) document.addEventListener(t, e => { if (!e.target.closest?.('#sheet')) e.preventDefault(); }, { passive: false });
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (/^(Arrow|Space)/.test(e.code) && !(e.target.closest?.('button') && G.mode !== 'fly')) e.preventDefault();
  if (G.mode !== 'fly' && G.mode !== 'dead') { // between flights: arrows or numbers pick a sector
    const d = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[e.code], n = /^(?:Digit|Numpad)(\d)$/.exec(e.code); if (d) return choose(G.pick + d); if (n) return choose(+n[1] || 10);
  }
  if (e.repeat) return;
  if (e.code === 'KeyM') return toggle('sound');
  if (e.code === 'KeyP' || e.code === 'Escape') return G.mode === 'fly' ? pause() : G.mode === 'paused' && resume();
  if (e.code === 'KeyF') return document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {});
  if (e.code === 'Enter' && G.mode !== 'fly' && !e.target.closest?.('button')) return G.mode === 'paused' ? resume() : (G.mode === 'title' || G.mode === 'over') && !$('launch').disabled && go();
  if (e.code === 'KeyR') salvo(); if (e.code === 'KeyX' || e.code === 'KeyB') dropNuke();
  if (e.code === 'KeyQ' || e.code === 'KeyE') { In.rollTo = e.code === 'KeyQ' ? -1 : 1; roll(); }
  In.keys.add(e.code);
});
addEventListener('keyup', e => In.keys.delete(e.code));
addEventListener('blur', () => { In.reset(); if (!touch()) pause(); }); // phones tell us through visibilitychange instead
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); audio.ctx?.suspend(); } else { G.still = false; if (audio.woken) audio.wake(); } });
addEventListener('pointerup', () => { if (audio.woken && audio.ctx.state !== 'running') audio.wake(); });

/* ----- settings ----- */
function showSettings() {
  for (const b of document.querySelectorAll('[data-set]')) b.setAttribute('aria-checked', settings[b.dataset.set]);
  $('buzzRow').hidden = !canBuzz(); $('firePad').hidden = settings.auto; const on = settings.sound; $('waves').style.display = on ? '' : 'none'; $('muted').toggleAttribute('hidden', on); $('soundBtn').setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on');
}
function toggle(key) { settings[key] = !settings[key]; save(); showSettings(); audio.apply(); if (key === 'buzz') buzz(60); if (key === 'film') { film.level = bestFilm(); film.scale = 1; fresh(400); pace.deaf = pace.fibs = pace.half = pace.low = false; view.dpr = maxDpr(); frame(); G.still = false; } S.tap(); }
for (const b of document.querySelectorAll('[data-set]')) b.addEventListener('click', () => toggle(b.dataset.set));
$('soundBtn').addEventListener('click', () => { audio.wake(); toggle('sound'); $('soundBtn').blur(); });
$('pauseBtn').addEventListener('click', () => { S.tap(); pause(); });
$('launch').addEventListener('click', go);
$('again').addEventListener('click', () => { S.tap(); G.mode === 'paused' ? resume() : go(); });
$('restart').addEventListener('click', go);

/* ----- start ----- */
let kept = null;
/* draw one of everything, out of sight, so no shader has to be compiled mid-flight */
function warm() {
  for (const paint of unpainted) paint(); unpainted.length = 0;
  for (const h of [...rockHerds, ...gateHerds, ...ghostHerds, ...Object.values(foeHerds), ...Object.values(dropHerds), ...missileHerds, wingmen, scrapHerd]) { h.put(0, -600, -50, .01); h.flush(); } flames.put(0, -600, -50, .1, .5, .5, 1, 1, 1, 1, 1); flames.flush(); hoops.put(0, -600, -50, 0, 0, 0, 1, .1, .1, 1, 0, 1, 1, 1); hoops.flush(); flares.put(0, -600, -50, .1, 0, 1, 1, 1, 1); flares.flush(); jets.tick(0, 0); jets.put(0, scene.matrixWorld, 0, -600, -50, .1, 1, 0); jets.flush(0); ribbons.put([[0, -600, -50, 0], [0, -600, -51, 0]], .1, .1, 1, 1, RGB.cream, RGB.cream); ribbons.flush();
  streaks.put(0, -600, -50, 0, 0, 1, 1, 1, 1, 1, .1, 1); glows.put(0, -600, -50, .1, 0, 1, 1, 1, 1); shades.put(0, -600, -50, .1); beams.put(0, -600, -50, 0, -600, -60, 1, 1, 1, 1, .1, 1); bars.put(0, -600, -50, .1, 1, 1); for (const q of [streaks, glows, shades, beams, bars]) q.flush();
  for (const m of [hulk, moonlet, jump, nova, boss, ...sight]) { m.visible = true; m.position.y = -600; } ship.bubble.visible = true; ship.body.material.uniforms.uIron.value = 1; nova.march.draw(nova.film); for (const on of [true, false]) { lens.on = on; film.shoot(); } nova.rest(); hulk.visible = moonlet.visible = false;
}
function resize() {
  G.still = false; const was = view.w; view.course = SHOW.course = 0; view.dpr = maxDpr(); frame(); fresh(600); const k = view.w / was; if (Math.abs(k - 1) > .02) for (const l of [rocks, gates, foes, drops]) for (const o of l) o.x *= k;
}
addEventListener('resize', resize);
const maxDpr = () => Math.min(devicePixelRatio || 1, pace.low ? 1 : film.level < 2 ? 1.5 : 2, Math.max(1, Math.sqrt(3.4e6 / (innerWidth * innerHeight)))); // about 3.4 million pixels is plenty
const bestFilm = () => !HDR || !settings.film ? 0 : matchMedia('(pointer: coarse)').matches ? 2 : 3;

/* ----- keeping it smooth -----
   Two things are measured all the time: how far apart frames really are, and how long the graphics chip takes to draw one. The
   sharpness of the picture follows that second number: a touch less before any frame is late, and back up when there's room, in steps
   too small to see. Only if that isn't enough does the film itself get simpler. Very fast screens get every frame if the chip can do
   that at good sharpness, and otherwise every second one, evenly spaced. What suits this device is kept for the next visit, so it
   starts out right */
const pace = { every: 16.7, gaps: [], drawn: [], gpu: 0, n: 0, look: 7, busy: false, sum: 0, rest: 0, hard: 0, easy: 0, held: 0, half: false, low: false, tried: null, deaf: false, fibs: false, drift: 0, port: new MessageChannel };
const leastScale = () => film.level ? .6 : .5, middle = (a, k = .5) => [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * k)];
/* put a marker behind the last thing drawn, and keep looking until the graphics chip has got there */
function timeDrawing() {
  const g = gl.getContext(), mark = !pace.busy && g.fenceSync?.(g.SYNC_GPU_COMMANDS_COMPLETE, 0); if (!mark) return; g.flush(); pace.busy = true; const t0 = performance.now(), again = () => pace.port.port2.postMessage(0);
  pace.port.port1.onmessage = () => { const r = g.clientWaitSync(mark, 0, 0), t = performance.now() - t0; if (r === g.TIMEOUT_EXPIRED && t < 120) return again(); g.deleteSync(mark); pace.busy = false; if (r !== g.WAIT_FAILED) drew(t); };
  if (pace.gpu > 5) setTimeout(again, pace.gpu * .5); else again(); // no use looking before it can be there
}
function drew(ms) { pace.drawn.push(ms); if (pace.drawn.length > 5) pace.drawn.shift(); pace.gpu = middle(pace.drawn, .6); }
/* after every frame: how long since the last one. Two or three times a second that adds up to a verdict */
function watch(gap) {
  if (G.mode !== 'fly' && G.mode !== 'title' || gap > 700) return; const { gaps, drawn } = pace; gaps.push(gap); if (gaps.length > 48) gaps.shift(); pace.sum += gap; if (pace.rest > 0) pace.rest -= gap;
  if (pace.sum < 380 || gaps.length < 8) return; pace.sum = 0; pace.every = clamp(middle(gaps, .2), 5.5, 34);
  const due = clamp(pace.every, 8.3, 16.7), aim = due * .7, typical = gaps.reduce((a, b) => a + b, 0) / gaps.length, late = typical > due * 1.22, steady = middle(gaps, .9) - middle(gaps, .1) < 4; // late but steady: a phone saving power, say
  const told = drawn.length > 2 && !pace.fibs, was = film.scale, want = told ? was * Math.sqrt(aim / Math.max(pace.gpu, .5)) : 1; // drawing time goes with the number of pixels
  pace.look = told && Math.abs(want / was - 1) < .2 ? 17 : 7; pace.held = told && late && !steady && pace.gpu < aim ? pace.held + 1 : 0;
  if (!late && pace.tried) { pace.fibs = told; pace.tried = null; } // drawing less helped, so it was the drawing after all, whatever the chip says
  if (late && !pace.deaf && (!told || pace.tried || pace.held > 5)) { if (pace.rest <= 0 && typical < 400) drawLess(typical); return; }
  if (!told || pace.fibs) return;
  if (due < 9.6 && !pace.half && want < .72) { pace.half = true; film.scale = clamp(want * 1.41, leastScale(), 1); return fresh(900); } // twice the time for each picture
  if (want < was * .97) { film.scale = Math.max(leastScale(), lerp(was, want, .75)); pace.rest = 1800; drawn.length = 0; } else if (want > was * 1.07 && pace.rest <= 0) film.scale = Math.min(1, was * 1.05);
  pace.hard = pace.gpu > due * 1.05 && was <= leastScale() * 1.01 ? pace.hard + 1 : 0; pace.easy = want > 1.45 && was === 1 && !late ? pace.easy + 1 : 0;
  if (pace.hard > 2 && simpler()) fresh(1500);
}
/* the chip won't say how long it takes, or says it isn't to blame. Draw less, step by step, for as long as that helps. If it never does, go back to where it last did */
function drawLess(gap) {
  const { tried } = pace; if (!tried || gap < tried.gap * .88) pace.tried = { gap, scale: film.scale, level: film.level, low: pace.low };
  if (film.scale > leastScale() * 1.01) film.scale = Math.max(leastScale(), film.scale * .82); else if (!simpler()) { const { level, low, scale } = pace.tried; stock(level, low, scale); pace.tried = null; pace.deaf = true; }
  pace.rest = 500; pace.gaps.length = 0;
}
function stock(level, low, scale) { film.level = level; pace.low = low; film.scale = scale; view.dpr = maxDpr(); frame(); }
function simpler() { if (pace.low) return false; stock(Math.max(0, film.level - 1), !film.level, .85); return true; }
/* a richer film again, or every frame of a fast screen, but only at a moment when nobody minds a hiccup */
function richer() {
  if (pace.half && pace.drawn.length > 2 && film.scale === 1 && pace.gpu < 4.5) { pace.half = false; fresh(1500); }
  if (pace.easy < 9) return; const dear = (level, low) => STOCKS[level].cost * Math.min(devicePixelRatio || 1, low ? 1 : level < 2 ? 1.5 : 2) ** 2, now = dear(film.level, pace.low);
  let best = -1; for (let l = film.level + !pace.low; l <= bestFilm(); l++) if (pace.gpu * dear(l) / now * .7 < 11) best = l; if (best >= 0) { stock(best, false, .75); fresh(1500); } // as rich as it can surely manage at three quarters of the sharpness
}
function fresh(rest) { Object.assign(pace, { rest, hard: 0, easy: 0, held: 0, sum: 0 }); pace.gaps.length = pace.drawn.length = 0; }
const paceKey = () => `${innerWidth}x${innerHeight}@${devicePixelRatio}`;
function keepPace() { try { localStorage.setItem('ringfall-pace', JSON.stringify({ at: paceKey(), level: film.level, scale: +film.scale.toFixed(2), half: pace.half, low: pace.low })); } catch { /* storage is off */ } }
addEventListener('pagehide', keepPace); document.addEventListener('visibilitychange', () => { if (document.hidden) keepPace(); });
let last = 0;
function tick(ms) {
  In.poll(); const dt = Math.min(.05, ms / 1000);
  if (G.mode === 'paused') { if (!G.still) { G.still = true; draw(0); } return; } // nothing moves: save the battery
  G.still = false; step(dt * G.slow); readouts(dt); draw(dt);
}
function loop(now) {
  requestAnimationFrame(loop); const gap = now - last; if (gap <= 0 || pace.half && gap < 12.4) return; last = now; if (ringfall.hold) return;
  // the time the browser hands out wobbles a little from frame to frame, but the screen doesn't: go by the screen's rhythm, and work off the difference bit by bit
  const beats = Math.round(gap / pace.every), even = beats * pace.every; let ms = gap; if (beats > 0 && beats < 4 && Math.abs(gap - even) < pace.every * .25) { pace.drift += gap - even; const back = clamp(pace.drift, -.4, .4); pace.drift -= back; ms = even + back; } else pace.drift = 0;
  watch(gap); tick(ms); if (G.mode !== 'paused' && ++pace.n % pace.look === 0) timeDrawing(); // in this order: changing the film wipes the picture, so it has to come before drawing
}

try { const saved = JSON.parse(localStorage.getItem('ringfall') || '{}'); Object.assign(settings, saved.settings); G.best = saved.best || 0; G.pick = clamp(Math.round(saved.pick) || 1, 1, PICKS); (saved.met || []).forEach(k => met.add(k)); } catch { /* storage is off: play without it */ }
if (G.best) $('best').textContent = `Your best: ${G.best.toLocaleString()}`; $('how').hidden = !!G.best; $('know').hidden = !G.best;
film.level = bestFilm(); film.scale = .85; try { const p = JSON.parse(localStorage.getItem('ringfall-pace') || '{}'); if (p.at === paceKey()) { film.level = clamp(p.level | 0, 0, bestFilm()); film.scale = clamp(p.scale * 1.04 || 1, leastScale(), 1); pace.half = !!p.half; pace.low = !!p.low; } } catch { /* storage is off */ } view.dpr = maxDpr(); $('filmRow').hidden = !HDR; frame(); setMood(moodOf(G.pick), moodOf(G.pick), 0); skyFor(G.pick, true); openSector(1); G.sector = G.pick; tone(); showSettings(); showPick();
for (let i = 0; i < 90; i++) step(1 / 30); // open mid-flight, not on an empty sky
const hot = window.claude?.hot, boot = d => { if (d?.sector && G.mode === 'title') { G.pick = Math.min(PICKS, d.sector); G.sector = G.pick; G.sky = moodOf(G.pick); G.skyT = 1; skyFor(G.pick); tone(); kept = d; showPick(); } };
hot?.snapshot?.(() => G.mode === 'fly' || G.mode === 'paused' ? { sector: G.sector, score: Math.round(G.score), shield: P.shield, guns: P.guns, racks: P.racks, spare: P.spare, wings: wings.length, arc: P.arc, ward: P.ward } : {});
window.ringfall = { G, P, In, view, settings, film, look: { gl, scene, cam, U, M, MOODS, STOCKS, SUNS, fresh, richer, wingmen, jets, burn, rockHerds, wedge, surfaces: { iceTex, plateTex, grainTex, }, pass, rings, nebula, NEBULAE, nova, lens, sky, belt, swarm, plain, ship, moonlet, setMood, watch, drew, pace }, audio, tick, step, draw, launch, go, choose, kit, path, hold: false, debug: { chores,  herds: { foe: foeHerds, gate: gateHerds, jump, hulk, boss }, burst, RGB, lights: () => lights, booms: () => booms, fx: dt => { stepFx(dt, 0); stepSmoke(dt, 0); for (const l of [sparks, shards, chunks, lights, smoke]) keep(l, alive); }, hurt, pause, salvo, dropNuke, roll, shock, chain, collect, luck, suit, might, WARD, ARC, GUNNERY, RACKS, zaps: () => zaps, shoot: (x, y, z, look = 0) => bolts.push({ x, y, z, vx: 0, vy: 0, vz: shotSpeed(look), t: 0, look, from: 'gunner', r: [.75, .6, 1.1][look] }), missiles: () => missiles, blast: () => blast, foes: () => foes, bolts: () => bolts, rocks: () => rocks, gates: () => gates, drops: () => drops, wings: () => wings, foe, pods, stingers, bastions, lancers, layers, hives, harvester, met, hit: hitFoe, arms: showArms, wing: addWing, clear: clearCourse, rock: rockAt, drop: (kind, x, y, z) => drops.push({ s: G.travel - z, x, y, z, kind, t: 0 }) } }; // for tinkering in the console
/* ask for all the shaders at once, so the graphics chip can build them side by side. Meanwhile the page stays awake: only when they're
   all there do we draw, and the picture fades in */
gl.compile(scene, cam); audio.prepare();
(function begin(n) {
  if (n < 900 && !gl.info.programs.every(p => p.isReady())) return setTimeout(begin, 16, n + 1);
  warm(); draw(0); document.body.classList.add('drawn'); $('launch').disabled = false; label('launch', 'Launch', G.pick);
  if (hot?.ready) hot.ready(boot); else boot(hot?.data); fresh(1200); requestAnimationFrame(loop);
})(0);
