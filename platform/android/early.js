// Android: runs in <head>, BEFORE any game script, so its listeners are registered before the game's own.
// Soft keyboard: the WebView shrinks while the player types a name; the game must not rescale or rebuild the title world.
// This listener sees every resize first and stops it while a text box has focus.
addEventListener('resize', function (e) {
  var a = document.activeElement;
  if (a && a.tagName === 'INPUT' && /^(text|search|)$/.test(a.type || '')) e.stopImmediatePropagation();
}, true);
