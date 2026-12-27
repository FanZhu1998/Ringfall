/* ==========================================================================
   SOUND
   The big effects (guns, explosions, ice, engine, missiles, nuke) are designed
   recordings, all in one sounds.mp3 beside this page. The music is three more
   recordings, and chimes and other notes are pitched live to stay in key with it.
   If the recordings haven't loaded, live versions of the effects play instead.
   ========================================================================== */
/* where each take starts in sounds.mp3 and how long it runs, in seconds */
const SHEET = {
  laser: [[0.3,0.34],[0.71,0.34],[1.12,0.34],[1.53,0.34],[1.94,0.34]],
  chip: [[2.35,0.2],[2.62,0.2],[2.89,0.2],[3.16,0.2],[3.43,0.2]],
  shatter1: [[3.7,0.62],[4.39,0.62],[5.08,0.62],[5.77,0.62]],
  shatter2: [[6.46,0.95],[7.48,0.95],[8.5,0.95]],
  shatter3: [[9.52,1.5],[11.09,1.5]],
  boomS: [[12.66,1.3675],[14.0975,1.3675],[15.535,1.3675]],
  boomM: [[16.9725,2],[19.0425,2],[21.1125,2]],
  boomL: [[23.1825,2.92],[26.1725,2.92]],
  foeDown: [[29.1625,1.655],[30.8875,1.655],[32.6125,1.655]],
  whine: [[34.3375,0.75],[35.1575,0.75]],
  flyby: [[35.9775,0.62],[36.6675,0.62],[37.3575,0.62],[38.0475,0.62]],
  flybyBig: [[38.7375,1.25],[40.0575,1.25]],
  hurt: [[41.3775,1.25],[42.6975,1.25]],
  boostOn: [[44.0175,1.7]],
  boostOff: [[45.7875,0.85]],
  roll: [[46.7075,0.62],[47.3975,0.62]],
  deflect: [[48.0875,0.75],[48.9075,0.75],[49.7275,0.75]],
  foeShot: [[50.5475,0.42],[51.0375,0.42],[51.5275,0.42]],
  charge: [[52.0175,0.56]],
  missile: [[52.6475,1.05],[53.7675,1.05],[54.8875,1.05],[56.0075,1.05]],
  nukeArm: [[57.1275,0.5]],
  nuke: [[57.6975,5.8]],
  warp: [[63.5675,4.8]],
  launch: [[68.4375,3]],
  crash: [[71.5075,3.9]],
  chime: [[75.4775,1.9],[77.4475,1.9]],
  gateAir: [[79.4175,0.7]],
  tap: [[80.1875,0.12],[80.3775,0.12]],
  ready: [[80.5675,0.7]],
  nukeWave: [[81.3375,2.1]],
  plasma: [[83.5075,0.46],[84.0375,0.46],[84.5675,0.46],[85.0975,0.46]],
  rack: [[85.6275,1]],
  lanceCharge: [[86.6975,1.25]],
  lanceShot: [[88.0175,1.25],[89.3375,1.25]],
  ping: [[90.6575,0.55],[91.2775,0.55],[91.8975,0.55]],
  heavy: [[92.5175,1],[93.5875,1]],
  mites: [[94.6575,0.95],[95.6775,0.95]],
  siren: [[96.6975,3.1]],
  bossDown: [[99.8675,5.6]],
  beam: [[105.537,2.24]],
  engine: [[107.847,4.24]],
  afterburner: [[112.157,4.24]],
  iron: [[116.468,1.9]],
  smash: [[118.438,1.3],[119.808,1.3],[121.177,1.3]],
  ironOff: [[122.547,1]],
  zap: [[123.6175,0.42],[124.1075,0.42],[124.5975,0.42],[125.0875,0.42]],
  ward: [[125.5775,0.2],[125.8475,0.2],[126.1175,0.2],[126.3875,0.2]],
  pulse: [[126.6575,1.15],[127.8775,1.15]]
};
/* The score: three recorded tracks, two for flying and one for the boss. Each holds a few versions ("lanes") of the same
   sixteen bars, from cruising to all-out, locked together bar for bar, so the music can step up or down on any bar
   line without missing a beat. Times are seconds into the track's mp3; the chords keep the gate chimes in key. */
const SCORE = {
  fight1: { bar: 1.92, bars: 16, steps: 16, lanes: [0.65,31.92,63.19], rise: [94.21,1.25], hit: [95.51,2.6],
    chords: [[38,41,45,48],[38,41,45,48],[38,41,45,48],[38,41,45,48],[38,41,45,48],[38,41,45,48],[34,38,41,45],[36,39,43,46],[31,34,38,41],[31,34,38,41],[34,38,41,45],[33,37,40,43],[38,41,45,48],[38,41,45,48],[39,43,46,50],[32,36,39,43]] },
  fight2: { bar: 1.6666667, bars: 16, steps: 12, lanes: [0.65,27.86667,55.08333], rise: [82.05,1.25], hit: [83.35,2.6],
    chords: [[38,41,45,48],[38,41,45,48],[38,41,45,48],[38,41,45,48],[38,41,45,48],[38,41,45,48],[38,41,45,48],[36,39,43,46],[31,34,38,41],[31,34,38,41],[34,38,41,45],[33,37,40,46],[38,41,45,48],[38,41,45,48],[34,38,41,45],[33,37,40,46]] },
  boss: { bar: 1.6, bars: 16, steps: 16, lanes: [0.65,26.8], intro: [52.7,3.2], rise: [55.95,1.25], hit: [57.25,2.6],
    chords: [[38,41,45,48],[38,41,46,50],[39,43,48,50],[38,41,45,48],[38,41,45,48],[38,41,46,50],[39,43,46,50],[37,40,45,49],[34,38,41,45],[32,36,39,43],[31,34,38,41],[33,37,40,46],[38,41,45,48],[38,41,46,50],[39,43,46,50],[33,37,40,46]] }
};
const bank = { buf: null, shift: 0 }, reels = {};
const tape = (file, rate) => fetch(file).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new OfflineAudioContext(2, 1, rate).decodeAudioData(b)).then(buf => {
  // decoders disagree about the sliver of silence at the front of an mp3: a click at 0.1 s shows how far this one is out
  const d = buf.getChannelData(0); let i = 0; while (i < buf.sampleRate * .28 && Math.abs(d[i]) < .3) i++;
  const shift = i / buf.sampleRate - .1; return Math.abs(shift) < .15 ? { buf, shift } : Promise.reject();
});
// one after the other, in the order you will need them. Until a file is in, live versions take over
tape('sounds.mp3', 44100).then(t => Object.assign(bank, t)).catch(() => {}).then(async () => { for (const name in SCORE) await tape(`${name}.mp3`, 48000).then(t => reels[name] = t).catch(() => {}); });
/* how loud each recording is played */
const LEVEL = {
  laser: .3, chip: .24, shatter1: .46, shatter2: .56, shatter3: .68, boomS: .62, boomM: .76, boomL: .86, foeDown: .7, whine: .36, flyby: .54, flybyBig: .6,
  hurt: .85, boostOn: .56, boostOff: .4, roll: .5, deflect: .56, foeShot: .48, charge: .36, missile: .5, nukeArm: .75, nuke: 1.25, warp: .95, launch: .8, crash: 1.1,
  chime: .46, gateAir: .3, tap: .34, ready: .5, engine: .15, afterburner: .34,
  nukeWave: 1.05, plasma: .32, rack: .6, lanceCharge: .5, lanceShot: .74, ping: .34, heavy: .66, mites: .34, siren: .6, bossDown: 1.2, beam: .3, iron: .85, smash: .95, ironOff: .5, zap: .3, ward: .28, pulse: .8
};

const midi = n => 440 * 2 ** ((n - 69) / 12);

/* The stand-in songs, played live until the recorded score has loaded. Chords are four stacked notes, two bars
   each. The bass sequence and the gate chimes both index into the current chord, so whatever you fly through is
   always in key. */
const SONGS = [
  { bpm: 112, chords: [[38, 41, 45, 48], [34, 38, 41, 45], [41, 45, 48, 52], [36, 40, 43, 50]], seq: [0, 4, 2, 4, 0, 4, 3, 4, 0, 4, 2, 4, 5, 4, 3, 2] },
  { bpm: 116, chords: [[33, 36, 40, 43], [33, 36, 40, 43], [29, 33, 36, 40], [40, 43, 47, 50]], seq: [0, 0, 4, 0, 3, 0, 4, 2, 0, 0, 5, 0, 4, 3, 2, 1] },
  { bpm: 108, chords: [[36, 39, 43, 46], [32, 36, 39, 43], [29, 32, 36, 39], [31, 36, 38, 41]], seq: [0, 2, 4, 6, 4, 2, 0, 2, 1, 3, 5, 7, 5, 3, 1, 3] },
  { bpm: 120, chords: [[31, 35, 38, 42], [35, 38, 42, 45], [40, 43, 47, 50], [38, 42, 45, 52]], seq: [0, 4, 3, 4, 2, 4, 3, 4, 0, 5, 3, 5, 2, 4, 6, 4] },
  { bpm: 124, chords: [[30, 33, 37, 40], [38, 42, 45, 49], [33, 37, 40, 47], [40, 44, 47, 52]], seq: [0, 4, 0, 2, 4, 0, 3, 4, 0, 4, 0, 5, 4, 3, 2, 4] }
];

/* The mixing desk: how loud each effect sits against the others. */
const MIX = {
  laser: 5.2, chip: 6, shatter: 1.5, boom: 1.1, gate: 2.3, multiplier: 2.1, miss: 2, flyby: 2.6, closeCall: 3,
  boostOn: 1.5, boostOff: 4.4, sputter: 3.2, roll: 3.4, deflect: 5, hurt: 2.3, alarm: 2.2, charge: 2, foeShot: 3.6,
  foeDown: 1.2, shield: 1.9, power: 4, launch: 1.1, warp: 1, crash: 1.2, over: 2.2, record: 2.2, tap: 6, engine: .19, music: .56, score: .76, master: .95, lockOn: 1.6
};

class Synth {
  constructor(ctx) {
    this.ctx = ctx;
    this.last = {}; this.took = {};
    this.trim = 1; this.hush = 0;
    this.chord = SONGS[0].chords[0];
    this.song = SONGS[0];
    this.scene = { sector: 1, heat: 0, boss: 0 }; this.deck = null; this.rest = this.turn = this.calm = this.lit = 0; this.stings = [];

    // mixer: effects go straight in, music and engine pass through a "duck"
    // that big hits push down for a moment
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -9; limit.knee.value = 9; limit.ratio.value = 14;
    limit.attack.value = .002; limit.release.value = .16;
    const soft = ctx.createWaveShaper(); // rounds off anything the limiter was too slow for
    soft.curve = Float32Array.from({ length: 513 }, (_, i) => Math.tanh((i / 256 - 1) * 1.2) / Math.tanh(1.2));
    this.out = this.gain(MIX.master, ctx.destination);
    limit.connect(this.gain(.9, soft)); soft.connect(this.out);
    this.mix = this.gain(.8, limit);
    this.sfx = this.gain(1, this.mix);
    this.duck = this.gain(1, this.mix);
    this.lid = this.filter('lowpass', 18000, .5, this.duck);
    this.music = this.gain(MIX.music, this.lid);
    this.reel = this.gain(MIX.score, this.music);
    this.motor = this.gain(0, this.duck);

    this.white = this.noise(2, false);
    this.brown = this.noise(3, true);

    const hall = ctx.createConvolver();
    hall.buffer = this.impulse(2.3);
    hall.connect(this.gain(.5, this.mix));
    this.wet = this.gain(1, hall);

    const l = ctx.createDelay(1), r = ctx.createDelay(1), again = this.gain(.34, l);
    l.delayTime.value = .29; r.delayTime.value = .29;
    this.echo = this.gain(1, l);
    l.connect(this.pan(-.7, this.gain(.7, this.mix)));
    l.connect(r);
    r.connect(this.pan(.7, this.gain(.55, this.mix)));
    r.connect(again);
  }

  /* ----- building blocks ----- */
  gain(v, to) { const n = this.ctx.createGain(); n.gain.value = v; if (to) n.connect(to); return n; }
  pan(v, to) { const n = this.ctx.createStereoPanner(); n.pan.value = clamp(v, -1, 1); n.connect(to); return n; }
  filter(type, f, q, to) { const n = this.ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; if (to) n.connect(to); return n; }
  noise(sec, brown) {
    const { ctx } = this, b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0, v = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) { v = (v + .025 * w) / 1.025; d[i] = v * 4.2; } else d[i] = w;
    }
    if (brown) for (let i = 0, n = 2000; i < n; i++) d[i] = lerp(d[d.length - n + i], d[i], i / n); // hide the loop point
    return b;
  }
  impulse(sec) {
    const { ctx } = this, n = ctx.sampleRate * sec | 0, b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0, lp = 0; i < n; i++) {
        const t = i / n;
        lp += ((Math.random() * 2 - 1) - lp) * (.75 - .6 * t);
        d[i] = lp * (1 - t) ** 3.2;
      }
    }
    return b;
  }
  /* true if this effect hasn't been heard in the last `sec` seconds */
  fresh(key, sec) {
    const t = this.ctx.currentTime;
    if (t - (this.last[key] ?? -9) < sec) return false;
    this.last[key] = t;
    return true;
  }
  /* envelope out of a source, through a pan, into the mixer and the sends */
  shape(src, o) {
    const { ctx } = this, t = ctx.currentTime + (o.at || 0), a = o.attack ?? .003, len = a + (o.hold || 0) + o.decay;
    const g = this.gain(0), p = this.pan(o.pan || 0, o.bus || this.sfx), v = o.vol * this.trim;
    g.gain.setValueAtTime(v * .01, t);
    g.gain.exponentialRampToValueAtTime(v, t + a);
    if (o.hold) g.gain.setValueAtTime(v, t + a + o.hold);
    g.gain.exponentialRampToValueAtTime(v * .01, t + len);
    g.gain.linearRampToValueAtTime(0, t + len + .02);
    if (o.panTo !== undefined) { p.pan.setValueAtTime(o.pan || 0, t); p.pan.linearRampToValueAtTime(clamp(o.panTo, -1, 1), t + len); }
    src.connect(g); g.connect(p);
    if (o.wet) p.connect(this.gain(o.wet, this.wet));
    if (o.echo) p.connect(this.gain(o.echo, this.echo));
    return { t, end: t + len + .03, len };
  }
  tone(o) {
    const { ctx } = this, osc = ctx.createOscillator();
    osc.type = o.type || 'sine';
    let src = osc, f = null;
    if (o.cut) { f = this.filter('lowpass', o.cut, o.q || .8); osc.connect(f); src = f; }
    const { t, end, len } = this.shape(src, o), g = o.glide || len;
    osc.frequency.setValueAtTime(o.from, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + g);
    if (f && o.cutTo) { f.frequency.setValueAtTime(o.cut, t); f.frequency.exponentialRampToValueAtTime(o.cutTo, t + len); }
    if (o.wobble) {
      const lfo = ctx.createOscillator(), depth = this.gain(o.from * .12, osc.frequency);
      lfo.frequency.value = o.wobble; lfo.connect(depth); lfo.start(t); lfo.stop(end);
    }
    osc.start(t); osc.stop(end);
  }
  hiss(o) {
    const { ctx } = this, s = ctx.createBufferSource(), f = this.filter(o.type || 'lowpass', o.from, o.q || .7);
    s.buffer = o.brown ? this.brown : this.white; s.loop = true;
    s.connect(f);
    const { t, end, len } = this.shape(f, o);
    f.frequency.setValueAtTime(o.from, t);
    if (o.peak) { f.frequency.exponentialRampToValueAtTime(o.peak, t + (o.attack || .01)); f.frequency.exponentialRampToValueAtTime(o.to, t + len); }
    else if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + len);
    s.start(t, Math.random() * 1.5); s.stop(end);
  }
  bell(o) {
    const { ctx } = this, car = ctx.createOscillator(), mod = ctx.createOscillator(), depth = this.gain(0, car.frequency);
    car.frequency.value = o.freq; mod.frequency.value = o.freq * (o.ratio || 3.5);
    mod.connect(depth);
    const { t, end } = this.shape(car, o), k = o.freq * (o.index || 2);
    depth.gain.setValueAtTime(k, t);
    depth.gain.exponentialRampToValueAtTime(k * .04 + .01, t + o.decay * .6);
    car.start(t); mod.start(t); car.stop(end); mod.stop(end);
  }
  /* play a recording: a different take from last time, slightly off speed, so repeats never sound stamped out.
     near dims and dulls things that happen far ahead */
  clip(name, { vol = 1, pan = 0, panTo, rate = 1, loose = .035, at = 0, near = 1, wet, echo } = {}) {
    const takes = SHEET[name]; if (!bank.buf || !takes) return false;
    const { ctx } = this, t = ctx.currentTime + at, s = ctx.createBufferSource(), g = this.gain(vol * LEVEL[name] * near), p = this.pan(pan, this.sfx);
    let i = Math.random() * takes.length | 0; if (takes.length > 1 && i === this.took[name]) i = (i + 1) % takes.length; this.took[name] = i;
    s.buffer = bank.buf; s.playbackRate.value = rate * (1 + rand(-loose, loose));
    if (near < .8) s.connect(this.filter('lowpass', 900 + 15000 * near * near, .5, g)); else s.connect(g);
    g.connect(p); if (panTo !== undefined) { p.pan.setValueAtTime(clamp(pan, -1, 1), t); p.pan.linearRampToValueAtTime(clamp(panTo, -1, 1), t + takes[i][1] * .55); }
    if (wet) p.connect(this.gain(wet, this.wet)); if (echo) p.connect(this.gain(echo, this.echo));
    s.start(t, takes[i][0] + bank.shift, takes[i][1]); return true;
  }
  /* a struck-glass note, or an FM bell until the recordings are in */
  ping(freq, o = {}) { if (!this.clip('chime', { ...o, vol: (o.vol ?? 1) , rate: freq / 1046.5, loose: 0 })) this.bell({ ratio: 2, index: 1.1, decay: .7, ...o, freq, vol: .15 * (o.vol ?? 1) }); }
  /* nth note of the current chord, climbing through the octaves */
  note(i, up = 0) { const c = this.chord; return midi(c[((i % 4) + 4) % 4] + 12 * Math.floor(i / 4) + up); }
  dip(depth, sec) {
    const g = this.duck.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(1 - depth, t);
    g.linearRampToValueAtTime(1, t + sec);
  }
  /* muffle or open the music and engine */
  close(freq, sec = .4) { this.lid.frequency.setTargetAtTime(freq, this.ctx.currentTime, sec / 3); }

  /* play one effect at its level on the desk */
  fx(name, ...args) { this.trim = MIX[name] ?? 1; this[name](...args); this.trim = 1; }

  /* ----- guns and impacts. near is 1 beside you and falls towards 0 far ahead ----- */
  laser(side, level = 1) {
    if (this.clip('laser', { pan: side * .3, rate: 1.05 - level * .05, vol: .94 + level * .07 })) return;
    const k = 1 + (Math.random() - .5) * .08, pan = side * .32;
    this.tone({ type: 'sawtooth', from: 1700 * k, to: 190 * k, glide: .13, decay: .15, vol: .15, pan, cut: 7000, cutTo: 800, q: 2.5 });
    this.tone({ type: 'square', from: 850 * k, to: 110 * k, glide: .1, decay: .1, vol: .06, pan, cut: 3200 });
    this.hiss({ type: 'highpass', from: 5200, decay: .03, vol: .08, pan });
  }
  plasma(side, level) {
    if (this.clip('plasma', { pan: side * .26, rate: level > 4 ? .92 : 1 })) return;
    this.tone({ type: 'sawtooth', from: 1500, to: 130, glide: .12, decay: .18, vol: .16, pan: side * .26, cut: 5200, cutTo: 500, q: 3 }); this.tone({ from: 210, to: 52, decay: .12, vol: .3 });
  }
  wingShot(pan) { if (this.fresh('wing', .07)) this.clip('laser', { pan: pan * .7, rate: 1.42, vol: .4 }) || this.tone({ type: 'square', from: 2200, to: 500, decay: .06, vol: .04, pan }); }
  /* the lances hum for as long as they burn: v from 0 to 1 */
  lances(v) { const g = this.loops?.[2].gain, to = v * LEVEL.beam; if (!g || Math.abs(to - (g.now || 0)) < .003) return; g.now = to; g.setTargetAtTime(to, this.ctx.currentTime, .03); }
  chip(pan, near = 1) {
    if (!this.fresh('chip', .045) || this.clip('chip', { pan, near, loose: .12 })) return;
    this.tone({ type: 'triangle', from: rand(2200, 3100), decay: .06, vol: .1, pan });
    this.tone({ from: 340, to: 170, decay: .05, vol: .14, pan });
    this.hiss({ type: 'highpass', from: 4600, decay: .035, vol: .1, pan });
  }
  shatter(size, pan, near = 1) {
    if (this.muffled() || !this.fresh('shatter', .05) || this.clip(`shatter${size}`, { pan, near, loose: .08 })) return;
    this.hiss({ type: 'bandpass', from: 3600 - size * 300, to: 760, q: .5, decay: .2 + size * .13, vol: .5 + size * .12, pan, wet: .15 });
    this.tone({ from: 190 - size * 30, to: 46, decay: .14 + size * .1, vol: .26 + size * .08, pan });
    for (const f of [1187, 1732, 2217, 2903, 3511, 4280, 5204])
      this.tone({ type: 'sine', from: f * rand(.88, 1.12), at: rand(.13), decay: rand(.08, .32), vol: rand(.025, .055), pan: pan + rand(-.3, .3), wet: .3 });
  }
  boom(size, pan = 0, near = 1) {
    if (this.muffled() || !this.fresh('boom', .05) || this.clip(size < .6 ? 'boomS' : size < 1.25 ? 'boomM' : 'boomL', { pan, near, loose: .07 })) return;
    this.hiss({ type: 'highpass', from: 1100, decay: .035, vol: .4, pan });
    this.hiss({ brown: true, from: 2400, to: 70, decay: .55 + size * .7, vol: .95, pan, wet: .4 });
    this.hiss({ type: 'bandpass', from: 2300, to: 420, q: .5, decay: .34 + size * .4, vol: .95, pan, wet: .15 });
    this.tone({ type: 'sawtooth', from: 420, to: 60, glide: .22, decay: .2 + size * .16, vol: .2, cut: 2600, cutTo: 300, pan });
    this.tone({ from: 128, to: 28, glide: .4, decay: .35 + size * .4, vol: .75, pan });
    for (let i = 0; i < 5 + size * 7; i++)
      this.hiss({ type: 'bandpass', from: rand(1400, 5200), q: 3, at: rand(.08, .3 + size * .6), decay: rand(.015, .06), vol: rand(.05, .16), pan: pan + rand(-.5, .5) });
  }

  /* under a nuke, let only a few of the hundred smaller bangs through */
  muffled() { return this.ctx.currentTime < this.hush && Math.random() < .72; }
  missile(pan) {
    if (!this.fresh('missile', .03) || this.clip('missile', { pan, panTo: pan * .3, loose: .08 })) return;
    this.hiss({ type: 'bandpass', from: 5200, to: 620, q: .7, attack: .02, decay: .6, vol: 1.1, pan }); this.tone({ type: 'sawtooth', from: 900, to: 180, decay: .35, vol: .12, cut: 2600, cutTo: 500, pan });
  }
  lockOn(i) { this.tone({ type: 'square', from: 1568, at: i * .05, decay: .04, vol: .034, cut: 4800 }); this.tone({ from: 3136, at: i * .05, decay: .03, vol: .03 }); }
  ready(big) { this.clip('ready', { rate: big ? .75 : 1, loose: 0, wet: .1 }) || this.ping(big ? 784 : 1175, { vol: .5 }); }
  nukeArm() {
    if (this.clip('nukeArm', { loose: 0 })) return;
    this.tone({ from: 1900, to: 620, decay: .5, vol: .2 }); this.hiss({ type: 'bandpass', from: 240, to: 5200, q: 1, attack: .46, decay: .04, vol: .8 });
  }
  /* the bang: engine and music vanish under it, then come back up out of the fog */
  nuke() {
    const t = this.ctx.currentTime, f = this.lid.frequency; this.hush = t + 1.6; this.dip(.96, 3.4);
    f.cancelScheduledValues(t); f.setTargetAtTime(240, t, .02); f.setTargetAtTime(18000, t + 1.2, .9);
    if (this.clip('nuke', { loose: 0 })) return;
    this.last.boom = -9; this.hush = 0; this.boom(1.6); this.hush = t + 1.6; this.tone({ from: 84, to: 22, glide: 1.4, decay: 2.8, vol: 1 }); this.hiss({ brown: true, from: 5200, to: 60, decay: 3.6, vol: 1.4, wet: .6 });
  }
  /* the front reaches the ship: a wall of wind and grit going over the hull */
  nukeWave() {
    if (this.clip('nukeWave', { loose: 0 })) return;
    this.hiss({ type: 'bandpass', from: 500, peak: 2600, to: 240, q: .7, attack: .12, decay: .8, vol: 1.1 }); this.tone({ from: 90, to: 30, glide: .3, decay: .7, vol: .8 });
  }

  /* ----- flying ----- */
  gate(n, pan) {
    const f = this.note(4 + n % 9, 24);
    if (this.clip('chime', { rate: f / 1046.5, loose: 0, pan: pan * .5, echo: .3, wet: .12 })) { this.clip('gateAir', { pan }); return; }
    this.bell({ freq: f, ratio: 2, index: 1.3, decay: .75, vol: .17, pan: pan * .5, echo: .34, wet: .22 });
    this.bell({ freq: f * 2, ratio: 3.01, index: .5, at: .055, decay: .4, vol: .035, pan: pan * .5, echo: .3 });
    this.hiss({ type: 'bandpass', from: 700, peak: 3000, to: 900, attack: .05, decay: .22, vol: .1, pan });
  }
  multiplier(n) { for (let i = 0; i < 3; i++) this.ping(this.note(4 + n + i * 2, 24), { at: .09 + i * .06, vol: .5, echo: .3 }); }
  miss() {
    this.tone({ type: 'triangle', from: 466, to: 392, decay: .17, vol: .15, cut: 2000 });
    this.tone({ type: 'triangle', from: 349, to: 262, at: .13, decay: .3, vol: .16, cut: 1600 });
    this.tone({ type: 'square', from: 175, to: 131, at: .13, decay: .3, vol: .05, cut: 1400 });
  }
  /* something goes past: size sets the pitch, near sets the level, and it leaves on the side it passed */
  flyby(pan, size, near) {
    if (!this.fresh('flyby', near > .7 ? .05 : .1)) return;
    if (this.clip(size > 2.6 ? 'flybyBig' : 'flyby', { rate: clamp(1.35 - size * .16, .62, 1.3), loose: .08, vol: .16 + near, pan: pan * .3, panTo: pan * 1.5 })) return;
    const f = 1 / (.7 + size * .32);
    this.hiss({ type: 'bandpass', from: 420 * f, peak: 1900 * f, to: 240 * f, q: 1.1, attack: .11, decay: .34 + size * .05, vol: .1 + near * .42, pan: pan * .35, panTo: pan * 1.4 });
    if (size > 2) this.hiss({ brown: true, from: 260, to: 70, attack: .15, decay: .6, vol: .2 + near * .4, pan: pan * .4, panTo: pan });
  }
  closeCall(pan) { this.ping(this.note(9, 24), { at: .05, vol: .45, pan }); }
  boostOn() {
    if (this.clip('boostOn')) return;
    this.hiss({ type: 'bandpass', from: 240, peak: 2600, to: 900, q: .9, attack: .2, decay: .5, vol: .42, wet: .15 });
    this.tone({ type: 'sawtooth', from: 62, to: 205, glide: .32, attack: .05, decay: .5, vol: .15, cut: 420, cutTo: 2400 });
    this.tone({ from: 46, to: 72, attack: .02, decay: .45, vol: .4 });
  }
  boostOff() {
    if (this.clip('boostOff')) return;
    this.hiss({ type: 'bandpass', from: 1700, to: 240, attack: .02, decay: .42, vol: .16 });
    this.tone({ type: 'sawtooth', from: 165, to: 58, glide: .35, decay: .34, vol: .07, cut: 900, cutTo: 200 });
  }
  sputter() {
    if (!this.fresh('sputter', .5)) return;
    for (const at of [0, .08, .15]) { this.hiss({ type: 'bandpass', from: 900, decay: .05, vol: .3, at }); this.tone({ type: 'square', from: 92, to: 58, decay: .07, vol: .08, cut: 700, at }); }
  }
  roll(dir) {
    if (this.clip('roll', { pan: dir * .25 })) return;
    this.hiss({ type: 'bandpass', from: 480, peak: 2300, to: 700, attack: .08, decay: .16, vol: .32, pan: -dir * .8, panTo: dir * .8 });
    this.hiss({ type: 'bandpass', from: 600, peak: 2900, to: 500, at: .19, attack: .08, decay: .22, vol: .26, pan: dir * .8, panTo: -dir * .6 });
  }
  deflect(pan) {
    if (this.clip('deflect', { pan, loose: .07 })) return;
    this.bell({ freq: rand(1650, 2300), ratio: 1.41, index: 2.6, decay: .26, vol: .12, pan, wet: .25 });
    this.tone({ type: 'triangle', from: 2800, to: 5600, decay: .08, vol: .05, pan });
  }

  /* ----- trouble ----- */
  hurt(pan) {
    this.dip(.7, .7);
    for (const at of [.2, .3]) this.tone({ type: 'square', from: 1244, decay: .055, vol: .05, cut: 3200, at });
    if (this.clip('hurt', { pan: pan * .6 })) return;
    this.hiss({ brown: true, from: 2600, to: 120, decay: .55, vol: 1, pan, wet: .2 });
    this.tone({ type: 'sawtooth', from: 190, to: 36, glide: .3, decay: .42, vol: .26, cut: 1700, cutTo: 180, pan });
    this.hiss({ type: 'bandpass', from: 1900, to: 500, q: .5, decay: .3, vol: .6, pan });
    [213, 341, 529, 797, 1201].forEach((f, i) => this.tone({ type: 'triangle', from: f * rand(.97, 1.03), decay: .55 - i * .08, vol: .085, pan: pan * .5, wet: .2 }));
  }
  alarm() { this.tone({ type: 'square', from: 880, hold: .05, decay: .06, vol: .055, cut: 2600 }); this.tone({ type: 'square', from: 659, at: .15, hold: .05, decay: .09, vol: .055, cut: 2600 }); }
  charge(pan) { this.clip('charge', { pan }) || this.tone({ type: 'triangle', from: 290, to: 1050, glide: .44, attack: .36, decay: .1, vol: .1, pan, wobble: 24 }); }
  foeShot(pan, near = 1) {
    if (!this.fresh('foe', .05) || this.clip('foeShot', { pan, near, loose: .06 })) return;
    this.tone({ type: 'square', from: 640, to: 140, glide: .2, decay: .22, vol: .1, cut: 2400, cutTo: 420, pan });
    this.tone({ from: 250, to: 82, decay: .19, vol: .2, pan });
    this.hiss({ type: 'bandpass', from: 1500, to: 400, decay: .08, vol: .1, pan });
  }
  heavy(pan, near = 1) {
    if (!this.fresh('heavy', .09) || this.clip('heavy', { pan, near, loose: .06 })) return;
    this.hiss({ brown: true, from: 3000, to: 160, decay: .3, vol: .7, pan }); this.tone({ from: 190, to: 44, decay: .26, vol: .5, pan });
  }
  /* a sniper: the climb is your warning, then the beam */
  lanceCharge(pan) { this.clip('lanceCharge', { pan: pan * .7, loose: 0 }) || this.tone({ type: 'sawtooth', from: 210, to: 2100, glide: 1.2, attack: 1.1, decay: .12, vol: .1, pan, cut: 3600 }); }
  lanceShot(pan) { if (this.clip('lanceShot', { pan: pan * .6 })) return; this.tone({ type: 'sawtooth', from: 2000, to: 70, glide: .25, decay: .5, vol: .3, cut: 6000, cutTo: 300, pan }); this.hiss({ type: 'bandpass', from: 5000, to: 400, decay: .4, vol: .7, pan }); }
  clank(pan, near = 1) { if (!this.fresh('ping', .12) || this.clip('ping', { pan, near, loose: .1 })) return; this.bell({ freq: rand(900, 1300), ratio: 1.53, index: 1.6, decay: .2, vol: .07, pan }); }
  mites(pan, near = 1) { this.clip('mites', { pan, near, loose: .08 }) || this.tone({ type: 'square', from: 520, to: 900, decay: .5, vol: .06, wobble: 34, cut: 2600, pan }); }
  siren() { this.bossIn(); this.dip(.3, 2.6); if (this.clip('siren', { loose: 0, rate: this.pitch })) return; for (const at of [0, 1.3]) { this.tone({ type: 'sawtooth', from: 73, to: 70, at, attack: .1, hold: .8, decay: .3, vol: .3, cut: 900 }); this.tone({ type: 'square', from: 440, to: 587, glide: .4, at, attack: .02, hold: .6, decay: .2, vol: .05, cut: 2400 }); } }
  bossDown() { this.release(1.1); this.rest = this.ctx.currentTime + 5.6; this.dip(.8, 4.5); if (this.clip('bossDown', { loose: 0 })) return; for (const [at, size] of [[0, .8], [300, .6], [520, 1], [860, .7], [1060, 1.2], [1800, 1.8]]) setTimeout(() => { this.last.boom = -9; this.boom(size, rand(-.6, .6)); }, at); }
  foeDown(pan, near = 1) {
    if (this.muffled() || this.clip('foeDown', { pan, near, loose: .07 }) && this.clip('whine', { pan, near, loose: .12 })) return;
    this.boom(.5, pan);
    this.tone({ type: 'square', from: 1180, to: 88, glide: .44, decay: .46, vol: .075, cut: 2800, cutTo: 420, wobble: 26, pan, wet: .15 });
  }

  /* ----- rewards ----- */
  shield() {
    [4, 5, 6, 8].forEach((n, i) => this.ping(this.note(n, 24), { at: i * .07, vol: .6, echo: .25, wet: .2 }));
    this.hiss({ type: 'bandpass', from: 500, peak: 2400, to: 1200, attack: .26, decay: .4, vol: .1 });
  }
  power() {
    for (let i = 0; i < 7; i++) this.tone({ type: 'square', from: this.note(3 + i, 12), at: i * .045, decay: .09, vol: .07, cut: 3600, echo: .15 });
    this.tone({ type: 'sawtooth', from: 110, to: 660, glide: .32, attack: .04, decay: .34, vol: .09, cut: 500, cutTo: 3500 });
  }

  /* invincible: the hull turns to chrome, enemies crumple against it, and it wears off */
  iron() { this.dip(.5, 1.6); this.clip('iron', { loose: 0 }) || [4, 6, 8, 10, 12].forEach((n, i) => this.ping(this.note(n, 24), { at: i * .07, vol: .8, echo: .3, wet: .3 })); }
  smash(pan) { if (!this.fresh('smash', .09) || this.clip('smash', { pan: pan * .5, loose: .08 })) return; this.last.boom = -9; this.boom(1.1, pan); this.bell({ freq: 420, ratio: 1.41, index: 3, decay: .4, vol: .16, pan, wet: .2 }); }
  ironOff() { this.clip('ironOff', { loose: 0 }) || this.tone({ type: 'triangle', from: 880, to: 150, decay: .5, vol: .16 }); }
  /* the late tech: lightning between hulls, a turret's snap, and the shockwave from a roll */
  arc(pan, near = 1) { if (!this.fresh('arc', .12) || this.clip('zap', { pan, near: Math.max(.45, near), loose: .1 })) return; this.hiss({ type: 'highpass', from: 2600, decay: .12, vol: .2, pan }); this.tone({ type: 'sawtooth', from: 160, to: 90, decay: .14, vol: .1, cut: 4200, wobble: 60, pan }); }
  ward(pan, near = 1) { if (!this.fresh('ward', .06) || this.clip('ward', { pan: pan * .7, near: Math.max(.6, near), loose: .09 })) return; this.tone({ type: 'triangle', from: 5200, to: 1700, decay: .035, vol: .1, pan }); }
  pulse() { this.dip(.25, .5); if (this.clip('pulse', { loose: .03 })) return; this.tone({ from: 230, to: 40, glide: .1, decay: .3, vol: .6 }); this.hiss({ type: 'bandpass', from: 5200, to: 420, q: .7, decay: .4, vol: .5 }); }
  /* new hardware locks on, then a run up the chord, higher for every level */
  rack() { this.clip('rack', { loose: 0 }) || this.tone({ type: 'square', from: 160, to: 60, at: .2, decay: .08, vol: .16, cut: 900 }); }
  upgrade(n) { for (let i = 0; i < 5; i++) this.ping(this.note(1 + n + i * 2, 24), { at: .3 + i * .07, vol: .5, echo: .3, wet: .15 }); this.tone({ type: 'sawtooth', from: 98, to: 392, glide: .4, at: .28, attack: .05, decay: .4, vol: .07, cut: 420, cutTo: 2800 }); }

  /* ----- big moments ----- */
  launch() {
    if (this.clip('launch', { loose: 0 })) return;
    for (const at of [0, .13]) { this.hiss({ type: 'bandpass', from: 760, q: 3, decay: .06, vol: .6, at }); this.tone({ type: 'square', from: 150, to: 62, decay: .07, vol: .12, cut: 900, at }); }
    this.hiss({ brown: true, from: 160, peak: 2600, to: 300, at: .24, attack: .55, decay: 1.4, vol: .85, wet: .2 });
    this.tone({ type: 'sawtooth', from: 36, to: 122, glide: .9, at: .24, attack: .3, decay: 1, vol: .2, cut: 200, cutTo: 1500 });
    this.tone({ from: 38, to: 62, at: .24, attack: .1, decay: 1.3, vol: .5 });
    this.hiss({ type: 'bandpass', from: 420, peak: 2400, to: 500, q: .5, at: .24, attack: .6, decay: 1.2, vol: .34, wet: .15 });
  }
  warp() {
    this.dip(.6, 2.8); this.release(1.28, 1.8); this.rest = this.ctx.currentTime + 3; // play() cuts that short at the bang
    if (this.clip('warp', { loose: 0 })) return;
    this.hiss({ type: 'bandpass', from: 180, to: 5200, q: .8, attack: 1.2, decay: .12, vol: .42 });
    for (let i = 0; i < 4; i++) this.tone({ type: 'sawtooth', from: this.note(i), to: this.note(i) * 4, attack: 1.15, decay: .16, vol: .06, cut: 380, cutTo: 5200, pan: i / 2 - .75 });
    this.tone({ from: 94, to: 25, glide: 1.1, at: 1.32, decay: 1.7, vol: .95 });
    this.hiss({ brown: true, from: 3200, to: 70, at: 1.32, decay: 1.9, vol: .8, wet: .5 });
    this.hiss({ type: 'bandpass', from: 3000, to: 380, q: .5, at: 1.32, decay: 1.5, vol: .6, wet: .3 });
    for (let i = 0; i < 6; i++) this.bell({ freq: this.note(4 + i, 12), ratio: 2, index: 1.2, at: 1.36 + i * .05, decay: 2.2, vol: .065, echo: .3, wet: .4, pan: i % 2 ? .5 : -.5 });
  }
  crash() {
    this.release(1.4); this.rest = this.ctx.currentTime + 4.4; this.close(420, 1.2); if (this.clip('crash', { loose: 0 })) return;
    this.last.boom = -9; this.boom(1.5, 0);
    setTimeout(() => this.boom(.8, -.6), 170);
    setTimeout(() => this.boom(1.1, .6), 420);
    this.tone({ type: 'sawtooth', from: 430, to: 34, glide: 1.3, decay: 1.5, vol: .13, cut: 1900, cutTo: 150 });
  }
  over() { [7, 5, 4, 2].forEach((n, i) => this.ping(this.note(n, 24), { at: .3 + i * .17, vol: .55, wet: .4, echo: .2 })); }
  record() { [4, 6, 7, 8, 10, 12].forEach((n, i) => this.ping(this.note(n, 24), { at: .75 + i * .09, vol: .65, echo: .3, wet: .25 })); }
  tap() { if (this.clip('tap')) return; this.tone({ type: 'triangle', from: 560, to: 860, decay: .07, vol: .16 }); this.hiss({ type: 'highpass', from: 6000, decay: .015, vol: .06 }); }

  /* ----- engine: runs all the time, follows the throttle -----
     A low saw pair for headphones, a second pair an octave and a half up so
     that phone speakers carry it too, a jet of air, and a turbine whine. */
  startEngine() {
    if (this.eng || bank.buf) return; // only until the recorded loops are in
    const { ctx } = this, e = this.eng = {};
    const osc = (type, f, v, to) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(this.gain(v, to)); o.start(); return o; };
    const drive = ctx.createWaveShaper();
    drive.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 2.2));
    drive.connect(this.gain(.34, this.motor));
    e.lp = this.filter('lowpass', 420, 1.6, drive);
    e.a = osc('sawtooth', 48, .42, e.lp); e.b = osc('sawtooth', 48.7, .42, e.lp);
    e.c = osc('sawtooth', 144, .4, e.lp); e.d = osc('square', 145.4, .3, e.lp);
    e.flutter = osc('sine', 15, 40, e.lp.frequency);
    const air = ctx.createBufferSource(); air.buffer = this.white; air.loop = true;
    e.air = this.gain(.1, this.motor); e.bp = this.filter('bandpass', 700, .5, e.air); air.connect(e.bp); air.start();
    e.whineG = this.gain(.012, this.motor); e.whine = osc('triangle', 620, 1, e.whineG);
    this.motor.gain.setTargetAtTime(MIX.engine, ctx.currentTime, .4);
  }
  /* two recorded loops, cruise and afterburner, blended and re-pitched by the throttle */
  startLoops() {
    const run = (name, to) => { const s = this.ctx.createBufferSource(), a = SHEET[name][0][0] + bank.shift + .12, len = SHEET[name][0][1] - .24, g = this.gain(0, to); s.buffer = bank.buf; s.loop = true; s.loopStart = a; s.loopEnd = a + len; s.connect(g); s.start(0, a + rand(len * .75)); return { rate: s.playbackRate, gain: g.gain }; };
    this.jet = this.gain(1, this.duck); this.loops = [run('engine', this.jet), run('afterburner', this.jet), run('beam', this.sfx)];
    if (this.eng) { this.motor.gain.cancelScheduledValues(0); this.motor.gain.setTargetAtTime(0, this.ctx.currentTime, .2); }
  }
  engine(throttle, boost, lean, level = 1) {
    if (!level) this.lances(0);
    if (bank.buf && !this.loops) this.startLoops();
    if (this.loops) {
      const [cruise, burn] = this.loops, t = this.ctx.currentTime, to = (p, v) => { if (Math.abs(v - (p.now ?? 1e9)) > Math.abs(v) * .008 + 1e-4) { p.now = v; p.setTargetAtTime(v, t, .09); } };
      to(cruise.rate, .8 + throttle * .3 + boost * .3 + lean * .07); to(cruise.gain, level * LEVEL.engine * (.75 + throttle * .4 + lean * .25)); to(burn.rate, .88 + throttle * .14 + Math.min(boost, 2) * .1 + lean * .04); to(burn.gain, level * LEVEL.afterburner * Math.min(boost, 1.3)); return;
    }
    const e = this.eng; if (!e) return;
    const t = this.ctx.currentTime, to = (p, v, k = .08) => { if (Math.abs(v - (p.now ?? 1e9)) > Math.abs(v) * .006 + 1e-5) { p.now = v; p.setTargetAtTime(v, t, k); } }, f = 42 + throttle * 20 + boost * 34;
    to(e.a.frequency, f); to(e.b.frequency, f * 1.013); to(e.c.frequency, f * 3); to(e.d.frequency, f * 3.03);
    to(e.lp.frequency, 620 + throttle * 420 + boost * 1500 + lean * 380);
    to(e.bp.frequency, 600 + throttle * 380 + boost * 850 + lean * 300);
    to(e.air.gain, .09 + throttle * .1 + boost * .34 + lean * .1);
    to(e.whine.frequency, 520 + throttle * 380 + boost * 900 + lean * 60); to(e.whineG.gain, .012 + boost * .035);
    to(this.motor.gain, MIX.engine * level * (.72 + throttle * .22 + boost * .8), .15);
  }

  /* ----- the score -----
     The game says where it is and how hot things are; this keeps the right track turning at the right intensity.
     heat: 0 title and game over, 1 nothing near, 2 a fight, 3 all-out. boss: 0 none, 1 hunting, 2 its core is open */
  follow(sector, heat, boss) { Object.assign(this.scene, { sector, heat, boss }); }
  get semi() { return this.scene.sector > 8 ? 2 : this.scene.sector > 4 ? 1 : 0; } // later sectors run a little higher and faster
  get pitch() { return 2 ** (this.semi / 12); }
  get track() { const own = this.scene.sector % 2 ? 'fight1' : 'fight2', any = reels[own] ? own : ['fight1', 'fight2'].find(n => reels[n]) || own; return this.scene.boss && (reels.boss || !reels[any]) ? 'boss' : any; } // or the nearest thing that has loaded
  /* a new sector: straight in on the first beat */
  play(n) {
    this.song = SONGS[n % SONGS.length]; if (this.step !== undefined) this.step -= this.step % 32;
    this.follow(n + 1, 1, 0); this.release(.12); this.rest = 0; const now = this.ctx.currentTime;
    if (reels[this.track]) this.thread(this.track, n ? 1 : 0, now + (n ? .03 : .25), n ? .004 : .5);
  }
  /* put a track on, from its first bar */
  thread(name, lane, at, fade = .004) {
    const T = SCORE[name], d = { name, T, semi: this.semi, rate: this.pitch, t0: at }; d.bar = T.bar / d.rate;
    this.spin(d, lane, at, 0, fade); this.deck = d; this.turn = at; this.calm = at + 7;
  }
  spin(d, lane, at, pos, fade) {
    const { ctx } = this, r = reels[d.name], s = ctx.createBufferSource(), g = this.gain(0, this.reel), a = d.T.lanes[lane] + r.shift;
    s.buffer = r.buf; s.loop = true; s.loopStart = a; s.loopEnd = a + d.T.bar * d.T.bars; s.playbackRate.value = d.rate; s.connect(g);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + fade); s.start(at, a + pos); d.prev = d.src && { src: d.src, out: d.out }; d.src = s; d.out = g.gain; d.lane = lane;
  }
  /* on the next bar line, move to another lane, or to another track. Going up, air rushes in and something lands on the beat */
  swap(lane, name = this.deck.name) {
    const d = this.deck, now = this.ctx.currentTime, k = Math.max(1, Math.ceil((now + .09 - d.t0) / d.bar)), at = d.t0 + k * d.bar, len = d.T.bar * d.T.bars, lead = .03, fresh = name !== d.name || name === 'boss';
    if (this.scene.heat && (lane > d.lane || fresh)) {
      const wait = at - now - .02, [, rise] = SCORE[name].rise, cut = Math.max(0, rise - wait * this.pitch); this.stings = [wait > .3 && this.sting(name, 'rise', at - (rise - cut) / this.pitch, .8, cut), this.sting(name, 'hit', at, .9)].filter(Boolean);
    }
    d.out.setValueAtTime(1, at - lead); d.out.linearRampToValueAtTime(0, at - .002); d.src.stop(at + .01);
    if (fresh) { const old = { src: d.src, out: d.out }; this.thread(name, lane, at); this.deck.prev = old; } else { this.spin(d, lane, at - lead, ((k * d.T.bar - lead * d.rate) % len + len) % len, lead - .004); this.turn = at; }
  }
  sting(name, what, at, vol, skip = 0) { const s = this.ctx.createBufferSource(), r = reels[name], [a, len] = SCORE[name][what]; s.buffer = r.buf; s.playbackRate.value = this.pitch; s.connect(this.gain(vol, this.reel)); s.start(at, a + r.shift + skip, len - skip); return s; }
  /* let go of the tape: it drags to a stop, or races away when `to` is above 1 */
  release(sec, to = .04) {
    const d = this.deck, t = this.ctx.currentTime; this.deck = null; if (!d) return;
    let on = d; if (t < this.turn - .03) { d.src.stop(t); for (const s of this.stings) s.stop(t); on = d.prev; } if (!on) return; // the next lane was cued but hadn't come in yet
    on.out.cancelScheduledValues(t); on.out.setValueAtTime(1, t); on.out.linearRampToValueAtTime(.7, t + sec * .7); on.out.linearRampToValueAtTime(0, t + sec);
    const p = on.src.playbackRate; p.setValueAtTime(d.rate, t); p.linearRampToValueAtTime(d.rate * to, t + sec); on.src.stop(t + sec + .02);
  }
  /* the siren goes: the tape stops, two bars of drums close in, then the boss's own track */
  bossIn() {
    this.scene.boss = 1; if (!reels.boss) return; const at = this.ctx.currentTime + .03, len = SCORE.boss.intro[1] / this.pitch;
    this.release(.5); this.thread('boss', 0, at + len); this.stings = [this.sting('boss', 'intro', at, 1)];
  }
  /* called about 25 times a second */
  schedule() {
    const now = this.ctx.currentTime, { heat, boss } = this.scene, d = this.deck, name = this.track, want = name === 'boss' ? boss - 1 : boss ? 2 : Math.max(0, heat - 1);
    if (!d) {
      if (now < this.rest) return;
      if (reels[name]) { this.thread(name, 0, now + .05, heat ? .3 : 1.2); // out of a silence it always builds up from the bottom
         if (!heat) this.close(900, .05); } else this.live(now);
      return;
    }
    const n = Math.floor((now + .02 - d.t0) / d.bar) % d.T.bars; if (n !== d.now) { d.now = n; this.chord = d.T.chords[(n + d.T.bars) % d.T.bars].map(m => m + d.semi); }
    if (now > this.turn) {
      const lane = Math.min(want, d.T.lanes.length - 1); if (lane >= d.lane) this.calm = now + 5; // it steps up at once, and down only after things have been quieter for a while
      if (d.name !== name && reels[name]) this.swap(Math.min(want, SCORE[name].lanes.length - 1), name); else if (lane > d.lane) this.swap(lane); else if (lane < d.lane && now > this.calm) { this.swap(d.lane - 1); this.calm = this.turn + 3; }
    }
    if (this.star) { // a bright run over the top while you're invincible, in step with the track
      const q = d.bar / d.T.steps, run = d.T.steps === 12 ? [0, 2, 4, 7, 4, 2] : [0, 2, 3, 5, 7, 5, 3, 2]; let i = Math.ceil((Math.max(now, this.lit) - d.t0) / q);
      for (let t; (t = d.t0 + i * q) < now + .17; i++) { this.ping(this.note(4 + run[((i % run.length) + run.length) % run.length], 24), { at: Math.max(0, t - now), vol: i % 4 ? .2 : .32, echo: .14, pan: i % 2 ? .35 : -.35 }); this.lit = t + q * .5; }
    }
  }
  /* the live stand-in: a sixteenth-note analogue-style sequence, a pad and light drums */
  live(now) {
    if (this.step === undefined) this.step = 0; if (!(this.next > now - .25)) this.next = now + .05;
    while (this.next < now + .17) { this.beat(this.step++, this.next - now); this.next += 15 / this.song.bpm; }
  }
  beat(n, at) {
    const { song } = this, heat = Math.min(2, this.scene.heat), s = n % 16, bus = this.music;
    this.chord = song.chords[(n >> 5) % 4];
    if (n % 32 === 0) this.pad(at, 120 / song.bpm * 4);
    const sweep = .5 + .5 * Math.sin(n * .031), i = song.seq[s];
    if (heat > 0 || s % 2 === 0) {
      const f = this.note(i), v = (s % 4 === 0 ? .2 : .13) * (heat ? 1 : .6);
      this.tone({ type: 'sawtooth', from: f * 2, at, decay: .2, vol: v, cut: 800 + sweep * 1500 + heat * 700, cutTo: 260, q: 6, bus });
      this.tone({ type: 'square', from: f / (i > 3 ? 2 : 1), at, decay: .15, vol: v * .6, cut: 460, bus });
    }
    if (this.star) this.ping(this.note(4 + [0, 2, 3, 5, 7, 5, 3, 2][s % 8], 24), { at, vol: s % 4 ? .16 : .26, echo: .14, pan: s % 2 ? .35 : -.35 }); // a bright run over the top while you're invincible
    if (heat && (s === 2 || s === 5 || s === 8 || s === 11 || s === 14) && (n >> 6) % 2) this.tone({ type: 'triangle', from: this.note(4 + (s + (n >> 4)) % 6, 12), at, decay: .22, vol: .05, bus, echo: .22, pan: s % 2 ? .3 : -.3 });
    if (heat && s % 4 === 0 && (heat > 1 || s % 8 === 0)) this.tone({ from: 138, to: 42, glide: .11, at, decay: .2, vol: heat > 1 ? .5 : .34, bus });
    if (heat > 1 && s % 4 === 2) this.hiss({ type: 'highpass', from: 8200, at, decay: .045, vol: .085, bus });
    if (heat > 1 && s % 8 === 4) this.hiss({ type: 'bandpass', from: 1900, to: 1200, q: .9, at, decay: .13, vol: .2, bus, wet: .12 });
  }
  pad(at, len) {
    this.chord.forEach((m, i) => {
      for (const cents of [-7, 7]) this.tone({ type: 'sawtooth', from: midi(m + 12 + cents / 100), at, attack: len * .3, hold: len * .35, decay: len * .5, vol: .036, cut: 760 + Math.min(2, this.scene.heat) * 420, cutTo: 420, bus: this.music, pan: (i / 1.5 - 1) * .5 * Math.sign(cents), wet: .25 });
    });
  }
}

/* The page's handle on all of that. S.laser(1) and so on do nothing until the
   first tap has unlocked audio, or while sound is switched off. */
const audio = {
  ctx: null, synth: null, grace: 0, woken: false, reels: () => Object.keys(reels),
  /* setting up takes a moment, so it's done while the page loads and not on your first tap. Until that tap it makes no sound */
  prepare() {
    const AC = window.AudioContext || window.webkitAudioContext; if (this.ctx || !AC) return;
    try {
      this.ctx = new AC({ latencyHint: 'interactive' }); if (this.ctx.state === 'running') this.ctx.suspend();
      this.synth = new Synth(this.ctx);
      this.apply();
      setInterval(() => { if (this.live() && settings.music) this.synth.schedule(); }, 40);
    } catch { this.ctx = this.synth = null; }
  },
  wake() {
    this.prepare(); if (!this.ctx) return;
    if (!this.woken) try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* only on newer iPhones: play even with the silent switch on */ }
    if (this.ctx.state !== 'running' || !this.woken) { this.grace = performance.now() + 800; this.ctx.resume().catch(() => {}); } this.woken = true;
  },
  // just after a wake-up call sounds are queued, and play the moment the audio clock starts
  live() { return this.woken && !!this.synth && (this.ctx.state === 'running' || performance.now() < this.grace); },
  apply() {
    if (!this.synth) return;
    const t = this.ctx.currentTime;
    this.synth.out.gain.setTargetAtTime(settings.sound ? MIX.master : 0, t, .03);
    this.synth.music.gain.setTargetAtTime(settings.music ? MIX.music : 0, t, .08);
  }
};
const S = new Proxy({}, { get: (_, name) => (...args) => { if (audio.live() && settings.sound) audio.synth.fx(name, ...args); } });
