const FACE_COLORS = ['#ff6b6b','#4dabf7','#ffa94d','#f783ac','#20c997','#9775fa','#74c0fc','#ff922b','#63e6be','#e599f7','#a9e34b','#ff8787'];
function hashStr(s) {
  let h = 2166136261;
  for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}
function faceParts(seed, o = {}) {
  const h = hashStr(seed);
  const p = (n, s) => (h >>> s) % n;
  return {
    col: o.col || FACE_COLORS[p(FACE_COLORS.length, 0)],
    hair: o.hair ?? p(6, 4), eyes: o.eyes ?? p(4, 8), nose: o.nose ?? p(3, 11),
    mouth: o.mouth ?? p(4, 14), cheeks: o.cheeks ?? p(2, 17)
  };
}
function faceInner(seed, o = {}) {
  const f = faceParts(seed, o), k = '#1d1020';
  const st = `stroke="${k}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"`;
  const back = f.hair === 3 ? `<circle cx="32" cy="9" r="8" fill="${k}"/>`
    : f.hair === 4 ? `<circle cx="17" cy="16" r="8" fill="${k}"/><circle cx="32" cy="10" r="9" fill="${k}"/><circle cx="47" cy="16" r="8" fill="${k}"/>` : '';
  const front = f.hair === 1 ? `<path d="M25 13 q3 -9 7 -1 q3 -8 7 1" fill="none" ${st}/>`
    : f.hair === 2 ? `<path d="M8.5 31 a23.5 23.5 0 0 1 47 0 q-12 -9 -23.5 -7 q-12 -2 -23.5 7z" fill="${k}"/>`
    : f.hair === 5 ? `<path d="M10 27 q22 -12 44 0" fill="none" stroke="${k}" stroke-width="6" stroke-linecap="round"/>` : '';
  const eyes = [
    `<circle cx="24" cy="31" r="3.4" fill="${k}"/><circle cx="40" cy="31" r="3.4" fill="${k}"/>`,
    `<circle cx="24" cy="30" r="6.5" fill="#fff" ${st} stroke-width="2.5"/><circle cx="40" cy="30" r="6.5" fill="#fff" ${st} stroke-width="2.5"/><circle cx="25.5" cy="31" r="3" fill="${k}"/><circle cx="41.5" cy="31" r="3" fill="${k}"/>`,
    `<path d="M19 32 h10 M35 32 h10" ${st}/>`,
    `<circle cx="24" cy="31" r="3.4" fill="${k}"/><path d="M35 32 q5 -5 10 0" fill="none" ${st}/>`
  ][f.eyes];
  const nose = [
    `<ellipse cx="32" cy="39" rx="3" ry="2.6" fill="rgba(0,0,0,.2)"/>`,
    `<ellipse cx="32" cy="39" rx="5" ry="4" fill="rgba(0,0,0,.14)" ${st} stroke-width="2.5"/>`,
    `<ellipse cx="32" cy="39.5" rx="8.5" ry="6.5" fill="rgba(0,0,0,.12)" ${st} stroke-width="2.5"/>`
  ][f.nose];
  const mouth = [
    `<path d="M25 49 q7 6 14 0" fill="none" ${st}/>`,
    `<path d="M24 48 q8 10 16 0z" fill="${k}" ${st} stroke-width="2"/>`,
    `<path d="M27 50 h10" ${st}/>`,
    `<ellipse cx="32" cy="50.5" rx="3.2" ry="3.8" fill="${k}"/>`
  ][f.mouth];
  const cheeks = f.cheeks ? `<circle cx="16" cy="42" r="3.6" fill="#ff4d79" opacity=".45"/><circle cx="48" cy="42" r="3.6" fill="#ff4d79" opacity=".45"/>` : '';
  return `${back}<circle cx="32" cy="34" r="24" fill="${f.col}" stroke="${k}" stroke-width="3"/>${front}${cheeks}${eyes}${nose}${mouth}`;
}
function face(seed, o, cls = '') {
  return `<svg class="face ${cls}" viewBox="0 0 64 64" aria-hidden="true">${faceInner(seed, o || {})}</svg>`;
}
{
/* In de App Store-app (window.WVO_APP) is het drankspel een strafmodus en staat 18+ standaard uit. De website blijft zoals hij is. */
const APP = !!window.WVO_APP;
/* Gratis Android-versie (app/native.js en app/free-apk.mjs): alles staat open en er zijn geen aankopen. */
const FREE = APP && !!window.WVO_FREE;
const WEB_URL = 'https://puria1998.github.io/wie-van-ons/';
const PRIVACY_URL = WEB_URL + 'privacy.html';
if (APP) { const f = QCATS.find(c => c.id === 'feest'); if (f) f.label = 'Feest & uitgaan'; }
const DEFAULT_CATS = () => QCATS.map(c => c.id).filter(id => !(APP && id === 'ondeugend'));
const TASKS = ['Doe 10 squats terwijl de groep aftelt.', 'Zing het refrein van het laatste nummer dat je hebt gehoord.', 'Praat tot de volgende vraag met een Vlaams accent.', 'Geef de persoon links van je een gemeend compliment.', 'Doe je beste dierengeluid. De groep kiest het dier.', 'Houd 20 seconden een plank vol.', 'Vertel een mop. Lacht niemand? Dan nog een.', 'Praat de volgende ronde alleen in vragen.', 'Loop een catwalk door de kamer.', 'Doe iemand uit de groep na. De rest raadt wie.', 'Spreek de volgende ronde alleen Engels.', 'Noem binnen 10 seconden vijf soorten kaas.', 'Dans 10 seconden zonder muziek.', 'Houd een speech van 20 seconden over waarom jij onschuldig bent.', 'De groep kiest een bijnaam voor je, voor de rest van het spel.', 'Ruil van plek met iemand naar keuze.', 'Doe 10 seconden een robot na.', 'Beschrijf je ochtendroutine als een natuurdocumentaire.', 'Noem binnen 10 seconden vijf dingen die geel zijn.', 'Doe een reclame van 15 seconden voor je eigen schoen.'];
const pts = n => `${n} ${n === 1 ? 'strafpunt' : 'strafpunten'}`;
const Q = [];
QCATS.forEach(c => c.q.forEach(t => Q.push({ c: c.id, t })));
/* Vaste naam per vraag (uit de tekst), zodat elke telefoon onthoudt welke vragen hij al gehad heeft. */
const QID = Q.map(q => hashStr(q.t).toString(36));
const CAT = Object.fromEntries(QCATS.map(c => [c.id, c]));
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const ls = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} }
};

/* Realtime via een openbare MQTT-server: elk spel en elke speler is één "retained" bericht. */
const BROKERS = window.WVO_BROKERS || ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'];
const MQV = window.WVO_MQTT_V || 5;
const LIBS = ['https://cdn.jsdelivr.net/npm/mqtt@5.16.1/dist/mqtt.min.js', 'https://unpkg.com/mqtt@5.16.1/dist/mqtt.min.js'];
const PRE = 'wievanons-v1/';
const LIMIT = 20000; /* 20 seconden per vraag */
const S = { av: null, pid: null, name: '', code: null, game: null, players: {}, shown: 'home', pend: null, arKey: null, adv: null, ready: false, entering: false, wl: null, qSeen: {}, upKey: null, tKey: null, visSince: Date.now() };
const N = { c: null, bi: 0, ok: false, waiters: [], lastG: {} };
const LINES = {
  one: ['De groep heeft gesproken.', 'Ontkennen heeft geen zin.', 'Het is officieel.', 'Eerlijk is eerlijk.', 'Wie zwijgt, stemt toe.', 'Niks aan te doen.', 'Dit gaat in de notulen.', 'Geen verrassing eigenlijk.'],
  unan: ['Unaniem. Geen discussie mogelijk.', 'Iedereen is het eens. Sorry!', 'Dat was niet eens spannend.'],
  tie: ['Gedeelde eerste plaats.', 'Gelijkspel! Samen uit, samen thuis.', 'De groep kon niet kiezen.'],
  split: ['Iedereen stemde op iemand anders. Wat een chaos.', 'Niemand is het met elkaar eens. Typisch.', 'Kennen jullie elkaar eigenlijk wel?']
};
const pickLine = (arr, key) => arr[hashStr(key) % arr.length];

function toast(m) {
  const t = $('toast'); t.textContent = m; t.hidden = false;
  clearTimeout(S.tt); S.tt = setTimeout(() => { t.hidden = true; }, 3600);
}
function setStatus(m, err) { const s = $('status'); s.textContent = m; s.className = 'status' + (err ? ' err' : ''); }
function homeButtons(on) { document.querySelectorAll('#home [data-a=new], #home [data-a=join]').forEach(b => { b.disabled = !on; }); }
function genCode() { const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let c = ''; for (let i = 0; i < 4; i++) c += L[Math.floor(Math.random() * L.length)]; return c; }
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function hashCode() { const m = location.hash.match(/^#([A-Za-z]{4})$/); return m ? m[1].toUpperCase() : null; }
function setHash(code) { try { history.replaceState(null, '', code ? '#' + code : location.pathname + location.search); } catch {} }
function needName() {
  S.name = $('name').value.trim();
  if (!S.name) { toast('Vul eerst je naam in'); $('name').focus(); return false; }
  ls.set('wvo-name', S.name); return true;
}
let rt = 0;
function schedule() { if (!rt) rt = setTimeout(() => { rt = 0; try { render(); } catch (e) { console.error(e); } }, 20); }
/* Elke telefoon telt 20 s vanaf het moment dat hij de vraag zelf zag, met zijn eigen klok.
   Zo maakt een telefoon met een verkeerde klok niets uit. De sleutel hoort bij dit ene spel, dus een
   nieuw spel in hetzelfde tabblad begint altijd met een verse klok. */
const qKey = g => `${g.code}-${g.created}-${g.r}-${g.i}`;
function deadline(g) {
  const key = qKey(g);
  let seen = S.qSeen[key];
  if (!seen) {
    let st = null;
    try { st = JSON.parse(ls.get('wvo-seen') || 'null'); } catch {}
    const now = Date.now();
    seen = st && st.k === key && typeof st.t === 'number' && st.t <= now && now - st.t < 10 * LIMIT ? st.t : now;
    S.qSeen[key] = seen; ls.set('wvo-seen', JSON.stringify({ k: key, t: seen }));
  }
  return seen + LIMIT;
}
function timeLeft(g) { return Math.max(0, deadline(g) - Date.now()); }
/* Na het ontgrendelen van een telefoon kan de spelstand even verouderd zijn: dan niets beslissen voor anderen. */
const awake = () => !document.hidden && Date.now() - S.visSince > 8000;
function tick() {
  if (O.on) { offTick(); return; }
  const g = S.game;
  if (!S.code || !g || g.status !== 'q' || gType(g) === 'ov') return;
  const key = qKey(g), left = timeLeft(g);
  const n = $('tnum'), b = $('tbar');
  if (n) { n.textContent = Math.ceil(left / 1000); n.parentNode.classList.toggle('low', left <= 5000); }
  if (b) b.style.width = (left / LIMIT) * 100 + '%';
  if (left > 0) return;
  if (S.upKey !== key) { S.upKey = key; schedule(); }
  if (S.tKey !== key) {
    S.tKey = key;
    /* De host sluit de vraag (met een seconde speling voor late stemmen). Een ander doet dat alleen als de host het ruim laat liggen. */
    const host = g.host === S.pid;
    setTimeout(() => {
      const c = S.game;
      if (!c || c.status !== 'q' || qKey(c) !== key) return;
      if (!host && !awake()) { S.tKey = null; return; }
      setGame({ status: 'reveal', timeUp: true });
    }, host ? 1000 : 12000);
  }
}

/* ---------- verbinding ---------- */
function loadLib(urls, i = 0) {
  if (window.mqtt) return Promise.resolve();
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = urls[i];
    s.onload = () => res();
    s.onerror = () => (i + 1 < urls.length ? loadLib(urls, i + 1).then(res, rej) : rej(new Error('lib')));
    document.head.appendChild(s);
  });
}
function setNet(on) { const n = $('net'); n.dataset.on = on ? '1' : '0'; n.textContent = on ? 'online' : 'offline'; }
function openBroker(bi) {
  return new Promise(res => {
    if (N.c) { const old = N.c; N.c = null; try { old.end(true); } catch {} }
    N.bi = bi; N.ok = false; setNet(false);
    let c;
    try { c = window.mqtt.connect(BROKERS[bi], { clientId: 'wvo_' + Math.random().toString(36).slice(2, 12), clean: true, keepalive: 30, reconnectPeriod: 2500, connectTimeout: 9000, protocolVersion: MQV }); }
    catch { res(false); return; }
    N.c = c;
    let done = false;
    const fin = v => { if (!done) { done = true; clearTimeout(t); res(v); } };
    const t = setTimeout(() => fin(false), 10000);
    c.on('connect', () => {
      if (N.c !== c) return;
      N.ok = true; setNet(true);
      if (!S.ready) { S.ready = true; homeButtons(true); if ($('status').classList.contains('err')) setStatus(''); }
      fin(true);
    });
    c.on('close', () => { if (N.c === c) { N.ok = false; setNet(false); } });
    c.on('message', (topic, buf) => { if (N.c === c) onMsg(topic, buf); });
    c.on('error', () => {});
  });
}
function validGame(g) { return g && typeof g.code === 'string' && Array.isArray(g.order) && Array.isArray(g.cats) && typeof g.status === 'string' && typeof g.created === 'number'; }
function onMsg(topic, buf) {
  if (!topic.startsWith(PRE)) return;
  const [code, kind, id] = topic.slice(PRE.length).split('/');
  let d = null;
  if (buf && buf.length) {
    try { d = JSON.parse(new TextDecoder().decode(buf)); } catch { return; }
    if (!d || typeof d !== 'object' || Array.isArray(d)) return;
  }
  if (kind === 'req') { onReq(code, d); return; }
  if (kind === 'g') {
    if (d && !validGame(d)) return;
    N.lastG[code] = Date.now();
    N.waiters.filter(w => w.code === code).forEach(w => w.f(d));
    if (code !== S.code) return;
    if (!d) { leaveLocal('Dit spel bestaat niet meer'); return; }
    S.game = d;
  } else if (kind === 'p' && id && code === S.code) {
    if (d) { if (typeof d.name !== 'string') return; if (!d.votes || typeof d.votes !== 'object') d.votes = {}; S.players[id] = d; }
    else delete S.players[id];
  } else return;
  schedule();
}
function pub(sub, obj) {
  if (!N.c) return;
  const opts = { qos: 1, retain: true };
  if (obj && MQV === 5) opts.properties = { messageExpiryInterval: 172800 };
  N.c.publish(PRE + sub, obj ? JSON.stringify(obj) : '', opts, err => { if (err) toast('Versturen lukte niet. Check je verbinding.'); });
}
/* Wie meedoet vraagt de anderen om de stand opnieuw te sturen, zodat het ook werkt als de server berichten niet bewaart. */
function askState(code) {
  if (N.c) N.c.publish(PRE + code + '/req', JSON.stringify({ t: Date.now(), pid: S.pid }), { qos: 0, retain: false });
}
function onReq(code, d) {
  if (code !== S.code || !S.game || S.entering) return;
  const now = Date.now();
  const me = S.players[S.pid];
  if (me) pub(`${code}/p/${S.pid}`, me);
  const host = S.game.host === S.pid;
  setTimeout(() => {
    if (!S.code || S.code !== code || !S.game || (!host && (N.lastG[code] || 0) >= now)) return;
    pub(code + '/g', S.game);
    const who = d && typeof d.pid === 'string' ? d.pid : null;
    if (who && who !== S.pid && S.players[who]) pub(`${code}/p/${who}`, S.players[who]);
  }, host ? 0 : 500 + Math.random() * 1200);
}
function fetchGame(code, ms = 4500) {
  return new Promise(res => {
    const topic = PRE + code + '/g';
    let t1, t2;
    const w = { code, f: g => end(g) };
    const end = g => {
      clearTimeout(t1); clearTimeout(t2);
      N.waiters = N.waiters.filter(x => x !== w);
      if (code !== S.code && N.c) { try { N.c.unsubscribe(topic); } catch {} }
      res(g || null);
    };
    if (!N.c || !N.ok) { res(null); return; }
    N.waiters.push(w);
    t1 = setTimeout(() => end(null), ms);
    N.c.subscribe(topic, { qos: 1 }, () => { askState(code); t2 = setTimeout(() => end(null), 2800); });
  });
}
async function findGame(code) {
  let g = await fetchGame(code);
  if (g || BROKERS.length < 2) return g;
  const here = N.bi;
  if (await openBroker(1 - here)) { g = await fetchGame(code); if (g) return g; }
  await openBroker(here);
  return null;
}
async function connect(resume) {
  setStatus('Verbinden…');
  if (navigator.onLine === false) setStatus('Geen internet. Offline spelen op één telefoon kan wel.', true);
  try { await loadLib(LIBS); } catch { setStatus('Geen internet, dus online spelen lukt nu niet. Offline spelen op één telefoon kan wel.', true); return; }
  let ok = await openBroker(0);
  if (!ok && BROKERS.length > 1) ok = await openBroker(1);
  if (!ok) { setStatus('Nog geen verbinding met de spelserver. Hij blijft het proberen. Zonder internet kun je offline spelen op één telefoon.', true); return; }
  setStatus('');
  const hc = hashCode();
  if (hc) {
    $('codeIn').value = hc;
    if ($('name').value.trim()) joinGame(hc);
    else { setStatus('Vul je naam in en tik op Meedoen.'); $('name').focus(); }
  } else if (resume) joinGame(resume, true);
}

/* ---------- spel maken / meedoen ---------- */
async function createGame() {
  if (!needName()) return;
  const t = ST.pick;
  if (!canHost(t)) { openSheet(t); return; }
  if (GAMES[t].page) { goPage(t, 'go=new&spel=' + t); return; }
  if (!S.ready) { toast('Nog geen verbinding. Even geduld…'); return; }
  homeButtons(false); setStatus('Spel maken…');
  let code = genCode();
  for (let k = 0; k < 4; k++) {
    const old = await fetchGame(code, 1500);
    if (!old || Date.now() - (old.updated || 0) > 2 * 86400e3) break;
    code = genCode();
  }
  const now = Date.now();
  const base = { code, host: S.pid, hostName: S.name, status: 'lobby', r: 0, i: 0, order: [], used: [], created: now, updated: now };
  const g = t === 'ov' ? { ...base, type: 'ov', stmts: [], usedc: [], n: 10, heat: 'all', cats: [], drink: false } : { ...base, count: allRounds() ? 25 : 15, cats: DEFAULT_CATS(), drink: true };
  pub(code + '/g', g);
  await enter(code, g, true);
  setStatus(''); homeButtons(true);
}
async function joinGame(raw, resume) {
  const code = String(raw || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  if (code.length !== 4) { if (!resume) toast('Een spelcode heeft 4 letters'); return; }
  if (!resume && !needName()) return;
  if (!resume && GAMES[ST.pick].page) { goPage(ST.pick, 'join=' + code); return; }
  if (resume && !$('name').value.trim()) { ls.del('wvo-code'); return; }
  S.name = $('name').value.trim();
  if (!S.ready) { toast('Nog geen verbinding. Even geduld…'); return; }
  homeButtons(false); setStatus('Spel zoeken…');
  const g = await findGame(code);
  setStatus('');
  if (!g || (resume && Date.now() - (g.updated || 0) > 6 * 3600e3)) {
    ls.del('wvo-code');
    if (!resume) toast(`Spel ${code} niet gevonden. Klopt de code, en heb je hierboven het goede spel gekozen?`);
  } else await enter(code, g);
  homeButtons(true);
}
async function enter(code, g, fresh) {
  S.entering = true;
  S.code = code; S.game = g; S.players = {}; S.pend = null; S.arKey = null; S.adv = null; S.qSeen = {}; S.upKey = null; S.tKey = null;
  ls.set('wvo-code', code); ls.set('wvo-name', S.name); setHash(code);
  render();
  await new Promise(res => {
    const t = setTimeout(res, 2500);
    N.c.subscribe(PRE + code + '/#', { qos: 1 }, () => { clearTimeout(t); if (!fresh) askState(code); setTimeout(res, fresh ? 0 : 1500); });
  });
  if (S.code !== code) { S.entering = false; return; }
  const old = S.players[S.pid];
  const mine = old && old.gc === S.game.created ? old : null;
  setPlayer(S.pid, { name: S.name, gc: S.game.created, joined: (mine && mine.joined) || Date.now(), left: false, votes: (mine && mine.votes) || {}, rk: (mine && mine.rk) || {}, cust: (mine && mine.cust) || [], sq: seenList().join('.'), oq: ovSeenList().join('.'), av: S.av });
  S.entering = false;
  render(); wake();
}
function leaveLocal(msg) {
  if (S.code && N.c) { try { N.c.unsubscribe(PRE + S.code + '/#'); } catch {} }
  S.code = null; S.game = null; S.players = {}; S.pend = null;
  ls.del('wvo-code'); setHash(null);
  if (S.wl) { try { S.wl.release(); } catch {} S.wl = null; }
  render();
  if (msg) toast(msg);
}
function leaveGame() {
  const g = S.game;
  if (g && g.host === S.pid) {
    const next = active().find(p => p.id !== S.pid);
    if (next) setGame({ host: next.id, hostName: next.name });
  }
  const me = S.players[S.pid];
  if (me) setPlayer(S.pid, { ...me, left: true });
  leaveLocal();
}
function setGame(patch) {
  if (!S.game || !S.code) return;
  const g = { ...S.game, ...patch, updated: Date.now() };
  S.game = g; pub(S.code + '/g', g); schedule();
}
function setPlayer(id, doc) {
  if (!S.code) return;
  S.players[id] = doc; pub(`${S.code}/p/${id}`, doc); schedule();
}
async function share() {
  const url = (APP ? WEB_URL : location.origin + location.pathname) + '#' + S.code;
  const text = gType(S.game) === 'ov' ? `Doe mee met Op Volgorde! Spelcode: ${S.code}` : `Doe mee met Meeste Stemmen! Spelcode: ${S.code}`;
  try { if (navigator.share) { await navigator.share({ title: 'Wie van ons?', text, url }); return; } }
  catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(`${text}\n${url}`); toast('Link gekopieerd. Plak hem in de groepsapp.'); }
  catch { toast(`Deel deze link: ${url}`); }
}
async function wake() {
  try {
    if ((S.code || O.on) && !S.wl && 'wakeLock' in navigator && !document.hidden) {
      S.wl = await navigator.wakeLock.request('screen');
      S.wl.addEventListener('release', () => { S.wl = null; });
    }
  } catch {}
}

/* ---------- alarm voor wie te laat is ---------- */
let AC = null;
function unlockAudio() {
  try {
    if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (C) AC = new C(); }
    if (AC && AC.state === 'suspended') AC.resume();
  } catch {}
}
function siren() {
  try { if (navigator.vibrate) navigator.vibrate([500, 150, 500, 150, 900]); } catch {}
  if (!AC) return;
  try {
    if (AC.state === 'suspended') AC.resume();
    const t0 = AC.currentTime + 0.05, dur = 3.8;
    const out = AC.createGain();
    out.gain.setValueAtTime(0.0001, t0);
    out.gain.exponentialRampToValueAtTime(0.35, t0 + 0.04);
    out.gain.setValueAtTime(0.35, t0 + dur - 0.25);
    out.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    out.connect(AC.destination);
    [233, 311, 466].forEach(f => { const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(out); o.start(t0); o.stop(t0 + 0.7); });
    const sw = AC.createOscillator(); sw.type = 'square'; sw.frequency.setValueAtTime(650, t0);
    for (let k = 0; k < 8; k++) { const a = t0 + 0.75 + k * 0.38; sw.frequency.setValueAtTime(650, a); sw.frequency.linearRampToValueAtTime(1350, a + 0.19); sw.frequency.linearRampToValueAtTime(650, a + 0.38); }
    sw.connect(out); sw.start(t0 + 0.75); sw.stop(t0 + dur);
  } catch {}
}
function lateOnes(g, R) {
  if (!g.timeUp) return [];
  const voted = new Set(R.voters.map(v => v[0]));
  return active().filter(p => !voted.has(p.id)).map(p => p.id);
}
const ATTEN = ['Twintig seconden. TWINTIG. En nog steeds niks.', 'Te traag om te stemmen, snel genoeg om te atten.', 'Het glas heeft meer haast dan jij.', 'Iedereen kijkt. Niemand helpt je.', 'Volgende keer gewoon op jezelf stemmen.', 'Twijfelen kost je een glas.', 'Je telefoon was sneller dan jij. Nu je glas nog.'];
function showAtten(on, key, pid, name) {
  const el = $('atten'); if (!el) return;
  if (on) {
    const id = pid || S.pid, nm = name || S.name || nameOf(id);
    $('attenFace').innerHTML = pface(id, { eyes: 1, mouth: 3 });
    $('attenName').textContent = `Hé ${nm}!`;
    $('attenLine').textContent = pickLine(APP ? TASKS : ATTEN, (key || '') + id);
  }
  el.hidden = !on;
  if (on) { siren(); const b = el.querySelector('button'); if (b) b.focus(); }
}

/* ---------- avatars ---------- */
/* Een avatar is zes keuzes: kleur, haar, ogen, neus, mond, wangen. Alleen geldige nummers tellen, dus niemand kan via de server rare tekst in een gezicht stoppen. */
const AVN = [FACE_COLORS.length, 6, 4, 3, 4, 2];
const AV = { open: false, off: -1, cur: null };
function avOk(a) { return Array.isArray(a) && a.length === 6 && a.every((v, k) => Number.isInteger(v) && v >= 0 && v < AVN[k]) ? a : null; }
function avParts(a) { a = avOk(a); return a ? { col: FACE_COLORS[a[0]], hair: a[1], eyes: a[2], nose: a[3], mouth: a[4], cheeks: a[5] } : {}; }
function avFrom(seed) { const f = faceParts(seed); return [Math.max(0, FACE_COLORS.indexOf(f.col)), f.hair, f.eyes, f.nose, f.mouth, f.cheeks]; }
function pface(id, o, cls) { const p = S.players[id]; return face(id, { ...avParts(p && p.av), ...(o || {}) }, cls); }
function avAct(a, d) {
  if (a === 'avopen') {
    if (O.on) {
      const nm = O.cfg.names[Number(d.i)];
      if (O.phase !== 'setup' || nm == null) return;
      AV.off = Number(d.i); AV.cur = (avOk(O.cfg.av[nm.toLowerCase()]) || avFrom(offId(nm))).slice();
    } else { AV.off = -1; AV.cur = (S.av || avFrom(S.pid)).slice(); }
    AV.open = true; return rAv();
  }
  if (!AV.open) return;
  if (a === 'avset') { const k = Number(d.k), v = Number(d.v); if (k >= 0 && k < 6 && v >= 0 && v < AVN[k]) AV.cur[k] = v; return rAv(); }
  if (a === 'avrand') { AV.cur = AVN.map(n => Math.floor(Math.random() * n)); return rAv(); }
  if (a === 'avclose') { AV.open = false; return rAv(); }
  if (a === 'avdone') {
    if (AV.off >= 0) { const nm = O.cfg.names[AV.off]; if (nm != null) { O.cfg.av[nm.toLowerCase()] = AV.cur.slice(); offCfgSave(); } }
    else {
      S.av = AV.cur.slice(); ls.set('wvo-av', JSON.stringify(S.av));
      const me = S.players[S.pid];
      if (S.code && me) setPlayer(S.pid, { ...me, av: S.av });
    }
    AV.open = false; rAv(); render();
  }
}
function rAv() {
  const el = $('avedit'); if (!el) return;
  if (!AV.open) { el.hidden = true; el.innerHTML = ''; return; }
  const a = AV.cur, offName = AV.off >= 0 ? O.cfg.names[AV.off] : null;
  const seed = offName != null ? offId(offName) : S.pid;
  const row = (k, n, label) => `<div class="avrow"><span>${label}</span><div class="avopts">${Array.from({ length: n }, (_, v) => {
    const b = a.slice(); b[k] = v;
    return `<button class="avopt" data-a="avset" data-k="${k}" data-v="${v}" aria-pressed="${a[k] === v}" aria-label="${label} ${v + 1}">${face(seed, avParts(b))}</button>`;
  }).join('')}</div></div>`;
  const cols = `<div class="avrow"><span>Kleur</span><div class="avopts">${FACE_COLORS.map((c, v) => `<button class="avcol" data-a="avset" data-k="0" data-v="${v}" aria-pressed="${a[0] === v}" aria-label="Kleur ${v + 1}" style="background:${c}"></button>`).join('')}</div></div>`;
  el.innerHTML = `<div class="card avbox" role="dialog" aria-modal="true" aria-label="Avatar kiezen"><h3>${offName != null ? `Avatar van ${esc(offName)}` : 'Kies je avatar'}</h3><div class="avprev">${face(seed, avParts(a))}</div>${cols}${row(1, 6, 'Haar')}${row(2, 4, 'Ogen')}${row(3, 3, 'Neus')}${row(4, 4, 'Mond')}${row(5, 2, 'Wangen')}<div class="hostbar"><button class="btn" data-a="avdone">Klaar</button><button class="btn alt" data-a="avrand">Verras me</button></div><button class="link" data-a="avclose">Annuleren</button></div>`;
  el.hidden = false;
}

/* ---------- spelers & telling ---------- */
function inGame() { const g = S.game; return Object.entries(S.players).filter(([, p]) => p && p.gc === g.created).map(([id, p]) => ({ id, ...p })); }
function active() { return inGame().filter(p => !p.left).sort((a, b) => (a.joined || 0) - (b.joined || 0)); }
function nameOf(id) { const p = S.players[id]; return (p && p.name) || 'Iemand'; }
function names(ids) { const n = ids.map(nameOf); return n.length < 2 ? n.join('') : n.slice(0, -1).join(', ') + ' & ' + n[n.length - 1]; }
/* Gehad-lijst op deze telefoon: vraag-namen, de oudste eerst. Blijft bewaard tussen spellen. */
function seenList() { try { const a = JSON.parse(ls.get('wvo-seenq') || '[]'); return Array.isArray(a) ? a.filter(x => typeof x === 'string') : []; } catch { return []; } }
function markSeen(qi) {
  const id = QID[qi]; if (!id) return;
  const a = seenList(); if (a[a.length - 1] === id) return;
  const i = a.indexOf(id); if (i >= 0) a.splice(i, 1);
  a.push(id); ls.set('wvo-seenq', JSON.stringify(a.slice(-1000)));
}
/* Voor elke vraag die iemand in de groep al gehad heeft: hoe lang geleden (0 = net). */
function seenAges(g) {
  const age = {};
  const add = list => list.forEach((id, k) => { const a = list.length - 1 - k; if (!(id in age) || a < age[id]) age[id] = a; });
  add(seenList());
  active().forEach(p => { if (typeof p.sq === 'string') add(p.sq.split('.').filter(Boolean)); });
  (g.used || []).forEach(i => { if (QID[i]) age[QID[i]] = 0; });
  return age;
}
function pool(g) {
  const cand = Q.map((q, i) => i).filter(i => g.cats.includes(Q[i].c));
  const age = seenAges(g);
  return { cand, age, fresh: cand.filter(i => !(QID[i] in age)) };
}
function tally(g, upto) {
  const ps = inGame(), out = [];
  for (let k = 0; k <= upto && k < g.order.length; k++) {
    const key = g.r + '-' + k, counts = {}, voters = [];
    ps.forEach(p => { const t = p.votes && p.votes[key]; if (typeof t === 'string') { counts[t] = (counts[t] || 0) + 1; voters.push([p.id, t]); } });
    const top = Math.max(0, ...Object.values(counts));
    const win = top ? Object.keys(counts).filter(t => counts[t] === top) : [];
    const unan = win.length === 1 && voters.length >= 3 && top === voters.length;
    const split = top === 1 && win.length > 1;
    out.push({ k, key, q: Q[g.order[k]] || { c: 'lief', t: '?' }, counts, voters, top, win, unan, split, right: split ? [] : voters.filter(v => win.includes(v[1])).map(v => v[0]), sips: !win.length ? 0 : unan ? 4 : split ? 1 : 2 });
  }
  return out;
}
function totals(rounds) {
  const t = {};
  const T = id => (t[id] = t[id] || { pts: 0, got: 0, sips: 0, won: 0, best: null });
  rounds.forEach(r => {
    r.right.forEach(v => { T(v).pts++; });
    Object.entries(r.counts).forEach(([id, n]) => { T(id).got += n; });
    r.win.forEach(id => { const x = T(id); x.sips += r.sips; if (r.split) return; x.won++; const sh = r.top / r.voters.length; if (!x.best || sh > x.best.sh) x.best = { sh, q: r.q, n: r.top }; });
  });
  return t;
}

/* ---------- acties ---------- */
function vote(id) {
  const g = S.game; if (!g || g.status !== 'q') return;
  const key = g.r + '-' + g.i;
  if (timeLeft(g) <= 0) { toast('Te laat! De tijd is op.'); return; }
  const me = S.players[S.pid] || { name: S.name, gc: g.created, joined: Date.now(), left: false, votes: {} };
  S.pend = { key, t: id };
  setPlayer(S.pid, { ...me, left: false, votes: { ...(me.votes || {}), [key]: id } });
}
function pickOrder(g) {
  const P = pool(g);
  if (!P.cand.length) { toast('Kies minstens één categorie'); return null; }
  const n = g.count === 'all' ? P.cand.length : Math.min(g.count, P.cand.length);
  /* Eerst vragen die niemand in de groep ooit gehad heeft. Pas als die op zijn: de langst geleden geziene. */
  let order = shuffle(P.fresh.slice()).slice(0, n);
  if (order.length < n) {
    const old = P.cand.filter(i => QID[i] in P.age).sort((a, b) => P.age[QID[b]] - P.age[QID[a]]);
    order = shuffle(order.concat(old.slice(0, n - order.length)));
    toast('Bijna alle vragen gehad: er komen er een paar terug die het langst geleden zijn.');
  }
  return order;
}
function startGame() {
  const g = S.game, order = pickOrder(g);
  if (!order) return;
  setGame({ status: 'q', i: 0, order, used: [...(g.used || []), ...order].slice(-400), qAt: Date.now() });
}
function advance(from) {
  const g = S.game; if (!g || g.status !== from) return;
  const k = `${g.r}-${g.i}-${g.status}`; if (S.adv === k) return; S.adv = k;
  setGame(g.i + 1 >= g.order.length ? { status: 'end' } : { status: 'q', i: g.i + 1, qAt: Date.now() });
}
function act(a, d) {
  const g = S.game;
  if (a === 'attendone') { showAtten(false); if (O.on && O.phase === 'late') offNext(); return; }
  if (a.startsWith('av')) return avAct(a, d);
  if (a === 'pick') { if (GAMES[d.g]) { ST.pick = d.g; ls.set('wvo-pick', d.g); rGames(); } return; }
  if (a === 'sheet') { if (GAMES[d.g]) openSheet(d.g); return; }
  if (a === 'count' && lockedCount(d.v === 'all' ? 'all' : Number(d.v))) { openSheet('wvo'); return; }
  if (a === 'buy') return buyGame(d.g || ST.sheet || 'ov');
  if (a === 'restore') return restoreBuys();
  if (a === 'sheetclose') { ST.sheet = null; return rSheet(); }
  if (O.on) return offAct(a, d);
  if (a === 'offline') return offEnter();
  if (a === 'new') return createGame();
  if (a === 'join') return joinGame($('codeIn').value);
  if (!g) return;
  if (a === 'share') return share();
  if (a === 'leave') return leaveGame();
  if (a === 'home') { const me = S.players[S.pid]; if (me) setPlayer(S.pid, { ...me, left: true }); return leaveLocal(); }
  if (a === 'kick') { if (g.host === S.pid) { const p = S.players[d.id]; if (p) setPlayer(d.id, { ...p, left: true }); } return; }
  if (gType(g) === 'ov') return ovAct(a, d);
  if (a === 'vote') return vote(d.id);
  if (g.host !== S.pid) return;
  if (a === 'count') return setGame({ count: d.v === 'all' ? 'all' : Number(d.v) });
  if (a === 'drink') return setGame({ drink: !g.drink });
  if (a === 'cat') return setGame({ cats: g.cats.includes(d.id) ? g.cats.filter(x => x !== d.id) : [...g.cats, d.id] });
  if (a === 'start') return startGame();
  if (a === 'reveal') { if (g.status === 'q') setGame({ status: 'reveal', timeUp: false }); return; }
  if (a === 'skip') return advance('q');
  if (a === 'next') return advance('reveal');
  if (a === 'again') return setGame({ status: 'lobby', r: (g.r || 0) + 1, i: 0, order: [] });
}

/* ---------- schermen ---------- */
function show(id) {
  for (const s of ['home', 'lobby', 'play', 'reveal', 'end']) $(s).hidden = s !== id;
  if (S.shown !== id) { S.shown = id; window.scrollTo(0, 0); }
}
function render() {
  if (O.on) { rOff(); return; }
  const g = S.game;
  theme(S.code && g ? gType(g) : null);
  if ((!g || g.status !== 'reveal') && $('atten') && !$('atten').hidden) showAtten(false);
  if (!S.code || !g) { $('hcode').textContent = ''; show('home'); return; }
  const me = S.players[S.pid];
  if (!S.entering && me && me.gc === g.created && me.left) { leaveLocal('Je bent uit het spel gehaald'); return; }
  $('hcode').textContent = g.code;
  if (gType(g) === 'ov') { rOv(g); return; }
  if ((g.status === 'q' || g.status === 'reveal') && g.order[g.i] != null) markSeen(g.order[g.i]);
  if (g.status === 'lobby') rLobby(g);
  else if (g.status === 'q') rQ(g);
  else if (g.status === 'reveal') rReveal(g);
  else rEnd(g);
}
function rLobby(g) {
  const ps = active(), host = g.host === S.pid, P = pool(g), tot = P.cand.length;
  const n = g.count === 'all' ? tot : Math.min(g.count, tot);
  let h = lobbyCode(g) + lobbyPlayers(g, ps, host, 2);
  if (host) {
    h += `<div class="card"><h3>Instellingen</h3>
<div class="row"><span>Aantal vragen</span><div class="seg">${countBtns(g)}</div></div>
<div class="row"><span>${APP ? 'Strafmodus' : 'Drankspel'}</span><button class="switch" data-a="drink" aria-pressed="${!!g.drink}" aria-label="${APP ? 'Strafmodus' : 'Drankspel'} aan of uit"></button></div>
<div class="row" style="margin-bottom:8px"><span>Categorieën</span></div>
<div class="chips">${QCATS.map(c => `<button class="chip${c.spicy ? ' spicy' : ''}" data-a="cat" data-id="${c.id}" aria-pressed="${g.cats.includes(c.id)}">${esc(c.label)}</button>`).join('')}</div>
<p class="small" style="margin:12px 0 0">${n} vragen${g.cats.includes('ondeugend') ? ', inclusief 18+' : ', zonder 18+'}. Nog ${P.fresh.length} van de ${tot} vragen zijn nieuw voor deze groep. Je hebt 20 seconden per vraag${g.drink ? (APP ? '; wie te laat is, krijgt een strafopdracht' : '; wie te laat is, moet atten') : ''}.</p></div>
<button class="btn" data-a="start"${ps.length < 2 || !tot ? ' disabled' : ''}>${ps.length < 2 ? 'Wachten op spelers…' : 'Start het spel'}</button>`;
  } else {
    h += `<div class="card wait"><p>Wachten tot ${esc(g.hostName || 'de host')} het spel start…</p><p class="small" style="margin-top:6px">${n} vragen · 20 seconden per vraag · ${g.drink ? (APP ? 'strafmodus aan' : 'drankspel aan') : (APP ? 'zonder strafmodus' : 'zonder drankspel')} · ${g.cats.includes('ondeugend') ? 'met 18+' : 'zonder 18+'}</p></div>`;
  }
  h += `<button class="link" data-a="leave">Spel verlaten</button>`;
  $('lobbyBox').innerHTML = h; show('lobby');
}
function rQ(g) {
  const key = g.r + '-' + g.i, q = Q[g.order[g.i]] || { c: 'lief', t: '?' }, ps = active();
  if (S.pend && S.pend.key !== key) S.pend = null;
  const mine = S.pend ? S.pend.t : ((S.players[S.pid] && S.players[S.pid].votes) || {})[key];
  const voted = ps.filter(p => (p.votes || {})[key] || (p.id === S.pid && mine));
  const left = timeLeft(g), up = left <= 0;
  let h = `<div class="top"><span>Vraag ${g.i + 1} van ${g.order.length}</span><span class="cat">${esc((CAT[q.c] || CAT.lief).label)}</span></div>
<div class="prog"><i style="width:${(g.i / g.order.length) * 100}%"></i></div>
<div class="card qcard"><h2>${esc(q.t)}</h2></div>
<div class="timer${left <= 5000 ? ' low' : ''}" role="timer" aria-label="Seconden over"><b id="tnum">${Math.ceil(left / 1000)}</b><span class="tbar"><i id="tbar" style="width:${(left / LIMIT) * 100}%"></i></span></div>
<p class="hint">${up ? (mine ? 'Tijd is op! Je stem is binnen.' : 'Tijd is op! Je was te laat.') : mine ? 'Gestemd! Wisselen kan tot de tijd op is.' : 'Tik op wie het best past. Op jezelf stemmen mag.'}</p>
<div class="picks">${ps.map(p => `<button class="pick" data-a="vote" data-id="${esc(p.id)}" aria-pressed="${mine === p.id}"${up ? ' disabled' : ''}>${pface(p.id)}<span>${esc(p.name)}</span></button>`).join('')}</div>
<div class="voted"><span>Gestemd: ${voted.length} van ${ps.length}</span>${ps.map(p => pface(p.id, null, voted.includes(p) ? 'on' : '')).join('')}</div>`;
  if (g.host === S.pid) h += `<div class="hostbar"><button class="btn" data-a="reveal">${voted.length < ps.length ? 'Uitslag nu tonen' : 'Uitslag tonen'}</button><button class="btn alt" data-a="skip">Overslaan</button></div>`;
  else h += `<p class="note">De uitslag komt zodra iedereen heeft gestemd of de tijd op is.</p>`;
  $('playBox').innerHTML = h; show('play');
  const qk = qKey(g);
  if (ps.length && voted.length >= ps.length && S.arKey !== qk) {
    S.arKey = qk;
    const host = g.host === S.pid;
    setTimeout(() => {
      const n = S.game;
      if (!n || n.status !== 'q' || qKey(n) !== qk) return;
      if (!host && !awake()) { S.arKey = null; schedule(); return; }
      setGame({ status: 'reveal', timeUp: false });
    }, host ? 900 : 6000);
  }
}
function rReveal(g) {
  const R = tally(g, g.i)[g.i];
  if (!R) return;
  let h = `<div class="top"><span>Vraag ${g.i + 1} van ${g.order.length}</span><span class="cat">${esc((CAT[R.q.c] || CAT.lief).label)}</span></div><p class="qsmall">${esc(R.q.t)}</p>`;
  if (!R.win.length) h += `<div class="card win"><h2>Niemand stemde</h2><p>Saai! Door naar de volgende.</p></div>`;
  else if (R.split) {
    h += `<div class="card win" data-k="${esc(R.key)}"><div class="faces">${R.win.map(id => pface(id)).join('')}</div><h2>Geen winnaar</h2><p>${esc(pickLine(LINES.split, R.key))}</p></div>`;
    if (g.drink) h += `<div class="drink">${esc(names(R.win))} ${APP ? `${R.win.length > 1 ? 'krijgen' : 'krijgt'} 1 strafpunt` : `${R.win.length > 1 ? 'drinken' : 'drinkt'} 1 slok`}</div>`;
  } else {
    let line = R.unan ? pickLine(LINES.unan, R.key) : R.win.length > 1 ? pickLine(LINES.tie, R.key) : pickLine(LINES.one, R.key);
    if (R.win.length === 1 && R.voters.some(v => v[0] === R.win[0] && v[1] === R.win[0])) line += ' En stemde zelf ook nog mee.';
    h += `<div class="card win" data-k="${esc(R.key)}"><div class="faces">${R.win.map(id => pface(id)).join('')}</div><h2>${esc(names(R.win))}</h2><p>${R.top} van de ${R.voters.length} stemmen. ${esc(line)}</p></div>`;
    if (g.drink) h += `<div class="drink">${esc(names(R.win))} ${APP ? `${R.win.length > 1 ? 'krijgen' : 'krijgt'} ${pts(R.sips)}` : `${R.win.length > 1 ? 'drinken' : 'drinkt'} ${R.sips} slokken`}${R.unan ? ', want unaniem' : ''}</div>`;
  }
  const late = g.drink ? lateOnes(g, R) : [];
  if (late.length) h += `<div class="drink atten-line"><span class="lf">${late.map(id => pface(id, { eyes: 1, mouth: 3 })).join('')}</span><span>${APP ? 'Te laat, dus een strafopdracht' : 'Te laat, dus atten'}: ${esc(names(late))}</span></div>`;
  const mv = ((S.players[S.pid] && S.players[S.pid].votes) || {})[R.key];
  if (!O.on) h += `<p class="you">${!mv ? (late.includes(S.pid) ? (APP ? 'Jij was te laat. Strafopdracht!' : 'Jij was te laat. Atten!') : 'Jij stemde niet.') : !R.split && R.right.includes(S.pid) ? 'Goed gegokt! Je zat bij de meerderheid.' : `Jij stemde op ${esc(nameOf(mv))}.`}</p>`;
  const bars = Object.entries(R.counts).sort((a, b) => b[1] - a[1]);
  if (bars.length) h += `<div class="card"><h3>Stemmen</h3><div class="bars">${bars.map(([id, n]) => `<div class="brow">${pface(id)}<span>${esc(nameOf(id))}</span><span class="tr"><i style="width:${(n / R.voters.length) * 100}%"></i></span><b>${n}</b></div>`).join('')}</div></div>`;
  if (g.host === S.pid) h += `<button class="btn" data-a="next">${g.i + 1 >= g.order.length ? 'Naar de eindstand' : 'Volgende vraag'}</button>`;
  else h += `<p class="note" style="margin-bottom:12px">Wachten tot ${esc(g.hostName || 'de host')} doorgaat…</p>`;
  const box = $('revealBox');
  const keep = box.querySelector('.win') && box.querySelector('.win').dataset.k === R.key;
  box.innerHTML = h;
  if (keep) { const w = box.querySelector('.win'); if (w) w.style.animation = 'none'; }
  show('reveal');
  const ak = `${g.code}-${g.created}-${R.key}`;
  if (!O.on && late.includes(S.pid) && ls.get('wvo-alarm') !== ak) { ls.set('wvo-alarm', ak); showAtten(true, R.key); }
}
/* ---------- eindtitels: op basis van hoe het spel liep ---------- */
const CAT_TITLE = { looks: 'Opvallende Verschijning', gewoontes: 'Rare Snuiter', genant: 'Wandelende Blunder', karakter: 'Dramamachine', feest: 'Feestbeest', geld: 'Toekomstig Failliet', toekomst: 'Grote Belofte', online: 'Schermzombie', reis: 'Vakantieramp', eten: 'Smulpaap', vroeger: 'Schoolpleinlegende', watals: 'Rampenfilmheld', liefde: 'Hartenbreker', eerlijk: 'Slechterik van de Avond', lief: 'Groepsknuffel', ondeugend: 'Stoute Schoen' };
const FALLBACK = [
  ['Grijze Muis', s => `Kreeg ${s.got} ${s.got === 1 ? 'stem' : 'stemmen'} en viel verder nergens op. Knap gedaan.`],
  ['Stille Kracht', s => `Stemde ${s.cast}× en hield zich verder verdacht rustig.`],
  ['Mysterieuze Gast', () => 'Niemand weet precies wat diegene vanavond heeft gedaan.'],
  ['Middenmoter', s => `${s.got} ${s.got === 1 ? 'stem' : 'stemmen'}. Niet te veel, niet te weinig. Typisch.`],
  ['Wildcard', () => 'Onvoorspelbaar. Houd deze in de gaten.']
];
function endTitles(g, ps, rounds, tot) {
  const st = {};
  ps.forEach(p => { st[p.id] = { got: 0, wins: 0, unan: 0, self: 0, cast: 0, maj: 0, lone: 0, miss: 0, sips: (tot[p.id] || {}).sips || 0, cat: {}, to: {} }; });
  rounds.forEach(r => {
    if (!r.voters.length) return;
    const voted = new Set(r.voters.map(v => v[0]));
    ps.forEach(p => { if (!voted.has(p.id)) st[p.id].miss++; });
    Object.entries(r.counts).forEach(([id, n]) => { const s = st[id]; if (s) { s.got += n; s.cat[r.q.c] = (s.cat[r.q.c] || 0) + n; } });
    if (!r.split) r.win.forEach(id => { const s = st[id]; if (s) { s.wins++; if (r.unan) s.unan++; } });
    r.voters.forEach(([v, t]) => {
      const s = st[v]; if (!s) return;
      s.cast++;
      if (v === t) s.self++; else s.to[t] = (s.to[t] || 0) + 1;
      if (!r.split && r.win.includes(t)) s.maj++;
      if (r.counts[t] === 1 && r.voters.length >= 3) s.lone++;
    });
  });
  const fav = s => Object.entries(s.to).sort((x, y) => y[1] - x[1])[0];
  const A = [
    ['Hoofdverdachte', s => s.got >= 3 ? s.got : null, s => `Kreeg ${s.got} stemmen. Niemand kreeg er meer.`],
    ['Volksvijand Nummer 1', s => s.unan ? s.unan * 100 + s.got : null, s => `Werd ${s.unan}× unaniem gekozen. De groep is eruit.`],
    ['Narcist', s => s.self >= 2 ? s.self : null, s => `Stemde ${s.self}× op zichzelf. Zelfkennis of zelfliefde?`],
    ['Stalker', s => { const f = fav(s); return f && f[1] >= 3 && f[1] >= s.cast * 0.4 ? f[1] : null; }, s => { const f = fav(s); return `Stemde ${f[1]}× op ${nameOf(f[0])}. Is alles goed thuis?`; }],
    [g.drink && !APP ? 'Atkampioen' : 'Slome Duikelaar', s => s.miss >= 2 ? s.miss : null, s => `Was ${s.miss}× te laat met stemmen.${g.drink && !APP ? ' Proost.' : ''}`]
  ];
  const LATE = [
    ['Dwarsligger', s => s.lone >= 2 ? s.lone : null, s => `Stemde ${s.lone}× als enige op iemand. Ziet dingen die wij niet zien.`],
    ['Kuddedier', s => s.cast >= 4 && s.maj / s.cast >= 0.6 ? s.maj / s.cast : null, s => `Stemde ${s.maj} van de ${s.cast} keer met de meerderheid mee. Eigen mening? Nooit van gehoord.`],
    [APP ? 'Strafkoning' : 'Bodemloze Put', s => g.drink && s.sips >= 6 ? s.sips : null, s => APP ? `Verzamelde ${s.sips} strafpunten. Niemand deed het beter, of slechter.` : `Moest ${s.sips} slokken drinken. Hydrateren is belangrijk.`],
    ['Onschuldig Lammetje', s => s.got === 0 ? 1 : null, () => 'Kreeg de hele avond geen enkele stem. Verdacht.']
  ];
  const out = {};
  const award = list => list.forEach(([t, sc, why]) => {
    let best = null, bs = -Infinity;
    ps.forEach(p => { if (out[p.id]) return; const v = sc(st[p.id]); if (v != null && v > bs) { bs = v; best = p.id; } });
    if (best) out[best] = { t, why: why(st[best]) };
  });
  award(A);
  /* Wie nog niks heeft, krijgt een titel bij de soort vragen waarop die de meeste stemmen kreeg. */
  const used = new Set(), cand = [];
  ps.forEach(p => { Object.entries(st[p.id].cat).forEach(([c, n]) => { if (n >= 2 && CAT[c]) cand.push([p.id, c, n]); }); });
  cand.sort((x, y) => y[2] - x[2]);
  cand.forEach(([id, c, n]) => { if (out[id] || used.has(c)) return; used.add(c); out[id] = { t: CAT_TITLE[c] || CAT[c].label, why: `Scoorde ${n} stemmen bij de vragen uit ${CAT[c].label}.` }; });
  award(LATE);
  let f = 0;
  ps.forEach(p => { if (!out[p.id]) { const [t, why] = FALLBACK[f++ % FALLBACK.length]; out[p.id] = { t, why: why(st[p.id]) }; } });
  return out;
}
function rEnd(g) {
  const rounds = tally(g, g.order.length - 1), tot = totals(rounds);
  const ps = inGame().filter(p => !p.left || tot[p.id]).sort((a, b) => (a.joined || 0) - (b.joined || 0) || (a.id < b.id ? -1 : 1));
  const T = endTitles(g, ps, rounds, tot);
  let h = `<h2 class="title">Jullie titels</h2><p class="hint">Geen winnaars vanavond, alleen bewijs.</p><div class="card">${ps.map(p => {
    const t = T[p.id], sips = (tot[p.id] || {}).sips || 0;
    const extra = g.drink && sips && t.t !== 'Bodemloze Put' && t.t !== 'Strafkoning' ? ` · ${APP ? pts(sips) : `${sips} ${sips === 1 ? 'slok' : 'slokken'}`}` : '';
    return `<div class="award">${pface(p.id)}<div><b>${esc(p.name)}</b><span class="ttl">${esc(t.t)}</span><small>${esc(t.why)}${extra}</small></div></div>`;
  }).join('')}</div>`;
  if (g.host === S.pid) h += `<button class="btn" data-a="again">Nog een potje</button>`;
  else h += `<p class="note" style="margin-bottom:12px">${esc(g.hostName || 'De host')} kan een nieuw potje starten.</p>`;
  h += `<button class="btn alt" data-a="home">Terug naar start</button>`;
  $('endBox').innerHTML = h; show('end');
}

/* ---------- offline: één telefoon gaat rond ---------- */
/* Zonder internet speelt de groep op één telefoon. Iedereen stemt om de beurt, stiekem, en geeft de telefoon door.
   De uitslag en de titels gebruiken dezelfde telling als het online spel. */
const O = { on: false, phase: 'setup', cfg: null, turn: [], k: 0, sel: null, late: [], until: 0 };
const offId = name => 'o-' + name.toLowerCase();
function offCfg() {
  let c = null;
  try { c = JSON.parse(ls.get('wvo-off') || 'null'); } catch {}
  c = c && typeof c === 'object' ? c : {};
  const names = Array.isArray(c.names) ? c.names.filter(n => typeof n === 'string' && n.trim()).slice(0, 12) : [];
  const cats = Array.isArray(c.cats) ? c.cats.filter(id => CAT[id]) : DEFAULT_CATS();
  /* Nieuwe categorieën sinds de vorige keer staan meteen aan. */
  const known = Array.isArray(c.known) ? c.known : ['looks', 'gewoontes', 'genant', 'karakter', 'feest', 'geld', 'toekomst', 'online', 'watals', 'liefde', 'eerlijk', 'lief', 'ondeugend'];
  QCATS.forEach(x => { if (!known.includes(x.id) && !cats.includes(x.id)) cats.push(x.id); });
  const av = {};
  if (c.av && typeof c.av === 'object') Object.keys(c.av).forEach(k => { const a = avOk(c.av[k]); if (a) av[k] = a; });
  const cust = Array.isArray(c.cust) ? c.cust.filter(t => typeof t === 'string' && t.trim()).map(t => t.slice(0, 120)).slice(0, 30) : [];
  return { names, count: c.count === 'all' || [15, 25, 40].includes(c.count) ? c.count : 15, drink: c.drink !== false, cats: cats.length ? cats : DEFAULT_CATS(), av,
    ovn: [10, 20, 30].includes(c.ovn) ? c.ovn : 10, heat: OV_HEAT.some(h => h[0] === c.heat) ? c.heat : 'all', cust };
}
function offCfgSave() {
  const g = S.game;
  if (g && gType(g) === 'ov') { O.cfg.ovn = g.n || 10; O.cfg.heat = g.heat || 'all'; }
  else if (g) { O.cfg.count = g.count; O.cfg.drink = g.drink; O.cfg.cats = g.cats; }
  ls.set('wvo-off', JSON.stringify({ names: O.cfg.names, count: O.cfg.count, drink: O.cfg.drink, cats: O.cfg.cats, av: O.cfg.av, known: QCATS.map(x => x.id), ovn: O.cfg.ovn, heat: O.cfg.heat, cust: O.cfg.cust || [] }));
}
function offSave() {
  if (!O.on || O.phase === 'setup') { ls.del('wvo-offgame'); return; }
  ls.set('wvo-offgame', JSON.stringify({ t: Date.now(), phase: O.phase, turn: O.turn, k: O.k, late: O.late, game: S.game, players: S.players }));
}
function offEnter() {
  const t = ST.pick;
  if (!canHost(t)) { openSheet(t); return; }
  if (GAMES[t].test) { toast('Dit spel speel je ieder op je eigen telefoon.'); return; }
  if (GAMES[t].page) { goPage(t, 'go=local'); return; }
  const me = $('name').value.trim();
  O.on = true; O.cfg = offCfg(); O.phase = 'setup';
  if (me && !O.cfg.names.some(n => n.toLowerCase() === me.toLowerCase())) O.cfg.names.unshift(me);
  O.cfg.names = O.cfg.names.slice(0, 12);
  const now = Date.now();
  const base = { code: '', host: S.pid, hostName: '', status: 'lobby', r: 0, i: 0, order: [], used: [], created: now, updated: now, timeUp: false };
  S.game = t === 'ov' ? { ...base, type: 'ov', stmts: [], usedc: [], n: O.cfg.ovn, heat: O.cfg.heat, cats: [], drink: false } : { ...base, count: lockedCount(O.cfg.count) ? 15 : O.cfg.count, cats: O.cfg.cats, drink: O.cfg.drink };
  S.players = {};
  offCfgSave(); setHash(null);
  render(); wake();
}
function offExit() {
  O.on = false; O.phase = 'setup';
  ls.del('wvo-offgame');
  S.game = null; S.players = {};
  if (S.wl) { try { S.wl.release(); } catch {} S.wl = null; }
  render();
}
function offAdd() {
  const inp = $('oname'); if (!inp) return;
  const nm = inp.value.trim().slice(0, 16);
  if (!nm) { inp.focus(); return; }
  if (O.cfg.names.some(n => n.toLowerCase() === nm.toLowerCase())) { toast('Die naam staat er al'); return; }
  if (O.cfg.names.length >= 12) { toast('Maximaal 12 spelers'); return; }
  O.cfg.names.push(nm); offCfgSave();
  inp.value = '';
  render();
  const n2 = $('oname'); if (n2) n2.focus();
}
function offStartGame() {
  if (gType(S.game) === 'ov') return ovOffStart();
  const g = S.game;
  if (O.cfg.names.length < 2) { toast('Voeg minstens 2 spelers toe'); return; }
  const order = pickOrder(g);
  if (!order) return;
  S.players = {};
  O.cfg.names.forEach((n, j) => { S.players[offId(n)] = { name: n, gc: g.created, joined: j + 1, left: false, votes: {}, av: O.cfg.av[n.toLowerCase()] || null }; });
  S.game = { ...g, status: 'q', i: 0, order, used: [...(g.used || []), ...order].slice(-400), timeUp: false, updated: Date.now() };
  offQuestion();
}
function offQuestion() {
  const g = S.game, ps = active();
  const start = ((g.r || 0) * 3 + g.i) % ps.length; /* wie begint schuift elke vraag een plek op */
  O.turn = ps.map((_, j) => ps[(start + j) % ps.length].id);
  O.k = 0; O.sel = null; O.late = [];
  g.status = 'q'; g.timeUp = false;
  O.phase = 'pass';
  offSave(); render();
}
function offVoteFor(target) {
  const g = S.game, p = S.players[O.turn[O.k]];
  if (p) p.votes = { ...(p.votes || {}), [g.r + '-' + g.i]: target };
}
function offNext() {
  O.k++; O.sel = null;
  if (O.k >= O.turn.length) { S.game.status = 'reveal'; S.game.timeUp = O.late.length > 0; O.phase = 'reveal'; }
  else O.phase = 'pass';
  offSave(); render();
}
function offTimeout() {
  const id = O.turn[O.k], p = S.players[id];
  if (O.sel) { offVoteFor(O.sel); toast('Tijd op! Je keuze telt.'); offNext(); return; }
  O.late.push(id);
  if (S.game.drink) {
    O.phase = 'late'; offSave(); render();
    showAtten(true, S.game.r + '-' + S.game.i, id, p ? p.name : '');
  } else {
    toast(`${p ? p.name : 'Iemand'} was te laat`);
    offNext();
  }
}
function offTick() {
  if (O.phase !== 'vote' || gType(S.game) === 'ov') return;
  const left = Math.max(0, O.until - Date.now());
  const n = $('tnum'), b = $('tbar');
  if (n) { n.textContent = Math.ceil(left / 1000); n.parentNode.classList.toggle('low', left <= 5000); }
  if (b) b.style.width = (left / LIMIT) * 100 + '%';
  if (left <= 0) offTimeout();
}
function offAdvance() {
  const g = S.game;
  if (g.i + 1 >= qCount(g)) { g.status = 'end'; O.phase = 'end'; offSave(); render(); return; }
  g.i++;
  offQuestion();
}
function offStop() {
  const g = S.game;
  const keep = O.phase === 'reveal' ? g.i + 1 : g.i; /* een vraag die nog liep telt niet mee */
  if (gType(g) === 'ov') g.stmts = (g.stmts || []).slice(0, keep); else g.order = g.order.slice(0, keep);
  if (!keep) { g.status = 'lobby'; g.i = 0; O.phase = 'setup'; offSave(); render(); return; }
  g.i = keep - 1; g.status = 'end'; O.phase = 'end';
  offSave(); render();
}
function offAct(a, d) {
  const g = S.game;
  if (a === 'oback' || a === 'home') return offExit();
  if (gType(g) === 'ov' && ovOffAct(a, d) !== false) return;
  if (O.phase === 'setup') {
    if (a === 'oadd') return offAdd();
    if (a === 'odel') { O.cfg.names.splice(Number(d.i), 1); offCfgSave(); return render(); }
    if (a === 'count') { g.count = d.v === 'all' ? 'all' : Number(d.v); offCfgSave(); return render(); }
    if (a === 'drink') { g.drink = !g.drink; offCfgSave(); return render(); }
    if (a === 'cat') { g.cats = g.cats.includes(d.id) ? g.cats.filter(x => x !== d.id) : [...g.cats, d.id]; offCfgSave(); return render(); }
    if (a === 'start') return offStartGame();
    return;
  }
  if (a === 'oshow' && O.phase === 'pass') { O.phase = 'vote'; O.sel = null; O.until = Date.now() + LIMIT; offSave(); return render(); }
  if (a === 'opick' && O.phase === 'vote' && S.players[d.id]) { O.sel = d.id; return render(); }
  if (a === 'ovote' && O.phase === 'vote' && O.sel) { offVoteFor(O.sel); return offNext(); }
  if (a === 'skip' && (O.phase === 'pass' || O.phase === 'vote')) return offAdvance();
  if (a === 'ostop') return offStop();
  if (a === 'next' && O.phase === 'reveal') return offAdvance();
  if (a === 'again' && O.phase === 'end') {
    S.game = { ...g, status: 'lobby', r: (g.r || 0) + 1, i: 0, order: [], ...(gType(g) === 'ov' ? { stmts: [] } : {}), updated: Date.now() };
    O.phase = 'setup'; offSave(); return render();
  }
}
function offRestore() {
  let st = null;
  try { st = JSON.parse(ls.get('wvo-offgame') || 'null'); } catch {}
  if (!st || !validGame(st.game) || !st.players || typeof st.players !== 'object' || Date.now() - (st.t || 0) > 12 * 3600e3) { ls.del('wvo-offgame'); return false; }
  O.on = true; O.cfg = offCfg();
  S.game = st.game; S.players = st.players;
  O.turn = Array.isArray(st.turn) ? st.turn.filter(id => S.players[id]) : [];
  O.k = Number(st.k) || 0; O.late = Array.isArray(st.late) ? st.late : []; O.sel = null;
  O.phase = ['pass', 'vote', 'late', 'reveal', 'end'].includes(st.phase) ? st.phase : 'pass';
  if ((O.phase === 'pass' || O.phase === 'vote' || O.phase === 'late') && !O.turn.length) { offQuestion(); return true; }
  if (O.phase === 'vote') O.phase = 'pass'; /* na herladen niet zomaar iemands stemscherm open laten staan */
  if (O.phase === 'late') { offNext(); return true; }
  render();
  return true;
}
function rOff() {
  const g = S.game;
  $('hcode').textContent = '';
  theme(gType(g));
  if (gType(g) === 'ov') {
    if (O.phase === 'setup') rOvOffSetup(g);
    else if (O.phase === 'reveal') rOvReveal(g);
    else if (O.phase === 'end') rOvEnd(g);
    else rOvOffQ(g);
    return;
  }
  if (O.phase === 'setup') rOffSetup(g);
  else if (O.phase === 'reveal') rReveal(g);
  else if (O.phase === 'end') rEnd(g);
  else rOffQ(g);
}
function offPlayersCard(names, min) {
  return `<div class="card"><h3>Spelers (${names.length})</h3><ul class="plist">${names.map((nm, j) => `<li><button class="avbtn" data-a="avopen" data-i="${j}" aria-label="Avatar van ${esc(nm)} kiezen">${face(offId(nm), avParts(O.cfg.av[nm.toLowerCase()]))}</button>${esc(nm)}<button class="kick" data-a="odel" data-i="${j}" aria-label="${esc(nm)} verwijderen">×</button></li>`).join('')}</ul>
<div class="addrow"><input class="in" id="oname" maxlength="16" autocomplete="off" placeholder="Naam" aria-label="Naam van een speler"><button class="btn alt" data-a="oadd">Toevoegen</button></div>
<p class="small" style="margin:10px 0 0">Tik op een gezicht om de avatar te kiezen.${names.length < 3 ? (min > 2 ? ' Je hebt minstens 3 spelers nodig.' : ' Met 3 of meer spelers wordt het pas echt spannend.') : ''}</p></div>`;
}
function rOffSetup(g) {
  const names = O.cfg.names, P = pool(g), tot = P.cand.length;
  const n = g.count === 'all' ? tot : Math.min(g.count, tot);
  const old = $('oname') ? $('oname').value : '';
  let h = `<div class="card offhead"><h3>Offline spelen</h3><p>Geen internet nodig. Eén telefoon gaat rond: iedereen stemt om de beurt, stiekem, en geeft hem dan door.</p></div>`;
  h += offPlayersCard(names, 2);
  h += `<div class="card"><h3>Instellingen</h3>
<div class="row"><span>Aantal vragen</span><div class="seg">${countBtns(g)}</div></div>
<div class="row"><span>${APP ? 'Strafmodus' : 'Drankspel'}</span><button class="switch" data-a="drink" aria-pressed="${!!g.drink}" aria-label="${APP ? 'Strafmodus' : 'Drankspel'} aan of uit"></button></div>
<div class="row" style="margin-bottom:8px"><span>Categorieën</span></div>
<div class="chips">${QCATS.map(c => `<button class="chip${c.spicy ? ' spicy' : ''}" data-a="cat" data-id="${c.id}" aria-pressed="${g.cats.includes(c.id)}">${esc(c.label)}</button>`).join('')}</div>
<p class="small" style="margin:12px 0 0">${n} vragen${g.cats.includes('ondeugend') ? ', inclusief 18+' : ', zonder 18+'}. Nog ${P.fresh.length} van de ${tot} vragen zijn nieuw op deze telefoon. Iedereen heeft 20 seconden om te stemmen${g.drink ? (APP ? '; wie te laat is, krijgt een strafopdracht' : '; wie te laat is, moet atten') : ''}.</p></div>
<button class="btn" data-a="start"${names.length < 2 || !tot ? ' disabled' : ''}>${names.length < 2 ? 'Voeg minstens 2 spelers toe' : 'Start het spel'}</button>
<button class="link" data-a="oback">Terug</button>`;
  $('lobbyBox').innerHTML = h; show('lobby');
  if (old && $('oname')) $('oname').value = old;
}
function rOffQ(g) {
  const q = Q[g.order[g.i]] || { c: 'lief', t: '?' }, ps = active();
  const who = O.turn[O.k], p = S.players[who] || { name: '?' };
  markSeen(g.order[g.i]);
  let h = `<div class="top"><span>Vraag ${g.i + 1} van ${g.order.length}</span><span class="cat">${esc((CAT[q.c] || CAT.lief).label)}</span></div>
<div class="prog"><i style="width:${(g.i / g.order.length) * 100}%"></i></div>
<div class="card qcard"><h2>${esc(q.t)}</h2></div>`;
  if (O.phase === 'pass') {
    h += `<div class="card pass">${pface(who)}<p>Geef de telefoon aan</p><h2>${esc(p.name)}</h2><p class="small">${O.k ? 'Niet meekijken bij de anderen!' : `${esc(p.name)} begint. Niet meekijken!`}</p><button class="btn" data-a="oshow">Ik ben ${esc(p.name)}</button></div>
<div class="voted"><span>Gestemd: ${O.k} van ${O.turn.length}</span>${O.turn.map((id, j) => pface(id, null, j < O.k ? 'on' : '')).join('')}</div>
<div class="hostbar"><button class="btn alt" data-a="skip">Vraag overslaan</button><button class="btn alt" data-a="ostop">Stoppen</button></div>`;
  } else {
    const left = Math.max(0, O.until - Date.now());
    h += `<div class="timer${left <= 5000 ? ' low' : ''}" role="timer" aria-label="Seconden over"><b id="tnum">${Math.ceil(left / 1000)}</b><span class="tbar"><i id="tbar" style="width:${(left / LIMIT) * 100}%"></i></span></div>
<p class="hint">${esc(p.name)}, tik op wie het best past. Op jezelf stemmen mag.</p>
<div class="picks">${ps.map(x => `<button class="pick" data-a="opick" data-id="${esc(x.id)}" aria-pressed="${O.sel === x.id}">${pface(x.id)}<span>${esc(x.name)}</span></button>`).join('')}</div>
<button class="btn" data-a="ovote"${O.sel ? '' : ' disabled'}>${O.sel && S.players[O.sel] ? `Stem op ${esc(S.players[O.sel].name)} en geef door` : 'Kies eerst iemand'}</button>`;
  }
  $('playBox').innerHTML = h; show('play');
}

/* ---------- spellen, aankopen en de startpagina ---------- */
/* Meeste Stemmen is gratis met rondes van 15 vragen; langere rondes (25, 40, alles) ontgrendel je één keer in de app.
   Extra spellen zoals Op Volgorde en Krabbel koop je ook één keer. Alleen de host heeft een aankoop nodig, de rest doet gratis mee.
   Krabbel (tekenen en raden) heeft een eigen pagina in de map krabbel/; de startpagina stuurt je daarheen.
   Op de website staan alle spellen gratis open, ook om zelf te starten. */
const GAMES = {
  wvo: { name: 'Meeste Stemmen', sub: 'Stem stiekem op wie het best bij de vraag past', min: 2, full: 'io.github.puria1998.wievanons.meestestemmen', price: '€ 1,99', tag: 'alle rondes' },
  ov: { name: 'Op Volgorde', sub: 'Zet iedereen op volgorde, van meest naar minst', min: 3, product: 'io.github.puria1998.wievanons.opvolgorde', price: '€ 1,99', tag: 'geen genade' },
  kb: { name: 'Krabbel', sub: 'Teken en raad wat je vrienden krabbelen', min: 2, product: 'io.github.puria1998.wievanons.krabbel', price: '€ 1,99', tag: 'teken of verlies', page: 'krabbel/index.html' }
};
/* Nieuwe spellen: op de website altijd, in de app alleen in de TestFlight-versie (app/build.mjs zet WVO_NIEUW aan, "testspellen" in app/package.json).
   De pagina's staan in de map test/ en komen in de app in nieuw/. */
const NIEUW = APP ? 'nieuw/index.html' : 'test/index.html';
if (!APP || window.WVO_NIEUW) Object.assign(GAMES, {
  golf: { name: 'Op dezelfde golf', sub: 'Eén hint, waar zit het?', min: 2, test: true, page: NIEUW },
  bluf: { name: 'Bluffen', sub: 'Verzin iets en lieg overtuigend', min: 2, test: true, page: NIEUW },
  door: { name: 'Doorgeefspel', sub: 'Eén zin gaat rond en ontspoort', min: 3, test: true, page: NIEUW }
});
const gType = g => (g && g.type === 'ov' ? 'ov' : 'wvo');
const qCount = g => (gType(g) === 'ov' ? (g.stmts || []).length : g.order.length);
const ST = { pick: GAMES[ls.get('wvo-pick')] ? ls.get('wvo-pick') : 'wvo', owned: new Set(), prices: {}, busy: false, sheet: null };
const prodOf = t => (GAMES[t] ? GAMES[t].product || GAMES[t].full : null);
const gameOf = product => Object.keys(GAMES).find(k => prodOf(k) === product);
const owns = t => ST.owned.has(t);
const canHost = t => !APP || t === 'wvo' || owns(t) || !!GAMES[t].test;
/* Rondes van meer dan 15 vragen: op de website altijd, in de app na de aankoop. */
const allRounds = () => !APP || owns('wvo');
const lockedCount = c => !allRounds() && c !== 15;
const LOCK = '<svg class="lock" width="11" height="13" viewBox="0 0 12 14" aria-hidden="true"><rect x="1" y="6" width="10" height="7.5" rx="2" fill="currentColor"/><path d="M3.5 6V4.2a2.5 2.5 0 0 1 5 0V6" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
function countBtns(g) {
  return [15, 25, 40, 'all'].map(c => {
    const lk = lockedCount(c), label = c === 'all' ? 'Alles' : c;
    return `<button data-a="count" data-v="${c}" aria-pressed="${g.count === c}"${lk ? ` class="lk" aria-label="${label === 'Alles' ? 'Alle' : label} vragen: ontgrendel voor ${esc(priceOf('wvo'))}"` : ''}>${lk ? LOCK : ''}${label}</button>`;
  }).join('');
}
/* Na een aankoop of herstel: een open instellingenscherm opnieuw tekenen, zodat de slotjes verdwijnen. */
function redrawSetup() {
  const g = S.game;
  if (g && (O.on ? O.phase === 'setup' : g.status === 'lobby')) render();
}
const priceOf = t => ST.prices[t] || GAMES[t].price;
function setOwned(products, add) {
  if (!add) ST.owned = new Set();
  (products || []).forEach(p => { const id = gameOf(p); if (id) ST.owned.add(id); });
  ls.set('wvo-owned', JSON.stringify([...ST.owned]));
}
async function storeInit() {
  try { const c = JSON.parse(ls.get('wvo-owned') || '[]'); if (Array.isArray(c)) c.forEach(id => { if (prodOf(id)) ST.owned.add(id); }); } catch {}
  rGames();
  if (APP) addEventListener('wvo-store', () => { storeRefresh(); });
  await storeRefresh(true);
}
async function storeRefresh(prices) {
  const st = window.WVO_STORE;
  if (!APP || !st) return;
  if (prices) {
    try {
      const list = await st.products(Object.keys(GAMES).map(prodOf).filter(Boolean));
      (list || []).forEach(p => { const id = gameOf(p.id); if (id && p.price) ST.prices[id] = p.price; });
    } catch {}
  }
  try { setOwned(await st.owned()); } catch {}
  rGames(); rSheet(); redrawSetup();
}
async function buyGame(t) {
  const st = window.WVO_STORE, g = GAMES[t], prod = prodOf(t);
  if (!g || !prod) return;
  if (!APP || !st) { openSheet(t); return; }
  if (ST.busy) return;
  ST.busy = true; rSheet();
  try {
    if (await st.buy(prod)) {
      setOwned([prod], true); ST.sheet = null;
      toast(t === 'wvo' ? 'Alle rondes zijn ontgrendeld. Veel plezier!' : `${g.name} is van jou. Veel plezier!`);
    }
  } catch (e) {
    const m = String((e && (e.message || e.errorMessage)) || e || '');
    if (/pending/i.test(m)) toast('De aankoop wacht nog op goedkeuring. Zodra hij binnen is, staat het spel klaar.');
    else if (!/cancel/i.test(m)) toast('Kopen lukte niet. Check je internet en probeer het nog eens.');
  }
  ST.busy = false; rSheet(); rGames(); redrawSetup();
}
async function restoreBuys() {
  const st = window.WVO_STORE;
  if (!APP || !st || ST.busy) return;
  ST.busy = true; rSheet();
  try {
    setOwned(await st.restore());
    toast(ST.owned.size ? 'Je aankopen zijn hersteld.' : 'Geen eerdere aankopen gevonden op dit Apple-account.');
    if (ST.sheet && owns(ST.sheet)) ST.sheet = null;
  } catch { toast('Herstellen lukte niet. Check je internet en probeer het nog eens.'); }
  ST.busy = false; rSheet(); rGames(); redrawSetup();
}
function openSheet(t) { ST.sheet = t; rSheet(); }
/* Spellen met een eigen pagina (Krabbel): de startpagina stuurt je erheen, met je naam en wat je wilt doen. */
function goPage(t, q) {
  const nm = $('name').value.trim();
  if (nm) { ls.set('wvo-name', nm); ls.set('krabbel_name', nm); }
  location.href = GAMES[t].page + (q ? '?' + q : '');
}
function rSheet() {
  const el = $('sheet'); if (!el) return;
  const t = ST.sheet, g = GAMES[t];
  if (!g) { el.hidden = true; el.innerHTML = ''; return; }
  const about = t === 'kb' ? `<p>Om de beurt krijgt iemand een geheim woord en tekent het op de telefoon. De rest ziet de tekening live verschijnen en raadt zo snel mogelijk. Hoe sneller je raadt, hoe meer punten, en wie goed tekent scoort ook.</p>
<ul><li>Ruim 1000 woorden: Normaal, Pittig en 18+, plus eigen woorden</li><li>Maak je eigen getekende avatar</li><li>Op ieders eigen telefoon of samen op één telefoon</li></ul>` : t === 'wvo' ? `<p>Gratis speel je Meeste Stemmen met rondes van 15 vragen. Ontgrendel alle rondes en speel met 25, 40 of alle ${Q.length} vragen achter elkaar.</p>
<ul><li>Rondes van 25, 40 of alle vragen</li><li>Online en offline op één telefoon</li><li>Je vrienden hebben niets nodig</li></ul>` : `<p>Je krijgt een stelling, bijvoorbeeld <i>Wie zou het eerst een tattoo laten zetten?</i>, en zet iedereen in de volgorde die jij vindt, ook jezelf. Daarna zie je de volgorde van de groep, wie het meest omstreden is en hoe goed jij met de rest op één lijn zit. Aan het eind krijgt iedereen een titel.</p>
<ul><li>Ruim 470 stellingen: leuk, pittig en pikant</li><li>Rondes van 10, 20 of 30, plus eigen stellingen</li><li>Vanaf 3 spelers, ook offline op één telefoon</li></ul>`;
  let h = `<div class="card sbox" role="dialog" aria-modal="true" aria-label="${esc(g.name)}"><div class="shead">${gIcon(t, 64)}<div><h3>${esc(g.name)}</h3>${g.tag ? `<span class="stag">${esc(g.tag)}</span>` : ''}</div></div>${about}`;
  if (APP) {
    h += `<p class="small">Eenmalig ${esc(priceOf(t))}, geen abonnement. ${t === 'wvo' ? 'Alleen jij als host hebt het nodig: je vrienden doen gratis mee.' : 'Alleen jij als host hebt het spel nodig: je vrienden doen gratis mee, in de app of via de gedeelde link.'}</p>
<button class="btn" data-a="buy" data-g="${t}"${ST.busy ? ' disabled' : ''}>${ST.busy ? 'Even geduld…' : `${t === 'wvo' ? 'Ontgrendel' : 'Koop'} voor ${esc(priceOf(t))}`}</button>
<button class="btn alt" data-a="restore"${ST.busy ? ' disabled' : ''}>Aankopen herstellen</button>`;
  } else {
    h += `<p class="small">Dit spel is hier gratis te spelen.</p>`;
  }
  h += `<button class="link" data-a="sheetclose">${APP ? 'Niet nu' : 'Oké'}</button></div>`;
  el.innerHTML = h; el.hidden = false;
  const b = el.querySelector('.btn:not(:disabled)'); if (b) b.focus();
}
function gIcon(t, size) {
  const nw = { golf: ['#d3ecff', '<path d="M12 38 q5 -12 10 0 t10 0 t10 0 t10 0" fill="none" stroke="#3fa7f5" stroke-width="5" stroke-linecap="round"/><circle cx="42" cy="21" r="8" fill="#ef4b2a" stroke="#1d1020" stroke-width="2.5"/>'],
    bluf: ['#ef4b2a', '<path d="M12 15 h40 v25 h-22 l-10 10 v-10 h-8 z" fill="#fff" stroke="#1d1020" stroke-width="2.5" stroke-linejoin="round"/><path d="M26 24 q6 -6 11 0 q2 5 -5 7" fill="none" stroke="#1d1020" stroke-width="3.5" stroke-linecap="round"/><circle cx="32" cy="35.5" r="2.2" fill="#1d1020"/>'],
    door: ['#ffc531', '<rect x="11" y="14" width="25" height="19" rx="4" fill="#fff" stroke="#1d1020" stroke-width="2.5"/><path d="M16 27 q5 -9 8 -2 t7 -4" fill="none" stroke="#ef4b2a" stroke-width="3" stroke-linecap="round"/><path d="M42 21 q11 3 6 17 m-6 -4 l5.5 5 l6 -4.5" fill="none" stroke="#1d1020" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 44 h24 M14 51 h16" stroke="#1d1020" stroke-width="3.5" stroke-linecap="round"/>'] }[t];
  if (nw) return `<svg class="gico" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true"><rect x="3" y="3" width="58" height="58" rx="16" fill="${nw[0]}" stroke="#1d1020" stroke-width="3"/>${nw[1]}</svg>`;
  if (t === 'kb') {
    return `<svg class="gico" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true"><rect x="3" y="3" width="58" height="58" rx="16" fill="#fff6e6" stroke="#1d1020" stroke-width="3"/><path d="M12 44 C18 30 24 50 31 36 S42 26 47 40" fill="none" stroke="#ef4b2a" stroke-width="5" stroke-linecap="round"/><g transform="rotate(40 44 22)"><rect x="38" y="6" width="12" height="28" rx="3" fill="#ffc531" stroke="#1d1020" stroke-width="2.5"/><path d="M38 34 L44 44 L50 34 Z" fill="#fff6e6" stroke="#1d1020" stroke-width="2.5" stroke-linejoin="round"/><path d="M42.5 41.5 L44 44 L45.5 41.5 Z" fill="#1d1020"/></g></svg>`;
  }
  if (t === 'ov') {
    return `<svg class="gico" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true"><rect x="3" y="3" width="58" height="58" rx="16" fill="#c6ff3d" stroke="#1d1020" stroke-width="3"/><g font-family="'Bagel Fat One','Arial Rounded MT Bold',sans-serif" font-size="15" fill="#1d1020"><text x="13" y="24">1</text><text x="13" y="38">2</text><text x="13" y="52">3</text></g><rect x="26" y="13" width="26" height="9" rx="4.5" fill="#ff3d8b" stroke="#1d1020" stroke-width="2.5"/><rect x="26" y="27" width="20" height="9" rx="4.5" fill="#fff" stroke="#1d1020" stroke-width="2.5"/><rect x="26" y="41" width="14" height="9" rx="4.5" fill="#fff" stroke="#1d1020" stroke-width="2.5"/></svg>`;
  }
  return `<svg class="gico" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true"><rect x="3" y="3" width="58" height="58" rx="16" fill="#ffd23f" stroke="#1d1020" stroke-width="3"/><svg x="6" y="6" width="52" height="52" viewBox="0 0 64 64">${faceInner('icon', { nose: 2, eyes: 1, mouth: 3, hair: 1, col: '#74c0fc', cheeks: 1 })}</svg></svg>`;
}
function rGames() {
  const el = $('games'); if (!el) return;
  el.innerHTML = Object.keys(GAMES).map(id => {
    const g = GAMES[id], price = !g.product || !APP || FREE ? 'Gratis' : owns(id) ? 'Gekocht' : priceOf(id);
    return `<button class="gtile" data-a="pick" data-g="${id}" aria-pressed="${ST.pick === id}">${gIcon(id, 52)}<span class="gtx"><b>${esc(g.name)}</b><small>${esc(g.sub)}</small></span><span class="gprice${APP && g.product && !owns(id) ? ' paid' : ''}">${esc(!g.test ? price : APP ? 'Test' : 'Nieuw')}</span></button>`;
  }).join('') + (APP && !FREE && ST.pick === 'wvo' && !owns('wvo') ? `<button class="link gup" data-a="sheet" data-g="wvo">Rondes van 25, 40 of alle vragen? Ontgrendel voor ${esc(priceOf('wvo'))}</button>` : '');
  const nb = document.querySelector('#home [data-a=new]');
  if (nb) nb.textContent = ST.pick === 'wvo' ? 'Nieuw spel starten' : canHost(ST.pick) ? `${GAMES[ST.pick].name} starten` : `Ontgrendel voor ${priceOf(ST.pick)}`;
  if (GAMES[ST.pick].page) homeButtons(true); else if (!S.ready) homeButtons(false);
  const rs = $('restoreBtn'); if (rs) rs.hidden = !(APP && window.WVO_STORE) || FREE;
}
/* Kleur en naam bovenin passen zich aan het spel aan. */
function theme(t) {
  const d = document.documentElement, v = t === 'ov' ? 'ov' : '', name = t && GAMES[t] ? GAMES[t].name : 'Wie van ons?';
  const l = document.querySelector('.logo'); if (l && l.textContent !== name) l.textContent = name;
  if ((d.dataset.game || '') === v) return;
  if (v) d.dataset.game = v; else delete d.dataset.game;
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = v === 'ov' ? '#c6ff3d' : '#ffd23f';
}
/* Een invoerveld houdt zijn tekst en focus als het scherm opnieuw getekend wordt. */
function keepInput(id, draw) {
  const old = $(id), val = old ? old.value : '', foc = old && document.activeElement === old, pos = old ? old.selectionStart : 0;
  draw();
  const n = $(id);
  if (n && val) n.value = val;
  if (n && foc) { n.focus(); try { n.setSelectionRange(pos, pos); } catch {} }
}
function lobbyCode(g) {
  return `<div class="card codebox"><div class="lbl">Spelcode</div><div class="code">${esc(g.code)}</div><p>${APP ? 'Vrienden doen mee in de app of via de gedeelde link.' : 'Vrienden openen deze website en vullen de code in.'}</p><button class="btn" data-a="share">Uitnodiging delen</button></div>`;
}
function lobbyPlayers(g, ps, host, min) {
  return `<div class="card"><h3>Spelers (${ps.length})</h3><ul class="plist">${ps.map(p => {
    const tags = [p.id === g.host ? 'host' : '', p.id === S.pid ? 'jij' : ''].filter(Boolean).join(' · ');
    return `<li>${p.id === S.pid ? `<button class="avbtn" data-a="avopen" aria-label="Kies je avatar">${pface(p.id)}</button>` : pface(p.id)}${esc(p.name)}${tags ? `<br><span class="tag">${tags}</span>` : ''}${host && p.id !== S.pid ? `<button class="kick" data-a="kick" data-id="${esc(p.id)}" aria-label="${esc(p.name)} verwijderen">×</button>` : ''}</li>`;
  }).join('')}</ul>${ps.length < 3 ? `<p class="small">${min > 2 ? 'Je hebt minstens 3 spelers nodig.' : 'Met 3 of meer spelers wordt het pas echt spannend.'}</p>` : ''}<button class="btn alt" data-a="avopen" style="margin:14px 0 0">Kies je avatar</button></div>`;
}

/* ---------- Op Volgorde ---------- */
/* Bij elke stelling zet iedereen de hele groep op volgorde, ook zichzelf (wie het best past eerst). Een plek wordt een getal van 0 (bovenaan)
   tot 1 (onderaan); het gemiddelde daarvan is de volgorde van de groep. */
const OV_LAB = { l: 'Leuk', p: 'Pittig', k: 'Pikant', c: 'Eigen stelling' };
const OV_HEAT = [['all', 'Alles'], ['l', 'Leuk'], ['p', 'Pittig'], ['k', 'Pikant']];
const OV_POOL = (() => {
  const out = [], stems = ['Wie zou het eerst ', 'Wie zou als laatste ', 'Wie zou het meest waarschijnlijk '];
  if (typeof OV_A === 'undefined') return out;
  for (const k of 'lpk') {
    OV_A[k].split(';').forEach(a => stems.forEach(s => out.push({ k, key: a, t: s + a + '?' })));
    OV_J[k].split(';').forEach(a => ['het meest ', 'het minst '].forEach(s => out.push({ k, key: 'j' + a, t: 'Wie van ons is ' + s + a + '?' })));
    OV_F[k].split(';').forEach(t => out.push({ k, key: t, t }));
  }
  return out;
})();
const OV_SP = [
  ['Favoriet van de Groep', p => -p.avg, 'Gemiddeld het hoogst gerankt. Blijkbaar zijn we allemaal zwak voor je.'],
  ['Eeuwige Laatste', p => p.avg, 'Gemiddeld onderaan geëindigd. Het is niet persoonlijk. Het is wel de hele groep.'],
  ['Gespleten Persoonlijkheid', p => p.sd, 'De groep weet niet of je geweldig of verschrikkelijk bent. Jij waarschijnlijk ook niet.'],
  ['Groepsdenker', p => -p.dev, 'Denkt precies zoals de rest. Of durft gewoon niet anders te zijn.'],
  ['Buitenbeentje', p => p.dev, 'Zat het vaakst ver van de rest. Dapper, of gewoon dwars.']
];
const OVL = { key: null, order: [] };
const ovId = key => hashStr('ov:' + key).toString(36);
const ovKey = g => g.r + '-' + g.i;
function ovSeenList() { try { const a = JSON.parse(ls.get('wvo-ovseen') || '[]'); return Array.isArray(a) ? a.filter(x => typeof x === 'string') : []; } catch { return []; } }
function ovMarkSeen(st) {
  if (!st || !st.key) return;
  const id = ovId(st.key), a = ovSeenList();
  if (a[a.length - 1] === id) return;
  const i = a.indexOf(id); if (i >= 0) a.splice(i, 1);
  a.push(id); ls.set('wvo-ovseen', JSON.stringify(a.slice(-500)));
}
function ovAges() {
  const age = {};
  const add = list => list.forEach((id, k) => { const v = list.length - 1 - k; if (!(id in age) || v < age[id]) age[id] = v; });
  add(ovSeenList());
  active().forEach(p => { if (typeof p.oq === 'string') add(p.oq.split('.').filter(Boolean)); });
  return age;
}
function ovFresh(heat) {
  const age = ovAges(), keys = new Set(OV_POOL.filter(p => heat === 'all' || p.k === heat).map(p => p.key));
  return [...keys].filter(k => !(ovId(k) in age)).length;
}
/* Eerst eigen stellingen die nog niet geweest zijn, dan stellingen die niemand in de groep ooit had, dan de langst geleden geziene.
   Per ronde komt elk onderwerp maar één keer voor. */
function ovBuild(n, heat, cust) {
  const age = ovAges(), out = shuffle(cust.slice()).slice(0, n).map(t => ({ t, k: 'c', key: '' }));
  const byKey = new Map();
  shuffle(OV_POOL.filter(p => heat === 'all' || p.k === heat)).forEach(p => { if (!byKey.has(p.key)) byKey.set(p.key, p); });
  const keys = [...byKey.keys()];
  const fresh = shuffle(keys.filter(k => !(ovId(k) in age)));
  const old = keys.filter(k => ovId(k) in age).sort((a, b) => age[ovId(b)] - age[ovId(a)]);
  for (const k of fresh.concat(old)) { if (out.length >= n) break; const p = byKey.get(k); out.push({ t: p.t, k: p.k, key: p.key }); }
  return shuffle(out);
}
function ovCustList(g, ps) {
  const used = new Set(g.usedc || []), out = [];
  ps.forEach(p => (Array.isArray(p.cust) ? p.cust : []).forEach(t => {
    if (typeof t !== 'string') return;
    t = t.trim().slice(0, 120);
    if (t && !used.has(hashStr(t.toLowerCase()).toString(36)) && !out.includes(t)) out.push(t);
  }));
  return out;
}
function ovStart() {
  const g = S.game, ps = active();
  if (ps.length < 3) { toast('Je hebt minstens 3 spelers nodig'); return; }
  const stmts = ovBuild(g.n || 10, g.heat || 'all', ovCustList(g, ps));
  if (!stmts.length) { toast('Geen stellingen gevonden'); return; }
  const usedc = [...(g.usedc || []), ...stmts.filter(s => s.k === 'c').map(s => hashStr(s.t.toLowerCase()).toString(36))].slice(-300);
  setGame({ status: 'q', i: 0, stmts, usedc, qAt: Date.now() });
}
function ovAdvance(from) {
  const g = S.game; if (!g || g.status !== from) return;
  const k = `${g.r}-${g.i}-${g.status}`; if (S.adv === k) return; S.adv = k;
  setGame(g.i + 1 >= qCount(g) ? { status: 'end' } : { status: 'q', i: g.i + 1, qAt: Date.now() });
}
function ovSync(key) { if (OVL.key !== key) { OVL.key = key; OVL.order = []; } }
function ovTap(id, key) { ovSync(key); const i = OVL.order.indexOf(id); if (i >= 0) OVL.order.splice(i, 1); else OVL.order.push(id); render(); }
/* De volgorde wordt in het spelersbericht gezet, net als de stemmen bij Meeste Stemmen. Alleen deze ronde wordt bewaard. */
function ovSave(pid, g, order) {
  const key = ovKey(g), me = S.players[pid] || { name: S.name, gc: g.created, joined: Date.now(), left: false, votes: {} };
  const rk = {}; Object.entries(me.rk || {}).forEach(([k, v]) => { if (k.startsWith(g.r + '-')) rk[k] = v; });
  rk[key] = order.slice();
  return { ...me, rk };
}
function ovSend() {
  const g = S.game; if (!g || g.status !== 'q') return;
  const key = ovKey(g), others = active().map(p => p.id);
  ovSync(key);
  const order = OVL.order.filter(id => others.includes(id));
  if (order.length < others.length) { toast('Zet eerst iedereen op volgorde'); return; }
  setPlayer(S.pid, { ...ovSave(S.pid, g, order), left: false });
}
function ovAddCust(offline) {
  const inp = $('ovcust'); if (!inp) return;
  const t = inp.value.replace(/\s+/g, ' ').trim().slice(0, 120);
  if (t.length < 4) { toast('Schrijf eerst een stelling'); inp.focus(); return; }
  if (offline) {
    const c = O.cfg.cust || (O.cfg.cust = []);
    if (c.length >= 30) { toast('Maximaal 30 eigen stellingen'); return; }
    c.push(t); offCfgSave();
  } else {
    const me = S.players[S.pid];
    if (!me || S.entering) { toast('Even geduld, je bent nog aan het verbinden.'); return; }
    const c = Array.isArray(me.cust) ? me.cust.slice() : [];
    if (c.length >= 10) { toast('Maximaal 10 eigen stellingen per speler'); return; }
    c.push(t); setPlayer(S.pid, { ...me, cust: c });
  }
  inp.value = '';
  toast('Toegevoegd. Hij komt in de volgende ronde voorbij.');
  render();
  const n = $('ovcust'); if (n) n.focus();
}
function ovDelCust(i, offline) {
  if (offline) { (O.cfg.cust || []).splice(i, 1); offCfgSave(); render(); return; }
  const me = S.players[S.pid]; if (!me || !Array.isArray(me.cust)) return;
  const c = me.cust.slice(); c.splice(i, 1); setPlayer(S.pid, { ...me, cust: c });
}
function ovAct(a, d) {
  const g = S.game, host = g.host === S.pid;
  if (a === 'ovrk') { if (g.status === 'q') ovTap(d.id, ovKey(g)); return; }
  if (a === 'ovreset') { OVL.order = []; return render(); }
  if (a === 'ovsend') return ovSend();
  if (a === 'ovadd') return ovAddCust(false);
  if (a === 'ovdel') return ovDelCust(Number(d.i), false);
  if (!host) return;
  if (a === 'ovn') return setGame({ n: Number(d.v) || 10 });
  if (a === 'ovh') return setGame({ heat: OV_HEAT.some(h => h[0] === d.v) ? d.v : 'all' });
  if (a === 'start') return ovStart();
  if (a === 'reveal') { if (g.status === 'q') setGame({ status: 'reveal' }); return; }
  if (a === 'skip') return ovAdvance('q');
  if (a === 'next') return ovAdvance('reveal');
  if (a === 'again') return setGame({ status: 'lobby', r: (g.r || 0) + 1, i: 0, stmts: [] });
}

/* ---------- telling ---------- */
function ovNorms(order) { const n = order.length; return order.map((id, i) => [id, n > 1 ? i / (n - 1) : 0.5]); }
function ovRanks(g, idx) {
  const key = g.r + '-' + idx;
  return inGame().map(p => ({ voter: p.id, order: (p.rk || {})[key] })).filter(r => Array.isArray(r.order) && r.order.length && r.order.every(x => typeof x === 'string'));
}
function ovGroup(g, idx) {
  const m = {}, o = {};
  ovRanks(g, idx).forEach(r => ovNorms(r.order).forEach(([id, x]) => { (m[id] = m[id] || []).push(x); }));
  for (const id in m) {
    const a = m[id], avg = a.reduce((s, x) => s + x, 0) / a.length;
    o[id] = { avg, n: a.length, sd: Math.sqrt(a.reduce((s, x) => s + (x - avg) ** 2, 0) / a.length) };
  }
  return o;
}
function ovTotals(g, ps) {
  const T = {};
  ps.forEach(p => { T[p.id] = { id: p.id, name: p.name, dev: 0, dn: 0, rs: 0, rq: 0, rn: 0 }; });
  for (let i = 0; i < qCount(g); i++) {
    const gr = ovGroup(g, i);
    ovRanks(g, i).filter(r => T[r.voter]).forEach(r => ovNorms(r.order).forEach(([id, x]) => {
      if (gr[id]) { T[r.voter].dev += Math.abs(x - gr[id].avg); T[r.voter].dn++; }
      if (T[id]) { T[id].rs += x; T[id].rq += x * x; T[id].rn++; }
    }));
  }
  return Object.values(T).map(t => {
    const avg = t.rn ? t.rs / t.rn : 0.5;
    return { ...t, avg, dev: t.dn ? t.dev / t.dn : 0, sd: t.rn ? Math.sqrt(Math.max(0, t.rq / t.rn - avg * avg)) : 0 };
  });
}

/* ---------- schermen ---------- */
function ovTop(g) {
  const st = (g.stmts || [])[g.i] || { t: '?', k: 'l' }, n = qCount(g);
  return `<div class="top"><span>Stelling ${g.i + 1} van ${n}</span><span class="cat">${esc(OV_LAB[st.k] || 'Leuk')}</span></div>
<div class="prog"><i style="width:${(g.i / Math.max(1, n)) * 100}%"></i></div>`;
}
function ovSettings(g, n, fresh, start) {
  return `<div class="card"><h3>Instellingen</h3>
<div class="row"><span>Aantal stellingen</span><div class="seg">${[10, 20, 30].map(c => `<button data-a="ovn" data-v="${c}" aria-pressed="${(g.n || 10) === c}">${c}</button>`).join('')}</div></div>
<div class="row" style="margin-bottom:8px"><span>Sfeer</span></div>
<div class="chips">${OV_HEAT.map(([v, l]) => `<button class="chip${v === 'k' ? ' spicy' : ''}" data-a="ovh" data-v="${v}" aria-pressed="${(g.heat || 'all') === v}">${l}</button>`).join('')}</div>
<p class="small" style="margin:12px 0 0">${g.n || 10} stellingen per ronde${n ? `, waarvan ${Math.min(n, g.n || 10)} eigen` : ''}. Nog ${fresh} onderwerpen zijn nieuw voor deze groep.</p></div>${start}`;
}
/* items: eigen stellingen die nog niet geweest zijn, met hun plek in de lijst (om te kunnen wissen). */
const ovOpen = (list, g) => { const used = new Set(g.usedc || []); return list.map((t, i) => ({ t, i })).filter(x => typeof x.t === 'string' && !used.has(hashStr(x.t.trim().toLowerCase()).toString(36))); };
function ovCustCard(mine, others, offline) {
  return `<div class="card"><h3>Eigen stellingen</h3><p class="small" style="margin:0 0 10px">${offline ? 'Bedenk er samen een paar. Ze komen in de volgende ronde voorbij.' : 'Bedenk er zelf een paar. De rest ziet ze pas als ze voorbijkomen.'}${others ? ` De rest heeft er al ${others} bedacht.` : ''}</p>
${mine.length ? `<ul class="clist">${mine.map(x => `<li><span>${esc(x.t)}</span><button class="kick" data-a="ovdel" data-i="${x.i}" aria-label="Stelling verwijderen">×</button></li>`).join('')}</ul>` : ''}
<div class="addrow" style="margin-top:${mine.length ? 12 : 0}px"><input class="in" id="ovcust" maxlength="120" autocomplete="off" placeholder="Bijv. Wie zou het eerst…?" aria-label="Eigen stelling"><button class="btn alt" data-a="ovadd">Toevoegen</button></div></div>`;
}
function rOvLobby(g) {
  const ps = active(), host = g.host === S.pid, me = S.players[S.pid] || {};
  const cust = ovCustList(g, ps), mine = ovOpen(Array.isArray(me.cust) ? me.cust : [], g);
  let h = lobbyCode(g) + lobbyPlayers(g, ps, host, 3);
  h += ovCustCard(mine, Math.max(0, cust.length - mine.length), false);
  if (host) {
    h += ovSettings(g, cust.length, ovFresh(g.heat || 'all'), `<button class="btn" data-a="start"${ps.length < 3 ? ' disabled' : ''}>${ps.length < 3 ? 'Wachten op spelers…' : 'Start het spel'}</button>`);
  } else {
    h += `<div class="card wait"><p>Wachten tot ${esc(g.hostName || 'de host')} het spel start…</p><p class="small" style="margin-top:6px">${g.n || 10} stellingen · sfeer: ${esc((OV_HEAT.find(x => x[0] === (g.heat || 'all')) || OV_HEAT[0])[1].toLowerCase())}</p></div>`;
  }
  h += `<button class="link" data-a="leave">Spel verlaten</button>`;
  keepInput('ovcust', () => { $('lobbyBox').innerHTML = h; show('lobby'); });
}
function ovRankBox(g, who, others, key, send) {
  ovSync(key);
  const done = OVL.order.filter(id => others.some(p => p.id === id)).length;
  return `<p class="hint">Tik iedereen aan in volgorde, ook jezelf. De eerste past het best.</p>
<div class="ranks">${others.map(p => {
    const i = OVL.order.indexOf(p.id);
    return `<button class="rk" data-a="ovrk" data-id="${esc(p.id)}" aria-pressed="${i >= 0}"><span class="num">${i >= 0 ? i + 1 : ''}</span>${pface(p.id)}<span class="nm">${esc(p.name)}${p.id === who ? ' <small>(jij)</small>' : ''}</span></button>`;
  }).join('')}</div>
<div class="hostbar"><button class="btn" data-a="${send}"${done < others.length ? ' disabled' : ''}>${done < others.length ? `Nog ${others.length - done} te gaan` : send === 'ovsend' ? 'Insturen' : 'Insturen en doorgeven'}</button><button class="btn alt" data-a="ovreset"${OVL.order.length ? '' : ' disabled'}>Opnieuw</button></div>`;
}
function rOvQ(g) {
  const st = (g.stmts || [])[g.i] || { t: '?', k: 'l' }, ps = active(), key = ovKey(g);
  const mine = (((S.players[S.pid] || {}).rk) || {})[key];
  const done = ps.filter(p => Array.isArray((p.rk || {})[key]));
  ovMarkSeen(st);
  let h = ovTop(g) + `<div class="card qcard"><h2>${esc(st.t)}</h2></div>`;
  if (!S.players[S.pid]) h += `<p class="note">Je doet mee vanaf de volgende stelling.</p>`;
  else if (!mine) h += ovRankBox(g, S.pid, ps, key, 'ovsend');
  else h += `<div class="card mine"><b>Ingestuurd!</b><ol>${mine.map(id => `<li>${pface(id)}<span>${esc(nameOf(id))}</span></li>`).join('')}</ol></div>`;
  h += `<div class="voted"><span>Klaar: ${done.length} van ${ps.length}</span>${ps.map(p => pface(p.id, null, done.includes(p) ? 'on' : '')).join('')}</div>`;
  if (g.host === S.pid) h += `<div class="hostbar"><button class="btn" data-a="reveal"${done.length < 2 ? ' disabled' : ''}>${done.length < ps.length ? 'Uitslag nu tonen' : 'Uitslag tonen'}</button><button class="btn alt" data-a="skip">Overslaan</button></div>`;
  else h += `<p class="note">De uitslag komt zodra iedereen klaar is.</p>`;
  $('playBox').innerHTML = h; show('play');
  const qk = qKey(g);
  if (ps.length && done.length >= ps.length && S.arKey !== qk) {
    S.arKey = qk;
    const host = g.host === S.pid;
    setTimeout(() => {
      const n = S.game;
      if (!n || n.status !== 'q' || qKey(n) !== qk) return;
      if (!host && !awake()) { S.arKey = null; schedule(); return; }
      setGame({ status: 'reveal' });
    }, host ? 900 : 6000);
  }
}
function rOvReveal(g) {
  const st = (g.stmts || [])[g.i] || { t: '?', k: 'l' }, gr = ovGroup(g, g.i), key = ovKey(g);
  const rows = Object.entries(gr).filter(([id]) => S.players[id]).sort((a, b) => a[1].avg - b[1].avg);
  let h = `<div class="top"><span>Stelling ${g.i + 1} van ${qCount(g)}</span><span class="cat">${esc(OV_LAB[st.k] || 'Leuk')}</span></div><p class="qsmall">${esc(st.t)}</p>`;
  if (!rows.length) h += `<div class="card win"><h2>Niemand stuurde iets in</h2><p>Door naar de volgende.</p></div>`;
  else {
    const best = rows.filter(r => Math.abs(r[1].avg - rows[0][1].avg) < 1e-9).map(r => r[0]);
    const unan = rows[0][1].n > 1 && rows[0][1].avg === 0;
    h += `<div class="card win" data-k="${esc(key)}"><div class="faces">${best.map(id => pface(id)).join('')}</div><h2>${esc(names(best))}</h2><p>${unan ? 'Iedereen zette deze bovenaan. Unaniem.' : best.length > 1 ? 'Samen bovenaan volgens de groep.' : 'Staat bovenaan volgens de groep.'}</p></div>`;
    h += `<div class="card"><h3>De groep zegt</h3><div class="bars">${rows.map(([id, v], i) => `<div class="orow"><b>${i + 1}</b>${pface(id)}<span>${esc(nameOf(id))}</span><span class="tr"><i style="width:${Math.round((1 - v.avg) * 92 + 8)}%"></i></span></div>`).join('')}</div>`;
    const cont = rows.filter(r => r[1].n > 1).sort((a, b) => b[1].sd - a[1].sd)[0];
    if (cont && cont[1].sd > 0.2) h += `<p class="small" style="margin:12px 0 0">Meest omstreden: <b>${esc(nameOf(cont[0]))}</b>. Daar liepen de meningen het verst uiteen.</p>`;
    const zelf = ovRanks(g, g.i).filter(r => r.order.length > 1 && S.players[r.voter]);
    const boven = zelf.filter(r => r.order[0] === r.voter).map(r => r.voter), onder = zelf.filter(r => r.order[r.order.length - 1] === r.voter).map(r => r.voter);
    if (boven.length) h += `<p class="small" style="margin:8px 0 0">Zette zichzelf bovenaan: <b>${esc(names(boven))}</b>.</p>`;
    if (onder.length) h += `<p class="small" style="margin:8px 0 0">Zette zichzelf onderaan: <b>${esc(names(onder))}</b>.</p>`;
    h += `</div>`;
  }
  const my = (((S.players[S.pid] || {}).rk) || {})[key];
  if (!O.on && Array.isArray(my) && rows.length) {
    const dif = ovNorms(my).filter(([id]) => gr[id]).map(([id, x]) => Math.abs(x - gr[id].avg));
    if (dif.length) h += `<p class="you">Jij zat voor ${Math.max(0, Math.round(100 - 200 * dif.reduce((s, x) => s + x, 0) / dif.length))}% op één lijn met de groep.</p>`;
  }
  if (g.host === S.pid) h += `<button class="btn" data-a="next">${g.i + 1 >= qCount(g) ? 'Naar de uitslag' : 'Volgende stelling'}</button>`;
  else h += `<p class="note" style="margin-bottom:12px">Wachten tot ${esc(g.hostName || 'de host')} doorgaat…</p>`;
  if (O.on) h += `<button class="link" data-a="ostop">Stoppen</button>`;
  const box = $('revealBox');
  const keep = box.querySelector('.win') && box.querySelector('.win').dataset.k === key;
  box.innerHTML = h;
  if (keep) { const w = box.querySelector('.win'); if (w) w.style.animation = 'none'; }
  show('reveal');
}
function rOvEnd(g) {
  const ps = inGame().filter(p => !p.left || Object.keys(p.rk || {}).length).sort((a, b) => (a.joined || 0) - (b.joined || 0) || (a.id < b.id ? -1 : 1));
  const T = ovTotals(g, ps), got = {};
  OV_SP.forEach(([t, k, d]) => { const c = T.filter(p => !got[p.id]).sort((a, b) => k(b) - k(a))[0]; if (c) got[c.id] = { t, d }; });
  let h = `<h2 class="title">De uitslag</h2><p class="hint">Geen genade. Dit vindt de groep van jullie.</p><div class="card">${ps.map(p => {
    const t = got[p.id] || { t: 'Meeloper', d: 'Aanwezig. Meer valt er niet over te zeggen.' };
    return `<div class="award">${pface(p.id)}<div><b>${esc(p.name)}</b><span class="ttl">${esc(t.t)}</span><small>${esc(t.d)}</small></div></div>`;
  }).join('')}</div>`;
  h += `<div class="card"><h3>Eindstand</h3><p class="small" style="margin:-6px 0 12px">Gemiddeld het hoogst gerankt</p>${T.slice().sort((a, b) => a.avg - b.avg).map((p, i) => `<div class="srow"><b>${i + 1}</b>${pface(p.id)}<span>${esc(p.name)}</span></div>`).join('')}</div>`;
  if (g.host === S.pid) h += `<button class="btn" data-a="again">Nog een ronde</button>`;
  else h += `<p class="note" style="margin-bottom:12px">${esc(g.hostName || 'De host')} kan een nieuwe ronde starten.</p>`;
  h += `<button class="btn alt" data-a="home">Terug naar start</button>`;
  $('endBox').innerHTML = h; show('end');
}
function rOv(g) {
  if (g.status === 'lobby') rOvLobby(g);
  else if (g.status === 'q') rOvQ(g);
  else if (g.status === 'reveal') rOvReveal(g);
  else rOvEnd(g);
}

/* ---------- Op Volgorde offline: één telefoon gaat rond ---------- */
function rOvOffSetup(g) {
  const names = O.cfg.names, cust = O.cfg.cust || [];
  let h = `<div class="card offhead"><h3>Op Volgorde, offline</h3><p>Geen internet nodig. Eén telefoon gaat rond: iedereen zet de hele groep stiekem op volgorde, ook zichzelf, en geeft hem dan door.</p></div>`;
  h += offPlayersCard(names, 3);
  const open = ovOpen(cust, g);
  h += ovCustCard(open, 0, true);
  h += ovSettings(g, open.length, ovFresh(g.heat || 'all'), `<button class="btn" data-a="start"${names.length < 3 ? ' disabled' : ''}>${names.length < 3 ? 'Voeg minstens 3 spelers toe' : 'Start het spel'}</button>
<button class="link" data-a="oback">Terug</button>`);
  keepInput('oname', () => keepInput('ovcust', () => { $('lobbyBox').innerHTML = h; show('lobby'); }));
}
function rOvOffQ(g) {
  const st = (g.stmts || [])[g.i] || { t: '?', k: 'l' }, ps = active();
  const who = O.turn[O.k], p = S.players[who] || { name: '?' };
  ovMarkSeen(st);
  let h = ovTop(g) + `<div class="card qcard"><h2>${esc(st.t)}</h2></div>`;
  if (O.phase === 'pass') {
    h += `<div class="card pass">${pface(who)}<p>Geef de telefoon aan</p><h2>${esc(p.name)}</h2><p class="small">${O.k ? 'Niet meekijken bij de anderen!' : `${esc(p.name)} begint. Niet meekijken!`}</p><button class="btn" data-a="oshow">Ik ben ${esc(p.name)}</button></div>
<div class="voted"><span>Klaar: ${O.k} van ${O.turn.length}</span>${O.turn.map((id, j) => pface(id, null, j < O.k ? 'on' : '')).join('')}</div>
<div class="hostbar"><button class="btn alt" data-a="skip">Stelling overslaan</button><button class="btn alt" data-a="ostop">Stoppen</button></div>`;
  } else {
    h += `<p class="hint" style="margin-bottom:4px"><b>${esc(p.name)}</b> is aan de beurt.</p>` + ovRankBox(g, who, ps, `${ovKey(g)}-${O.k}`, 'ovoff');
  }
  $('playBox').innerHTML = h; show('play');
}
function ovOffAct(a, d) {
  const g = S.game;
  if (O.phase === 'setup') {
    if (a === 'ovadd') return ovAddCust(true);
    if (a === 'ovdel') return ovDelCust(Number(d.i), true);
    if (a === 'ovn') { g.n = Number(d.v) || 10; O.cfg.ovn = g.n; offCfgSave(); return render(); }
    if (a === 'ovh') { g.heat = OV_HEAT.some(h => h[0] === d.v) ? d.v : 'all'; O.cfg.heat = g.heat; offCfgSave(); return render(); }
    return false;
  }
  if (O.phase === 'vote') {
    const key = `${ovKey(g)}-${O.k}`;
    if (a === 'ovrk') return ovTap(d.id, key);
    if (a === 'ovreset') { OVL.order = []; return render(); }
    if (a === 'ovoff') {
      const who = O.turn[O.k], others = active().map(p => p.id);
      ovSync(key);
      const order = OVL.order.filter(id => others.includes(id));
      if (order.length < others.length) return;
      S.players[who] = ovSave(who, g, order);
      return offNext();
    }
  }
  return false;
}
function ovOffStart() {
  const g = S.game;
  if (O.cfg.names.length < 3) { toast('Voeg minstens 3 spelers toe'); return; }
  S.players = {};
  O.cfg.names.forEach((n, j) => { S.players[offId(n)] = { name: n, gc: g.created, joined: j + 1, left: false, votes: {}, rk: {}, av: O.cfg.av[n.toLowerCase()] || null }; });
  const used = new Set(g.usedc || []), cust = (O.cfg.cust || []).filter(t => !used.has(hashStr(t.trim().toLowerCase()).toString(36)));
  const stmts = ovBuild(g.n || 10, g.heat || 'all', [...new Set(cust)]);
  const usedc = [...used, ...stmts.filter(s => s.k === 'c').map(s => hashStr(s.t.toLowerCase()).toString(36))].slice(-300);
  S.game = { ...g, status: 'q', i: 0, stmts, usedc, timeUp: false, updated: Date.now() };
  offQuestion();
}

/* ---------- vaste teksten op de startpagina ---------- */
function staticTexts() {
  const ol = $('howWvo'), ov = $('howOv'), sm = document.querySelector('#home details p.small');
  const link = `<a href="${PRIVACY_URL}" target="_blank" rel="noopener">Privacybeleid</a>`;
  if (APP) {
    if (ol) ol.innerHTML = `<li>Eén iemand start een nieuw spel en kiest de instellingen.</li>
<li>De rest doet mee met de spelcode: in de app, of via de gedeelde link in de browser.</li>
<li>Bij elke vraag heb je 20 seconden om stiekem te stemmen op wie het best past. Op jezelf stemmen mag ook.</li>
<li>Met de strafmodus aan krijgt wie de meeste stemmen krijgt 2 strafpunten (4 als het unaniem is). Stemt iedereen op iemand anders, dan krijgt iedereen met een stem 1 strafpunt.</li>
<li>Niet op tijd gestemd terwijl de strafmodus aanstaat? Dan gaat het alarm af en krijg je een strafopdracht.</li>
<li>Aan het eind is er geen winnaar: iedereen krijgt een titel die past bij hoe het spel liep.</li>
<li>Geen internet, bijvoorbeeld in het vliegtuig? Kies Offline spelen en laat één telefoon rondgaan.</li>${FREE ? '' : `
<li>Rondes van 15 vragen zijn gratis. Rondes van 25, 40 of alle vragen ontgrendel je één keer; alleen de host heeft dat nodig.</li>`}`;
    const kb = $('howKb');
    if (kb) kb.innerHTML = `<li>${FREE ? 'Eén iemand start Krabbel. De rest doet mee' : 'Krabbel koop je één keer, met alle woordpakketten. Alleen de host heeft het nodig: de rest doet gratis mee'} met de kamercode, in de app of via de gedeelde link.</li>
<li>Om de beurt teken je een geheim woord. De rest raadt zo snel mogelijk wat het is.</li>
<li>Hoe sneller je raadt, hoe meer punten. Wie goed tekent, scoort ook.</li>
<li>Zonder internet geef je één telefoon door: de rest roept hun gok.</li>`;
    if (ov) ov.innerHTML = `<li>${FREE ? 'Eén iemand start Op Volgorde. De rest doet mee' : 'Op Volgorde koop je één keer. Alleen de host heeft het nodig: de rest doet gratis mee'} met de spelcode, in de app of via de gedeelde link.</li>
<li>Bij elke stelling zet je iedereen op volgorde, ook jezelf: wie het best past eerst.</li>
<li>Daarna zie je de volgorde van de groep, wie het meest omstreden is en hoe goed jij met de rest op één lijn zit.</li>
<li>Bedenk ook eigen stellingen. Aan het eind krijgt iedereen een titel.</li>
<li>Ook Op Volgorde kun je offline spelen op één telefoon.</li>`;
    if (sm) sm.innerHTML = `Niemand heeft een account nodig. Online spelen loopt via een gratis openbare server; alleen namen, avatars, stemmen en eigen stellingen gaan daarheen, en die worden na twee dagen gewist. Bij Krabbel gaan namen, avatars, tekeningen en gokken rechtstreeks naar de andere spelers; een gratis verbindingsdienst (PeerJS) brengt de telefoons met elkaar in contact. ${FREE ? '' : 'Aankopen lopen via Apple. '}${link}`;
    const big = document.querySelector('#atten .atten-big'); if (big) big.textContent = 'TE LAAT!';
    const gl = document.querySelector('#atten .glass'); if (gl) gl.remove();
    const b = document.querySelector('#atten [data-a=attendone]'); if (b) b.textContent = 'Opdracht gedaan';
    if ($('atten')) $('atten').setAttribute('aria-label', 'Te laat');
  } else if (sm && !sm.querySelector('a')) sm.insertAdjacentHTML('beforeend', ' ' + link);
}

/* ---------- events & opstarten ---------- */
addEventListener('pointerdown', unlockAudio, true);
document.addEventListener('click', e => {
  unlockAudio();
  const b = e.target.closest('[data-a]');
  if (!b || b.disabled) return;
  act(b.dataset.a, b.dataset);
  wake();
});
$('codeIn').addEventListener('keydown', e => { if (e.key === 'Enter') joinGame($('codeIn').value); });
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target && e.target.id === 'oname') { e.preventDefault(); act('oadd', {}); }
  if (e.key === 'Enter' && e.target && e.target.id === 'ovcust') { e.preventDefault(); act('ovadd', {}); }
  if (e.key === 'Escape' && AV.open) act('avclose', {});
});
$('name').addEventListener('input', () => { S.name = $('name').value.trim(); ls.set('wvo-name', S.name); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  S.visSince = Date.now();
  if (N.c && !N.ok) { try { N.c.reconnect(); } catch {} }
  else if (S.code) askState(S.code);
  wake();
});
addEventListener('hashchange', () => { const hc = hashCode(); if (hc && hc !== S.code && !S.code) { $('codeIn').value = hc; if ($('name').value.trim()) joinGame(hc); } });
S.pid = ls.get('wvo-pid') || ('p' + Math.random().toString(36).slice(2, 12));
ls.set('wvo-pid', S.pid);
$('name').value = ls.get('wvo-name') || '';
try { S.av = avOk(JSON.parse(ls.get('wvo-av') || 'null')); } catch { S.av = null; }
staticTexts();
storeInit();
setInterval(tick, 250);
const offResumed = !hashCode() && offRestore();
connect(offResumed ? null : ls.get('wvo-code'));
/* Bewaar de website op de telefoon, zodat hij ook zonder internet opent (bijvoorbeeld in het vliegtuig). */
if (!APP && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
}
