'use strict';
// auto-aim, screen fitting, tooltips, game state G
function autoAim(me, force) {
  if (!me) return; const en = World.enemyOf(me); if (!en) return; if (force) me.manual = false; setMuzzle(me);
  const wp = WMAP[me.sel], mode = wp && wp.ai.mode; let angle, power = me.power;
  if (mode === 'laser' || mode === 'rail') {
    const raw = Math.atan2(-((en.y - 12) - (me.y - 19)), en.x - me.x) / DEG; angle = raw;
  } else if (wp && wp.ai.eval === 'hop') { const h = solveHop(me, en); angle = h.angle; power = h.power; }
  else { const sn = wp && wp.id === 'sniper', s = solve(me.x, me.y, en, World.wind * (sn ? .4 : 1), sn ? .5 : 1); angle = s.angle; power = s.power; }
  me.angle = wrapAng(Math.round(angle * 10) / 10); me.power = clamp(Math.round(power * 10) / 10, 5, 100);
}
function playClick() { SFX.init(); startMatch(); }

const saveCfg = () => { try { localStorage.setItem('craterduel.cfg', JSON.stringify(Cfg)); } catch (e) { } };

const cv = $('#cv'), ctx = cv.getContext('2d'), stage = $('#stage');
const Stage = { s: 1, k: 1, kx: 1, ky: 1, cap: 2 };   // cap = max canvas resolution (see ui/performance.js)
const safeProbe = (() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'; document.body.appendChild(d); return d; })();
function fit() {
  const cs = getComputedStyle(safeProbe), sl = parseFloat(cs.paddingLeft) || 0, sr = parseFloat(cs.paddingRight) || 0, st = parseFloat(cs.paddingTop) || 0, sb = parseFloat(cs.paddingBottom) || 0;
  const aw = Math.max(200, innerWidth - sl - sr), ah = Math.max(120, innerHeight - st - sb);
  const s = Math.min(aw / VW, ah / VH); Stage.s = s;
  stage.style.transform = `translate(${sl + (aw - VW * s) / 2}px,${st + (ah - VH * s) / 2}px) scale(${s})`;
  // Render the canvas at the screen's real pixel density so tanks, text and effects stay sharp
  // (the stage is CSS-scaled, so a fixed 1280x720 bitmap would be stretched and look pixelated).
  const k = Math.min(Stage.cap, Math.max(1, Math.min(s * Math.min(window.devicePixelRatio || 1, 3), 2560 / VW)));
  const w = Math.round(VW * k), h = Math.round(VH * k);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  Stage.kx = w / VW; Stage.ky = h / VH; Stage.k = Stage.kx;
}
function render() {
  ctx.setTransform(Stage.kx, 0, 0, Stage.ky, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  World.draw(ctx); drawEndFx(ctx);
}
addEventListener('resize', fit); fit();
function toStage(cx, cy) { const r = stage.getBoundingClientRect(); return { x: (cx - r.left) / Stage.s, y: (cy - r.top) / Stage.s }; }

/* ------------------------------------------------------------- tooltip */
const tip = $('#tip');
let tipTimer = 0, lastPtr = 'mouse';
addEventListener('pointerdown', e => { lastPtr = e.pointerType || 'mouse'; }, true);
function showTip(wp, el, above) {
  clearTimeout(tipTimer); if (lastPtr !== 'mouse') tipTimer = setTimeout(hideTip, 3000);       // a tap has no "mouse leave", so touch info fades by itself after 3 s
  const r = el.getBoundingClientRect(), a = toStage(r.left + r.width / 2, above ? r.top : r.bottom);
  tip.innerHTML = tipHTML(wp);
  const w = 250, h = tip.offsetHeight || 150;
  tip.style.left = clamp(a.x - w / 2, 8, VW - w - 8) + 'px';
  tip.style.top = (above ? a.y - h - 10 : a.y + 10) + 'px';
  tip.classList.add('show');
}
const hideTip = () => { clearTimeout(tipTimer); tip.classList.remove('show'); };
function tipHTML(wp) {
  return `<h4>${wp.name}</h4><div class="cat" style="color:${wp.color}">${wp.cat.toUpperCase()}</div><p>${wp.desc}</p>
  <div class="bar"><b>POWER</b><i><u style="width:${clamp(wp.pts / 120 * 100, 0, 100)}%"></u></i></div>
  <div class="bar r"><b>BLAST</b><i><u style="width:${clamp(wp.rad / 130 * 100, 3, 100)}%"></u></i></div>`;
}

/* --------------------------------------------------------------- state */
const G = {
  st: 'title', practice: false, rapid: false, pend: false, fireAt: 0, pvp: false, tutorial: false, tanks: [], cur: 0, fired: 0, paused: false, quietT: 0, busyT: 0, ai: null, demoT: 2, demoN: 0, over: false, fw: 0,
  get me() { return this.tanks[this.cur]; },
  human() { return this.st === 'aim' && !this.me.ai; }
};

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
