/* Zet de Android-app op Google Play via de Google Play Developer API.
   Nodig: het geheim PLAY_SERVICE_ACCOUNT_JSON (de JSON-sleutel van een serviceaccount met toegang tot de app in Play Console).
   De app moet in Play Console al bestaan en de eerste app-bundel moet daar met de hand zijn geüpload (eis van Google).

   node play.mjs --track internal --aab pad/naar/wie-van-ons.aab   app-bundel naar een testtrack (internal of alpha = gesloten test)
   node play.mjs --listing                                          winkelvermelding, afbeeldingen en contactgegevens bijwerken
   node play.mjs --products                                         de drie in-app-aankopen aanmaken of bijwerken (€ 1,99, NL en BE)
   Opties kun je combineren. Teksten en afbeeldingen staan in store-android/. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const here = path.dirname(new URL(import.meta.url).pathname);
const L = JSON.parse(fs.readFileSync(path.join(here, 'store-android/listing.json'), 'utf8'));
const PKG = JSON.parse(fs.readFileSync(path.join(here, 'capacitor.config.json'), 'utf8')).appId;
const arg = n => { const i = process.argv.indexOf('--' + n); return i < 0 ? null : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
const track = arg('track'), aab = arg('aab'), doListing = !!arg('listing'), doProducts = !!arg('products');
if (aab && !['internal', 'alpha', 'beta', 'production'].includes(track)) throw new Error('kies --track internal, alpha, beta of production');

const sa = JSON.parse(process.env.PLAY_SERVICE_ACCOUNT_JSON || 'null');
if (!sa || !sa.client_email || !sa.private_key) throw new Error('PLAY_SERVICE_ACCOUNT_JSON ontbreekt of is geen serviceaccount-sleutel');

const b64u = b => Buffer.from(b).toString('base64url');
async function token() {
  const now = Math.floor(Date.now() / 1000);
  const head = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const body = b64u(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher', aud: sa.token_uri || 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const sig = crypto.createSign('RSA-SHA256').update(`${head}.${body}`).sign(sa.private_key, 'base64url');
  const r = await fetch(sa.token_uri || 'https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${body}.${sig}` })
  });
  const j = await r.json();
  if (!j.access_token) throw new Error('inloggen bij Google mislukt: ' + JSON.stringify(j));
  return j.access_token;
}
const TOKEN = await token();
const API = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/' + PKG;
const UP = 'https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications/' + PKG;
async function call(method, url, body, type) {
  const headers = { authorization: 'Bearer ' + TOKEN };
  if (body !== undefined) headers['content-type'] = type || 'application/json';
  const r = await fetch(url, { method, headers, body: body === undefined ? undefined : (type ? body : JSON.stringify(body)) });
  const t = await r.text();
  if (!r.ok) { const e = new Error(`${method} ${url.replace(/^https:\/\/[^/]+/, '')}: ${r.status} ${t.slice(0, 800)}`); e.status = r.status; e.body = t; throw e; }
  return t ? JSON.parse(t) : {};
}

if (aab || doListing) {
  const edit = (await call('POST', `${API}/edits`, {})).id;
  console.log('Bewerking geopend.');
  if (aab) {
    const b = await call('POST', `${UP}/edits/${edit}/bundles?uploadType=media`, fs.readFileSync(aab), 'application/octet-stream');
    console.log(`App-bundel geüpload: versionCode ${b.versionCode}.`);
    const release = s => ({ track, releases: [{ name: `${JSON.parse(fs.readFileSync(path.join(here, 'package.json'), 'utf8')).version} (${b.versionCode})`, versionCodes: [String(b.versionCode)], status: s, releaseNotes: [{ language: L.language, text: L.releaseNotes }] }] });
    try { await call('PUT', `${API}/edits/${edit}/tracks/${track}`, release('completed')); console.log(`Klaar voor de track ${track}.`); }
    catch (e) {
      /* Een app die nog nooit is gepubliceerd accepteert alleen concepten. */
      if (!/draft/i.test(e.body || '')) throw e;
      await call('PUT', `${API}/edits/${edit}/tracks/${track}`, release('draft'));
      console.log(`Als concept op de track ${track} gezet: publiceer de release in Play Console.`);
    }
  }
  if (doListing) {
    await call('PATCH', `${API}/edits/${edit}/details`, { defaultLanguage: L.language, contactEmail: L.contactEmail, contactWebsite: L.contactWebsite });
    await call('PUT', `${API}/edits/${edit}/listings/${L.language}`, { language: L.language, title: L.title, shortDescription: L.shortDescription, fullDescription: L.fullDescription });
    for (const [type, all] of Object.entries(L.images)) {
      /* Afbeeldingen die niet in de map staan (de screenshots zitten niet in git) laten we in Play Console staan. */
      const files = all.filter(f => fs.existsSync(path.join(here, 'store-android', f)));
      if (files.length < all.length) { console.log(`Afbeeldingen ${type}: niet gevonden, overgeslagen.`); continue; }
      await call('DELETE', `${API}/edits/${edit}/listings/${L.language}/${type}`);
      for (const f of files) await call('POST', `${UP}/edits/${edit}/listings/${L.language}/${type}?uploadType=media`, fs.readFileSync(path.join(here, 'store-android', f)), 'image/png');
      console.log(`Afbeeldingen ${type}: ${files.length}.`);
    }
    console.log('Winkelvermelding bijgewerkt.');
  }
  try { await call('POST', `${API}/edits/${edit}:commit`); }
  catch (e) {
    if (!/changesNotSentForReview/i.test(e.body || '')) throw e;
    await call('POST', `${API}/edits/${edit}:commit?changesNotSentForReview=true`);
    console.log('Opgeslagen zonder automatisch insturen: stuur de wijzigingen in Play Console in ("Publicatieoverzicht").');
  }
  console.log('Opgeslagen in Google Play.');
}

if (doProducts) {
  for (const p of L.products) {
    const [u, c = '0'] = String(p.price).split('.');
    const money = { currencyCode: 'EUR', units: u, nanos: Number(c.padEnd(2, '0').slice(0, 2)) * 10000000 };
    const body = {
      packageName: PKG, productId: p.productId,
      listings: [{ languageCode: L.language, title: p.title, description: p.description }],
      purchaseOptions: [{
        purchaseOptionId: 'kopen',
        buyOption: { legacyCompatible: true, multiQuantityEnabled: false },
        regionalPricingAndAvailabilityConfigs: L.regions.map(regionCode => ({ regionCode, price: money, availability: 'AVAILABLE' }))
      }]
    };
    const q = new URLSearchParams({ updateMask: 'listings,purchaseOptions', allowMissing: 'true', 'regionsVersion.version': '2022/02' });
    await call('PATCH', `${API}/onetimeproducts/${encodeURIComponent(p.productId)}?${q}`, body);
    await call('POST', `${API}/oneTimeProducts/${encodeURIComponent(p.productId)}/purchaseOptions:batchUpdateStates`, {
      requests: [{ activatePurchaseOptionRequest: { packageName: PKG, productId: p.productId, purchaseOptionId: 'kopen' } }]
    });
    console.log(`In-app-aankoop klaar en actief: ${p.title} (€ ${String(p.price).replace('.', ',')}).`);
  }
}
