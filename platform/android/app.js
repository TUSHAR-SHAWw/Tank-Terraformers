'use strict';
// Android behaviour under Capacitor: hardware back button, app lifecycle, save flush, immersive mode.
// Needs (all defined earlier): G, Coach, coachEnd, togglePause, toTitle, closeSettings, closeStore, SFX, $, Loading. CG (boot.js) is only used when an event fires.
// In a desktop browser (no Capacitor) nothing is registered and this file does nothing.
const AndroidApp = {
  exitAt: 0, tt: 0,
  plugin(name) { try { return window.Capacitor && Capacitor.isNativePlatform() && Capacitor.Plugins && Capacitor.Plugins[name] || null; } catch (e) { return null; } },
  isOpen(sel) { const el = document.querySelector(sel); return !!el && !el.classList.contains('off'); },
  toast(msg) {
    let el = document.getElementById('androidToast');
    if (!el) { el = document.createElement('div'); el.id = 'androidToast'; el.style.cssText = 'position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:9000;padding:8px 18px;border-radius:18px;background:rgba(12,14,38,.92);color:#fff;font:700 15px Barlow,system-ui,sans-serif;pointer-events:none;opacity:0;transition:opacity .2s'; document.body.appendChild(el); }
    el.textContent = msg; el.style.opacity = '1'; clearTimeout(this.tt); this.tt = setTimeout(() => { el.style.opacity = '0'; }, 1800);
  },
  /* Hardware back. Mirrors the Escape-key logic in js/ui/input.js. Registering a listener turns off Capacitor's default (leave the app), so every case is handled here. */
  back() {
    if (typeof Loading !== 'undefined' && Loading.on) return;          // 1. still loading: ignore
    if (typeof CG !== 'undefined' && CG.adBusy) return;                // 2. an ad is loading or playing: ignore
    if (Coach.on) { coachEnd(true); return; }                          // 3. tutorial
    if (this.isOpen('#settings')) { closeSettings(); return; }         // 4. settings
    if (this.isOpen('#store')) { closeStore(); return; }               // 5. shop
    if (this.isOpen('#help')) { $('#help').classList.add('off'); return; }   // 6. how to play (no Escape handling in the desktop code)
    if (['aim', 'busy', 'ai'].includes(G.st)) { togglePause(); return; }     // 7. battle: pause, or resume when already paused
    if (G.st === 'shop') { toTitle(); return; }                        // 8. weapon draft
    if (G.st === 'over') { toTitle(); return; }                        // 9. results
    const now = Date.now();                                            // 10. title: leave the app on a second press within 2 s
    if (now - this.exitAt < 2000) { const A = this.plugin('App'); if (A && A.exitApp) A.exitApp(); return; }
    this.exitAt = now; this.toast('Press back again to exit');
  },
  /* Home button, app switcher, phone call, full-screen ad. Idempotent: the visibilitychange handler in boot.js does the same thing, and a second pause is skipped. */
  active(on) {
    if (!on) {
      if (['aim', 'busy', 'ai'].includes(G.st) && !G.paused) { G.hidePause = true; togglePause(); }
      try { SFX.ac && SFX.ac.suspend(); } catch (e) { }
      try { CG.flush(); } catch (e) { }                                // save mirror: write out what is waiting
    } else { G.hidePause = false; try { SFX.resume(); } catch (e) { } }
  },
  init() {
    const A = this.plugin('App'); if (!A) return;
    const on = (ev, fn) => { try { const p = A.addListener(ev, fn); if (p && p.catch) p.catch(() => { }); } catch (e) { } };
    on('backButton', () => this.back());
    on('appStateChange', s => this.active(!!(s && s.isActive)));
  }
};
// The game's launch() refuses to start unless a Sitelock object says ok (that check is for CrazyGames, see platform/crazygames/sitelock.js). Not needed here.
window.Sitelock = { ok: true };
// save mirror: write out what is queued whenever the app is hidden or closed (the lifecycle event above does it too; this also covers plain visibility changes)
addEventListener('pagehide', () => { try { CG.flush(); } catch (e) { } });
document.addEventListener('visibilitychange', () => { if (document.hidden) { try { CG.flush(); } catch (e) { } } });
// immersive landscape: hide the system status bar (soft-fails when the plugin is not installed)
try { const SB = AndroidApp.plugin('StatusBar'); if (SB && SB.hide) SB.hide(); } catch (e) { }
AndroidApp.init();
