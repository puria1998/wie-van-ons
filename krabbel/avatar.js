// Krabbel-avatars: samengesteld uit onderdelen, getekend als SVG in de huisstijl (inktlijnen, stiftkleuren).
// Een avatar is een lijst van 9 getallen, één per categorie in CATS.
// Alle zes spellen gebruiken dit bestand: je maakt je avatar één keer (load/save/edit) en hij is overal hetzelfde.
(function () {
  const INK = '#1D1B1A';
  const SKIN = ['#FFE3CC', '#F6C9A2', '#E6AA7C', '#C68757', '#9A603C', '#6B4128', '#A6E39A', '#9CCFFF'];
  const HAIRC = ['#1D1B1A', '#5B3824', '#EDBE4E', '#D9652B', '#BDB7AE', '#FF7EB9', '#4F7DFF', '#25C29A'];
  const SHIRT = ['#EF4B2A', '#FFC531', '#3FA7F5', '#22C39B', '#8C6CF2', '#FF7EB9', '#2B2833', '#FFFDF8'];
  const BG = ['#FFC531', '#3FA7F5', '#22C39B', '#FF8A6B', '#FFB3D6', '#BBA9FF', '#FFE7A8', '#A8E6CF'];

  const CATS = [
    { k: 'huid', label: 'Huid', colors: SKIN, names: ['Licht', 'Perzik', 'Honing', 'Karamel', 'Bruin', 'Donker', 'Alien', 'Smurf'] },
    { k: 'haar', label: 'Haar', names: ['Kaal', 'Kort', 'Stekels', 'Krullen', 'Lang', 'Bob', 'Knot', 'Hanenkam', 'Afro', 'Staartjes'] },
    { k: 'haarkleur', label: 'Haarkleur', colors: HAIRC, names: ['Zwart', 'Bruin', 'Blond', 'Rood', 'Grijs', 'Roze', 'Blauw', 'Groen'] },
    { k: 'ogen', label: 'Ogen', names: ['Stipjes', 'Rond', 'Blij', 'Knipoog', 'Slaperig', 'Sterren', 'Boos', 'Groot'] },
    { k: 'mond', label: 'Mond', names: ['Lach', 'Tanden', 'Oh!', 'Tong', 'Recht', 'Grijns', 'Sip', 'Gieren'] },
    { k: 'gezicht', label: 'Gezicht', names: ['Niets', 'Blosjes', 'Sproeten', 'Bril', 'Zonnebril', 'Snor', 'Baard', 'Ooglapje'] },
    { k: 'hoofd', label: 'Hoofd', names: ['Niets', 'Pet', 'Muts', 'Kroon', 'Feesthoed', 'Koptelefoon', 'Strik', 'Bloem'] },
    { k: 'shirt', label: 'Shirt', colors: SHIRT, names: ['Tomaat', 'Zon', 'Hemel', 'Munt', 'Druif', 'Roze', 'Nacht', 'Wit'] },
    { k: 'achtergrond', label: 'Achtergrond', colors: BG, names: ['Zon', 'Hemel', 'Munt', 'Koraal', 'Roze', 'Lila', 'Room', 'Mint'] }
  ];
  CATS.forEach(c => { c.n = c.names.length; });

  const S = `stroke="${INK}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"`;
  const p = (d, fill) => `<path d="${d}" fill="${fill || 'none'}" ${S}/>`;
  const c = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill || 'none'}" ${S}/>`;
  const e = (x, y, rx, ry, fill) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill || 'none'}" ${S}/>`;
  const dot = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill || INK}"/>`;

  // Wolkvorm (afro): eerst alle cirkels met rand, dan zonder rand eroverheen, zodat alleen de buitenrand zichtbaar blijft.
  function cloud(cx, cy, R, r, n, col) {
    const pts = [];
    for (let k = 0; k < n; k++) { const a = 2 * Math.PI * k / n; pts.push([(cx + R * Math.cos(a)).toFixed(1), (cy + R * Math.sin(a)).toFixed(1)]); }
    return pts.map(([x, y]) => c(x, y, r, col)).join('') + `<circle cx="${cx}" cy="${cy}" r="${R}" fill="${col}"/>` +
      pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r - 1.7}" fill="${col}"/>`).join('');
  }
  // Haar: [achterkant, voorkant]
  function hair(i, col) {
    switch (i) {
      case 1: return ['', p('M33 58 C30 36 44 25 60 25 C77 25 91 36 87 58 C82 46 72 41 60 42 C48 41 38 46 33 58 Z', col)];
      case 2: return ['', p('M33 57 L29 39 L40 41 L41 25 L51 35 L57 20 L64 34 L74 23 L76 39 L89 37 L87 57 C80 45 70 41 60 41 C50 41 40 45 33 57 Z', col)];
      case 3: return ['', [[35, 47, 8], [41, 35, 9], [52, 28, 9.5], [64, 27, 9.5], [76, 32, 9], [84, 44, 8]].map(([x, y, r]) => c(x, y, r, col)).join('') +
        p('M35 50 C36 38 46 33 60 33 C74 33 84 38 85 50 C76 44 66 42 60 42 C54 42 44 44 35 50 Z', col)];
      case 4: return [p('M29 60 C25 30 43 22 60 22 C77 22 95 30 91 60 L95 106 L74 102 L73 74 L47 74 L46 102 L25 106 Z', col),
        p('M33 58 C31 36 45 26 60 26 C75 26 89 36 87 58 C81 46 68 40 57 42 C47 44 39 50 33 58 Z', col)];
      case 5: return [p('M29 58 C27 32 44 23 60 23 C76 23 93 32 91 58 L93 86 L77 86 L75 64 L45 64 L43 86 L27 86 Z', col),
        p('M32 52 C32 33 46 26 60 26 C74 26 88 33 88 52 C78 46 42 46 32 52 Z', col)];
      case 6: return [c(60, 21, 12, col), p('M33 57 C31 37 45 28 60 28 C75 28 89 37 87 57 C80 45 70 41 60 41 C50 41 40 45 33 57 Z', col)];
      case 7: return ['', p('M51 43 L47 13 L56 21 L60 7 L65 21 L74 14 L69 43 C64 40 56 40 51 43 Z', col)];
      case 8: return [cloud(60, 46, 31, 13, 12, col), p('M35 47 C44 38 76 38 85 47 C76 43 44 43 35 47 Z', col)];
      case 9: return [e(25, 66, 9, 17, col) + e(95, 66, 9, 17, col) + dot(31, 53, 4.5, '#FF5A8A') + dot(89, 53, 4.5, '#FF5A8A'),
        p('M33 57 C31 35 45 26 60 26 C75 26 89 35 87 57 C82 43 70 37 60 39 C50 37 38 43 33 57 Z', col) + p('M60 27 L60 39')];
      default: return ['', ''];
    }
  }
  function eyes(i) {
    const L = 49, R = 71, Y = 56;
    switch (i) {
      case 1: return c(L, Y, 6, '#fff') + c(R, Y, 6, '#fff') + dot(L + 1, Y + 1, 2.8) + dot(R + 1, Y + 1, 2.8);
      case 2: return p(`M${L - 5} ${Y + 1} Q${L} ${Y - 6} ${L + 5} ${Y + 1}`) + p(`M${R - 5} ${Y + 1} Q${R} ${Y - 6} ${R + 5} ${Y + 1}`);
      case 3: return dot(L, Y, 3.6) + p(`M${R - 5} ${Y} Q${R} ${Y - 4} ${R + 5} ${Y}`);
      case 4: return p(`M${L - 6} ${Y - 1} L${L + 6} ${Y - 1}`) + p(`M${R - 6} ${Y - 1} L${R + 6} ${Y - 1}`) +
        `<path d="M${L - 5} ${Y - 1} Q${L} ${Y + 5} ${L + 5} ${Y - 1} Z" fill="${INK}"/><path d="M${R - 5} ${Y - 1} Q${R} ${Y + 5} ${R + 5} ${Y - 1} Z" fill="${INK}"/>`;
      case 5: {
        const star = (x, y) => { let d = ''; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 3.2 : 7.5; d += (k ? 'L' : 'M') + (x + r * Math.cos(a)).toFixed(1) + ' ' + (y + r * Math.sin(a)).toFixed(1) + ' '; } return p(d + 'Z', '#FFC531'); };
        return star(L, Y) + star(R, Y);
      }
      case 6: return dot(L, Y + 1, 3.6) + dot(R, Y + 1, 3.6) + p(`M${L - 7} ${Y - 9} L${L + 5} ${Y - 5}`) + p(`M${R + 7} ${Y - 9} L${R - 5} ${Y - 5}`);
      case 7: return c(L, Y, 8, '#fff') + c(R, Y, 8, '#fff') + dot(L + 1, Y + 1, 4.6) + dot(R + 1, Y + 1, 4.6) + dot(L + 2.5, Y - 1, 1.6, '#fff') + dot(R + 2.5, Y - 1, 1.6, '#fff');
      default: return dot(L, Y, 3.6) + dot(R, Y, 3.6);
    }
  }
  function mouth(i) {
    switch (i) {
      case 1: return p('M49 69 Q60 83 71 69 Z', '#fff') + p('M51 71.5 L69 71.5');
      case 2: return e(60, 74, 4.6, 5.6, INK);
      case 3: return p('M50 69 Q60 80 70 69 Z', INK) + p('M56 74 Q56 82 61 82 Q66 82 65 74 Z', '#FF7E9E');
      case 4: return p('M52 72 L68 72');
      case 5: return p('M51 72 Q62 77 70 67');
      case 6: return p('M51 76 Q60 68 69 76');
      case 7: return p('M48 67 L72 67 Q72 83 60 83 Q48 83 48 67 Z', INK) + p('M54 78 Q60 74 66 78 Q64 82 60 82 Q56 82 54 78 Z', '#FF7E9E');
      default: return p('M51 70 Q60 79 69 70');
    }
  }
  function face(i, hc) {
    switch (i) {
      case 1: return `<ellipse cx="41" cy="66" rx="6" ry="3.6" fill="#FF6F91" opacity=".55"/><ellipse cx="79" cy="66" rx="6" ry="3.6" fill="#FF6F91" opacity=".55"/>`;
      case 2: return [[44, 63], [40, 66], [47, 67], [76, 63], [80, 66], [73, 67]].map(([x, y]) => dot(x, y, 1.4, '#9A5A34')).join('');
      case 3: return c(49, 56, 9, 'rgba(255,255,255,.25)') + c(71, 56, 9, 'rgba(255,255,255,.25)') + p('M58 55 Q60 53 62 55') + p('M40 54 L34 52') + p('M80 54 L86 52');
      case 4: return p('M38 51 L59 51 Q59 63 49 63 Q39 63 38 51 Z', INK) + p('M61 51 L82 51 Q81 63 71 63 Q61 63 61 51 Z', INK) + p('M59 52 L61 52') + p('M38 51 L33 50') + p('M82 51 L87 50') +
        `<path d="M42 54 L47 54" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/><path d="M65 54 L70 54" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>`;
      case 5: return p('M47 68 C51 63 57 64 60 67 C63 64 69 63 73 68 C69 71 64 70 60 69 C56 70 51 71 47 68 Z', hc);
      case 7: return p('M33 45 L87 64') + e(71, 57, 8, 7, INK);
      default: return '';
    }
  }
  const beard = (hc) => p('M33 60 C34 82 46 93 60 93 C74 93 86 82 87 60 C84 71 77 78 70 77 C66 76 64 74 60 74 C56 74 54 76 50 77 C43 78 36 71 33 60 Z', hc);
  function hat(i, sc) {
    switch (i) {
      case 1: return p('M32 40 C31 18 89 18 88 40 Z', sc) + p('M28 40 Q60 50 92 40 Q94 47 60 52 Q26 47 28 40 Z', sc) + dot(60, 21, 3.4);
      case 2: return p('M33 41 C30 14 90 14 87 41 Z', sc) + `<rect x="30" y="35" width="60" height="11" rx="5.5" fill="#FFFDF8" ${S}/>` + c(60, 12, 7, '#FFFDF8');
      case 3: return p('M37 40 L35 16 L48 28 L60 11 L72 28 L85 16 L83 40 Z', '#FFC531') + dot(48, 35, 2.8, '#EF4B2A') + dot(60, 33, 3.2, '#3FA7F5') + dot(72, 35, 2.8, '#22C39B');
      case 4: return p('M47 33 L63 3 L79 31 Q63 38 47 33 Z', sc) + p('M53 22 L71 18') + p('M57 13 L67 11') + c(63, 4, 4.5, '#FFC531');
      case 5: return `<path d="M31 58 C28 17 92 17 89 58" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>` +
        `<rect x="22" y="48" width="14" height="22" rx="6" fill="${sc}" ${S}/><rect x="84" y="48" width="14" height="22" rx="6" fill="${sc}" ${S}/>`;
      case 6: return p('M80 29 L66 20 L67 38 Z', '#FF7EB9') + p('M80 29 L94 20 L93 38 Z', '#FF7EB9') + c(80, 29, 4.5, '#FF7EB9');
      case 7: return [0, 72, 144, 216, 288].map(a => { const r = a * Math.PI / 180; return c((83 + 7 * Math.cos(r)).toFixed(1), (31 + 7 * Math.sin(r)).toFixed(1), 5.5, '#FFFDF8'); }).join('') + c(83, 31, 4, '#FFC531');
      default: return '';
    }
  }

  let uid = 0;
  function sanitize(av) {
    if (!Array.isArray(av)) return null;
    const out = CATS.map((cat, i) => { const v = Math.floor(Number(av[i])); return Number.isFinite(v) && v >= 0 && v < cat.n ? v : 0; });
    return out;
  }
  function random() {
    const r = n => Math.floor(Math.random() * n);
    const opt = (n, none) => (Math.random() < none ? 0 : 1 + r(n - 1));
    return [r(6), r(10), r(5), r(8), r(8), opt(8, .45), opt(8, .5), r(8), r(8)].map((v, i) => Math.min(v, CATS[i].n - 1));
  }
  // Het poppetje zonder rondje eromheen (voor tekeningen zoals die op het beginscherm).
  function bust(av) {
    const [sk, hs, hci, ey, mo, fa, ha, sh] = sanitize(av) || STD;
    const skin = SKIN[sk], hc = HAIRC[hci], sc = SHIRT[sh];
    const [hb, hf] = hair(hs, hc);
    return [
      hb,
      p('M50 76 L50 92 Q60 98 70 92 L70 76 Z', skin),
      p('M14 128 C16 99 36 88 60 88 C84 88 104 99 106 128 Z', sc),
      p('M50 89 Q60 99 70 89'),
      c(33.5, 60, 6, skin) + c(86.5, 60, 6, skin),
      e(60, 58, 27, 29, skin),
      fa === 6 ? beard(hc) : '',
      eyes(ey),
      p('M58 63 Q60 66 62 63'),
      mouth(mo),
      fa !== 6 ? face(fa, hc) : '',
      hf,
      hat(ha, sc)
    ].join('');
  }
  function svg(av, size, cls) {
    av = sanitize(av) || STD;
    const id = 'kav' + (++uid), s = size ? ` width="${size}" height="${size}"` : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"${s}${cls ? ` class="${cls}" aria-hidden="true"` : ' role="img" aria-label="Avatar"'}><defs><clipPath id="${id}"><circle cx="60" cy="60" r="56"/></clipPath></defs>` +
      `<circle cx="60" cy="60" r="57" fill="${BG[av[8]]}"/><g clip-path="url(#${id})"><g transform="translate(0 4)">${bust(av)}</g></g>` +
      `<circle cx="60" cy="60" r="57" fill="none" stroke="${INK}" stroke-width="3.4"/></svg>`;
  }

  // ---------- Eén avatar voor alle spellen ----------
  const STD = [0, 1, 0, 0, 0, 0, 0, 0, 0], KEY = 'krabbel_av', NAMES = 'wvo-avs';
  const get = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (x) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (x) {} };
  function hash(t) { let n = 2166136261; for (const ch of String(t)) n = Math.imul(n ^ ch.charCodeAt(0), 16777619); return n >>> 0; }
  // Vaste avatar bij een naam of spelercode, voor wie er zelf (nog) geen heeft.
  function from(seed) {
    const q = i => hash(seed + '/' + i);
    return [q(0) % 6, q(1) % 10, q(2) % 5, q(3) % 8, q(4) % 8, q(5) % 2 ? 0 : q(6) % 8, q(7) % 2 ? 0 : q(8) % 8, q(9) % 8, q(10) % 8];
  }
  // Avatars van vóór de nieuwe huisstijl (zes getallen: kleur, haar, ogen, neus, mond, wangen) worden zo goed mogelijk omgezet.
  function oud(a) {
    if (!Array.isArray(a) || a.length !== 6 || !a.every(v => Number.isInteger(v) && v >= 0 && v < 12)) return null;
    const q = hash(a.join());
    return sanitize([q % 6, [0, 2, 1, 6, 8, 1][a[1]], (q >>> 5) % 5, [0, 1, 4, 3][a[2]], [0, 7, 4, 2][a[4]], a[5] ? 1 : 0, 0, (q >>> 9) % 8, [3, 1, 0, 4, 2, 5, 1, 0, 7, 5, 7, 3][a[0]]]);
  }
  const nine = a => (Array.isArray(a) && a.length === CATS.length ? sanitize(a) : oud(a));
  const any = (a, seed) => nine(a) || from(seed);
  function load() {
    let a = nine(get(KEY));
    if (!a) { a = nine(get('wvotest_av')) || nine(get('wvo-av')) || random(); put(KEY, a); }
    return a;
  }
  function save(a) { a = sanitize(a); if (a) put(KEY, a); return a; }
  // Op één telefoon spelen er meer mensen: hun avatar hoort bij hun naam, ook in elk spel dezelfde.
  const low = t => String(t || '').trim().toLowerCase();
  const own = t => { try { return !!low(t) && low(t) === low(localStorage.getItem('wvo-name')); } catch (x) { return false; } };
  function forName(t) { const m = get(NAMES) || {}; return own(t) ? load() : nine(m[low(t)]) || from('o-' + low(t)); }
  function hasName(t) { return own(t) || !!nine((get(NAMES) || {})[low(t)]); }
  function saveName(t, a) {
    a = sanitize(a); if (!a || !low(t)) return a;
    if (own(t)) return save(a);
    const m = get(NAMES) || {}; delete m[low(t)]; m[low(t)] = a;
    const k = Object.keys(m); k.slice(0, Math.max(0, k.length - 60)).forEach(x => { delete m[x]; });
    put(NAMES, m); return a;
  }
  // Schrikgezicht: grote ogen en een open mond, zonder zonnebril of ooglapje.
  function shock(a) { a = (sanitize(a) || STD).slice(); a[3] = 7; a[4] = 2; if (a[5] === 4 || a[5] === 7) a[5] = 0; return a; }

  // Avatar maken: een venster over de hele pagina, op elke pagina hetzelfde.
  const CSS = `.kav{position:fixed;inset:0;z-index:30;overflow-y:auto;overscroll-behavior:contain;background:#FFF6E6 radial-gradient(#EADBC0 1.3px,transparent 1.7px) 0 0/22px 22px;color:${INK};font:500 17px/1.4 Outfit,system-ui,sans-serif;padding:max(14px,env(safe-area-inset-top,0px)) 16px 0}
.kav *{box-sizing:border-box}.kav button{font-family:inherit;color:inherit;cursor:pointer}
.kav-in{max-width:488px;margin:0 auto}
.kav h2{font:400 26px/1.1 "Erica One","Arial Black",sans-serif;margin:0;text-shadow:2px 2px 0 #FFC531}
.kav-top{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:16px;background:#FFE7A0;border:3px solid ${INK};border-radius:20px;box-shadow:5px 6px 0 ${INK};padding:12px 14px;margin:12px 0 16px}
.kav-top .kav-big{flex:none;width:112px;height:112px;border-radius:50%;box-shadow:4px 5px 0 ${INK}}.kav-top p{margin:0 0 8px;font-size:15px;line-height:1.3}
.kav svg{display:block;width:100%;height:100%}
.kav-mini{background:#fff;border:2px solid ${INK};border-radius:10px;padding:7px 12px;font:700 15px Outfit,system-ui,sans-serif;box-shadow:0 2px 0 ${INK}}
.kav-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}
.kav-tabs button{background:#fff;border:2.5px solid ${INK};border-radius:999px;padding:6px 13px;font:800 15px Outfit,system-ui,sans-serif;box-shadow:0 3px 0 ${INK}}
.kav-tabs button[aria-pressed=true]{background:${INK};color:#fff}
.kav-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.kav-grid button{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0;background:#fff;border:2.5px solid ${INK};border-radius:16px;padding:8px 4px 6px;box-shadow:0 3px 0 ${INK};font:700 12px Outfit,system-ui,sans-serif}
.kav-grid button[aria-pressed=true]{background:#FFC531}
.kav-grid .k{width:100%;max-width:64px;aspect-ratio:1}.kav-grid i{width:44px;height:44px;border-radius:50%;border:3px solid ${INK};margin:6px 0}
.kav-foot{position:sticky;bottom:0;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:10px;padding:14px 0 max(16px,env(safe-area-inset-bottom,0px));background:linear-gradient(transparent,#FFF6E6 14px)}
.kav-foot button{border:3px solid ${INK};border-radius:16px;padding:13px 8px;font:800 18px Outfit,system-ui,sans-serif;box-shadow:0 5px 0 ${INK};background:#FFFDF8}.kav-foot button:last-child{background:#22C39B}
.kav button:active{transform:translateY(2px)}.kav button:focus-visible{outline:4px solid #3FA7F5;outline-offset:2px}`;
  let open = null;
  function edit(o) {
    if (open) open();
    if (!document.getElementById('kavcss')) { const st = document.createElement('style'); st.id = 'kavcss'; st.textContent = CSS; document.head.append(st); }
    let av = (sanitize(o.av) || random()).slice(), cat = 1;
    const back = document.activeElement, over = document.documentElement.style.overflow;
    const el = document.createElement('div');
    el.className = 'kav'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Avatar maken');
    el.innerHTML = '<div class="kav-in"><h2></h2><div class="kav-top"><div class="kav-big"></div><div><p></p><button type="button" class="kav-mini" data-kav="dobbel">Verras me</button></div></div>' +
      '<div class="kav-tabs"></div><div class="kav-grid"></div><div class="kav-foot"><button type="button" data-kav="annuleer">Annuleer</button><button type="button" data-kav="klaar">Klaar</button></div></div>';
    const $ = q => el.querySelector(q);
    $('h2').textContent = o.title || 'Jouw avatar';
    $('p').textContent = o.text || 'Deze heb je in alle spellen.';
    const draw = () => {
      $('.kav-big').innerHTML = svg(av);
      $('.kav-tabs').innerHTML = CATS.map((x, i) => `<button type="button" data-kav="cat" data-i="${i}" aria-pressed="${i === cat}">${x.label}</button>`).join('');
      $('.kav-grid').innerHTML = CATS[cat].names.map((n, i) => {
        const b = av.slice(); b[cat] = i;
        return `<button type="button" data-kav="kies" data-i="${i}" aria-pressed="${av[cat] === i}">${CATS[cat].colors ? `<i style="background:${CATS[cat].colors[i]}"></i>` : `<span class="k">${svg(b)}</span>`}<span>${n}</span></button>`;
      }).join('');
    };
    const close = () => { el.remove(); removeEventListener('keydown', esc); document.documentElement.style.overflow = over; open = null; if (back && back.isConnected) back.focus({ preventScroll: true }); };
    const esc = x => { if (x.key === 'Escape') close(); };
    el.onclick = x => {
      const b = x.target.closest('[data-kav]'); if (!b) return;
      const w = b.dataset.kav, i = Number(b.dataset.i);
      if (w === 'annuleer') return close();
      if (w === 'klaar') { const uit = av.slice(); close(); return o.done(uit); }
      if (w === 'dobbel') av = random(); else if (w === 'cat') cat = i; else if (w === 'kies') av[cat] = i;
      draw();
      const f = el.querySelector(w === 'dobbel' ? '[data-kav=dobbel]' : `[data-kav=${w}][data-i="${i}"]`); if (f) f.focus({ preventScroll: true });
    };
    draw(); document.body.append(el); document.documentElement.style.overflow = 'hidden'; addEventListener('keydown', esc); open = close;
    $('[data-kav=klaar]').focus({ preventScroll: true });
  }
  window.KrabbelAvatar = { CATS, svg, bust, random, sanitize, from, any, shock, load, save, forName, hasName, saveName, edit };
})();
