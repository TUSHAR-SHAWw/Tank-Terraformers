'use strict';
// weapon tray and HUD
/* ------------------------------------------------------------- tray/HUD */
function selectWeapon(id) { const me = G.me; if (!G.human() || !me.weapons.includes(id)) return; me.sel = id; if (Cfg.autoAim && !me.manual) autoAim(me); SFX.tick(); buildTray(); }
// whose tray and controls are on screen: 2-player and the bot's turn show the shooter, otherwise the player
function shownTank() { return G.pvp || (G.me && G.me.ai) ? G.me : G.tanks[0]; }
function buildTray() {
  const t = $('#tray'), me = shownTank(), keepX = t.scrollLeft; t.innerHTML = ''; t.classList.toggle('dis', !G.human()); t.classList.toggle('bot', !!me.ai);
  me.weapons.forEach((id, i) => {
    const wp = WMAP[id], d = document.createElement('div'); d.className = 'wc' + (me.sel === id && (!me.ai || (G.ai && G.ai.picked)) ? ' sel' : ''); d.style.setProperty('--c', wp.color);
    d.innerHTML = `<i>${i < 9 ? i + 1 : i === 9 ? 0 : ''}</i><img src="${iconURL(wp)}"><span>${wp.name}</span>`;
    d.onclick = () => { selectWeapon(id); const nc = $('#tray').children[me.weapons.indexOf(id)]; if (nc && lastPtr !== 'mouse') showTip(wp, nc, true); };
    d.onmouseenter = () => showTip(wp, d, true); d.onmouseleave = hideTip;
    t.appendChild(d);
  });
  t.scrollLeft = keepX;                                          // rebuilding must not snap the side-scroll back to the start
  const sc = t.querySelector('.sel');
  if (sc) { const l = sc.offsetLeft - t.offsetLeft, r = l + sc.offsetWidth; if (l < t.scrollLeft) t.scrollLeft = l - 4; else if (r > t.scrollLeft + t.clientWidth) t.scrollLeft = r - t.clientWidth + 4; }
}
let lastHud = {};
// HUD elements never change after load, so look each one up once instead of every frame
const hudEl = {};
const $h = sel => hudEl[sel] || (hudEl[sel] = $(sel));
function setTxt(id, v) { if (lastHud[id] !== v) { lastHud[id] = v; $h('#' + id).textContent = v; } }
function setCls(el, key, name, on) { if (lastHud[key] !== on) { lastHud[key] = on; el.classList.toggle(name, on); } }
function updateHud() {
  const [a, b] = G.tanks, me = G.me;
  setCls($h('#pc0'), 'pc0act', 'act', G.cur === 0 && G.st !== 'over'); setCls($h('#pc1'), 'pc1act', 'act', G.cur === 1 && G.st !== 'over');
  const q = (sel, v) => { if (lastHud[sel] !== v) { lastHud[sel] = v; $h(sel).textContent = v; } };
  q('#pc0 .ps', Math.round(a.score)); q('#pc1 .ps', Math.round(b.score));
  q('#pc0 .pw', G.practice ? 'Unlimited weapons · ' + a.mdl.name : a.weapons.length + ' shots left · ' + a.mdl.name); q('#pc1 .pw', G.practice ? 'Target dummy' : b.weapons.length + ' shots left · ' + b.mdl.name);
  if (G.practice) setTxt('volley', `PRACTICE · ${G.fired} SHOT${G.fired === 1 ? '' : 'S'}${G.rapid ? ' · RAPID' : ''}`); else setTxt('volley', `VOLLEY ${Math.min(Cfg.vol, Math.floor(G.fired / 2) + (G.st === 'busy' ? 0 : 1) || 1)} / ${Cfg.vol}`);
  const w = World.wind, mx = Math.max(1, World.windMax), f = Math.abs(w) / mx * 50, wf = $h('#windfill');
  const wl = (w >= 0 ? 50 : 50 - f) + '%', ww = f + '%';
  if (lastHud.wfW !== ww) { lastHud.wfW = ww; wf.style.width = ww; } if (lastHud.wfL !== wl) { lastHud.wfL = wl; wf.style.left = wl; }
  setTxt('windtxt', World.windMax === 0 ? 'NO WIND' : `WIND ${w < 0 ? '◀' : w > 0 ? '▶' : ''} ${Math.abs(w).toFixed(1)}`);
  const cp = shownTank(), ang = Math.round(cp.angle), pw = Math.round(cp.power);     // 2-player: the control panel follows whoever's turn it is
  setTxt('vAng', ang + '°'); setTxt('vPow', String(pw)); setTxt('vMov', Math.round(cp.fuel / Math.max(1, cp.fuelMax) * 100) + '%');
  const fa = $h('#btnFuelAd'), show = canRefuel() ? '' : 'none'; if (fa.style.display !== show) fa.style.display = show;
  setCls($h('#bottom'), 'bottomHide', 'hide', G.st === 'busy' && Cfg.hidePanel); setTxt('zVal', World.zoomNow().toFixed(1) + '×');   // slide the panel away while a shot is in flight
  const sA = $h('#sAng'), sP = $h('#sPow'), hu = G.human();
  if (sA.disabled !== !hu) sA.disabled = !hu; if (sP.disabled !== !hu) sP.disabled = !hu;
  if (!sA.dataset.drag) { sA.value = 180 - cp.angle; const pa = ((180 - cp.angle) / 3.6) + '%'; if (lastHud.pA !== pa) { lastHud.pA = pa; sA.style.setProperty('--p', pa); } }
  if (!sP.dataset.drag) { sP.value = cp.power; const pp = ((cp.power - 5) / .95) + '%'; if (lastHud.pP !== pp) { lastHud.pP = pp; sP.style.setProperty('--p', pp); } }
  if (lastHud.fuelBar !== true) { lastHud.fuelBar = true; $h('#pips').innerHTML = '<div class="fuel"><i></i></div>'; delete hudEl['#pips .fuel i']; delete hudEl['#pips .fuel']; }
  const fw = (cp.fuel / Math.max(1, cp.fuelMax) * 100) + '%'; if (lastHud.fuelW !== fw) { lastHud.fuelW = fw; $h('#pips .fuel i').style.width = fw; }
  setCls($h('#pips .fuel'), 'fuelLow', 'low', cp.fuel < cp.fuelMax * .25);
  const cc = G.pvp || cp.ai ? cp.color : ''; if (lastHud.cc !== cc) { lastHud.cc = cc; $h('#ctrl').style.borderColor = cc; }
  const human = G.human(), fireOff = !human || !me.sel, fire = $h('#fire'), fireMini = $h('#fireMini'), auto2 = $h('#btnAuto2');
  if (fire.disabled !== fireOff) fire.disabled = fireOff; if (fireMini.disabled !== fireOff) fireMini.disabled = fireOff; if (auto2.disabled !== !human) auto2.disabled = !human;
  if (!hudEl.ctrlBtns) hudEl.ctrlBtns = $$('#ctrl button');   // same order of writes as before: the control-panel buttons end up following `human`
  for (const btn of hudEl.ctrlBtns) if (btn.disabled !== !human) btn.disabled = !human;
  const tray = $h('#tray'); if (tray.classList.contains('dis') === human) tray.classList.toggle('dis', !human);
}

/* rewarded ad: one fuel refill per battle, offered against the bot when your tank is nearly out. Never while stuck in glue, quicksand or dirt. */
function canRefuel() {
  const me = G.me;
  return !!me && CG.canOffer() && !G.pvp && !G.practice && G.st === 'aim' && G.human() && !me.fuelAd && me.fuel < me.fuelMax * .25 && !me.entombed && !me.sandN && !World.inZone('glue', me);
}
function refuelAd() {
  const me = G.me; if (!canRefuel()) return;
  CG.rewarded(() => { if (G.me !== me) return; me.fuelAd = true; me.fuel = me.fuelMax; SFX.pick(); }, () => { }, 'fuel');
}
