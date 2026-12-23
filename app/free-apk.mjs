/* Alleen voor de losse Android-apk (buiten Google Play, waar betalen niet kan): zet alle spellen gratis open.
   Wordt in .github/workflows/android.yml uitgevoerd ná het maken van de .aab voor Google Play, dus die blijft betaald.
   Gebruik (vanuit app/android): node ../free-apk.mjs */
import fs from 'node:fs';
const dir = 'app/src/main/assets/public';
const edit = (file, pairs) => {
  const p = `${dir}/${file}`;
  let t = fs.readFileSync(p, 'utf8');
  for (const [a, b] of pairs) {
    if (!t.includes(a)) throw new Error(`${file}: "${a}" niet gevonden`);
    t = t.replace(a, b);
  }
  fs.writeFileSync(p, t);
};
edit('native.js', [['window.WVO_APP = 1;', 'window.WVO_APP = 1;\nwindow.WVO_FREE = 1;']]);
edit('game.js', [
  ["price = !g.product ? 'Gratis'", "price = !g.product || window.WVO_FREE ? 'Gratis'"],
  ['rs.hidden = !(APP && window.WVO_STORE);', 'rs.hidden = true;']
]);
console.log('Apk-versie: alle spellen gratis.');
