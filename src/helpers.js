/* ==========================================================================
   RINGFALL
   A one-file game: sound, world and game logic, in that order.
   ========================================================================== */
const $ = id => document.getElementById(id);
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const easeOut = t => 1 - (1 - t) ** 3;
const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const settings = { sound: true, music: true, auto: matchMedia('(pointer: coarse)').matches, invert: false, buzz: true, film: true };
const save = () => { try { localStorage.setItem('ringfall', JSON.stringify({ settings, best: G.best, pick: G.pick, met: [...met] })); } catch { /* storage is off */ } };

