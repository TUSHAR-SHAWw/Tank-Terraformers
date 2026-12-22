// Create (if missing) and patch the Android project, then sync the web build into it. Needs Node >= 24 (Capacitor 9 CLI).
// The web build must exist first: node build/build.mjs --target android
import fs from 'node:fs'; import path from 'node:path'; import { execSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { patchAndroid } from './patch-android.mjs';
const mobile = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), repo = path.resolve(mobile, '..'), run = c => execSync(c, { cwd: mobile, stdio: 'inherit' });
if (!fs.existsSync(path.join(mobile, 'node_modules/@capacitor/cli'))) run(fs.existsSync(path.join(mobile, 'package-lock.json')) ? 'npm ci' : 'npm install');
if (!fs.existsSync(path.join(repo, 'dist/android/www/index.html'))) { console.log('Building the android target first...'); execSync('node build/build.mjs --target android', { cwd: repo, stdio: 'inherit' }); }
if (!fs.existsSync(path.join(mobile, 'android'))) run('npx cap add android');
console.log('Patched:', patchAndroid().join(', ') || 'nothing to change');
run('npx cap sync android');
console.log('\nAndroid project ready in mobile/android (build with ./gradlew assembleDebug or bundleRelease).');
