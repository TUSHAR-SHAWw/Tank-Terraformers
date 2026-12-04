'use strict';
// weapon tray and HUD
/* ------------------------------------------------------------- tray/HUD */
function selectWeapon(id) { const me = G.me; if (!G.human() || !me.weapons.includes(id)) return; me.sel = id; if (Cfg.autoAim && !me.manual) autoAim(me); SFX.tick(); buildTray(); }
function buildTray() {
  const t = $('#tray'), me = G.pvp ? G.me : G.tanks[0], keepX = t.scrollLeft; t.innerHTML = ''; t.classList.toggle('dis', !G.human());
  me.weapons.forEach((id, i) => {
    const wp = WMAP[id], d = document.createElement('div'); d.className = 'wc' + (me.sel === id && (G.pvp || G.cur === 0) ? ' sel' : ''); d.style.setProperty('--c', wp.color);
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
function setTxt(id, v) { if (lastHud[id] !== v) { lastHud[id] = v; $('#' + id).textContent = v; } }
function updateHud() {
  const [a, b] = G.tanks, me = G.me;
  $('#pc0').classList.toggle('act', G.cur === 0 && G.st !== 'over'); $('#pc1').classList.toggle('act', G.cur === 1 && G.st !== 'over');
  const q = (sel, v) => { const e = $(sel); if (lastHud[sel] !== v) { lastHud[sel] = v; e.textContent = v; } };
  q('#pc0 .ps', Math.round(a.score)); q('#pc1 .ps', Math.round(b.score));
  q('#pc0 .pw', G.practice ? 'Unlimited weapons · ' + a.mdl.name : a.weapons.length + ' shots left · ' + a.mdl.name); q('#pc1 .pw', G.practice ? 'Target dummy' : b.weapons.length + ' shots left · ' + b.mdl.name);
  if (G.practice) setTxt('volley', `PRACTICE · ${G.fired} SHOT${G.fired === 1 ? '' : 'S'}${G.rapid ? ' · RAPID' : ''}`); else setTxt('volley', `VOLLEY ${Math.min(Cfg.vol, Math.floor(G.fired / 2) + (G.st === 'busy' ? 0 : 1) || 1)} / ${Cfg.vol}`);
  const w = World.wind, mx = Math.max(1, World.windMax), f = Math.abs(w) / mx * 50, wf = $('#windfill');
  wf.style.width = f + '%'; wf.style.left = (w >= 0 ? 50 : 50 - f) + '%';
  setTxt('windtxt', World.windMax === 0 ? 'NO WIND' : `WIND ${w < 0 ? '◀' : w > 0 ? '▶' : ''} ${Math.abs(w).toFixed(1)}`);
  const cp = G.pvp ? me : a, ang = Math.round(cp.angle), pw = Math.round(cp.power);     // 2-player: the control panel follows whoever's turn it is
  setTxt('vAng', ang + '°'); setTxt('vPow', String(pw)); setTxt('vMov', Math.round(cp.fuel / Math.max(1, cp.fuelMax) * 100) + '%');
  $('#bottom').classList.toggle('hide', G.st === 'busy' && Cfg.hidePanel); setTxt('zVal', World.mz.toFixed(1) + '×');   // slide the panel away while a shot is in flight
  const sA = $('#sAng'), sP = $('#sPow'), hu = G.human();
  sA.disabled = sP.disabled = !hu;
  if (!sA.dataset.drag) { sA.value = 180 - cp.angle; sA.style.setProperty('--p', ((180 - cp.angle) / 3.6) + '%'); }
  if (!sP.dataset.drag) { sP.value = cp.power; sP.style.setProperty('--p', ((cp.power - 5) / .95) + '%'); }
  if (lastHud.fuelBar !== true) { lastHud.fuelBar = true; $('#pips').innerHTML = '<div class="fuel"><i></i></div>'; }
  $('#pips .fuel i').style.width = (cp.fuel / Math.max(1, cp.fuelMax) * 100) + '%';
  $('#pips .fuel').classList.toggle('low', cp.fuel < cp.fuelMax * .25);
  const cc = G.pvp ? cp.color : ''; if (lastHud.cc !== cc) { lastHud.cc = cc; $('#ctrl').style.borderColor = cc; }
  const human = G.human(); $('#fire').disabled = $('#fireMini').disabled = !human || !me.sel; $('#btnAuto2').disabled = !human;
  $$('#ctrl button').forEach(btn => btn.disabled = !human);
  const tray = $('#tray'); if (tray.classList.contains('dis') === human) tray.classList.toggle('dis', !human);
}
