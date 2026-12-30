// Android: runs in <head>, BEFORE any game script, so its listeners are registered before the game's own.
// Soft keyboard: the WebView shrinks while the player types a name; the game must not rescale or rebuild the title world.
// This listener sees every resize first and stops it while a text box has focus.
addEventListener('resize', function (e) {
  var a = document.activeElement;
  if (a && a.tagName === 'INPUT' && /^(text|search|)$/.test(a.type || '')) e.stopImmediatePropagation();
}, true);
// Splash art behind the loading bar. Wide screens are filled (cropping mostly ground); squarer screens (tablets) show the whole picture over a blurred copy.
(function () {
  var s = document.createElement('style');
  s.textContent = 'html #loading{background:url(platform/android/splash.jpg) center 30%/cover no-repeat,#04040c;justify-content:flex-end;gap:6px;padding-bottom:4vh}@media (max-aspect-ratio:8/5){html #loading{background:url(platform/android/splash.jpg) center/contain no-repeat,url(platform/android/splash-bg.jpg) center/cover no-repeat,#04040c}}html #loading .ld-pct{text-shadow:0 1px 4px #000}html #loading .ld-bar{background:rgba(0,0,0,.6)}';
  document.head.appendChild(s);
})();
