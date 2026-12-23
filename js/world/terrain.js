'use strict';
// map themes and destructible terrain (T)
/* ------------------------------------------------------------ THEMES */
const THEMES = [
  { name: 'Emerald Dusk', sky: [[0, '#12123a'], [.45, '#5a3a96'], [.8, '#f0866a'], [1, '#ffd9a0']], sun: { x: .78, y: .6, r: 74, c: '#fff1c9' }, mtn: ['#4a3f86', '#352f6e'], top: [104, 222, 96], hi: [196, 252, 150], d1: [150, 98, 60], d2: [62, 40, 40], stars: true, amb: 'fireflies', ambC: '#d8ff9a' },
  { name: 'Sunbaked', sky: [[0, '#2b72d0'], [.55, '#86c8f0'], [1, '#fff0c2']], sun: { x: .2, y: .22, r: 54, c: '#fffbe0' }, mtn: ['#d9a56a', '#b9824e'], top: [244, 205, 125], hi: [255, 238, 176], d1: [205, 140, 80], d2: [116, 70, 52], stars: false, amb: 'dust', ambC: '#fff2c4' },
  { name: 'Frostbite', sky: [[0, '#0a1636'], [.5, '#2a5a96'], [1, '#cfeaf8']], sun: { x: .25, y: .3, r: 44, c: '#e8f6ff' }, mtn: ['#6f9bc8', '#4e7ba8'], top: [246, 252, 255], hi: [255, 255, 255], d1: [150, 196, 230], d2: [56, 96, 150], stars: true, amb: 'snow', ambC: '#ffffff' },
  { name: 'Cinder', sky: [[0, '#160404'], [.5, '#5c1810'], [1, '#ff9a3c']], sun: { x: .7, y: .72, r: 96, c: '#ffcf80' }, mtn: ['#3d1612', '#2a0e0e'], top: [92, 78, 84], hi: [160, 134, 130], d1: [118, 64, 54], d2: [46, 26, 32], glow: true, stars: false, amb: 'embers', ambC: '#ff9a3c' },
  { name: 'Neon Reef', sky: [[0, '#0c0220'], [.5, '#3a0ca3'], [.85, '#f72585'], [1, '#ffb36b']], sun: { x: .5, y: .66, r: 84, c: '#ffe0f5' }, mtn: ['#40208a', '#2a1366'], top: [214, 110, 255], hi: [255, 196, 255], d1: [110, 70, 180], d2: [44, 28, 92], stars: true, amb: 'fireflies', ambC: '#7cf8ff' }
];

/* ----------------------------------------------------------- TERRAIN */
const SETTLE_DELAY = .42, SETTLE_MAX = 1.6; // seconds the ground waits after the last change before unsupported chunks let go
const BEDROCK = 60, GROUND_RAISE = 60; let BED_Y = VH - BEDROCK;   // BEDROCK: unbreakable floor, rows BED_Y..VH-1 can never be carved away. GROUND_RAISE: px every map type's ground is lifted
const MK = [null, [26, 18, 16, .88], [205, 240, 255, .8], [110, 200, 40, .62], [100, 40, 160, .7], [34, 40, 58, .85], [14, 8, 10, .95], [40, 16, 10, .9]];
const FEAT = [null, [128, 124, 136], [84, 80, 96], [120, 255, 200], [236, 226, 196], [96, 60, 38]];   // 1 rock, 2 dark rock, 3 ore, 4 bone, 5 root
const ORE = [[120, 255, 200], [255, 190, 70], [140, 225, 255], [255, 120, 50], [100, 255, 235]];
const PAL = [
  { g1: '#8cf06e', g2: '#46b852', trunk: '#7a4e34', rock: '#8d8a98', acc: '#ff8ac8' },
  { g1: '#e6cf7a', g2: '#b89c52', trunk: '#8a5a34', rock: '#b8906a', acc: '#5fb35f' },
  { g1: '#ffffff', g2: '#b9dcf5', trunk: '#5a4636', rock: '#9ab4cc', acc: '#bff4ff' },
  { g1: '#7a6a6a', g2: '#4a3c3e', trunk: '#2e2224', rock: '#5e4846', acc: '#ff7a2a' },
  { g1: '#ff7ae0', g2: '#9a5aff', trunk: '#5a2a9a', rock: '#6a4aa8', acc: '#7cf8ff' }];
const PW = [
  [['tuft', 34], ['flower', 14], ['bush', 14], ['tree', 13], ['rock', 14], ['mush', 11]],
  [['tuft', 26], ['cactus', 24], ['rock', 22], ['bush', 16], ['skull', 12]],
  [['pine', 28], ['mound', 18], ['crystal', 16], ['rock', 16], ['tuft', 22]],
  [['dead', 24], ['rock', 24], ['vent', 14], ['crystal', 14], ['tuft', 24]],
  [['mush', 26], ['coral', 26], ['crystal', 22], ['tuft', 26]]];
const FLOWER = ['#ff8ac8', '#ffd24a', '#ffffff', '#9ad8ff', '#ff9a6a'];
const SMARK = { std: [1, 1, 1, '#ff8a3c'], small: [1, .9, 0, '#ff8a3c'], tiny: [1, .6, 0, ''], nuke: [1, 1.25, 1, '#ff8a3c'], fire: [7, 1.1, 0, '#ff6a2a'], acid: [3, 1, 0, '#9aff4a'], ice: [2, 1.1, 1, '#bff4ff'], elec: [5, .9, 0, '#8adfff'], void: [4, 1.1, 1, '#c27aff'] };
const n_hasWorld = () => typeof World !== 'undefined' && World && World.crush;
const T = {
  mask: null, mk: null, ft: null, bz: null, sky: null, skyV: -1, sky0: null, vs: null, comp: null, stk: null,
  cause: null, epoch: 0, chunks: [], need: false, cd: 0, waited: 0, sb: [0, 0, 0, 0], sbOn: false, lutFor: null, lr: new Float32Array(256), lg: new Float32Array(256), lb: new Float32Array(256),
  noise: null,
  colN: null,
  theme: THEMES[0],
  cv: null, cx: null, img: null, d32: null,
  dirty0: 0, dirty1: -1, version: 0, aw: 0, ah: 0,
  /** (Re)build every per-pixel buffer for the current world size VW x VH. Cheap no-op when the size did not change. */
  init() {
    if (this.aw === VW && this.ah === VH && this.mask) return;
    this.aw = VW; this.ah = VH; BED_Y = VH - BEDROCK;
    const n = VW * VH;
    this.mask = new Uint8Array(n); this.mk = new Uint8Array(n); this.ft = new Uint8Array(n); this.bz = new Uint8Array(n);
    this.sky = new Int16Array(VW); this.sky0 = new Int16Array(VW); this.skyV = -1;
    this.vs = new Uint32Array(n); this.comp = new Int32Array(n); this.stk = new Int32Array(n);
    this.noise = new Uint8Array(n); this.colN = new Float32Array(VW);
    this.chunks.length = 0; this.need = false; this.sbOn = false; this.dirty0 = VW; this.dirty1 = -1; this.version++;
    this.cv = document.createElement('canvas'); this.cv.width = VW; this.cv.height = VH;
    this.cx = this.cv.getContext('2d');
    // CPU-side staging canvas: putImageData never touches the (GPU) terrain canvas, only a small blit does
    this.sc = document.createElement('canvas'); this.sc.width = VW; this.sc.height = VH;
    this.scx = this.sc.getContext('2d', { willReadFrequently: true });
    this.img = this.scx.createImageData(VW, VH);
    this.d32 = new Uint32Array(this.img.data.buffer);
    for (let i = 0; i < n; i++) this.noise[i] = (Math.random() * 256) | 0;
  },
  /** Make the map bigger while a match is running: addL columns are added on the left, nw-ow-addL on the right, and nh-oh rows of sky on top.
      Everything that exists stays exactly as it is (craters included), moved by (addL, addT); the new columns get fresh terrain that
      continues the ground height at each seam. Only call when nothing is moving. The caller moves tanks and scenery. */
  grow(nw, nh, addL, addT) {
    const ow = this.aw, oh = this.ah, old = { mask: this.mask, mk: this.mk, ft: this.ft, bz: this.bz, noise: this.noise, sky0: this.sky0, colN: this.colN };
    const oldSky = this.getSky(true).slice();
    VW = nw; VH = nh; this.aw = 0; this.init();                                   // fresh zeroed buffers at the new size
    for (const k of ['mask', 'mk', 'ft', 'bz', 'noise']) { const a = old[k], b = this[k]; for (let y = 0; y < oh; y++) b.set(a.subarray(y * ow, (y + 1) * ow), (y + addT) * nw + addL); }
    for (let x = 0; x < ow; x++) { this.sky0[x + addL] = old.sky0[x] + addT; this.colN[x + addL] = old.colN[x]; }
    const oy = nh - 720, gy = new Float32Array(nw), addR = nw - ow - addL;
    const side = (x0, x1, seamX, h0, dir) => {                                    // ground height for columns x0..x1-1, continuing from h0 at the seam
      const a1 = rnd(36, 66), a2 = rnd(14, 28), f1 = rnd(.0035, .0065), f2 = rnd(.01, .016), p1 = rnd(TAU), p2 = rnd(TAU), mid = rnd(390, 450) - GROUND_RAISE + oy;
      for (let x = x0; x < x1; x++) {
        const d = Math.abs(x - seamX) + 1, r = smooth(0, 160, d), pull = smooth(0, 700, d) * .45;
        gy[x] = clamp(lerp(h0, mid, pull) + r * (a1 * Math.sin(d * f1 + p1) + a2 * Math.sin(d * f2 + p2)), 130 + oy, 545 + oy);
      }
    };
    if (addL > 0) side(0, addL, addL, Math.min(oldSky[0] + addT, 545 + oy), -1);
    if (addR > 0) side(addL + ow, nw, addL + ow - 1, Math.min(oldSky[ow - 1] + addT, 545 + oy), 1);
    for (let pass = 0; pass < 3; pass++) for (const [x0, x1] of [[0, addL], [addL + ow, nw]]) {   // light smoothing, new columns only
      const c = gy.slice(); for (let x = x0 + 1; x < x1 - 1; x++) gy[x] = (c[x - 1] + c[x] + c[x + 1]) / 3;
    }
    for (const [x0, x1] of [[0, addL], [addL + ow, nw]]) for (let x = x0; x < x1; x++) {
      this.colN[x] = Math.random(); for (let i = 0; i < nh; i++) this.noise[i * nw + x] = (Math.random() * 256) | 0;
      for (let y = gy[x] | 0; y < nh; y++) this.mask[y * nw + x] = 1;
    }
    this.skyV = -1; this.dirty0 = 0; this.dirty1 = VW - 1; this.version++;
    { const sk = this.getSky(true); for (const [x0, x1] of [[0, addL], [addL + ow, nw]]) for (let x = x0; x < x1; x++) this.sky0[x] = sk[x]; }   // grass colouring needs the original height of every column
    this.decorate(0, addL); this.decorate(addL + ow, nw);
    this.dirty0 = 0; this.dirty1 = VW - 1; this.version++; this.refresh();
  },
  generate(type, theme, spawns) {
    this.theme = theme;
    if (type === 'random') type = pick(['hills', 'hills', 'hills', 'peaks', 'peaks', 'mound', 'mound', 'valley', 'flats']);
    const gy = new Float32Array(VW);
    const base = rnd(390, 450);
    if (type === 'hills') {
      const a = [rnd(36, 66), rnd(18, 34), rnd(7, 14)], f = [rnd(.0035, .0065), rnd(.01, .016), rnd(.026, .04)], p = [rnd(TAU), rnd(TAU), rnd(TAU)];
      for (let x = 0; x < VW; x++) gy[x] = base + a.reduce((s, A, i) => s + Math.sin(x * f[i] + p[i]) * A, 0);
    } else if (type === 'peaks') {
      const N = VW > 1700 ? 2048 : 1024, pts = new Float32Array(N + 1); pts[0] = rnd(330, 420); pts[N] = rnd(330, 420);
      let amp = 230;
      for (let step = N; step > 1; step >>= 1) {
        const h = step >> 1;
        for (let i = h; i < N; i += step) pts[i] = (pts[i - h] + pts[i + h]) / 2 + (Math.random() * 2 - 1) * amp;
        amp *= 0.56;
      }
      for (let x = 0; x < VW; x++) { const u = x / (VW - 1) * N, i = Math.min(N - 1, u | 0); gy[x] = lerp(pts[i], pts[i + 1], u - i) + 70; }
    } else if (type === 'mound') {
      const w = rnd(130, 190), h = rnd(150, 230), ph = rnd(TAU);
      for (let x = 0; x < VW; x++) gy[x] = base + 30 - h * Math.exp(-Math.pow((x - VW / 2) / w, 2)) + Math.sin(x * .011 + ph) * 18 + Math.sin(x * .027 + ph * 2) * 7;
    } else if (type === 'valley') {
      const ph = rnd(TAU);
      for (let x = 0; x < VW; x++) gy[x] = 540 - 250 * Math.pow(Math.abs(x - VW / 2) / (VW / 2), 1.5) + Math.sin(x * .02 + ph) * 12;
    } else {
      const ph = rnd(TAU);
      for (let x = 0; x < VW; x++) gy[x] = base + 40 + Math.sin(x * .008 + ph) * 12 + Math.sin(x * .03 + ph) * 4;
    }
    // smooth
    for (let pass = 0; pass < 3; pass++) {
      const c = gy.slice();
      for (let x = 0; x < VW; x++) { let s = 0, n = 0; for (let k = -4; k <= 4; k++) { const xx = clamp(x + k, 0, VW - 1); s += c[xx]; n++; } gy[x] = s / n; }
    }
    // flatten spawn pads
    for (const sx of spawns) {
      let s = 0, n = 0; for (let k = -36; k <= 36; k++) { s += gy[clamp(sx + k, 0, VW - 1)]; n++; }
      const avg = s / n;
      for (let k = -70; k <= 70; k++) {
        const x = sx + k; if (x < 0 || x >= VW) continue;
        const w = 1 - smooth(34, 70, Math.abs(k));
        gy[x] = lerp(gy[x], avg, w);
      }
    }
    for (let x = 0; x < VW; x++) { gy[x] = clamp(gy[x] - GROUND_RAISE, 170 - GROUND_RAISE, 585 - GROUND_RAISE) + (VH - 720); this.colN[x] = Math.random(); }   // maps are designed for 720 rows; a taller window just adds sky above
    this.mask.fill(0); this.mk.fill(0); this.ft.fill(0); this.bz.fill(0); this.chunks.length = 0; this.need = false; this.sbOn = false;
    for (let x = 0; x < VW; x++) { const y0 = gy[x] | 0; for (let y = y0; y < VH; y++) this.mask[y * VW + x] = 1; }
    this.dirty0 = 0; this.dirty1 = VW - 1; this.version++;
    this.refresh();
    return type;
  },
  solid(x, y) {
    x = x | 0; y = y | 0;
    if (y >= VH) return true;
    if (x < 0 || x >= VW || y < 0) return false;
    return this.mask[y * VW + x] === 1;
  },
  dirtyOnly(x0, x1) { x0 = Math.floor(x0); x1 = Math.ceil(x1); if (x0 < this.dirty0) this.dirty0 = Math.max(0, x0); if (x1 > this.dirty1) this.dirty1 = Math.min(VW - 1, x1); this.version++; },
  mark(x0, x1, y0 = 0, y1 = VH - 1) {
    x0 = Math.floor(x0); x1 = Math.ceil(x1); y0 = Math.floor(y0); y1 = Math.ceil(y1);
    this.dirtyOnly(x0, x1); this.need = true; this.cd = SETTLE_DELAY; const s = this.sb;
    if (!this.sbOn) { s[0] = x0; s[1] = x1; s[2] = y0; s[3] = y1; this.sbOn = true; } else { s[0] = Math.min(s[0], x0); s[1] = Math.max(s[1], x1); s[2] = Math.min(s[2], y0); s[3] = Math.max(s[3], y1); }
  },
  carve(cx, cy, r) {
    const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(VW - 1, Math.ceil(cx + r));
    const y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(BED_Y - 1, Math.ceil(cy + r)), r2 = r * r;
    let n = 0;
    for (let y = y0; y <= y1; y++) { const dy = y - cy, row = y * VW; for (let x = x0; x <= x1; x++) { const dx = x - cx; if (dx * dx + dy * dy <= r2 && this.mask[row + x]) { this.mask[row + x] = 0; this.mk[row + x] = 0; this.ft[row + x] = 0; this.bz[row + x] = 0; n++; } } }
    if (n) this.mark(x0, x1, y0, y1);
    return n;
  },
  carveRect(x0, y0, x1, y1) {
    x0 = Math.max(0, x0 | 0); x1 = Math.min(VW - 1, x1 | 0); y0 = Math.max(0, y0 | 0); y1 = Math.min(BED_Y - 1, y1 | 0);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const j = y * VW + x; this.mask[j] = 0; this.mk[j] = 0; this.ft[j] = 0; this.bz[j] = 0; }
    this.mark(x0, x1);
  },
  carveLine(x0, y0, x1, y1, r) {
    const d = hyp(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / Math.max(2, r * 0.6)));
    for (let i = 0; i <= n; i++) this.carve(lerp(x0, x1, i / n), lerp(y0, y1, i / n), r);
  },
  addCircle(cx, cy, r) {
    const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(VW - 1, Math.ceil(cx + r));
    const y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(VH - 1, Math.ceil(cy + r)), r2 = r * r;
    for (let y = y0; y <= y1; y++) { const dy = y - cy; for (let x = x0; x <= x1; x++) { const dx = x - cx; if (dx * dx + dy * dy <= r2) this.mask[y * VW + x] = 1; } }
    this.mark(x0, x1);
  },
  addRect(x0, y0, x1, y1) {
    x0 = Math.max(0, x0 | 0); x1 = Math.min(VW - 1, x1 | 0); y0 = Math.max(0, y0 | 0); y1 = Math.min(VH - 1, y1 | 0);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.mask[y * VW + x] = 1;
    this.mark(x0, x1);
  },
  addDome(cx, cy, r1, r2, yMax) {
    const x0 = Math.max(0, Math.floor(cx - r2)), x1 = Math.min(VW - 1, Math.ceil(cx + r2));
    for (let y = Math.max(0, Math.floor(cy - r2)); y <= Math.min(VH - 1, yMax); y++) {
      const dy = y - cy;
      for (let x = x0; x <= x1; x++) { const dx = x - cx, d2 = dx * dx + dy * dy; if (d2 >= r1 * r1 && d2 <= r2 * r2) this.mask[y * VW + x] = 1; }
    }
    this.mark(x0, x1);
  },
  bzAt(x, y) { x = x | 0; y = y | 0; if (x < 0 || x >= VW || y < 0 || y >= VH) return 0; const i = y * VW + x; return this.mask[i] ? this.bz[i] : 0; },
  /** coat the surface inside a sphere with bouncy paint (who = 0 / 1 picks the colour) */
  paintBounce(cx, cy, r, who) {
    const x0 = Math.max(1, Math.floor(cx - r)), x1 = Math.min(VW - 2, Math.ceil(cx + r)), v = who + 1; let n = 0;
    for (let x = x0; x <= x1; x++) {
      const dx = x - cx, h = Math.sqrt(Math.max(0, r * r - dx * dx)); if (h < 1) continue;
      let y = Math.max(0, Math.floor(cy - h)); const ye = Math.min(VH - 1, Math.ceil(cy + h));
      while (y <= ye && !this.mask[y * VW + x]) y++;
      if (y > ye) continue;
      for (let k = 0; k < 7 && y + k < VH; k++) { const j = (y + k) * VW + x; if (this.mask[j]) { this.bz[j] = v; n++; } }
    }
    if (n) this.dirtyOnly(x0, x1);
    return n;
  },
  /** first solid pixel at or below y0 in column x (VH if none) */
  surfaceY(x, y0 = 0) {
    x = clamp(x | 0, 0, VW - 1); let y = Math.max(0, y0 | 0);
    while (y < VH && !this.mask[y * VW + x]) y++;
    return y;
  },
  normal(x, y) {
    let sx = 0, sy = 0, n = 0;
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) if (this.solid(x + dx, y + dy)) { sx += dx; sy += dy; n++; }
    if (!n) return { x: 0, y: -1 };
    const l = hyp(sx, sy);
    if (l < 0.5) return { x: 0, y: -1 };
    return { x: -sx / l, y: -sy / l };
  },
  sample(x, y) {
    x = clamp(x | 0, 0, VW - 1); y = clamp(y | 0, 0, VH - 1);
    for (let k = 0; k < 40; k++) {
      const v = this.d32[Math.min(VH - 1, y + k) * VW + x];
      if (v) return [v & 255, (v >> 8) & 255, (v >> 16) & 255];
    }
    return this.theme.d1;
  },
  scorch(cx, cy, r, st) {
    const M = SMARK[st]; if (!M || r < 1.5) return;
    const band = r * .5 + 5, R = r + band, x0 = Math.max(0, (cx - R) | 0), x1 = Math.min(VW - 2, Math.ceil(cx + R)), y0 = Math.max(0, (cy - R) | 0), y1 = Math.min(VH - 1, Math.ceil(cy + R));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const dx = x - cx, dy = y - cy, d = Math.sqrt(dx * dx + dy * dy); if (d < r - 1 || d > R) continue;   // sqrt is ~4x faster than Math.hypot
      const i = y * VW + x; if (!this.mask[i]) continue;
      const v = Math.min(31, ((1 - (d - r) / band) * (.55 + .9 * this.noise[i] / 255) * M[1] * 31) | 0); if (v < 2) continue;
      if (v * 1.4 >= (this.mk[i] >> 3)) this.mk[i] = M[0] | (v << 3);
    }
    if (M[2] && r >= 14) {
      const n = 3 + (r / 16 | 0), ct = st === 'ice' ? 2 : 6;
      for (let k = 0; k < n; k++) {
        let a = rnd(TAU), px = cx + Math.cos(a) * (r - 1), py = cy + Math.sin(a) * (r - 1); const len = rnd(r * .4, r * .9) + 8;
        for (let s = 0; s < len; s++) {
          a += rnd(-.3, .3); px += Math.cos(a) * 1.4; py += Math.sin(a) * 1.4;
          if (px < 0 || px >= VW - 2 || py < 0 || py >= VH - 1) break;
          const i = (py | 0) * VW + (px | 0); if (this.mask[i]) { this.mk[i] = ct | (31 << 3); if (this.mask[i + 1]) this.mk[i + 1] = ct | (20 << 3); }
        }
      }
    }
    if (M[3] && r >= 12) for (let k = 0, n = Math.min(6, 2 + (r / 14 | 0)); k < n; k++) { const a = rnd(.15, .85) * Math.PI; FX.hot.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, t: rnd(2, 3.8), c: M[3] }); }
    this.dirtyOnly(cx - 2 * r - 10, cx + 2 * r + 10);
  },
  settleTick(dt) {
    if (this.chunks.length) this.fall(dt);
    if (!this.need) { this.waited = 0; return; }
    this.waited += dt; this.cd -= dt;
    if (this.cd > 0 && this.waited < SETTLE_MAX) return;   // wait for the dust to settle (and for chained blasts to finish)
    this.need = false; this.sbOn = false; this.waited = 0; this.findFloat();
  },
  findFloat() {
    const s = this.sb, m = this.mask, vs = this.vs, st = this.stk, cp = this.comp, e2 = (++this.epoch) * 2;
    const x0 = Math.max(0, s[0] - 2), x1 = Math.min(VW - 1, s[1] + 2), y0 = Math.max(0, s[2] - 2), y1 = Math.min(VH - 1, s[3] + 2);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const s0 = y * VW + x; if (!m[s0] || vs[s0] >= e2) continue;
      let sp = 0, n = 0, sup = false; st[sp++] = s0; vs[s0] = e2; cp[n++] = s0;
      while (sp && !sup) {
        const i = st[--sp], yy = (i / VW) | 0, xx = i - yy * VW;
        if (yy >= VH - 1) { sup = true; break; }
        for (let q = 0; q < 4 && !sup; q++) {
          let j;
          if (q === 0) { if (!yy) continue; j = i - VW; } else if (q === 1) { if (!xx) continue; j = i - 1; } else if (q === 2) { if (xx >= VW - 1) continue; j = i + 1; } else j = i + VW;
          if (!m[j]) continue;
          if (vs[j] >= e2) { if (vs[j] & 1) sup = true; continue; }
          vs[j] = e2; cp[n++] = j; st[sp++] = j;
        }
      }
      if (sup) { for (let k = 0; k < n; k++) vs[cp[k]] = e2 + 1; }
      else {
        this.makeChunk(cp, n);
      }
    }
  },
  /** lift an unsupported component out of the mask and turn it into a falling sprite */
  makeChunk(cp, n) {
    const m = this.mask, mk = this.mk;
    let a0 = VW, a1 = 0, b0 = VH, b1 = 0;
    for (let k = 0; k < n; k++) { const i = cp[k], yy = (i / VW) | 0, xx = i - yy * VW; if (xx < a0) a0 = xx; if (xx > a1) a1 = xx; if (yy < b0) b0 = yy; if (yy > b1) b1 = yy; }
    if (n < 10 || this.chunks.length >= 28) {            // specks just crumble away
      for (let k = 0; k < n; k++) { m[cp[k]] = 0; mk[cp[k]] = 0; this.ft[cp[k]] = 0; this.bz[cp[k]] = 0; }
      this.dirtyOnly(a0, a1); return;
    }
    this.refresh();                                       // make sure d32 holds current colours
    const w = a1 - a0 + 1, h = b1 - b0 + 1, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const cx = cv.getContext('2d'), img = cx.createImageData(w, h), d = new Uint32Array(img.data.buffer);
    const idx = new Int32Array(n), mkv = new Uint8Array(n), ftv = new Uint8Array(n), bot = new Int16Array(w).fill(-1);
    for (let k = 0; k < n; k++) {
      const i = cp[k], yy = (i / VW) | 0, xx = i - yy * VW, rx = xx - a0, ry = yy - b0;
      idx[k] = i; mkv[k] = mk[i]; ftv[k] = this.ft[i]; this.ft[i] = 0; d[ry * w + rx] = this.d32[i]; if (ry > bot[rx]) bot[rx] = ry;
      m[i] = 0; mk[i] = 0; this.bz[i] = 0;
    }
    cx.putImageData(img, 0, 0);
    this.dirtyOnly(a0, a1);
    this.chunks.push({ cv, idx, mkv, ftv, bot, n, w, h, vy: 0, fy: 0, oy: 0, hold: .16, x0: a0, x1: a1, y0: b0, y1: b1, owner: this.cause || null, crushed: [] });
  },
  chunkBlocked(c) {
    const m = this.mask, base = (c.y0 + c.oy + 1) * VW + c.x0;
    for (let k = 0; k < c.w; k++) { const b = c.bot[k]; if (b < 0) continue; const j = base + b * VW + k; if (j >= VW * VH || m[j]) return true; }
    return false;
  },
  fall(dt) {
    const m = this.mask, mk = this.mk;
    for (let ci = this.chunks.length - 1; ci >= 0; ci--) {
      const c = this.chunks[ci]; let landed = false;
      if (c.hold > 0) { c.hold -= dt; c.jx = c.hold > 0 ? ((Math.random() * 3 - 1.5) | 0) : 0; continue; }   // brief tremble before letting go
      c.vy = Math.min(900, c.vy + 760 * dt); c.fy += c.vy * dt;
      if (c.vy > 90 && n_hasWorld()) World.crush(c);
      let steps = Math.floor(c.fy) - c.oy;
      while (steps-- > 0) { if (this.chunkBlocked(c)) { landed = true; break; } c.oy++; }
      if (!landed) continue;
      this.chunks.splice(ci, 1); this.paintNow = true;
      const off = c.oy * VW, idx = c.idx, mkv = c.mkv;
      for (let k = 0; k < c.n; k++) { const j = idx[k] + off; if (!m[j]) { m[j] = 1; mk[j] = mkv[k]; this.ft[j] = c.ftv[k]; } }
      const n = c.n, cx = (c.x0 + c.x1) / 2, yb = c.y1 + c.oy;
      if (n > 40 && c.vy > 100) { FX.dust(cx, yb, Math.min(14, 3 + (n / 120 | 0)), '#b9a58a', (c.x1 - c.x0) / 2); FX.debris(cx, yb - 2, Math.min(16, 3 + (n / 150 | 0)), null, 140); }
      if (n > 250) { SFX.thud(); FX.shake = Math.max(FX.shake, Math.min(7, n / 700)); }
      this.mark(c.x0 - 2, c.x1 + 2, c.y0 + c.oy - 2, c.y1 + c.oy + 2);
    }
  },
  /** Colour the terrain pixels of columns x0..x1 into d32. Walks row by row (memory-contiguous) and keeps the per-column
      depth state in small arrays; every pixel gets exactly the same arithmetic as the old column-by-column version. */
  refreshRect(x0, x1, yFrom = 0) {
    const th = this.theme, m = this.mask, d32 = this.d32, nz = this.noise, lr = this.lr, lg = this.lg, lb = this.lb, sky0 = this.sky0, colN = this.colN;
    const w = x1 - x0 + 1; if (w <= 0) return;
    if (!this.rcD || this.rcD.length < VW) { this.rcD = new Int32Array(VW); this.rcP = new Uint8Array(VW); this.rcT = new Float64Array(VW); this.rcA = new Float64Array(VW); this.rcB = new Float64Array(VW); }
    const dA = this.rcD, pA = this.rcP, tA = this.rcT, sinA = this.rcA, sinB = this.rcB;
    for (let x = x0; x <= x1; x++) { dA[x] = 0; pA[x] = 0; tA[x] = 4 + colN[x] * 4; sinA[x] = Math.sin(x * .011) * 3; sinB[x] = Math.sin(x * .03) * 2; }
    for (let y = yFrom; y < VH; y++) {
      const row = y * VW;
      for (let x = x0; x <= x1; x++) {
        const i = row + x;
        if (m[i]) {
          let d = dA[x], prev = pA[x]; const topT = tA[x];
        d = prev ? d + 1 : 0; prev = 1;
        const n = nz[i] / 255; let r, g, b;
        const e = Math.abs(y - d - sky0[x]) <= 1 ? d : d + 12;   // grass colouring only where the ground is still at its original height
        if (e < 2) { r = th.hi[0]; g = th.hi[1]; b = th.hi[2]; }
        else if (e < topT) { const k = (n - .5) * 16; r = th.top[0] + k; g = th.top[1] + k; b = th.top[2] + k; }
        else if (e >= topT + 4) {              // deep dirt: gradient lookup, no per-pixel lerps
          const di = d > 255 ? 255 : d, k = (n - .5) * 26; r = lr[di] + k; g = lg[di] + k; b = lb[di] + k;
          if (n > 0.972) { r *= 1.25; g *= 1.25; b *= 1.25; }
          else if (n < 0.02) { r *= .7; g *= .7; b *= .7; }
          if (th.glow && n > 0.992 && d > 6) { r = 255; g = 130; b = 40; }
        } else {
          const t = clamp((d - topT) / 230, 0, 1), k = (n - .5) * 26;
          const bl = clamp((d - topT) / 4, 0, 1); // blend from top colour to dirt
          const dr = lerp(th.d1[0], th.d2[0], t), dg = lerp(th.d1[1], th.d2[1], t), db = lerp(th.d1[2], th.d2[2], t);
          r = lerp(th.top[0] * .85, dr, bl) + k; g = lerp(th.top[1] * .85, dg, bl) + k; b = lerp(th.top[2] * .85, db, bl) + k;
          if (n > 0.972) { r *= 1.25; g *= 1.25; b *= 1.25; }
          else if (n < 0.02) { r *= .7; g *= .7; b *= .7; }
          if (th.glow && n > 0.992 && d > 6) { r = 255; g = 130; b = 40; }
        }
        if (d === 0) { r *= .72; g *= .72; b *= .72; }
        else if (x > 0 && x < VW - 1 && (!m[i - 1] || !m[i + 1] || (y < VH - 1 && !m[i + VW]))) { r *= .82; g *= .82; b *= .82; }
        else if (d > 8) { const sb = Math.sin(y * .1 + sinA[x]) * 6; r += sb; g += sb; b += sb; }
        const f = this.ft[i];
        if (f) {
          const F = f === 3 ? (th.ore || FEAT[3]) : FEAT[f]; let k = (n - .5) * (f === 5 ? 12 : 22);
          if (f !== 5) { if (i < VW || this.ft[i - VW] !== f) k += 28; if (i >= VW * (VH - 1) || this.ft[i + VW] !== f) k -= 32; }
          r = F[0] + k; g = F[1] + k; b = F[2] + k;
          if (f === 3 && n > .72) { r += 60; g += 60; b += 60; }
        }
        const q = this.mk[i];
        if (q) {
          const ty = q & 7, M = MK[ty], a = M[3] * (q >> 3) / 31;
          r = lerp(r, M[0], a); g = lerp(g, M[1], a); b = lerp(b, M[2], a);
          if (ty === 2 && n > .88) { r = g = b = 255; } else if (ty === 7 && n > .92) { r = 255; g = 140; b = 40; } else if (ty === 5 && n > .95) { r = 150; g = 230; b = 255; }
        }
        if (y >= BED_Y) {                      // bedrock: dark stone tinted by the map's deep-dirt colour, always drawn the same
          const bk = y - BED_Y, br = ((y / 9) | 0) & 1, mortar = ((x + br * 17) % 34) === 0 || bk % 9 === 8;
          const sb = Math.sin(y * .5 + sinB[x]) * 4, k = (n - .5) * 24 + sb - (mortar ? 14 : 0);
          r = th.d2[0] * .35 + 40 + k; g = th.d2[1] * .35 + 40 + k; b = th.d2[2] * .35 + 46 + k;
          if (n > .97) { r += 26; g += 26; b += 26; } else if (n < .03) { r -= 18; g -= 18; b -= 18; }
          if (bk === 0) { r += 34; g += 34; b += 34; } else if (bk === 1) { r += 14; g += 14; b += 14; }
        }
        const bzv = y >= BED_Y ? 0 : this.bz[i];
        if (bzv) {
          const hl = n > .86 ? 1.15 : n < .1 ? .85 : 1;
          if (bzv === 1) { r = lerp(r, 255 * hl, .84); g = lerp(g, 74 * hl, .84); b = lerp(b, 216 * hl, .84); } else { r = lerp(r, 74 * hl, .84); g = lerp(g, 255 * hl, .84); b = lerp(b, 200 * hl, .84); }
          if (d < 2) { r += 40; g += 40; b += 40; }
        }
        d32[i] = 0xff000000 | ((b < 0 ? 0 : b > 255 ? 255 : b) << 16) | ((g < 0 ? 0 : g > 255 ? 255 : g) << 8) | (r < 0 ? 0 : r > 255 ? 255 : r);
          dA[x] = d; pA[x] = 1;
        } else { d32[i] = 0; pA[x] = 0; }
      }
    }
  },
  refreshCol(x) { this.refreshRect(x, x); },
  getSky(force) {   // first solid pixel of every column (cached per terrain version)
    if (!force && this.skyV === this.version) return this.sky;
    const m = this.mask, s = this.sky;
    for (let x = 0; x < VW; x++) { let y = 0; while (y < VH && !m[y * VW + x]) y++; s[x] = y; }
    this.skyV = this.version; return s;
  },
  decorate(x0 = 0, x1 = VW) {      // bury rocks, ore, bones and roots in the ground (optionally only in columns x0..x1: used when the map grows sideways)
    const f = (x1 - x0) / 1280, th = this.theme, m = this.mask, ft = this.ft; th.ore = ORE[Math.max(0, THEMES.indexOf(th))]; const sky = this.getSky(true);
    if (x1 - x0 < 60) { this.version++; return; }
    const blob = (cx, cy, rx, ry, a, t) => {
      const R = Math.max(rx, ry) + 1, ca = Math.cos(a), sa = Math.sin(a);
      for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) {
        if (x < 1 || x >= VW - 1 || y < 1 || y >= VH - 1 || !m[y * VW + x]) continue;
        const dx = x - cx, dy = y - cy, u = (dx * ca + dy * sa) / rx, v = (-dx * sa + dy * ca) / ry;
        if (u * u + v * v <= 1) ft[y * VW + x] = t;
      }
    };
    for (let n = 0, N = Math.round(150 * f); n < N; n++) { const x = rint(x0 + 8, x1 - 8), y = sky[x] + rint(16, 300); if (y > VH - 14) continue; const big = Math.random() < .18; blob(x, y, big ? rnd(7, 13) : rnd(2.5, 6), big ? rnd(5, 9) : rnd(2, 4.5), rnd(TAU), Math.random() < .35 ? 2 : 1); }
    for (let n = 0, N = Math.round(26 * f); n < N; n++) { const x = rint(x0 + 20, x1 - 20), y = sky[x] + rint(40, 330); if (y > VH - 16) continue; for (let k = 0, c = rint(2, 5); k < c; k++) blob(x + rnd(-9, 9), y + rnd(-7, 7), rnd(1.5, 3.2), rnd(2, 4.5), rnd(TAU), 3); }
    for (let n = 0, N = Math.round(7 * f); n < N; n++) {
      const x = rint(x0 + 30, x1 - 30), y = sky[x] + rint(30, 240); if (y > VH - 18) continue;
      const a = rnd(-.5, .5) + (Math.random() < .5 ? 0 : Math.PI / 2), ca = Math.cos(a), sa = Math.sin(a);
      for (let k = -4; k <= 4; k++) blob(x + ca * k * 2.6, y + sa * k * 2.6, 2.2, 1.5, a, 4);
      blob(x + ca * 11, y + sa * 11, 3.2, 3, 0, 4); blob(x - ca * 11, y - sa * 11, 3, 2.2, 0, 4);
    }
    for (let n = 0, N = Math.round(34 * f); n < N; n++) {
      let x = rint(x0 + 10, x1 - 10), y = sky[x] + 3, a = Math.PI / 2 + rnd(-.5, .5); const len = rint(14, 54);
      for (let s = 0; s < len; s++) { a = clamp(a + rnd(-.22, .22), .5, 2.6); x += Math.cos(a) * 1.1; y += Math.sin(a) * 1.1; const i = (y | 0) * VW + (x | 0); if (y >= VH - 2 || x < 1 || x >= VW - 2 || !m[i]) break; ft[i] = 5; if (s < len * .6) ft[i + 1] = 5; }
    }
    this.dirty0 = 0; this.dirty1 = VW - 1; for (let x = x0; x < x1; x++) this.sky0[x] = sky[x]; this.version++; this.refresh();
  },
  refresh() {
    if (this.dirty1 < this.dirty0) return;
    const x0 = Math.max(0, this.dirty0 - 1), x1 = Math.min(VW - 1, this.dirty1 + 1), th = this.theme;
    if (this.lutFor !== th) { this.lutFor = th; for (let d = 0; d < 256; d++) { const t = Math.min(1, d / 230); this.lr[d] = lerp(th.d1[0], th.d2[0], t); this.lg[d] = lerp(th.d1[1], th.d2[1], t); this.lb[d] = lerp(th.d1[2], th.d2[2], t); } }
    // skip the empty sky: rows that are empty both on screen and in the new terrain stay as they are
    if (this.topFor !== this.img) { this.topFor = this.img; this.drawnTop = new Int16Array(VW); }   // new buffers: repaint from row 0 once
    const m = this.mask; let yFrom = VH;
    for (let x = x0; x <= x1; x++) {
      const old = this.drawnTop[x]; let y = 0; while (y < VH && !m[y * VW + x]) y++;
      this.drawnTop[x] = y; if (Math.min(old, y) < yFrom) yFrom = Math.min(old, y);
    }
    const w = x1 - x0 + 1, h = VH - yFrom;
    if (h > 0) {
      this.refreshRect(x0, x1, yFrom);
      this.scx.putImageData(this.img, 0, 0, x0, yFrom, w, h);
      this.cx.clearRect(x0, yFrom, w, h); this.cx.drawImage(this.sc, x0, yFrom, w, h, x0, yFrom, w, h);
    }
    this.dirty0 = VW; this.dirty1 = -1;
  },
  draw(c) {
    // repaint the ground at most every second frame; a chunk that has just landed is painted at once so it never blinks out
    if (this.paintNow || !this.painted) { this.painted = this.dirty1 >= this.dirty0; this.paintNow = false; this.refresh(); } else this.painted = false;
    // only copy the rows that contain ground (the sky part of this layer is empty), with cheap filtering
    const sky = this.getSky(); let top = VH; for (let x = 0; x < VW; x++) if (sky[x] < top) top = sky[x];
    top = Math.max(0, top - 8);
    const q = c.imageSmoothingQuality; c.imageSmoothingQuality = 'low';
    if (top < VH) c.drawImage(this.cv, 0, top, VW, VH - top, 0, top, VW, VH - top);
    c.imageSmoothingQuality = q;
    for (const k of this.chunks) c.drawImage(k.cv, k.x0 + (k.jx || 0), k.y0 + k.oy); }
};
