/* ==========================================================================
   MORE ENEMIES: SHAPES
   Every kind has its own outline so you can tell them apart far away: a needle,
   a fortress, a spear, a beetle, a honeycomb. All of them face +z, towards you.
   Hostile lights are red or amber, never mint: that colour is yours.
   ========================================================================== */
const RUST = '#8f3520', SLATE = '#33413f', BLOOD = '#8a1a2a', AMBER = '#ffb03a', BONE = '#efe2c8', ORANGE = '#d97a24', LAMP = '#ff4a26';
/* a thin plate that grows along x: [x, y, z front, z back, thickness] */
const plank = rows => loft(rows.map(([x, y, a, b, t]) => [[x, y, a], [x, y + t, (a + b) / 2], [x, y, b], [x, y - t, (a + b) / 2]]));
/* the same, standing up */
const fin = rows => loft(rows.map(([y, x, a, b, t]) => [[x, y, a], [x + t, y, (a + b) / 2], [x, y, b], [x - t, y, (a + b) / 2]]));
const ball = (r, x, y, z, n = 1) => new THREE.IcosahedronGeometry(r, n).translate(x, y, z), hoopZ = (r, t, z, n = 18) => new THREE.TorusGeometry(r, t, 6, n).translate(0, 0, z);

const stingerGeo = (() => { // a needle with wings swept forwards
  const p = [[loft([hull8(2.8, .03, .03), hull8(1.6, .16, .12), hull8(.3, .3, .24), hull8(-.9, .3, .24), hull8(-1.6, .17, .16)]), BONE], [loft([hull8(2.86, .035, .035), hull8(1.95, .14, .105)]), CORAL], [loft([hull8(1.2, .07, .05, .13), hull8(.6, .15, .12, .22), hull8(-.1, .1, .07, .25)]), AMBER, 1], [box(.09, .06, 1.6, 0, .27, -.75), INK]];
  for (const s of [1, -1]) p.push([plank([[.2 * s, 0, -.5, -1.7, .1], [1.1 * s, .06, .35, -.75, .07], [1.75 * s, .16, 1.1, .2, .04]]), BLOOD], [plank([[1.75 * s, .16, 1.12, .18, .045], [2.25 * s, .3, 1.85, 1.1, .02]]), BONE], [fin([[.15, .3 * s, -.8, -1.6, .05], [.95, .55 * s, -1.4, -1.95, .02]]), INK], [tube(-1.95, -.6, .2, .15, .4 * s, -.04, 10), INK], [tube(-2, -1.94, .15, .15, .4 * s, -.04, 10), '#ff7a3a', 1], [tube(.2, 1.5, .04, .05, .62 * s, -.12, 6), STEEL]);
  return fuse(p);
})();
const bastionGeo = (() => { // a flying fortress, red core in front
  const p = [[loft([hull8(-3, 1.3, .9), hull8(-2, 2.5, 1.7), hull8(.4, 2.9, 2), hull8(1.25, 2.35, 1.6)]), SLATE], [loft([hull8(1.25, 1.9, 1.35), hull8(1.34, 1.3, 1)]), INK], [ball(.95, 0, 0, 1.2, 2), LAMP, 1], [hoopZ(1.18, .15, 1.42), BONE],
    [box(3.4, .36, 2.4, 0, 1.8, -.9), ORANGE], [box(3.5, .12, .3, 0, 2.0, -.1), INK], [box(1.2, .9, 1.3, 0, 2.3, -1.5), BONE], [box(1.24, .2, .1, 0, 2.42, -.86), AMBER, 1], [box(.08, 1.6, .08, .4, 3.4, -1.7), INK], [box(.2, .2, .2, .4, 4.2, -1.7), LAMP, 1], [tube(-3.7, -2.9, 1, .8, 0, 0, 10), INK], [tube(-3.75, -3.69, .8, .8, 0, 0, 10), '#ff7a3a', 1]];
  for (const s of [1, -1]) p.push([loft([hull8(-1.7, .5, .5, -.1, 3.4 * s), hull8(-.8, .85, .85, -.1, 3.5 * s), hull8(.9, .85, .85, -.1, 3.5 * s), hull8(1.5, .5, .5, -.1, 3.5 * s)]), ORANGE], [tube(1.3, 2.8, .26, .22, 3.5 * s, -.1, 10), INK], [tube(2.6, 2.86, .34, .34, 3.5 * s, -.1, 10), SLATE], [box(1, .34, 1, 2.85 * s, -.1, -.1), INK], [box(1.3, .14, .4, 3.5 * s, .72, .25), INK], [box(1.3, .14, .4, 3.5 * s, .72, -.55), INK]);
  return fuse(p);
})();
/* its armour: this is the upper jaw, and upside down it's the lower one */
const plateGeo = (() => { const half = (z, w, h) => [[-1, 0], [-.82, .74], [-.36, 1], [.36, 1], [.82, .74], [1, 0]].map(([a, b]) => [a * w, b * h, z]); return fuse([[loft([half(1.2, 2.65, 2.05), half(1.85, 2.4, 1.8), half(2.3, 1.5, 1.15)]), ORANGE], ...[-1, -.33, .33, 1].map(x => [loft([[x - .3, x - .06], [x - .02, x + .22]].map(([a, b], i) => [[a, i ? 1.02 : .12, 2.3], [b, i ? 1.02 : .12, 2.3], [b, i ? 1.02 : .12, 2.36], [a, i ? 1.02 : .12, 2.36]])), INK]), [box(3.1, .1, .1, 0, .05, 2.33), BONE], [box(2.2, .05, .1, 0, .025, 2.38), LAMP, 1], [box(3.6, .5, .16, 0, 1.62, 1.72).rotateX(.0), SLATE]]); })();
const lancerGeo = (() => { // a spear: mostly barrel, with three long fins
  const p = [[loft([hull8(-1.9, .1, .1), hull8(-1.1, .55, .5), hull8(0, .7, .62), hull8(.9, .34, .3)]), BONE], [tube(.6, 4.6, .19, .12, 0, 0, 10), BLOOD], [tube(4.5, 4.95, .2, .26, 0, 0, 10), INK], [tube(4.93, 4.98, .17, .17, 0, 0, 10), LAMP, 1], [ball(.3, 0, .52, .35), LAMP, 1], [tube(-2.2, -1.7, .3, .24, 0, 0, 10), INK], [tube(-2.25, -2.19, .22, .22, 0, 0, 10), '#ff7a3a', 1]];
  for (const z of [1.5, 2.5, 3.5]) p.push([hoopZ(.4, .08, z, 14), INK], [hoopZ(.27, .05, z, 14), '#ff7a3a', 1]);
  for (let i = 0; i < 3; i++) p.push([fin([[.45, 0, .1, -1.4, .08], [1.7, 0, -.5, -1.5, .06], [3.1, 0, .9, .3, .02]]).rotateZ(i * TAU / 3), i ? INK : BLOOD], [box(.09, .3, .5, 0, 2.95, .55).rotateZ(i * TAU / 3), LAMP, 1]);
  return fuse(p);
})();
const layerGeo = (() => { // a beetle with mines slung underneath
  const p = [[loft([hull8(2.4, .4, .3), hull8(1.6, 1.25, .75), hull8(-.2, 1.95, 1.1), hull8(-1.9, 1.35, .85), hull8(-2.7, .5, .4)]), RUST], [loft([hull8(3.1, .2, .14, -.1), hull8(2.7, .55, .36, -.05), hull8(2.0, .7, .5)]), INK], [box(.1, .12, 4, 0, 1.08, -.3), INK], [box(2.2, .1, .35, 0, .98, .4), BONE], [box(2.2, .1, .35, 0, .92, -.9), BONE], [tube(-3.1, -2.6, .42, .34, 0, 0, 10), INK], [tube(-3.15, -3.09, .32, .32, 0, 0, 10), '#ff7a3a', 1]];
  for (const s of [1, -1]) { p.push([ball(.2, .36 * s, .14, 2.85), AMBER, 1], [plank([[1.4 * s, .1, .9, -1.3, .12], [2.9 * s, .5, -.1, -1.5, .03]]), INK], [tube(-1.6, .4, .26, .3, 2.1 * s, -.25, 8), BONE], [tube(-1.66, -1.59, .2, .2, 2.1 * s, -.25, 8), '#ff7a3a', 1]); for (const z of [.9, -.7]) p.push([ball(.44, .8 * s, -1.2, z, 0), '#1b2a2c'], [new THREE.TorusGeometry(.46, .07, 5, 12).rotateX(Math.PI / 2).translate(.8 * s, -1.2, z), LAMP, 1], [box(.1, .4, .1, .8 * s, -.8, z), INK]); }
  return fuse(p);
})();
const hiveGeo = (() => { // a honeycomb with a glow in every cell
  const p = [[new THREE.IcosahedronGeometry(2.3, 2).scale(1.18, .95, 1.05), '#5f2236'], [new THREE.TorusGeometry(2.85, .2, 6, 26).rotateX(Math.PI / 2), INK], [box(.12, 1.8, .12, 0, 2.7, -.4), INK], [ball(.2, 0, 3.6, -.4), LAMP, 1], [tube(-3.2, -2.1, .8, .9, 0, 0, 10), INK], [tube(-3.25, -3.19, .62, .62, 0, 0, 10), '#ff7a3a', 1]], up = new V3(0, 1, 0), q = new THREE.Quaternion, d = new V3;
  for (const [x, y, z] of [[0, 0, 1], [.75, .3, .7], [-.75, .3, .7], [.45, -.62, .7], [-.45, -.62, .7], [0, .72, .75], [1, -.15, .1], [-1, -.15, .1], [.6, .85, .05], [-.6, .85, .05]]) { d.set(x, y, z).normalize(); q.setFromUnitVectors(up, d); const at = g => g.applyQuaternion(q).translate(d.x * 2.45, d.y * 2.05, d.z * 2.3); p.push([at(new THREE.CylinderGeometry(.6, .74, .5, 6)), BONE], [at(new THREE.CylinderGeometry(.44, .44, .56, 6)), AMBER, 1]); }
  for (let i = 0; i < 4; i++) p.push([fin([[2.5, 0, .5, -.6, .16], [3.6, 0, 1.3, .5, .09], [4.1, 0, 2.6, 2.1, .02]]).rotateZ((i + .5) * TAU / 4), RUST]);
  return fuse(p);
})();
const miteGeo = fuse([[new THREE.OctahedronGeometry(.44).scale(1, .8, 1.5), INK], [ball(.21, 0, .06, .46), AMBER, 1], ...[1, -1].map(s => [plank([[.2 * s, .05, .3, -.4, .05], [.95 * s, .4, -.35, -.7, .01]]), BLOOD]), [tube(-.85, -.5, .1, .16, 0, 0, 6), '#ff7a3a', 1]]);

/* ----- the Harvester: a mill the size of a building that eats ring ice ----- */
const clawGeo = (() => { // one of its three arms' ends: an eye inside a grab
  const p = [[loft([hull8(-2, .7, .7), hull8(-1.2, 1.25, 1.25), hull8(.5, 1.35, 1.35), hull8(1.1, 1, 1)]), SLATE], [ball(.72, 0, 0, 1.0, 2), LAMP, 1], [hoopZ(.98, .16, 1.15), BONE], [box(1.9, .16, .5, 0, 1.32, -.3), ORANGE], [box(1.9, .16, .5, 0, -1.32, -.3), ORANGE]];
  for (let i = 0; i < 3; i++) p.push([fin([[1.1, 0, .9, -.7, .34], [1.95, 0, 1.7, .4, .28], [1.75, 0, 3.0, 2.1, .18], [.95, 0, 3.7, 3.2, .04]]).rotateZ(i * TAU / 3 + .5), i % 2 ? ORANGE : BONE]);
  return fuse(p);
})();
const boss = new THREE.Group(); boss.visible = false; boss.size = 1.75; boss.scale.setScalar(boss.size); scene.add(boss);
{
  const skin = boss.skin = solid('PLATE', { rough: .40, metal: .95, relief: 1.8, tile: .085 }), piece = (parts, to = boss) => { const m = new THREE.Mesh(fuse(parts), skin); m.frustumCulled = false; to.add(m); return m; }, spin = (g, i, n, off = 0) => g.rotateZ((i + off) * TAU / n); skin.uniforms.uFog.value.set(200, 460);
  const hub = [[tube(-5, 1.6, 4.1, 4.7, 0, 0, 12), SLATE], [tube(1.6, 2.4, 4.9, 4.9, 0, 0, 24), ORANGE], [tube(2.38, 2.44, 3.9, 3.9, 0, 0, 24), '#10191a'], [tube(-7, -5, 2.6, 3.6, 0, 0, 12), INK], [tube(-7.1, -6.98, 2.1, 2.1, 0, 0, 12), '#ff7a3a', 1], [box(4.6, 2.6, 3.6, 0, 5.2, -2.6), BONE], [box(4.7, .5, .2, 0, 5.5, -.75), AMBER, 1], [box(3, 1.4, 2.4, 0, 7, -3), RUST], [box(.2, 4, .2, 1, 9.4, -3), INK], [ball(.3, 1, 11.4, -3), LAMP, 1], [tube(-3.4, .4, .9, .9, 0, -5.2, 10), RUST]];
  for (let i = 0; i < 16; i++) hub.push([spin(box(.95, .9, 1, 0, 5.1, 2.0), i, 16), i % 2 ? INK : BONE]); // teeth round the rim
  for (let i = 0; i < 12; i++) hub.push([spin(box(.7, .12, 3.4, 0, 4.42, -1.8), i, 12, .5), i % 3 ? INK : ORANGE]);
  for (const s of [1, -1]) hub.push([tube(-6, -.6, 1.25, 1.35, 5.3 * s, 2.4, 10), RUST], [tube(-.7, -.5, 1.0, 1.0, 5.3 * s, 2.4, 10), INK], [tube(-6.4, -5.9, 1.0, 1.1, 5.3 * s, 2.4, 10), INK], [box(1.6, .5, 1.6, 4.4 * s, 2, -2.6), INK], [box(.5, 2.6, .5, 3.1 * s, 6.4, -4.4), INK], [ball(.24, 3.1 * s, 7.8, -4.4), AMBER, 1]);
  boss.hub = piece(hub);
  boss.wheel = piece([[tube(2.3, 2.5, 3.8, 3.8, 0, 0, 24), GUNMETAL, -.25], ...Array.from({ length: 9 }, (_, i) => [spin(loft([[1.75, 0], [2.7, .5], [3.75, 1.25]].map(([y, x]) => [[x - .32, y, 2.45], [x + .3, y, 2.45], [x + .12, y, 3.25], [x - .1, y, 3.25]])), i, 9), i % 3 ? STEEL : ORANGE, i % 3 ? -.35 : 0])]); // the grinder
  boss.eye = piece([[ball(1.5, 0, 0, 2.6, 3), LAMP, 1], [hoopZ(1.65, .2, 2.7, 26), BONE]]);
  boss.iris = Array.from({ length: 6 }, (_, i) => { const m = piece([[loft([[-.95, 0, 2.95], [0, 1.95, 2.9]].map(([a, y, z], k) => k ? [[-1.02, y, z], [1.02, y, z], [1.0, y, z + .35], [-1.0, y, z + .35]] : [[-.05, .02, 3.75], [.05, .02, 3.75], [.05, .02, 3.95], [-.05, .02, 3.95]])), i % 2 ? SLATE : ORANGE]]); m.rotation.z = i * TAU / 6; return m; });
  boss.arms = [0, 1, 2].map(() => piece([[box(1.0, 1, 1.0), INK], [box(.6, 1, 1.25), ORANGE]])); // stretched between the hub and each claw
}
/* open: 0 shut, 1 wide open. claws: where the three ends are, or null once destroyed */
boss.flex = (open, claws, flash) => {
  boss.wheel.rotation.z = U.uTime.value * -2.2; boss.eye.scale.setScalar(.9 + .1 * Math.sin(U.uTime.value * 7)); boss.iris.forEach((m, i) => { const a = i * TAU / 6 + Math.PI / 2; m.position.set(Math.cos(a) * open * 1.7, Math.sin(a) * open * 1.7, -open * .5); });
  boss.arms.forEach((m, i) => { const c = claws[i]; m.visible = !!c; if (!c) return; const x = c[0], y = c[1], l = Math.hypot(x, y); m.position.set(x * .62, y * .62, -1.4); m.rotation.z = Math.atan2(y, x) - Math.PI / 2; m.scale.set(1, l * .72, 1); }); boss.skin.uniforms.uFlash.value = flash;
};

const foeHerds = { dart: new Herd(dartGeo, glossy, 40), gunner: new Herd(gunnerGeo, glossy, 14), mine: new Herd(mineGeo, glossy, 60), pod: podHerd, stinger: new Herd(stingerGeo, glossy, 12), bastion: new Herd(bastionGeo, glossy, 6), plate: new Herd(plateGeo, glossy, 12), lancer: new Herd(lancerGeo, glossy, 8), layer: new Herd(layerGeo, glossy, 6), hive: new Herd(hiveGeo, glossy, 6), mite: new Herd(miteGeo, glossy, 48), claw: new Herd(clawGeo, glossy, 3) };

/* health bars over anything tough */
const bars = new Quads(24, { iPos: 3, iBar: 3 }, `attribute vec3 iPos,iBar; varying vec2 vQ; varying vec2 vB; void main(){ vQ=position.xy; vB=iBar.yz; vec4 v=course(viewMatrix*vec4(iPos,1.)); v.xy+=vec2(position.x*iBar.x+position.y*iBar.x*.05,position.y*max(iBar.x*.075,-v.z*.0042)); gl_Position=projectionMatrix*v; }`, `
  varying vec2 vQ,vB; void main(){ float u=vQ.x*.5+.5, edge=step(.93,abs(vQ.x))+step(.62,abs(vQ.y)); vec3 c=edge>0.?vec3(.05,.10,.11):u<vB.x?mix(vec3(1.,.30,.16),vec3(1.,.72,.25),vB.x):vec3(.20,.24,.24); gl_FragColor=vec4(c,1.)*vB.y; }`, { order: 9, mat: { depthTest: false } });
