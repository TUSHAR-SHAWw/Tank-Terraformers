'use strict';
let wireCanvas = () => {};
// midgame ad before a battle (CG.midgame skips it for new players and runs straight on)
const startBattle = () => CG.midgame(() => { if (G.st === 'shop') beginBattle(); });
// keyboard, mouse and touch controls
/* ------------------------------------------------------------- input */
const keys = {}; let keyT = {};
const hold = (btn, fn) => {
  let iv = null, to = null; const stop = () => { clearTimeout(to); clearInterval(iv); };
  btn.addEventListener('pointerdown', e => { e.preventDefault(); SFX.init(); fn(1); to = setTimeout(() => { iv = setInterval(() => fn(0), 55); }, 260); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, stop));
};
const wrapAng = a => { a = ((a % 360) + 360) % 360; return a > 180 ? a - 360 : a; };   // keep angles in (-180, 180]: full circle, 0 = right, 90 = up, 180 = left, -90 = straight down
function adjAngle(d, fine) { if (!G.human()) return; const t = G.me; t.manual = true; t.angle = wrapAng(t.angle + d * (fine ? .2 : 1)); }
function adjPower(d, fine) { if (!G.human()) return; const t = G.me; t.manual = true; t.power = clamp(t.power + d * (fine ? .2 : 1), 5, 100); }
const padDrive = { dir: 0 };
function driveInput() { const k = keys; return ((k.d || k.D || padDrive.dir > 0) ? 1 : 0) - ((k.a || k.A || padDrive.dir < 0) ? 1 : 0); }
function wireInput() {
  $$('#ctrl button').forEach(b => {
    const a = b.dataset.a;
    if (a === 'mvL' || a === 'mvR') {
      const dir = a === 'mvL' ? -1 : 1, off = () => { if (padDrive.dir === dir) padDrive.dir = 0; };
      b.addEventListener('pointerdown', e => { e.preventDefault(); SFX.init(); padDrive.dir = dir; });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, off));
    } else hold(b, first => { if (a === 'ang+') adjAngle(first ? 1 : .6); if (a === 'ang-') adjAngle(first ? -1 : -.6); if (a === 'pow+') adjPower(first ? 1 : .6); if (a === 'pow-') adjPower(first ? -1 : -.6); });
  });
  // Touch fires on finger-down: browsers send no "click" for a second finger (e.g. while one holds the aim anchor).
  // Mouse and keyboard still use click.
  for (const b of [$('#fire'), $('#fireMini')]) {
    let byTouch = false;
    const shoot = () => { if (!b.disabled && G.human()) fireNow(); };
    b.addEventListener('pointerdown', e => { byTouch = e.pointerType !== 'mouse'; if (byTouch) { e.preventDefault(); shoot(); } });
    b.onclick = e => { b.blur(); if (byTouch && e.detail) { byTouch = false; return; } shoot(); };   // skip the click that follows a tap
  }
  const sA = $('#sAng'), sP = $('#sPow');
  for (const s of [sA, sP]) { s.addEventListener('pointerdown', () => { s.dataset.drag = 1; SFX.init(); SFX.resume(); }); const off = () => { delete s.dataset.drag; s.blur(); }; s.addEventListener('pointerup', off); s.addEventListener('pointercancel', off); s.addEventListener('change', () => s.blur()); }
  sA.oninput = () => { if (G.human()) { G.me.manual = true; G.me.angle = wrapAng(180 - +sA.value); sA.style.setProperty('--p', (+sA.value / 3.6) + '%'); } };
  sP.oninput = () => { if (G.human()) { G.me.manual = true; G.me.power = +sP.value; sP.style.setProperty('--p', ((+sP.value - 5) / .95) + '%'); } };
  addEventListener('pointerdown', () => { SFX.init(); SFX.resume(); }, true);
  addEventListener('touchend', () => SFX.resume(), true);   // iOS only revives audio inside a user gesture
  // keep the embedding page from scrolling (arrows / space / wheel) - space stays usable inside text fields
  addEventListener('wheel', e => { const el = e.target && e.target.closest ? e.target : null; for (let n = el; n && n !== document.body; n = n.parentElement) if (n.scrollHeight > n.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(n).overflowY)) return; e.preventDefault(); const tr = el && el.closest('#tray'); if (tr) tr.scrollLeft += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; }, { passive: false });
  addEventListener('keydown', e => { if (['ArrowUp', 'ArrowDown', ' '].includes(e.key) && !(e.key === ' ' && e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName))) e.preventDefault(); });
  addEventListener('keydown', e => {
    if (typeof Loading !== 'undefined' && Loading.on) return;   // still loading: the game is not ready for input
    if (typeof CG !== 'undefined' && CG.adBusy) { e.preventDefault(); return; }   // ad requested or playing: nothing may be triggered underneath
    if (e.target && (e.target.id === 'inName' || e.target.id === 'inName2')) { if (e.key === 'Enter') playClick(); return; }
    SFX.init(); SFX.resume();
    const k = e.key; keys._shift = e.shiftKey;
    if (Coach.on) { if (k === 'Escape') coachEnd(true); else if (k === 'Enter' || k === ' ' || k === 'ArrowRight') { e.preventDefault(); coachNext(); } return; }
    if (!$('#settings').classList.contains('off')) { if (k === 'Escape') closeSettings(); return; }
    if (!$('#store').classList.contains('off')) { if (k === 'Escape') closeStore(); return; }
    if (k === '+' || k === '=') { World.zoomBy(1.2); return; }
    if (k === '-' || k === '_') { World.zoomBy(1 / 1.2); return; }
    if (k === 'z' || k === 'Z') { World.zoomReset(); return; }
    if (k === 'h' || k === 'H') { toggleHud(); return; }
    if ((k === 'r' || k === 'R') && G.practice && !G.paused) { toggleRapid(); return; }
    if (G.st === 'shop' && k === 'Escape') { if (Coach.on) coachEnd(false); toTitle(); return; }
    if (k === 'Escape' || k === 'p' || k === 'P') { togglePause(); return; }
    if (G.st === 'title' && k === 'Enter') { playClick(); return; }
    if (G.st === 'shop' && k === 'Enter' && !$('#btnStart').disabled) { startBattle(); return; }
    if (k === 'm' || k === 'M') { toggleMute(); return; }
    if (!G.human() || G.paused) return;
    const fine = e.shiftKey;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(k)) {
      e.preventDefault();
      if (!keys[k]) { keys[k] = true; keyT[k] = performance.now(); if (k === 'ArrowLeft') adjAngle(1, fine); if (k === 'ArrowRight') adjAngle(-1, fine); if (k === 'ArrowUp') adjPower(1, fine); if (k === 'ArrowDown') adjPower(-1, fine); }
    } else if (k === 'q' || k === 'Q') { autoAim(G.me, true); SFX.tick(); FX.text(G.me.x, G.me.y - 70, 'AUTO-AIM', '#ffffff', 17, .9); }
    else if (k === 'a' || k === 'A' || k === 'd' || k === 'D') { keys[k] = true; }
    else if (k === ' ' || k === 'Enter') { e.preventDefault(); if (!e.repeat) fireNow(); }
    else if (k === 'Tab') { e.preventDefault(); const w = G.me.weapons, i = w.indexOf(G.me.sel); selectWeapon(w[(i + (e.shiftKey ? -1 : 1) + w.length) % w.length]); }
    else if (/^[0-9]$/.test(k)) { const i = k === '0' ? 9 : +k - 1; if (G.me.weapons[i]) selectWeapon(G.me.weapons[i]); }
  });
  addEventListener('keyup', e => { delete keys[e.key]; if (e.key.length === 1) { delete keys[e.key.toLowerCase()]; delete keys[e.key.toUpperCase()]; } keys._shift = e.shiftKey; });
  addEventListener('blur', () => { for (const k in keys) delete keys[k]; padDrive.dir = 0; });
  // pointer aim + camera.  Not zoomed: drag anywhere to aim.  Zoomed in: drag the round aim handle to aim, drag empty space to pan the view.
  //   Right/middle-drag also pans; mouse wheel zooms at the cursor; two fingers pinch-zoom (and pan).
  const live = () => ['aim', 'busy', 'ai', 'over'].includes(G.st) && !G.paused;
  const zoomed = () => World.mz > 1.02;
  const toWorld = (cx, cy) => { const p = toStage(cx, cy), v = World.view; return v ? { x: v.cx + (p.x - v.ax) / v.z, y: v.cy + (p.y - v.ay) / v.z } : p; };   // screen -> map, undoing the camera zoom/pan
  const onHandle = (cx, cy) => { const t = G.me; if (!t || !G.human()) return false; const h = aimHandlePos(t), p = toWorld(cx, cy), z = World.view ? World.view.z : 1; return Math.hypot(p.x - h.x, p.y - h.y) * z <= 44; };
  const aimFrom = (cx, cy) => { G.me.manual = true; const p = toWorld(cx, cy), t = G.me, px = t.x + Math.sin(t.tilt) * 19, py = t.y - Math.cos(t.tilt) * 19, dx = p.x - px, dy = py - p.y; t.angle = wrapAng(Math.atan2(dy, dx) / DEG); t.power = clamp(Math.hypot(dx, dy) / 2.3, 5, 100); };
  let drag = null, pan = null, pinch = null; const pts = new Map(), ignore = new Set();   // drag/pan: {id, x, y}; pts: active pointers; ignore: fingers left over after a pinch
  const endPointer = e => { pts.delete(e.pointerId); ignore.delete(e.pointerId); if (drag && drag.id === e.pointerId) drag = null; if (pan && pan.id === e.pointerId) pan = null; if (pts.size < 2) pinch = null; cv.style.cursor = ''; };
  wireCanvas = () => {   // also run for the new canvas after a graphics change (ui/stage.js freshCanvas)
  cv.addEventListener('pointerdown', e => {
    SFX.init(); SFX.resume(); if (e.pointerType !== 'mouse') pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2 && live()) {                                       // second finger: switch from aim/pan to pinch
      const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: World.zoomNow(), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
      for (const id of pts.keys()) ignore.add(id); drag = pan = null; return;
    }
    if (ignore.has(e.pointerId) || !live()) return;
    if (e.button === 1 || e.button === 2) { e.preventDefault(); pan = { id: e.pointerId, x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); return; }
    if (e.button !== 0) return;
    if (zoomed() && !onHandle(e.clientX, e.clientY)) { pan = { id: e.pointerId, x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; return; }
    if (!G.human()) return;
    drag = { id: e.pointerId }; cv.setPointerCapture(e.pointerId); aimFrom(e.clientX, e.clientY);
  });
  cv.addEventListener('pointermove', e => {
    if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pts.size >= 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y) || 1, m = toStage((a.x + b.x) / 2, (a.y + b.y) / 2);
      const f = clamp(pinch.z0 * d / pinch.d, 1, 3) / World.zoomNow();        // total finger spread since the pinch began, so tiny steps still add up
      World.zoomAt(f, m.x, m.y);
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; World.panBy((mx - pinch.mx) / Stage.s, (my - pinch.my) / Stage.s); pinch.mx = mx; pinch.my = my;   // two-finger drag pans too
      return;
    }
    if (ignore.has(e.pointerId)) return;
    if (drag && drag.id === e.pointerId && G.human()) aimFrom(e.clientX, e.clientY);
    else if (pan && pan.id === e.pointerId) { World.panBy((e.clientX - pan.x) / Stage.s, (e.clientY - pan.y) / Stage.s); pan.x = e.clientX; pan.y = e.clientY; }
    else if (e.pointerType === 'mouse' && !drag && !pan) cv.style.cursor = zoomed() && live() && !onHandle(e.clientX, e.clientY) ? 'grab' : '';
  });
  cv.addEventListener('pointerup', endPointer); cv.addEventListener('pointercancel', endPointer);
  cv.addEventListener('wheel', e => { if (!live()) return; e.preventDefault(); const p = toStage(e.clientX, e.clientY); World.zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, p.x, p.y); }, { passive: false });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  };
  wireCanvas();
  // menus
  $('#btnPlay').onclick = playClick; $('#btnQuick').onclick = () => { SFX.init(); CG.midgame(() => { if (G.st === 'title') startMatch(true); }); };
  $('#btnShop').onclick = () => Store.open('weapons'); $$('#storeTabs .chip').forEach(b => b.onclick = () => Store.setTab(b.dataset.tab)); $('#btnMoreTanks').onclick = () => Store.open('paint'); $('#btnStoreBack').onclick = closeStore; $('#btnRestock').onclick = () => Store.refresh(); $('#btnRestockAd').onclick = () => Store.refreshAd(); $('#btnRandomAd').onclick = () => Store.randomWeaponAd();
  $('#btnResShop').onclick = () => { toTitle(); Store.open(); };   // navigation buttons never show an ad
  $('#btnTut').onclick = () => { Save.coachDraft = false; Save.coachBattle = false; Save.coachPractice = false; persist(); G.tutorial = true; playClick(); };
  $('#coachNext').onclick = e => { e.currentTarget.blur(); coachNext(); }; $('#coachSkip').onclick = e => { e.currentTarget.blur(); coachEnd(true); };
  $('#btnAuto2').onclick = e => { e.currentTarget.blur(); if (G.human()) { autoAim(G.me, true); SFX.tick(); FX.text(G.me.x, G.me.y - 70, 'AUTO-AIM', '#ffffff', 17, .9); } };
  $('#btnHow').onclick = () => $('#help').classList.remove('off');
  $('#btnHelpClose').onclick = () => $('#help').classList.add('off');
  $('#btnStart').onclick = startBattle; $('#btnAuto').onclick = () => Shop.auto(); $('#btnAutoAll').onclick = () => Shop.pvpAutoAll();
  $('#btnShopBack').onclick = () => { if (G.st !== 'shop') return; if (Coach.on) coachEnd(false); SFX.ui(); toTitle(); };
  $('#btnCoinsAd').onclick = () => Store.coinsAd(); $('#btnFuelAd').onclick = refuelAd; $('#btnAgain').onclick = () => CG.midgame(startMatch); $('#btnMenu').onclick = toTitle;   // midgame ad: only on Rematch (a natural break between battles). Shop / Main menu are navigation: no ad
  $('#btnPause').onclick = togglePause; $('#btnResume').onclick = togglePause; $('#btnQuit').onclick = toTitle;
  $('#btnSettings').onclick = $('#btnPauseSet').onclick = openSettings;
  $('#btnSetBack').onclick = closeSettings; $('#btnSetQuit').onclick = () => { closeSettings(); toTitle(); };
  $('#btnRapid').onclick = e => { e.currentTarget.blur(); toggleRapid(); }; $('#btnPracHelp').onclick = e => { e.currentTarget.blur(); if (G.practice && !Coach.on && !G.paused) coachStart(PRACTICE_STEPS, 'coachPractice'); }; $('#btnNewMap').onclick = e => { e.currentTarget.blur(); practiceReset(); };
  $('#btnHud').onclick = e => { e.currentTarget.blur(); toggleHud(); };
  $('#zIn').onclick = () => World.zoomBy(1.25); $('#zOut').onclick = () => World.zoomBy(1 / 1.25); $('#zReset').onclick = () => World.zoomReset();
}
