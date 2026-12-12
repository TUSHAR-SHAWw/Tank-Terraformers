'use strict';
// screen constants and small maths/DOM helpers
/* =====================================================================
   TANK TERRAFORMERS — core: utils, audio, themes, destructible terrain
   ===================================================================== */
let VW = 1280, VH = 720;   // world size in game units: set from the window by applyWorldSize() (ui/stage.js) before each new map
let GRAV = TUNE.physics.gravity, SPEED = TUNE.physics.powerSpeed, WINDK = TUNE.physics.windForce;   // let (not const) only so js/tuning-panel.js can change them live; harmless without it
const TAU = Math.PI * 2, DEG = Math.PI / 180;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const rint = (a, b) => Math.floor(rnd(a, b + 1));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const pick = a => a[(Math.random() * a.length) | 0];
const hyp = Math.hypot;
const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const rgb = c => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
