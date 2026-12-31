/* Zet in het Android-project alle spellen gratis open (WVO_FREE in native.js; game.js past prijzen en uitleg daarop aan).
   De losse apk is altijd gratis. De app-bundel (.aab) voor Google Play ook, zolang "androidGratis" in package.json op true staat:
   dan voert .github/workflows/android.yml dit uit vóór het bouwen van de .aab, anders pas erna.
   Gebruik (vanuit app/android): node ../free-apk.mjs */
import fs from 'node:fs';
const p = 'app/src/main/assets/public/native.js', a = 'window.WVO_APP = 1;', b = a + '\nwindow.WVO_FREE = 1;';
let t = fs.readFileSync(p, 'utf8');
if (!t.includes(a)) throw new Error(`native.js: "${a}" niet gevonden`);
if (!t.includes('window.WVO_FREE = 1;')) fs.writeFileSync(p, t.replace(a, b));
console.log('Android: alle spellen gratis.');
