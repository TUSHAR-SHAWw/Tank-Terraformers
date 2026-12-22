/* SITELOCK: the game only runs on CrazyGames (plus localhost for testing and the sites listed in EXTRA below). On any other site it stops and shows a short message.
   CrazyGames' list of domains comes from their "Sitelock" docs; a domain matches itself and all its subdomains (so crazygames.com covers www., game-files., app. and so on). */
var Sitelock = (function () {
  var CG = ['crazygames.com', 'crazygames.fr', 'crazygames.co.id', 'crazygames.cz', 'crazygames.dk', 'crazygames.hu', 'crazygames.nl', 'crazygames.no', 'crazygames.pl', 'crazygames.com.br', 'crazygames.ro', 'crazygames.fi', 'crazygames.se', 'crazygames.ru', 'crazygames.com.ua', 'crazygames.at', 'crazygames.jp', 'crazygames.pt', 'crazygames.vn', 'crazygames.com.vn', 'crazygames.co.kr', '1001juegos.com'];
  /* Other sites that may run the game (no https://, no path), for example 'mygame.com'. Empty for now: only CrazyGames and localhost can run it. */
  var EXTRA = [];
  var DEV = ['localhost', '127.0.0.1', '::1', '[::1]'];   // your own testing
  var GAME_URL = 'https://www.crazygames.com/';           // link in the 'only on CrazyGames' message; put the game's own CrazyGames page here once it is live
  function inList(h, list) { h = (h || '').toLowerCase(); for (var i = 0; i < list.length; i++) { var d = list[i]; if (h === d || h.slice(-(d.length + 1)) === '.' + d) return true; } return false; }
  function hostOf(u) { try { return new URL(u).hostname; } catch (e) { return ''; } }
  var h = location.hostname, ok = inList(h, CG) || inList(h, EXTRA) || inList(h, DEV);
  if (!ok && window.top !== window) {   // framed by the CrazyGames portal or app (their page is the parent, which cannot be faked by another site)
    var parent = ''; try { parent = location.ancestorOrigins && location.ancestorOrigins.length ? hostOf(location.ancestorOrigins[0]) : hostOf(document.referrer); } catch (e) { }
    ok = inList(parent, CG);
  }
  var S = { ok: ok };
  if (!ok) {
    try { window.stop(); } catch (e) { }   // nothing after this line is loaded or run
    document.documentElement.innerHTML = '<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tank Terraformers</title></head>' +
      '<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#04040c;color:#e8eeff;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;text-align:center">' +
      '<div style="padding:24px"><p style="font-size:22px;margin:0 0 18px">This game can only be played on CrazyGames.</p>' +
      '<a href="' + GAME_URL + '" target="_blank" rel="noopener" style="display:inline-block;padding:12px 26px;border-radius:10px;background:#4ad8ff;color:#001a2e;font-weight:700;text-decoration:none">Play Tank Terraformers on CrazyGames</a></div></body>';
  }
  return S;
})();
