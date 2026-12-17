// 🔗 (24 Nov) the game moved from seeker6131.github.io/Mourncrown to mourncrown.pages.dev. On the OLD address this sends the
// player on at once — with this device's account in the link's #fragment (never sent to a server; the new page takes it and
// clears the address bar: src/core/moveIn.ts), so a guest hero (no Google link) is not lost. ON since 24 Nov (the new site checked).
(function () {
  var ON = true, TO = 'https://mourncrown.pages.dev/';
  if (!ON || location.hostname !== 'seeker6131.github.io') return;
  var h = '';
  try {
    var a = JSON.parse(localStorage.getItem('mc_cloud') || 'null');
    if (a && a.id && a.token) {
      var s = null; try { s = JSON.parse(localStorage.getItem('eldergrove_save_v1') || 'null'); } catch (e) { s = null; }
      var p = { a: a, p: JSON.parse(localStorage.getItem('mc_cloud_prev') || '[]'), h: s ? { name: String(s.name || '?'), level: Number(s.level) || 1 } : undefined, lang: localStorage.getItem('lang') || undefined };
      h = '#mig=' + encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(p)))));
    }
  } catch (e) { h = ''; }
  location.replace(TO + location.pathname.replace(/^\/Mourncrown\/?/, '') + location.search + h);
})();
