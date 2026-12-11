'use strict';
// graphics quality: lowers canvas resolution (and CSS blur) when the game runs slowly
const Perf = {
  levels: [2, 1.5, 1, .75],   // max canvas resolution at each step (1 = 1280x720)
  slowMs: 22,                 // average frame time above this (under ~45 fps) steps down in Auto
  windowMs: 2000,             // how long to measure before deciding
  i: 0, t: 0, n: 0, skip: 3000,
  apply() {
    const q = Cfg.gfx;
    Stage.cap = q === 'high' ? 2 : q === 'low' ? .75 : this.levels[this.i];
    document.body.classList.toggle('lowfx', q === 'low' || (q === 'auto' && this.i > 0));
    this.t = this.n = 0; fit();
  },
  sample(ms) {                // called once per frame with the time since the previous frame
    if (Cfg.gfx !== 'auto' || this.i >= this.levels.length - 1) return;
    if (ms > 250) { this.t = this.n = 0; return; }              // tab switch or loading hitch: ignore
    if (this.skip > 0) { this.skip -= ms; return; }
    this.t += ms; this.n++;
    if (this.t < this.windowMs) return;
    if (this.t / this.n > this.slowMs) { this.i++; this.apply(); } else this.t = this.n = 0;
  }
};
