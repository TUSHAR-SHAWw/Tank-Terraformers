'use strict';
// settings, pause, strategy tips
function buildSettings() {
  chips($('#chMusic'), [[true, 'On'], [false, 'Off']], () => Music.on, v => { if (Music.on !== v) toggleMusic(); });
  chips($('#chSfx'), [[true, 'On'], [false, 'Off']], () => !SFX.muted, v => { if (SFX.muted === v) toggleMute(); });
  chips($('#chAuto'), [[true, 'On'], [false, 'Off']], () => Cfg.autoAim, v => Cfg.autoAim = v);
  chips($('#chFollow'), [['off', 'Off'], ['wide', 'Wide'], ['close', 'Close']], () => Cfg.follow, v => Cfg.follow = v);
  chips($('#chShake'), [[0, 'Off'], [50, 'Low'], [100, 'Full']], () => Cfg.shake, v => Cfg.shake = v);
  chips($('#chHide'), [[true, 'Hide'], [false, 'Keep']], () => Cfg.hidePanel, v => Cfg.hidePanel = v);
  chips($('#chQuality'), [['high', 'High'], ['auto', 'Auto'], ['low', 'Low']], () => Cfg.gfx, v => { if (Cfg.gfx === v) return; Cfg.gfx = v; Perf.i = 0; Perf.apply(); freshCanvas(); });
  const bind = (id, key, apply, vid) => { const r = $(id); r.value = Cfg[key]; r.style.setProperty('--p', r.value + '%'); $(vid).textContent = r.value; r.oninput = () => { Cfg[key] = +r.value; r.style.setProperty('--p', r.value + '%'); $(vid).textContent = r.value; apply(r.value / 100); saveCfg(); }; r.onchange = () => { SFX.init(); SFX.pick(); r.blur(); }; };
  bind('#rMusic', 'musicVol', v => Music.setVol(v), '#vMusic'); bind('#rSfx', 'sfxVol', v => SFX.setVol(v), '#vSfx');
}
function openSettings() {
  SFX.init(); SFX.resume(); G.setPaused = ['aim', 'busy', 'ai'].includes(G.st) && !G.paused; if (G.setPaused) G.paused = true;
  buildSettings(); $('#btnSetQuit').classList.toggle('off', G.st === 'title'); $('#settings').classList.remove('off');
}
function closeSettings() { $('#settings').classList.add('off'); if (G.setPaused) { G.paused = false; G.setPaused = false; } }
function toggleMusic() { SFX.init(); SFX.resume(); const m = Music.toggle(); Cfg.music = m; saveCfg(); }
function toggleMute() { SFX.init(); const m = SFX.toggle(); Cfg.sfx = !m; saveCfg(); }
/* ------------------------------------------------------------ hide / show HUD */
function toggleHud(force) { const h = $('#hud'), on = force === undefined ? !h.classList.contains('nohud') : !!force; h.classList.toggle('nohud', on); const b = $('#btnHud'); if (b) { b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>' + (on ? '<path d="M3 3l18 18"/>' : '') + '</svg>'; b.classList.toggle('on', on); b.title = on ? 'Show the controls (H)' : 'Hide the controls (H)'; } }
/* ------------------------------------------------------------ strategy tips */
const TIPS = [
  ['A direct hit is not always the best shot', 'Burying a tank with <em>Dirtball</em> or <em>Mountain</em> (it snaps under any tank it lands near), dropping it down a <em>Piston</em> or <em>Digger</em> shaft, or pulling the ground out from under it can beat a plain blast.'],
  ['Read the weapon descriptions', 'Every weapon has a trick. Hover over it in the draft to read it. Many are worth far more than their raw damage when you use them as intended.'],
  ['Glue first, big hit second', 'A tank in <em>Glue Bomb</em> cannot drive and barely budges from blasts. It is a sitting duck: follow up with a heavy hitter like <em>Orbital Strike</em> or <em>Nuke</em>.'],
  ['Make Bouncy Paint your shield', '<em>Bouncy Paint</em> makes shells ricochet up to 8 times. Coat the ground in front of your tank to deflect incoming fire, or paint near the enemy so your shells bounce into them.'],
  ['Paint is also a safety net', 'Tanks that land on bouncy paint take no fall damage. Paint the ground under yourself before a <em>Rocket Hop</em> or when the enemy has <em>Piston</em> or <em>Digger</em>.'],
  ['Weapons that leave paint behind', '<em>Springer Shell</em>, <em>Pogo Bomb</em> and <em>Rubber Cluster</em> damage and paint the ground in one shot, so later shells can ricochet off the spots they leave.'],
  ['Quicksand wins slowly', '<em>Quicksand</em> lasts three volleys. An enemy stuck in it cannot move at all while it lasts, and you score points each time it sinks.'],
  ['Every weapon is single use', 'You cannot refill. Build a balanced arsenal: a reliable all-rounder, a terrain tool, a trap, and one or two heavy hitters. Do not draft only nukes.'],
  ['Check the wind before every shot', 'The dotted aim arc does NOT include wind, so read the wind bar and push your aim into it. The <em>Sniper</em> only feels 40% of it, and <em>Laser</em> ignores wind completely.'],
  ['Terrain is a weapon', 'Hills block shots. Raise a <em>Rampart</em> or <em>Mountain</em> in front of your tank for cover. A <em>Mountain</em> that lands near a tank rises right under it and buries it, so even a near miss can work.'],
  ['Take the high ground', '<em>Riser</em> lifts your tank on a pillar: everything you hit from above scores +20%. Break the pillar under an enemy and it falls.'],
  ['Shield before the big exchange', '<em>Aegis Shield</em> soaks the next 40 points of damage from any source, including your own blasts. That is about one medium hit, so save it for when you need it.'],
  ['Hills do not protect from every weapon', '<em>Rail Cutter</em> bores through 260px of rock, and <em>Deep Striker</em> punches through 130px. Do not hide behind terrain if the enemy has them.'],
  ['Lasers need a clear line', 'You can now aim a full 360°. Aim any beam straight at the enemy, even downhill. A beam stops at the first thing it touches, so clear the way first.'],
  ['Mind your own blast', 'Big blasts near your own tank cost you points. Check the aim preview, and think twice before firing a huge weapon at a close enemy.'],
  ['Plumb Bomb beats cover', '<em>Plumb Bomb</em> drops straight down after passing over the enemy. Use it when a wall or hill stands between you.'],
  ['Move to a better spot', 'Hold A / D to drive (it uses fuel). A tank on a good slope often has a much better angle than one stuck in a crater.'],
  ['Learn from your last shot', 'Your previous landing spot stays marked. Compare it with the aim preview, and remember the preview ignores wind, so adjust instead of repeating the same shot.'],
  ['Entomb to drain fuel', 'An enemy buried by <em>Dirtball</em> or <em>Mud Rain</em> spends its turns digging out. It also scores you points.'],
  ['Mountain Remover flips the game', '<em>Mountain Remover</em> slices off all land above its impact height. Use it against a tank sitting on a hill, or to destroy the enemy\'s cover.'],
  ['Rocket Hop is more than escape', 'Land beside the enemy with <em>Rocket Hop</em> for a STOMP shockwave, or leap to better ground. Aim it like any other shot.'],
  ['Do not ignore Wild Card', '<em>Wild Card</em> erupts into three random weapons. Unpredictable, but great when you are far behind and need something big.'],
  ['Use auto-aim as a starting point', 'Press Q for auto-aim, then adjust. It cannot see everything, and a smart tweak, like aiming for a spot behind a hill, often scores more.']
];
const tipBag = [];
function nextTip() { if (!tipBag.length) { for (let i = 0; i < TIPS.length; i++) tipBag.push(i); for (let i = tipBag.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [tipBag[i], tipBag[j]] = [tipBag[j], tipBag[i]]; } } return TIPS[tipBag.pop()]; }
function showStratTip(sel) { const el = $(sel); if (!el) return; const [h, p] = nextTip(); el.innerHTML = `<b>TIP</b><em>${h}.</em> ${p}`; if (!el.dataset.wired) { el.dataset.wired = 1; el.onclick = () => { const [h2, p2] = nextTip(); el.innerHTML = `<b>TIP</b><em>${h2}.</em> ${p2}`; SFX.tick(); }; } }
function togglePause() {
  if (!['aim', 'busy', 'ai'].includes(G.st) && !G.paused) return;
  G.paused = !G.paused; $('#pause').classList.toggle('off', !G.paused); if (G.paused) showStratTip('#tipPause');
}
