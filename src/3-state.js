/* ==========================================================================
   GAME
   The course is laid out along one number, `travel`, the distance flown.
   Anything fixed to the course stores its own distance `s`, and its z is
   simply travel - s: far ahead is negative, zero is level with the ship.
   ========================================================================== */
const G = { mode: 'title', pick: 1, sky: null, ease: 0, aid: 14, time: 0, slow: 1, travel: 0, speed: 30, view: 0, sector: 1, score: 0, best: 0, shake: 0, lock: null };
const P = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, roll: 0, pitch: 0, yaw: 0, spin: 0, spinT: 0, spinDir: 1, fuel: .5, boost: 0, boosting: false, shield: 4, safe: 0, cool: 0, gun: 1, kick: [0, 0], ammo: 6, pending: 0, nuke: 1, aura: 0,
  quiet: 0, need: 0, guns: 1, racks: 1, spare: 0, over: 0, iron: 0, ram: 0, burn: 0, beam: 0, fit: 0,
  arc: 0, ward: 0, pulse: 1, spark: 0, guard: 0, coil: 0 }; // weapon levels, spare nukes, overdrive time left, and how brightly the lances burn. Then the late tech: levels of lightning and turrets, the shockwave's charge, and the time until each can go again
let rocks = [], gates = [], foes = [], drops = [], shots = [], bolts = [], cues = [], later = [], sceneryAt = null;
let sparks = [], shards = [], chunks = [], lights = [], smoke = [], missiles = [], wings = [], zaps = [], blast = null;
const hex = c => { tint.set(c); return [tint.r, tint.g, tint.b]; };
const RGB = { gold: hex('#ffb52e'), coral: hex('#ff4a24'), red: hex('#ff2744'), cream: hex('#fff2d8'), mint: hex('#7ff0dc'), ice: hex('#dff3ee'), smoke: hex('#f3e4cf'), plasma: hex('#3fe6d8'), rust: hex('#d97a24'), volt: hex('#a390ff'), ward: hex('#8fd6ff'), jet: hex('#5a9cff') };
for (const p of Object.values(pickups)) p.light = hex(p[1]);
const prism = t => [0, .33, .67].map(k => .76 + .24 * Math.cos(TAU * (t * .4 + k))), lightOf = (kind, t) => kind === 'iron' ? prism(t) : pickups[kind].light; // pastel, turning slowly through the colours

/* ----- the line through the course that is always clear ----- */
function path(s) {
  const k = G.path, ease = G.mode === 'title' ? .4 : G.easy ? .5 : 1, mid = (view.top + view.bottom) / 2, half = (view.top - view.bottom) / 2;
  return [(Math.sin(s * .0105 + k[0]) * .62 + Math.sin(s * .0187 + k[1]) * .38) * view.w * .84 * ease, mid + (Math.sin(s * .0123 + k[2]) * .6 + Math.sin(s * .021 + k[3]) * .4) * half * .8 * ease];
}
const rockAt = (s, x, y, r, kind, extra) => { const o = { s, x, y, r, kind, hp: [1 + (G.sector > 2), 2 + G.sector * 1.5, 7 + G.sector * 5][kind], herd: Math.random() * 4 | 0, rx: rand(TAU), ry: rand(TAU), wx: rand(-.8, .8) / r, wy: rand(-.8, .8) / r, vx: 0, vy: 0, z: G.travel - s, flash: 0, warm: rand() ** 1.6, ...extra }; rocks.push(o); return o; };
const sizeOf = kind => kind === 0 ? rand(.75, 1.25) : kind === 1 ? rand(1.5, 2.2) : rand(2.9, 4);
const gateAt = (s, x, y, extra) => gates.push({ s, x, y, z: G.travel - s, spin: rand(TAU), done: 0, fade: 0, lean: 0, ...extra });

