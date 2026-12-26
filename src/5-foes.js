/* ==========================================================================
   ENEMIES
   KIN says what each kind is: size, strength (more in later sectors), points,
   how loud it dies, how strongly guns lock on (pull) and missiles choose it
   (care, lower is sooner), how fast it closes, and how often it leaves a pickup.
   BRAIN is what it does with its time.
   ========================================================================== */
const KIN = {
  dart: { r: 1.5, hp: 1, grow: .5, points: 120, bang: .9, drift: w => 24 + w * .62 },
  gunner: { r: 1.95, hp: 8, grow: 8, points: 300, bang: 1.5, care: 0, gift: .06 },
  mine: { r: 1.5, hp: 1, points: 80, bang: 1.7, pull: 3, care: 5, drift: w => w },
  pod: { r: 1.75, hp: 5, grow: 4, points: 150, bang: 1.3, pull: 8, care: 6, drift: w => w * .55, gift: 1 },
  stinger: { r: 1.4, hp: 8, grow: 8, points: 250, bang: 1.1, pull: 12, care: -.4, gift: .05 },
  bastion: { r: 3.9, hp: 100, grow: 75, points: 900, bang: 2.6, pull: 11, care: 0, gift: .6, heavy: 1 },
  lancer: { r: 2.3, hp: 24, grow: 18, points: 450, bang: 1.4, pull: 20, care: -.8, gift: .1 },
  layer: { r: 3, hp: 34, grow: 24, points: 500, bang: 2, pull: 16, care: 0, gift: .25 },
  hive: { r: 3.6, hp: 110, grow: 80, points: 900, bang: 2.6, care: 0, gift: .6, heavy: 1 },
  mite: { r: .8, hp: 1, points: 60, bang: .55, pull: 17, care: 2, drift: (w, f) => f.vz },
  claw: { r: 3.4, hp: 100, grow: 50, points: 1500, bang: 2.8, pull: 14, care: -1, heavy: 1, boss: 1 },
  boss: { r: 7.6, hp: 420, grow: 210, points: 10000, bang: 4, pull: 10, care: 1, heavy: 1, boss: 1 }
};
/* ----- going easy -----
   G.ease follows the shield: 0 while it's in good shape, about 1 when the ship is nearly lost. Everything that makes a fight
   hard reads it: enemies wait longer, come in smaller groups, shoot slower and wider, and fall sooner. It sets in fast
   and wears off slowly, so picking up a shield doesn't bring the whole fight back at once. */
const slack = k => 1 + k * G.ease, few = n => Math.max(1, Math.round(n * (1 - .26 * G.ease)));
const shotSpeed = look => [50, 78, 40][look] * (1 - .12 * G.ease);
function goEasy(dt, flying) {
  const care = clamp(1.9 - G.sector * .18, .4, 1.4), to = flying ? clamp((3.5 - P.shield) / 2.5, 0, 1) * care : 0; // most help in the first sectors, less and less further out, so a long run still gets hard
  G.ease += (to - G.ease) * Math.min(1, dt * (to > G.ease ? 1.6 : .2)); if (!flying || G.warp) return;
  if (P.shield < 1 && (P.quiet += dt) > 6) { P.shield = Math.min(1, P.shield + dt * .1); once('refill', Math.round(P.shield * 20), showShield); if (P.shield === 1) shieldUp(0, .6); } // the last bar slowly refills if you stay out of trouble
  // low, and no shield in sight: one turns up on the course. Each one in a sector takes longer to come than the last
  if (P.shield > 1 || drops.some(d => d.kind === 'shield' && !d.dead && d.z < 2)) P.need = 0; else if ((P.need += dt) > G.aid) { P.need = 0; G.aid = Math.min(60, G.aid * 1.6); const s = G.travel + 170, [x, y] = path(s); drops.push({ s, x, y, z: -170, kind: 'shield', t: 0 }); }
}
/* the first time you ever meet one, a line on how to beat it */
const WHO = {
  stinger: ['Stingers', 'Fast and hard to hit. Missiles are best'], bastion: ['Bastion', 'Use missiles, or shoot when it opens'], lancer: ['Lancer', 'A red line warns you of its beam. Move!'],
  layer: ['Minelayer', 'Get it before it fills the course'], hive: ['Hive', 'Shoot its drones, or roll to swat them']
}, met = new Set();
function meet(type) { if (met.has(type) || !WHO[type]) return; met.add(type); save(); later.push({ t: .5, go: () => G.mode === 'fly' && say(...WHO[type], 3000) }); }
/* enemies get tougher with every sector: gently as far as the tenth, which is about when your own upgrades run out, and steeply after that */
const tough = (k, n = G.sector) => (k.boss ? 1.12 : 1.09) ** clamp(n - 4, 0, 6) * 1.15 ** Math.max(0, n - 10);
const foe = (type, o) => { const k = KIN[type], f = { type, x: 0, y: 0, z: -330, vx: 0, vy: 0, t: 0, flash: 0, r: k.r, hp: Math.round((k.hp + (k.grow || 0) * (G.sector - 1)) * tough(k)), phase: rand(TAU), ...o }; f.full = f.hp; foes.push(f); return f; };
/* what an enemy leaves behind */
function spill(f) { const k = KIN[f.type]; if (!k.gift || rand() > k.gift) return; drops.push({ s: G.travel - f.z, x: clamp(f.x, -view.w, view.w), y: clamp(f.y, view.bottom + 1, view.top - 1), z: f.z, kind: f.has ? suit(f.has) : luck(), t: 0 }); }

/* ----- arrivals ----- */
function darts(n) {
  n = few(n + (G.sector / 3 | 0)); const flight = { left: n, all: n }, [cx, cy] = path(G.travel + 330), phase = rand(TAU);
  for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2; foe('dart', { flight, z: -330 - Math.abs(k) * 7, ox: clamp(cx, -view.w * .4, view.w * .4) + k * Math.min(2.7, view.w * 1.5 / n), oy: clamp(cy, -3, 4), phase: phase + k * .22 }); }
}
function gunners(n) {
  n = few(Math.min(7, n + (G.sector > 2) + (G.sector > 4) + (G.sector > 6)));
  for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1; foe('gunner', { x: side * (view.w + 24), y: rand(3, 9), z: -150 - i * 12, hold: -36 - i * 9, tx: side * view.w * .5, ty: rand(-2, 4), aim: 1.2 + i * .45, wait: 2.4 + i * .8, burst: 0 }); }
}
/* supply pods tumble past in a loose line. Shoot one open, or fly into it, to get what's inside */
function pods(list) { const [cx, cy] = path(G.travel + 200); list.forEach((has, i) => foe('pod', { has: suit(has), z: -300 - i * 34, bx: clamp(cx + (i % 2 ? 3.4 : -3.4) * (list.length > 1 ? 1 : .3), -view.w + 1, view.w - 1), by: clamp(cy + rand(-2, 2), -2.5, 4.5) })); }
function stingers(n) { meet('stinger'); n = few(Math.min(6, n + (G.sector > 4))); for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1; later.push({ t: i * .34, go: () => { foe('stinger', { x: side * (view.w * .7 + 2 + rand(1.5)), y: P.y + rand(-1, 3), z: 19, hold: -44 - i * 7, turn: 1, aim: 1.6 + i * .5, burst: 0, jink: 1 }); S.flyby(side, 5, .85); } }); } }
function bastions(n) { meet('bastion'); for (let i = 0; i < n; i++) foe('bastion', { x: (i - (n - 1) / 2) * 7, y: 6, z: -330, hold: -58 - i * 13, clock: 3.4 + i * 1.6, open: 0, wall: true }); }
function lancers(n) { meet('lancer'); n = few(Math.min(5, n + (G.sector > 5))); for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1; foe('lancer', { x: side * (view.w + 40), y: rand(4, 14), z: -190, hold: -118 - i * 13, state: 'move', clock: 1.5 + i * .85, tx: side * view.w * .7, ty: rand(0, 6), ax: 0, ay: 0 }); } }
function layers(n) { meet('layer'); for (let i = 0; i < n; i++) foe('layer', { side: i % 2 ? 1 : -1, x: (i % 2 ? 1 : -1) * (view.w + 30), y: 5, z: -130, hold: -66 - i * 14, passes: 0, clock: .5 }); }
function hives(n) { meet('hive'); for (let i = 0; i < n; i++) foe('hive', { x: (i ? -1 : 1) * 4, y: 12, z: -330, hold: -70 - i * 13, clock: 2.1 + i * 1.6 }); }
function mite(x, y, z, a, v = 13) { if (foes.length < 70) foe('mite', { x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 16 }); }

/* ----- shared moves ----- */
const glide = (f, dt, tx, ty, k = 3.2, c = 2.6, top = 19) => { f.vx = clamp(f.vx + ((tx - f.x) * k - f.vx * c) * dt, -top, top); f.vy = clamp(f.vy + ((ty - f.y) * k - f.vy * c) * dt, -top * .75, top * .75); f.x += f.vx * dt; f.y += f.vy * dt; };
/* boosting while invincible is a charge: you run down whatever was hanging back, and it's drawn into your path */
const charging = () => P.iron > 0 && P.boost > .5;
const reel = (f, dt) => { if (f.z < -48 || f.z > 6) return; const k = Math.min(1, dt * 2.6); f.x += (P.x - f.x) * k; f.y += (P.y - f.y) * k; };
const close = (f, dt, rate = 1.7) => { if (charging()) { f.z = Math.min(17, f.z + 80 * dt); reel(f, dt); } else f.z += (f.hold - f.z) * Math.min(1, dt * rate * (f.z > f.hold + 12 ? 1.7 : 1)); };
const eager = () => (G.sector === 1 ? 1.35 : 1.05 - .05 * Math.min(9, G.sector - 1)) * slack(.45); // they wait less between shots in later sectors
const over = (f, stay) => f.t > stay || G.jumpAt && G.travel > G.jumpAt - 200; // time to go
/* a shot aimed to arrive at x, y level with the ship. look: 0 ordinary, 1 small and quick, 2 big and slow */
function shootAt(f, x, y, look = 0, dz = 2.4, from = f.type) { const vz = shotSpeed(look), z = f.z + dz, t = -z / vz; if (t < .12) return; bolts.push({ x: f.x, y: f.y, z, vx: (x - f.x) / t, vy: (y - f.y) / t, vz, t: 0, look, from, r: [.75, .6, 1.1][look] }); light(f.x, f.y, z, [3, 1.8, 4.5][look], RGB.red, .12); (look === 2 ? S.heavy : S.foeShot)(sideOf(f.x), nearOf(f.z)); }
function foeFire(f, look = 0, spread = 0) { const t = -(f.z + 2.4) / shotSpeed(look); spread += .6 * G.ease; shootAt(f, P.x + P.vx * t * .35 + rand(-spread, spread), P.y + P.vy * t * .3 + rand(-spread, spread), look); }

const BRAIN = {
  mine(f, dt) { f.z = G.travel - f.s; if (f.to !== undefined) f.y += (f.to - f.y) * Math.min(1, dt * 3); if (f.z > -13 && Math.hypot(f.x - P.x, f.y - P.y) < 3.4 && !f.fuse) f.fuse = .22; if (f.fuse && (f.fuse -= dt) <= 0) wreck(f, true); return f.z < 14; },
  dart(f, dt, world) { const x = f.ox + Math.sin(f.t * 1.25 + f.phase) * Math.min(3.4, view.w * .34); f.vx = dt ? (x - f.x) / dt : 0; f.x = x; f.y = f.oy + Math.sin(f.t * 1.9 + f.phase) * 1.7; f.z += (24 + world * .62) * dt; if (f.z > 12 && !f.gone) { f.gone = 1; f.flight.all = 0; } return f.z < 14; },
  pod(f, dt, world) { f.x = f.bx + Math.sin(f.t * .9 + f.phase) * 1.3; f.y = f.by + Math.sin(f.t * 1.3 + f.phase) * .8; f.z += world * .55 * dt; return f.z < 14; },
  // hang back, drift around near the player, wind up, fire, and leave after a while
  gunner(f, dt) {
    const leaving = over(f, 15); if ((f.wait -= dt) < 0) { f.wait = rand(1.3, 2.6); f.tx = clamp(P.x + rand(-7, 7), -view.w, view.w); f.ty = clamp(P.y + rand(-3, 4.5), view.bottom + 1, view.top + 1); }
    glide(f, dt, leaving ? Math.sign(f.x || 1) * 60 : f.tx, leaving ? 30 : f.ty); close(f, dt);
    if (!leaving && G.mode === 'fly' && f.t > 1.4) {
      if (f.aim > .5 && f.aim - dt <= .5) S.charge(sideOf(f.x));
      if ((f.aim -= dt) <= 0) { f.aim = f.burst > 0 ? .19 : rand(1.4, 2.4) * eager(); f.burst = f.burst > 0 ? f.burst - 1 : Math.min(3, G.sector - 1); if (f.burst === 0 && f.aim < .2) f.aim = rand(1.7, 2.7) * eager(); foeFire(f); }
    }
    f.glow = f.aim < .5 ? 1 - f.aim * 2 : 0; return !(leaving && f.y > 24);
  },
  // come past you from behind, flip round to face you, weave, dodge whatever is aimed at them, spit short bursts, then race off
  stinger(f, dt) {
    if (!f.there) { f.z -= (46 + f.t * 62) * dt; f.y += (clamp(P.y + 2, -2, 5) - f.y) * dt; if (f.z < f.hold + 3) f.there = 1; return true; }
    if (over(f, 14)) { f.turn = Math.min(1, f.turn + dt * 3); f.z -= (20 + (f.run = (f.run || 0) + dt * 120)) * dt; f.y += dt * 4; return f.z > -350; }
    f.turn = Math.max(0, f.turn - dt * 2.6); close(f, dt, 2); f.jink -= dt; f.dash = Math.max(0, (f.dash || 0) - dt);
    if (f.jink < 0 && (G.lock === f || shots.some(b => Math.abs(b.z - f.z) < 24 && Math.hypot(b.x - f.x, b.y - f.y) < 3))) { f.jink = rand(.9, 1.7); f.dash = .28; f.way = (f.x > P.x ? -1 : 1) * (rand() < .7 ? 1 : -1); }
    if (f.dash > 0) { f.vx = f.way * 30; f.x = clamp(f.x + f.vx * dt, -view.w - 5, view.w + 5); f.flip = f.way * TAU * (1 - f.dash / .28); } else { f.flip = 0; glide(f, dt, P.x * .6 + Math.sin(f.t * 1.9 + f.phase) * view.w * .75, clamp(P.y * .6 + 1.4 + Math.cos(f.t * 2.4 + f.phase) * 2.8, view.bottom + 1, view.top), 9, 4, 27); }
    if (G.mode === 'fly' && f.turn === 0 && (f.aim -= dt) <= 0) { if (f.burst > 0) { f.burst--; f.aim = f.burst ? .1 : rand(1.5, 2.5) * eager(); foeFire(f, 1, .5); } else { f.burst = 2 + (G.sector > 1) + (G.sector > 3); f.aim = .02; } }
    return true;
  },
  // slow, sealed in armour that only opens to shoot: rows, columns and rings of heavy shot with room to slip past
  bastion(f, dt) {
    const leaving = over(f, 30); glide(f, dt, leaving ? f.x : Math.sin(f.t * .35 + f.phase) * view.w * .5, leaving ? 40 : 2.4 + Math.sin(f.t * .5) * 1.2, 1.1, 1.5, leaving ? 16 : 5); close(f, dt, 1.1); f.clock -= dt;
    if (f.clock <= 0) { if (f.want) { f.want = 0; f.clock = Math.max(1.7, 2.9 - G.sector * .15) * slack(.35); } else if (!leaving) { f.want = 1; f.clock = 2.9; f.volley = 0; S.charge(sideOf(f.x)); } }
    f.open = clamp((f.open || 0) + (f.want ? 1 : -1) * dt * 2.6, 0, 1); f.wall = f.open < .4; f.glow = f.want ? 1 : 0;
    if (f.want && G.mode === 'fly' && f.volley < (G.ease > .6 ? 2 : 3) && f.clock < 2.2 - f.volley * .62) {
      const px = P.x + P.vx * .3, py = P.y + P.vy * .3, n = f.volley++, gap = 2.9; jolt(.12);
      if (n === 0) for (let i = -2; i <= 2; i++) shootAt(f, px + i * gap, py, 2); else if (n === 1) for (let i = -2; i <= 2; i++) shootAt(f, px, py + i * gap, 2); else for (let i = 0, a = rand(TAU); i < 7; i++) shootAt(f, px + Math.cos(a + i / 7 * TAU) * 3.7, py + Math.sin(a + i / 7 * TAU) * 3.7, 2);
    }
    return !(leaving && f.y > 26);
  },
  // far away, one long barrel. The line shows where the beam will go: it follows you, stops, and then it fires
  lancer(f, dt) {
    const leaving = over(f, 26) && f.state === 'move', live = G.mode === 'fly'; f.clock -= dt; glide(f, dt, leaving ? Math.sign(f.x || 1) * 70 : f.tx, leaving ? 34 : f.ty, 5, 4, 26); close(f, dt); const k = Math.min(1, dt * 5.5); if (f.z > -20 && f.state !== 'move') { f.state = 'move'; f.clock = 1; } // too close to use that barrel
    if (f.state === 'move') { f.ax += (P.x - f.ax) * k; f.ay += (P.y - f.ay) * k; if (f.clock <= 0 && live && !leaving) { f.state = 'aim'; f.clock = 1.25; S.lanceCharge(sideOf(f.x)); } }
    else if (f.state === 'aim') { f.ax += (P.x - f.ax) * k; f.ay += (P.y - f.ay) * k; if (f.clock <= 0) { f.state = 'set'; f.clock = .3; } }
    else if (f.state === 'set') { if (f.clock <= 0) { f.state = 'fire'; f.clock = .42; S.lanceShot(sideOf(f.ax)); jolt(.35); light(f.x, f.y, f.z + 6, 9, RGB.red, .3, 2, 0); } }
    else { if (f.clock > .14 && live && scorched(f.ax, f.ay)) hurt(f.ax, 'lancer'); if (f.clock <= 0) { f.state = 'move'; f.clock = (rand(1.1, 2) - Math.min(.5, G.sector * .06)) * slack(.5); f.tx = clamp(P.x + rand(-1, 1) * view.w * 1.5, -view.w * 1.4, view.w * 1.4); f.ty = rand(-1, 8); } }
    f.glow = f.state === 'aim' ? 1 - f.clock / 1.25 : f.state === 'move' ? 0 : 1; return !(leaving && f.y > 26);
  },
  // crosses in front of you, seeding mines that sink to different heights
  layer(f, dt) {
    const leaving = f.passes > 2 || over(f, 99); f.x -= f.side * (leaving ? 24 : 13.5) * dt; f.vx = -f.side * 13.5; f.y += ((leaving ? 26 : 4.6 + Math.sin(f.t * 1.4) * 1.3) - f.y) * dt * 1.5; close(f, dt, 1.4);
    if (!leaving && Math.abs(f.x) < view.w + 1 && (f.clock -= dt) <= 0) { f.clock = clamp(.5 - G.sector * .025, .3, .5) * roomy() * slack(.3); foe('mine', { s: G.travel - f.z, x: f.x, y: f.y - 1.4, z: f.z, to: rand(view.bottom + .5, view.top - .5), t: rand(9) }); S.chip(sideOf(f.x), nearOf(f.z)); }
    if (Math.abs(f.x) > view.w + 20 && f.x * -f.side > 0) { f.side *= -1; f.passes++; f.y = 9; } return !(leaving && f.y > 22);
  },
  // sits far back and lets out drones
  hive(f, dt) {
    const leaving = over(f, 32); glide(f, dt, leaving ? f.x : Math.sin(f.t * .42 + f.phase) * view.w * .7, leaving ? 40 : 3.6 + Math.sin(f.t * .7) * 1.4, 1.3, 1.6, leaving ? 16 : 6); close(f, dt, 1.1); f.clock -= dt; f.glow = clamp(1 - f.clock, 0, 1);
    if (f.clock <= 0 && !leaving && G.mode === 'fly') { f.clock = 3.7 * slack(.35); const n = few(3 + Math.min(4, G.sector >> 1)); S.mites(sideOf(f.x), nearOf(f.z)); for (let i = 0; i < n; i++) later.push({ t: i * .11, go: () => f.dead || mite(f.x, f.y, f.z + 2.5, i / n * TAU + f.t) }); }
    return !(leaving && f.y > 26);
  },
  // spread out, then come for you. They turn wide, so a late sidestep loses them
  mite(f, dt) {
    if (f.t > .55) { const dx = P.x - f.x, dy = P.y - f.y, dz = -f.z, d = Math.hypot(dx, dy, dz) || 1, V = (30 + Math.min(12, f.t * 5)) * (1 - .1 * G.ease), k = Math.min(1, dt * (f.z < -10 ? 3.2 : .8)); f.vx += (dx / d * V - f.vx) * k; f.vy += (dy / d * V - f.vy) * k; f.vz += (Math.max(.5, dz / d) * V - f.vz) * k; f.x += Math.sin(f.t * 9 + f.phase) * 2.2 * dt; f.y += Math.cos(f.t * 8 + f.phase) * 2.2 * dt; }
    f.x += f.vx * dt; f.y = Math.max(FLOOR + .6, f.y + f.vy * dt); f.z += f.vz * dt;
    if (P.spinT > 0 && f.z > -5 && Math.hypot(f.x - P.x, f.y - P.y) < 3.6) { wreck(f); S.deflect(sideOf(f.x)); } return f.z < 12;
  },
  claw(f, dt) { // carried round by the boss, but it does its own shooting
    const b = f.boss, a = b.turn + f.i * TAU / 3, R = 8.6 * (.9 + .1 * Math.sin(b.t * 1.1 + f.i)); f.lx = Math.cos(a) * R; f.ly = Math.sin(a) * R; const x = b.x + f.lx * boss.size, y = b.y + f.ly * boss.size; f.vx = dt ? (x - f.x) / dt : 0; f.x = x; f.y = y; f.z = b.z + 2; f.glow = f.shoot > 0 ? 1 : 0;
    if (f.shoot > 0 && (f.aim = (f.aim || 0) - dt) <= 0 && G.mode === 'fly') { f.shoot--; f.aim = .17; foeFire(f); } return !b.dead;
  },
  boss: (f, dt) => bossStep(f, dt)
};
const scorched = (x, y) => Math.hypot(Math.max(0, Math.abs(x - P.x) - .85), y - P.y) < .8; // is the ship in a beam that crosses here?
function foeStep(f, dt, world) { f.t += dt; f.flash = Math.max(0, f.flash - dt * 7); return BRAIN[f.type](f, dt, world); }

/* ----- the boss: the Harvester, at the end of every second sector -----
   First its three claws, which shoot while they circle. With the claws gone the
   shutters over its core open, and it gets angry. */
function harvester() {
  const b = foe('boss', { x: 0, y: 26, z: -330, hold: view.w > 8 ? -68 : -84, clock: 4.4, open: 0, sealed: true, turn: 0, mood: 0, ray: null }); b.claws = [0, 1, 2].map(i => foe('claw', { boss: b, i })); b.whole = b.hp + b.claws.reduce((n, c) => n + c.hp, 0); G.boss = b;
  S.siren(); buzz(200, 120, 200, 120, 300); jolt(.5); say('The Harvester', 'Break its three claws to open the core', 3200);
}
const bossLeft = b => (Math.max(0, b.hp) + b.claws.reduce((n, c) => n + (c.dead ? 0 : Math.max(0, c.hp)), 0)) / b.whole;
function bossStep(b, dt) {
  if (b.dying !== undefined) return bossEnd(b, dt);
  const left = b.claws.filter(c => !c.dead).length, rage = !left && b.hp < b.full * .45; b.turn += dt * (.32 + (3 - left) * .22);
  glide(b, dt, Math.sin(b.t * .42) * view.w * (left ? .45 : .8), 2.6 + Math.sin(b.t * .67) * 1.7, 1.2, 1.7, 7); b.kick = Math.max(0, (b.kick || 0) - dt);
  if (b.kick > 0) b.z = Math.max(b.hold, b.z - 62 * dt); else if (charging()) { b.z = Math.min(-5, b.z + 64 * dt); reel(b, dt); } else b.z += (b.hold - b.z) * Math.min(1, dt * (b.z > b.hold + 8 ? 2.6 : .9)); // rammed, it reels back; let up and it returns to its distance
  if (!left && b.sealed) { b.sealed = false; b.clock = 2.2; b.ray = null; S.rack(); jolt(.8); say('Core open', 'Hit it with everything', 1800); } b.open = clamp(b.open + (b.sealed ? -1 : 1) * dt * 1.4, 0, 1);
  if (b.ray) { // a beam that hunts you, a little slower than you can fly
    const r = b.ray, live = r.t > .95; r.t += dt; const dx = P.x - r.x, dy = P.y - r.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d, (live ? (3.9 + Math.min(8, G.sector) * .35) * (1 - .18 * G.ease) : 16) * dt); r.x += dx / d * v; r.y += dy / d * v; if (r.t > .95 && !live) { S.lanceShot(sideOf(r.x)); jolt(.5); }
    if (live && G.mode === 'fly' && r.t < 3.8 && P.safe <= 0 && scorched(r.x, r.y)) { hurt(r.x, 'boss ray'); r.t = 3.9; } if (live) { jolt(.12); if (rand() < .5) spray(r.x, r.y, -1, RGB.coral, 2); } if (r.t > 4.2) b.ray = null;
  }
  if (G.mode !== 'fly' || (b.clock -= dt) > 0) return true;
  const moves = left ? ['claws', 'ice', 'claws', 'ring', 'mites'] : ['ray', 'ring', 'ice', 'fan', 'mites'], move = moves[b.mood++ % moves.length]; const lvl = Math.min(4, G.sector / 2); b.clock = (left ? 3.4 : 3.1) * (rage ? .74 : 1) * slack(.25) - lvl * .3;
  if (move === 'claws') b.claws.forEach((c, i) => { if (!c.dead) { c.shoot = few(3 + (G.sector > 3)); c.aim = i * .3; S.charge(sideOf(c.x)); } });
  if (move === 'ice') { S.heavy(sideOf(b.x), .8); for (let i = 0; i < 4 + lvl; i++) later.push({ t: i * .2, go: () => { if (b.dead) return; const t = -b.z / Math.max(30, G.speed), r = i % 3 ? rand(.9, 1.3) : rand(1.6, 2); rockAt(G.travel - b.z - 3, b.x, b.y, r, i % 3 ? 0 : 1, { vx: (P.x + rand(-2.6, 2.6) - b.x) / t, vy: (P.y + rand(-2.2, 2.2) - b.y) / t, near: 1, by: 'boss ice' }); S.shatter(1, sideOf(b.x), .6); } }); } // it spits out what it was chewing
  if (move === 'ring') { const px = P.x, py = P.y, hole = rand(TAU); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; if (Math.cos(a - hole) > (lvl < 2 ? .4 : .62) - .2 * G.ease) continue; shootAt(b, px + Math.cos(a) * 3.4, py + Math.sin(a) * 3.4, 2, 7, 'boss ring'); } later.push({ t: .35, go: () => b.dead || shootAt(b, px, py, 2, 7, 'boss ring') }); } // boxed in, with one way out
  if (move === 'fan') for (let j = 0; j < few(1 + Math.min(2, lvl)); j++) later.push({ t: j * .42, go: () => { if (b.dead) return; const px = P.x, py = P.y, up = j % 2; for (let i = -2; i <= 2; i++) shootAt(b, px + (up ? 0 : i * 2.9), py + (up ? i * 2.9 : 0), 2, 7, 'boss fan'); } });
  if (move === 'mites') { S.mites(0, .7); for (let i = 0, n = few(4 + Math.min(4, G.sector >> 1)); i < n; i++) later.push({ t: i * .1, go: () => b.dead || mite(b.x, b.y, b.z + 7, i / n * TAU, 22) }); }
  if (move === 'ray') { b.ray = { x: P.x + (P.x > 0 ? -5 : 5), y: P.y, t: 0 }; b.clock += 2.4; S.lanceCharge(sideOf(b.x)); }
  return true;
}
/* it comes apart in time with its sound, then goes up like a nuke and leaves you three pickups */
function bossEnd(b, dt) {
  const was = b.dying; b.dying += dt; b.y -= dt * 1.6; b.flash = .25 + .35 * Math.abs(Math.sin(b.dying * 31)); jolt(.45);
  for (const at of [.02, .3, .52, .86, 1.06, 1.32]) if (was < at && b.dying >= at) { burst(b.x + rand(-9, 9), b.y + rand(-8, 9), b.z + 7, 4.4, RGB.coral, true); light(b.x + rand(-6, 6), b.y + rand(-6, 6), b.z + 7, 22, RGB.gold, .4, 2); }
  if (b.dying < 1.8) return true;
  b.dead = 1; G.boss = null; G.bossDue = false; G.slow = .2; flash('cream', .8, 260); buzz(380, 30, 120, 40, 80); for (let i = 0; i < 4; i++) burst(b.x + rand(-5, 5), b.y + rand(-4, 4), b.z + 3, 4, i % 2 ? RGB.gold : RGB.coral, true, [rand(-30, 30), rand(-10, 40), 40]);
  if (!blast) blast = { t: 0, x: b.x, y: FLOOR + 9, z: -150, R: 0, count: 0, tally: 0, told: true, quiet: true, seed: rand(), smoke: trail(.1, .1, .1, 0, RGB.gold, RGB.smoke) };
  const pts = KIN.boss.points * G.sector / 2 * chainMult(); G.score += pts; G.stats.kills++; later.push({ t: 1.3, go: () => { say('Harvester destroyed', `+${pts.toLocaleString()}`, 2400); S.record(); } });
  [luck(), P.guns <= P.racks ? 'guns' : 'missiles', P.shield < 4 ? 'shield' : 'cell'].forEach((k, i) => { const [x, y] = path(G.travel + 150 + i * 26); drops.push({ s: G.travel + 150 + i * 26, x, y, z: -150, kind: suit(k), t: 0 }); });
  return false;
}

/* ----- how they look ----- */
function showFoe(f, t) {
  const H = foeHerds, bar = (y, w) => bars.put(f.x, f.y + y, f.z, w, clamp(f.hp / f.full, 0, 1), .95), nozzle = (x, y, z, size) => glow(f.x + x, f.y + y, f.z + z, size, 0, RGB.coral, .8);
  switch (f.type) {
    case 'dart': H.dart.put(f.x, f.y, f.z, 1.15, .1, clamp(f.vx * .03, -.4, .4), clamp(f.vx * .07, -.9, .9), null, f.flash); glow(f.x, f.y, f.z - 1.4, 1.7, 0, RGB.coral, .55); break;
    case 'gunner': H.gunner.put(f.x, f.y, f.z, 1.35, clamp(f.vy * .02, -.4, .4), 0, clamp(f.vx * .035, -.6, .6), null, f.flash); if (f.glow) glow(f.x, f.y, f.z + 1.7, .8 + f.glow * 2.6, 2, RGB.red, f.glow); if (f.hp < f.full && f.full > 14) bar(2.9, 1.7); break;
    case 'mine': { const p = .5 + .5 * Math.sin(f.t * 7); H.mine.put(f.x, f.y + Math.sin(f.t) * .3, f.z, 1.25, f.t * .4, f.t * .6, 0, null, f.fuse ? .8 : 0); glow(f.x, f.y, f.z, 2.6 + p * .5, 0, RGB.red, .25 + p * .3); break; }
    case 'pod': { const c = pickups[f.has].light, p = .7 + .3 * Math.sin(f.t * 5); H.pod.put(f.x, f.y, f.z, 1.15, Math.sin(f.t * .7) * .2, .5 + Math.sin(f.t * .5) * .5, f.t * .6, null, f.flash); glow(f.x, f.y, f.z, 4.2 * p, 0, c, .75); glow(f.x, f.y, f.z, 3.4, 1, c, .35); break; }
    case 'stinger': { const yaw = f.turn * Math.PI, s = 1.5; H.stinger.put(f.x, f.y, f.z, s, clamp(f.vy * .025, -.4, .4), yaw - clamp(f.vx * .02, -.4, .4), clamp(f.vx * .045, -1, 1) * (f.turn > .5 ? -1 : 1) + (f.flip || 0), null, f.flash); const back = f.turn > .5 ? 2.4 : -2.4; for (const x of [-.5, .5]) glow(f.x + x, f.y, f.z + back, f.turn > .5 ? 1.5 : .8, 0, RGB.gold, .9); if (f.turn > .5) streak(f.x, f.y, f.z + 2.4, 0, 0, 6, RGB.coral, .8, .4, .8); if (f.burst > 0) glow(f.x, f.y, f.z + 3, 1.6, 2, RGB.red, 1); break; }
    case 'bastion': { const o = easeOut(f.open), s = 1.35; H.bastion.put(f.x, f.y, f.z, s, 0, 0, clamp(f.vx * .02, -.2, .2), null, f.flash * .4); H.plate.put(f.x, f.y + o * 2.3, f.z + o * .3, s, -o * .85, 0, 0, null, f.flash * .3); H.plate.put(f.x, f.y - o * 2.3, f.z + o * .3, s, o * .85, 0, Math.PI, null, f.flash * .3); if (o > .1) { glow(f.x, f.y, f.z + 2.2, 2.9 * o + Math.sin(t * 20) * .3, 0, RGB.red, o); glow(f.x, f.y, f.z + 2.6, 4 * o, 2, RGB.coral, o * .8); } bar(o * 1.6 + 4.6, 3.4); break; }
    case 'lancer': {
      const mz = f.z + 7.9, q = (14 - mz) / -mz, dx = f.ax - f.x, dy = f.ay - f.y, sx = f.x + dx * 7.9 / -f.z, sy = f.y + dy * 7.9 / -f.z, ex = sx + (f.ax - sx) * q, ey = sy + (f.ay - sy) * q; H.lancer.aim(f.x, f.y, f.z, 1.6, -dx, -dy, f.z, f.t * .5, f.flash); if (f.glow) glow(sx, sy, mz, .8 + f.glow * 2.4, 2, RGB.red, f.glow);
      if (f.state === 'aim') { beams.put(sx, sy, mz, ex, ey, 14, ...RGB.red, .3 + .45 * f.glow, .07, .3); glow(f.ax, f.ay, -1.5, 2.6 - f.glow * 1.1, 3, RGB.red, .85); } if (f.state === 'set') { const on = Math.sin(t * 60) > 0; beams.put(sx, sy, mz, ex, ey, 14, ...(on ? RGB.cream : RGB.red), 1, .11, .3); glow(f.ax, f.ay, -1.5, 1.5, 3, on ? RGB.cream : RGB.red, 1); }
      if (f.state === 'fire') { const k = smooth(0, .16, f.clock) * (.85 + .15 * Math.sin(t * 90)); beams.put(sx, sy, mz, ex, ey, 14, ...RGB.red, k, 1.15 * k, 1); glow(sx, sy, mz, 6 * k, 0, RGB.red, k); glow(f.ax, f.ay, -.5, 3 * k, 0, RGB.coral, .5 * k); } if (f.hp < f.full) bar(4, 2.4); break; }
    case 'layer': { const way = f.vx > 0 ? 1 : -1; H.layer.put(f.x, f.y, f.z, 1.42, 0, way * 1.35, 0, null, f.flash); glow(f.x - way * 4.5, f.y, f.z, 2.5, 0, RGB.coral, .9); streak(f.x - way * 4.3, f.y, f.z, -way * 6, 0, 0, RGB.coral, .7, .45, .8); if (f.hp < f.full) bar(3.2, 2.6); break; }
    case 'hive': H.hive.put(f.x, f.y, f.z, 1.36, Math.sin(f.t * .5) * .12, Math.sin(f.t * .4) * .25, f.t * .25, null, f.flash * .4); glow(f.x, f.y, f.z + 3, 3.4 + f.glow * 2.8, 0, RGB.gold, .3 + .5 * f.glow); bar(5.4, 3.2); break;
    case 'mite': H.mite.aim(f.x, f.y, f.z, 1.45, -f.vx, -f.vy, -f.vz, f.t * 5); glow(f.x, f.y, f.z, 1.15, 0, RGB.gold, .7); break;
    case 'claw': H.claw.put(f.x, f.y, f.z, 1.7, clamp((f.y - P.y) * .012, -.3, .3), clamp((P.x - f.x) * .012, -.3, .3), f.boss.turn * 1.6 + f.i, null, f.flash * .45); glow(f.x, f.y, f.z + 2.4, 2.4 + f.glow * 3.4, f.glow ? 2 : 0, RGB.red, .5 + .5 * f.glow); bar(5, 3); break;
    case 'boss': {
      boss.visible = true; boss.position.set(f.x, f.y, f.z); boss.rotation.set(Math.sin(f.t * .5) * .05, Math.sin(f.t * .42) * -.12, Math.sin(f.t * .3) * .06 + (f.dying || 0) * .1); boss.flex(easeOut(f.open), f.claws.map(c => c.dead ? null : [c.lx, c.ly]), Math.min(.8, f.flash * (f.dying === undefined ? .28 : .9))); glow(f.x, f.y, f.z + 7, (3 + 4.4 * f.open) * (1 + .1 * Math.sin(t * 11)), 0, RGB.red, .4 + .5 * f.open); shadows.put(f.x, 0, f.z, 13, .4);
      if (f.ray) { const r = f.ray, live = r.t > .95, k = live ? smooth(4.2, 3.9, r.t) : r.t / .95, z0 = f.z + 6.6, q = (14 - z0) / -z0, ex = f.x + (r.x - f.x) * q, ey = f.y + (r.y - f.y) * q; beams.put(f.x, f.y, z0, ex, ey, 14, ...RGB.red, live ? k : .3 + .4 * k, live ? 1.5 * k : .09, live ? 1 : .3); glow(r.x, r.y, -1, live ? 3.2 : 3.4 - k * 1.6, live ? 0 : 3, live ? RGB.coral : RGB.red, live ? .6 * k : .9); if (live) glow(f.x, f.y, z0, 9 * k, 2, RGB.coral, k); }
      if (f.dying !== undefined) glow(f.x, f.y, f.z + 8, 12 + f.dying * 13, 0, RGB.gold, .5 + .4 * Math.sin(t * 40)); return; }
  }
  shadows.put(f.x, 0, f.z, f.r * 1.3, .3);
}

/* ----- damage ----- */
const sideOf = x => clamp((x - P.x * .4) / (view.w * .8), -1, 1);
const chainMult = () => Math.min(8, 1 + (G.chain >> 1));
function award(points, x, y, z, label) { const m = chainMult() * (P.boosting ? 2 : 1), v = points * m; G.score += v; if (label !== 0) pop(label ? `${label} +${v}` : `+${v}`, x, y, z); }
function breakRock(o, scored) {
  o.dead = 1; const c = rockTone(o), pan = sideOf(o.x);
  burst(o.x, o.y, o.z, o.r, c); S.shatter(o.kind + 1, pan, nearOf(o.z)); if (o.kind) S.boom(o.kind * .5, pan, nearOf(o.z) * .8);
  if (scored) { G.stats.kills++; award([25, 60, 200][o.kind], o.x, o.y, o.z, o.kind === 2 ? undefined : 0); P.fuel = Math.min(1, P.fuel + .015); hurry(.002); }
  if (o.kind && !o.decor) for (let i = 0, n = o.kind === 2 ? 4 : 2; i < n; i++) { const a = rand(TAU), v = rand(2.5, 5.5); rockAt(o.s + rand(-1.5, 1.5), o.x + Math.cos(a) * o.r * .5, o.y + Math.sin(a) * o.r * .5, o.kind === 2 && i < 2 ? rand(1.3, 1.6) : rand(.55, .9), o.kind === 2 && i < 2 ? 1 : 0, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, warm: o.warm, near: 1 }); }
}
function wreck(f, selfMade) {
  if (f.dead) return; if (f.type === 'boss') { if (f.dying === undefined) { f.dying = 0; f.ray = null; bolts.length = 0; for (const o of foes) if (o.type === 'mite') wreck(o, true); S.bossDown(); G.slow = .3; } return; }
  f.dead = 1; const pan = sideOf(f.x), k = KIN[f.type], big = k.bang;
  const face = f.z > -24; burst(f.x, f.y, f.z, face ? Math.min(1.1, big * .7) : big * 1.6, RGB.coral, true); jolt(f.z > -40 ? .22 * big : .08); // small when it's in your face, or you'd see nothing else
  if (f.type === 'mine') {
    S.boom(1.3, pan, nearOf(f.z)); light(f.x, f.y, f.z, 9, RGB.coral, .5, 1);
    for (const o of rocks) if (!o.decor && !o.dead && Math.hypot(o.x - f.x, o.y - f.y, o.z - f.z) < 8 + o.r) { o.hp -= 4; if (o.hp <= 0) later.push({ t: rand(.05, .16), go: () => o.dead || breakRock(o, !selfMade) }); }
    for (const e of foes) if (e !== f && !e.dead && Math.hypot(e.x - f.x, e.y - f.y, e.z - f.z) < 10) later.push({ t: rand(.08, .2), go: () => hitFoe(e, 6) });
    if (Math.hypot(f.x - P.x, f.y - P.y, f.z * .5) < 4.4) hurt(f.x, 'mine');
  } else if (f.type === 'mite') S.boom(.3, pan, nearOf(f.z) * .7); else S.foeDown(pan, nearOf(f.z));
  if (k.heavy && face) S.boom(1.4, pan); else if (k.heavy) { S.boom(1.4, pan, nearOf(f.z)); light(f.x, f.y, f.z, f.r * 4, RGB.gold, .5, 1); light(f.x, f.y, f.z, f.r * 4, RGB.cream, .25, 2); for (let i = 0; i < 3; i++) later.push({ t: .1 + i * .13, go: () => burst(f.x + rand(-2.5, 2.5), f.y + rand(-2, 2), f.z + rand(-2, 2), 2.4, RGB.coral, true) }); buzz(40); }
  if (f.type === 'claw') { const left = f.boss.claws.filter(c => !c.dead).length; if (left) say('', left === 1 ? 'One claw left' : `${left} claws left`, 1300); }
  spill(f); if (selfMade) return;
  G.stats.kills++; award(k.points, f.x, f.y, f.z); P.fuel = Math.min(1, P.fuel + .06); hurry(f.type === 'mite' ? .003 : .012);
  if (f.flight && --f.flight.left === 0 && f.flight.all) { G.score += 500 * chainMult(); later.push({ t: .25, go: () => { say('', `Whole flight down, +${500 * chainMult()}`, 1500); S.multiplier(5); } }); }
}
/* returns true if that finished it. how: bolt, beam, arc, ward, missile, nuke or ram */
function hitFoe(f, n, how, by) {
  if (f.dead) return true; if (f.sealed || f.dying !== undefined || f.wall && how !== 'missile' && how !== 'nuke') { // armour: guns glance off, though plasma and beams wear it down a little
    n *= f.sealed || f.dying !== undefined ? 0 : how === 'arc' ? .6 : how === 'beam' ? .3 : by?.look === 2 ? .3 : .06; if (how !== 'arc' && (how !== 'beam' || rand() < .12)) S.clank(sideOf(f.x), nearOf(f.z)); if (by && how === 'bolt') { spray(by.x, by.y, f.z + f.r, RGB.cream, 3); light(by.x, by.y, f.z + f.r, 1.6, RGB.gold, .1, 2); } if (!n) return false;
  } else f.flash = 1;
  if (how !== 'ram') n *= slack(.15); f.hp -= n; if (f.hp > 0) return false; wreck(f); return true;
}
/* why: what did it, for the end screen */
const CULPRIT = { ice: 'Ice', dart: 'A raider', gunner: 'A gunner', mine: 'A mine', stinger: 'A stinger', bastion: 'A bastion', lancer: 'A lancer', layer: 'A minelayer', hive: 'A hive', mite: 'A hive drone', claw: 'The Harvester', boss: 'The Harvester' };
/* while you're invincible everything glances off */
function repel(x) { if (G.time - (P.rang || 0) < .2) return; P.rang = G.time; shieldUp(x - P.x, .3); S.deflect(sideOf(x)); jolt(.15); }
/* the charge connects. Anything but the boss is scrap; the boss loses a big piece and is thrown back */
function smash(f) {
  const k = KIN[f.type], way = [(f.x - P.x) * 6 + P.vx * .4, (f.y - P.y) * 6 + 12, -70], big = Math.min(3, k.bang);
  S.smash(sideOf(f.x)); light(f.x, f.y, -3, 2.4 + big * .7, RGB.cream, .1, 2); light(f.x, f.y, -3, 2 + big * .7, prism(G.time), .28, 1); // a short flash: it's right in front of you, so scrap does the talking
  for (let i = 0; i < 6 + big * 7 && shards.length < 150; i++) { const a = rand(TAU), v = rand(7, 24), q = rand(); shards.push({ x: f.x + Math.cos(a) * f.r * .5, y: f.y + Math.sin(a) * f.r * .5, z: rand(-5, -2), vx: Math.cos(a) * v + way[0], vy: Math.sin(a) * v + way[1] * .6, vz: rand(-95, -52), rx: rand(TAU), ry: rand(TAU), w: rand(4, 13), size: rand(.18, .34) * (1 + big * .45), life: rand(.8, 1.7), c: q < .4 ? RGB.dark : q < .7 ? RGB.smoke : q < .9 ? RGB.rust : RGB.gold }); }
  if (!k.boss) { if (f.type !== 'dart' && f.type !== 'mite' && f.type !== 'mine') { G.slow = Math.min(G.slow, .38); jolt(.6); buzz(45); } else jolt(.3); wreck(f); return; }
  const b = f.boss || f; if (b.kick > 0 || b.dying !== undefined) return; b.kick = .62; G.slow = .3; jolt(1); buzz(90, 30, 40); S.boom(1.6, sideOf(b.x)); const T = f.type === 'claw' ? f : b.claws.find(c => !c.dead) || b; T.flash = 1; hitFoe(T, 70 + 15 * G.sector, 'ram');
}
function hurt(x, why) {
  if (P.iron > 0 && G.mode === 'fly' && !G.warp) return repel(x);
  if (P.safe > 0 || G.mode !== 'fly' || G.warp) return; G.why = why; if (wings.length) return loseWing(x);
  // with plenty of shield a hit costs a bar. Once you're down to two (only the last one, in far sectors) it costs half, and you get longer to recover
  const was = P.shield, half = was <= (G.sector < 7 ? 2 : 1); P.shield = Math.max(0, was - (half ? .5 : 1)); P.safe = 1.6 + .8 * G.ease; P.quiet = 0; G.chain = 0; P.tx = clamp(P.tx + Math.sign(P.x - x || 1) * 2.5, -view.w, view.w); G.slow = .25;
  shieldUp(x - P.x); flash('coral', half ? .3 : .4); jolt(half ? .7 : .9); S.hurt(sideOf(x)); buzz(60); burst(P.x, P.y, -.5, .8, RGB.mint, true); showShield(); showChain();
  if (P.shield <= 0) return crash();
  if (P.shield <= 1) { if (was > 1) say('', 'Shield almost gone', 1500); for (const t of [.6, 1.2, 1.8]) later.push({ t, go: () => G.mode === 'fly' && P.shield <= 1 && S.alarm() }); }
}
const shieldUp = (dx, sec = 0) => { const u = ship.bubble.material.uniforms; u.uHit.value.set(clamp(dx * .5, -1.4, 1.4), .15, -1); u.uSince.value = 0; if (sec) { P.aura = sec; u.uOn.value = Math.max(u.uOn.value, .5); } };
function crash() {
  G.mode = 'dead'; G.deadT = 0; G.slow = .3; P.boosting = false; ship.visible = false; $('pauseBtn').hidden = true;
  for (let i = 0; i < 3; i++) later.push({ t: i * .22, go: () => { burst(P.x + rand(-1.5, 1.5), P.y + rand(-1, 1), rand(-1, 1), 2 + i * .5, i ? RGB.coral : RGB.gold, true); jolt(.7); } });
  flash('cream', .5); S.crash(); buzz(90, 60, 160);
}

