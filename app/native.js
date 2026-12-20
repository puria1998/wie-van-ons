/* Alleen in de iPhone-app: zet de app-modus aan en koppelt trillen en delen aan iOS. */
window.WVO_APP = 1;
(function () {
  var P = function () { return (window.Capacitor && window.Capacitor.Plugins) || {}; };
  function def(obj, name, value) {
    try { Object.defineProperty(obj, name, { value: value, configurable: true, writable: true }); } catch (e) {}
  }
  def(navigator, 'vibrate', function () {
    var H = P().Haptics;
    if (H) {
      H.notification({ type: 'ERROR' }).catch(function () {});
      setTimeout(function () { H.vibrate({ duration: 500 }).catch(function () {}); }, 450);
    }
    return true;
  });
  if (P().Share) {
    def(navigator, 'share', function (d) {
      d = d || {};
      return P().Share.share({ title: d.title, text: d.text, url: d.url, dialogTitle: 'Uitnodiging delen' }).catch(function () {
        var err = new Error('Delen gestopt'); err.name = 'AbortError'; throw err;
      });
    });
  }
})();
