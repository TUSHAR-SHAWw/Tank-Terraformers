'use strict';
// coach-mark tutorial
/* ---- guided in-game tutorial (coach marks on the real UI) ---- */
const Coach = { on: false, steps: [], i: 0, flag: '' };
const DRAFT_STEPS = [
  { sel: '#grid', t: 'Pick your weapons', p: 'This is the weapon pool. Click a weapon to take it. You and the bot pick in turns, and each weapon can only be taken once.', place: 'bottom' },
  { sel: '#shopBody aside:first-child', t: 'Your arsenal', p: 'Your picks appear here. Fill every slot. Each weapon is single-use in battle.', place: 'right' },
  { sel: '.gc.lock', t: 'Locked weapons', p: 'Weapons tagged LOCKED must be bought in the SHOP with coins. You earn coins by playing battles.', place: 'bottom' },
  { sel: '#btnAuto', t: 'In a hurry?', p: 'Auto-fill picks for you. When all slots are full, press START BATTLE.', place: 'above' }
];
const PRACTICE_STEPS = [
  { sel: '#pc1', t: 'Your target dummy', p: 'It never shoots back. Every blast that lands near it scores points for you, so you can see how strong each weapon is.', place: 'below' },
  { sel: '#tray', t: 'Every weapon, unlimited', p: 'This is every weapon you have unlocked, and none of them run out. Click a card, press 1 to 9, or Tab to cycle. Unlock more in the SHOP.', place: 'above' },
  { sel: '#ctrl', t: 'Aim and move', p: 'Set ANGLE and POWER with the sliders or arrow keys, or drag on the battlefield. Hold A / D to drive. The dotted arc previews the shot but ignores wind.', place: 'above' },
  { sel: '#fire', t: 'Fire as often as you like', p: 'Press FIRE or Space. Your weapon stays in the tray and your aim stays put, so you can adjust and fire again.', place: 'above' },
  { sel: '#btnRapid', t: 'Rapid fire', p: 'Turn this on (or press R) to fire again without waiting for the last shot to land. The game keeps its normal speed, so you can have many shots in the air at once.', place: 'below' },
  { sel: '#btnNewMap', t: 'New map', p: 'Terrain getting wrecked? This builds a fresh battlefield and resets your score.', place: 'below' },
  { sel: '#btnPause', t: 'Leaving practice', p: 'Open Pause and choose Quit to menu when you are done. The ? button next to it replays this guide.', place: 'below' }
];
const BATTLE_STEPS = [
  { sel: '#pc0', t: 'Your score', p: 'There are no hit points. Hit the enemy to score points. Most points after all volleys wins.', place: 'below' },
  { sel: '#mid', t: 'Watch the wind', p: 'Wind pushes shells sideways. The bar shows direction and strength. Lasers ignore it.', place: 'below' },
  { sel: '#ctrl', t: 'Aiming is easy', p: 'Your tank starts aimed at the enemy. Fine-tune ANGLE and POWER with the sliders, the arrow keys, or by dragging on the battlefield. Hold A / D to drive (uses fuel).', place: 'above' },
  { sel: '#btnAuto2', t: 'Auto-aim', p: 'Moved your tank or changed weapon? Press this button (or Q) to aim at the enemy again.', place: 'below' },
  { sel: '#tray', t: 'Choose a weapon', p: 'Click a card or press 1 to 9. Each weapon works once and you must fire them all. Hover a card for details.', place: 'above' },
  { sel: '#fire', t: 'Fire!', p: 'Press FIRE or Space. Close hits score the most, and shooting from high ground gives +20%. Good luck!', place: 'above' }
];
function coachStart(steps, flag) { if (Coach.on) return; Coach.on = true; Coach.steps = steps; Coach.i = -1; Coach.flag = flag; SFX.init(); $('#coach').classList.remove('off'); hideTip(); coachNext(true); }
function coachEnd(all) {
  Coach.on = false; $('#coach').classList.add('off');
  if (all) { if (Coach.flag === 'coachPractice') Save.coachPractice = true; else { Save.coachDraft = true; Save.coachBattle = true; } } else if (Coach.flag) Save[Coach.flag] = true;
  persist();
}
function coachNext(first) {
  if (!Coach.on) return; if (first !== true) SFX.tick();
  for (Coach.i++; Coach.i < Coach.steps.length; Coach.i++) { const e = document.querySelector(Coach.steps[Coach.i].sel); if (e && e.offsetParent !== null) break; }
  if (Coach.i >= Coach.steps.length) { coachEnd(false); return; }
  const st = Coach.steps[Coach.i], el = document.querySelector(st.sel); if (el.id !== 'grid' && el.closest('#grid')) el.scrollIntoView({ block: 'center' });
  const r = el.getBoundingClientRect(), a = toStage(r.left, r.top), b = toStage(r.right, r.bottom), pad = 7;
  const hole = $('#coachHole'); hole.style.left = (a.x - pad) + 'px'; hole.style.top = (a.y - pad) + 'px'; hole.style.width = (b.x - a.x + pad * 2) + 'px'; hole.style.height = (b.y - a.y + pad * 2) + 'px';
  const card = $('#coachCard'), last = Coach.i >= Coach.steps.length - 1;
  $('#coachN').textContent = `STEP ${Coach.i + 1} OF ${Coach.steps.length}`; $('#coachT').textContent = st.t; $('#coachP').textContent = st.p;
  $('#coachNext').textContent = last ? 'GOT IT' : 'NEXT'; $('#coachSkip').classList.toggle('off', last);
  const U = Stage.cs, W = 400 * U, h = card.offsetHeight * U, cx = (a.x + b.x) / 2; let left = clamp(cx - W / 2, 16, VW - W - 16), top, mode = 'none';
  if (st.place === 'above') { top = a.y - pad - h - 18; mode = 'dn'; } else if (st.place === 'below') { top = b.y + pad + 18; mode = 'up'; }
  else if (st.place === 'right') { left = b.x + pad + 18; top = clamp(a.y + 20, 16, VH - h - 16); } else { top = VH - h - 24; left = (VW - W) / 2; }
  top = clamp(top, 12, VH - h - 12);
  card.style.left = left + 'px'; card.style.top = top + 'px'; card.className = mode;
  $('#coachArrow').style.left = clamp((cx - left) / U - 8, 20, 400 - 36) + 'px';
}
