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
/* ---- world size follows the window ----
   1 game unit = 1 CSS pixel while the window is between 1280x720 and the maximum world; bigger windows show more map
   (extra terrain generated on both sides, extra sky on top). Smaller windows shrink everything evenly so 1280x720 always fits.
   The world is rebuilt at the start of every new map (World.reset); resizing mid-match only rescales the current map. */
const camAY = () => VH - 388;   // zoom anchor: the gap between the top bar and the bottom panel (332 on the old 720-tall screen)
const WORLD = { minW: 1280, minH: 720, maxW: 2520, maxH: 1080, maxAspect: 21 / 9 };
function safeArea() {
  const cs = getComputedStyle(safeProbe), sl = parseFloat(cs.paddingLeft) || 0, sr = parseFloat(cs.paddingRight) || 0, st = parseFloat(cs.paddingTop) || 0, sb = parseFloat(cs.paddingBottom) || 0;
  return { sl, st, aw: Math.max(200, innerWidth - sl - sr), ah: Math.max(120, innerHeight - st - sb) };
}
function wantedWorld() {
  const a = safeArea(), W = WORLD, fitMin = Math.min(a.aw / W.minW, a.ah / W.minH);
  const s = fitMin < 1 ? fitMin : Math.max(1, a.aw / W.maxW, a.ah / W.maxH);   // <1: small window, shrink; >1: window larger than the biggest world, enlarge
  const h = Math.min(W.maxH, a.ah / s), w = Math.min(W.maxW, a.aw / s, h * W.maxAspect);   // landscape only; anything wider than 21:9 gets side bars
  return { w: Math.max(W.minW, Math.floor(w)), h: Math.max(W.minH, Math.floor(h)) };
}
/** Adopt the window's world size (call before building a map). */
function applyWorldSize() {
  Live.pending = false; const d = wantedWorld(); VW = d.w; VH = d.h; T.init(); fit();
}
function fit() {
  const a = safeArea(), aw = a.aw, ah = a.ah;
  const s = Math.min(aw / VW, ah / VH); Stage.s = s;
  stage.style.width = VW + 'px'; stage.style.height = VH + 'px';
  stage.style.transform = `translate(${a.sl + (aw - VW * s) / 2}px,${a.st + (ah - VH * s) / 2}px) scale(${s})`;
  // Render the canvas at the screen's real pixel density so tanks, text and effects stay sharp
  // (the stage is CSS-scaled when the window is small or huge, so a 1:1 bitmap would look pixelated).
  const k = Math.min(Stage.cap, Math.max(1, Math.min(s * Math.min(window.devicePixelRatio || 1, 3), 2560 / VW)));
  const w = Math.round(VW * k), h = Math.round(VH * k);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  Stage.kx = w / VW; Stage.ky = h / VH; Stage.k = Stage.kx;
}
function render() {
  ctx.setTransform(Stage.kx, 0, 0, Stage.ky, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  World.draw(ctx); drawEndFx(ctx);
}
/* Live resize: a bigger window enlarges the map during a match (new terrain on both sides, sky on top; see World.grow).
   It happens at a quiet moment (your turn, nothing flying or burning). A smaller window just rescales the current map; the map never shrinks mid-match. */
const Live = { pending: false };
let rsT = 0;
addEventListener('resize', () => {
  fit();
  clearTimeout(rsT);
  rsT = setTimeout(() => {
    if (G.st === 'title') { if (VW !== wantedWorld().w || VH !== wantedWorld().h) demoWorld(); }   // title screen: just rebuild the demo battle
    else Live.pending = true;
  }, 250);
});
function liveGrow() {
  if (!Live.pending || !(G.st === 'aim' || G.st === 'shop') || !World.canGrow()) return;
  Live.pending = false;
  const d = wantedWorld(); if (d.w <= VW + 8 && d.h <= VH + 8) return;
  if (World.grow(Math.max(d.w, VW), Math.max(d.h, VH))) fit();
}
fit();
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
