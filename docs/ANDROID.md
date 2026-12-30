# Building for CrazyGames and Android from one set of files

You edit the game files (`index.html`, `css/`, `js/`, `fonts/`) as normal. Every push to GitHub builds:

| Output | Where to get it | What it is |
|---|---|---|
| **CrazyGames zip** | Actions run → Artifacts → `Tank_Terraformers_crazygames` | The game with the CrazyGames SDK. Basic safety checks run automatically. |
| **Android test APK** | Actions run → Artifacts → `Tank_Terraformers_test_apk` | Install on your phone. Uses Google's TEST ads. Download from the GitHub site or app, unzip, open the `.apk`. |
| **Play Store AAB** | Run the workflow by hand with *release* ticked → Artifacts → `Tank_Terraformers_play_store_aab` | Signed, real ads. Needs the secrets below. |

## How the two platforms differ without touching your game files
```
index.html, css/, js/, fonts/     <- the game. Edit these. Same for both platforms.
platform/crazygames/              <- CrazyGames-only code: cg.js (SDK, cloud save, ads), sitelock.js
platform/android/                 <- Android-only code:
    config.js     settings (test ads, privacy URL ...) filled in by the build
    cg.js         the same `CG` object the game calls, but with AdMob ads + a save backup (Capacitor Preferences)
    app.js        hardware back button, app pause/resume, immersive mode
    overrides.js  family-friendly weapon names (Rocket, Mega Rocket, Goo Splat), rocket icons, privacy button, graphics default
    early.js      soft-keyboard resize guard
build/            build.mjs (makes dist/), targets.json (which platform files each build gets), verify.mjs (safety checks)
mobile/           the Capacitor Android wrapper (generated project is created fresh in CI, never committed)
```
`index.html` has three marker pairs (`<!-- platform:early|sdk|scripts:begin/end -->`). The build fills them differently per platform. **Keep them**; the build fails with a clear message if one is missing.

The game calls `CG.rewarded(...)`, `CG.canOffer()` and so on. On CrazyGames that is the CrazyGames SDK; on Android it is AdMob. Game code never knows the difference.

## Everyday workflow
1. Edit the game files. Push (or open a pull request).
2. GitHub builds all outputs (about 5-10 minutes for Android).
3. Download the CrazyGames zip for CrazyGames, the APK to test on your phone.

If you add a new script to the game: add its `<script ... onload="Loading.s()">` line to `index.html` like the others. The builds count them for you.

## One-time setup for the Play Store build
Add these under **Settings → Secrets and variables → Actions → New repository secret**:

| Secret | What |
|---|---|
| `ADMOB_APP_ID` | your AdMob **app** id (`ca-app-pub-…~…`) |
| `ADMOB_REWARDED_DOUBLE` | rewarded **ad unit** id for double coins (`ca-app-pub-…/…`) |
| `ADMOB_REWARDED_COINS` | rewarded **ad unit** id for free coins (`ca-app-pub-…/…`) |
| `ADMOB_REWARDED_STOCK` | rewarded **ad unit** id for free stock (`ca-app-pub-…/…`) |
| `ADMOB_REWARDED_WEAPON` | rewarded **ad unit** id for random weapon (`ca-app-pub-…/…`) |
| `ADMOB_REWARDED_FUEL` | rewarded **ad unit** id for fuel refill (`ca-app-pub-…/…`) |
| `ADMOB_INTERSTITIAL_ID` | **interstitial** ad unit id, shown on Rematch (`ca-app-pub-…/…`) |
| `PRIVACY_URL` | public `https://` page of your privacy policy (not a PDF) |
| `SUPPORT_EMAIL` | optional |
| `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD` | your signing key (below) |

Create the signing key once, on your computer (needs Java):
```
keytool -genkeypair -v -keystore tank-terraformers-upload.jks -alias tank -keyalg RSA -keysize 2048 -validity 10000
base64 -w0 tank-terraformers-upload.jks        # paste the output into KEYSTORE_BASE64   (on Mac: base64 -i file.jks)
```
**Back up the `.jks` file and its passwords somewhere safe.** If you lose them you cannot update the app. In Play Console use *Play App Signing*; this key is then only your upload key, which Google can reset if lost.

Then: **Actions → Build → Run workflow → tick "release"**. The release build refuses to run with Google's test ids, a missing privacy URL, or an `example.com` placeholder.

Package id: `com.crezolutionstudio.tankterraformers` (permanent once uploaded to Play). App name: Tank Terraformers. Version code is the workflow run number (it only ever grows, as Play requires).

## Child-directed settings (Families Policy)
Every user is treated as a child: ads are requested with child-directed treatment, under-age-of-consent, max rating *General*, non-personalised; rewarded ads (tapped by the player) plus an interstitial on Rematch are used; the advertising-ID permission is removed from the app. Turn the interstitial off with `interstitialEnabled` in `platform/android/config.js`.

## If a build fails
- **"Patch failed: … template"**: Capacitor changed its generated project; the message names the file. Send me the log.
- **"index.html needs exactly one pair of markers"**: a marker comment was deleted from `index.html`.
- **Comparing with a release:** the workflow no longer requires the build to equal `v11.4`, because the game has changed since. To compare by hand, run `node build/verify.mjs --against <tag>`.
- **Gradle / SDK errors**: copy the red lines from the log of the *Build the APK* step.

## What is not automated
Replacing the app icon and splash (the default Capacitor ones are used until you do), the Play Console store listing, Data safety form and content rating, and testing on a real device.
