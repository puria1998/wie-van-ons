/* Maakt de app van Wie van ons? klaar om te bouwen, voor iPhone of Android.
   1. Zet de website (index.html, game.js, questions.js en de map krabbel/) in www/, met de
      verbindingsbibliotheken erin, zodat de app ook zonder internet opent.
   2. Maakt of werkt het Xcode- of Android-project bij (Capacitor).
   3. Zet naam, versie, staand scherm, icoon en opstartscherm goed.
   Gebruik: node build.mjs           iPhone (BUILD_NUMBER=12 zet het buildnummer)
            node build.mjs android   Android (BUILD_NUMBER is dan de versionCode) */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execSync } from 'node:child_process';
import { Resvg } from '@resvg/resvg-js';

const here = path.dirname(new URL(import.meta.url).pathname);
const root = path.resolve(here, '..');
const www = path.join(here, 'www');
const nm = p => path.join(here, 'node_modules', p);
const pkg = JSON.parse(fs.readFileSync(path.join(here, 'package.json'), 'utf8'));
const must = (ok, msg) => { if (!ok) throw new Error(msg); };
const platform = (process.argv[2] || 'ios').toLowerCase();
must(['ios', 'android'].includes(platform), 'gebruik: node build.mjs [ios|android]');
const build = String(process.env.BUILD_NUMBER || '1').replace(/\D/g, '') || '1';

/* ---------- 1. webbestanden ---------- */
fs.rmSync(www, { recursive: true, force: true });
fs.mkdirSync(www, { recursive: true });
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
/* De lettertypes staan in krabbel/fonts/ en komen met die map mee. */
const appCss = `<style>
body{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;overscroll-behavior:none}
input{-webkit-user-select:text;user-select:text}
</style>
</head>`;
must(html.includes('</head>'), 'einde van de kop van index.html niet gevonden');
html = html.replace('</head>', appCss);
/* Ruimte voor de statusbalk en het eiland van de iPhone. Staat onderaan, zodat het na de gewone opmaak komt. */
const safeCss = `<style>
.bar,body.ingame .bar{padding-top:max(12px,env(safe-area-inset-top))}
#sheet{padding-top:max(12px,env(safe-area-inset-top))}
#atten{padding-top:max(20px,env(safe-area-inset-top))}
body::before{content:"";position:fixed;top:0;left:0;right:0;height:env(safe-area-inset-top);background:var(--paper);z-index:12;pointer-events:none}
</style>
</body>`;
must(html.includes('</body>'), 'einde van index.html niet gevonden');
html = html.replace('</body>', safeCss);
const scripts = /<script src="questions\.js(\?v=\d+)?"><\/script>\n<script src="game\.js(\?v=\d+)?"><\/script>/;
must(scripts.test(html), 'script-regels niet gevonden in index.html');
html = html.replace(scripts, '<script src="native.js"></script>\n<script src="mqtt.min.js"></script>\n<script src="questions.js"></script>\n<script src="game.js"></script>');
fs.writeFileSync(path.join(www, 'index.html'), html);
for (const f of ['questions.js', 'game.js', 'icoon.svg']) fs.copyFileSync(path.join(root, f), path.join(www, f));
const game = fs.readFileSync(path.join(root, 'game.js'), 'utf8');
must(game.includes('window.WVO_APP'), 'game.js heeft nog geen app-modus');
fs.copyFileSync(path.join(here, 'native.js'), path.join(www, 'native.js'));
fs.copyFileSync(nm('mqtt/dist/mqtt.min.js'), path.join(www, 'mqtt.min.js'));
/* Krabbel (tekenen en raden) heeft een eigen pagina met eigen lettertypes en verbinding (PeerJS).
   In de app krijgt die pagina ook de koppeling met iOS (aankopen, trillen, delen). */
const kbDst = path.join(www, 'krabbel');
fs.cpSync(path.join(root, 'krabbel'), kbDst, { recursive: true });
let kb = fs.readFileSync(path.join(kbDst, 'index.html'), 'utf8');
must(html.includes('<script src="krabbel/avatar.js'), 'index.html laadt avatar.js niet');
must(kb.includes('<script src="config.js"></script>'), 'config.js-regel niet gevonden in krabbel/index.html');
kb = kb.replace('<script src="config.js"></script>', '<script src="../native.js"></script>\n<script src="config.js"></script>');
fs.writeFileSync(path.join(kbDst, 'index.html'), kb);
for (const f of ['peerjs.min.js', 'verbind.js', 'avatar.js', 'packs.js', 'config.js']) must(fs.existsSync(path.join(kbDst, f)), `krabbel/${f} ontbreekt`);

/* Nieuwe spellen om te testen (map test/): alleen in de iPhone-app, en alleen als "testspellen" in package.json aan staat.
   Zet dat uit voor een versie die naar de App Store gaat zonder deze spellen. */
if (platform === 'ios' && pkg.testspellen) {
  const dst = path.join(www, 'nieuw');
  fs.mkdirSync(dst);
  for (const f of ['data.js', 'spel.js', 'verbind.js']) fs.copyFileSync(path.join(root, 'test', f), path.join(dst, f));
  let t = fs.readFileSync(path.join(root, 'test/index.html'), 'utf8');
  for (const [a, b] of [
    ['<script src="../krabbel/avatar.js?v=2"></script>', '<script src="../native.js"></script>\n<script src="../krabbel/avatar.js?v=2"></script>'],
    ['<script src="vijf.js?v=1"></script>\n', ''] // Vieze Vijf is 18+ en staat alleen op de website
  ]) { must(t.includes(a), `"${a.trim()}" niet gevonden in test/index.html`); t = t.replace(a, b); }
  fs.writeFileSync(path.join(dst, 'index.html'), t);
  const home = path.join(www, 'index.html');
  fs.writeFileSync(home, fs.readFileSync(home, 'utf8').replace('<script src="native.js"></script>', '<script>window.WVO_NIEUW = 1;</script>\n<script src="native.js"></script>'));
}

/* Android: andere woorden voor de winkel, en de ruimte voor status- en navigatiebalk komt uit de variabelen
   die Capacitor op Android zet (--safe-area-inset-*). Op de iPhone blijft env() gewoon werken. */
if (platform === 'android') {
  const words = [['iPhone-app', 'app'], ['Apple-account', 'Google-account'], ['Aankopen lopen via Apple.', 'Aankopen lopen via Google Play.']];
  for (const f of ['index.html', 'game.js', 'krabbel/index.html', 'krabbel/avatar.js']) {
    const p = path.join(www, f);
    let t = fs.readFileSync(p, 'utf8');
    for (const [a, b] of words) t = t.split(a).join(b);
    t = t.replace(/env\(safe-area-inset-(top|right|bottom|left)(,[^()]*)?\)/g, 'var(--safe-area-inset-$1,env(safe-area-inset-$1$2))');
    must(!/iPhone|Apple/.test(t.replace(/\/\*[\s\S]*?\*\//g, '')), `${f} noemt nog iPhone of Apple`);
    fs.writeFileSync(p, t);
  }
}
console.log('www klaar:', fs.readdirSync(www).join(', '));

const run = cmd => execSync(cmd, { cwd: here, stdio: 'inherit' });

/* ---------- icoon en opstartscherm: tekenwerk ---------- */
/* Zelfde tekenaar als de avatars in de spellen (krabbel/avatar.js): iemand die schrikt omdat iedereen wijst. */
const KA = (w => { new Function('window', fs.readFileSync(path.join(root, 'krabbel/avatar.js'), 'utf8'))(w); return w.KrabbelAvatar; })({});
const HERO = [1, 2, 0, 7, 2, 0, 0, 2, 0], INK = '#1D1B1A', SUN = '#FFC531', SHIRT = '#3FA7F5';
/* layer: 'bg' alleen de gele achtergrond met stralen, 'fg' alleen het poppetje en de streepjes (doorzichtig),
   'splash' het opstartscherm (papier met stippen en de avatar in een rondje), anders het hele icoon. */
const art = (W, H, faceSize, withMarks, layer) => {
  const cx = W / 2, splash = layer === 'splash', cy = H / 2 + (splash ? 0 : faceSize * 0.05), r = faceSize / 2, k = faceSize / 78, n = x => x.toFixed(2);
  const marks = withMarks ? `<g stroke="#EF4B2A" stroke-width="${n(r * 0.1)}" stroke-linecap="round">` + [-0.62, -0.31, 0.31, 0.62].map(a => {
    const p = q => `${n(cx + Math.sin(a) * r * q)} ${n(cy - Math.cos(a) * r * q)}`;
    return `<path d="M${p(splash ? 1.22 : 1.24)} L${p(1.46)}"/>`;
  }).join('') + '</g>' : '';
  const rays = Array.from({ length: 12 }, (_, i) => {
    const R = W + H, a = i * Math.PI / 6, p = b => `${n(cx + Math.cos(b) * R)},${n(cy + Math.sin(b) * R)}`;
    return `<polygon points="${n(cx)},${n(cy)} ${p(a)} ${p(a + Math.PI / 12)}" fill="#FFD65E"/>`;
  }).join('');
  const step = Math.max(W, H) / 60, back = splash
    ? `<defs><pattern id="stip" width="${n(step)}" height="${n(step)}" patternUnits="userSpaceOnUse"><circle cx="${n(step / 2)}" cy="${n(step / 2)}" r="${n(step * 0.065)}" fill="#EADBC0"/></pattern></defs><rect width="${W}" height="${H}" fill="#FFF6E6"/><rect width="${W}" height="${H}" fill="url(#stip)"/>`
    : `<rect width="${W}" height="${H}" fill="${SUN}"/>${rays}`;
  /* Het lijf loopt door tot onder de rand, ook als een telefoon het icoon verschuift of anders uitsnijdt. */
  const pop = splash ? `<g transform="translate(${n(cx - r)} ${n(cy - r)})">${KA.svg(HERO, faceSize)}</g>`
    : `<g transform="translate(${n(cx - 60 * k)} ${n(cy - 58 * k)}) scale(${n(k)})">${KA.bust(HERO)}<rect x="14" y="124" width="92" height="240" fill="${SHIRT}"/><path d="M14 124 V364 M106 124 V364" stroke="${INK}" stroke-width="3.2"/></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${layer === 'fg' ? '' : back}${layer === 'bg' ? '' : marks + pop}</svg>`;
};
/* PNG zonder doorzichtigheid (Apple weigert een app-icoon met alfakanaal). */
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
const pngRGB = (svg, W, H) => {
  const img = new Resvg(svg, { fitTo: { mode: 'width', value: W }, font: { loadSystemFonts: false } }).render();
  must(img.width === W && img.height === H, 'verkeerde afmeting');
  const px = img.pixels, raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) {
    raw[y * (W * 3 + 1)] = 0;
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4, o = y * (W * 3 + 1) + 1 + x * 3, a = px[i + 3] / 255;
      raw[o] = Math.round(px[i] * a + 255 * (1 - a)); raw[o + 1] = Math.round(px[i + 1] * a + 255 * (1 - a)); raw[o + 2] = Math.round(px[i + 2] * a + 255 * (1 - a));
    }
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
};
if (platform === 'ios') {
  /* ---------- 2. Xcode-project ---------- */
  if (!fs.existsSync(path.join(here, 'ios/App/App.xcodeproj'))) run('npx cap add ios');
  else run('npx cap sync ios');

  /* ---------- 3. instellingen ---------- */
  const app = path.join(here, 'ios/App/App');
  const edit = (file, fn) => { const p = path.join(app, file); const a = fs.readFileSync(p, 'utf8'); const b = fn(a); fs.writeFileSync(p, b); };
  const plistSet = (xml, key, valueXml) => {
    const re = new RegExp(`(<key>${key}</key>\\s*)(<string>[^<]*</string>|<true/>|<false/>|<array>[\\s\\S]*?</array>)`);
    if (re.test(xml)) return xml.replace(re, `$1${valueXml}`);
    const end = xml.lastIndexOf('</dict>');
    return xml.slice(0, end) + `\t<key>${key}</key>\n\t${valueXml}\n` + xml.slice(end);
  };
  edit('Info.plist', x => {
    x = plistSet(x, 'CFBundleDisplayName', '<string>Wie van ons?</string>');
    x = plistSet(x, 'CFBundleDevelopmentRegion', '<string>nl</string>');
    x = plistSet(x, 'ITSAppUsesNonExemptEncryption', '<false/>');
    x = plistSet(x, 'UIRequiredDeviceCapabilities', '<array>\n\t\t<string>arm64</string>\n\t</array>');
    x = plistSet(x, 'UISupportedInterfaceOrientations', '<array>\n\t\t<string>UIInterfaceOrientationPortrait</string>\n\t</array>');
    x = plistSet(x, 'UIRequiresFullScreen', '<true/>');
    /* De huisstijl is altijd licht (papier); zo blijven klok en batterij bovenin ook in de donkere modus leesbaar. */
    x = plistSet(x, 'UIUserInterfaceStyle', '<string>Light</string>');
    /* Krabbel: "Bewaar of deel tekening" kan de tekening in Foto's zetten. Zonder deze tekst stopt de app dan. */
    x = plistSet(x, 'NSPhotoLibraryAddUsageDescription', "<string>Wie van ons? bewaart je Krabbel-tekening in Foto's als je daarom vraagt.</string>");
    return x;
  });
  edit('../App.xcodeproj/project.pbxproj', x => x
    .replace(/TARGETED_DEVICE_FAMILY = "[^"]*";/g, 'TARGETED_DEVICE_FAMILY = 1;')
    .replace(/MARKETING_VERSION = [^;]*;/g, `MARKETING_VERSION = ${pkg.version};`)
    .replace(/CURRENT_PROJECT_VERSION = [^;]*;/g, `CURRENT_PROJECT_VERSION = ${build};`));
  edit('AppDelegate.swift', x => x.includes('isIdleTimerDisabled') ? x : x.replace(
    '// Override point for customization after application launch.',
    '// Override point for customization after application launch.\n        // Tijdens een spel moet het scherm aan blijven.\n        application.isIdleTimerDisabled = true'));

  /* ---------- 4. icoon en opstartscherm ---------- */
  const iconSvg = art(1024, 1024, 640, true);
  fs.writeFileSync(path.join(here, 'icon.svg'), iconSvg);
  fs.writeFileSync(path.join(app, 'Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png'), pngRGB(iconSvg, 1024, 1024));
  const splash = pngRGB(art(2732, 2732, 560, true, 'splash'), 2732, 2732);
  for (const f of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']) fs.writeFileSync(path.join(app, 'Assets.xcassets/Splash.imageset', f), splash);
  console.log(`iOS-project klaar: versie ${pkg.version}, build ${build}, bundel-ID ${JSON.parse(fs.readFileSync(path.join(here, 'capacitor.config.json'), 'utf8')).appId}`);
}

if (platform === 'android') await import('./build-android.mjs').then(m => m.default({ here, www, pkg, build, run, must, art, pngRGB, Resvg }));
