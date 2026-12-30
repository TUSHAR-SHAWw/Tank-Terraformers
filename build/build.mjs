// Builds the game for one platform from the SAME source files. Never writes inside the source tree (only dist/).
//   node build/build.mjs --target crazygames|android|all [--release]
// Android --release needs real values in the environment: ADMOB_APP_ID, ADMOB_REWARDED_ID, PRIVACY_URL (and optionally SUPPORT_EMAIL).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { execFileSync } from 'node:child_process';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const T = JSON.parse(fs.readFileSync(path.join(root, 'build/targets.json'), 'utf8'));
const want = opt('target', 'all'), release = !!opt('release', false);
const fail = m => { console.error('BUILD FAILED: ' + m); process.exit(1); };

function fillBlock(html, name, inner) {
  const b = `<!-- platform:${name}:begin -->`, e = `<!-- platform:${name}:end -->`;
  const i = html.indexOf(b), j = html.indexOf(e);
  if (i < 0 || j < 0 || html.indexOf(b, i + 1) >= 0) fail(`index.html needs exactly one pair of markers ${b} ... ${e}`);
  return html.slice(0, i) + inner + html.slice(j + e.length + 1);   // +1 swallows the newline after the end marker
}
const tag = (src, counted) => `<script src="${src}"${counted ? ' onload="Loading.s()"' : ''}></script>\n`;
function copyDir(from, to, skip) {
  for (const ent of fs.readdirSync(from, { withFileTypes: true })) {
    const f = path.join(from, ent.name), t = path.join(to, ent.name), rel = path.relative(root, f).split(path.sep).join('/');
    if (skip.includes(rel) || ent.name === '.DS_Store') continue;
    if (ent.isDirectory()) { fs.mkdirSync(t, { recursive: true }); copyDir(f, t, skip); } else fs.copyFileSync(f, t);
  }
}
function androidConfig() {
  const e = process.env, test = a => !a || /3940256099942544/.test(a);
  const cfg = { testAds: !release, admob: {} };
  const units = { double: 'DOUBLE', coins: 'COINS', restock: 'STOCK', randomWeapon: 'WEAPON', fuel: 'FUEL' };
  cfg.admob.rewardedUnits = {};
  for (const [key, n] of Object.entries(units)) if (e['ADMOB_REWARDED_' + n]) cfg.admob.rewardedUnits[key] = e['ADMOB_REWARDED_' + n];
  if (e.ADMOB_INTERSTITIAL_ID) cfg.admob.interstitialUnitId = e.ADMOB_INTERSTITIAL_ID;
  if (e.PRIVACY_URL) cfg.privacyUrl = e.PRIVACY_URL;
  if (e.SUPPORT_EMAIL) cfg.supportEmail = e.SUPPORT_EMAIL;
  if (release) {
    const problems = [];
    if (test(e.ADMOB_APP_ID)) problems.push('ADMOB_APP_ID is missing or Google\'s test id');
    for (const n of Object.values(units)) if (test(e['ADMOB_REWARDED_' + n])) problems.push(`ADMOB_REWARDED_${n} is missing or Google's test id`);
    if (test(e.ADMOB_INTERSTITIAL_ID)) problems.push('ADMOB_INTERSTITIAL_ID is missing or Google\'s test id');
    if (!e.PRIVACY_URL || /example\.com/.test(e.PRIVACY_URL) || !/^https:\/\//.test(e.PRIVACY_URL)) problems.push('PRIVACY_URL is missing, not https, or still the placeholder');
    if (problems.length) fail('release build refused:\n  - ' + problems.join('\n  - '));
  }
  return cfg;
}
function build(name) {
  const t = T[name]; if (!t) fail('unknown target ' + name);
  const out = path.join(root, t.out); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
  // 1. game files (copied, never edited)
  for (const d of T.common.copy) { fs.mkdirSync(path.join(out, d), { recursive: true }); copyDir(path.join(root, d), path.join(out, d), T.common.exclude); }
  fs.mkdirSync(path.join(out, t.folder), { recursive: true }); copyDir(path.join(root, t.folder), path.join(out, t.folder), []);
  // 2. index.html: fill the platform blocks, then set the loader's script count
  let h = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  h = fillBlock(h, 'early', t.blocks.early.map(s => tag(s, false)).join(''));
  h = fillBlock(h, 'sdk', t.blocks.sdk.map(s => tag(s, false)).join(''));
  const inline = t.inlineConfig ? `<script>window.BUILD_CONFIG=${JSON.stringify(androidConfig())};</script>\n` : '';
  h = fillBlock(h, 'scripts', inline + t.blocks.scripts.map(s => tag(s, true)).join(''));
  const n = (h.match(/onload="Loading\.s\(\)"/g) || []).length;
  if (!/var L = \{ on: true, n: \d+,/.test(h)) fail('loader script count (var L = { on: true, n: ... }) not found in index.html');
  h = h.replace(/(var L = \{ on: true, n: )\d+(,)/, `$1${n}$2`);
  fs.writeFileSync(path.join(out, 'index.html'), h);
  // 3. every local script/stylesheet the page names must exist in the output
  for (const m of h.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(?:script|link)\b[^>]*?(?:src|href)="([^":]+)"/g)) if (!fs.existsSync(path.join(out, m[1]))) fail(`${name}: index.html references ${m[1]} but it is not in the build`);
  // 4. platform separation: neither build may contain the other platform's code
  const other = name === 'android' ? 'crazygames' : 'android';
  if (fs.existsSync(path.join(out, T[other].folder))) fail(`${name}: contains ${T[other].folder}`);
  if (name === 'android' && /crazygames-sdk|sitelock\.js/i.test(h)) fail('android build still references the CrazyGames SDK or sitelock');
  if (name === 'crazygames' && /Capacitor|AdMob/.test(h)) fail('crazygames build references Capacitor or AdMob');
  let files = 0; (function c(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) e.isDirectory() ? c(path.join(d, e.name)) : files++; })(out);
  console.log(`${name}: ${files} files, ${n} counted scripts -> ${t.out}`);
  if (t.zip) { const z = path.join(root, t.zip); fs.rmSync(z, { force: true }); execFileSync('zip', ['-qr', '-X', z, '.'], { cwd: out }); console.log(`${name}: zip ${(fs.statSync(z).size / 1024).toFixed(0)} KB -> ${t.zip}`); }
}
for (const name of (want === 'all' ? ['crazygames', 'android'] : [want])) build(name);
