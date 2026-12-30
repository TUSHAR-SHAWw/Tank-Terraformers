// Idempotent patch of the generated Capacitor Android project (mobile/android). Fails loudly if Capacitor's template changes shape.
//   ADMOB_APP_ID                         AdMob *app* id (ca-app-pub-...~...). Defaults to Google's test id from admob.config.json
//   VERSION_CODE / VERSION_NAME          Play version (VERSION_CODE must grow with every upload)
//   KEYSTORE_PATH, KEYSTORE_PASSWORD, KEY_ALIAS, KEY_PASSWORD   release signing (only used when KEYSTORE_PATH is set)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const mobile = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export function patchAndroid(dir = path.join(mobile, 'android')) {
  const main = path.join(dir, 'app/src/main'), manifest = path.join(main, 'AndroidManifest.xml'), strings = path.join(main, 'res/values/strings.xml'), gradle = path.join(dir, 'app/build.gradle');
  for (const f of [manifest, strings, gradle]) if (!fs.existsSync(f)) throw new Error('Missing ' + f + ' - run `npm run setup` first.');
  const admob = JSON.parse(fs.readFileSync(path.join(mobile, 'admob.config.json'), 'utf8')), e = process.env, changed = [];
  const appId = e.ADMOB_APP_ID || admob.appId; if (!/^ca-app-pub-\d+~\d+$/.test(appId || '')) throw new Error('Invalid AdMob app id: ' + appId);
  const must = (cond, msg) => { if (!cond) throw new Error('Patch failed: ' + msg + ' (did Capacitor\'s generated template change?)'); };

  // ---- AndroidManifest.xml
  let m = fs.readFileSync(manifest, 'utf8');
  if (!m.includes('xmlns:tools=')) { m = m.replace(/<manifest\b/, '<manifest xmlns:tools="http://schemas.android.com/tools"'); changed.push('xmlns:tools'); }
  if (!m.includes('com.google.android.gms.ads.APPLICATION_ID')) { must(/<\/application>/.test(m), 'no </application>'); m = m.replace(/<\/application>/, '    <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="@string/admob_app_id" />\n    </application>'); changed.push('AdMob app id meta-data'); }
  if (!/android:screenOrientation=/.test(m)) { must(/<activity\b/.test(m), 'no <activity>'); m = m.replace(/(<activity\b)/, '$1\n            android:screenOrientation="sensorLandscape"'); changed.push('landscape'); }
  if (!/android:name="android\.permission\.INTERNET"/.test(m)) { m = m.replace(/<\/manifest>/, '    <uses-permission android:name="android.permission.INTERNET" />\n</manifest>'); changed.push('INTERNET'); }
  // Families Policy: a children's app must not use the advertising ID. The AdMob library declares the permission; strip it from the merged manifest.
  if (!m.includes('com.google.android.gms.permission.AD_ID')) { m = m.replace(/<\/manifest>/, '    <uses-permission android:name="com.google.android.gms.permission.AD_ID" tools:node="remove" />\n</manifest>'); changed.push('AD_ID removed'); }
  // Mark as a game: large screens then keep honouring the landscape lock.
  if (!m.includes('android:appCategory=')) { must(/<application\b/.test(m), 'no <application>'); m = m.replace(/<application\b/, '<application\n        android:appCategory="game"'); changed.push('game category'); }
  fs.writeFileSync(manifest, m);

  // ---- native launch screen: plain dark colour instead of Capacitor's logo (the art is on the game's loading screen)
  const res = path.join(main, 'res');
  for (const d of fs.readdirSync(res)) if (d.startsWith('drawable')) fs.rmSync(path.join(res, d, 'splash.png'), { force: true });
  fs.mkdirSync(path.join(res, 'drawable'), { recursive: true });
  fs.writeFileSync(path.join(res, 'drawable/splash.xml'), '<?xml version="1.0" encoding="utf-8"?>\n<shape xmlns:android="http://schemas.android.com/apk/res/android"><solid android:color="#04040c" /></shape>\n');

  // ---- launcher icons: copied over Capacitor's default ones
  fs.cpSync(path.join(mobile, 'res'), path.join(main, 'res'), { recursive: true }); changed.push('launcher icons');

  // ---- strings.xml: AdMob app id
  let s = fs.readFileSync(strings, 'utf8');
  if (s.includes('name="admob_app_id"')) s = s.replace(/(<string name="admob_app_id"[^>]*>)[^<]*(<\/string>)/, `$1${appId}$2`);
  else { must(/<\/resources>/.test(s), 'no </resources>'); s = s.replace(/<\/resources>/, `    <string name="admob_app_id">${appId}</string>\n</resources>`); changed.push('admob_app_id'); }
  fs.writeFileSync(strings, s);

  // ---- app/build.gradle: version, signing, no R8 shrinking for the first releases
  let g = fs.readFileSync(gradle, 'utf8');
  if (e.VERSION_CODE) { must(/versionCode \d+/.test(g), 'versionCode line'); g = g.replace(/versionCode \d+/, `versionCode ${parseInt(e.VERSION_CODE, 10)}`); changed.push('versionCode ' + e.VERSION_CODE); }
  if (e.VERSION_NAME) { must(/versionName "[^"]*"/.test(g), 'versionName line'); g = g.replace(/versionName "[^"]*"/, `versionName "${e.VERSION_NAME}"`); changed.push('versionName ' + e.VERSION_NAME); }
  if (!g.includes('signingConfigs')) {
    must(/\n    buildTypes \{/.test(g), 'buildTypes block');
    g = g.replace(/\n    buildTypes \{/, `\n    signingConfigs {\n        release {\n            if (System.getenv("KEYSTORE_PATH")) {\n                storeFile file(System.getenv("KEYSTORE_PATH"))\n                storePassword System.getenv("KEYSTORE_PASSWORD")\n                keyAlias System.getenv("KEY_ALIAS")\n                keyPassword System.getenv("KEY_PASSWORD")\n            }\n        }\n    }\n    buildTypes {`);
    const bt = g.indexOf('buildTypes {'), rel = g.indexOf('release {\n', bt); must(rel > bt, 'release build type inside buildTypes');
    const at = rel + 'release {\n'.length;
    g = g.slice(0, at) + '            if (System.getenv("KEYSTORE_PATH")) { signingConfig signingConfigs.release }\n' + g.slice(at);
    changed.push('release signing');
  }
  if (/minifyEnabled true/.test(g)) { g = g.replace(/minifyEnabled true/, 'minifyEnabled false   // the game is ~0.3 MB of web files; skipping R8 removes a class of release-only crashes from reflection-based plugins'); changed.push('R8 off'); }
  fs.writeFileSync(gradle, g);
  return changed;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { try { const c = patchAndroid(process.argv[2]); console.log('Android project patched' + (c.length ? ': ' + c.join(', ') : ' (already up to date)')); } catch (err) { console.error(err.message); process.exit(1); } }
