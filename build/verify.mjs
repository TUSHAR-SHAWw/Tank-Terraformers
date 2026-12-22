// Safety checks. Run after `node build/build.mjs --target all`.
//   node build/verify.mjs [--against v11.4]
// 1. The source index.html's loader count matches its scripts (a warning only: the builds compute it).
// 2. Every JS file in both builds parses.
// 3. (--against <git tag>) The CrazyGames build is PROVEN equivalent to that release: put the moved code back where it came from and the game's
//    index.html and js/boot.js must equal the release's byte for byte, and every other game file must be identical.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { execFileSync } from 'node:child_process';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2);
const against = args.includes('--against') ? args[args.indexOf('--against') + 1] : null;
let bad = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
const rd = p => fs.readFileSync(path.join(root, p), 'utf8');
const git = (...a) => execFileSync('git', a, { cwd: root, maxBuffer: 1 << 28 }).toString('utf8');
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);

// 1. source loader count
const src = rd('index.html'), srcCount = (src.match(/onload="Loading\.s\(\)"/g) || []).length, srcN = +/var L = \{ on: true, n: (\d+),/.exec(src)[1];
console.log(srcCount === srcN ? `PASS source index.html: loader count n=${srcN} matches ${srcCount} counted scripts` : `WARN source index.html says n=${srcN} but has ${srcCount} counted scripts: the builds compute the right number themselves, but the loading bar will be off when you open the source index.html directly. Set n: ${srcCount}.`);
// 2. syntax
for (const t of ['dist/crazygames', 'dist/android/www']) {
  let n = 0, errs = [];
  for (const f of walk(path.join(root, t)).filter(f => f.endsWith('.js'))) { n++; try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); } catch (e) { errs.push(path.relative(root, f)); } }
  ok(!errs.length, `${t}: ${n} JS files parse` + (errs.length ? ' (errors: ' + errs.join(', ') + ')' : ''));
}
// 3. equivalence with a release
if (against) {
  const rel = f => git('show', `${against}:${f}`), cg = 'dist/crazygames/';
  // index.html: put the sitelock back inline, drop the platform script, restore the loader count
  let h = rd(cg + 'index.html');
  h = h.replace('<script src="platform/crazygames/sitelock.js"></script>\n', '<script>\n' + rd('platform/crazygames/sitelock.js') + '</script>\n');
  h = h.replace('<script src="platform/crazygames/cg.js" onload="Loading.s()"></script>\n', '');
  h = h.replace(/(var L = \{ on: true, n: )\d+(,)/, `$1${(rel('index.html').match(/var L = \{ on: true, n: (\d+),/) || [])[1]}$2`);
  ok(h === rel('index.html'), `CrazyGames index.html == ${against} index.html (after putting the sitelock back inline)`);
  // js/boot.js: put the CG object back, undo the three comment edits
  let b = rd(cg + 'js/boot.js'); const cgSrc = rd('platform/crazygames/cg.js').replace(/^'use strict';\n(\/\/[^\n]*\n){2}/, '');
  b = b.replace('/* CG (the platform layer: ads, cloud save, loading and gameplay events) comes from platform/<target>/cg.js, chosen by the build (see build/targets.json). */\n', cgSrc);
  b = b.replace('// start-up (load last). The platform layer (CG) is loaded before this file, from platform/<target>/', '// start-up and CrazyGames SDK (load last)');
  b = b.replace('platform SDK + save: the bar creeps while it waits', 'CrazyGames SDK + save: the bar creeps while it waits');
  b = b.replace('// sitelock (platform/crazygames/sitelock.js; the Android build defines Sitelock = { ok: true }): not on an allowed site, do not start', '// sitelock (see index.html): not on an allowed site, do not start');
  ok(b === rel('js/boot.js'), `CrazyGames js/boot.js == ${against} js/boot.js (after putting the CG object back)`);
  // everything else under css/ fonts/ js/ identical to the release (binary-safe by hash)
  const files = git('ls-tree', '-r', '--name-only', against).split('\n').filter(f => /^(css|fonts|js)\//.test(f) && f !== 'js/boot.js' && f !== 'js/tuning-panel.js');
  let diff = [];
  for (const f of files) { const a = execFileSync('git', ['show', `${against}:${f}`], { cwd: root, maxBuffer: 1 << 28 }), p = path.join(root, cg, f); if (!fs.existsSync(p) || !a.equals(fs.readFileSync(p))) diff.push(f); }
  ok(!diff.length, `CrazyGames build: all ${files.length} other game files identical to ${against}` + (diff.length ? ' (differ: ' + diff.join(', ') + ')' : ''));
}
console.log(bad ? `\n${bad} CHECK(S) FAILED` : '\nALL CHECKS PASSED'); process.exit(bad ? 1 : 0);
