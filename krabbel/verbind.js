/* Reserveverbinding voor Krabbel en de nieuwe spellen in test/. Telefoons verbinden eerst rechtstreeks met elkaar (PeerJS).
   Lukt dat na een paar seconden niet (sommige wifi- en mobiele netwerken houden het tegen), dan lopen de berichten
   via dezelfde berichtenservers als Meeste Stemmen (MQTT). Dit bestand vervangt window.Peer; de spellen merken er niets van. */
(() => {
'use strict';
const Echt = window.Peer; if (!Echt) return;
const SERVERS = window.WVO_BROKERS || ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'];
const LIBS = [...(window.WVO_APP ? ['../mqtt.min.js'] : []), 'https://cdn.jsdelivr.net/npm/mqtt@5.16.1/dist/mqtt.min.js', 'https://unpkg.com/mqtt@5.16.1/dist/mqtt.min.js'];
const WACHT = 3000, kanaal = id => 'wvotest/r1/' + id;
const rid = () => Math.random().toString(36).slice(2, 12);
let lib = null;
const laad = () => lib = lib || new Promise((ok, nee) => {
  let i = 0; if (window.mqtt) return ok();
  const f = () => { if (i >= LIBS.length) { lib = null; return nee(new Error('mqtt')); } const s = document.createElement('script'); s.src = LIBS[i++]; s.onload = () => window.mqtt ? ok() : f(); s.onerror = f; document.head.append(s); }; f();
});
const lees = b => { try { return JSON.parse(b.toString()); } catch (e) { return null; } };
const klant = (url, will) => window.mqtt.connect(url, { clientId: 'wvot_' + rid(), clean: true, keepalive: 20, reconnectPeriod: 2500, connectTimeout: 8000, will });
class Basis {
  constructor() { this.h = {}; }
  on(e, f) { (this.h[e] = this.h[e] || []).push(f); return this; }
  _e(e, ...a) { (this.h[e] || []).slice().forEach(f => f(...a)); }
}
// Eén gesprek via de berichtenserver. Berichten zijn genummerd, zodat een dubbel bericht niet twee keer telt.
class Lijn extends Basis {
  constructor(stuur) { super(); this.stuur = stuur; this.open = false; this.uit = 0; this.in = 0; }
  _open() { if (this.open) return; this.open = true; this._e('open'); }
  _ontvang(m) { if (m.t === 'close') return this._dicht(); if (m.t === 'data' && m.n > this.in) { this.in = m.n; this._e('data', m.d); } }
  _dicht() { if (!this.open) return; this.open = false; this._e('close'); }
  send(d) { if (this.open) this.stuur({ t: 'data', n: ++this.uit, d }); }
  close() { if (!this.open) return; this.stuur({ t: 'close' }); this._dicht(); }
}
// Bij de host: luister op alle berichtenservers of er gasten binnenkomen.
function luister(id, peer) {
  const klanten = [], lijnen = {};
  laad().then(() => { if (peer.destroyed) return; SERVERS.forEach(url => {
    const k = klant(url); klanten.push(k); k.on('connect', () => k.subscribe(kanaal(id) + '/h', { qos: 1 })); k.on('error', () => {});
    k.on('message', (t, b) => {
      const m = lees(b); if (!m || !/^[a-z0-9]{4,20}$/.test(m.c || '')) return; let l = lijnen[m.c];
      if (m.t === 'open') {
        if (!l) { l = lijnen[m.c] = new Lijn(x => k.publish(kanaal(id) + '/c/' + m.c, JSON.stringify(x), { qos: 1 })); l.k = k; l.on('close', () => { delete lijnen[m.c]; }); peer._e('connection', l); l.stuur({ t: 'ack' }); l._open(); }
        else if (l.k === k) l.stuur({ t: 'ack' });
      } else if (l) { if (l.k === k) l._ontvang(m); } // een bericht via de andere server (bijvoorbeeld het afscheid) telt niet
      else if (m.t === 'data') k.publish(kanaal(id) + '/c/' + m.c, JSON.stringify({ t: 'close' }), { qos: 1 }); // onbekende gast: laat hem opnieuw verbinden
    });
  }); }).catch(() => {});
  return () => { Object.values(lijnen).forEach(l => l.close()); setTimeout(() => klanten.forEach(k => k.end(true)), 300); };
}
// Bij de gast: meld je op alle berichtenservers, de eerste die antwoord geeft wordt gebruikt.
function omweg(id) {
  const c = rid(), klanten = []; let vast = null, weg = false, mag = false;
  const l = new Lijn(x => vast && vast.publish(kanaal(id) + '/h', JSON.stringify({ c, ...x }), { qos: 1 }));
  const meld = k => { if (mag && !weg && !vast && k.klaar) k.publish(kanaal(id) + '/h', JSON.stringify({ c, t: 'open' }), { qos: 1 }); };
  laad().then(() => { if (weg) return; SERVERS.forEach(url => {
    const k = klant(url, { topic: kanaal(id) + '/h', payload: JSON.stringify({ c, t: 'close' }), qos: 1 }); klanten.push(k); k.on('error', () => {});
    k.on('connect', () => k.subscribe(kanaal(id) + '/c/' + c, { qos: 1 }, () => { k.klaar = true; meld(k); }));
    k.on('message', (t, b) => { const m = lees(b); if (!m) return; if (m.t === 'ack') { if (vast || weg) return; vast = k; klanten.forEach(x => { if (x !== k) x.end(); }); l._open(); } else if (vast === k) l._ontvang(m); });
  }); }).catch(() => {});
  const t = setInterval(() => { if (vast || weg) clearInterval(t); else klanten.forEach(meld); }, 1500);
  l.start = () => { mag = true; klanten.forEach(meld); };
  l.stop = () => { if (weg) return; weg = true; l.close(); setTimeout(() => klanten.forEach(k => k.end(true)), 300); };
  return l;
}
// Bij de gast: rechtstreeks en omweg samen, wie het eerst open is wint.
class Dubbel extends Basis {
  constructor(peer, id, o) {
    super(); this.open = false; this.weg = false; this.peer = id; const echt = this.echt = peer.p.connect(id, o), om = this.om = omweg(id);
    if (echt) echt.on('open', () => this._wint(echt, om)); om.on('open', () => this._wint(om, echt)); setTimeout(() => { if (!this.open && !this.weg) om.start(); }, WACHT);
    setTimeout(() => { if (!this.open) this.close(); }, 20000);
  }
  _wint(x, ander) {
    if (this.open || this.weg) { try { x.close(); } catch (e) {} return; }
    this.open = true; this.via = x === this.om ? 'omweg' : 'rechtstreeks'; this.c = x; x.on('data', d => this._e('data', d)); x.on('close', () => this._dicht());
    if (ander === this.om) this.om.stop(); else if (ander) try { ander.close(); } catch (e) {} this._e('open');
  }
  _dicht() { if (!this.open) return; this.open = false; this.om.stop(); this._e('close'); }
  send(d) { if (this.open) this.c.send(d); }
  close() { this.weg = true; try { this.echt && this.echt.close(); } catch (e) {} this.om.stop(); this._dicht(); }
}
window.Peer = class extends Basis {
  constructor(id) {
    super(); this.destroyed = false; this.disconnected = false; this.id = id; const p = this.p = id ? new Echt(id) : new Echt(); let eerst = true;
    p.on('open', i => { this.id = i; this.disconnected = false; if (id && eerst) this.stil = luister(id, this); eerst = false; this._e('open', i); });
    p.on('connection', c => this._e('connection', c)); p.on('error', e => this._e('error', e)); p.on('disconnected', () => { this.disconnected = true; this._e('disconnected'); });
    if (!id) laad().catch(() => {});
  }
  connect(id, o) { return new Dubbel(this, id, o); }
  reconnect() { this.p.reconnect(); }
  destroy() { this.destroyed = true; if (this.stil) this.stil(); this.p.destroy(); }
};
})();
