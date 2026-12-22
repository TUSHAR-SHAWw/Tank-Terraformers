'use strict';
// Android-only content and behaviour tweaks, applied at runtime AFTER the game's own scripts and BEFORE js/boot.js starts the game.
// Nothing in the game's files is edited: everything below changes in-memory objects. Each tweak fails softly (console warning) if the game's code is renamed.
(function () {
  const warn = m => { try { console.warn('[android overrides] ' + m); } catch (e) { } };
  const step = (name, fn) => { try { fn(); } catch (e) { warn(name + ' failed: ' + e.message); } };

  /* 1. Family-friendly weapon names and wording (ids, balance and saves are unchanged) */
  step('weapon names', () => {
    const R = {
      nuke: ['Rocket', 'The hardest hitter in the game. One giant boom and a big crater.'],
      mega: ['Mega Rocket', 'A colossal blast. Not quite the punch of the Rocket, but nowhere to hide.'],
      napalm: ['Goo Splat', 'Sprays hot sticky goo that flows downhill and splats any tank it touches.'],
    };
    for (const id in R) { const w = WMAP[id]; if (!w) { warn('weapon not found: ' + id); continue; } w.name = R[id][0]; w.desc = R[id][1]; }
  });
  /* 2. Their icons: cartoon rockets instead of a radiation symbol / mushroom cloud */
  step('icons', () => {
    ICON_DRAW.nuke = (c, col) => { IP.missile(c, 54, 46, 72, -.75, col); IP.flame(c, 22, 66, .8, '#fff4b0', '#ff7a2a'); IP.star(c, 76, 14, 7, 5, '#ffe27a'); IP.star(c, 16, 28, 5, 4, '#ffe27a'); IP.star(c, 84, 62, 4, 4, '#ffffff'); };
    ICON_DRAW.mega = (c, col) => { IP.missile(c, 40, 62, 46, -.75, shade(col, .8)); IP.missile(c, 58, 44, 84, -.75, col); IP.flame(c, 20, 70, 1.05, '#fff4b0', '#ff5a1a'); IP.star(c, 78, 12, 8, 5, '#ffe27a'); IP.star(c, 14, 26, 5, 4, '#ffe27a'); IP.star(c, 86, 60, 4, 4, '#ffffff'); };
  });
  /* 3. No mushroom cloud on the Rocket blast (smoke, sparks and debris stay) */
  step('explosion', () => { if (STYLES.nuke) STYLES.nuke.mush = false; else warn('explosion style not found: nuke'); });
  /* 4. Strategy tips mention the old names */
  step('tips', () => { for (const t of TIPS) for (let i = 0; i < t.length; i++) if (typeof t[i] === 'string') t[i] = t[i].replace(/\bNuke\b/g, 'Rocket').replace(/\bnukes\b/g, 'rockets'); });
  /* 5. First-launch graphics quality: auto (a saved setting always wins) */
  step('graphics default', () => { let saved = null; try { saved = localStorage.getItem(CFG_KEY); } catch (e) { } if (saved === null) Cfg.gfx = 'auto'; });

  /* 6. Privacy policy: a button in Settings and in How to play, opened in the system browser (Google Play requires the link inside the app) */
  step('privacy buttons', () => {
    const open = () => { const url = PLATFORM_CONFIG.privacyUrl; try { const B = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Browser; if (B && B.open) { B.open({ url }); return; } } catch (e) { } try { window.open(url, '_blank', 'noopener'); } catch (e) { } };
    const set = document.querySelector('#settings .btns2'), help = document.querySelector('#help .btns2');
    if (set) { const row = document.createElement('div'); row.className = 'srow'; row.innerHTML = '<label>PRIVACY</label><button id="btnPrivacy">Privacy policy</button><span class="hint2">Opens in your browser</span>'; set.parentNode.insertBefore(row, set); row.querySelector('button').onclick = open; } else warn('settings buttons row not found');
    if (help) { const b = document.createElement('button'); b.id = 'btnPrivacy2'; b.textContent = 'Privacy policy'; b.onclick = open; help.appendChild(b); } else warn('help buttons row not found');
  });
  /* (the soft-keyboard resize guard lives in platform/android/early.js: it has to be registered before the game's own resize handler) */
})();
