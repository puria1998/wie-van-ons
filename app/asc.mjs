/* Controleert App Store Connect vóór het uploaden, met de API-sleutel uit de GitHub-geheimen:
   - registreert de bundel-ID als die nog niet bestaat;
   - kijkt of de app al is aangemaakt in App Store Connect (dat moet je één keer zelf doen);
   - kiest het volgende buildnummer en zoekt de team-ID op.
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
  const res = await fetch('https://api.appstoreconnect.apple.com/v1' + path, {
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
