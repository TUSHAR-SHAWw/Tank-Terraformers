'use strict';
// performance monitor panel (F3): FPS, frame-time graph, lag spikes, quality/resolution/memory, game load
/* SHIPPING BUILD: the panel is OFF. It does nothing (no key handler, no per-frame work) unless the game is opened with ?perfmon=1 in the address, for example
   index.html?perfmon=1 while developing. Players on CrazyGames can never turn it on. */
const PerfMon = {
  enabled: /[?&]perfmon=1(&|$)/.test(location.search),
  N: 300,                       // frames kept for the graph and the 1% low
  ft: new Float32Array(300),    // frame time history (ms), ring buffer
  up: new Float32Array(300),    // update (tick) time per frame
  rn: new Float32Array(300),    // render time per frame
  head: 0, count: 0,
  open: false, built: false, gap: false,
  t0: performance.now(), lastUi: 0, lastMem: 0,
  frames: 0, spikes: 0, spikeTimes: [], log: [], worst: 0,
  el: {}, pos: null,
  KEY: 'tt.perfmon.pos',

  /* ---- called by the main loop once per frame (cheap: only writes into ring buffers) ---- */
  frame(now, ms, upMs, rnMs) {
    if (!this.enabled) return;
    if (this.gap || ms > 5000) { this.gap = false; return; }   // tab was hidden: not a real hitch
    const i = this.head; this.head = (i + 1) % this.N; if (this.count < this.N) this.count++;
    this.ft[i] = ms; this.up[i] = upMs; this.rn[i] = rnMs; this.frames++;
    if (ms > this.worst) this.worst = ms;
    // a lag spike = a frame much longer than usual (2.5x the recent median, and never under ~33 ms)
    if (this.count > 30 && ms > Math.max(33.4, this.median() * 2.5)) {
      this.spikes++; const t = performance.now();
      this.spikeTimes.push(t);
      this.log.unshift({ t: t - this.t0, ms, up: upMs, rn: rnMs, st: (typeof G !== 'undefined' && G.st) || '-' });
      if (this.log.length > 40) this.log.length = 40;
      if (this.open) this.paintLog();
    }
    if (this.open) {
      this.drawGraph();
      if (now - this.lastUi > 250) { this.lastUi = now; this.paintStats(now); }
    }
  },
  median() {
    const n = Math.min(this.count, 60), a = [];
    for (let k = 1; k <= n; k++) a.push(this.ft[(this.head - k + this.N) % this.N]);
    a.sort((x, y) => x - y); return a[a.length >> 1] || 16.7;
  },
  recent(sec, now) { const lim = now - sec * 1000; while (this.spikeTimes.length && this.spikeTimes[0] < lim) this.spikeTimes.shift(); return this.spikeTimes.length; },

  /* ---- panel ---- */
  build() {
    if (this.built) return; this.built = true;
    const d = document.createElement('div'); d.id = 'perfmon'; d.className = 'off';
    d.innerHTML =
      '<div class="pmHead"><b>PERFORMANCE</b><span class="pmGrow"></span><button class="pmBtn" data-a="reset" title="Reset stats">reset</button><button class="pmBtn" data-a="close" title="Close (F3)">&times;</button></div>' +
      '<div class="pmBig"><span id="pmFps">--</span><small>FPS</small><div class="pmSub" id="pmFt">-- ms</div></div>' +
      '<canvas id="pmGraph"></canvas>' +
      '<div class="pmLegend"><i class="g"></i>60 fps<i class="y"></i>30 fps<i class="r"></i>spike</div>' +
      '<div class="pmGrid" id="pmStats"></div>' +
      '<div class="pmSec">LAG SPIKES <span id="pmSpk"></span></div>' +
      '<div class="pmLog" id="pmLog"><div class="pmNone">none yet</div></div>' +
      '<div class="pmSec">QUALITY &amp; MEMORY</div><div class="pmGrid" id="pmQual"></div>' +
      '<div class="pmSec">GAME LOAD</div><div class="pmGrid" id="pmLoad"></div>' +
      '<div class="pmHint">F3 toggles. Drag the title bar.</div>';
    document.body.appendChild(d);
    this.el = { root: d, fps: d.querySelector('#pmFps'), ft: d.querySelector('#pmFt'), cv: d.querySelector('#pmGraph'), stats: d.querySelector('#pmStats'), spk: d.querySelector('#pmSpk'), log: d.querySelector('#pmLog'), qual: d.querySelector('#pmQual'), load: d.querySelector('#pmLoad') };
    this.gctx = this.el.cv.getContext('2d');
    // keep clicks on the panel away from the game
    for (const ev of ['pointerdown', 'pointerup', 'pointermove', 'wheel', 'keydown']) d.addEventListener(ev, e => e.stopPropagation());
    d.addEventListener('click', e => {
      const a = e.target.dataset && e.target.dataset.a;
      if (a === 'close') this.toggle(false); else if (a === 'reset') this.reset();
    });
    this.wireDrag(d.querySelector('.pmHead'));
    try { const p = JSON.parse(localStorage.getItem(this.KEY)); if (p && isFinite(p.x) && isFinite(p.y)) this.pos = p; } catch (e) { }
  },
  wireDrag(h) {
    let sx = 0, sy = 0, ox = 0, oy = 0, on = false;
    h.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      on = true; sx = e.clientX; sy = e.clientY; const r = this.el.root.getBoundingClientRect(); ox = r.left; oy = r.top;
      h.setPointerCapture(e.pointerId); e.preventDefault();
    });
    h.addEventListener('pointermove', e => { if (on) this.place(ox + e.clientX - sx, oy + e.clientY - sy); });
    const end = () => { if (!on) return; on = false; try { localStorage.setItem(this.KEY, JSON.stringify(this.pos)); } catch (e) { } };
    h.addEventListener('pointerup', end); h.addEventListener('pointercancel', end);
  },
  place(x, y) {
    const r = this.el.root, w = r.offsetWidth, h = r.offsetHeight;
    x = Math.max(0, Math.min(innerWidth - Math.min(w, innerWidth), x));
    y = Math.max(0, Math.min(innerHeight - 40, y));        // header always stays reachable
    this.pos = { x, y }; r.style.left = x + 'px'; r.style.top = y + 'px';
  },
  toggle(force) {
    if (!this.enabled) return;
    this.build();
    this.open = force === undefined ? !this.open : !!force;
    this.el.root.classList.toggle('off', !this.open);
    if (this.open) {
      const p = this.pos || { x: innerWidth - this.el.root.offsetWidth - 14, y: 70 };
      this.place(p.x, p.y);
      this.sizeGraph(); this.paintLog(); this.paintStats(performance.now()); this.drawGraph();
    }
  },
  reset() {
    this.head = 0; this.count = 0; this.frames = 0; this.spikes = 0; this.spikeTimes.length = 0; this.log.length = 0; this.worst = 0; this.t0 = performance.now();
    this.ft.fill(0); this.up.fill(0); this.rn.fill(0);
    this.paintLog(); this.paintStats(performance.now()); this.drawGraph();
  },
  sizeGraph() {
    const cv = this.el.cv, dpr = Math.min(window.devicePixelRatio || 1, 2), w = cv.clientWidth || 300, h = cv.clientHeight || 76;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    this.gdpr = dpr;
  },

  /* ---- drawing ---- */
  drawGraph() {
    const c = this.gctx, cv = this.el.cv, dpr = this.gdpr || 1, W = cv.width / dpr, H = cv.height / dpr, MAX = 50;   // graph tops out at 50 ms (20 fps)
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, 0, W, H);
    const y = ms => H - Math.min(1, ms / MAX) * (H - 2) - 1;
    c.lineWidth = 1; c.setLineDash([3, 3]);
    c.strokeStyle = 'rgba(122,255,176,.55)'; c.beginPath(); c.moveTo(0, y(16.7)); c.lineTo(W, y(16.7)); c.stroke();
    c.strokeStyle = 'rgba(255,205,90,.55)'; c.beginPath(); c.moveTo(0, y(33.3)); c.lineTo(W, y(33.3)); c.stroke();
    c.setLineDash([]);
    const n = this.count, bw = W / this.N, thr = Math.max(33.4, this.median() * 2.5);
    for (let k = 0; k < n; k++) {
      const idx = (this.head - n + k + this.N) % this.N, ms = this.ft[idx];
      const x = (this.N - n + k) * bw, top = y(ms);
      c.fillStyle = ms > thr ? '#ff5a7a' : ms > 33.3 ? '#ffcd5a' : ms > 17.5 ? '#9ad8ff' : '#4ad8ff';
      c.fillRect(x, top, Math.max(1, bw - .2), H - top);
    }
    c.fillStyle = 'rgba(255,255,255,.5)'; c.font = '9px monospace'; c.fillText('50ms', 3, 10);
  },
  fpsColor(f) { return f >= 55 ? '#7affb0' : f >= 40 ? '#ffe27a' : f >= 25 ? '#ffa94d' : '#ff6a8a'; },
  paintStats(now) {
    const n = this.count; if (!n) return;
    // averages over the last ~second, min fps and 1% low over the whole buffer
    let sum = 0, cnt = 0, mx = 0, upS = 0, rnS = 0, sorted = [];
    for (let k = 1; k <= n; k++) { const i = (this.head - k + this.N) % this.N, v = this.ft[i]; sorted.push(v); if (v > mx) mx = v; if (sum < 1000) { sum += v; cnt++; upS += this.up[i]; rnS += this.rn[i]; } }
    sorted.sort((a, b) => b - a);
    const avgMs = sum / cnt, fps = 1000 / avgMs, m = Math.max(1, Math.ceil(n * .01));
    let lo = 0; for (let k = 0; k < m; k++) lo += sorted[k]; lo /= m;
    const e = this.el;
    e.fps.textContent = Math.round(fps); e.fps.style.color = this.fpsColor(fps); e.ft.textContent = avgMs.toFixed(1) + ' ms / frame';
    const row = (k, v, col) => `<span>${k}</span><b${col ? ` style="color:${col}"` : ''}>${v}</b>`;
    e.stats.innerHTML =
      row('Min FPS (last ' + n + ')', (1000 / mx).toFixed(0), this.fpsColor(1000 / mx)) +
      row('1% low FPS', (1000 / lo).toFixed(0), this.fpsColor(1000 / lo)) +
      row('Worst frame (now)', mx.toFixed(1) + ' ms') +
      row('Worst frame (ever)', this.worst.toFixed(1) + ' ms') +
      row('Update / frame', (upS / cnt).toFixed(1) + ' ms') +
      row('Render / frame', (rnS / cnt).toFixed(1) + ' ms');
    e.spk.textContent = `${this.spikes} total, ${this.recent(10, performance.now())} in last 10s`;
    // quality, resolution, memory
    let mem = 'n/a (Chrome only)';
    const pm = performance.memory; if (pm) mem = (pm.usedJSHeapSize / 1048576).toFixed(0) + ' / ' + (pm.jsHeapSizeLimit / 1048576).toFixed(0) + ' MB';
    const q = typeof Cfg !== 'undefined' ? Cfg.gfx : '?';
    e.qual.innerHTML =
      row('Graphics', q + (q === 'auto' && typeof Perf !== 'undefined' ? ` (step ${Perf.i + 1}/${Perf.levels.length})` : '')) +
      row('Low-FX mode', document.body.classList.contains('lowfx') ? 'on' : 'off') +
      row('Canvas', cv.width + ' x ' + cv.height) +
      row('Render scale', Stage.k.toFixed(2) + 'x (cap ' + Stage.cap + ')') +
      row('World / window', VW + ' x ' + VH + ' @ ' + Stage.s.toFixed(2)) +
      row('JS heap', mem);
    // game load
    const f = typeof FX !== 'undefined' ? FX : null, w = World;
    const parts = f ? f.add.length + f.norm.length : 0;
    e.load.innerHTML =
      row('Game state', (typeof G !== 'undefined' && G.st) || '-') +
      row('Particles', parts + ' / 3600', parts > 2400 ? '#ffa94d' : '') +
      row('Rings / beams / text', f ? f.rings.length + ' / ' + f.beams.length + ' / ' + f.floats.length : '-') +
      row('Projectiles', w.projs.length) +
      row('Blobs / effects', w.blobs.length + ' / ' + w.effects.length) +
      row('Timers / zones', w.timers.length + ' / ' + w.zones.length);
  },
  paintLog() {
    if (!this.built) return;
    const fmt = t => { const s = t / 1000; return String(Math.floor(s / 60)).padStart(2, '0') + ':' + (s % 60).toFixed(1).padStart(4, '0'); };
    this.el.log.innerHTML = this.log.length ? this.log.slice(0, 8).map(r => {
      const why = r.up + r.rn < r.ms * .4 ? 'browser/GC' : r.up > r.rn * 1.5 ? 'update' : r.rn > r.up * 1.5 ? 'render' : 'update+render';   // 'browser/GC' = the time was spent outside the game's own update and render
      return `<div class="pmRow"><span>${fmt(r.t)}</span><b>${r.ms.toFixed(0)} ms</b><span>${why} (${r.up.toFixed(0)}u/${r.rn.toFixed(0)}r)</span><span>${r.st}</span></div>`;
    }).join('') : '<div class="pmNone">none yet</div>';
  }
};
if (PerfMon.enabled) {
  addEventListener('keydown', e => {
    if (e.key !== 'F3') return;
    e.preventDefault(); e.stopPropagation();          // F3 is "find" in browsers
    if (!e.repeat) PerfMon.toggle();
  }, true);
  document.addEventListener('visibilitychange', () => { PerfMon.gap = true; });   // the first frame after a hidden tab is not a real lag spike
  addEventListener('resize', () => { if (PerfMon.open && PerfMon.pos) { PerfMon.place(PerfMon.pos.x, PerfMon.pos.y); PerfMon.sizeGraph(); } });
}
