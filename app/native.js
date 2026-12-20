/* Alleen in de iPhone-app: zet de app-modus aan en koppelt trillen, delen en aankopen aan iOS. */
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
  /* Aankopen (StoreKit) via @capgo/native-purchases. Het spel gebruikt window.WVO_STORE. */
  var NP = function () { return P().NativePurchases; };
  if (NP()) {
    var store = window.WVO_STORE = {
      products: function (ids) {
        return NP().getProducts({ productIdentifiers: ids, productType: 'inapp' }).then(function (r) {
          return (r.products || []).map(function (p) { return { id: p.identifier, price: p.priceString, title: p.title }; });
        });
      },
      owned: function () {
        return NP().getPurchases({ productType: 'inapp', onlyCurrentEntitlements: true }).then(function (r) {
          return (r.purchases || []).filter(function (t) { return !t.revocationDate; }).map(function (t) { return t.productIdentifier; });
        });
      },
      buy: function (id) {
        return NP().purchaseProduct({ productIdentifier: id, productType: 'inapp', quantity: 1 }).then(function (t) { return !!t && t.productIdentifier === id; });
      },
      restore: function () { return NP().restorePurchases().then(function () { return store.owned(); }); }
    };
    try {
      NP().addListener('transactionUpdated', function () {
        try { window.dispatchEvent(new Event('wvo-store')); } catch (e) {}
      });
    } catch (e) {}
  }
  if (P().Share) {
    def(navigator, 'share', function (d) {
      d = d || {};
      return P().Share.share({ title: d.title, text: d.text, url: d.url, dialogTitle: 'Uitnodiging delen' }).catch(function () {
        var err = new Error('Delen gestopt'); err.name = 'AbortError'; throw err;
      });
    });
  }
})();
