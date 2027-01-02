'use strict';
// auto-aim, screen fitting, tooltips, game state G
const COARSE = matchMedia('(pointer: coarse)').matches;   // touch screen: used by the phone camera
function autoAim(me, force) {
  if (!me) return; let en = World.enemyOf(me); if (!en || en.cloak) return; if (World.decoy && World.decoy.owner === en) en = Object.assign({}, en, { x: World.decoy.x, y: World.decoy.y }); if (force) me.manual = false; setMuzzle(me);
  const wp = WMAP[firingId(me)], mode = wp && wp.ai.mode; let angle, power = me.power;
  if (mode === 'laser' || mode === 'rail') {
    const raw = Math.atan2(-((en.y - 12) - (me.y - 19)), en.x - me.x) / DEG; angle = raw;
  } else if (wp && wp.ai.eval === 'hop') { const h = solveHop(me, en); angle = h.angle; power = h.power; }
  else { const f = wp ? wp.flight : { g: 1, w: 1, s: 1 }, s = solve(me.x, me.y, en, World.wind * f.w, f.g, f.s); angle = s.angle; power = s.power; }
  me.angle = wrapAng(Math.round(angle * 10) / 10); me.power = clamp(Math.round(power * 10) / 10, 5, 100);
}
function playClick() { SFX.init(); startMatch(); }

const saveCfg = () => putSave(CFG_KEY, JSON.stringify(Cfg));

let cv = $('#cv'), ctx = cv.getContext('2d');
const stage = $('#stage');
const Stage = { s: 1, k: 1, kx: 1, ky: 1, cap: 2, u: 1, hu: 1, cs: 1, phone: false };   // cap = max canvas resolution (see ui/performance.js)
const safeProbe = (() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:var(--safe-area-inset-top,0px) var(--safe-area-inset-right,0px) var(--safe-area-inset-bottom,0px) var(--safe-area-inset-left,0px)'; document.body.appendChild(d); return d; })();
/* ---- world size follows the window ----
   1 game unit = 1 CSS pixel while the window is between 1280x720 and the maximum world; bigger windows show more map
   (extra terrain generated on both sides, extra sky on top). Smaller windows shrink everything evenly so 1280x720 always fits.
   The world is rebuilt at the start of every new map (World.reset); resizing mid-match only rescales the current map. */
const camAY = () => VH - 388 * Stage.hu;   // zoom anchor: the gap between the top bar and the bottom panel (332 on the old 720-tall screen)
const WORLD = { minW: 1280, minH: 720, maxW: 2520, maxH: 1080, maxAspect: 2.6 };
/* Safe area (notches, rounded corners, dynamic island): CrazyGames sets --safe-area-inset-* on the page (inside the app's iframe env() is always 0 on Android),
   the fallback in css/base.css is env() for every other place. The values change on rotation, so they are re-checked after resizes and once a second. */
let safeSig = '';
const safeSigOf = a => [a.sl, a.st, a.sr, a.sb].join('|');
function safeCheck() { if (safeSigOf(safeArea()) !== safeSig) fit(); }
function safeArea() {
  const cs = getComputedStyle(safeProbe), sl = parseFloat(cs.paddingLeft) || 0, sr = parseFloat(cs.paddingRight) || 0, st = parseFloat(cs.paddingTop) || 0, sb = parseFloat(cs.paddingBottom) || 0;
  return { sl, st, sr, sb, aw: Math.max(200, innerWidth - sl - sr), ah: Math.max(120, innerHeight - st - sb) };
}
function wantedWorld() {
  const a = { aw: innerWidth, ah: innerHeight }, W = WORLD, fitMin = Math.min(a.aw / W.minW, a.ah / W.minH);
  const s = fitMin < 1 ? fitMin : Math.max(1, a.aw / W.maxW, a.ah / W.maxH);   // <1: small window, shrink; >1: window larger than the biggest world, enlarge
  const h = Math.min(W.maxH, a.ah / s), w = Math.min(W.maxW, a.aw / s, h * W.maxAspect);   // landscape only; anything wider than 21:9 gets side bars
  return { w: Math.max(W.minW, Math.floor(w)), h: Math.max(W.minH, Math.floor(h)) };
}
/** Adopt the window's world size (call before building a map). */
function applyWorldSize() {
  Live.pending = false; const d = wantedWorld(); VW = d.w; VH = d.h; T.init(); fit();
}
function fit() {
  const a = safeArea(), aw = innerWidth, ah = innerHeight; safeSig = safeSigOf(a);
  const s = Math.min(aw / VW, ah / VH); Stage.s = s;
  stage.style.width = VW + 'px'; stage.style.height = VH + 'px';
  // UI scale: menus and HUD are designed for 1280x720; on a bigger world they scale up evenly (see css/base.css)
  const u = Math.max(1, Math.min(VW / 1280, VH / 720)), fw = Math.min(VW / u, 1440);
  // Small windows (phones, but also small desktop/iframe sizes like 907x510 or 821x462): the whole 1280x720 design is shrunk to fit and its text gets tiny, so the HUD alone gets a boost (--hu).
  const small = s < .8;
  const boost = small ? Math.min(1.3, .8 / s) : 1, hu = u * boost;
  Stage.u = u; Stage.hu = hu; stage.style.setProperty('--u', u.toFixed(4)); stage.style.setProperty('--hu', hu.toFixed(4)); stage.style.setProperty('--fw', fw.toFixed(1)); stage.style.setProperty('--gx', (boost > 1 ? 0 : Math.max(0, (VW / u - fw) / 2)).toFixed(1));
  // Compact mode (landscape, small window, any input device): title, draft and shop use a smaller design frame (css/phone.css) so their text is readable.
  // The frame is the whole screen measured in design px; 1 design px is about 0.9 real px, so a 15px label shows at about 13px.
  const phone = small && innerWidth > innerHeight && innerHeight < 900, pk = phone ? Math.min(2.2, Math.max(1, .9 / s)) : 1;
  Stage.phone = phone; Stage.cs = phone ? pk : u; stage.classList.toggle('phone', phone);
  stage.style.setProperty('--fs', (phone ? pk : u).toFixed(4)); stage.style.setProperty('--cs', Stage.cs.toFixed(4));
  stage.style.setProperty('--fw', (phone ? VW / pk : fw).toFixed(1)); stage.style.setProperty('--fh', phone ? (VH / pk).toFixed(1) : '720');
  const inset = v => Math.max(0, v) / s, il = inset(a.sl), ir = inset(a.sr), it = inset(a.st), ib = inset(a.sb);
  for (const [n, v] of [['--sl', il], ['--sr', ir], ['--st', it], ['--sb', ib]]) stage.style.setProperty(n, v.toFixed(1) + 'px');
  if (phone) { stage.style.setProperty('--fw', ((VW - il - ir) / pk).toFixed(1)); stage.style.setProperty('--fh', ((VH - it - ib) / pk).toFixed(1)); }
  stage.classList.toggle('short', phone && (VH - it - ib) / pk < 440);
  stage.style.transform = `translate(${(aw - VW * s) / 2}px,${(ah - VH * s) / 2}px) scale(${s})`;
  // Render the canvas at the screen's real pixel density so tanks, text and effects stay sharp
  // (the stage is CSS-scaled when the window is small or huge, so a 1:1 bitmap would look pixelated).
  const k = Math.min(Stage.cap, Math.max(1, Math.min(s * Math.min(window.devicePixelRatio || 1, 3), 2560 / VW)));
  const w = Math.round(VW * k), h = Math.round(VH * k);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  Stage.kx = w / VW; Stage.ky = h / VH; Stage.k = Stage.kx;
}
/* After a live graphics change, start again with a new canvas, as a restart would: resizing the old one in place left some phones
   (Android WebView) running slowly until the game was reopened. */
function freshCanvas() {
  const n = cv.cloneNode(false); cv.replaceWith(n); cv = n; ctx = n.getContext('2d');
  wireCanvas(); fit();
  if (World.bg) { const { cloud, clouds } = World; World.renderBackground(); World.cloud = cloud; World.clouds = clouds; }   // sky at the new resolution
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
  setTimeout(safeCheck, 300); setTimeout(safeCheck, 900);   // the SDK may update the safe-area variables a moment after the resize
  rsT = setTimeout(() => {
    if (G.st === 'title') { if (VW !== wantedWorld().w || VH !== wantedWorld().h) demoWorld(); }   // title screen: just rebuild the demo battle
    else Live.pending = true;
  }, 250);
});
setInterval(safeCheck, 1000);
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
  const w = 250 * Stage.u, h = (tip.offsetHeight || 150) * Stage.u;
  tip.style.left = clamp(a.x - w / 2, 8, VW - w - 8) + 'px';
  tip.style.top = (above ? a.y - h - 10 * Stage.u : a.y + 10 * Stage.u) + 'px';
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
