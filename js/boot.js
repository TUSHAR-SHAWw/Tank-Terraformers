'use strict';
// start-up (load last). The platform layer (CG) is loaded before this file, from platform/<target>/
/* ------------------------------------------------------------------ boot */
function boot() {
  const nw = n => { const o = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], t = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']; return n < 20 ? o[n] : t[(n / 10) | 0] + (n % 10 ? '-' + o[n % 10] : ''); };
  $('.tag').textContent = `Two tanks, one hill, ${nw(WEAPONS.length)} weapons. Draft your arsenal, read the wind, and reshape the battlefield one crater at a time.`;
  Perf.apply(); wireInput(); buildTitle(); demoWorld();
  SFX.setVol(Cfg.sfxVol / 100); Music.setVol(Cfg.musicVol / 100); if (Cfg.music === false) Music.toggle(); if (Cfg.sfx === false) SFX.toggle();
  requestAnimationFrame(frame);
}
/* CG (the platform layer: ads, cloud save, loading and gameplay events) comes from platform/<target>/cg.js, chosen by the build (see build/targets.json). */
// all six Barlow weights are fetched up front: with font-display:swap the first use of a weight would otherwise show a fallback font for a moment
async function loadFonts() {
  if (!document.fonts) return;
  const ws = [400, 500, 600, 700, 800, 900]; let n = 0;
  const one = w => document.fonts.load(`${w} 16px "Barlow"`).catch(() => { }).then(() => { n++; Loading.set(55 + Math.round(20 * n / ws.length)); });
  try { await Promise.race([Promise.all(ws.map(one)).then(() => document.fonts.ready), new Promise(r => setTimeout(r, 6000))]); } catch (e) { }
}
async function launch() {
  if (typeof Sitelock === 'undefined' || !Sitelock.ok) return;   // sitelock (platform/crazygames/sitelock.js; the Android build defines Sitelock = { ok: true }): not on an allowed site, do not start
  try {
    Loading.set(55);                          // all scripts are in
    await loadFonts();                        // 55% to 75%
    Loading.set(75, 14);                      // platform SDK + save: the bar creeps while it waits
    await CG.init(); if (!CG.useStore) persist();
    Loading.set(90); CG.loading(true);
    boot();
    Loading.set(97);
    await Loading.frames(2);                  // the first frame is on screen behind the loading screen
  } catch (e) { console.error(e); }
  await Loading.done(); CG.loading(false);
  if (G.st === 'title' && !Save.coachDraft && !Save.coachBattle) { G.tutorial = true; startMatch(); }
}
launch();
/* Pause the battle and silence the audio while the tab is hidden (portal requirement: nothing keeps running in the background). */
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (['aim', 'busy', 'ai'].includes(G.st) && !G.paused) { G.hidePause = true; togglePause(); } try { SFX.ac && SFX.ac.suspend(); } catch (e) { } }
  else { G.hidePause = false; SFX.resume(); }   // back in the tab the pause menu is showing, so from here on it counts as paused
});
