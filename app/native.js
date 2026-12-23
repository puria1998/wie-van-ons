/* Alleen in de app (iPhone en Android): zet de app-modus aan en koppelt trillen, delen, aankopen en de terugknop. */
window.WVO_APP = 1;
(function () {
  var P = function () { return (window.Capacitor && window.Capacitor.Plugins) || {}; };
  var OS = window.WVO_OS = (window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform()) || 'ios';
  var ANDROID = OS === 'android';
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
  /* Aankopen (StoreKit op iPhone, Google Play Billing op Android) via @capgo/native-purchases.
     Het spel gebruikt window.WVO_STORE. Op Android telt alleen een afgeronde aankoop (purchaseState "1"),
     niet een aankoop die nog op betaling wacht. */
  var NP = function () { return P().NativePurchases; };
  var done = function (t) { return !!t && !t.revocationDate && (!ANDROID || t.purchaseState == null || String(t.purchaseState) === '1' || t.purchaseState === 'PURCHASED'); };
  /* Tijdelijke Android-apk buiten Google Play (WVO_FREE staat alleen in die apk, niet in de app-bundel voor Play):
     alle spellen staan open, want betalen kan daar niet. */
  var FREE_IDS = ['io.github.puria1998.wievanons.meestestemmen', 'io.github.puria1998.wievanons.opvolgorde', 'io.github.puria1998.wievanons.krabbel'];
  if (ANDROID && window.WVO_FREE) {
    window.WVO_STORE = {
      products: function () { return Promise.resolve([]); },
      owned: function () { return Promise.resolve(FREE_IDS.slice()); },
      buy: function () { return Promise.resolve(true); },
      restore: function () { return Promise.resolve(FREE_IDS.slice()); }
    };
  } else if (NP()) {
    var store = window.WVO_STORE = {
      products: function (ids) {
        return NP().getProducts({ productIdentifiers: ids, productType: 'inapp' }).then(function (r) {
          return (r.products || []).map(function (p) { return { id: p.identifier, price: p.priceString, title: p.title }; });
        });
      },
      owned: function () {
        return NP().getPurchases({ productType: 'inapp', onlyCurrentEntitlements: true }).then(function (r) {
          return (r.purchases || []).filter(done).map(function (t) { return t.productIdentifier; });
        });
      },
      buy: function (id) {
        return NP().purchaseProduct({ productIdentifier: id, productType: 'inapp', quantity: 1 }).then(function (t) {
          if (ANDROID && t && t.purchaseState != null && String(t.purchaseState) !== '1' && t.purchaseState !== 'PURCHASED') throw new Error('Purchase pending');
          return !!t && t.productIdentifier === id;
        }, function (e) {
          if (e && e.code === 'PURCHASE_PENDING') throw new Error('Purchase pending');
          if (e && e.code === 'USER_CANCELED') throw new Error('Purchase cancelled');
          throw e;
        });
      },
      restore: function () { return NP().restorePurchases().then(function () { return store.owned(); }); }
    };
    try {
      NP().addListener('transactionUpdated', function () {
        try { window.dispatchEvent(new Event('wvo-store')); } catch (e) {}
      });
    } catch (e) {}
    /* Android: een aankoop die niet binnen drie dagen bevestigd is, betaalt Google terug.
       Herstellen bij het opstarten bevestigt een aankoop die eerder half bleef hangen. */
    if (ANDROID) setTimeout(function () { NP().restorePurchases().then(function () { window.dispatchEvent(new Event('wvo-store')); }).catch(function () {}); }, 2500);
  }
  if (P().Share) {
    def(navigator, 'share', function (d) {
      d = d || {};
      return P().Share.share({ title: d.title, text: d.text, url: d.url, dialogTitle: 'Uitnodiging delen' }).catch(function () {
        var err = new Error('Delen gestopt'); err.name = 'AbortError'; throw err;
      });
    });
  }
  /* Android-terugknop: eerst een open venster sluiten. Anders gaat de app naar de achtergrond in plaats van te stoppen,
     zodat een lopend spel niet verloren gaat. In Krabbel ga je buiten een kamer terug naar alle spellen. */
  var App = P().App;
  if (ANDROID && App) {
    App.addListener('backButton', function () {
      var vis = function (sel) { var el = document.querySelector(sel); return el && !el.hidden && el.offsetParent !== null ? el : null; };
      if (/\/krabbel\//.test(location.pathname)) {
        /* Krabbel: avatarmaker of uitleg sluiten, op het startscherm terug naar alle spellen, in een kamer naar de achtergrond. */
        var byText = function (sel, re) { return [].slice.call(document.querySelectorAll(sel)).filter(function (b) { return b.offsetParent !== null && re.test(b.textContent.trim()); })[0]; };
        var cancel = document.querySelector('.editor') && byText('.editor button', /^Annuleer$/);
        if (cancel) { cancel.click(); return; }
        if (document.querySelector('input[placeholder^="Kamercode"]')) { location.href = '../index.html'; return; }
        var terug = byText('#app button', /^Terug$/);
        if (terug && !document.body.classList.contains('ingame')) { terug.click(); return; }
        App.minimizeApp();
        return;
      }
      var close = vis('#sheet:not([hidden]) [data-a=sheetclose]') || vis('#avedit:not([hidden]) [data-a=avclose]') || vis('#avedit:not([hidden]) [data-a=avdone]');
      if (close) { close.click(); return; }
      App.minimizeApp();
    });
  }
})();
