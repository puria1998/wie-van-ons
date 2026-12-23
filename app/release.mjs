/* Zet een nieuwe versie van Wie van ons? klaar in App Store Connect en stuurt hem desgewenst in.
   Gebruikt dezelfde API-sleutel als asc.mjs (geheimen ASC_KEY_ID, ASC_ISSUER_ID en ASC_KEY_P8).
   node release.mjs status        laat zien hoe het ervoor staat; verandert niets
   node release.mjs voorbereiden  maakt de versie uit package.json aan of werkt hem bij: nieuwste build van die versie,
                                  teksten uit STORE.md, notities voor Apple, de vraag "Messaging and Chat"
   node release.mjs insturen      doet hetzelfde en stuurt de versie, met aankopen die klaar staan, in ter beoordeling
   Draait in .github/workflows/app-store.yml. */
import crypto from 'node:crypto';
import fs from 'node:fs';

const mode = process.argv[2] || 'status';
const here = new URL('.', import.meta.url);
const { ASC_KEY_ID, ASC_ISSUER_ID, GITHUB_STEP_SUMMARY } = process.env;
const key = (process.env.ASC_KEY_P8 || '').replace(/\\n/g, '\n').trim();
const VERSION = JSON.parse(fs.readFileSync(new URL('package.json', here), 'utf8')).version;
const bundleId = JSON.parse(fs.readFileSync(new URL('capacitor.config.json', here), 'utf8')).appId;

const out = [];
const say = s => { console.log(s); out.push(s); };
const warn = s => { console.log(`::warning::${s}`); out.push(`**Let op:** ${s}`); };
const finish = code => {
  if (GITHUB_STEP_SUMMARY) fs.appendFileSync(GITHUB_STEP_SUMMARY, `### App Store, ${mode}, versie ${VERSION}\n\n${out.map(l => `- ${l}`).join('\n')}\n`);
  process.exit(code);
};
const fail = s => { console.log(`::error::${s}`); out.push(`**Fout:** ${s}`); finish(1); };
if (!['status', 'voorbereiden', 'insturen'].includes(mode)) fail('gebruik: node release.mjs status|voorbereiden|insturen');
if (!ASC_KEY_ID || !ASC_ISSUER_ID || !key.includes('PRIVATE KEY')) fail('De geheimen ASC_KEY_ID, ASC_ISSUER_ID en ASC_KEY_P8 ontbreken of zijn niet goed.');

const b64 = x => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url');
function token() {
  const now = Math.floor(Date.now() / 1000);
  const data = b64({ alg: 'ES256', kid: ASC_KEY_ID, typ: 'JWT' }) + '.' + b64({ iss: ASC_ISSUER_ID, iat: now, exp: now + 15 * 60, aud: 'appstoreconnect-v1' });
  return data + '.' + crypto.sign('sha256', Buffer.from(data), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url');
}
async function api(method, path, body) {
  const res = await fetch('https://api.appstoreconnect.apple.com' + path, {
    method, headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const why = (json.errors || []).map(e => `${e.code || e.title}: ${e.detail}`).join(' | ') || res.statusText;
    const err = new Error(`${res.status} bij ${method} ${path.split('?')[0]}: ${why}`); err.status = res.status; err.body = json; throw err;
  }
  return json;
}
const soft = async (what, fn) => { try { return await fn(); } catch (e) { warn(`${what} lukte niet (${e.message}).`); return null; } };
const state = v => v.attributes.appVersionState || v.attributes.appStoreState;
const EDITABLE = ['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED', 'INVALID_BINARY'];

/* ---------- teksten uit STORE.md ---------- */
const store = fs.readFileSync(new URL('STORE.md', here), 'utf8');
const section = head => {
  const i = store.indexOf(`\n## ${head}`);
  if (i < 0) fail(`Kop "## ${head}" niet gevonden in STORE.md`);
  const rest = store.slice(store.indexOf('\n', i + 1) + 1), j = rest.indexOf('\n## ');
  return (j < 0 ? rest : rest.slice(0, j)).trim();
};
const texts = {
  promotionalText: section('Promotietekst'),
  keywords: section('Trefwoorden'),
  description: section('Beschrijving'),
  whatsNew: section('Wat is er nieuw').split(/\n\s*\n/).filter(p => !/^\(Versie /.test(p.trim())).join('\n\n').trim()
};
const notes = ((section('Notities voor Apple').match(/```\n([\s\S]*?)\n```/) || [])[1] || '').trim();
for (const [k, max] of [['promotionalText', 170], ['keywords', 100], ['description', 4000], ['whatsNew', 4000]]) {
  if (!texts[k]) fail(`Tekst ${k} is leeg in STORE.md`);
  if (texts[k].length > max) fail(`Tekst ${k} is ${texts[k].length} tekens, maximaal ${max}`);
}
if (!notes || notes.length > 4000) fail('Notities voor Apple niet gevonden in STORE.md, of langer dan 4000 tekens');

/* ---------- app en versies ---------- */
let app;
try { app = (await api('GET', `/v1/apps?filter[bundleId]=${encodeURIComponent(bundleId)}`)).data.find(a => a.attributes.bundleId === bundleId); }
catch (e) { fail(e.status === 401 ? 'App Store Connect weigert de API-sleutel (401).' : e.message); }
if (!app) fail(`App met bundel-ID ${bundleId} niet gevonden.`);
await soft('TestFlight bekijken', async () => {
  const r = await api('GET', `/v1/builds?filter[app]=${app.id}&sort=-uploadedDate&limit=3&include=preReleaseVersion,buildBetaDetail`);
  const inc = (type, x) => (r.included || []).find(i => i.type === type && x && x.data && i.id === x.data.id);
  for (const b of r.data) {
    const v = inc('preReleaseVersions', b.relationships.preReleaseVersion), d = inc('buildBetaDetails', b.relationships.buildBetaDetail);
    say(`TestFlight, build ${b.attributes.version} (${v ? v.attributes.version : '?'}): ${b.attributes.processingState}, interne testers: ${d ? d.attributes.internalBuildState : '?'}`);
  }
});
await soft('Testgroepen bekijken', async () => {
  // Alleen aantallen, geen namen of adressen: dit verslag is openbaar.
  const groepen = (await api('GET', `/v1/betaGroups?filter[app]=${app.id}&limit=20`)).data;
  if (!groepen.length) say('Testgroepen: geen.');
  for (const g of groepen) {
    const t = (await api('GET', `/v1/betaGroups/${g.id}/betaTesters?limit=200`)).data.length;
    const b = (await api('GET', `/v1/betaGroups/${g.id}/builds?limit=200`)).data.map(x => Number(x.attributes.version)).sort((x, y) => y - x).slice(0, 5);
    say(`Testgroep (${g.attributes.isInternalGroup ? 'intern' : 'extern'}): ${t} tester(s), krijgt automatisch alle builds: ${g.attributes.hasAccessToAllBuilds ? 'ja' : 'nee'}, builds: ${b.join(', ') || 'geen'}`);
  }
});
await soft('Uploads bekijken', async () => {
  const r = await api('GET', `/v1/apps/${app.id}/buildUploads?limit=50`);
  const u = r.data.sort((a, b) => Number(b.attributes.cfBundleVersion) - Number(a.attributes.cfBundleVersion)).slice(0, 2);
  for (const { attributes: x } of u) {
    const st = x.state || {}, lijst = [...(st.errors || []), ...(st.warnings || [])].map(m => [m.code, m.description].filter(Boolean).join(': ')).join(' | ');
    say(`Upload, build ${x.cfBundleVersion} (${x.cfBundleShortVersionString}): ${st.state || '?'}${lijst ? '. ' + lijst.slice(0, 900) : ''}`);
  }
});
const versions = (await api('GET', `/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=20`)).data;
for (const v of versions) say(`Versie ${v.attributes.versionString}: ${state(v)}`);
const live = versions.find(v => ['READY_FOR_DISTRIBUTION', 'READY_FOR_SALE'].includes(state(v)));
let ver = versions.find(v => v.attributes.versionString === VERSION);

if (!ver && mode !== 'status') {
  const draft = versions.find(v => EDITABLE.includes(state(v)));
  if (draft) {
    ver = (await api('PATCH', `/v1/appStoreVersions/${draft.id}`, { data: { type: 'appStoreVersions', id: draft.id, attributes: { versionString: VERSION } } })).data;
    say(`Versie ${draft.attributes.versionString} (nog niet ingestuurd) hernoemd naar ${VERSION}.`);
  } else {
    ver = (await api('POST', '/v1/appStoreVersions', { data: { type: 'appStoreVersions',
      attributes: { platform: 'IOS', versionString: VERSION, releaseType: 'AFTER_APPROVAL' },
      relationships: { app: { data: { type: 'apps', id: app.id } } } } })).data;
    say(`Versie ${VERSION} aangemaakt (komt na goedkeuring automatisch in de App Store).`);
  }
}
if (!ver) say(`Versie ${VERSION} bestaat nog niet. Kies "voorbereiden" om hem aan te maken.`);
const canEdit = ver && EDITABLE.includes(state(ver));
if (ver && !canEdit) say(`Versie ${VERSION} staat op ${state(ver)}: daar valt niets meer aan te veranderen.`);
const doEdit = canEdit && mode !== 'status';

/* ---------- build ---------- */
let build = null;
if (ver) {
  const builds = (await api('GET', `/v1/builds?filter[app]=${app.id}&filter[preReleaseVersion.version]=${VERSION}&filter[processingState]=VALID&sort=-uploadedDate&limit=10`)).data.filter(b => !b.attributes.expired);
  const newest = builds.sort((a, b) => Number(b.attributes.version) - Number(a.attributes.version))[0];
  try { build = (await api('GET', `/v1/appStoreVersions/${ver.id}/build`)).data; } catch (e) { if (e.status !== 404) throw e; }
  if (!newest && !build) warn(`Er is nog geen verwerkte build van versie ${VERSION}. Start eerst de workflow iOS-app met "Uploaden".`);
  if (doEdit && newest && (!build || build.id !== newest.id)) {
    await api('PATCH', `/v1/appStoreVersions/${ver.id}/relationships/build`, { data: { type: 'builds', id: newest.id } });
    build = newest;
    say(`Build ${newest.attributes.version} gekoppeld.`);
  } else if (build) say(`Gekoppelde build: ${build.attributes.version}${newest && newest.id !== build.id ? ` (nieuwer beschikbaar: ${newest.attributes.version})` : ''}.`);
}

/* ---------- teksten ---------- */
let textsOk = false;
if (ver) {
  const locs = (await api('GET', `/v1/appStoreVersions/${ver.id}/appStoreVersionLocalizations?limit=50`)).data;
  const nl = locs.find(l => l.attributes.locale === 'nl-NL') || locs[0];
  if (!nl) warn('Geen taal gevonden bij deze versie.');
  else {
    const diff = Object.fromEntries(Object.entries(texts).filter(([k, v]) => (nl.attributes[k] || '').trim() !== v));
    if (doEdit && Object.keys(diff).length) {
      await api('PATCH', `/v1/appStoreVersionLocalizations/${nl.id}`, { data: { type: 'appStoreVersionLocalizations', id: nl.id, attributes: diff } });
      say(`Teksten bijgewerkt (${nl.attributes.locale}): ${Object.keys(diff).join(', ')}.`);
    } else say(Object.keys(diff).length ? `Teksten wijken af van STORE.md: ${Object.keys(diff).join(', ')}.` : 'Teksten zijn gelijk aan STORE.md.');
    textsOk = doEdit || !Object.keys(diff).length;
  }
  const shots = await soft('screenshots opvragen', async () => {
    const sets = (await api('GET', `/v1/appStoreVersionLocalizations/${nl.id}/appScreenshotSets?limit=20`)).data;
    let n = 0; for (const s of sets) n += ((await api('GET', `/v1/appScreenshotSets/${s.id}/appScreenshots?limit=20`)).data || []).length;
    return n;
  });
  if (shots !== null) say(`Screenshots bij deze versie: ${shots}.`);
}

/* ---------- notities voor Apple (contactgegevens komen van de vorige versie) ---------- */
if (ver) await soft('notities voor Apple', async () => {
  let rd = null;
  try { rd = (await api('GET', `/v1/appStoreVersions/${ver.id}/appStoreReviewDetail`)).data; } catch (e) { if (e.status !== 404) throw e; }
  if (!doEdit) return say(rd ? `Notities voor Apple: ${(rd.attributes.notes || '').trim() === notes ? 'gelijk aan STORE.md' : 'wijken af van STORE.md'}.` : 'Nog geen notities voor Apple.');
  if (rd) {
    if ((rd.attributes.notes || '').trim() !== notes) { await api('PATCH', `/v1/appStoreReviewDetails/${rd.id}`, { data: { type: 'appStoreReviewDetails', id: rd.id, attributes: { notes } } }); say('Notities voor Apple bijgewerkt.'); }
    else say('Notities voor Apple zijn al goed.');
    return;
  }
  const prev = live ? (await api('GET', `/v1/appStoreVersions/${live.id}/appStoreReviewDetail`)).data : null;
  if (!prev) throw new Error('geen contactgegevens van een vorige versie gevonden');
  const a = prev.attributes;
  await api('POST', '/v1/appStoreReviewDetails', { data: { type: 'appStoreReviewDetails',
    attributes: { contactFirstName: a.contactFirstName, contactLastName: a.contactLastName, contactPhone: a.contactPhone, contactEmail: a.contactEmail, demoAccountRequired: false, notes },
    relationships: { appStoreVersion: { data: { type: 'appStoreVersions', id: ver.id } } } } });
  say('Notities voor Apple toegevoegd, met de contactgegevens van de vorige versie.');
});

/* ---------- leeftijdsvragen: Krabbel heeft korte berichten (gokken) aan de kamer ---------- */
await soft('leeftijdsvragen', async () => {
  const infos = (await api('GET', `/v1/apps/${app.id}/appInfos?limit=10`)).data;
  const info = infos.find(i => !['READY_FOR_DISTRIBUTION', 'READY_FOR_SALE', 'REPLACED_WITH_NEW_INFO'].includes(i.attributes.state || i.attributes.appStoreState)) || infos[0];
  const decl = (await api('GET', `/v1/appInfos/${info.id}/ageRatingDeclaration`)).data;
  const a = decl.attributes;
  const shown = Object.entries(a).filter(([, v]) => v === true || (typeof v === 'string' && v !== 'NONE')).map(([k, v]) => v === true ? k : `${k}=${v}`);
  say(`Leeftijdsvragen (${info.attributes.state || info.attributes.appStoreState}): ${shown.join(', ') || 'alles nee'}.`);
  if (!('messagingAndChat' in a)) return warn('De vraag "Messaging and Chat" zit niet in de API: beantwoord hem zelf met ja in App Store Connect → App-informatie → Leeftijdsclassificatie.');
  if (a.messagingAndChat === true) return;
  if (!doEdit) return say('"Messaging and Chat" staat nog op nee.');
  await api('PATCH', `/v1/ageRatingDeclarations/${decl.id}`, { data: { type: 'ageRatingDeclarations', id: decl.id, attributes: { messagingAndChat: true } } });
  say('"Messaging and Chat" op ja gezet (Krabbel).');
});

/* ---------- aankopen ---------- */
const iaps = (await api('GET', `/v1/apps/${app.id}/inAppPurchasesV2?limit=50`)).data;
for (const i of iaps) say(`Aankoop ${i.attributes.name}: ${i.attributes.state}`);
const ready = iaps.filter(i => i.attributes.state === 'READY_TO_SUBMIT');
for (const i of iaps.filter(i => ['MISSING_METADATA', 'DEVELOPER_ACTION_NEEDED', 'REJECTED'].includes(i.attributes.state)))
  warn(`Aankoop ${i.attributes.name} is nog niet compleet (${i.attributes.state}). Start de workflow iOS-app met "Uploaden" of vul hem aan in App Store Connect.`);

/* ---------- insturen ---------- */
if (mode === 'insturen') {
  if (!ver || !canEdit) fail(`Versie ${VERSION} kan niet worden ingestuurd (staat: ${ver ? state(ver) : 'bestaat niet'}).`);
  if (!build) fail('Er is geen build gekoppeld.');
  if (!textsOk) fail('De teksten zijn niet bijgewerkt.');
  for (const i of ready) await soft(`aankoop ${i.attributes.name} insturen`, async () => {
    await api('POST', '/v1/inAppPurchaseSubmissions', { data: { type: 'inAppPurchaseSubmissions', relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id: i.id } } } } });
    say(`Aankoop ${i.attributes.name} ingestuurd.`);
  });
  const open = (await api('GET', `/v1/reviewSubmissions?filter[app]=${app.id}&filter[platform]=IOS&filter[state]=READY_FOR_REVIEW&limit=5`)).data;
  const sub = open[0] || (await api('POST', '/v1/reviewSubmissions', { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' },
    relationships: { app: { data: { type: 'apps', id: app.id } } } } })).data;
  try {
    await api('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: {
      reviewSubmission: { data: { type: 'reviewSubmissions', id: sub.id } }, appStoreVersion: { data: { type: 'appStoreVersions', id: ver.id } } } } });
  } catch (e) { if (e.status !== 409) throw e; say('De versie zat al in de inzending.'); }
  const done = (await api('PATCH', `/v1/reviewSubmissions/${sub.id}`, { data: { type: 'reviewSubmissions', id: sub.id, attributes: { submitted: true } } })).data;
  say(`Ingestuurd ter beoordeling: versie ${VERSION} met build ${build.attributes.version} (inzending ${done.attributes.state}).`);
}
finish(0);
