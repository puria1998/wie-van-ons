/* Maakt het screenshot van een koopscherm voor Apple's controleurs.
   Opent het spel (index.html uit de hoofdmap) in Chrome zonder venster, in app-modus, en fotografeert
   het koopscherm (1290 x 2796, iPhone-formaat):
   - 'ov':  Op Volgorde kiezen en op "Ontgrendel" tikken;
   - 'wvo': Meeste Stemmen, offline spelen, en bij Aantal vragen op 25 tikken (alle rondes ontgrendelen);
   - 'kb':  Krabbel kiezen en op "Ontgrendel" tikken.
   Gebruikt door asc.mjs. Los proberen: node review-shot.mjs wvo koopscherm.png */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const CHROMES = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].filter(Boolean);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2' };
const wait = ms => new Promise(r => setTimeout(r, ms));

export async function reviewShot(kind = 'ov') {
  const chrome = CHROMES.find(p => fs.existsSync(p));
  if (!chrome) throw new Error('Chrome niet gevonden');
  const server = http.createServer((req, res) => {
    const p = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!p.startsWith(root + path.sep) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
    fs.createReadStream(p).pipe(res);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wvo-shot-'));
  const args = ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--no-default-browser-check',
    '--hide-scrollbars', '--force-color-profile=srgb', ...(process.getuid && process.getuid() === 0 ? ['--no-sandbox'] : []), 'about:blank'];
  const proc = spawn(chrome, args, { stdio: ['ignore', 'ignore', 'pipe'] });
  let ws;
  try {
    const wsUrl = await new Promise((ok, no) => {
      let buf = '';
      const t = setTimeout(() => no(new Error('Chrome startte niet')), 30000);
      proc.stderr.on('data', d => { buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) { clearTimeout(t); ok(m[1]); } });
      proc.on('exit', c => { clearTimeout(t); no(new Error(`Chrome stopte (${c})`)); });
    });
    const WS = globalThis.WebSocket || (await import('ws')).default;
    ws = new WS(wsUrl);
    await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error('geen verbinding met Chrome')); });
    let n = 0;
    const pending = new Map();
    ws.onmessage = e => {
      const m = JSON.parse(typeof e.data === 'string' ? e.data : e.data.toString());
      if (m.id && pending.has(m.id)) { const [ok, no] = pending.get(m.id); pending.delete(m.id); m.error ? no(new Error(m.error.message)) : ok(m.result); }
    };
    const send = (method, params = {}, sessionId) => new Promise((ok, no) => {
      const id = ++n; pending.set(id, [ok, no]); ws.send(JSON.stringify({ id, method, params, sessionId }));
    });
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const s = (m, p) => send(m, p, sessionId);
    const js = async expr => (await s('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result.value;
    const until = async (expr, tries) => { for (let i = 0; i < tries; i++) { if (await js(expr)) return true; await wait(250); } return false; };
    await s('Page.enable');
    await s('Emulation.setDeviceMetricsOverride', { width: 430, height: 932, deviceScaleFactor: 3, mobile: true });
    await s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
    await s('Page.addScriptToEvaluateOnNewDocument', { source: `window.WVO_APP = 1;
      window.WVO_STORE = { products: ids => Promise.resolve(ids.map(id => ({ id, price: '€ 1,99' }))), owned: () => Promise.resolve([]),
        buy: () => new Promise(() => {}), restore: () => Promise.resolve([]) };
      try { localStorage.setItem('wvo-pick', ${JSON.stringify(['wvo', 'ov', 'kb'].includes(kind) ? kind : 'ov')}); localStorage.removeItem('wvo-off'); } catch (e) {}` });
    await s('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/index.html` });
    if (!(await until(`!!document.querySelector('#games .gtile')`, 60))) throw new Error('het spel laadde niet');
    await until(`!document.querySelector('#home [data-a=new]').disabled`, 40);
    if (kind === 'wvo') {
      await js(`(async () => { await document.fonts.ready; document.getElementById('name').value = 'Sanne';
        document.querySelector('#home [data-a=offline]').click(); })()`);
      if (!(await until(`!!document.querySelector('#lobbyBox [data-a=count][data-v="25"]')`, 20))) throw new Error('het instellingenscherm ging niet open');
      await js(`document.querySelector('#lobbyBox [data-a=count][data-v="25"]').click()`);
    } else {
      await js(`(async () => { await document.fonts.ready; document.getElementById('name').value = 'Sanne';
        const b = document.querySelector('#home [data-a=new]'); b.disabled = false; b.click(); })()`);
    }
    if (!(await until(`!document.getElementById('sheet').hidden`, 20))) throw new Error('het koopscherm ging niet open');
    await wait(900);
    await js(`document.activeElement && document.activeElement.blur && document.activeElement.blur()`);
    await wait(200);
    const { data } = await s('Page.captureScreenshot', { format: 'png' });
    return Buffer.from(data, 'base64');
  } finally {
    try { ws && ws.close(); } catch {}
    proc.kill();
    server.close();
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const kind = ['wvo', 'kb'].includes(process.argv[2]) ? process.argv[2] : 'ov';
  const out = process.argv[3] || `koopscherm-${kind}.png`;
  fs.writeFileSync(out, await reviewShot(kind));
  console.log(`Opgeslagen: ${out}`);
}
