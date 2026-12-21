/* Controleert App Store Connect vóór het uploaden, met de API-sleutel uit de GitHub-geheimen:
   - registreert de bundel-ID als die nog niet bestaat;
   - kijkt of de app al is aangemaakt in App Store Connect (dat moet je één keer zelf doen);
   - kiest het volgende buildnummer en zoekt de team-ID op;
   - maakt de aankopen aan (Op Volgorde, alle rondes van Meeste Stemmen en Krabbel, elk eenmalig € 1,99),
     met naam, prijs, landen en review-screenshot.
     Lukt een stap daarvan niet, dan meldt hij wat je zelf moet doen, maar de build gaat gewoon door.
   Schrijft BUILD_NUMBER en TEAM_ID naar $GITHUB_ENV. */
import crypto from 'node:crypto';
import fs from 'node:fs';

const { ASC_KEY_ID, ASC_ISSUER_ID, GITHUB_ENV, GITHUB_RUN_NUMBER } = process.env;
const key = (process.env.ASC_KEY_P8 || '').replace(/\\n/g, '\n').trim();
const appId = JSON.parse(fs.readFileSync(new URL('./capacitor.config.json', import.meta.url), 'utf8')).appId;
const fail = msg => { console.log(`::error::${msg}`); process.exit(1); };
if (!ASC_KEY_ID || !ASC_ISSUER_ID || !key.includes('PRIVATE KEY')) fail('De geheimen ASC_KEY_ID, ASC_ISSUER_ID en ASC_KEY_P8 ontbreken of zijn niet goed. Zie app/README.md.');

const b64 = x => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url');
function token() {
  const now = Math.floor(Date.now() / 1000);
  const data = b64({ alg: 'ES256', kid: ASC_KEY_ID, typ: 'JWT' }) + '.' + b64({ iss: ASC_ISSUER_ID, iat: now, exp: now + 15 * 60, aud: 'appstoreconnect-v1' });
  const sig = crypto.sign('sha256', Buffer.from(data), { key, dsaEncoding: 'ieee-p1363' });
  return data + '.' + sig.toString('base64url');
}
async function api(method, path, body) {
  const res = await fetch('https://api.appstoreconnect.apple.com' + (path.startsWith('/v') && /^\/v\d\//.test(path) ? '' : '/v1') + path, {
    method, headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const why = (json.errors || []).map(e => `${e.title}: ${e.detail}`).join(' | ') || res.statusText;
    if (res.status === 401) fail(`App Store Connect weigert de API-sleutel (401). Klopt de Issuer ID en Key ID, en heeft de sleutel de rol Admin? ${why}`);
    fail(`App Store Connect gaf een fout (${res.status}) bij ${method} ${path}: ${why}`);
  }
  return json;
}

if (process.argv[2] === '--selftest') { console.log(token().split('.').length === 3 ? 'token ok' : 'token fout'); process.exit(0); }

const found = await api('GET', `/bundleIds?filter[identifier]=${encodeURIComponent(appId)}&limit=200`);
let bundle = (found.data || []).find(b => b.attributes.identifier === appId);
if (!bundle) {
  bundle = (await api('POST', '/bundleIds', { data: { type: 'bundleIds', attributes: { identifier: appId, name: 'Wie van ons', platform: 'IOS' } } })).data;
  console.log(`Bundel-ID ${appId} geregistreerd.`);
} else console.log(`Bundel-ID ${appId} bestaat al.`);
const teamId = process.env.APPLE_TEAM_ID || bundle.attributes.seedId;
if (!teamId) fail('Kon de team-ID niet vinden. Voeg het geheim APPLE_TEAM_ID toe (staat op developer.apple.com/account bij Membership details).');

const apps = await api('GET', `/apps?filter[bundleId]=${encodeURIComponent(appId)}`);
const app = (apps.data || []).find(a => a.attributes.bundleId === appId);
if (!app) fail(`De app bestaat nog niet in App Store Connect. Ga naar appstoreconnect.apple.com → Apps → + → Nieuwe app, kies iOS, naam "Wie van ons?", taal Nederlands, bundel-ID ${appId} en SKU wievanons. Start daarna deze workflow opnieuw.`);
console.log(`App gevonden: ${app.attributes.name} (Apple-ID ${app.id}).`);

const builds = await api('GET', `/builds?filter[app]=${app.id}&sort=-uploadedDate&limit=20&fields[builds]=version`);
const highest = Math.max(0, ...(builds.data || []).map(b => parseInt(b.attributes.version, 10) || 0));
const next = Math.max(highest + 1, parseInt(GITHUB_RUN_NUMBER || '1', 10));
console.log(`Hoogste buildnummer tot nu toe: ${highest}. Deze build wordt nummer ${next}.`);
if (GITHUB_ENV) fs.appendFileSync(GITHUB_ENV, `BUILD_NUMBER=${next}\nTEAM_ID=${teamId}\n`);

/* ---------- aankopen (in-app purchases) ---------- */
/* Zachte versie van api(): geeft een fout terug in plaats van te stoppen. */
async function soft(method, path, body) {
  const res = await fetch('https://api.appstoreconnect.apple.com' + path, {
    method, headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const why = (json.errors || []).map(e => `${e.title}: ${e.detail}`).join(' | ') || res.statusText;
    const err = new Error(`${res.status} bij ${method} ${path.split('?')[0]}: ${why}`); err.status = res.status; throw err;
  }
  return json;
}
const IAPS = [{
  productId: 'io.github.puria1998.wievanons.opvolgorde',
  name: 'Op Volgorde',
  price: '1.99', territory: 'NLD',
  locales: [
    { locale: 'nl-NL', name: 'Op Volgorde', description: 'Extra spel: zet je vrienden op volgorde.' },
    { locale: 'en-US', name: 'Op Volgorde', description: 'Bonus game: rank your friends.' }
  ],
  reviewNote: 'Unlocks the party game "Op Volgorde" (Dutch for "In Order"). Tap the "Op Volgorde" tile on the start screen, then "Ontgrendel voor € 1,99". After buying, "Op Volgorde starten" creates a game; only the host needs the purchase, friends join for free. To test alone: buy it, then tap "Offline spelen op één telefoon" and add three names. "Aankopen herstellen" restores the purchase.',
  shot: 'ov'
}, {
  productId: 'io.github.puria1998.wievanons.meestestemmen',
  name: 'Meeste Stemmen alle rondes',
  price: '1.99', territory: 'NLD',
  locales: [
    { locale: 'nl-NL', name: 'Meeste Stemmen: alle rondes', description: 'Rondes van 25, 40 of alle vragen.' },
    { locale: 'en-US', name: 'Meeste Stemmen: all rounds', description: 'Rounds of 25, 40 or all questions.' }
  ],
  reviewNote: 'Unlocks longer rounds in the free game "Meeste Stemmen" (Dutch for "Most Votes"). Without it, rounds have 15 questions; with it, the host can choose 25, 40 or all questions. To see it: keep "Meeste Stemmen" selected on the start screen and tap "Rondes van 25, 40 of alle vragen? Ontgrendel voor € 1,99", or tap "Offline spelen op één telefoon" and tap 25 at "Aantal vragen". Only the host needs it; friends join for free. "Aankopen herstellen" restores the purchase.',
  shot: 'wvo'
}, {
  productId: 'io.github.puria1998.wievanons.krabbel',
  name: 'Krabbel',
  price: '1.99', territory: 'NLD',
  locales: [
    { locale: 'nl-NL', name: 'Krabbel', description: 'Extra spel: teken en raad met vrienden.' },
    { locale: 'en-US', name: 'Krabbel', description: 'Bonus game: draw and guess with friends.' }
  ],
  reviewNote: 'Unlocks the drawing and guessing game "Krabbel" (Dutch for "Scribble"), including all word packs (Normaal, Pittig and 18+). Tap the "Krabbel" tile on the start screen, then "Ontgrendel voor € 1,99". After buying, "Krabbel starten" creates a room; only the host needs the purchase, friends join for free with the room code (in the app or on the website). To test alone: buy it, tap "Offline spelen op één telefoon", add two names and pass the device. "Aankopen herstellen" restores the purchase.',
  shot: 'kb'
}];
async function setupIap(app, cfg) {
  const warn = m => console.log(`::warning::${m}`);
  const step = async (what, fn) => { try { return await fn(); } catch (e) { warn(`Aankoop ${cfg.name}: ${what} lukte niet (${e.message}). Doe dit zelf in App Store Connect → Apps → Wie van ons? → In-app-aankopen.`); return null; } };
  /* 1. bestaat hij al? */
  let iap = await step('opzoeken', async () => {
    const r = await soft('GET', `/v1/apps/${app.id}/inAppPurchasesV2?filter[productId]=${encodeURIComponent(cfg.productId)}&limit=50`);
    return (r.data || []).find(x => x.attributes.productId === cfg.productId) || null;
  });
  if (!iap) {
    iap = await step('aanmaken', async () => (await soft('POST', '/v2/inAppPurchases', { data: {
      type: 'inAppPurchases',
      attributes: { name: cfg.name, productId: cfg.productId, inAppPurchaseType: 'NON_CONSUMABLE', reviewNote: cfg.reviewNote },
      relationships: { app: { data: { type: 'apps', id: app.id } } }
    } })).data);
    if (!iap) { warn(`Maak de aankoop zelf aan: type Niet-verbruikbaar, referentienaam "${cfg.name}", product-ID ${cfg.productId}, prijs € ${cfg.price.replace('.', ',')}.`); return; }
    console.log(`Aankoop ${cfg.name} aangemaakt (${cfg.productId}).`);
  } else console.log(`Aankoop ${cfg.name} bestaat al (status ${iap.attributes.state}).`);
  const id = iap.id;
  /* 2. naam en beschrijving: via een versie (nieuwe manier), anders direct op de aankoop (oude manier) */
  await step('naam en beschrijving', async () => {
    let version = null;
    try {
      const vs = await soft('GET', `/v2/inAppPurchases/${id}/versions?limit=10`);
      version = (vs.data || []).find(v => ['PREPARE_FOR_SUBMISSION', 'READY_FOR_REVIEW', 'REJECTED', 'DEVELOPER_ACTION_NEEDED'].includes(v.attributes.state)) || (vs.data || [])[0] || null;
      if (!version) version = (await soft('POST', '/v1/inAppPurchaseVersions', { data: { type: 'inAppPurchaseVersions', relationships: { inAppPurchase: { data: { type: 'inAppPurchases', id } } } } })).data;
    } catch (e) { if (e.status !== 404 && e.status !== 405) throw e; version = null; }
    if (version) {
      const have = (await soft('GET', `/v1/inAppPurchaseVersions/${version.id}/localizations?limit=50`)).data || [];
      for (const l of cfg.locales) {
        if (have.some(h => h.attributes.locale === l.locale)) continue;
        await soft('POST', '/v2/inAppPurchaseLocalizations', { data: { type: 'inAppPurchaseLocalizations', attributes: l, relationships: { version: { data: { type: 'inAppPurchaseVersions', id: version.id } } } } });
        console.log(`  taal ${l.locale} toegevoegd`);
      }
    } else {
      const have = (await soft('GET', `/v2/inAppPurchases/${id}/inAppPurchaseLocalizations?limit=50`)).data || [];
      for (const l of cfg.locales) {
        if (have.some(h => h.attributes.locale === l.locale)) continue;
        await soft('POST', '/v1/inAppPurchaseLocalizations', { data: { type: 'inAppPurchaseLocalizations', attributes: l, relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id } } } } });
        console.log(`  taal ${l.locale} toegevoegd`);
      }
    }
  });
  /* 3. prijs: € 1,99 in Nederland als basis, de rest rekent Apple om */
  await step('prijs', async () => {
    let hasPrice = false;
    try { hasPrice = ((await soft('GET', `/v1/inAppPurchasePriceSchedules/${id}/manualPrices?limit=10`)).data || []).length > 0; } catch {}
    if (hasPrice) return;
    let url = `/v2/inAppPurchases/${id}/pricePoints?filter[territory]=${cfg.territory}&limit=200`, point = null;
    for (let page = 0; url && !point && page < 10; page++) {
      const r = await soft('GET', url);
      point = (r.data || []).find(x => x.attributes.customerPrice === cfg.price || Number(x.attributes.customerPrice) === Number(cfg.price));
      url = r.links && r.links.next ? r.links.next.replace('https://api.appstoreconnect.apple.com', '') : null;
    }
    if (!point) throw new Error(`prijspunt ${cfg.price} niet gevonden`);
    await soft('POST', '/v1/inAppPurchasePriceSchedules', {
      data: { type: 'inAppPurchasePriceSchedules', relationships: {
        inAppPurchase: { data: { type: 'inAppPurchases', id } },
        baseTerritory: { data: { type: 'territories', id: cfg.territory } },
        manualPrices: { data: [{ type: 'inAppPurchasePrices', id: '${price1}' }] }
      } },
      included: [{ type: 'inAppPurchasePrices', id: '${price1}', attributes: { startDate: null },
        relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id } }, inAppPurchasePricePoint: { data: { type: 'inAppPurchasePricePoints', id: point.id } } } }]
    });
    console.log(`  prijs € ${cfg.price.replace('.', ',')} ingesteld`);
  });
  /* 4. in welke landen: overal waar de app te koop is */
  await step('landen', async () => {
    try { const a = await soft('GET', `/v2/inAppPurchases/${id}/inAppPurchaseAvailability`); if (a.data) return; } catch {}
    const terr = [];
    let url = '/v1/territories?limit=200';
    for (let page = 0; url && page < 5; page++) {
      const r = await soft('GET', url);
      (r.data || []).forEach(t => terr.push({ type: 'territories', id: t.id }));
      url = r.links && r.links.next ? r.links.next.replace('https://api.appstoreconnect.apple.com', '') : null;
    }
    await soft('POST', '/v1/inAppPurchaseAvailabilities', { data: { type: 'inAppPurchaseAvailabilities', attributes: { availableInNewTerritories: true },
      relationships: { inAppPurchase: { data: { type: 'inAppPurchases', id } }, availableTerritories: { data: terr } } } });
    console.log(`  beschikbaar gemaakt in ${terr.length} landen`);
  });
  /* 5. screenshot voor Apple's controleurs */
  await step('review-screenshot', async () => {
    try { const r = await soft('GET', `/v2/inAppPurchases/${id}/appStoreReviewScreenshot`); if (r.data) return; } catch (e) { if (e.status !== 404) throw e; }
    const { reviewShot } = await import('./review-shot.mjs');
    const bytes = await reviewShot(cfg.shot);
    const fileName = `review-${cfg.shot}.png`;
    const res = (await soft('POST', '/v1/inAppPurchaseAppStoreReviewScreenshots', { data: { type: 'inAppPurchaseAppStoreReviewScreenshots',
      attributes: { fileName, fileSize: bytes.length }, relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id } } } } })).data;
    for (const op of res.attributes.uploadOperations || []) {
      const headers = Object.fromEntries((op.requestHeaders || []).map(h => [h.name, h.value]));
      const up = await fetch(op.url, { method: op.method, headers, body: bytes.subarray(op.offset, op.offset + op.length) });
      if (!up.ok) throw new Error(`uploaden gaf ${up.status}`);
    }
    await soft('PATCH', `/v1/inAppPurchaseAppStoreReviewScreenshots/${res.id}`, { data: { type: 'inAppPurchaseAppStoreReviewScreenshots', id: res.id,
      attributes: { uploaded: true, sourceFileChecksum: crypto.createHash('md5').update(bytes).digest('hex') } } });
    console.log('  review-screenshot geüpload');
  });
}
for (const cfg of IAPS) await setupIap(app, cfg);
console.log('Let op: de eerste aankopen stuur je samen met een app-versie in (App Store Connect → versie → In-app-aankopen → kies de nieuwe aankopen, zoals Krabbel). Kopen werkt pas als de overeenkomst voor betaalde apps actief is.');
