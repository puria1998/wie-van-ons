/* Testers in TestFlight. Gebruikt dezelfde API-sleutel als release.mjs. Stuurt niets in voor de App Store.
   node testflight.mjs testers       zet de eigenaar van het Apple-account in de interne testgroep
   node testflight.mjs vriendenlink  externe testgroep "Vrienden" met een openbare uitnodigingslink, nieuwste build erin,
                                     en die build aanmelden voor de bètacontrole van TestFlight (nodig voor externe testers)
   Het verslag van een run is openbaar. Namen en e-mailadressen komen er daarom niet in, en de uitnodigingslink alleen
   versleuteld (LINK_SLEUTEL is de openbare helft). De link staat ook gewoon in App Store Connect → TestFlight → Vrienden. */
import crypto from 'node:crypto';
import fs from 'node:fs';

const mode = process.argv[2];
const here = new URL('.', import.meta.url);
const { ASC_KEY_ID, ASC_ISSUER_ID, GITHUB_STEP_SUMMARY } = process.env;
const key = (process.env.ASC_KEY_P8 || '').replace(/\\n/g, '\n').trim();
const VERSION = JSON.parse(fs.readFileSync(new URL('package.json', here), 'utf8')).version;
const bundleId = JSON.parse(fs.readFileSync(new URL('capacitor.config.json', here), 'utf8')).appId;
const LINK_SLEUTEL = 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA47HmuSHKVWjqsVNwEKoE+151UsGrQfDrHDbQ11zjoDmR9MqZrtsopS/D30mGABTy+A5eBY3gY1+0gvGwTIVmZy8CThF/ZndlnwKTUT3m1zTfWdcCHliV9PZ8ms5Fpqmucx6P+6DEq8bzcYCw55UZBVeANtQJOSz1EljtOhqZ4TK6eE2/acGgS07k8KHJA+c2QJWne8ABNjmZL4pYqCfMMoZTCWIBHBb/2dnAVhSCGpft8nj4NJzA1JQJMB9zCO0XJiL+sfmrKVzKr7Yk6EUfPqpnKA7WX8jeNWMdntBawR5SVqbGw9UILiR/fotFP7I468PAg/3gtsT0NI6RR/L7NwIDAQAB';

const GROEP = 'Vrienden', MAX = 100, TAAL = 'nl-NL', SITE = 'https://puria1998.github.io/wie-van-ons/';
const FEEDBACK = 'puria.mosayebi@gmail.com'; // staat ook op de supportpagina
const OVER = `Wie van ons? is een verzameling partyspellen voor een groep vrienden. Iedereen speelt op zijn eigen telefoon en doet mee met een code van vier letters. Een account is niet nodig.

In deze testversie zitten drie nieuwe spellen: Op dezelfde golf, Bluffen en Doorgeefspel. Je vindt ze op het beginscherm met het label Test.`;
const TESTEN = `Speel met een paar vrienden en let op of iedereen kan meedoen en of het spel goed doorloopt.

- Nieuw: de hele app in één stijl, en één avatar die je in elk spel hebt.
- Nieuw: bij Op Volgorde zet je ook jezelf op volgorde.
- Met het label Test: Op dezelfde golf, Bluffen en Doorgeefspel.
- Krabbel: tekenen en raden. Kopen kost in TestFlight niets.
- Meeste Stemmen en Op Volgorde werken zoals je gewend bent.

Eén iemand start het spel en deelt de code. Vrienden zonder de app doen mee via de link die je deelt.`;
const NOTITIES = `Party game for a group of friends. No account or login is needed.

How to test: choose a game on the home screen, enter a name and start. The host gets a 4-letter code. Other players join on a second device with that code, either in the app or in a browser through the link behind the share button.

This beta adds three games with the label "Test": Op dezelfde golf (guess a position on a scale), Bluffen (make up a believable answer) and Doorgeefspel (pass on a sentence and a drawing). They are free to start. The first two need at least 2 players and Doorgeefspel needs 3; extra players can join in browser tabs.

Krabbel (draw and guess), Op Volgorde and the longer rounds of Meeste Stemmen are non-consumable in-app purchases. Only the host needs them.`;

const out = [];
const schoon = s => String(s).replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '(adres)');
const say = s => { s = schoon(s); console.log(s); out.push(s); };
const finish = code => {
  if (GITHUB_STEP_SUMMARY) fs.appendFileSync(GITHUB_STEP_SUMMARY, `### TestFlight, ${mode}\n\n${out.map(l => `- ${l}`).join('\n')}\n`);
  process.exit(code);
};
const fail = s => { s = schoon(s); console.log(`::error::${s}`); out.push(`**Fout:** ${s}`); finish(1); };
if (!['testers', 'vriendenlink'].includes(mode)) fail('gebruik: node testflight.mjs testers|vriendenlink');
if (!ASC_KEY_ID || !ASC_ISSUER_ID || !key.includes('PRIVATE KEY')) fail('De geheimen ASC_KEY_ID, ASC_ISSUER_ID en ASC_KEY_P8 ontbreken of zijn niet goed.');

const b64 = x => Buffer.from(JSON.stringify(x)).toString('base64url');
function token() {
  const now = Math.floor(Date.now() / 1000);
  const data = b64({ alg: 'ES256', kid: ASC_KEY_ID, typ: 'JWT' }) + '.' + b64({ iss: ASC_ISSUER_ID, iat: now, exp: now + 15 * 60, aud: 'appstoreconnect-v1' });
  return data + '.' + crypto.sign('sha256', Buffer.from(data), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url');
}
async function api(method, path, body) {
  const res = await fetch((process.env.ASC_BASE || 'https://api.appstoreconnect.apple.com') + path, {
    method, headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const why = (json.errors || []).map(e => `${e.code || e.title}: ${e.detail}`).join(' | ') || res.statusText;
    const err = new Error(`${res.status} bij ${method} ${path.split('?')[0]}: ${why}`); err.status = res.status; throw err;
  }
  return json;
}
const rel = (type, id) => ({ data: { type, id } });

async function testers(app, groepen) {
  const intern = groepen.find(g => g.attributes.isInternalGroup);
  if (!intern) fail('Er is geen interne testgroep.');
  const eigenaar = (await api('GET', '/v1/users?filter[roles]=ACCOUNT_HOLDER&limit=5')).data;
  if (eigenaar.length !== 1) fail(`Eigenaar van het account niet eenduidig gevonden (${eigenaar.length}).`);
  const { username: email, firstName, lastName } = eigenaar[0].attributes;
  const leden = async () => (await api('GET', `/v1/betaGroups/${intern.id}/betaTesters?limit=200`)).data;
  const zit = l => l.some(t => (t.attributes.email || '').toLowerCase() === email.toLowerCase());
  if (zit(await leden())) return say('De eigenaar van het account zit al in de interne testgroep.');
  const bekend = (await api('GET', `/v1/betaTesters?filter[email]=${encodeURIComponent(email)}&limit=5`)).data[0];
  if (bekend) await api('POST', `/v1/betaGroups/${intern.id}/relationships/betaTesters`, { data: [{ type: 'betaTesters', id: bekend.id }] });
  else await api('POST', '/v1/betaTesters', { data: { type: 'betaTesters', attributes: { email, firstName, lastName }, relationships: { betaGroups: { data: [{ type: 'betaGroups', id: intern.id }] } } } });
  const nu = await leden();
  say(zit(nu) ? `De eigenaar van het account is toegevoegd. Interne testgroep: ${nu.length} tester(s).` : 'Toevoegen is gevraagd, maar de tester staat nog niet in de groep.');
}

async function vriendenlink(app, groepen) {
  const build = (await api('GET', `/v1/builds?filter[app]=${app.id}&filter[preReleaseVersion.version]=${VERSION}&filter[processingState]=VALID&filter[expired]=false&sort=-uploadedDate&limit=1`)).data[0];
  if (!build) fail(`Geen verwerkte build van versie ${VERSION} gevonden.`);

  // Informatie over de test. Contactgegevens komen van de versie die al in de App Store staat.
  const vul = async (lijst, type, attributes, relationships) => {
    const loc = (await api('GET', lijst)).data.find(l => l.attributes.locale === TAAL);
    if (loc) await api('PATCH', `/v1/${type}/${loc.id}`, { data: { type, id: loc.id, attributes } });
    else await api('POST', `/v1/${type}`, { data: { type, attributes: { locale: TAAL, ...attributes }, relationships } });
  };
  await vul(`/v1/apps/${app.id}/betaAppLocalizations?limit=50`, 'betaAppLocalizations', { description: OVER, feedbackEmail: FEEDBACK, marketingUrl: SITE, privacyPolicyUrl: SITE + 'privacy.html' }, { app: rel('apps', app.id) });
  await vul(`/v1/builds/${build.id}/betaBuildLocalizations?limit=50`, 'betaBuildLocalizations', { whatsNew: TESTEN }, { build: rel('builds', build.id) });
  const versies = (await api('GET', `/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=20`)).data;
  let c = null;
  for (const v of versies) { try { c = (await api('GET', `/v1/appStoreVersions/${v.id}/appStoreReviewDetail`)).data?.attributes; } catch (e) { if (e.status !== 404) throw e; } if (c?.contactEmail) break; }
  if (!c?.contactEmail) fail('Geen contactgegevens gevonden bij een eerdere versie.');
  const rd = (await api('GET', `/v1/apps/${app.id}/betaAppReviewDetail`)).data;
  await api('PATCH', `/v1/betaAppReviewDetails/${rd.id}`, { data: { type: 'betaAppReviewDetails', id: rd.id, attributes: {
    contactFirstName: c.contactFirstName, contactLastName: c.contactLastName, contactPhone: c.contactPhone, contactEmail: c.contactEmail, demoAccountRequired: false, notes: NOTITIES } } });
  say('Testinformatie ingevuld.');

  let groep = groepen.find(g => !g.attributes.isInternalGroup && g.attributes.name === GROEP);
  const link = { publicLinkEnabled: true, publicLinkLimitEnabled: true, publicLinkLimit: MAX, feedbackEnabled: true };
  if (!groep) { groep = (await api('POST', '/v1/betaGroups', { data: { type: 'betaGroups', attributes: { name: GROEP, ...link }, relationships: { app: rel('apps', app.id) } } })).data; say(`Testgroep ${GROEP} gemaakt, maximaal ${MAX} testers.`); }
  else if (!groep.attributes.publicLinkEnabled) { groep = (await api('PATCH', `/v1/betaGroups/${groep.id}`, { data: { type: 'betaGroups', id: groep.id, attributes: link } })).data; say('Uitnodigingslink aangezet.'); }

  const inGroep = (await api('GET', `/v1/betaGroups/${groep.id}/builds?limit=200`)).data.some(b => b.id === build.id);
  if (!inGroep) await api('POST', `/v1/betaGroups/${groep.id}/relationships/builds`, { data: [{ type: 'builds', id: build.id }] });
  say(`Build ${build.attributes.version} (${VERSION}) zit in de groep.`);
  const detail = (await api('GET', `/v1/builds/${build.id}/buildBetaDetail`)).data;
  if (!detail.attributes.autoNotifyEnabled) await api('PATCH', `/v1/buildBetaDetails/${detail.id}`, { data: { type: 'buildBetaDetails', id: detail.id, attributes: { autoNotifyEnabled: true } } });

  let sub = (await api('GET', `/v1/betaAppReviewSubmissions?filter[build]=${build.id}`)).data[0];
  if (!sub) { sub = (await api('POST', '/v1/betaAppReviewSubmissions', { data: { type: 'betaAppReviewSubmissions', relationships: { build: rel('builds', build.id) } } })).data; say('Aangemeld voor de bètacontrole van TestFlight.'); }
  const na = (await api('GET', `/v1/builds/${build.id}/buildBetaDetail`)).data.attributes;
  say(`Bètacontrole: ${sub.attributes.betaReviewState}. Externe testers: ${na.externalBuildState}.`);

  const url = (await api('GET', `/v1/betaGroups/${groep.id}`)).data.attributes.publicLink;
  if (!url) return say('Apple heeft nog geen uitnodigingslink gegeven.');
  const pub = crypto.createPublicKey({ key: Buffer.from(LINK_SLEUTEL, 'base64'), format: 'der', type: 'spki' });
  say(`Uitnodigingslink (versleuteld): ${crypto.publicEncrypt({ key: pub, oaepHash: 'sha256' }, Buffer.from(url)).toString('base64')}`);
}

try {
  const app = (await api('GET', `/v1/apps?filter[bundleId]=${encodeURIComponent(bundleId)}`)).data.find(a => a.attributes.bundleId === bundleId);
  if (!app) fail(`App met bundel-ID ${bundleId} niet gevonden.`);
  const groepen = (await api('GET', `/v1/betaGroups?filter[app]=${app.id}&limit=50`)).data;
  await (mode === 'testers' ? testers : vriendenlink)(app, groepen);
} catch (e) { fail(e.message); }
finish(0);
