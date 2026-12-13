/* =====================================================================
   TUNING PANEL  (developer tool, fully detachable)
   Live-edit every number in game-config.js (TUNE) and weapon-config.js
   (WEAPON_GLOBAL / CATEGORY_CFG / WEAPON_CFG) while the game runs.

   OPEN / CLOSE   press the ` key (left of 1).  Change HOTKEY below.
   SAVE           writes your tweaks back into js/game-config.js and
                  js/weapon-config.js (comments and layout stay as they are).
                  Chrome / Edge: pick the game folder once, then Save writes the
                  files directly. Other browsers: Save downloads the patched files.
   REMOVE         delete the line  <script src="js/tuning-panel.js"></script>
                  from index.html (and this file). Nothing else depends on it.
   SAFETY         the panel never starts on a crazygames.* host, so it cannot
                  show up in the published game by accident.
   ===================================================================== */
(function () {
  'use strict';

  const HOTKEY = 'Backquote';
  const HIDE_ON = /(^|\.)crazygames\./i;

  /*#pure-start*/
  /* ---------- reading and patching the config source text (no DOM here) ---------- */
  const fmtNum = v => String(v).replace(/^(-?)0\./, '$1.');                  // the files write .5, not 0.5
  const quoteStr = (s, q) => q + s.replace(/\\/g, '\\\\').split(q).join('\\' + q).replace(/\n/g, '\\n') + q;
  const unquote = s => s.replace(/\\(.)/g, (m, c) => c === 'n' ? '\n' : c === 't' ? '\t' : c);

  /** finds `const NAME = { ... }` in src and returns Map("path/to/leaf" -> {t, start, end, comment, ...}) or null */
  function parseRoot(src, name) {
    const m = new RegExp('\\bconst\\s+' + name + '\\s*=\\s*').exec(src);
    if (!m) return null;
    let i = m.index + m[0].length;
    const n = src.length;
    const fail = msg => { throw new Error(msg + ' @' + i); };
    function ws() {
      for (;;) {
        const c = src[i];
        if (c === ' ' || c === '\t' || c === '\n' || c === '\r') i++;
        else if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; }
        else if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); if (e < 0) fail('open comment'); i = e + 2; }
        else return;
      }
    }
    function str() {
      const q = src[i], s = i; i++;
      while (i < n && src[i] !== q) { if (src[i] === '\\') i++; i++; }
      if (i >= n) fail('open string');
      i++;
      return { t: 'str', start: s, end: i, quote: q };
    }
    function opaque() {                                   // anything that is not a plain literal: skip to the next , ] }
      const s = i; let d = 0;
      while (i < n) {
        const c = src[i];
        if (c === '"' || c === "'" || c === '`') { str(); continue; }
        if (c === '/' && (src[i + 1] === '/' || src[i + 1] === '*')) { ws(); continue; }
        if (c === '(' || c === '[' || c === '{') d++;
        else if (c === ')' || c === ']' || c === '}') { if (d === 0) break; d--; }
        else if (c === ',' && d === 0) break;
        i++;
      }
      return { t: 'opaque', start: s, end: i };
    }
    function closed(nd) {                                 // a literal must be followed by , ] } (otherwise it is part of an expression)
      const save = i; ws();
      const c = src[i];
      if (c === ',' || c === '}' || c === ']' || i >= n) { i = save; return nd; }
      i = nd.start; return opaque();
    }
    function value() {
      ws();
      const c = src[i];
      if (c === '{') return obj();
      if (c === '[') return arr();
      if (c === '"' || c === "'") return closed(str());
      const rest = src.slice(i, i + 48);
      let mm = /^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/.exec(rest), nd = null;
      if (mm) nd = { t: 'num', start: i, end: i + mm[0].length };
      else if ((mm = /^(true|false|null)(?![\w$])/.exec(rest))) nd = { t: mm[1] === 'null' ? 'null' : 'bool', start: i, end: i + mm[0].length };
      if (nd) { i = nd.end; return closed(nd); }
      return opaque();
    }
    function obj() {
      const s = i; i++; const props = [];
      for (;;) {
        ws();
        if (src[i] === '}') { i++; break; }
        if (i >= n) fail('open object');
        let key; const c = src[i];
        if (c === '"' || c === "'") { const k = str(); key = unquote(src.slice(k.start + 1, k.end - 1)); }
        else { const mm = /^[A-Za-z_$][\w$]*|^\d+/.exec(src.slice(i, i + 96)); if (!mm) fail('bad key'); key = mm[0]; i += mm[0].length; }
        ws(); if (src[i] !== ':') fail('expected :'); i++;
        props.push({ key, node: value() });
        ws(); if (src[i] === ',') i++;
      }
      return { t: 'obj', start: s, end: i, props };
    }
    function arr() {
      const s = i; i++; const items = [];
      for (;;) {
        ws();
        if (src[i] === ']') { i++; break; }
        if (i >= n) fail('open array');
        items.push(value());
        ws(); if (src[i] === ',') i++;
      }
      return { t: 'arr', start: s, end: i, items };
    }
    const comment = nd => { const mm = /^[ \t]*,?[ \t]*\/\/[ \t]*([^\n\r]*)/.exec(src.slice(nd.end, nd.end + 400)); return mm ? mm[1].trim() : ''; };
    function collect(nd, path, out) {
      if (nd.t === 'obj') for (const p of nd.props) collect(p.node, path.concat(p.key), out);
      else if (nd.t === 'arr') {
        if (nd.items.length && nd.items.every(x => x.t === 'num')) out.set(path.join('/'), { t: 'numarr', start: nd.start, end: nd.end, items: nd.items, comment: comment(nd) });
        else nd.items.forEach((x, k) => collect(x, path.concat(String(k)), out));
      } else out.set(path.join('/'), Object.assign(nd, { comment: comment(nd) }));
    }
    try {
      const root = value();
      if (root.t !== 'obj') return null;
      const out = new Map(); collect(root, [], out); return out;
    } catch (e) { return null; }
  }

  function fmtValue(v, nd) {
    if (v === null) return 'null';
    if (typeof v === 'number') { if (!isFinite(v)) throw new Error('not a finite number'); return fmtNum(v); }
    if (typeof v === 'boolean') return v ? 'true' : 'false';
    if (typeof v === 'string') return quoteStr(v, nd.quote || "'");
    if (Array.isArray(v)) return '[' + v.map(fmtNum).join(', ') + ']';
    throw new Error('unsupported value');
  }
  function valueOfNode(nd, src) {
    switch (nd.t) {
      case 'num': return Number(src.slice(nd.start, nd.end));
      case 'bool': return src.slice(nd.start, nd.end) === 'true';
      case 'null': return null;
      case 'str': return unquote(src.slice(nd.start + 1, nd.end - 1));
      case 'numarr': return nd.items.map(x => Number(src.slice(x.start, x.end)));
    }
    return undefined;
  }

  /** changes: [{root:'TUNE', path:['physics','gravity'], value}] -> {text, count, skipped} or {error} */
  function patchSource(src, changes) {
    const maps = {}, edits = [], skipped = [];
    for (const c of changes) {
      const m = maps[c.root] || (maps[c.root] = parseRoot(src, c.root));
      if (!m) return { error: 'Could not read ' + c.root + ' (layout not recognised); nothing was written.' };
      const nd = m.get(c.path.join('/'));
      if (!nd || nd.t === 'opaque') { skipped.push(c); continue; }
      edits.push({ start: nd.start, end: nd.end, text: fmtValue(c.value, nd), c });
    }
    edits.sort((a, b) => b.start - a.start);
    let out = src;
    for (const e of edits) {
      let tail = out.slice(e.end);
      const d = (e.end - e.start) - e.text.length, pad = d !== 0 && /^(,?)( +)(?=\/\/)/.exec(tail);
      if (pad) tail = pad[1] + ' '.repeat(Math.max(1, pad[2].length + d)) + tail.slice(pad[0].length);   // keep the // comments in their column
      out = out.slice(0, e.start) + e.text + tail;
    }
    const after = {};                                                   // verify: same structure, new values read back
    for (const e of edits) {
      const m = after[e.c.root] || (after[e.c.root] = parseRoot(out, e.c.root));
      if (!m || m.size !== maps[e.c.root].size) return { error: 'Check failed for ' + e.c.root + ' (structure changed); nothing was written.' };
      const nd = m.get(e.c.path.join('/'));
      if (!nd || JSON.stringify(valueOfNode(nd, out)) !== JSON.stringify(e.c.value)) return { error: 'Check failed for ' + e.c.root + '.' + e.c.path.join('.') + '; nothing was written.' };
    }
    return { text: out, count: edits.length, skipped };
  }
  /*#pure-end*/

  const CSS = `
#ttp{position:fixed;top:12px;right:12px;width:400px;height:min(84vh,700px);min-width:300px;min-height:220px;max-width:98vw;max-height:98vh;display:none;flex-direction:column;resize:both;overflow:hidden;z-index:2147483000;background:rgba(9,11,26,.97);color:#dfe6ff;border:1px solid rgba(255,255,255,.2);border-radius:12px;box-shadow:0 14px 44px rgba(0,0,0,.65);font:12px/1.35 system-ui,"Segoe UI",Roboto,sans-serif;letter-spacing:0;text-transform:none;text-align:left;user-select:text;-webkit-user-select:text}
#ttp.open{display:flex}
#ttp *{box-sizing:border-box}
#ttp [hidden]{display:none!important}
#ttp button{font:600 11px system-ui,sans-serif;letter-spacing:0;text-transform:none;padding:3px 9px;min-width:0;border-radius:6px;background:#232a55;border:1px solid rgba(255,255,255,.22);color:#e8ecff;cursor:pointer;transition:none;box-shadow:none;transform:none}
#ttp button:hover{background:#34408a;border-color:rgba(255,255,255,.4)}
#ttp button:active{transform:none;background:#3d4aa0}
#ttp button:disabled{opacity:.35;cursor:default;background:#232a55}
#ttp button.on{background:#ffb35a;color:#2a1000;border-color:#ffb35a}
#ttp .ttp-save:not(:disabled){background:#ff9a3c;color:#2a1000;border-color:#ff9a3c}
#ttp input[type=text],#ttp input[type=number]{width:100%;font:12px ui-monospace,Consolas,monospace;padding:3px 6px;border-radius:5px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.07);color:#fff;outline:none;margin:0;height:auto}
#ttp input[type=text]:focus,#ttp input[type=number]:focus{border-color:#ffb35a}
#ttp input.bad{border-color:#ff5a5a;background:rgba(255,60,60,.15)}
#ttp .ttp-head{display:flex;align-items:center;gap:6px;padding:8px 10px;cursor:move;border-bottom:1px solid rgba(255,255,255,.12);user-select:none;-webkit-user-select:none;flex:none}
#ttp .ttp-title{font-size:13px;letter-spacing:.04em}
#ttp .ttp-count{color:#9aa6d8;font-size:11px}
#ttp .ttp-sp{flex:1}
#ttp .ttp-x{padding:3px 7px}
#ttp .ttp-bar{display:flex;gap:6px;padding:7px 10px;flex:none}
#ttp .ttp-status{padding:5px 10px;font-size:11px;flex:none;background:rgba(255,255,255,.07);color:#cfd6ff;border-top:1px solid rgba(255,255,255,.08);border-bottom:1px solid rgba(255,255,255,.08)}
#ttp .ttp-status.ok{background:rgba(70,200,120,.16);color:#a8f0c4}
#ttp .ttp-status.warn{background:rgba(255,190,60,.16);color:#ffe0a0}
#ttp .ttp-status.err{background:rgba(255,80,80,.18);color:#ffb4b4}
#ttp .ttp-body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain}
#ttp .ttp-group{position:sticky;top:0;z-index:1;padding:5px 10px;background:#161a3a;color:#ffb35a;font-weight:800;font-size:10.5px;letter-spacing:.09em;text-transform:uppercase}
#ttp details.ttp-sec>summary{display:flex;align-items:baseline;gap:7px;padding:6px 10px;cursor:pointer;list-style:none;border-bottom:1px solid rgba(255,255,255,.07);font-weight:700}
#ttp details.ttp-sec>summary::-webkit-details-marker{display:none}
#ttp details.ttp-sec>summary::before{content:'▸';color:#7f8ac0;width:10px}
#ttp details.ttp-sec[open]>summary::before{content:'▾'}
#ttp details.ttp-sec>summary:hover{background:rgba(255,255,255,.05)}
#ttp .ttp-sid{color:#7f8ac0;font:400 10.5px ui-monospace,Consolas,monospace}
#ttp .ttp-sc{margin-left:auto;color:#ffb35a;font-size:10.5px;font-weight:600}
#ttp details.dirty>summary .ttp-st{color:#ffd29a}
#ttp .ttp-row{padding:5px 10px 7px 9px;border-left:3px solid transparent;border-bottom:1px solid rgba(255,255,255,.05)}
#ttp .ttp-row.dirty{border-left-color:#ffb35a;background:rgba(255,179,90,.08)}
#ttp .ttp-top{display:flex;align-items:center;gap:6px}
#ttp .ttp-name{flex:1;min-width:0;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#ttp .ttp-reload{color:#7ad8ff;font-weight:800;cursor:help}
#ttp .ttp-rst{padding:0 6px;font-size:12px;visibility:hidden}
#ttp .ttp-hint{color:#8d97c4;font-size:10.5px;margin:1px 0 3px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#ttp .ttp-hint:empty{display:none}
#ttp .ttp-ctl{display:flex;align-items:center;gap:8px;margin-top:2px}
#ttp .ttp-ctl input[type=range]{flex:1;min-width:0;margin:0;height:18px;accent-color:#ffb35a;cursor:pointer}
#ttp .ttp-ctl input[type=number]{width:88px;flex:none}
#ttp .ttp-ctl input[type=checkbox]{width:16px;height:16px;margin:0;accent-color:#ffb35a}
#ttp .ttp-empty{padding:14px 10px;color:#8d97c4}
#ttp .ttp-footwrap{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;border-top:1px solid rgba(255,255,255,.12);color:#7f8ac0;font-size:10.5px;flex:none}
`;

  try {
    if (HIDE_ON.test(location.hostname)) return;
    start();
  } catch (e) { console.warn('[tuning-panel] not started:', e); }

  function start() {
    const roots = [
      { name: 'TUNE', file: 'game-config.js', obj: typeof TUNE !== 'undefined' ? TUNE : null },
      { name: 'WEAPON_GLOBAL', file: 'weapon-config.js', obj: typeof WEAPON_GLOBAL !== 'undefined' ? WEAPON_GLOBAL : null },
      { name: 'CATEGORY_CFG', file: 'weapon-config.js', obj: typeof CATEGORY_CFG !== 'undefined' ? CATEGORY_CFG : null },
      { name: 'WEAPON_CFG', file: 'weapon-config.js', obj: typeof WEAPON_CFG !== 'undefined' ? WEAPON_CFG : null }
    ].filter(r => r.obj);
    if (!roots.length) return;

    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
    const cur = L => L.parent[L.key];
    const same = (a, b) => Array.isArray(a) ? Array.isArray(b) && a.length === b.length && a.every((x, i) => x === b[i]) : a === b;
    const isDirty = L => !same(cur(L), L.orig);
    const show = v => Array.isArray(v) ? '[' + v.join(', ') + ']' : v === null ? 'null' : typeof v === 'string' ? "'" + v + "'" : String(v);
    const store = { get() { try { return JSON.parse(sessionStorage.getItem('ttp.ui') || '{}'); } catch (e) { return {}; } }, set(o) { try { sessionStorage.setItem('ttp.ui', JSON.stringify(o)); } catch (e) { } } };

    /* ---- short hints for numbers that the config files only explain in their header comments ---- */
    const H_WEAPON = { enabled: 'false removes the weapon from the whole game (needs Save + reload)', starter: 'true = owned from the first launch (needs a fresh save + reload)', price: 'shop coins. empty = automatic price', damage: 'multiplier on every point the weapon scores', radius: 'multiplier on explosion / crater size', kick: 'multiplier on the knockback it gives', ratingPower: 'POWER bar, and the lock-on test (20 or more)', ratingBlast: 'BLAST bar and the automatic price', aiValue: 'how much the bot likes the weapon (also feeds the price)', aiReach: 'how big a miss the bot tolerates with it', speed: 'multiplier on muzzle speed', gravity: 'how hard it falls (0 = flies straight)', wind: 'how much wind pushes it (0 = none)', hitRadius: 'how close it must pass a tank or the ground to hit' };
    const H_AI = { sdA: 'random aim error in angle (lower = more accurate)', sdP: 'random aim error in power', windErr: 'how badly it misreads wind (0 = perfect)', moveP: 'chance it repositions before shooting (0-1)', top: 'picks randomly among its best N shots (1 = always the best)', minHits: 'solid hits it is guaranteed to land per match' };

    /* ---- collect every editable value ---- */
    const leaves = [], sections = [], secMap = new Map();
    const secGet = (group, title, id) => { const k = group + '|' + title; let s = secMap.get(k); if (!s) { s = { group, title, id: id || '', leaves: [] }; secMap.set(k, s); sections.push(s); } return s; };
    function secOf(R, p) {
      if (R.name === 'TUNE') return secGet('Game  (game-config.js)', p[0]);
      if (R.name === 'WEAPON_GLOBAL') return secGet('Weapons  (weapon-config.js)', 'All weapons: global multipliers');
      if (R.name === 'CATEGORY_CFG') return secGet('Weapons  (weapon-config.js)', 'Category multipliers');
      const w = typeof WMAP !== 'undefined' ? WMAP[p[0]] : null;
      return secGet(w ? w.cat : 'Other / switched off', w ? w.name : p[0], p[0]);
    }
    function walk(R, obj, path) {
      for (const key of Object.keys(obj)) {
        const v = obj[key], p = path.concat(key);
        let kind = null;
        if (v === null) kind = 'null';
        else if (typeof v === 'number') kind = isFinite(v) ? 'num' : null;
        else if (typeof v === 'boolean') kind = 'bool';
        else if (typeof v === 'string') kind = 'str';
        else if (Array.isArray(v) && v.length && v.every(x => typeof x === 'number' && isFinite(x))) kind = 'numarr';
        if (kind) {
          const sec = secOf(R, p), skip = R.name === 'WEAPON_CFG' ? 1 : R.name === 'TUNE' ? 1 : 0;
          const L = { R, path: p, key, parent: obj, kind, orig: kind === 'numarr' ? v.slice() : v, sec, label: p.slice(skip).join(' › ') || key, hint: '' };
          if (R.name === 'TUNE' && p[0] === 'aiLevels' && p.length === 3 && R.obj.aiLevels[p[1]] && R.obj.aiLevels[p[1]].name) L.label = R.obj.aiLevels[p[1]].name + ' › ' + key;
          if (R.name === 'WEAPON_CFG' && p.length === 2 && H_WEAPON[key]) L.hint = H_WEAPON[key];
          if (R.name === 'TUNE' && p[0] === 'aiLevels' && H_AI[key]) L.hint = H_AI[key];
          leaves.push(L); sec.leaves.push(L);
        } else if (v && typeof v === 'object') walk(R, v, p);
      }
    }
    for (const R of roots) walk(R, R.obj, []);
    if (!leaves.length) return;

    /* ---- applying a change to the running game ---- */
    let weaponTimer = 0;
    function physics() {
      const P = TUNE.physics;
      try { GRAV = P.gravity; SPEED = P.powerSpeed; WINDK = P.windForce; }
      catch (e) { say('Gravity / power speed / wind force are const in utils.js here: Save, then reload to see them.', 'warn'); }
    }
    function live(L) {
      if (L.R.name === 'TUNE') { if (L.path[0] === 'physics') physics(); return; }
      if (weaponTimer) return;
      weaponTimer = requestAnimationFrame(() => {                      // re-derive damage / radius / kick / ratings / price from the new numbers
        weaponTimer = 0;
        try { for (const o of WEAPONS) applyWeaponCfg(o); } catch (e) { console.warn('[tuning-panel]', e); }
      });
    }
    const reloadNeeded = L => { const p = L.path.join('/'); return L.R.name === 'TUNE' ? /^(match|models)\/|^economy\/(unlockAll|startCoins|restockCost|stockSize)$/.test(p) : (L.key === 'enabled' || L.key === 'starter') && L.path.length === 2; };
    function setVal(L, v, from) {
      if (typeof v === 'number') v = +v.toPrecision(12);
      if (L.kind === 'numarr') { const a = cur(L); a.length = 0; a.push(...v); } else L.parent[L.key] = v;
      if (L.refTree) L.refTree(from);
      if (L.refRes) L.refRes(from);
      live(L); sync();
    }

    /* ---- Save: patch the real files ---- */
    const SRC = {};
    let dirHandle = null;
    const idb = {
      open: () => new Promise((res, rej) => { const q = indexedDB.open('ttp-handles', 1); q.onupgradeneeded = () => q.result.createObjectStore('h'); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }),
      async get(k) { try { const db = await this.open(); return await new Promise(res => { const r = db.transaction('h').objectStore('h').get(k); r.onsuccess = () => res(r.result || null); r.onerror = () => res(null); }); } catch (e) { return null; } },
      async set(k, v) { try { const db = await this.open(); await new Promise(res => { const t = db.transaction('h', 'readwrite'); t.objectStore('h').put(v, k); t.oncomplete = t.onerror = t.onabort = () => res(); }); } catch (e) { } }
    };
    async function fetchSource(file) {
      const s = document.querySelector('script[src$="' + file + '"]');
      if (!s) return null;
      try { const r = await fetch(s.src, { cache: 'no-store' }); return r.ok ? await r.text() : null; } catch (e) { return null; }
    }
    async function fileIn(dir, name) { try { return await (await dir.getDirectoryHandle('js')).getFileHandle(name); } catch (e) { } return dir.getFileHandle(name); }
    function changesFor(file) { return leaves.filter(L => L.R.file === file && isDirty(L)).map(L => ({ root: L.R.name, path: L.path, value: Array.isArray(cur(L)) ? cur(L).slice() : cur(L), L })); }
    function diffText() {
      const by = {};
      for (const L of leaves) if (isDirty(L)) (by[L.R.file] = by[L.R.file] || []).push(L.R.name + '.' + L.path.join('.') + ':  ' + show(L.orig) + '  ->  ' + show(cur(L)));
      return Object.keys(by).map(f => '// ' + f + '\n' + by[f].join('\n')).join('\n\n');
    }
    function copyText(t) {
      if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t).catch(() => legacyCopy(t));
      return Promise.resolve(legacyCopy(t));
    }
    function legacyCopy(t) { const a = el('textarea'); a.value = t; a.style.cssText = 'position:fixed;left:-999px'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) { } a.remove(); }
    function download(name, text) { const a = el('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/javascript' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
    async function ensurePerm(h) { const o = { mode: 'readwrite' }; if ((await h.queryPermission(o)) === 'granted') return true; return (await h.requestPermission(o)) === 'granted'; }
    async function pickFolder() {
      dirHandle = await window.showDirectoryPicker({ id: 'ttp-game', mode: 'readwrite' });
      idb.set('dir', dirHandle); folderLabel();
    }

    let saving = false;
    async function save() {
      if (saving) return;
      const files = [...new Set(leaves.filter(isDirty).map(L => L.R.file))];
      if (!files.length) return say('Nothing to save.');
      saving = true;
      try {
        let useDir = false;
        if (window.showDirectoryPicker) {                              // must stay the first await: it needs the click
          if (!dirHandle) { try { await pickFolder(); } catch (e) { return say('No folder chosen: nothing saved.', 'warn'); } }
          else if (!(await ensurePerm(dirHandle))) return say('Folder permission was refused: nothing saved.', 'warn');
          useDir = true;
        }
        const out = [];
        for (const file of files) {
          let text = null, fh = null;
          if (useDir) {
            try { fh = await fileIn(dirHandle, file); text = await (await fh.getFile()).text(); }
            catch (e) { dirHandle = null; idb.set('dir', null); folderLabel(); return say('Could not find ' + file + ' in that folder. Press Save again and pick the game folder (the one with index.html).', 'err'); }
          } else text = await fetchSource(file);
          if (text == null) { await copyText(diffText()); return say('This page cannot read ' + file + ' (open it from a local server, or use Chrome / Edge). The list of changes is on your clipboard.', 'warn'); }
          const ch = changesFor(file), res = patchSource(text, ch);
          if (res.error) return say(res.error, 'err');
          out.push({ file, fh, res, ch });
        }
        let n = 0, skipped = [];
        if (useDir) {
          for (const o of out) { const w = await o.fh.createWritable(); await w.write(o.res.text); await w.close(); SRC[o.file] = o.res.text; }
          for (const o of out) {
            const skip = new Set(o.res.skipped.map(c => c.L));
            for (const c of o.ch) if (!skip.has(c.L)) { c.L.orig = Array.isArray(c.value) ? c.value.slice() : c.value; n++; if (c.L.refTree) c.L.refTree(); if (c.L.refRes) c.L.refRes(); }
            skipped = skipped.concat(o.res.skipped.map(c => c.root + '.' + c.path.join('.')));
          }
          sync();
          say('Saved ' + n + ' value' + (n === 1 ? '' : 's') + ' to ' + out.map(o => o.file).join(' + ') + '.' + (skipped.length ? ' Not a plain number in the file, skipped: ' + skipped.join(', ') : ''), skipped.length ? 'warn' : 'ok');
        } else {
          for (const o of out) { download(o.file, o.res.text); n += o.res.count; }
          say('Downloaded ' + out.map(o => o.file).join(' + ') + ' (' + n + ' changes). Replace the files in js/ with them.', 'ok');
        }
      } catch (e) {
        say('Save failed: ' + (e && e.message || e), 'err');
      } finally { saving = false; }
    }

    /* ---- the panel ---- */
    let root, body, tree, results, status, search, count, btnSave, btnCopy, btnReset, btnChanged, foot, changedOnly = false, shown = [], built = false;
    const ui = store.get();
    function say(msg, kind) { if (!status) return; status.textContent = msg; status.className = 'ttp-status' + (kind ? ' ' + kind : ''); status.hidden = !msg; }
    function folderLabel() { if (foot) foot.textContent = dirHandle ? 'Save writes into: ' + dirHandle.name + '/' : window.showDirectoryPicker ? 'First Save asks for the game folder' : 'Save downloads the patched files'; }

    function rangeOf(L) {
      const v = L.orig, a = Math.abs(v), max = a === 0 ? 1 : a * 3, min = v < 0 ? -max : 0;
      const step = Number.isInteger(v) ? (a <= 1 ? .01 : 1) : (a < 10 ? .01 : .1);
      return [min, max, step];
    }
    function makeRow(L, mode) {
      const r = el('div', 'ttp-row'), top = el('div', 'ttp-top');
      const name = el('span', 'ttp-name', mode === 'res' ? L.sec.title + ' › ' + L.label : L.label);
      top.appendChild(name);
      if (reloadNeeded(L)) { const b = el('span', 'ttp-reload', '↻'); b.title = 'Takes effect after Save + page reload'; top.appendChild(b); }
      const rst = el('button', 'ttp-rst', '↺'); rst.title = 'Back to the value at page load / last save';
      rst.onclick = () => setVal(L, L.kind === 'numarr' ? L.orig.slice() : L.orig);
      top.appendChild(rst);
      const hint = el('div', 'ttp-hint', L.hint);
      L.hintEls = L.hintEls || []; L.hintEls.push(hint); hint.title = L.hint;
      const ctl = el('div', 'ttp-ctl');
      let refresh;
      if (L.kind === 'num') {
        const [mn, mx, st] = rangeOf(L);
        const rng = el('input'); rng.type = 'range'; rng.min = mn; rng.max = mx; rng.step = st;
        const num = el('input'); num.type = 'number'; num.step = 'any';
        rng.oninput = () => setVal(L, parseFloat(rng.value), rng);
        rng.onchange = () => rng.blur();
        num.oninput = () => { const v = parseFloat(num.value); if (isFinite(v)) setVal(L, v, num); };
        ctl.append(rng, num);
        refresh = from => { const v = cur(L); if (from !== num) num.value = v; if (from !== rng) { if (v > +rng.max) rng.max = v * 1.5; rng.value = v; } };
      } else if (L.kind === 'bool') {
        const cb = el('input'); cb.type = 'checkbox';
        cb.onchange = () => { setVal(L, cb.checked, cb); cb.blur(); };
        ctl.appendChild(cb);
        refresh = from => { cb.checked = !!cur(L); };
      } else if (L.kind === 'null') {                                // null = automatic; type a number to override
        const num = el('input'); num.type = 'number'; num.step = 'any'; num.placeholder = 'auto';
        num.oninput = () => { const v = parseFloat(num.value); setVal(L, isFinite(v) ? v : null, num); };
        ctl.appendChild(num);
        refresh = from => { if (from !== num) num.value = cur(L) === null ? '' : cur(L); };
      } else if (L.kind === 'str') {
        const t = el('input'); t.type = 'text';
        t.oninput = () => setVal(L, t.value, t);
        ctl.appendChild(t);
        refresh = from => { if (from !== t) t.value = cur(L); };
      } else {                                                       // numarr: comma separated numbers
        const t = el('input'); t.type = 'text';
        t.oninput = () => { const parts = t.value.split(',').map(s => s.trim()); const arr = parts.map(Number); const ok = parts.length && parts.every((s, i) => s !== '' && isFinite(arr[i])); t.classList.toggle('bad', !ok); if (ok) setVal(L, arr, t); };
        ctl.appendChild(t);
        refresh = from => { if (from !== t) t.value = cur(L).join(', '); t.classList.remove('bad'); };
      }
      const full = from => { refresh(from); const d = isDirty(L); r.classList.toggle('dirty', d); rst.style.visibility = d ? 'visible' : 'hidden'; };
      if (mode === 'res') L.refRes = full; else L.refTree = full;
      full();
      r.append(top, hint, ctl);
      return r;
    }

    function buildTree() {
      let lastGroup = null;
      for (const s of sections) {
        if (s.group !== lastGroup) { tree.appendChild(el('div', 'ttp-group', s.group)); lastGroup = s.group; }
        const d = el('details', 'ttp-sec'), sm = el('summary');
        sm.append(el('span', 'ttp-st', s.title));
        if (s.id) sm.append(el('span', 'ttp-sid', s.id));
        s.cnt = el('span', 'ttp-sc'); sm.append(s.cnt);
        d.appendChild(sm);
        d.addEventListener('toggle', () => { if (d.open && !s.built) { s.built = true; const f = document.createDocumentFragment(); for (const L of s.leaves) f.appendChild(makeRow(L, 'tree')); d.appendChild(f); } });
        s.el = d; tree.appendChild(d);
      }
    }
    function clearResults() { for (const L of shown) L.refRes = null; shown = []; results.textContent = ''; }
    const hayOf = L => L._h || (L._h = (L.sec.group + ' ' + L.sec.title + ' ' + L.sec.id + ' ' + L.path.join(' ') + ' ' + L.hint).toLowerCase());
    function render() {
      const terms = search.value.toLowerCase().split(/\s+/).filter(Boolean);
      clearResults();
      if (!terms.length && !changedOnly) { tree.hidden = false; results.hidden = true; return; }
      tree.hidden = true; results.hidden = false;
      let n = 0, total = 0, last = null;
      for (const L of leaves) {
        if (changedOnly && !isDirty(L)) continue;
        if (terms.length) { const h = hayOf(L); if (!terms.every(t => h.includes(t))) continue; }
        total++;
        if (n >= 200) continue;
        if (L.sec !== last) { last = L.sec; results.appendChild(el('div', 'ttp-group', L.sec.title + (L.sec.id ? '  ·  ' + L.sec.id : ''))); }
        results.appendChild(makeRow(L, 'res')); shown.push(L); n++;
      }
      if (!total) results.appendChild(el('div', 'ttp-empty', changedOnly && !terms.length ? 'No changes yet.' : 'Nothing matches.'));
      else if (total > n) results.appendChild(el('div', 'ttp-empty', 'Showing the first ' + n + ' of ' + total + ' matches: type more to narrow it down.'));
    }
    function sync() {                                                // header counter, section marks, button states
      let n = 0;
      for (const s of sections) { let k = 0; for (const L of s.leaves) if (isDirty(L)) k++; n += k; if (s.cnt) { s.cnt.textContent = k ? k + ' changed' : ''; s.el.classList.toggle('dirty', !!k); } }
      count.textContent = n ? n + ' changed' : 'no changes';
      btnSave.disabled = btnCopy.disabled = btnReset.disabled = !n;
    }
    function armed(btn, label, fn) {
      let t = 0;
      btn.onclick = () => { if (btn.dataset.arm) { clearTimeout(t); delete btn.dataset.arm; btn.textContent = label; fn(); } else { btn.dataset.arm = 1; btn.textContent = 'Sure?'; t = setTimeout(() => { delete btn.dataset.arm; btn.textContent = label; }, 2500); } };
    }
    function applyHints(file, text) {
      for (const R of roots) {
        if (R.file !== file) continue;
        const m = parseRoot(text, R.name); if (!m) continue;
        for (const L of leaves) {
          if (L.R !== R) continue;
          const nd = m.get(L.path.join('/'));
          if (nd && nd.comment) { L.hint = nd.comment; L._h = null; for (const h of L.hintEls || []) { h.textContent = L.hint; h.title = L.hint; } }
        }
      }
    }

    function build() {
      built = true;
      const css = el('style'); css.textContent = CSS; document.head.appendChild(css);
      root = el('div'); root.id = 'ttp';
      const head = el('div', 'ttp-head');
      head.append(el('b', 'ttp-title', 'Tuning'));
      count = el('span', 'ttp-count'); head.appendChild(count);
      const sp = el('span', 'ttp-sp'); head.appendChild(sp);
      btnSave = el('button', 'ttp-save', 'Save'); btnSave.title = 'Write the changed numbers into the real config files'; btnSave.onclick = save;
      btnCopy = el('button', null, 'Copy'); btnCopy.title = 'Copy a list of the changes'; btnCopy.onclick = () => copyText(diffText()).then(() => say('Changes copied to the clipboard.', 'ok'));
      btnReset = el('button', null, 'Reset'); btnReset.title = 'Undo every change since the page loaded / last save';
      armed(btnReset, 'Reset', () => { for (const L of leaves) if (isDirty(L)) setVal(L, L.kind === 'numarr' ? L.orig.slice() : L.orig); say('All changes reverted.'); });
      const close = el('button', 'ttp-x', '✕'); close.title = 'Hide (press ` to bring it back)'; close.onclick = () => toggle(false);
      head.append(btnSave, btnCopy, btnReset, close);

      const bar = el('div', 'ttp-bar');
      search = el('input'); search.type = 'text'; search.placeholder = 'Search: gravity, nuke blastPts, wind, ai…'; search.spellcheck = false;
      let to = 0; search.oninput = () => { clearTimeout(to); to = setTimeout(render, 120); };
      btnChanged = el('button', null, 'Changed'); btnChanged.title = 'Show only what you have changed';
      btnChanged.onclick = () => { changedOnly = !changedOnly; btnChanged.classList.toggle('on', changedOnly); render(); };
      bar.append(search, btnChanged);

      status = el('div', 'ttp-status'); status.hidden = true;
      body = el('div', 'ttp-body'); tree = el('div'); results = el('div'); results.hidden = true; body.append(tree, results);
      foot = el('div', 'ttp-foot');
      const fb = el('button', null, 'Folder…'); fb.title = 'Choose the game folder that Save writes into'; fb.onclick = () => pickFolder().then(() => say('Folder set.', 'ok')).catch(() => { });
      const hk = el('span', null, '` hides · '); const fl = el('span'); foot.append(hk, fl);
      const footWrap = el('div', 'ttp-footwrap'); footWrap.append(foot, fb); if (!window.showDirectoryPicker) fb.hidden = true;
      root.append(head, bar, status, body, footWrap);
      document.body.appendChild(root);
      foot = fl; folderLabel();

      // keep the panel's keys / wheel / clicks away from the game (A / D drive the tank, the wheel zooms, ...)
      for (const ev of ['keydown', 'keyup', 'keypress']) root.addEventListener(ev, e => { const t = e.target; if (t && t.tagName === 'INPUT' && /^(text|number|search)$/.test(t.type)) { e.stopPropagation(); if (ev === 'keydown' && (e.key === 'Enter' || e.key === 'Escape')) t.blur(); } });
      for (const ev of ['wheel', 'pointerdown', 'pointerup', 'pointermove', 'mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu', 'touchstart', 'touchmove', 'touchend']) root.addEventListener(ev, e => e.stopPropagation(), { passive: true });
      root.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b) b.blur(); });
      // drag by the title bar
      head.addEventListener('pointerdown', e => {
        if (e.target.closest('button')) return;
        const r = root.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
        head.setPointerCapture(e.pointerId);
        const mv = ev => { root.style.right = 'auto'; root.style.left = clamp(ev.clientX - dx, 0, innerWidth - 80) + 'px'; root.style.top = clamp(ev.clientY - dy, 0, innerHeight - 30) + 'px'; };
        const up = () => { head.removeEventListener('pointermove', mv); head.removeEventListener('pointerup', up); remember(); };
        head.addEventListener('pointermove', mv); head.addEventListener('pointerup', up);
      });
      root.addEventListener('pointerup', remember);
      if (ui.left != null) { root.style.right = 'auto'; root.style.left = clamp(ui.left, 0, innerWidth - 80) + 'px'; root.style.top = clamp(ui.top || 12, 0, innerHeight - 30) + 'px'; }
      if (ui.w) root.style.width = clamp(ui.w, 300, innerWidth) + 'px';
      if (ui.h) root.style.height = clamp(ui.h, 200, innerHeight) + 'px';

      buildTree(); sync();
      if (window.showDirectoryPicker) idb.get('dir').then(h => { if (h) { dirHandle = h; folderLabel(); } });
      for (const file of ['game-config.js', 'weapon-config.js']) fetchSource(file).then(t => { if (t) { SRC[file] = t; applyHints(file, t); } });   // comments from the files become the hints
    }
    function remember() {
      if (!root) return;
      const r = root.getBoundingClientRect();
      store.set({ open: root.classList.contains('open'), left: r.left, top: r.top, w: r.width, h: r.height });
    }
    function toggle(force) {
      if (!built) build();
      const open = force != null ? force : !root.classList.contains('open');
      root.classList.toggle('open', open);
      if (!open && document.activeElement && root.contains(document.activeElement)) document.activeElement.blur();
      remember();
    }
    addEventListener('keydown', e => {
      if (e.code === HOTKEY && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) toggle(); }
    }, true);
    if (ui.open) toggle(true);
    console.info('[tuning-panel] press the ` key to open the tuning panel. Remove js/tuning-panel.js (and its <script> line) to detach it.');
  }
})();
