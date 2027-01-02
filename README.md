# Tank Terraformers v11.4: where things are

Open `index.html` to play. No build step. Plain scripts sharing one global scope (no import/export).
Script order in `index.html` matters. A new file needs its own `<script>` tag and should start with `'use strict';`.
For CrazyGames, upload the whole folder with `index.html` at the top level.

## For AI helpers
Open only the files needed for the task. Edit in place; do not rewrite whole files.

## Responsive UI
Menus and HUD are designed on 1280x720 and scale up evenly on bigger windows. `fit()` in ui/stage.js sets `--u` (scale), `--fw` (menu frame width) and `--gx` (HUD side margin) on `#stage`; css/base.css (`.frame`, modal cards) and the end of css/hud.css use them. Title, draft and shop contents live inside a `<div class="frame">`. Font: Barlow (SIL OFL) in fonts/.

## CrazyGames (js/boot.js, object `CG`)
Active only on CrazyGames (or locally with `?useLocalSdk=true`); everywhere else the game plays and saves as before.
- Save: on CrazyGames the SDK data module is the only store (guests and logged-in players; keys `craterduel.save` and `craterduel.cfg`, writes batched). The old browser-local save is handled once at start (`CG.startSave`):
  - login/guest save empty + local save exists: the local save is copied into the data module, then deleted;
  - login/guest save has data: it wins and any local save is deleted (so it can never reach another account later);
  - data module unavailable (for example the Progress Save toggle is off): the game keeps using the browser save and deletes nothing.
  While the game is open, a login or logout (`addAuthListener`) drops pending writes and reloads the game's data from the store, so an old session can never overwrite an account. Anywhere else (no SDK) the game saves to localStorage as before.
  Remember to switch on the Progress Save toggle in the submission form.
- Small windows: below 80% of the 1280x720 design (for example the 907x510 and 821x462 sizes CrazyGames tests) the HUD gets a size boost (`--hu`) and the title, draft and shop switch to the compact layout in `css/phone.css`, for any input device (it used to be touch screens only). Labels drawn inside the world (distance markers, "last shot") grow too. Smallest text then shows at about 10 px or more.
- Pause: P is the main key (shown in the tooltip, the pause screen and How to play); Esc still works but also leaves browser fullscreen. Hiding the tab pauses the game without sending `gameplayStop` (the platform handles focus); once the player is back and the pause menu is showing it counts as paused.
- Player name: a logged-in player whose name is still the default gets their CrazyGames username (the .XXXX tag removed, 12 letters at most). A name the player typed is never replaced. The profile picture is not used.
- Sitelock: a block at the very top of `index.html` (`Sitelock`) lets the game run only on CrazyGames' domains (the list from their Sitelock docs, subdomains included, so the portal, `game-files.`, the country sites and the iOS/Android app origins) and on `localhost` / `127.0.0.1` for testing. The `EXTRA` list (other allowed sites, for example your own domain) is empty. Anywhere else the page is replaced by "This game can only be played on CrazyGames." with a link to `GAME_URL` (currently the CrazyGames home page: put the game's own CrazyGames page there once it is live). `launch()` in `js/boot.js` checks it again, so deleting the block alone does not make a copy work. Opening `index.html` by double-click (`file://`) is blocked; use a local server. Test it once in the Developer Portal preview and in the CrazyGames app.
- Loading screen: a full-screen progress bar with a percentage (nothing else) covers the game until everything is ready. It is plain HTML/CSS/JS at the top of `index.html` (`Loading`), so it shows before anything else. Real steps drive it: the 37 game scripts (3% to 55%), the six Barlow font files (to 75%), CrazyGames SDK + save (to 90%, the bar creeps slowly while it waits), the game's `boot()` (97%) and the first drawn frame (100%, then a short fade). Keyboard input is ignored while it is up, and a 30-second safety net removes it if something goes wrong. `loadingStart` / `loadingStop` are sent to the SDK around it. If you add a script to `index.html`, add `onload="Loading.s()"` to it and raise `n` in the loader.
- No touch detection anywhere: layout depends on window size only.
- Safe area: the layout is fitted inside the insets CrazyGames publishes in `--safe-area-inset-top/right/bottom/left` (inside the app's iframe `env()` is always 0 on Android). `css/base.css` falls back to `env()` elsewhere; `safeCheck()` in `ui/stage.js` re-fits after resizes and once a second when the values change.
- Midgame ad: only on Rematch (a natural break between battles), via `CG.midgame(next)`. Shop and Main menu are navigation buttons and never show an ad.
- First midgame ad is held back for new players: `CG.midgame` skips the ad (and just continues) until the tutorial is done (finished or skipped, `Save.coachBattle`) or the player has spent 3 minutes in battles (`CG.MID_MIN_PLAY`, counted from `gameplayStart` to `gameplayStop`, in memory). Rewarded ads are unaffected.
- Rewarded ads: "double your coins" on the results screen and "Free stock (ad)" in the shop, via `CG.rewarded(ok, fail(code))`. If the SDK reports `adsDisabled` (Basic Launch, kids mode) the buttons are removed for the session (`CG.adsOff`); with an ad blocker they are disabled and say why. No reward is ever given on an ad error.
- Rewarded cooldown: after a whole ad is watched, that button is disabled for 1 minute and shows "ready in m:ss" (`CG.RW_COOLDOWN`, `CG.rwBind`). "Double your coins" and "Free stock" have separate cooldowns. A failed or skipped ad starts none. The timer lives in memory, so reloading the page resets it.
- While an ad is requested or playing, `#adwait` blocks every click and `CG.adBusy` blocks the keyboard until `adFinished` / `adError` (120 s safety net).
- QUICK PLAY is the main title button (first, orange, bigger; bot mode only): it drafts for you and starts the battle in one click (`Shop.quick()`, called from `startMatch(true)`), so new players are in gameplay after one click as CrazyGames' Full Launch rule asks. PLAY (second, blue) keeps the normal draft screen; in P v P and Practice, where QUICK PLAY is hidden, PLAY gets the main look (`alt` class toggled in `ui/title.js`). Tutorial and P v P always use the draft screen.
- Audio is muted during ads (and by the SDK `muteAudio` setting) at one point: `SFX.setMute()` closes the last gain node before the speakers, so music, SFX and the music duck on explosions are all silent (before 11.4 an explosion during an ad could bring the music back).
- Audio is muted during ads; the battle pauses and audio suspends when the tab is hidden.
- Phones in landscape get a larger HUD (`--hu` in ui/stage.js) and a phone layout for title, draft and shop (`css/phone.css`, class `phone` on `#stage`, set in `fit()`). Desktop and tablets never get it.

## JavaScript (js/)

| File | What is in it |
|---|---|
| game-config.js | GAME CONFIG (`TUNE`): every game-wide number (physics, wind, movement, score, AI, blast rules, stomp, match defaults, shop/economy, ranks) |
| weapon-config.js | WEAPON CONFIG: per-weapon damage / radius / kick multipliers, price, starter, on/off, plus per-category and global multipliers (load before weapons/core.js) |
| core/utils.js | screen constants and small maths/DOM helpers |
| core/audio.js | SFX and procedural music |
| world/terrain.js | map themes and destructible terrain (T) |
| world/fx.js | particles, rings, beams, floating text, screen shake (FX) |
| world/shots.js | tank driving step, projectile styles and drawing |
| world/props.js | scenery drawing |
| world/tank-paint.js | tank paint finishes |
| world/world.js | World: tanks, projectiles, explosions, rendering |
| weapons/core.js | def() and shared weapon behaviours (load before other weapon files) |
| weapons/blast-bounce-smart.js | Blast, Bounce, Roll and Smart weapons |
| weapons/spread.js | splitting and spreading weapons |
| weapons/terrain-utility.js | terrain, utility and burrowing weapons |
| weapons/fire-energy.js | fire, acid, ice and energy weapons |
| weapons/tactical-sky.js | tactical, chaos and sky weapons |
| weapons/traps-paint.js | traps, paint, big terrain, category colours |
| weapons/bundle-weapons.js | the 30 bundle weapons (sold in the 10 shop bundles); also the cloak ring and decoy drawing, and the bot's cloak/decoy aim target |
| data/bundles.js | the ten weapon bundles: name, the three weapon ids, price; tags each weapon with its `bundle` |
| ai/ai.js | bot aiming, drafting, difficulty |
| ui/icons.js | weapon icons |
| data/settings.js | game options, starter weapons, ranks |
| data/tanks.js | tank models and paints |
| data/save.js | save data, coins, unlocks |
| ui/store.js | tank previews and the shop |
| ui/tutorial.js | coach-mark tutorial |
| ui/stage.js | auto-aim, window-size world (WORLD limits, applyWorldSize, fit), tooltips, game state G |
| ui/performance.js | graphics quality (Auto / High / Low) |
| ui/perf-monitor.js | F3 performance panel: FPS, frame graph, lag spikes, quality, memory, game load (PerfMon). OFF in the shipping build; open `index.html?perfmon=1` to use it while developing |
| ui/title.js | title screen and demo battle |
| ui/draft.js | weapon draft screen |
| game/match.js | match flow: start, turns, firing |
| game/results.js | victory/defeat effects and results |
| ui/hud.js | weapon tray and HUD |
| ui/input.js | keyboard, mouse and touch controls |
| ui/pause-settings.js | settings, pause, strategy tips |
| ui/aim-overlay.js | aim path drawn on the canvas |
| game/loop.js | main loop |
| boot.js | start-up and CrazyGames SDK (load last) |

## Styles (css/)

| File | What is in it |
|---|---|
| base.css | colours, buttons, panels |
| title.css | title screen |
| hud.css | in-battle HUD, controls, weapon tray, tooltip |
| draft.css | weapon draft screen |
| menus.css | results, main menu, tips, help, pause |
| store.css | coins and tank/weapon store |
| tutorial.css | tutorial, coach marks, rotate-device notice |
| perf-monitor.css | F3 performance panel (only used with `?perfmon=1`) |
| tank-picker.css | tank picker and store tabs (overrides, keep last) |

## Common edits

- Game-wide balance numbers: `js/game-config.js` (see "Tuning the game" below)
- Per-weapon balance (damage, blast size, knockback, price, starter, switch off): `js/weapon-config.js`
- One weapon's stats or behaviour: search its name in `js/weapons/`; its look is `WSTY` in `js/world/shots.js`; its icon is in `js/ui/icons.js`
- A new weapon may also need an entry in the AI lists (`js/ai/ai.js`); its numbers, starter flag and price go in `js/weapon-config.js`
- Screen layout/text: `index.html`

## Tuning the game
Edit numbers in two files, reload the page. No build step.
- `js/game-config.js` (`TUNE`): physics (shell gravity, muzzle speed, wind force, tank air gravity), wind, driving, scoring and fall damage, bot skill and adaptive difficulty, coin rewards, blast rules (`blast`: falloff, direct-hit minimum, point-blank bonus, terrain cover, knockback), Rocket Hop stomp (`stomp`), title-screen defaults and volley options (`match`), shop (`economy`: start coins, restock cost, stock size, automatic price formula), rank titles (`ranks`), per-tank overrides (`models`).
- `js/weapon-config.js`: every gameplay number of every weapon, one block per weapon, all commented. Each block starts with `enabled`, `starter`, `price`, the `damage` / `radius` / `kick` multipliers, the POWER / BLAST bar ratings and bot values, and the flight (`speed`, `gravity`, `wind`, `hitRadius`). The rest of the block is that weapon's own numbers: blast radius and points, number of bomblets / bolts / hops, spreads and angles, speeds, fuse and burn times, cloud sizes, trap size and duration, and so on. The multipliers stack as weapon x category (`CATEGORY_CFG`) x everything (`WEAPON_GLOBAL`). `enabled: false` removes a weapon from the shop, draft, practice, bot and random picks.
- How it hooks in: `def()` (weapons/core.js) calls `applyWeaponCfg()` for every weapon, which stores the numbers in `WP.<id>`; a weapon's code reads them as `const P = WP.<id>;`. world.js reads the multipliers back with `wtune()` in `explode`, `award`, `awardDot`, `dirt` and `addZone` (the weapon being fired is `tank.cid`, `projectile.cid`, `blob.cid` or `zone.cid`). The bot, auto-aim and aim preview use each weapon's own `speed` / `gravity` / `wind`. Weapon descriptions fill in their numbers (`{bomblets:word}` in a `desc` becomes "six").
- Adding a weapon: write the `def(...)` in a weapons file, read its numbers from `WP.<id>`, and add a block for it to `WEAPON_CFG` (a weapon with no block does not work).
- What stays in the weapon code: behaviour (what happens in what order) and the look (colours, sizes of sprites, particles, sounds).

## Resizable world
`VW` x `VH` (core/utils.js) are `let` and follow the window: 1 game unit = 1 screen pixel between 1280x720 and 2520x1080 (max 21:9), smaller windows shrink evenly, bigger ones scale up. Tune the limits in `WORLD` (ui/stage.js).
The size is applied by `applyWorldSize()` at the start of every `World.reset()` (new match, demo, practice new map).
Live resize: if the window gets bigger during a match, `liveGrow()` (ui/stage.js) calls `World.grow()` at a quiet moment (your turn, nothing in flight): `T.grow()` adds terrain on both sides and sky on top, tanks/props/camera are shifted, craters are kept. A smaller window only rescales; the map never shrinks mid-match.
Tanks start on the original 1280-wide spacing, centred; extra width is terrain on both sides. Extra height is sky above (the terrain keeps its 720-row design, anchored to the bottom).
Never hard-code 1280/720: use `VW`/`VH`. Terrain buffers are rebuilt in `T.init()`.

## Live tuning panel (dev only, detachable)

- `js/tuning-panel.js` + one `<script>` line at the end of `index.html`. Press the **`** key (left of 1) to open / hide it.
- It lists every number of `game-config.js` and `weapon-config.js` in sections, with a search box (try `gravity`, `nuke blastPts`, `ai`) and a "Changed" filter. Sliders and number boxes change the running game at once.
- **Save** writes the changed numbers back into `js/game-config.js` / `js/weapon-config.js` (comments and layout stay). Chrome / Edge: pick the game folder once; other browsers download the patched files. **Copy** puts a list of changes on the clipboard, **Reset** undoes everything since page load / last save.
- Values marked ↻ (`match` defaults, shop start coins / restock / stock size, `starter`, `enabled`) apply after Save + page reload. Item descriptions that quote numbers update after a reload too.
- **Currently detached:** the `<script src="js/tuning-panel.js">` line in `index.html` is commented out and the file is kept. To re-attach it, remove the `<!--` / `-->` markers around that line. To remove it for good, delete the line and the file. Nothing else depends on it. The only other touch is `const` -> `let` for `GRAV` / `SPEED` / `WINDK` in `js/core/utils.js` so gravity, power speed and wind force can change live; that is harmless without the panel.
- The panel never starts on a `crazygames.*` host, so it cannot appear in the published game by accident.

## Weapon sounds

Every weapon has three procedural (Web Audio, no audio files) voices, defined in `js/core/audio.js`:

| Slot | Played | Where it is hooked |
| --- | --- | --- |
| launch | when the weapon is fired | `fireNow()` in `js/game/match.js` (`SFX.wfire`); wild-card throws and the title-screen demo call it too |
| in flight | every sim step while the projectile lives (each voice throttles itself) | `simProj()` in `js/world/world.js` (`SFX.wfly`) |
| impact | layered on the generic `boom()` when it lands | `explode()` / `hitProj()` in `js/world/world.js` (`SFX.whit`) |

Burning napalm/magma, acid and bouncing sleet also make ongoing sounds (`SFX.blob`, `SFX.tink`).

To change or add a weapon's sound, edit its line in `PROF_SRC` (`'launch[:k]|flight[:k]|impact[:k]'`, `none` = silent slot, `k` = strength multiplier) or add a new voice to the `FIRE` / `FLY` / `HIT` tables.

## Weapon bundles

Thirty-three extra weapons (88 in total) are sold only in eleven bundles of three, in the shop's **Bundles** tab (`js/data/bundles.js`, `Store.renderBundles` in `js/ui/store.js`).
Prices are 1480 to 1560 coins per bundle (about 20% under the separate value of its three weapons, which the card shows crossed out).
Buying a bundle adds all three weapon ids to `Save.owned`, so saves carry over; the unlock window (`Store.revealBundle`) lists all three at once.
Bundle weapons never enter the normal weapon stock or the random-weapon ad (`lockedPool()` in `js/data/save.js` skips any weapon with a `bundle` tag). In the draft they show as locked with the bundle name in the tooltip.
Each bundle weapon has its numbers in `js/weapon-config.js` (appended with `Object.assign(WEAPON_CFG, …)`), its behaviour in `js/weapons/bundle-weapons.js`, an icon in `js/ui/icons.js`, a shot look in `js/world/shots.js` and a sound profile in `js/core/audio.js`. The bot treats most of them as unreliable for a lock-on shot (`LOCK_BAN` in `js/ai/ai.js`); only Loan Shot stays lock-on safe.
Strategy weapons (Tether, Fuel Spill, Wind Anchor, Mirror Wall, Bounty Mark, Swap, Loan Shot, Echo) hook `World` at the end of `bundle-weapons.js`; Loan Shot and Echo resolve through `firingId()` in `js/weapons/core.js`.
Cloak Shell and Decoy Beacon work through `bundleAimTarget()` (in `js/weapons/bundle-weapons.js`): the bot aims 120 to 180 px beside a cloaked tank, or at the fake tank, for one shot, then the effect is consumed.

Thirteen of the damage weapons have a tactic bonus: they score more when a board condition is met (`TACTICS` in `js/weapons/bundle-weapons.js`, size = `tacticBonus`).

## Shop prices and the random-weapon ad

- Tank models cost 3x and paints 2x the old prices (edit `price` in `js/data/tanks.js`); "New stock" costs 100 (`economy.restockCost` in `js/game-config.js`).
- The shop's weapon tab has a second rewarded-ad button, **Unlock a random weapon (ad)**: one watched ad unlocks one random locked weapon for good. It has its own 60 s cooldown (`CG.rwAt.randomWeapon` in `js/boot.js`), is hidden when ads are unavailable, and the coin shop is the alternative. One ad = one reward, as the CrazyGames ad rules require.
