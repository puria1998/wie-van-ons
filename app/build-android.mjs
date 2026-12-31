/* Android-deel van build.mjs: maakt of werkt het Android-project bij (Capacitor) en zet naam, versie,
   ondertekening, staand scherm, scherm-aan, aankopen, icoon en opstartscherm goed.
   Ondertekenen gebeurt alleen als WVO_KEYSTORE (pad naar de uploadsleutel, PKCS12) en WVO_KEY_PASS gezet zijn;
   dat doet de bouwstraat (.github/workflows/android.yml). */
import fs from 'node:fs';
import path from 'node:path';

export default function ({ here, pkg, build, run, must, art, pngRGB, Resvg }) {
  const proj = path.join(here, 'android');
  if (!fs.existsSync(path.join(proj, 'app/build.gradle'))) run('npx cap add android');
  else run('npx cap sync android');

  const main = path.join(proj, 'app/src/main');
  const res = path.join(main, 'res');
  const edit = (p, fn) => { const a = fs.readFileSync(p, 'utf8'); const b = fn(a); must(typeof b === 'string', `bewerken mislukt: ${p}`); fs.writeFileSync(p, b); };
  const put = (p, data) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, data); };
  const appId = JSON.parse(fs.readFileSync(path.join(here, 'capacitor.config.json'), 'utf8')).appId;

  /* Versie en ondertekening. versionCode moet bij elke upload naar Google Play hoger zijn. */
  edit(path.join(proj, 'app/build.gradle'), x => {
    must(/versionCode \d+/.test(x) && /versionName "[^"]*"/.test(x), 'versionCode/versionName niet gevonden in build.gradle');
    x = x.replace(/versionCode \d+/, `versionCode ${build}`).replace(/versionName "[^"]*"/, `versionName "${pkg.version}"`);
    if (!x.includes('signingConfigs {')) {
      must(x.includes('    buildTypes {'), 'buildTypes niet gevonden in build.gradle');
      x = x.replace('    buildTypes {', `    signingConfigs {
        release {
            def ks = System.getenv('WVO_KEYSTORE')
            if (ks) {
                storeFile file(ks)
                storeType 'pkcs12'
                storePassword System.getenv('WVO_KEY_PASS')
                keyAlias 'upload'
                keyPassword System.getenv('WVO_KEY_PASS')
            }
        }
    }
    buildTypes {`);
      must(/release \{\s*\n\s*minifyEnabled false/.test(x), 'release-blok niet gevonden in build.gradle');
      x = x.replace(/(buildTypes \{\s*\n\s*release \{\s*\n)/, `$1            if (System.getenv('WVO_KEYSTORE')) signingConfig signingConfigs.release\n`);
    }
    return x;
  });

  /* Alleen staand, aankopen via Google Play, en altijd de lichte papierkleur van de huisstijl als achtergrond. */
  edit(path.join(main, 'AndroidManifest.xml'), x => {
    if (!x.includes('android:screenOrientation')) x = x.replace('android:name=".MainActivity"', 'android:name=".MainActivity"\n            android:screenOrientation="portrait"');
    if (!x.includes('com.android.vending.BILLING')) x = x.replace('<uses-permission android:name="android.permission.INTERNET" />', '<uses-permission android:name="android.permission.INTERNET" />\n    <uses-permission android:name="com.android.vending.BILLING" />');
    must(x.includes('screenOrientation="portrait"') && x.includes('vending.BILLING'), 'AndroidManifest.xml niet goed bijgewerkt');
    return x;
  });
  put(path.join(res, 'values/wvo_colors.xml'), '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="wvo_bg">#FFF6E6</color>\n</resources>\n');
  put(path.join(res, 'values-night/wvo_colors.xml'), '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="wvo_bg">#FFF6E6</color>\n</resources>\n');
  edit(path.join(res, 'values/ic_launcher_background.xml'), x => x.replace(/#[0-9A-Fa-f]{6}/, '#FFC531'));
  edit(path.join(res, 'values/strings.xml'), x => x.replace(/(<string name="app_name">)[^<]*/, '$1Wie van ons?').replace(/(<string name="title_activity_main">)[^<]*/, '$1Wie van ons?'));
  edit(path.join(res, 'values/styles.xml'), x => {
    if (!x.includes('@color/wvo_bg')) {
      x = x.replace('<item name="android:background">@null</item>', '<item name="android:background">@null</item>\n        <item name="android:windowBackground">@color/wvo_bg</item>');
      x = x.replace('<item name="android:background">@drawable/splash</item>', '<item name="android:background">@drawable/splash</item>\n        <item name="windowSplashScreenBackground">#FFF6E6</item>\n        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>');
    }
    must(x.includes('@color/wvo_bg') && x.includes('windowSplashScreenBackground'), 'styles.xml niet goed bijgewerkt');
    return x;
  });

  /* Tijdens een spel moet het scherm aan blijven. */
  const pkgDir = path.join(main, 'java', ...appId.split('.'));
  put(path.join(pkgDir, 'MainActivity.java'), `package ${appId};

import android.os.Bundle;
import android.view.WindowManager;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Tijdens een spel moet het scherm aan blijven.
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }
}
`);

  /* Icoon: een gelaagd icoon (achtergrond en gezicht apart, zodat elke telefoon zijn eigen vorm kan uitsnijden)
     plus gewone vierkante en ronde iconen voor oudere telefoons. */
  const png = (svg, W) => {
    const img = new Resvg(svg, { fitTo: { mode: 'width', value: W }, font: { loadSystemFonts: false } }).render();
    must(img.width === W, 'verkeerde afmeting');
    return img.asPng();
  };
  const round = svg => svg.replace(/<svg ([^>]*)>/, (m, a) => {
    const W = +a.match(/width="(\d+)"/)[1];
    return `<svg ${a}><defs><clipPath id="c"><circle cx="${W / 2}" cy="${W / 2}" r="${W / 2}"/></clipPath></defs><g clip-path="url(#c)">`;
  }).replace(/<\/svg>$/, '</g></svg>');
  const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
  for (const [d, k] of Object.entries(dens)) {
    const L = 48 * k, A = 108 * k;
    put(path.join(res, `mipmap-${d}/ic_launcher.png`), png(art(L, L, L * 0.6, true), L));
    put(path.join(res, `mipmap-${d}/ic_launcher_round.png`), png(round(art(L, L, L * 0.56, true)), L));
    put(path.join(res, `mipmap-${d}/ic_launcher_foreground.png`), png(art(A, A, A * 0.37, true, 'fg'), A));
    put(path.join(res, `mipmap-${d}/ic_launcher_background.png`), png(art(A, A, A * 0.37, true, 'bg'), A));
  }
  const layered = '<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@mipmap/ic_launcher_background"/>\n    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n</adaptive-icon>\n';
  put(path.join(res, 'mipmap-anydpi-v26/ic_launcher.xml'), layered);
  put(path.join(res, 'mipmap-anydpi-v26/ic_launcher_round.xml'), layered);

  /* Opstartscherm voor oudere Android-versies (vanaf Android 12 toont het systeem het icoon op de papierkleur). */
  const splashes = { 'drawable': [480, 320], 'drawable-port-mdpi': [320, 480], 'drawable-port-hdpi': [480, 800], 'drawable-port-xhdpi': [720, 1280], 'drawable-port-xxhdpi': [960, 1600], 'drawable-port-xxxhdpi': [1280, 1920], 'drawable-land-mdpi': [480, 320], 'drawable-land-hdpi': [800, 480], 'drawable-land-xhdpi': [1280, 720], 'drawable-land-xxhdpi': [1600, 960], 'drawable-land-xxxhdpi': [1920, 1280] };
  for (const [d, [W, H]] of Object.entries(splashes)) put(path.join(res, d, 'splash.png'), pngRGB(art(W, H, Math.min(W, H) * 0.36, true, 'splash'), W, H));

  /* Icoon voor de Play Store (512 x 512). */
  put(path.join(here, 'store-android/icon-512.png'), pngRGB(art(512, 512, 320, true), 512, 512));
  console.log(`Android-project klaar: versie ${pkg.version}, versionCode ${build}, pakket ${appId}${process.env.WVO_KEYSTORE ? ', met uploadsleutel' : ', zonder handtekening'}`);
}
