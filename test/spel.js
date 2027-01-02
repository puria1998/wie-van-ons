/* De nieuwere spellen: Op dezelfde golf, Bluffen, Doorgeefspel en Vieze Vijf. Staan op de website en, zonder Vieze Vijf, in de TestFlight-app (map nieuw/).
   De telefoon van de host bewaart het spel en stuurt iedere speler alleen wat die mag zien (PeerJS, net als Krabbel). */
(() => {
'use strict';
const AV = window.KrabbelAvatar, D = window.SPEL_DATA;
const app = document.getElementById('app'), errEl = document.getElementById('err'), logo = document.getElementById('logo');
const opslag = s => ({ get(k) { try { return s().getItem(k); } catch (e) { return null; } }, set(k, v) { try { v == null ? s().removeItem(k) : s().setItem(k, v); } catch (e) {} } });
const ls = opslag(() => localStorage), ss = opslag(() => sessionStorage);
const APP = !!window.WVO_APP, WEB = 'https://puria1998.github.io/wie-van-ons/test/';
const plug = n => (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins[n]) || null;
const VRAAG = new URLSearchParams(location.search); // vanaf het beginscherm van de app: ?go=new&spel=golf of ?join=CODE
const js = t => { try { return JSON.parse(t); } catch (e) { return null; } };
const h = (t, x, c, ...k) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; e.append(...k.filter(Boolean)); return e; };
const btn = (x, fn, c, dis) => { const b = h('button', x, 'btn ' + (c || '')); b.disabled = !!dis; b.onclick = fn; return b; };
const mini = (x, fn) => { const b = h('button', x, 'mini'); b.onclick = fn; return b; };
const card = (c, ...k) => h('div', null, 'card ' + (c || ''), ...k);
const mut = x => h('p', x, 'mut');
const nu = () => Date.now();
const r = n => Math.floor(Math.random() * n);
const rid = () => Math.random().toString(36).slice(2, 10);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = r(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const say = m => { errEl.textContent = m || ''; };
const lijst = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' en ' + a[a.length - 1];
const klem = (v, a, b) => Math.max(a, Math.min(b, v));
function avEl(av, size, tag) {
  const s = h(tag || 'span', null, 'av'); s.style.width = s.style.height = size + 'px';
  s.innerHTML = AV.svg(AV.sanitize(av) || [0, 1, 0, 0, 0, 0, 0, 0, 0]); return s;
}
function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = h('div', null, 'confetti'), cols = ['#EF4B2A', '#FFC531', '#3FA7F5', '#22C39B', '#8C6CF2', '#FF7EB9'];
  for (let i = 0; i < 26; i++) { const c = h('i'); c.style.cssText = `left:${Math.random() * 100}vw;background:${cols[i % 6]};animation-delay:${Math.random() * .35}s;animation-duration:${1 + Math.random() * .7}s`; box.append(c); }
  document.body.append(box); setTimeout(() => box.remove(), 2300);
}

// ---------- Tekst controleren ----------
const kaal = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const kern = s => kaal(s).trim().replace(/^(een|de|het)\s+/, '').replace(/[^a-z0-9]/g, '');
function lev(a, b) {
  let p = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
  return p[b.length];
}
const lijkt = (a, b) => { a = kern(a); b = kern(b); return a === b || (b.length >= 6 && lev(a, b) <= 1); };
const BAD = new Set(['kanker', 'kk', 'kkr', 'tering', 'tyfus', 'tiefus', 'kutwijf', 'hoer', 'hoeren', 'nigger', 'nigga', 'neger', 'negers', 'flikker', 'flikkers', 'mongool', 'nazi', 'hitler', 'pedo', 'kinderlokker']);
const rude = s => kaal(s).split(/[^a-z0-9]+/).some(w => BAD.has(w) || /kanker|nigge|kinderlokker/.test(w));
const clean = s => String(s).replace(/\S+/g, w => rude(w) ? '*'.repeat(Math.min(w.length, 6)) : w);
const net = (v, n) => clean(String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n));
function opmaak(v) { // alle antwoorden zien er hetzelfde uit, anders verraad je jezelf met hoofdletters of een punt
  v = net(v, 60).replace(/[.!?,;]+$/, '').trim();
  if (v.length > 3 && v === v.toUpperCase()) v = v.toLowerCase();
  return v.charAt(0).toUpperCase() + v.slice(1);
}

// ---------- De spellen ----------
const SP = {
  golf: { naam: 'Op dezelfde golf', sub: 'Eén hint, waar zit het?', min: 2, uitleg: 'Eén speler ziet een doel op een schaal, bijvoorbeeld van koud naar heet, en geeft één hint. De rest zet zijn schuifje waar het volgens hen zit. In de roos is 4 punten, dichtbij 3 en in de buurt 2. De hint-gever krijgt het gemiddelde van de groep.' },
  bluf: { naam: 'Bluffen', sub: 'Verzin iets en lieg overtuigend', min: 2, uitleg: 'Je krijgt een raar weetje. Iedereen verzint een nep-antwoord dat echt klinkt. Daarna kies je welk antwoord volgens jou echt is. Goed is 2 punten, en je krijgt 1 punt voor elke speler die in jouw antwoord trapt.' },
  door: { naam: 'Doorgeefspel', sub: 'Eén zin gaat rond en ontspoort', min: 3, uitleg: 'Iedereen schrijft een gekke zin en geeft hem door. De volgende tekent hem, die daarna raadt wat het is, en zo verder. Aan het eind zie je hoe elke zin ontspoorde en stem je op de beste.' },
  vijf: { naam: 'Vieze Vijf', sub: 'Voorspel elkaars top 5, 18+', min: 2, uitleg: 'Eén speler krijgt een vraag met vijf antwoorden en zet ze op volgorde. De rest voorspelt tegelijk die volgorde. Plek 1 goed is 5 punten, plek 2 is 4, en zo verder tot 1 punt voor plek 5. Elke vraag mag je overslaan, zonder uitleg en zonder straf. Alleen voor 18 jaar en ouder.' }
};
if (!D.vijf) delete SP.vijf; // de 18+ vragen (vijf.js) zitten niet in de app
/* Onderwerpen van Vieze Vijf; PIKANT zijn de onderwerpen die vooral over seks en liefde gaan. */
const SOORT = { seks: 'Seks en fantasieën', taboe: 'Fetisjen en taboes', ex: 'Exen en vreemdgaan', nacht: 'Onenightstands', crush: 'Geheime crushes', fout: 'Foute dilemma’s', geld: 'Geld en moraal', dronk: 'Dronken acties', gene: 'Gênant', ego: 'Jaloezie en ego', biecht: 'Bekentenissen', zwart: 'Zwarte humor', vriend: 'Vriendschap', bizar: 'Bizar' };
const PIKANT = ['seks', 'taboe', 'ex', 'nacht', 'crush'];
const CFG = { golf: { n: 1, t: 45 }, bluf: { n: 5, t: 75 }, door: { t: 60 }, vijf: { n: 2, t: 90, m: 'alles' } };
let S = null; // het hele spel, alleen op de telefoon van de host
const P = id => S.players.find(p => p.id === id);
const aan = id => { const p = P(id); return !!p && !p.off; };
const wie = () => S.players.filter(p => !p.off).map(p => p.id);
function fase(f, sec) { S.fase = f; S.n++; S.dur = sec || 0; S.deadline = sec ? nu() + sec * 1000 : 0; }
function pak(k, mag) { // steeds een nieuwe vraag of schaal, ook over meerdere spellen heen
  const alle = D[k].map((_, i) => i).filter(i => !mag || mag(D[k][i]));
  let vrij = alle.filter(i => !S.op[k].includes(i));
  if (!vrij.length) { S.op[k] = S.op[k].filter(i => !alle.includes(i)); vrij = alle; }
  const i = vrij[r(vrij.length)]; S.op[k].push(i); ls.set('wvotest_op', JSON.stringify(S.op)); return i;
}
function titels(T, rest) { // T: [titel, uitleg, waarden per speler]
  const got = {};
  T.forEach(([t, d, w]) => {
    const ids = Object.keys(w).filter(id => w[id] != null); if (ids.length < 2) return;
    const v = ids.map(id => w[id]); if (Math.max(...v) === Math.min(...v)) return;
    const best = ids.filter(id => !got[id]).sort((a, b) => w[b] - w[a])[0];
    if (best && w[best] > Math.min(...v)) got[best] = { t, d };
  });
  S.players.forEach(p => { if (!got[p.id]) got[p.id] = rest; }); return got;
}
const per = (st, f) => Object.fromEntries(Object.entries(st).map(([id, s]) => [id, f(s)]));
const gem = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
const min0 = v => v == null ? null : -v;

const G = {
  golf: {
    start() { let o = []; for (let i = 0; i < S.cfg.golf.n; i++) o = o.concat(shuffle(wie())); S.g = { r: -1, orde: o, st: {} }; this.volgende(); },
    volgende(note) {
      const g = S.g; do g.r++; while (g.r < g.orde.length && !aan(g.orde[g.r]));
      if (g.r >= g.orde.length) return this.eind();
      Object.assign(g, { gever: g.orde[g.r], act: wie(), hint: null, zet: {}, pt: null, ruil: 2, note: note || '' }); this.schaal(); fase('hint', 90);
    },
    schaal() { S.g.sch = pak('golf'); S.g.doel = 6 + r(89); },
    raders() { return S.g.act.filter(id => id !== S.g.gever && P(id)); },
    act(id, a) {
      const g = S.g;
      if (S.fase === 'hint' && id === g.gever) {
        if (a.k === 'ruil' && g.ruil > 0) { g.ruil--; this.schaal(); S.n++; }
        if (a.k === 'hint') { const v = net(a.v, 60); if (!v) return 'Vul eerst een hint in.'; g.hint = v; g.note = ''; fase('schuif', S.cfg.golf.t); }
      } else if (S.fase === 'schuif' && a.k === 'zet' && this.raders().includes(id) && Number.isFinite(a.v)) { g.zet[id] = klem(Math.round(a.v), 0, 100); this.check(); }
      else if (S.fase === 'onthul' && a.k === 'door' && id === S.host) this.volgende();
    },
    check() { if (S.fase === 'schuif' && this.raders().every(id => S.g.zet[id] != null || !aan(id))) this.onthul(); },
    tijd() { if (S.fase === 'hint') this.volgende(P(S.g.gever).name + ' had geen hint op tijd.'); else if (S.fase === 'schuif') this.onthul(); },
    onthul() {
      const g = S.g, pt = {}, st = id => g.st[id] = g.st[id] || { d: [], h: [] };
      for (const id in g.zet) { const d = Math.abs(g.zet[id] - g.doel); pt[id] = d <= 4 ? 4 : d <= 9 ? 3 : d <= 15 ? 2 : 0; st(id).d.push(d); }
      const m = gem(Object.values(pt)); if (m != null) { st(g.gever).h.push(m); pt[g.gever] = Math.round(m); }
      for (const id in pt) if (P(id)) P(id).score += pt[id];
      g.pt = pt; fase('onthul');
    },
    eind() {
      const st = S.g.st, d = per(st, s => gem(s.d)), hi = per(st, s => gem(s.h));
      S.uit = titels([
        ['Gedachtenlezer', 'Zat gemiddeld het dichtst bij het doel. Een beetje eng.', per(d, min0)],
        ['Superzender', 'Gaf hints die de hele groep snapte.', hi],
        ['Eigen frequentie', 'Zat op een heel andere golf dan de rest.', d],
        ['Ruis op de lijn', 'Met deze hints kon niemand iets.', per(hi, min0)]], { t: 'Meedrijver', d: 'Dobberde rustig mee.' });
      fase('eind');
    },
    klaar(id) { const g = S.g; return S.fase === 'hint' ? id !== g.gever : g.zet[id] != null || id === g.gever || !g.act.includes(id); },
    view(id) {
      const g = S.g, o = S.fase === 'onthul';
      return { ronde: g.r + 1, van: g.orde.length, gever: g.gever, sch: D.golf[g.sch], hint: g.hint, note: g.note, ruil: g.ruil, act: g.act, doel: o || id === g.gever ? g.doel : null, zet: o ? g.zet : null, mijn: g.zet[id], pt: g.pt };
    },
    bot(id) {
      const g = S.g, [L, R] = D.golf[g.sch], d = g.doel;
      if (S.fase === 'hint' && id === g.gever) { const a = Math.abs(d - 50), k = d < 50 ? L : R; return { k: 'hint', v: a < 6 ? 'precies ertussenin' : (a < 18 ? 'een beetje ' : a < 34 ? 'best wel ' : 'heel erg ') + k }; }
      if (S.fase === 'schuif' && id !== g.gever && g.act.includes(id) && g.zet[id] == null) return { k: 'zet', v: klem(d + Math.round((Math.random() + Math.random() - 1) * 34), 0, 100) };
    }
  },
  bluf: {
    start() { S.g = { r: 0, st: {} }; this.volgende(); },
    volgende() {
      const g = S.g; if (g.r >= S.cfg.bluf.n) return this.eind();
      g.r++; Object.assign(g, { q: pak('bluf'), nep: {}, opt: null, kies: {}, pt: null, act: wie() }); fase('verzin', S.cfg.bluf.t);
    },
    echt(v) { const q = D.bluf[S.g.q], a = kern(v); return [q[1], ...q[2]].some(x => lijkt(v, x) || (kern(x).length >= 5 && a.includes(kern(x)))); },
    act(id, a) {
      const g = S.g;
      if (S.fase === 'verzin' && a.k === 'nep' && g.act.includes(id)) {
        const v = opmaak(a.v); if (!kern(v)) return 'Vul eerst iets in.';
        if (this.echt(v)) return 'Dat is toevallig het echte antwoord! Verzin iets anders.';
        if (Object.keys(g.nep).some(x => x !== id && lijkt(v, g.nep[x]))) return 'Iemand anders had dat ook al. Verzin iets anders.';
        g.nep[id] = v; this.check();
      } else if (S.fase === 'kies' && a.k === 'kies' && g.act.includes(id) && g.opt[a.v]) {
        if (g.opt[a.v].by === id) return 'Je eigen antwoord kun je niet kiezen.';
        g.kies[id] = a.v; this.check();
      } else if (S.fase === 'onthul' && a.k === 'door' && id === S.host) this.volgende();
    },
    check() {
      const g = S.g, af = o => g.act.every(id => o[id] != null || !aan(id));
      if (S.fase === 'verzin' && af(g.nep)) this.kiezen(); else if (S.fase === 'kies' && af(g.kies)) this.onthul();
    },
    tijd() { if (S.fase === 'verzin') this.kiezen(); else if (S.fase === 'kies') this.onthul(); },
    kiezen() {
      const g = S.g, q = D.bluf[g.q], o = [{ t: q[1], by: 'echt' }];
      for (const id in g.nep) o.push({ t: g.nep[id], by: id });
      q[3].forEach(t => { if (o.length < 4 && !o.some(x => lijkt(x.t, t))) o.push({ t, by: 'spel' }); });
      g.opt = shuffle(o); fase('kies', 45);
    },
    onthul() {
      const g = S.g, pt = {}, st = id => g.st[id] = g.st[id] || { goed: 0, beet: 0 };
      g.act.forEach(id => { st(id); pt[id] = 0; });
      for (const id in g.kies) { const by = g.opt[g.kies[id]].by; if (by === 'echt') { pt[id] += 2; st(id).goed++; } else if (by !== 'spel') { pt[by] = (pt[by] || 0) + 1; st(by).beet++; } }
      for (const id in pt) if (P(id)) P(id).score += pt[id];
      g.pt = pt; fase('onthul');
    },
    eind() {
      const goed = per(S.g.st, s => s.goed), beet = per(S.g.st, s => s.beet);
      S.uit = titels([
        ['Meesterleugenaar', 'Praat iedereen om, ook als het nergens op slaat.', beet],
        ['Leugendetector', 'Prikte overal doorheen.', goed],
        ['Goedgelovig', 'Trapte er met open ogen in.', per(goed, min0)],
        ['Slechte leugenaar', 'Niemand geloofde er een woord van.', per(beet, min0)]], { t: 'Pokerface', d: 'Je weet het nooit met deze.' });
      fase('eind');
    },
    klaar(id) { const g = S.g; return !g.act.includes(id) || (S.fase === 'verzin' ? g.nep : g.kies)[id] != null; },
    view(id) {
      const g = S.g, q = D.bluf[g.q], o = S.fase === 'onthul';
      return { ronde: g.r, van: S.cfg.bluf.n, q: q[0], act: g.act, mijn: g.nep[id], kies: o ? g.kies : g.kies[id], opt: g.opt && S.fase !== 'verzin' ? g.opt.map(x => o ? x : { t: x.t, ik: x.by === id }) : null, uitleg: o ? q[4] : null, pt: g.pt };
    },
    bot(id) {
      const g = S.g; if (!g.act.includes(id)) return;
      if (S.fase === 'verzin' && g.nep[id] == null) { const v = D.bluf[g.q][3].find(t => !Object.values(g.nep).some(x => lijkt(x, t))); return { k: 'nep', v: v || D.bluf[r(D.bluf.length)][3][r(2)] }; }
      if (S.fase === 'kies' && g.kies[id] == null) { const o = g.opt.map((x, i) => i).filter(i => g.opt[i].by !== id), e = g.opt.findIndex(x => x.by === 'echt'); return { k: 'kies', v: Math.random() < .35 ? e : o[r(o.length)] }; }
    }
  },
  door: {
    start() { const act = shuffle(wie()); S.nr = (S.nr || 0) + 1; S.g = { act, s: -1, van: Math.min(act.length, 8), kt: act.map(() => []), dr: {}, in: {}, c: 0, i: 0, stem: {} }; this.volgende(); },
    soort() { return S.g.s === 0 ? 'schrijf' : S.g.s % 2 ? 'teken' : 'raad'; },
    keten(id) { const g = S.g, n = g.act.length; return ((g.act.indexOf(id) - g.s) % n + n) % n; },
    volgende() { const g = S.g; g.s++; g.in = {}; if (g.s >= g.van) fase('toon'); else fase('stap', S.cfg.door.t); },
    zet(id, item) { const g = S.g; g.kt[this.keten(id)][g.s] = { by: id, ...item }; g.in[id] = 1; },
    teken(id, v) { const g = S.g, d = `d${S.nr}_${this.keten(id)}_${g.s}`; g.dr[d] = schoon(v); this.zet(id, { d }); },
    act(id, a) {
      const g = S.g, mee = g.act.includes(id);
      if (S.fase === 'stap' && a.k === 'stap' && mee && a.s === g.s && !g.in[id]) {
        if (this.soort() === 'teken') this.teken(id, a.v);
        else { const z = net(a.v, 90); if (!z) return 'Vul eerst iets in.'; this.zet(id, { z }); }
        this.check();
      } else if (S.fase === 'toon' && a.k === 'verder' && a.c === g.c && a.i === g.i && (id === S.host || id === g.act[g.c])) {
        if (g.i < g.kt[g.c].length - 1) g.i++; else if (g.c < g.act.length - 1) { g.c++; g.i = 0; } else fase('stem', 90);
      } else if (S.fase === 'stem' && a.k === 'stem' && mee && g.act[a.a] && g.act[a.a] !== id) {
        const w = this.wending().find(x => x.id === a.b); if (!w || w.by === id) return; g.stem[id] = { a: a.a, b: a.b }; this.check();
      }
    },
    check() {
      const g = S.g, af = o => g.act.every(id => o[id] || !aan(id));
      if (S.fase === 'stap' && af(g.in)) { this.vul(); this.volgende(); } else if (S.fase === 'stem' && af(g.stem)) this.eind();
    },
    vul() { S.g.act.filter(id => !S.g.in[id]).forEach(id => { const k = this.soort(); if (k === 'teken') this.teken(id, []); else this.zet(id, { z: k === 'schrijf' ? D.zin[r(D.zin.length)] : 'Geen idee', auto: 1 }); }); },
    tijd() { if (S.fase === 'stap') { this.vul(); this.volgende(); } else if (S.fase === 'stem') this.eind(); },
    wending() { const o = []; S.g.kt.forEach((k, c) => { for (let s = 2; s < k.length; s += 2) o.push({ id: c + '_' + s, van: k[s - 2].z, naar: k[s].z, d: k[s - 1].d, by: k[s].by }); }); return o; },
    eind() {
      const tel = k => { const t = {}; Object.values(S.g.stem).forEach(x => { t[x[k]] = (t[x[k]] || 0) + 1; }); return Object.entries(t).sort((a, b) => b[1] - a[1])[0] || null; };
      S.uit = { a: tel('a'), b: tel('b') }; fase('eind');
    },
    klaar(id) { const g = S.g; return !g.act.includes(id) || !!(S.fase === 'stap' ? g.in : g.stem)[id]; },
    view(id) {
      const g = S.g, f = S.fase, x = { act: g.act, van: g.van };
      if (f === 'stap') { const mee = g.act.includes(id), v = mee && g.s ? g.kt[this.keten(id)][g.s - 1] : null; Object.assign(x, { s: g.s, soort: this.soort(), vorig: v && { z: v.z, d: v.d } }); }
      if (f === 'toon') Object.assign(x, { c: g.c, i: g.i, eig: g.act[g.c], kt: g.kt[g.c].slice(0, g.i + 1), last: g.i >= g.kt[g.c].length - 1, slot: g.c >= g.act.length - 1 });
      if (f === 'stem') Object.assign(x, { kt: g.kt.map(k => [k[0], k[k.length - 1].z ? k[k.length - 1] : k[k.length - 2]]), w: this.wending() });
      if (f === 'eind') Object.assign(x, { kt: g.kt, w: this.wending() });
      return x;
    },
    bot(id) {
      const g = S.g; if (!g.act.includes(id)) return;
      if (S.fase === 'stap' && !g.in[id]) return { k: 'stap', s: g.s, v: this.soort() === 'teken' ? krabbels[r(krabbels.length)]() : D.zin[r(D.zin.length)] };
      if (S.fase === 'stem' && !g.stem[id]) { const k = g.act.map((_, i) => i).filter(i => g.act[i] !== id), w = this.wending().filter(x => x.by !== id); return w.length ? { k: 'stem', a: k[r(k.length)], b: w[r(w.length)].id } : null; }
    }
  },
  vijf: {
    start() { S.g = { b: 0, rd: 0, orde: [], rij: [], st: {} }; this.volgende(); },
    volgende(note) {
      const g = S.g;
      do { // iedereen komt elke ronde één keer aan de beurt; wie later binnenkomt, sluit achteraan
        if (!g.rij.length) { if (g.rd >= S.cfg.vijf.n) return this.eind(); g.rd++; if (!g.orde.length) g.orde = shuffle(wie()); g.orde.push(...wie().filter(id => !g.orde.includes(id))); g.rij = g.orde.slice(); }
        g.wie = g.rij.shift();
      } while (!aan(g.wie) && wie().length);
      g.b++; g.note = note || ''; this.vraag();
    },
    vraag() {
      const m = S.cfg.vijf.m; Object.assign(S.g, { q: pak('vijf', q => m === 'alles' || (m === 'pikant') === PIKANT.includes(q[0])), rk: {}, pas: {}, act: wie(), pt: null }); fase('rang', S.cfg.vijf.t);
    },
    act(id, a) {
      const g = S.g;
      if (S.fase === 'rang' && g.act.includes(id) && a.b === g.b && a.q === g.q && !g.rk[id] && !g.pas[id]) {
        if (a.k === 'rang' && Array.isArray(a.v) && a.v.length === 5 && [0, 1, 2, 3, 4].every(i => a.v.includes(i))) { g.rk[id] = a.v.slice(); this.check(); }
        else if (a.k === 'pas') { if (id === g.wie) { g.note = 'Die slaan we over. Nieuwe vraag!'; this.vraag(); } else { g.pas[id] = 1; this.check(); } }
      } else if (S.fase === 'onthul' && a.k === 'door' && id === S.host) this.volgende();
    },
    check() {
      const g = S.g; if (S.fase !== 'rang' || !g.rk[g.wie]) return; // is diegene even weg, dan wachten we tot de tijd om is
      if (g.act.every(id => g.rk[id] || g.pas[id] || !aan(id))) this.onthul();
    },
    tijd() { if (S.fase !== 'rang') return; if (S.g.rk[S.g.wie]) this.onthul(); else this.volgende(P(S.g.wie).name + ' was niet op tijd klaar. Door naar de volgende.'); },
    onthul() {
      const g = S.g, echt = g.rk[g.wie], st = id => g.st[id] = g.st[id] || { k: [], b: [] }; g.pt = {};
      for (const id in g.rk) if (id !== g.wie) { const n = echt.reduce((s, o, i) => s + (g.rk[id][i] === o ? 5 - i : 0), 0); g.pt[id] = n; if (P(id)) P(id).score += n; st(id).k.push(n); st(g.wie).b.push(n); }
      fase('onthul');
    },
    eind() {
      const k = per(S.g.st, s => gem(s.k)), b = per(S.g.st, s => gem(s.b));
      S.uit = titels([
        ['Kent jullie te goed', 'Weet precies wat jullie bezighoudt. Een beetje verontrustend.', k],
        ['Dubbelleven', 'Niemand zag deze antwoorden aankomen. Wat verzwijg je nog meer?', per(b, min0)],
        ['Open boek', 'Iedereen wist allang wat jij zou kiezen.', b],
        ['Mensenkennis: nul', 'Kent deze groep al jaren. Zou je niet zeggen.', per(k, min0)]], { t: 'Braverik', d: 'Of gewoon heel goed in geheimen bewaren.' });
      fase('eind');
    },
    klaar(id) { const g = S.g; return !g.act.includes(id) || !!(g.rk[id] || g.pas[id]); },
    view(id) {
      const g = S.g, q = D.vijf[g.q], o = S.fase === 'onthul';
      return { ronde: g.b, van: g.b + g.rij.filter(aan).length + (S.cfg.vijf.n - g.rd) * wie().length, wie: g.wie, b: g.b, qi: g.q, soort: SOORT[q[0]], q: q[1], opt: q.slice(2), note: g.note, act: g.act, mijn: g.rk[id] || null, pas: !!g.pas[id], rk: o ? g.rk : null, pt: g.pt };
    },
    bot(id) { const g = S.g; if (S.fase === 'rang' && g.act.includes(id) && !g.rk[id] && !g.pas[id]) return { k: 'rang', b: g.b, q: g.q, v: shuffle([0, 1, 2, 3, 4]) }; }
  }
};

// ---------- Tekeningen: lijst van [kleur, dikte, [x,y,x,y,…]] op een vel van 800 bij 600 ----------
const W = 800, H = 600, KLEUR = ['#1D1B1A', '#EF4B2A', '#FF8A1F', '#FFC531', '#22C39B', '#3FA7F5', '#8C6CF2', '#FF7EB9', '#8A5A3B'], MAXP = 9000;
function schoon(v) {
  if (!Array.isArray(v)) return []; let n = 0;
  return v.slice(0, 600).filter(s => Array.isArray(s) && /^#[0-9a-f]{6}$/i.test(s[0]) && s[1] > 0 && s[1] <= 40 && Array.isArray(s[2]) && s[2].length > 1)
    .map(s => [s[0], +s[1], s[2].map(x => klem(Math.round(+x) || 0, -20, 820))]).filter(s => (n += s[2].length / 2) <= MAXP * 1.2);
}
function lijn(cx, [c, w, p]) {
  cx.lineCap = cx.lineJoin = 'round'; cx.strokeStyle = c; cx.lineWidth = w; cx.beginPath(); cx.moveTo(p[0], p[1]);
  if (p.length < 4) cx.lineTo(p[0] + .01, p[1]); for (let i = 2; i < p.length; i += 2) cx.lineTo(p[i], p[i + 1]); cx.stroke();
}
function schilder(cv, st, k) { cv.width = W * k; cv.height = H * k; const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.scale(k, k); st.forEach(s => lijn(cx, s)); }
function tekEl(id, k) { const cv = h('canvas'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Tekening'); schilder(cv, DR[id] || [], k || 1); return cv; }
const rond = (x, y, a, b, c, w) => { const p = []; for (let i = 0; i <= 28; i++) p.push(Math.round(x + a * Math.cos(i * .2244) + r(5)), Math.round(y + b * Math.sin(i * .2244) + r(5))); return [c || KLEUR[0], w || 8, p]; };
const ln = (p, c, w) => [c || KLEUR[0], w || 8, p];
const krabbels = [ // tekeningen van de testspelers
  () => [ln([220, 480, 220, 260, 580, 260, 580, 480, 220, 480]), ln([200, 270, 400, 110, 600, 270], KLEUR[1], 12), ln([360, 480, 360, 370, 440, 370, 440, 480], KLEUR[8]), rond(690, 90, 45, 45, KLEUR[3], 14)],
  () => [rond(400, 300, 170, 170), rond(340, 250, 14, 18), rond(460, 250, 14, 18), ln([310, 350, 350, 400, 400, 415, 450, 400, 490, 350], KLEUR[1], 10)],
  () => [rond(380, 330, 150, 80), rond(560, 240, 60, 55), ln([530, 195, 520, 140, 565, 188]), ln([590, 195, 610, 140, 615, 215]), ln([290, 395, 280, 490]), ln([350, 408, 345, 495]), ln([430, 405, 440, 495]), ln([480, 390, 495, 485]), ln([232, 310, 160, 230, 175, 190], KLEUR[8])],
  () => [rond(400, 150, 55, 55), ln([400, 205, 400, 370]), ln([400, 250, 290, 200]), ln([400, 250, 510, 310]), ln([400, 370, 330, 500]), ln([400, 370, 470, 500]), ln([270, 520, 540, 520], KLEUR[5], 14)],
  () => [ln([160, 380, 200, 280, 330, 270, 390, 190, 540, 190, 600, 280, 680, 300, 690, 380, 160, 380], KLEUR[5], 10), rond(270, 390, 48, 48), rond(570, 390, 48, 48), ln([60, 445, 750, 445], KLEUR[4])],
  () => [rond(380, 300, 180, 95, KLEUR[2], 10), ln([555, 300, 680, 210, 680, 390, 555, 300], KLEUR[2], 10), rond(270, 275, 10, 10), rond(170, 180, 18, 18, KLEUR[5], 5), rond(130, 120, 26, 26, KLEUR[5], 5)]
];

// ---------- Verbinding ----------
const me = { id: ss.get('wvotest_id') || 'p' + rid(), k: ss.get('wvotest_k') || rid() + rid() };
ss.set('wvotest_id', me.id); ss.set('wvotest_k', me.k);
// Naam en avatar zijn dezelfde als in de andere spellen van Wie van ons?
let naam = ls.get('wvo-name') || ls.get('wvotest_naam') || ls.get('krabbel_name') || '';
let mijnAv = AV.load();
let isHost = false, code = null, peer = null, lijnen = {}, DR = {}, V = null, sch = null, klok = 0, plan = {}, hc = null, laatst = 0, probeer = 0, dicht = false, wake = null;
const PRE = 'wvotest-';
const nieuwePeer = id => new Promise((ok, nee) => {
  if (typeof Peer === 'undefined') return nee({ type: 'nopeerjs' });
  const p = id ? new Peer(id) : new Peer(); p.on('open', () => ok(p)); p.on('error', nee);
  p.on('disconnected', () => { if (!dicht) setTimeout(() => { try { p.reconnect(); } catch (e) {} }, 800); });
});
async function wakker() { try { if (navigator.wakeLock && document.visibilityState === 'visible') wake = await navigator.wakeLock.request('screen'); } catch (e) {} }
const foutTekst = e => !e ? 'Dat lukte niet.' : e.type === 'peer-unavailable' || e.type === 'timeout' ? 'Kamer niet gevonden, of de host heeft de pagina gesloten.' : e.type === 'nopeerjs' || e.type === 'network' ? 'Geen verbinding. Controleer je internet en probeer het opnieuw.' : 'Dat lukte niet: ' + (e.type || e.message || e);

// Host
function naar(id, m) { if (id === me.id) { if (m.t === 'e') say(m.m); return; } const c = lijnen[id]; if (c && c.open) try { c.send(m); } catch (e) {} }
function kijk(id) {
  const g = S.fase === 'lobby' ? null : G[S.spel];
  return { code: S.code, host: S.host, ik: id, fase: S.fase, spel: S.spel, cfg: S.cfg, n: S.n, dur: S.dur, left: S.deadline ? S.deadline - nu() : null,
    players: S.players.map(p => ({ id: p.id, name: p.name, av: p.av, bot: p.bot, off: p.off, score: p.score, klaar: g && S.dur ? g.klaar(p.id) : undefined })),
    x: g ? g.view(id) : null, uit: S.fase === 'eind' ? S.uit : null };
}
const refs = v => v.spel === 'door' && v.x ? [...new Set(JSON.stringify(v.x).match(/d\d+_\d+_\d+/g) || [])] : [];
let bewaarT = 0;
function push() {
  S.players.forEach(p => {
    if (p.bot || p.id === me.id) return; const c = lijnen[p.id]; if (!c || !c.open) return;
    const v = kijk(p.id); refs(v).forEach(d => { if (!c.had[d] && S.g.dr[d]) { c.had[d] = 1; naar(p.id, { t: 'd', id: d, s: S.g.dr[d] }); } }); naar(p.id, { t: 'v', v });
  });
  if (S.spel === 'door' && S.g && S.g.dr) DR = S.g.dr;
  toon(kijk(me.id));
  if (!bewaarT) bewaarT = setTimeout(() => { bewaarT = 0; if (S) ss.set('wvotest_host', JSON.stringify({ S, at: nu() })); }, 800);
}
function doe(id, a) {
  if (!S || !a || !P(id)) return; const host = id === S.host, lob = S.fase === 'lobby'; let fout;
  if (a.k === 'ik') { const p = P(id), n = net(a.name, 16); if (n && !rude(n)) p.name = n; p.av = AV.sanitize(a.av) || p.av; }
  else if (a.k === 'spel') { if (host && lob && SP[a.v]) S.spel = a.v; }
  else if (a.k === 'cfg') { if (host && lob) S.cfg[S.spel][a.w] = a.v; }
  else if (a.k === 'bot') { if (host && lob && S.players.length < 12) { const n = ['Bot Bep', 'Bot Henk', 'Bot Sjaan', 'Bot Kees', 'Bot Truus', 'Bot Joop'].find(x => !S.players.some(p => p.name === x)); if (n) S.players.push({ id: 'b' + rid(), name: n, av: AV.random(), bot: 1, score: 0 }); } }
  else if (a.k === 'weg') { if (host && lob && a.id !== S.host) { naar(a.id, { t: 'k' }); S.weg.push(a.id); S.players = S.players.filter(p => p.id !== a.id); } }
  else if (a.k === 'start') { if (host && (lob || S.fase === 'eind')) { if (wie().length < SP[S.spel].min) fout = `Voor ${SP[S.spel].naam} heb je minstens ${SP[S.spel].min} spelers nodig.`; else { S.players.forEach(p => { p.score = 0; }); plan = {}; G[S.spel].start(); } } }
  else if (a.k === 'lobby') { if (host) { S.g = null; S.uit = null; fase('lobby'); } }
  else if (a.k === 'skip') { if (host && S.dur && a.n === S.n) G[S.spel].tijd(); }
  else if (!lob) fout = G[S.spel].act(id, a);
  if (fout) return naar(id, { t: 'e', m: fout });
  push();
}
function gast(conn) {
  conn.had = {};
  conn.on('data', m => {
    if (!m || !S) return;
    if (m.t === 'hi') {
      const id = String(m.id || '').slice(0, 20); if (!/^p[a-z0-9]+$/.test(id) || id === me.id) return;
      if (S.weg.includes(id)) { conn.send({ t: 'k' }); return; }
      if (S.sl[id] && S.sl[id] !== m.k) return;
      let p = P(id);
      if (!p) { if (S.players.length >= 12) { conn.send({ t: 'e', m: 'Deze kamer zit vol (12 spelers).' }); return; } p = { id, name: 'Speler', av: AV.random(), score: 0 }; S.players.push(p); }
      S.sl[id] = m.k; const oud = lijnen[id]; lijnen[id] = conn; conn.pid = id; if (oud && oud !== conn) try { oud.close(); } catch (e) {}
      p.off = false; p.gezien = nu(); if (!conn.open) conn.on('open', push); doe(id, { k: 'ik', name: m.name, av: m.av }); return;
    }
    const p = conn.pid && lijnen[conn.pid] === conn && P(conn.pid); if (!p) return;
    p.gezien = nu(); if (p.off) { p.off = false; push(); }
    if (m.t === 'p') conn.send({ t: 'p' }); else if (m.t === 'a') doe(conn.pid, m.a);
  });
  conn.on('close', () => { const p = conn.pid && lijnen[conn.pid] === conn && S && P(conn.pid); if (p) { delete lijnen[conn.pid]; afwezig(p); } });
}
function afwezig(p) { if (p.off) return; p.off = true; if (S.fase !== 'lobby') G[S.spel].check(); push(); }
function hostTik() {
  if (!S) return; const t = nu();
  S.players.filter(p => !p.bot && p.id !== me.id && !p.off && t - (p.gezien || 0) > 12000).forEach(afwezig);
  if (S.deadline && t > S.deadline + 2500) { G[S.spel].tijd(); push(); return; }
  if (S.fase === 'lobby' || S.fase === 'eind') return;
  for (const p of S.players.filter(x => x.bot)) {
    const a = G[S.spel].bot(p.id), k = p.id + S.n; if (!a) continue;
    if (!plan[k]) plan[k] = t + 1500 + r(4000); else if (t > plan[k]) { delete plan[k]; doe(p.id, a); return; }
  }
}
async function maak(oud, spel) {
  say('Verbinden…'); dicht = false;
  for (let i = 0; i < (oud ? 8 : 6) && !isHost; i++) {
    code = oud ? oud.code : Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPRSTUVWXYZ'[r(23)]).join('');
    try { peer = await nieuwePeer(PRE + code); isHost = true; } catch (e) { if (e.type !== 'unavailable-id') throw e; if (oud) await new Promise(f => setTimeout(f, 1500)); }
  }
  if (!isHost) { say('Kamer maken lukte niet. Probeer het nog eens.'); return; }
  peer.on('connection', gast);
  const op = js(ls.get('wvotest_op')) || {};
  S = oud || { code, host: me.id, fase: 'lobby', n: 1, dur: 0, deadline: 0, spel: SP[spel] ? spel : 'golf', cfg: JSON.parse(JSON.stringify(CFG)), op: { golf: op.golf || [], bluf: op.bluf || [], vijf: op.vijf || [] }, weg: [], sl: {}, g: null, uit: null, players: [{ id: me.id, name: naam, av: mijnAv, score: 0 }] };
  for (const k in CFG) S.cfg[k] = S.cfg[k] || { ...CFG[k] }; S.op.vijf = S.op.vijf || []; // kamer van vóór Vieze Vijf
  if (oud) { S.players.forEach(p => { p.gezien = nu(); }); if (S.deadline) S.deadline = nu() + 20000; }
  say(''); wakker(); push();
}

// Gast
async function meedoen(c) {
  c = String(c || '').trim().toUpperCase(); if (!/^[A-Z]{4}$/.test(c)) { say('Vul de code van 4 letters in.'); return; }
  say('Verbinden…'); dicht = false; code = c; probeer = 0; await bel(); ss.set('wvotest_kamer', c); say(''); wakker();
}
let belt = null;
function bel() {
  return belt = belt || (async () => {
    if (!peer || peer.destroyed || peer.disconnected) { if (peer) try { peer.destroy(); } catch (e) {} peer = await nieuwePeer(); }
    const c = peer.connect(PRE + code, { reliable: true });
    await new Promise((ok, nee) => { c.on('open', ok); peer.on('error', nee); setTimeout(() => nee({ type: 'timeout' }), 10000); });
    const oud = hc; hc = c; laatst = nu(); if (oud) try { oud.close(); } catch (e) {}
    c.on('data', m => {
      if (hc !== c || !m) return; laatst = nu();
      if (m.t === 'v') { probeer = 0; toon(m.v); } else if (m.t === 'd') DR[m.id] = m.s; else if (m.t === 'e') say(m.m);
      else if (m.t === 'k') { stop(); app.replaceChildren(card('tomato', h('h2', 'Je bent uit de kamer gehaald'), mut('De host heeft je verwijderd.'), btn('Terug naar start', thuis, 'alt'))); }
    });
    c.on('close', () => { if (hc === c) opnieuw(); });
    c.send({ t: 'hi', id: me.id, k: me.k, name: naam, av: mijnAv });
  })().finally(() => { belt = null; });
}
let opT = 0;
function opnieuw() { // verbinding kwijt (telefoon op slot, even geen bereik): vanzelf weer aansluiten
  if (dicht || isHost || !code || opT || belt) return;
  if (++probeer > 90) { say('De host is weg. Vraag om een nieuwe kamercode.'); stop(); start(); return; }
  say('Verbinding kwijt, opnieuw verbinden…');
  opT = setTimeout(() => { opT = 0; bel().then(() => say('')).catch(() => opnieuw()); }, probeer < 2 ? 200 : 2000);
}
function stop() { dicht = true; code = null; V = null; sch = null; S = null; isHost = false; ss.set('wvotest_kamer', null); ss.set('wvotest_host', null); try { peer && peer.destroy(); } catch (e) {} peer = null; hc = null; lijnen = {}; }
const stuur = a => { say(''); if (isHost) doe(me.id, a); else if (hc && hc.open) hc.send({ t: 'a', a }); else opnieuw(); };
setInterval(() => { if (isHost) hostTik(); }, 500);
setInterval(() => { if (!isHost && hc && !dicht) { if (hc.open) try { hc.send(V ? { t: 'p' } : { t: 'hi', id: me.id, k: me.k, name: naam, av: mijnAv }); } catch (e) {} if (nu() - laatst > 11000) opnieuw(); } }, 3000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible' || !code) return; wakker(); if (!isHost && hc && (!hc.open || nu() - laatst > 7000)) opnieuw(); });

// ---------- Schermen ----------
const pl = id => V.players.find(p => p.id === id) || { name: 'Iemand', av: null };
const nm = id => pl(id).name;
const ikHost = () => V.host === V.ik;
const mee = () => !V.x.act || V.x.act.includes(V.ik);
function kop() {
  const t = h('div', null, 'top'), c = h('span', null, 'chip', avEl(pl(V.ik).av, 26), h('span', 'Kamer ' + V.code)); t.append(c);
  const k = [t]; if (V.dur) { t.append(h('span', '', 'timer')); k.push(h('div', null, 'bar', h('i'))); } return k;
}
function tik() {
  const t = app.querySelector('.timer'); if (!V || !V.dur || !t) return;
  const s = Math.max(0, (klok - nu()) / 1000), laag = s <= 10, b = app.querySelector('.bar');
  t.textContent = Math.ceil(s) + 's'; t.classList.toggle('low', laag); b.classList.toggle('low', laag); b.firstChild.style.width = Math.min(100, 100 * s / V.dur) + '%';
  if (s <= 0 && sch && sch.op) { const f = sch.op; sch.op = null; f(); }
}
setInterval(tik, 250);
function stand() { // wie is er klaar, op wie wachten we
  const d = h('div', null, 'stand'), vul = () => d.replaceChildren(...V.players.filter(p => !V.x.act || V.x.act.includes(p.id)).map(p => h('span', null, p.off ? 'off' : p.klaar ? '' : 'wacht', avEl(p.av, 40), h('b', p.name), h('span', p.off ? 'weg' : p.klaar ? 'klaar' : 'bezig'))));
  vul(); d.vul = vul; return d;
}
function wacht(titel, ...k) { const st = stand(); return { nodes: [card('mint', h('h2', titel), ...k, st)], upd: () => st.vul() }; }
const verder = (x, a) => ikHost() ? btn(x, () => stuur(a || { k: 'door' }), 'sun') : h('p', 'Wachten op de host…', 'hand mid');
function toon(v) {
  if (V && v.fase === 'eind' && V.fase !== 'eind') confetti();
  const p = v.players.find(q => q.id === v.ik), key = v.fase === 'lobby' ? 'l' + rid() : [v.fase, v.n, v.dur && p && p.klaar && v.fase !== 'kies' ? 1 : 0, v.x.c].join();
  V = v; klok = v.left != null ? nu() + v.left : 0;
  if (sch && sch.key === key) { if (sch.upd) sch.upd(); tik(); return; }
  const y = v.fase === 'lobby' && sch && sch.key[0] === 'l' ? scrollY : 0;
  const o = v.fase === 'lobby' ? lobby() : v.fase === 'eind' && v.spel !== 'door' ? eind() : UI[v.spel][v.fase](v.x);
  sch = { key, upd: o.upd, op: o.op }; document.body.classList.toggle('ingame', v.fase !== 'lobby'); logo.textContent = v.fase === 'lobby' ? 'Wie van ons?' : SP[v.spel].naam;
  const voet = h('div', null, 'foot');
  if (ikHost() && v.fase !== 'lobby' && v.fase !== 'eind') { if (v.dur) voet.append(mini('Ga door zonder te wachten', () => stuur({ k: 'skip', n: V.n }))); voet.append(mini('Stop dit spel', () => { if (confirm('Stoppen en terug naar de kamer?')) stuur({ k: 'lobby' }); })); }
  app.replaceChildren(...kop(), ...o.nodes, voet); scrollTo(0, y); tik();
}
const tel = (x, w) => h('div', `${w || 'Ronde'} ${x.ronde} van ${x.van}`, 'mut');
function veld(ph, max, knop, stuurIt, tag) {
  const i = h(tag || 'input'); if (!tag) i.type = 'text'; else i.rows = 2; i.placeholder = ph; i.maxLength = max; i.autocomplete = 'off'; i.setAttribute('aria-label', ph); i.enterKeyHint = 'send';
  const go = () => stuurIt(i.value.trim()); i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } };
  return { i, b: btn(knop, go), go, op: () => { if (i.value.trim()) go(); } };
}
const laat = () => ({ nodes: [card('mint', h('h2', 'Je bent binnen!'), mut('Ze zijn al bezig. Je doet mee vanaf de volgende ronde.'))] });

let volw = false; // de host heeft bevestigd dat iedereen 18+ is
function lobby() {
  const s = SP[V.spel], c = V.cfg[V.spel], host = ikHost(), out = [];
  out.push(card('sun mid', h('div', 'Kamercode', 'mut'), h('div', V.code, 'code'), mut(APP ? 'De rest vult deze code in de app in, of doet mee via je uitnodiging.' : 'De rest opent dezelfde link en vult deze code in.'), btn('Deel de uitnodiging', deel, 'alt')));
  const l = card('', h('h2', `Spelers (${V.players.length})`));
  V.players.forEach(p => {
    const a = p.id === V.ik ? avEl(p.av, 44, 'button') : avEl(p.av, 44); if (p.id === V.ik) { a.setAttribute('aria-label', 'Pas je avatar aan'); a.onclick = () => kiesAv(); }
    const rij = h('div', null, 'row' + (p.off ? ' off' : ''), h('div', null, 'who', a, h('span', p.name + (p.id === V.host ? ' (host)' : '') + (p.id === V.ik ? ' (jij)' : '') + (p.off ? ' · weg' : ''), 'nm')));
    if (p.id === V.ik) rij.append(mini('Pas aan', () => kiesAv())); else if (host) rij.append(mini('Verwijder', () => stuur({ k: 'weg', id: p.id }))); l.append(rij);
  });
  if (host) l.append(btn('Testspeler toevoegen', () => stuur({ k: 'bot' }), 'alt'), mut('Alleen aan het testen? Een testspeler doet vanzelf mee.')); out.push(l);
  if (!host) { out.push(card('sky', h('h2', s.naam), h('p', s.uitleg)), h('p', 'Wachten op de host…', 'hand mid'), h('div', null, 'foot', mini('Kamer verlaten', () => { stop(); thuis(); }))); return { nodes: out }; }
  const k = card('sky', h('h2', 'Kies het spel'));
  for (const id in SP) { const b = h('button', null, 'opt' + (id === V.spel ? ' sel' : ''), h('div', SP[id].naam, 't'), h('div', SP[id].sub)); b.setAttribute('aria-pressed', id === V.spel); b.onclick = () => stuur({ k: 'spel', v: id }); k.append(b); }
  k.append(mut(s.uitleg)); out.push(k);
  const keuze = (t, w, o) => [h('h2', t), h('div', null, 'chips', ...o.map(([v, x]) => { const b = h('button', x, 'opt' + (c[w] === v ? ' sel' : '')); b.onclick = () => stuur({ k: 'cfg', w, v }); return b; }))];
  const sec = a => a.map(x => [x, x + ' s']);
  out.push(card('', ...(V.spel === 'golf' ? [...keuze('Hints per speler', 'n', [[1, '1'], [2, '2'], [3, '3']]), ...keuze('Tijd om te schuiven', 't', sec([30, 45, 60]))] :
    V.spel === 'vijf' ? [...keuze('Beurten per speler', 'n', [[1, '1'], [2, '2'], [3, '3'], [5, '5']]), ...keuze('Soort vragen', 'm', [['alles', 'Alles door elkaar'], ['pikant', 'Vooral seks en liefde'], ['fout', 'Vooral foute humor']]), ...keuze('Tijd per vraag', 't', sec([60, 90, 120]))] :
    V.spel === 'bluf' ? [...keuze('Aantal vragen', 'n', [[3, '3'], [5, '5'], [8, '8'], [12, '12']]), ...keuze('Tijd om te verzinnen', 't', sec([45, 75, 120]))] : keuze('Tijd per stap', 't', sec([45, 60, 90])))));
  const n = V.players.filter(p => !p.off).length;
  out.push(btn('Start ' + s.naam, () => { if (V.spel === 'vijf' && !volw) { if (!confirm('Dit spel is 18+. Is iedereen in deze kamer 18 jaar of ouder?')) return; volw = true; } stuur({ k: 'start' }); }, '', n < s.min)); if (n < s.min) out.push(h('p', `Je hebt minstens ${s.min} spelers nodig.`, 'mut mid'));
  out.push(h('div', null, 'foot', mini('Kamer sluiten', () => { if (confirm('De kamer sluiten voor iedereen?')) { stop(); thuis(); } }))); return { nodes: out };
}
function kiesAv(knop) { AV.edit({ av: mijnAv, title: 'Jouw avatar', done: av => { mijnAv = AV.save(av); if (V) stuur({ k: 'ik', av: mijnAv }); else if (knop) knop.innerHTML = AV.svg(mijnAv); } }); }
async function deel() {
  const url = (APP ? WEB : location.origin + location.pathname) + '#' + V.code, text = 'Doe mee met Wie van ons? Kamercode: ' + V.code;
  try { if (navigator.share) { await navigator.share({ title: 'Wie van ons?', text, url }); return; } } catch (e) { return; }
  try { await navigator.clipboard.writeText(text + '\n' + url); say('Uitnodiging gekopieerd.'); } catch (e) { say(url); }
}

// Schaal met doel en schuifjes. De randen lopen gelijk met de knop van het schuifje (44 pixels breed).
const plek = v => `calc(22px + (100% - 44px) * ${v / 100})`, breed = w => `calc((100% - 44px) * ${w / 100})`;
function schaal(s, { doel, zet, schuif } = {}) {
  const d = h('div', null, 'golf');
  if (zet) {
    const rij = [], a = Object.entries(zet).sort((x, y) => x[1] - y[1]).map(([id, v]) => { let l = rij.findIndex(x => v - x >= 13); if (l < 0) l = rij.length; rij[l] = v; return { id, v, l }; });
    const hh = rij.length * 40 + 8, sp = h('div', null, 'spelden'); sp.style.height = hh + 'px';
    a.forEach(({ id, v, l }) => { const e = h('span', null, 'speld', avEl(pl(id).av, 36)), top = (rij.length - 1 - l) * 40; e.title = nm(id); e.style.cssText = `left:${plek(v)};top:${top}px;height:${hh - top}px;z-index:${9 - l}`; sp.append(e); }); d.append(sp);
  }
  d.append(h('div', null, 'kleur')); if (schuif) d.append(schuif);
  if (doel != null) { const z = h('div', null, 'doel'); z.setAttribute('aria-label', 'Het doel'); [[-15, 6, 2, '#FFE7A0'], [-9, 5, 3, '#FFC531'], [-4, 8, 4, '#EF4B2A'], [4, 5, 3, '#FFC531'], [9, 6, 2, '#FFE7A0']].forEach(([o, w, n, c]) => { const i = h('i', n); i.style.cssText = `left:${plek(doel + o)};width:${breed(w)};background:${c}`; z.append(i); }); d.append(z); }
  d.append(h('div', null, 'polen', h('span', s[0]), h('span', s[1]))); return d;
}
const punt = (n, top) => h('span', n ? '+' + n : '0', 'sticker' + (n >= (top || 4) ? ' top' : n ? '' : ' nul'));
function punten(pt, top) {
  const c = card('', h('h2', 'Punten')); [...V.players].sort((a, b) => b.score - a.score).forEach(p => c.append(h('div', null, 'row', h('div', null, 'who', avEl(p.av, 36), h('span', p.name, 'nm')), pt[p.id] != null ? punt(pt[p.id], top) : null, h('b', String(p.score))))); return c;
}
const wieEl = (id, ...k) => h('div', null, 'me', avEl(pl(id).av, 56), h('div', null, 'side', ...k));

const UI = {
  golf: {
    hint(x) {
      const note = x.note ? h('p', x.note, 'hand') : null;
      if (V.ik !== x.gever) return { nodes: [tel(x, 'Beurt'), note, card('sky', wieEl(x.gever, h('h2', nm(x.gever) + ' bedenkt een hint')), schaal(x.sch))].filter(Boolean) };
      const f = veld('Jouw hint', 60, 'Geef de hint', v => stuur({ k: 'hint', v }));
      return { op: f.op, nodes: [tel(x, 'Beurt'), note, card('sky', h('h2', 'Jij geeft de hint'), h('p', 'Alleen jij ziet het doel. Noem iets dat precies op de rode plek past.'), schaal(x.sch, { doel: x.doel })),
        card('', f.i, mut('Eén woord of een korte zin. Geen getallen.'), f.b), x.ruil ? h('div', null, 'foot', mini(`Andere schaal (nog ${x.ruil})`, () => stuur({ k: 'ruil' }))) : null].filter(Boolean) };
    },
    schuif(x) {
      if (!mee()) return laat(); const hint = card('sun', wieEl(x.gever, h('div', V.ik === x.gever ? 'Jouw hint' : `De hint van ${nm(x.gever)}`, 'mut'), h('div', x.hint, 'quote')));
      if (V.ik === x.gever) { const w = wacht('Niets verklappen!', h('p', 'De rest zet nu het schuifje.')); return { upd: w.upd, nodes: [tel(x, 'Beurt'), hint, card('sky', schaal(x.sch, { doel: x.doel })), ...w.nodes] }; }
      const s = h('input', null, 'schuif'); s.type = 'range'; s.min = 0; s.max = 100; s.value = x.mijn ?? 50; s.setAttribute('aria-label', `Schuifje van ${x.sch[0]} naar ${x.sch[1]}`);
      if (x.mijn != null) { s.disabled = true; const w = wacht('Staat vast!', h('p', 'Wachten op de rest.')); return { upd: w.upd, nodes: [tel(x, 'Beurt'), hint, card('sky', schaal(x.sch, { schuif: s })), ...w.nodes] }; }
      let raak = false; s.oninput = () => { raak = true; }; const go = () => stuur({ k: 'zet', v: +s.value });
      return { op: () => { if (raak) go(); }, nodes: [tel(x, 'Beurt'), hint, card('sky', h('h2', 'Waar zit het?'), schaal(x.sch, { schuif: s }), btn('Vastzetten', go))] };
    },
    onthul(x) {
      const roos = V.players.filter(p => x.zet[p.id] != null && x.pt[p.id] === 4).map(p => p.name), n = Object.keys(x.zet).length;
      return { nodes: [tel(x, 'Beurt'), card('sky', h('div', `De hint van ${nm(x.gever)}`, 'mut'), h('div', x.hint, 'quote'), schaal(x.sch, { doel: x.doel, zet: x.zet }),
        h('p', !n ? 'Niemand heeft geschoven.' : roos.length ? `${lijst(roos)} ${roos.length > 1 ? 'zitten' : 'zit'} in de roos!` : 'Niemand in de roos. Leg maar uit, die hint.', 'hand mid')), punten(x.pt), verder(x.ronde < x.van ? 'Volgende beurt' : 'Naar de uitslag')] };
    }
  },
  bluf: {
    vraag: x => card('rood', h('span', 'De vraag', 'sticker nul'), h('div', x.q, 'quote')),
    verzin(x) {
      if (!mee()) return laat();
      if (x.mijn != null) { const w = wacht('Verstuurd!', h('p', `Jouw antwoord: ${x.mijn}`)); return { upd: w.upd, nodes: [tel(x, 'Vraag'), this.vraag(x), ...w.nodes] }; }
      const f = veld('Jouw nep-antwoord', 60, 'Verstuur', v => stuur({ k: 'nep', v })); return { op: f.op, nodes: [tel(x, 'Vraag'), this.vraag(x), card('', h('h2', 'Verzin iets dat echt klinkt'), f.i, f.b)] };
    },
    kies(x) {
      const st = stand(), bs = x.opt.map((o, i) => { const b = h('button', null, 'opt', h('div', o.t, 't'), o.ik ? h('div', 'Jouw antwoord') : null); b.disabled = o.ik || !mee(); b.onclick = () => stuur({ k: 'kies', v: i }); return b; });
      const upd = () => { bs.forEach((b, i) => { b.classList.toggle('sel', V.x.kies === i); b.setAttribute('aria-pressed', V.x.kies === i); }); st.vul(); }; upd();
      return { upd, nodes: [tel(x, 'Vraag'), this.vraag(x), h('h2', 'Welk antwoord is echt?'), ...bs, card('mint', st)] };
    },
    onthul(x) {
      const o = x.opt.map((y, i) => ({ ...y, w: Object.keys(x.kies).filter(id => x.kies[id] === i).map(nm) })).sort((a, b) => (a.by === 'echt') - (b.by === 'echt') || a.w.length - b.w.length);
      const els = o.map((y, i) => {
        const e = y.by === 'echt', n = y.w.length, bij = e ? 'Het echte antwoord · ' + (n ? lijst(y.w) + (n > 1 ? ' hadden het goed' : ' had het goed') : 'niemand koos het') : `Verzonnen door ${y.by === 'spel' ? 'het spel' : nm(y.by)} · ` + (n ? lijst(y.w) + (n > 1 ? ' trapten erin' : ' trapte erin') : 'niemand trapte erin');
        const d = h('div', null, 'opt antw' + (e ? ' echt' : ''), h('div', null, 't', h('span', y.t), e ? h('span', 'echt', 'sticker top') : null), h('div', bij)); d.style.animationDelay = i * .7 + 's'; return d;
      });
      return { nodes: [tel(x, 'Vraag'), this.vraag(x), ...els, h('p', x.uitleg, 'hand mid'), punten(x.pt), verder(x.ronde < x.van ? 'Volgende vraag' : 'Naar de uitslag')] };
    }
  },
  door: {
    stap(x) {
      const t = h('div', `Stap ${x.s + 1} van ${x.van}`, 'mut'), stuurS = v => stuur({ k: 'stap', s: x.s, v }); if (!mee()) return laat();
      if (pl(V.ik).klaar) { const w = wacht('Doorgegeven!', h('p', 'Wachten op de rest.')); return { upd: w.upd, nodes: [t, ...w.nodes] }; }
      if (x.soort === 'teken') { const v = vel(); return { op: () => stuurS(v.st), nodes: [t, card('sun', h('div', 'Teken dit', 'mut'), h('div', x.vorig.z, 'quote')), v.el, btn('Klaar, geef door', () => { if (!v.st.length) say('Teken eerst iets.'); else stuurS(v.st); })] }; }
      const raad = x.soort === 'raad', f = veld(raad ? 'Wat is dit?' : 'Jouw gekke zin', 90, 'Klaar, geef door', stuurS, 'textarea');
      if (raad) return { op: f.op, nodes: [t, h('div', null, 'wrap', tekEl(x.vorig.d)), card('', h('h2', 'Wat zie je hier?'), f.i, f.b)] };
      return { op: f.op, nodes: [t, card('sun', h('h2', 'Schrijf een gekke zin'), h('p', 'De volgende moet hem tekenen. Bijvoorbeeld: een hond op een skateboard.'), f.i, h('div', null, 'foot', mini('Geef me een idee', () => { f.i.value = D.zin[r(D.zin.length)]; })), f.b)] };
    },
    item(s, i, eind) { return h('div', null, 'stap', h('div', null, 'van', avEl(pl(s.by).av, 30), h('span', nm(s.by) + (!i ? ' schreef' : s.d ? ' tekende' : ' zag'))), s.d ? tekEl(s.d) : h('div', s.z, 'zin' + (eind ? ' eind' : ''))); },
    toon(x) {
      const bak = h('div'), knop = h('div'), mag = ikHost() || V.ik === x.eig; let n = 0;
      const upd = () => {
        const y = V.x; for (; n < y.kt.length; n++) bak.append(this.item(y.kt[n], n, n && y.last && n === y.kt.length - 1));
        knop.replaceChildren(mag ? btn(!y.last ? 'Volgende stap' : y.slot ? 'Naar het stemmen' : 'Volgende keten', () => stuur({ k: 'verder', c: y.c, i: y.i }), 'sun') : h('p', `${nm(y.eig)} laat zien wat er gebeurde…`, 'hand mid'));
        if (n > 1) setTimeout(() => knop.scrollIntoView({ behavior: 'smooth', block: 'end' }), 60);
      }; upd();
      return { upd, nodes: [h('div', `Keten ${x.c + 1} van ${x.act.length}`, 'mut'), card('sun', wieEl(x.eig, h('h2', 'De keten van ' + (V.ik === x.eig ? 'jou' : nm(x.eig))), h('p', V.ik === x.eig ? 'Lees je zin hardop voor en laat zien hoe het verderging.' : 'Hoe is deze zin ontspoord?'))), bak, knop] };
    },
    stem(x) {
      if (!mee()) return laat(); if (pl(V.ik).klaar) { const w = wacht('Gestemd!'); return { upd: w.upd, nodes: w.nodes }; }
      let a = null, b = null; const klaar = btn('Stem', () => stuur({ k: 'stem', a, b }), '', true);
      const rij = (it, zet) => { const bs = it.map(([v, ...k]) => { const e = h('button', null, 'opt', ...k); e.onclick = () => { zet(v); bs.forEach(o => o.classList.toggle('sel', o === e)); klaar.disabled = a == null || b == null; }; return e; }); return bs; };
      return { nodes: [card('sun', h('h2', 'Grappigste keten'), ...rij(x.kt.map((k, i) => [i, h('div', k[0].z, 't'), h('div', `werd “${k[1].z}” · van ${nm(x.act[i])}`)]).filter(k => x.act[k[0]] !== V.ik), v => { a = v; })),
        card('pink', h('h2', 'Wildste wending'), ...rij(x.w.filter(w => w.by !== V.ik).map(w => { const t = tekEl(w.d, .25); t.style.cssText = 'width:96px;flex:none;box-shadow:none;border-width:2px;border-radius:10px'; return [w.id, h('div', null, 'who', h('div', null, 'side', h('div', w.naar, 't'), h('div', `was “${w.van}” · door ${nm(w.by)}`)), t)]; }), v => { b = v; })), klaar] };
    },
    eind(x) {
      const out = [], u = V.uit, w = u.b && x.w.find(y => y.id === u.b[0]), st = n => n + (n > 1 ? ' stemmen' : ' stem');
      if (u.a) out.push(card('sun', h('div', 'Grappigste keten · ' + st(u.a[1]), 'mut'), wieEl(x.act[u.a[0]], h('h2', nm(x.act[u.a[0]])), h('p', `“${x.kt[u.a[0]][0].z}”`))));
      if (w) out.push(card('pink', h('div', 'Wildste wending · ' + st(u.b[1]), 'mut'), wieEl(w.by, h('h2', nm(w.by)), h('p', `Maakte van “${w.van}” ineens “${w.naar}”`))));
      const bak = h('div'), chips = h('div', null, 'chips'), kies = i => { [...chips.children].forEach((c, j) => c.classList.toggle('sel', i === j)); bak.replaceChildren(...x.kt[i].map((s, j) => this.item(s, j, j && j === x.kt[i].length - 1)), btn('Bewaar of deel als strip', () => strip(x.kt[i]), 'mint')); };
      x.act.forEach((id, i) => { const b = h('button', nm(id), 'opt'); b.onclick = () => kies(i); chips.append(b); }); kies(u.a ? +u.a[0] : 0);
      out.push(card('', h('h2', 'Alle ketens'), chips, bak), ...slot()); return { nodes: out };
    }
  }
};
// Vieze Vijf: op volgorde tikken, daarna van plek 5 naar plek 1 onthullen
const top5 = (x, v) => { const o = h('ol', null, 'top5'); v.forEach(i => o.append(h('li', x.opt[i]))); return o; };
const VV = { sleutel: '', keus: [] };
UI.vijf = {
  vraag: (x, kl) => card(kl || 'pink', h('span', x.soort, 'sticker nul'), h('div', x.q, 'quote vv')),
  rang(x) {
    if (!mee()) return laat();
    const ik = V.ik === x.wie, naamW = nm(x.wie), kop1 = [tel(x, 'Beurt'), x.note ? h('p', x.note, 'hand mid') : null];
    const wieK = h('div', null, 'me vvwie', avEl(pl(x.wie).av, 52), h('div', null, 'side', h('h2', ik ? 'Jij bent aan de beurt' : `Wat kiest ${naamW}?`), h('div', ik ? 'Zet jouw antwoorden op volgorde. Wees eerlijk.' : `Voorspel de volgorde van ${naamW}.`, 'mut')));
    if (x.mijn || x.pas) {
      const w = wacht(x.pas ? 'Overgeslagen' : 'Staat vast!', h('p', x.pas ? 'Geen punten, geen straf.' : ik ? 'Niks verklappen. De rest voorspelt nog.' : `Dit denk jij van ${naamW}:`), x.mijn ? top5(x, x.mijn) : null);
      return { upd: w.upd, nodes: [...kop1, wieK, this.vraag(x), ...w.nodes].filter(Boolean) };
    }
    const sl = V.code + x.b + '_' + x.qi; if (VV.sleutel !== sl) { VV.sleutel = sl; VV.keus = []; } // de keuze blijft staan als het scherm ververst
    const k = VV.keus, go = () => stuur({ k: 'rang', b: x.b, q: x.qi, v: k.slice() }), vast = btn('', go), nums = [];
    const bs = x.opt.map((t, i) => { const n = h('span', '', 'num'), b = h('button', null, 'opt rk', n, h('span', t)); nums.push(n); b.onclick = () => { const p = k.indexOf(i); if (p >= 0) k.splice(p, 1); else k.push(i); teken(); }; return b; });
    const teken = () => { bs.forEach((b, i) => { const p = k.indexOf(i); nums[i].textContent = p < 0 ? '' : p + 1; b.classList.toggle('sel', p >= 0); b.setAttribute('aria-pressed', p >= 0); }); vast.disabled = k.length < 5; vast.textContent = k.length < 5 ? `Nog ${5 - k.length} te gaan` : 'Vastzetten'; }; teken();
    return { op: () => { if (k.length === 5) go(); }, nodes: [...kop1, wieK, this.vraag(x), h('p', 'Tik in volgorde, nummer 1 past het best. Nog eens tikken haalt hem weg.', 'mut mid'), ...bs, vast,
      h('div', null, 'foot', mini(ik ? 'Liever een andere vraag' : 'Sla deze over', () => stuur({ k: 'pas', b: x.b, q: x.qi })))].filter(Boolean) };
  },
  onthul(x) {
    const ik = V.ik === x.wie, naamW = nm(x.wie), echt = x.rk[x.wie], an = Object.keys(x.rk).filter(id => id !== x.wie), mijn = ik ? null : x.rk[V.ik], rijen = h('div', null, 'vvlijst');
    const meest = o => { // waar zette de groep dit antwoord
      const t = {}; an.forEach(id => { const p = x.rk[id].indexOf(o) + 1; t[p] = (t[p] || 0) + 1; }); const [p, n] = Object.entries(t).sort((a, b) => b[1] - a[1])[0];
      return an.length === 1 ? `${nm(an[0])} dacht plek ${p}` : n === an.length ? `Iedereen dacht plek ${p}` : n > an.length / 2 ? `De meesten dachten plek ${p}` : 'De voorspellingen liepen uiteen';
    };
    echt.forEach((o, i) => {
      const goed = an.filter(id => x.rk[id][i] === o), sub = mijn ? (mijn[i] === o ? `Goed voorspeld, +${5 - i}` : `Jij dacht plek ${mijn.indexOf(o) + 1}`) : an.length ? meest(o) : '';
      const e = h('div', null, 'opt rk uit' + (i ? '' : ' een'), h('span', String(i + 1), 'num'), h('span', null, 'side', h('b', x.opt[o]), sub ? h('small', sub) : null), goed.length ? h('span', null, 'wies', ...goed.slice(0, 4).map(id => { const a = avEl(pl(id).av, 28); a.title = nm(id) + ' had dit goed'; return a; }), goed.length > 4 ? h('b', '+' + (goed.length - 4)) : null) : null);
      e.style.animationDelay = (4 - i) * 1.1 + 's'; rijen.append(e);
    });
    const T = Object.entries(x.pt).sort((a, b) => b[1] - a[1]), alles = an.filter(id => x.pt[id] === 15), een = an.filter(id => x.rk[id][0] === echt[0]), namen = ids => lijst(ids.map(nm));
    const zin = !an.length ? 'Niemand durfde te voorspellen.' : T[0][1] === 15 ? `${namen(alles)} ${alles.length > 1 ? 'hadden' : 'had'} alles goed. Hoe dan?` : !een.length ? `Niemand zag nummer 1 aankomen. Leg uit, ${naamW}!` : een.length === an.length && an.length > 1 ? `Iedereen wist het meteen. Je bent een open boek, ${naamW}.` : `${namen(een)} ${een.length > 1 ? 'hadden' : 'had'} de nummer 1 goed.`;
    const na = h('div', null, 'vvna', h('p', zin, 'hand mid'), punten(x.pt, 10));
    setTimeout(() => { if (rijen.isConnected && rijen.getBoundingClientRect().bottom > innerHeight - 8) rijen.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, 80); // plek 5 komt als eerste, onderaan
    return { nodes: [tel(x, 'Beurt'), h('div', null, 'me vvwie', avEl(pl(x.wie).av, 52), h('div', null, 'side', h('h2', ik ? 'Jouw top 5' : `De top 5 van ${naamW}`))), this.vraag(x), rijen, na, verder(x.ronde < x.van ? 'Volgende beurt' : 'Naar de uitslag')] };
  }
};
const slot = () => ikHost() ? [btn('Nog een keer', () => stuur({ k: 'start' }), 'sun'), btn('Ander spel kiezen', () => stuur({ k: 'lobby' }), 'alt')] : [h('p', 'Wachten op de host…', 'hand mid')];
function eind() {
  const out = [h('h2', 'De uitslag')], T = [...V.players].sort((a, b) => b.score - a.score);
  T.forEach(p => { const g = V.uit[p.id] || {}, plaats = 1 + T.filter(q => q.score > p.score).length; out.push(card(plaats === 1 ? 'sun' : '', h('div', null, 'res', h('div', String(plaats), 'rank'), avEl(p.av, plaats === 1 ? 76 : 60), h('div', null, 'side', h('div', `${p.name} · ${p.score} ${p.score === 1 ? 'punt' : 'punten'}`, 'mut'), h('div', (plaats === 1 ? 'Winnaar · ' : '') + g.t, 'title'), h('p', g.d))))); });
  return { nodes: [...out, ...slot()] };
}

// Tekenvel
let kleur = KLEUR[0], dikte = 8;
function vel() {
  const cv = h('canvas', null, 'vel'), st = []; cv.setAttribute('aria-label', 'Tekenvel'); const teken = () => schilder(cv, st, 1); teken(); let nu1 = null, n = 0;
  const pos = e => { const b = cv.getBoundingClientRect(), i = 3; return [Math.round((e.clientX - b.left - i) * W / (b.width - 2 * i)), Math.round((e.clientY - b.top - i) * H / (b.height - 2 * i))]; };
  cv.onpointerdown = e => { if (n > MAXP) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} nu1 = [kleur, dikte, pos(e)]; st.push(nu1); n++; lijn(cv.getContext('2d'), nu1); };
  cv.onpointermove = e => { if (!nu1 || n > MAXP) return; const p = nu1[2], [x, y] = pos(e), l = p.length; if (Math.hypot(x - p[l - 2], y - p[l - 1]) < 3) return; p.push(x, y); n++; lijn(cv.getContext('2d'), [nu1[0], nu1[1], p.slice(l - 2)]); };
  cv.onpointerup = cv.onpointercancel = () => { nu1 = null; };
  const t = h('div', null, 'tools'), kies = (b, s) => { t.querySelectorAll(s).forEach(x => x.classList.remove('sel')); b.classList.add('sel'); };
  KLEUR.forEach((c, i) => { const b = h('button', null, 'sw k' + (c === kleur ? ' sel' : '')); b.style.background = c; b.setAttribute('aria-label', 'Kleur ' + ['zwart', 'rood', 'oranje', 'geel', 'groen', 'blauw', 'paars', 'roze', 'bruin'][i]); b.onclick = () => { kleur = c; kies(b, '.k'); }; t.append(b); });
  const gum = h('button', 'Gum', 'tb k' + (kleur === '#ffffff' ? ' sel' : '')); gum.onclick = () => { kleur = '#ffffff'; kies(gum, '.k'); }; t.append(gum);
  [[4, 'Dun'], [8, 'Normaal'], [18, 'Dik']].forEach(([w, l]) => { const b = h('button', l, 'tb d' + (w === dikte ? ' sel' : '')); b.onclick = () => { dikte = w; kies(b, '.d'); }; t.append(b); });
  const terug = h('button', '↶', 'tb'); terug.setAttribute('aria-label', 'Stap terug'); terug.onclick = () => { st.pop(); teken(); }; const wis = h('button', 'Wis', 'tb'); wis.onclick = () => { st.length = 0; n = 0; teken(); }; t.append(terug, wis);
  return { el: h('div', null, 'wrap', cv, t), st };
}
// Een keten als één plaatje om te delen
async function strip(kt) {
  const B = 720, M = 36, cv = document.createElement('canvas'), cx = cv.getContext('2d'), F = '34px "Erica One","Arial Black",sans-serif'; try { await document.fonts.load(F); } catch (e) {}
  const regels = z => { cx.font = F; const o = ['']; z.split(' ').forEach(w => { const t = (o[o.length - 1] + ' ' + w).trim(); if (cx.measureText(t).width > B - 2 * M - 40 && o[o.length - 1]) o.push(w); else o[o.length - 1] = t; }); return o; };
  const blok = kt.map(s => s.d ? { s, hh: (B - 2 * M) * .75 } : { s, rg: regels(s.z), hh: regels(s.z).length * 42 + 36 }), hoog = 96 + blok.reduce((a, b) => a + b.hh + 58, 0) + 40;
  cv.width = B; cv.height = hoog; cx.fillStyle = '#FFF6E6'; cx.fillRect(0, 0, B, hoog); cx.textBaseline = 'middle'; cx.fillStyle = '#1D1B1A'; cx.font = F; cx.fillText('Doorgeefspel', M, 54);
  if (!cx.roundRect) cx.roundRect = (x, y, w, hh) => cx.rect(x, y, w, hh);
  const vak = (x, y, w, hh, c) => { cx.beginPath(); cx.roundRect(x, y, w, hh, 18); cx.fillStyle = c; cx.fill(); cx.lineWidth = 5; cx.strokeStyle = '#1D1B1A'; };
  let y = 96; blok.forEach((b, i) => {
    cx.textAlign = 'left'; cx.fillStyle = '#6B6257'; cx.font = '700 22px Outfit,sans-serif'; cx.fillText(nm(b.s.by) + (!i ? ' schreef' : b.s.d ? ' tekende' : ' zag'), M + 4, y + 12); y += 32;
    vak(M, y, B - 2 * M, b.hh, !b.s.d && i && i === blok.length - 1 ? '#FFC531' : '#fff');
    if (b.s.d) { cx.save(); cx.clip(); cx.translate(M, y); cx.scale((B - 2 * M) / W, (B - 2 * M) / W); (DR[b.s.d] || []).forEach(s => lijn(cx, s)); cx.restore(); cx.beginPath(); cx.roundRect(M, y, B - 2 * M, b.hh, 18); cx.lineWidth = 5; cx.strokeStyle = '#1D1B1A'; }
    cx.stroke(); if (b.rg) { cx.fillStyle = '#1D1B1A'; cx.font = F; cx.textAlign = 'center'; b.rg.forEach((t, j) => cx.fillText(t, B / 2, y + 40 + j * 42)); } y += b.hh + 26;
  });
  cx.textAlign = 'right'; cx.fillStyle = '#6B6257'; cx.font = '700 22px Outfit,sans-serif'; cx.fillText('Wie van ons?', B - M, hoog - 26);
  const F2 = plug('Filesystem'), S2 = plug('Share');
  if (F2 && S2) { try { const f = await F2.writeFile({ path: 'doorgeefspel-' + nu() + '.png', data: cv.toDataURL('image/png').split(',')[1], directory: 'CACHE' }); await S2.share({ title: 'Doorgeefspel', files: [f.uri] }); } catch (e) {} return; }
  const blob = await new Promise(ok => cv.toBlob(ok, 'image/png')), file = new File([blob], 'doorgeefspel.png', { type: 'image/png' });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return; } } catch (e) { return; }
  const a = h('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// ---------- Start ----------
const thuis = () => { location.href = '../index.html'; };
let beginCode = ((location.hash.match(/^#([A-Za-z]{4})$/) || [])[1] || VRAAG.get('join') || '').toUpperCase();
function start() {
  V = null; sch = null; document.body.classList.remove('ingame'); logo.textContent = 'Wie van ons?';
  const n = h('input'); n.type = 'text'; n.placeholder = 'Je naam'; n.maxLength = 16; n.value = naam; n.autocomplete = 'nickname'; n.setAttribute('aria-label', 'Je naam'); n.oninput = () => { naam = n.value.trim(); ls.set('wvo-name', naam); ls.set('krabbel_name', naam); };
  const c = h('input'); c.type = 'text'; c.placeholder = 'Kamercode (4 letters)'; c.maxLength = 4; c.style.textTransform = 'uppercase'; c.autocapitalize = 'characters'; c.autocomplete = 'off'; c.setAttribute('aria-label', 'Kamercode'); c.value = beginCode;
  const a = avEl(mijnAv, 84, 'button'); a.setAttribute('aria-label', 'Pas je avatar aan'); a.onclick = () => kiesAv(a);
  const ga = f => async () => { if (!naam) { say('Vul eerst je naam in.'); n.focus(); return; } if (rude(naam)) { say('Kies een andere naam.'); return; } app.querySelectorAll('.btn').forEach(b => { b.disabled = true; }); try { await f(); } catch (e) { say(foutTekst(e)); code = null; } if (!V) app.querySelectorAll('.btn').forEach(b => { b.disabled = false; }); };
  const mee1 = ga(() => meedoen(c.value)); c.onkeydown = e => { if (e.key === 'Enter') mee1(); };
  const oud = js(ss.get('wvotest_host'));
  app.replaceChildren(...[
    card('sun', h('div', null, 'me', a, h('div', null, 'side', h('h2', 'Jouw speler'), n)), btn('Pas je avatar aan', () => kiesAv(a), 'alt')),
    oud && nu() - oud.at < 7200000 ? card('mint', h('h2', 'Je had nog een kamer open'), btn('Ga verder in kamer ' + oud.S.code, ga(() => maak(oud.S)), 'sun')) : null,
    card('', h('h2', 'Doe mee'), mut('Heeft iemand een kamercode? Vul hem hier in.'), c, btn('Meedoen', mee1)),
    card('sky', h('h2', SP.vijf ? 'Vier nieuwe spellen' : 'Drie nieuwe spellen'), ...Object.values(SP).map(s => h('p', null, '', h('b', s.naam), ' · ' + s.sub)), btn('Kamer maken', ga(() => maak()), 'sun')),
    h('p', 'Deze spellen zijn nieuw. Loopt er iets vast of duurt iets te lang? Onthoud welk spel en welke stap.', 'mut mid')].filter(Boolean));
  return ga;
}
if (VRAAG.get('go') || VRAAG.get('join')) { ss.set('wvotest_kamer', null); ss.set('wvotest_host', null); } // nieuw begin vanaf het beginscherm
const begin = start();
const eerder = ss.get('wvotest_kamer'); if (location.hash || location.search) try { history.replaceState(null, '', location.pathname); } catch (e) {}
if (VRAAG.get('go') === 'new' && naam) begin(() => maak(null, VRAAG.get('spel')))();
else if (VRAAG.get('join') && naam) begin(() => meedoen(beginCode))();
else if (eerder && naam) meedoen(eerder).catch(e => { code = null; say(foutTekst(e)); });
})();
