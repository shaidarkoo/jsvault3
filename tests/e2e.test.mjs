// Browser-Tests (Chromium via Playwright). Start: npm run test:e2e
// Hinweis: Chromium vorher einmalig mit „npx playwright install chromium“ installieren
// (oder den Pfad über PW_CHROMIUM=/pfad/zu/chrome setzen).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { chromium } from 'playwright';
import zlib from 'node:zlib';
import { distFile, root } from './helpers.mjs';

const URL_FILE = 'file://' + distFile;
const CORS = { 'access-control-allow-origin': '*' };
let browser;

before(async () => { browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined }); });
after(async () => { await browser?.close(); });

function png(n) { // winziges, eindeutiges PNG als Data-URL
  const crc = (buf) => { let c, t = []; for (let i = 0; i < 256; i++) { c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } let r = 0xffffffff; for (const b of buf) r = t[(r ^ b) & 255] ^ (r >>> 8); return (r ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(1, 0); ihdr.writeUInt32BE(1, 4); ihdr[8] = 8; ihdr[9] = 2;
  const buf = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(Buffer.from([0, n, n, n]))), chunk('IEND', Buffer.alloc(0))]);
  return 'data:image/png;base64,' + buf.toString('base64');
}

/** Neue Seite mit gesperrtem Netz (nur explizit erlaubte Hosts) und Fehler-Sammlern. */
async function openApp({ width = 1280, routes = {}, init, url = URL_FILE, ctxOpts = {} } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 800 }, ...ctxOpts });
  if (init) await context.addInitScript(init);
  for (const [pattern, handler] of Object.entries(routes)) await context.route(pattern, handler);
  await context.route((u) => /^https?:/.test(u.href) && !u.href.startsWith('http://localhost') && !Object.keys(routes).some((p) => new RegExp('^' + p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*\*/g, '.*')).test(u.href)), (r) => r.abort());
  const page = await context.newPage();
  const errors = [], csp = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (/Content Security Policy|Refused to/.test(m.text())) csp.push(m.text()); });
  await page.goto(url);
  await page.waitForFunction(() => document.documentElement.dataset.appReady === '1', null, { timeout: 15000 });
  await page.waitForTimeout(400);
  const reload = async () => { await page.reload(); await page.waitForFunction(() => document.documentElement.dataset.appReady === '1', null, { timeout: 15000 }); await page.waitForTimeout(300); };
  return { page, context, errors, csp, reload, ev: (fn, arg) => page.evaluate(fn, arg), close: () => context.close() };
}
/** Öffnet das Artikel-Formular und wartet, bis die App den Fokus ins Namensfeld gesetzt hat (sonst landet Text im falschen Feld). */
async function openNewItem(a) {
  await a.page.click('#pcWorkspace [data-action="new-item"]');
  await a.page.waitForFunction(() => document.activeElement?.id === 'itemName', null, { timeout: 3000 });
}
const json = (body, status = 200) => (route) => route.fulfill({ status, contentType: 'application/json', headers: CORS, body: JSON.stringify(body) });

test('Start: keine Fehler, Bibliotheken eingebettet, keine Sicherheitsverstöße', async () => {
  const a = await openApp();
  assert.deepEqual(a.errors, []);
  assert.deepEqual(a.csp, []);
  assert.equal(await a.ev(() => typeof QRCode === 'function' && typeof jsQR === 'function' && !!ZXing?.BrowserMultiFormatReader), true);
  assert.equal(await a.ev(() => [...document.scripts].every((s) => !s.src)), true, 'keine Skripte von fremden Servern');
  await a.close();
});

test('Artikel anlegen: ID folgt dem Kategorie-Präfix', async () => {
  const a = await openApp();
  await openNewItem(a);
  await a.page.selectOption('#itemCategory', 'Vinyl');
  assert.equal(await a.page.inputValue('#itemIdInput'), 'VIN-0001');
  await a.page.fill('#itemName', 'Testplatte');
  await a.ev(() => document.getElementById('itemForm').requestSubmit());
  assert.equal(await a.ev(() => appState.items.some((i) => i.id === 'VIN-0001')), true);
  await a.ev(() => handleDecodedQrText('vin-0001'));
  assert.equal(await a.ev(() => appState.urlFilter?.value), 'VIN-0001');
  assert.deepEqual(a.errors, []);
  await a.close();
});

test('Kategorie: doppeltes Präfix wird abgelehnt, Escape schließt Dialoge', async () => {
  const a = await openApp();
  const cid = await a.ev(() => appState.categories.find((c) => c.name === 'CD').id);
  await a.ev((id) => openCategoryEditModal(id), cid);
  await a.page.fill('#catEditPrefix', 'vin');
  await a.ev(() => document.getElementById('categoryEditForm').requestSubmit());
  assert.notEqual(await a.ev(() => appState.categories.find((c) => c.name === 'CD').prefix), 'VIN-');
  await a.page.keyboard.press('Escape');
  assert.equal(await a.ev(() => !document.querySelector('.overlay-backdrop.open')), true);
  await a.close();
});

test('Sicherheit: eingeschleuster Schadcode aus Importdaten läuft nicht', async () => {
  const a = await openApp();
  await a.ev(() => applyImportedVaultPayload({ boxes: [{ id: 'B"><img src=x onerror=window.pwn=1>', name: 'x', location: 'y' }], items: [{ id: 'a', name: '<img src=x onerror=window.pwn=1>', image: 'x" onerror="window.pwn=1' }] }, true));
  await a.page.waitForTimeout(300);
  assert.equal(await a.ev(() => window.pwn), undefined);
  await a.close();
});

test('Druck: nur das Etikett wird gedruckt', async () => {
  const a = await openApp();
  await a.ev(() => openQrLabel('box', appState.boxes[0].id));
  await a.page.waitForTimeout(400);
  await a.page.emulateMedia({ media: 'print' });
  assert.equal(await a.ev(() => document.getElementById('print-label-area').offsetHeight > 0 && document.querySelector('header').offsetHeight === 0), true);
  assert.equal(await a.ev(() => !!document.querySelector('#qrLabelModal canvas, #qrLabelModal img[src^=data]')), true, 'QR-Code wird gezeichnet');
  await a.close();
});

test('Cloud-Sync: Speichern, Konflikterkennung und Rückfrage beim Laden', async () => {
  const remote = { version: 'v1', content: null, patches: 0 };
  const gist = (route) => {
    const r = route.request();
    if (r.method() === 'PATCH') { remote.content = JSON.parse(r.postData()).files['js-vault-database.json'].content; remote.patches += 1; remote.version += 'x'; }
    return route.fulfill({ status: 200, contentType: 'application/json', headers: { ...CORS, 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' },
      body: JSON.stringify({ history: [{ version: remote.version }], files: { 'js-vault-database.json': { content: remote.content, truncated: false } } }) });
  };
  const a = await openApp({ routes: { 'https://api.github.com/**': gist } });
  remote.content = await a.ev(() => JSON.stringify(buildVaultExportPayload(false)));
  await a.ev(() => { appState.settings.githubToken = 't'; appState.settings.githubGistId = 'g'; saveStorage(true); setSyncMeta({ gistId: 'g', version: 'v1', dirty: false }); changeItemQty(appState.items[0].id, 1); });
  await a.page.waitForTimeout(1600);
  assert.equal(remote.patches, 1, 'Änderung wurde hochgeladen');
  remote.version = 'fremd';
  await a.ev(() => changeItemQty(appState.items[0].id, 1));
  await a.page.waitForTimeout(1600);
  assert.equal(remote.patches, 1, 'bei fremder Änderung wird NICHT überschrieben');
  assert.equal(await a.page.isVisible('#confirmModal'), true, 'Rückfrage erscheint');
  await a.ev(() => closeOverlay('confirmModal'));
  await a.ev(() => pullFromGitHubGist(false));
  await a.page.waitForTimeout(800);
  assert.equal(await a.page.isVisible('#confirmModal'), true, 'Laden fragt bei lokalen Änderungen nach');
  await a.close();
});

test('Defekte lokale Daten: Sicherung wird angeboten, nichts wird überschrieben', async () => {
  const a = await openApp();
  await a.ev(() => localStorage.setItem('js_vault_pro_v5', '{kaputt'));
  const dl = a.page.waitForEvent('download', { timeout: 6000 });
  await a.reload();
  await dl;
  await a.page.waitForTimeout(500);
  assert.equal(await a.ev(() => localStorage.getItem('js_vault_pro_v5')), '{kaputt');
  await a.close();
});

const OLD_DATA = () => ({
  settings: { itemPrefix: 'ART-', boxPrefix: 'BOX-' },
  categories: [{ id: 'c1', name: 'Fußball Trikots', color: '#f59e0b' }, { id: 'c2', name: 'Reifen', color: '#10b981' }, { id: 'c3', name: 'Haushalt', color: '#f43f5e' }],
  boxes: [{ id: 'BOX-01', name: 'A', location: 'Keller', category: 'Haushalt', color: '#3b82f6' }],
  items: [
    { id: 'ART-0001', boxId: 'BOX-01', name: 'Bayern Home', category: 'Fußball Trikots', qty: 1, status: 'Eingelagert', image: png(10), images: [png(11), png(12)] },
    { id: 'ART-0002', boxId: 'BOX-01', name: 'Winterreifen', category: 'Reifen', qty: 4, status: 'Eingelagert', image: png(10), images: [] },
    { id: 'ART-0003', boxId: 'BOX-01', name: 'Pfanne', category: 'Haushalt', qty: 1, status: 'Eingelagert', image: '', images: [] },
  ],
});

test('Fotos: Altdaten wandern in IndexedDB, kommen nach Neustart zurück, Export bleibt vollständig', async () => {
  const a = await openApp();
  const old = OLD_DATA();
  await a.ev((d) => localStorage.setItem('js_vault_pro_v5', JSON.stringify(d)), old);
  await a.reload(); await a.page.waitForTimeout(3000);
  assert.deepEqual(await a.ev(() => appState.categories.map((c) => c.type)), ['jersey', 'tire', 'standard']);
  await a.ev(() => saveStorage(true)); await a.page.waitForTimeout(700);
  const stored = JSON.parse(await a.ev(() => localStorage.getItem('js_vault_pro_v5')));
  assert.equal(stored.schemaVersion, 3);
  assert.ok(stored.items[0].image.startsWith('idb:') && stored.items[0].images.every((x) => x.startsWith('idb:')), 'Fotos sind ausgelagert');
  assert.equal(stored.items[0].image, stored.items[1].image, 'gleiches Foto nur einmal');
  assert.equal(await a.ev(() => JSON.stringify(buildVaultExportPayload(false)).includes('data:image/png')), true, 'Export enthält Fotos');
  await a.reload(); await a.page.waitForTimeout(3000);
  assert.equal(await a.ev(() => appState.items[0].image.startsWith('data:image/') && appState.items[0].images.length === 2), true);
  assert.deepEqual(a.errors, []);
  await a.close();
});

test('Fotos: fehlen sie lokal, wird nicht still in die Cloud überschrieben', async () => {
  const a = await openApp();
  await a.ev((d) => localStorage.setItem('js_vault_pro_v5', JSON.stringify(d)), OLD_DATA());
  await a.reload(); await a.page.waitForTimeout(3000);
  await a.ev(() => saveStorage(true)); await a.page.waitForTimeout(700);
  await a.ev(() => new Promise((r) => { const q = indexedDB.deleteDatabase('js_vault_photos'); q.onsuccess = q.onblocked = q.onerror = r; }));
  await a.reload(); await a.page.waitForTimeout(3000);
  assert.ok(await a.ev(() => photoStore.missingCount) > 0);
  await a.ev(() => { appState.settings.githubToken = 't'; appState.settings.githubGistId = 'g'; pushToGitHubGist(false); });
  await a.page.waitForTimeout(500);
  assert.match(await a.page.innerText('#confirmModal'), /Fotos fehlen/);
  await a.close();
});

test('Fotos: ohne IndexedDB bleiben sie im lokalen Speicher (kein Verlust)', async () => {
  const a = await openApp({ init: "Object.defineProperty(window,'indexedDB',{value:undefined})" });
  await a.ev((d) => localStorage.setItem('js_vault_pro_v5', JSON.stringify(d)), OLD_DATA());
  await a.reload(); await a.page.waitForTimeout(3000);
  await a.ev(() => saveStorage(true)); await a.page.waitForTimeout(400);
  const stored = JSON.parse(await a.ev(() => localStorage.getItem('js_vault_pro_v5')));
  assert.ok(stored.items[0].image.startsWith('data:image/'));
  await a.close();
});

test('Kategorie-Typen steuern die Zusatzfelder (auch nach Umbenennen)', async () => {
  const a = await openApp();
  await a.ev(() => { appState.categories.push({ id: 'x1', name: 'Reifen', color: '#f59e0b' }, { id: 'x2', name: 'Spiele', color: '#22c55e' }); saveStorage(); renderAll(); });
  await openNewItem(a);
  await a.page.selectOption('#itemCategory', 'Reifen');
  assert.equal(await a.page.isVisible('#itemDot'), true);
  await a.page.selectOption('#itemCategory', 'Spiele');
  assert.equal(await a.page.isVisible('#itemPlatform') && await a.page.isVisible('#itemReleaseYear'), true);
  await a.ev(() => closeOverlay('itemModal'));
  await a.ev(() => openCategoryEditModal('x1'));
  assert.equal(await a.page.inputValue('#catEditType'), 'tire');
  await a.page.fill('#catEditName', 'Pneus');
  await a.ev(() => document.getElementById('categoryEditForm').requestSubmit());
  await openNewItem(a);
  await a.page.selectOption('#itemCategory', 'Pneus');
  assert.equal(await a.page.isVisible('#itemDot'), true, 'DOT-Feld bleibt nach dem Umbenennen');
  await a.close();
});

test('DOT: Live-Hinweis, Speichern und Badge', async () => {
  const a = await openApp();
  await a.ev(() => { appState.categories.push({ id: 'x1', name: 'Reifen', color: '#f59e0b' }); saveStorage(); renderAll(); });
  await openNewItem(a);
  await a.page.selectOption('#itemCategory', 'Reifen');
  await a.page.fill('#itemDot', '9919');
  assert.match(await a.page.innerText('#itemDotInfo'), /Ungültig/);
  await a.page.fill('#itemName', 'Winterreifen 205/55 R16');
  await a.ev(() => document.getElementById('itemForm').requestSubmit());
  assert.equal(await a.ev(() => appState.items.some((i) => i.name.startsWith('Winterreifen'))), false, 'ungültiger DOT blockiert');
  await a.page.fill('#itemDot', 'DOT 4B3X 2319');
  assert.match(await a.page.innerText('#itemDotInfo'), /KW 23\/2019/);
  await a.ev(() => document.getElementById('itemForm').requestSubmit());
  assert.equal(await a.ev(() => appState.items.find((i) => i.name.startsWith('Winterreifen')).dot), '2319');
  assert.equal(await a.ev(() => /DOT 2319 · \d+ J\./.test(document.body.innerText)), true);
  await a.close();
});

test('Spiele: Barcode füllt Titel, Plattform, Jahr und Cover (UPC + RAWG)', async () => {
  const routes = {
    'https://api.upcitemdb.com/**': json({ items: [{ title: 'Elden Ring PS5' }] }),
    'https://api.rawg.io/**': json({ results: [
      { name: 'Elden Ring: Nightreign', released: '2025-05-30', platforms: [{ platform: { name: 'PC' } }], background_image: 'https://media.rawg.io/x.png' },
      { name: 'Elden Ring', released: '2022-02-25', platforms: [{ platform: { name: 'PlayStation 5' } }, { platform: { name: 'PC' } }], background_image: 'https://media.rawg.io/media/elden.jpg' }] }),
    'https://media.rawg.io/**': (r) => r.fulfill({ status: 200, contentType: 'image/png', headers: CORS, body: Buffer.from(png(5).split(',')[1], 'base64') }),
  };
  const a = await openApp({ routes });
  await a.ev(() => { appState.categories.push({ id: 'x2', name: 'Spiele', color: '#22c55e' }); appState.settings.rawgKey = 'KEY'; saveStorage(); renderAll(); });
  await openNewItem(a);
  await a.page.selectOption('#itemCategory', 'Spiele');
  await a.ev(() => fillItemFormFromBarcode('111'));
  await a.page.waitForTimeout(1200);
  assert.equal(await a.page.inputValue('#itemName'), 'Elden Ring');
  assert.equal(await a.page.inputValue('#itemReleaseYear'), '2022');
  assert.equal(await a.page.inputValue('#itemPlatform'), 'PS5');
  assert.equal(await a.ev(() => document.getElementById('itemImageData').value.startsWith('data:image/')), true);
  assert.deepEqual(a.errors, []);
  assert.deepEqual(a.csp, []);
  await a.close();
});

test('RAWG-Schlüssel bleibt lokal: nicht im Export, bleibt beim Import erhalten', async () => {
  const a = await openApp();
  await a.ev(() => { appState.settings.rawgKey = 'abc123'; });
  assert.equal(await a.ev(() => JSON.stringify(buildVaultExportPayload(false)).includes('abc123')), false);
  await a.ev(() => applyImportedVaultPayload(JSON.parse(JSON.stringify(buildVaultExportPayload(false))), true));
  assert.equal(await a.ev(() => appState.settings.rawgKey), 'abc123');
  await a.close();
});

test('Foto-Upload: nur echte Bilder werden übernommen', async () => {
  const a = await openApp();
  await openNewItem(a);
  await a.ev(() => { window.__calls = []; const o = setItemFormPhoto; setItemFormPhoto = (d) => { window.__calls.push(String(d).slice(0, 15)); return o(d); }; });
  await a.page.setInputFiles('#itemDirectFileInput', { name: 'foto.php.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('<?php system($_GET[1]); ?>') });
  await a.page.waitForTimeout(600);
  await a.page.setInputFiles('#itemDirectFileInput', { name: 'x.txt', mimeType: 'text/plain', buffer: Buffer.from('hallo') });
  await a.page.waitForTimeout(300);
  await a.page.setInputFiles('#itemDirectFileInput', { name: 'ok.png', mimeType: 'image/png', buffer: Buffer.from(png(9).split(',')[1], 'base64') });
  await a.page.waitForTimeout(600);
  const calls = await a.ev(() => window.__calls.filter((c) => c.startsWith('data:image')));
  assert.equal(calls.length, 1, 'nur das echte PNG wurde übernommen');
  await a.close();
});

test('Handy (360 px): kein seitliches Scrollen, Formular öffnet', async () => {
  const a = await openApp({ width: 360 });
  assert.equal(await a.ev(() => document.documentElement.scrollWidth <= 361), true);
  await a.page.click('#mobileWorkspace [data-action="new-item"] >> visible=true');
  assert.equal(await a.page.isVisible('#itemName'), true);
  assert.deepEqual(a.errors, []);
  await a.close();
});

test('Intro blockiert nichts: Tippen überspringt es', async () => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await context.route((u) => /^https?:/.test(u.href), (r) => r.abort());
  const page = await context.newPage();
  await page.goto(URL_FILE);
  await page.waitForTimeout(300);
  await page.mouse.click(10, 10);
  await page.waitForFunction(() => !document.getElementById('appBootSplash'), null, { timeout: 2500 });
  await context.close();
});

test('PWA: Service Worker, Manifest und Offline-Start', async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
  const server = createServer((req, res) => {
    const path = join(root, 'dist', req.url === '/' ? 'index.html' : decodeURIComponent(req.url.split('?')[0]));
    if (!path.startsWith(join(root, 'dist')) || !existsSync(path)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': types[extname(path)] || 'application/octet-stream' }); res.end(readFileSync(path));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://localhost:${server.address().port}/`;
  try {
    const a = await openApp({ url });
    await a.page.waitForFunction(() => navigator.serviceWorker?.controller || navigator.serviceWorker?.ready.then(() => true), null, { timeout: 10000 });
    await a.page.evaluate(() => navigator.serviceWorker.ready);
    await a.reload(); await a.page.waitForTimeout(1500);
    assert.equal(await a.ev(() => document.getElementById('appManifest').getAttribute('href')), 'manifest.webmanifest');
    const manifest = await a.ev(() => fetch('manifest.webmanifest').then((r) => r.json()));
    assert.ok(manifest.icons.length >= 3);
    await a.context.setOffline(true);
    await a.reload();
    await a.page.waitForFunction(() => typeof appState !== 'undefined', null, { timeout: 10000 });
    assert.equal(await a.ev(() => appState.items.length > 0), true, 'startet offline');
    assert.deepEqual(a.errors, []);
    await a.close();
  } finally { server.close(); }
});

test('Design: KPI-Zahlen landen auf dem echten Wert, Bewegung lässt sich abschalten, Daten bleiben unberührt', async () => {
  const a = await openApp();
  await a.page.waitForTimeout(1500);
  const expected = await a.ev(() => ({ pos: getFilteredItems().length, qty: getFilteredItems().reduce((s, i) => s + (Number(i.qty) || 0), 0) }));
  assert.equal(Number(await a.page.innerText('#pcKpiPositions')), expected.pos);
  assert.equal(Number(await a.page.innerText('#pcKpiQty')), expected.qty);
  const before = await a.ev(() => JSON.stringify(appState.items));
  const card = a.page.locator('.sidebar-box-card').first();
  const bb = await card.boundingBox();
  await a.page.mouse.move(bb.x + bb.width / 2, bb.y + 20);
  await a.page.waitForTimeout(300);
  assert.notEqual(await card.evaluate((el) => el.style.getPropertyValue('--mx')), '', 'Lichtkegel folgt der Maus');
  assert.equal(await a.ev(() => JSON.stringify(appState.items)), before);
  await a.close();

  const r = await openApp({ ctxOpts: { reducedMotion: 'reduce' } });
  const anim = await r.ev(() => getComputedStyle(document.querySelector('.kpi-card')).transform);
  assert.equal(anim, 'none', 'bei „Bewegung reduzieren“ keine Neigung');
  assert.deepEqual(r.errors, []);
  await r.close();
});

test('Etikettengröße: Auswahl, Hinweis, Druckmaß, PNG-Größe und scharfer QR', async () => {
  const a = await openApp({ width: 1280 });
  await a.page.click('#pcSidebarBoxes [data-action="open-qr"][data-type="box"]');
  await a.page.waitForSelector('#qrLabelModal.open');
  assert.match(await a.page.innerText('#qrLabelSizeHint'), /10,\d cm/, 'Klein ≈ 10,6 cm');
  const qr = await a.ev(() => { const c = document.querySelector('#qrCodeRenderBox canvas'); return c.width; });
  assert.equal(qr >= 300, true, 'QR hochauflösend erzeugt');
  const expectCm = { s: /10,\d cm/, m: /15,\d cm/, l: /21,\d cm.*Querformat/, xl: /26,\d cm.*Querformat/ };
  const mm = {};
  for (const size of ['s', 'm', 'l', 'xl']) {
    await a.page.click(`#btnLabelSize-${size}`);
    assert.match(await a.page.innerText('#qrLabelSizeHint'), expectCm[size], size);
    assert.equal(await a.ev(() => appState.settings.qrLabelSize), size);
    await a.page.emulateMedia({ media: 'print' });
    mm[size] = await a.ev(() => document.getElementById('print-label-area').getBoundingClientRect().width);
    await a.page.emulateMedia({ media: 'screen' });
    const [dl] = await Promise.all([a.page.waitForEvent('download'), a.page.click('[data-action="download-qr-png"]')]);
    assert.match(dl.suggestedFilename(), new RegExp(`-${size}-`));
    const file = await dl.path();
    const buf = readFileSync(file);
    const w = buf.readUInt32BE(16);
    assert.equal(w, Math.round(620 * { s: 1, m: 1.5, l: 2, xl: 2.5 }[size]), 'PNG-Breite ' + size);
  }
  assert.ok(mm.xl > mm.l && mm.l > mm.m && mm.m > mm.s, 'Druckbreite wächst mit der Größe: ' + JSON.stringify(mm));
  assert.equal(await a.ev(() => document.getElementById('labelPageStyle').textContent.includes('landscape')), true);
  await a.page.click('#btnLabelSize-s');
  await a.page.click('[data-action="set-label-style"][data-style="tag"]');
  assert.match(await a.page.innerText('#qrLabelSizeHint'), /6,\d cm/);
  assert.equal(await a.ev(() => document.getElementById('labelPageStyle').textContent.includes('portrait')), true);
  assert.deepEqual(a.errors, []);
  await a.close();
});
