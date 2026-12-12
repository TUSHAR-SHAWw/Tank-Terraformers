'use strict';
// particles, rings, beams, floating text, screen shake (FX)
/* =====================================================================
   FX — particles, rings, beams, floaters, screen shake
   ===================================================================== */
const STYLES = {
  std:   { glow: '#ffe9a8', wave: '#ffb347', sparks: ['#fff3b0', '#ffc247', '#ff8a3c'], smoke: '#4a4350', debris: true },
  small: { glow: '#ffe9a8', wave: '#ffb347', sparks: ['#fff3b0', '#ffc247'], smoke: '#4a4350', debris: true },
  tiny:  { glow: '#ffe9a8', wave: null, sparks: ['#fff3b0', '#ffa94d'], smoke: null, debris: false },
  nuke:  { glow: '#ffffff', wave: '#fff0b0', sparks: ['#ffffff', '#ffe27a', '#ff8a3c'], smoke: '#3a3440', debris: true, mush: true },
  fire:  { glow: '#ffd27a', wave: '#ff7a2a', sparks: ['#ffd27a', '#ff6a2a', '#ff3a1a'], smoke: '#3a2a2a', debris: true },
  acid:  { glow: '#d8ff8a', wave: '#8aff3c', sparks: ['#d8ff8a', '#8aff3c', '#3cdc5a'], smoke: '#31503a', debris: false },
  ice:   { glow: '#e8fbff', wave: '#8adfff', sparks: ['#ffffff', '#b8f0ff', '#6ac8ff'], smoke: '#6a8aa0', debris: false },
  elec:  { glow: '#e8f6ff', wave: '#7ad8ff', sparks: ['#ffffff', '#9ae8ff', '#5aa8ff'], smoke: null, debris: false },
  void:  { glow: '#e6b8ff', wave: '#a45aff', sparks: ['#ffffff', '#d08aff', '#7a3aff'], smoke: '#2a1a40', debris: true },
  dirt:  { glow: null, wave: null, sparks: [], smoke: '#8a6a4a', debris: true }
};

const FX = {
  add: [], norm: [], rings: [], floats: [], beams: [],
  shake: 0, flash: 0, flashC: '#fff', tdir: 1, hot: [], zoom: 0, st: [],
  reset() { this.add.length = 0; this.norm.length = 0; this.rings.length = 0; this.floats.length = 0; this.beams.length = 0; this.shake = 0; this.flash = 0; this.hot.length = 0; this.zoom = 0; this.st.length = 0; },
  p(o) {
    o.max = o.life; o.size2 = o.size2 === undefined ? 0 : o.size2; o.g = o.g || 0; o.drag = o.drag || 0; o.delay = o.delay || 0;
    const arr = o.add ? this.add : this.norm;
    if (arr.length < 1800) arr.push(o);
  },
  spark(x, y, a, sp, life, size, color, g = 260, add = true) {
    this.p({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life, size, color, g, add, drag: 0.6 });
  },
  smoke(x, y, size, color, life = 1.2, vy = -30, vx = 0) {
    this.p({ x, y, vx: vx + rnd(-14, 14), vy: vy + rnd(-10, 6), life: life * rnd(.8, 1.2), size, size2: size * 2.4, color, drag: 0.8, add: false, alpha: 0.7 });
  },
  dust(x, y, n = 6, color = '#b9a58a', spread = 20) {
    for (let i = 0; i < n; i++) this.p({ x: x + rnd(-spread, spread), y: y + rnd(-3, 3), vx: rnd(-40, 40), vy: rnd(-45, -8), life: rnd(.4, .9), size: rnd(3, 6), size2: rnd(8, 12), color, drag: 1.5, add: false, alpha: .5 });
  },
  debris(x, y, n, col, speed = 220) {
    for (let i = 0; i < n; i++) {
      const a = rnd(-Math.PI, 0) + rnd(-.3, .3), sp = rnd(speed * .3, speed);
      const c = col || T.sample(x + rnd(-14, 14), y + rnd(0, 14));
      this.p({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rnd(.7, 1.5), size: rnd(1.8, 4), size2: 1.5, color: rgb(c), g: 700, add: false, alpha: 1, square: true });
    }
  },
  explosion(x, y, r, style = 'std') {
    const S = STYLES[style] || STYLES.std;
    if (r > 8) { this.rings.push({ x, y, r0: 0, r1: r * .6, life: .11, max: .11, type: 'glow', color: '#ffffff' }); const sc = S.sparks.length ? S.sparks : ['#ffd27a', '#ffffff']; for (let i = 0, n = Math.min(46, 8 + (r * .6 | 0)); i < n; i++) this.streak(x, y, rnd(TAU), rnd(90, 160 + r * 5), rnd(.35, .85), rnd(1.3, 2.6), pick(sc)); }
    if (S.glow) this.rings.push({ x, y, r0: r * .25, r1: r * 1.4, life: .3, max: .3, type: 'glow', color: S.glow });
    if (S.wave && r > 22) this.rings.push({ x, y, r0: r * .5, r1: r * 2.0, life: .42, max: .42, type: 'wave', color: S.wave });
    const ns = Math.min(60, Math.round(r * .9) + 4);
    for (let i = 0; i < ns; i++) { if (!S.sparks.length) break; this.spark(x, y, rnd(TAU), rnd(60, 80 + r * 5), rnd(.3, .9), rnd(1.4, 3.2), pick(S.sparks)); }
    if (S.smoke) { const m = Math.min(14, Math.round(r * .2) + 1); for (let i = 0; i < m; i++) this.smoke(x + rnd(-r * .4, r * .4), y + rnd(-r * .3, r * .3), r * rnd(.14, .26), S.smoke, rnd(.9, 1.6)); }
    if (S.debris) this.debris(x, y - 2, Math.min(28, Math.round(r * .45) + 2), null, 120 + r * 4);
    if (S.mush) this.mushroom(x, y, r);
    this.shake = Math.max(this.shake, Math.min(22, r * .13)); if (r > 24) this.zoom = Math.max(this.zoom, Math.min(.05, r * .0007));
    if (r > 70) { this.flash = Math.max(this.flash, .5); this.flashC = '#fff6d8'; }
  },
  mushroom(x, y, r) {
    const h = r * 2.3;
    for (let i = 0; i < 36; i++) { const k = i / 36; this.p({ x: x + rnd(-r * .12, r * .12), y: y - k * 8, vx: rnd(-10, 10), vy: -h / 1.1 * rnd(.6, 1.15), life: rnd(.8, 1.3), size: r * rnd(.1, .18), size2: r * .12, color: pick(['#ffdd88', '#ff9a3c', '#d9552a']), add: true, drag: .5, alpha: .9 }); }
    for (let i = 0; i < 46; i++) {
      const a = rnd(TAU), sp = r * rnd(.7, 1.7);
      this.p({ x: x, y: y - h * .72, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .45 - 30, life: rnd(1, 1.9), size: r * rnd(.12, .22), size2: r * .3, color: pick(['#ff9a3c', '#c8461f', '#5a3a3a', '#3a3036']), add: false, drag: 1.4, alpha: .85, delay: rnd(.2, .5) });
    }
  },
  ring(x, y, r0, r1, life, color, type = 'wave') { this.rings.push({ x, y, r0, r1, life, max: life, type, color }); },
  text(x, y, text, color = '#fff', size = 22, life = 1.2) { this.floats.push({ x, y, text, color, size, life, max: life }); },
  beam(pts, color, width = 4, life = .25, core = '#fff') { this.beams.push({ pts, color, width, life, max: life, core }); },
  update(dt) {
    const step = arr => {
      for (let i = arr.length - 1; i >= 0; i--) {
        const p = arr[i];
        if (p.delay > 0) { p.delay -= dt; continue; }
        p.life -= dt;
        if (p.life <= 0) { arr[i] = arr[arr.length - 1]; arr.pop(); continue; }
        p.vy += p.g * dt; const dr = Math.max(0, 1 - p.drag * dt); p.vx *= dr; p.vy *= (p.g ? 1 : dr);
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.g > 400 && p.vy > 0 && T.solid(p.x, p.y)) { arr[i] = arr[arr.length - 1]; arr.pop(); }
      }
    };
    step(this.add); step(this.norm);
    for (let i = this.rings.length - 1; i >= 0; i--) { this.rings[i].life -= dt; if (this.rings[i].life <= 0) this.rings.splice(i, 1); }
    for (let i = this.floats.length - 1; i >= 0; i--) { const f = this.floats[i]; f.life -= dt; f.y -= 34 * dt; if (f.life <= 0) this.floats.splice(i, 1); }
    for (let i = this.beams.length - 1; i >= 0; i--) { this.beams[i].life -= dt; if (this.beams[i].life <= 0) this.beams.splice(i, 1); }
    for (let i = this.hot.length - 1; i >= 0; i--) {
      const h = this.hot[i]; h.t -= dt;
      if (h.t <= 0 || !T.solid(h.x, h.y + 4)) { this.hot.splice(i, 1); continue; }
      if (Math.random() < dt * 9) {
        if (h.c === '#ff8a3c' && Math.random() < .5) this.smoke(h.x, h.y - 2, 3, '#3a3036', .9, -34);
        else this.p({ x: h.x + rnd(-2, 2), y: h.y - 1, vx: rnd(-8, 8), vy: rnd(-40, -18), life: rnd(.5, 1), size: 1.6, size2: 0, color: h.c, add: true, alpha: .9 });
      }
    }
    for (let i = this.st.length - 1; i >= 0; i--) {
      const s = this.st[i]; s.life -= dt; if (s.life <= 0) { this.st.splice(i, 1); continue; }
      s.vy += s.g * dt; s.vx *= 1 - dt * .9; s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.g && s.vy > 0 && T.solid(s.x, s.y)) { s.vy *= -.35; s.vx *= .6; s.y -= 1.5; }
    }
    this.zoom = Math.max(0, this.zoom - dt * .12);
    this.shake = Math.max(0, this.shake - dt * 28);
    this.flash = Math.max(0, this.flash - dt * 2.2);
  },
  drawNorm(c) {
    for (const p of this.norm) {
      if (p.delay > 0) continue;
      const k = p.life / p.max, s = lerp(p.size2, p.size, k);
      c.globalAlpha = (p.alpha === undefined ? 1 : p.alpha) * Math.min(1, k * 1.6);
      c.fillStyle = p.color;
      if (p.square) c.fillRect(p.x - s / 2, p.y - s / 2, s, s);
      else { c.beginPath(); c.arc(p.x, p.y, Math.max(.5, s), 0, TAU); c.fill(); }
    }
    c.globalAlpha = 1;
  },
  drawAdd(c) {
    c.globalCompositeOperation = 'lighter';
    for (const p of this.add) {
      if (p.delay > 0) continue;
      const k = p.life / p.max, s = lerp(p.size2, p.size, k);
      c.globalAlpha = (p.alpha === undefined ? 1 : p.alpha) * Math.min(1, k * 1.8);
      c.fillStyle = p.color;
      c.beginPath(); c.arc(p.x, p.y, Math.max(.5, s), 0, TAU); c.fill();
    }
    for (const r of this.rings) {
      const k = 1 - r.life / r.max, rad = lerp(r.r0, r.r1, r.type === 'glow' ? Math.sqrt(k) : k), a = 1 - k;
      if (r.type === 'glow') {
        const g = c.createRadialGradient(r.x, r.y, 0, r.x, r.y, rad);
        g.addColorStop(0, r.color); g.addColorStop(.5, r.color); g.addColorStop(1, 'rgba(255,160,60,0)');
        c.globalAlpha = a * .9; c.fillStyle = g; c.beginPath(); c.arc(r.x, r.y, rad, 0, TAU); c.fill();
      } else {
        c.globalAlpha = a * .8; c.strokeStyle = r.color; c.lineWidth = 1 + 5 * a;
        c.beginPath(); c.arc(r.x, r.y, rad, 0, TAU); c.stroke();
      }
    }
    for (const b of this.beams) {
      const a = b.life / b.max; if (b.pts.length < 2) continue;
      c.lineJoin = 'round'; c.lineCap = 'round';
      c.beginPath(); c.moveTo(b.pts[0][0], b.pts[0][1]); for (let i = 1; i < b.pts.length; i++) c.lineTo(b.pts[i][0], b.pts[i][1]);
      c.globalAlpha = a * .35; c.strokeStyle = b.color; c.lineWidth = b.width * 4; c.stroke();
      c.globalAlpha = a * .8; c.strokeStyle = b.color; c.lineWidth = b.width * 1.6; c.stroke();
      c.globalAlpha = a; c.strokeStyle = b.core; c.lineWidth = b.width * .6; c.stroke();
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  },
  streak(x, y, a, sp, life, w, color, g = 380) { if (this.st.length < 600) this.st.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life, max: life, w, color, g }); },
  drawStreaks(c) {
    if (!this.st.length) return; c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (const s of this.st) { const k = s.life / s.max; c.globalAlpha = Math.min(1, k * 1.8); c.strokeStyle = s.color; c.lineWidth = s.w * (.4 + k * .6); c.beginPath(); c.moveTo(s.x - s.vx * .035, s.y - s.vy * .035); c.lineTo(s.x, s.y); c.stroke(); }
    c.restore();
  },
  drawFloats(c) {
    c.textAlign = 'center'; c.lineJoin = 'round';
    for (const f of this.floats) {
      const k = f.life / f.max, pop = 1 + .7 * Math.max(0, 1 - (f.max - f.life) * 9); c.save(); c.translate(f.x, f.y); c.scale(pop, pop); c.translate(-f.x, -f.y);
      c.globalAlpha = Math.min(1, k * 2.2);
      c.font = `800 ${(f.size + 1)}px "Barlow","Trebuchet MS","Segoe UI",system-ui,sans-serif`;
      c.lineWidth = 4; c.strokeStyle = 'rgba(10,8,30,.85)'; c.strokeText(f.text, f.x, f.y);
      c.fillStyle = f.color; c.fillText(f.text, f.x, f.y); c.restore();
    }
    c.globalAlpha = 1;
  }
};
